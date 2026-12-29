import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/mongo";
import { getManualPlanPricing } from "@/lib/subscription-pricing";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* Steps 5 and 6 were renamed on the ladders. The old names stay accepted so
   a page a visitor already had open keeps working. */
const ALLOWED_PLANS = new Set([
  "Cloud · Growth", "Cloud · Enterprise", "Ai Server", "Ai Vision Solutions",
  "Unmanned Systems", "Agentic", "Big Ai Brain",
]);
const OPTION_ALIASES: Record<string, "Admin Ai" | "Operation Ai"> = {
  "Admin Ai": "Admin Ai",
  Administrative: "Admin Ai",
  "Operation Ai": "Operation Ai",
  Operation: "Operation Ai",
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TEXT_LENGTH = 200;

const cleanText = (value: unknown, max = MAX_TEXT_LENGTH) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export async function POST(request: Request) {
  try {
    const parsedBody = await request.json();
    const body = parsedBody && typeof parsedBody === "object" ? parsedBody as Record<string, unknown> : {};
    const email = cleanText(body?.email, 254).toLowerCase();
    const plan = cleanText(body?.plan);
    const options = Array.isArray(body?.options)
      ? [...new Set(body.options
        .filter((value: unknown): value is string => typeof value === "string")
        .map((value) => OPTION_ALIASES[value])
        .filter((value): value is "Admin Ai" | "Operation Ai" => Boolean(value)))]
        .sort()
      : [];

    if (body?.website) return NextResponse.json({ ok: true });
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      return NextResponse.json({ ok: false, error: "Enter a valid official company email." }, { status: 400 });
    }
    if (!ALLOWED_PLANS.has(plan)) {
      return NextResponse.json({ ok: false, error: "Select a valid plan." }, { status: 400 });
    }

    const isCheckoutRequest = ["companyName", "country", "contactName"].some((key) => key in (body || {}));
    const companyName = cleanText(body?.companyName);
    const country = cleanText(body?.country);
    const contactName = cleanText(body?.contactName);
    if (isCheckoutRequest && (!companyName || !country || !contactName)) {
      return NextResponse.json({ ok: false, error: "Enter your company, country and primary contact details." }, { status: 400 });
    }

    const pricing = getManualPlanPricing(plan, options);
    const requestDetails = isCheckoutRequest
      ? {
        companyName,
        country,
        contactName,
        ...(pricing ? {
          priceUsd: pricing.priceUsd,
          priceKhr: pricing.priceKhr,
          basePriceUsd: pricing.basePriceUsd,
          annualOptionsPriceUsd: pricing.annualOptionsPriceUsd,
        } : {}),
      }
      : {};

    const collection = (await getDb()).collection("plan_interest_requests");
    const requestKey = isCheckoutRequest
      ? crypto.createHash("sha256").update([
        email, plan, options.join("\u0001"), companyName.toLowerCase(), country.toLowerCase(), contactName.toLowerCase(),
        Math.floor(Date.now() / (10 * 60 * 1000)),
      ].join("\u0000")).digest("hex")
      : undefined;
    if (requestKey) await collection.createIndex({ requestKey: 1 }, { unique: true, sparse: true });
    const recentDuplicate = await collection.findOne({
      email,
      plan,
      options,
      ...requestDetails,
      ...(requestKey ? { requestKey } : {}),
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    });

    if (!recentDuplicate) {
      try {
        await collection.insertOne({
          email,
          plan,
          options,
          ...requestDetails,
          ...(requestKey ? { requestKey } : {}),
          source: isCheckoutRequest ? "subscribe-manual-invoice" : "homepage-pricing",
          status: "new",
          createdAt: new Date(),
        });
      } catch (error) {
        if (!requestKey || !(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to save plan interest", error);
    return NextResponse.json({ ok: false, error: "Unable to save your request. Please try again." }, { status: 500 });
  }
}
