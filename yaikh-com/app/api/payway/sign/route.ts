/* POST /api/payway/sign — signs an ABA PayWay purchase for the hosted-checkout
 * popup. Returns { action, params } the browser drops into the hidden form.
 * The API key stays server-side. */

import { NextResponse } from "next/server";
import {
  PAYWAY_TRANSACTION_LIFETIME_MINUTES,
  signForPopup,
  paywayConfigured,
  type PurchaseInput,
  recordPayment,
} from "@/lib/payway";
import { getCloudPlanPaymentBreakdown } from "@/lib/subscription-pricing";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<PurchaseInput> & Record<string, unknown>;
  const plan = typeof body.plan === "string" ? body.plan : "";
  if (plan !== "Cloud · Starter") {
    return NextResponse.json({ error: "ABA KHQR is available only for Cloud · Starter." }, { status: 400 });
  }
  if (!paywayConfigured()) {
    return NextResponse.json({ error: "PayWay not configured" }, { status: 503 });
  }
  const pricing = getCloudPlanPaymentBreakdown(plan);
  if (pricing === null) {
    return NextResponse.json({ error: "Choose a subscription plan to pay by ABA." }, { status: 400 });
  }
  // Website checkout is KHQR-only. Do not trust a browser-supplied payment
  // option, otherwise a crafted request could re-enable card checkout.
  const payment_option = "abapay_khqr";

  // Pre-generate the tran_id so ABA can return to our verified result route
  // after payment while its own success screen is skipped.
  const tran_id = "T" + Date.now();
  const origin = req.headers.get("origin") || new URL(req.url).origin;
  const continue_success_url = `${origin}/subscribe/payment-result?reference=${encodeURIComponent(tran_id)}`;
  const currency = "KHR";
  const contactName = typeof body.contact_name === "string"
    ? body.contact_name.trim().replace(/\s+/g, " ")
    : "";
  const [parsedFirstName = "", ...parsedLastName] = contactName
    ? contactName.split(" ")
    : [];
  const firstname = parsedFirstName || (
    typeof body.firstname === "string" ? body.firstname.trim() : ""
  );
  const lastname = contactName
    ? parsedLastName.join(" ")
    : typeof body.lastname === "string" ? body.lastname.trim() : "";
  const signed = signForPopup({
    tran_id,
    amount: pricing.totalAmount.toFixed(2),
    currency,
    firstname,
    lastname,
    email: body.email,
    payment_option,
    lifetime: PAYWAY_TRANSACTION_LIFETIME_MINUTES,
    view_type: "popup",
    continue_success_url,
  });

  // Durable record so we can find/refund this beyond ABA's 3-day list window.
  await recordPayment({
    tran_id, amount: pricing.totalAmount, currency, payment_option, source: "subscribe",
    subtotal_amount: pricing.subtotalAmount,
    vat_amount: pricing.vatAmount,
    is_fixed_rate: true,
    fixed_rate: pricing.fixedRate,
    expires_at: new Date(Date.now() + PAYWAY_TRANSACTION_LIFETIME_MINUTES * 60_000).toISOString(),
    receipt_status: "PENDING",
    plan: plan || undefined,
    company: typeof body.company === "string" ? body.company : undefined,
    country: typeof body.country === "string" ? body.country : undefined,
    contact_name: typeof body.contact_name === "string" ? body.contact_name : undefined,
    email: typeof body.email === "string" ? body.email : undefined,
  });

  return NextResponse.json(signed);
}
