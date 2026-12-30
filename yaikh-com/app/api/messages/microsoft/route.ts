/* GET /api/messages/microsoft — the "Sign in as ecom@yaikh.com" button: off to Microsoft's sign-in page.
 * GET /api/messages/microsoft/callback — back from it. Private team login only. */
import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { signInUrl, SITE } from "@/lib/ecom-account";
import { channelState } from "@/lib/outbox";
import { privateStaff } from "@/lib/private-staff";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!privateStaff()?.open) return NextResponse.redirect(`${SITE()}/task`);
  if ((await channelState()).email.missing.length) return NextResponse.redirect(`${SITE()}/task?email=not_ready`);
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const res = NextResponse.redirect(signInUrl(state, createHash("sha256").update(verifier).digest("base64url")));
  res.cookies.set("yai_ms", `${state}.${verifier}`, { httpOnly: true, secure: SITE().startsWith("https"), sameSite: "lax", path: "/api/messages/microsoft", maxAge: 900 });
  return res;
}
