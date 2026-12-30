/* Microsoft sends the browser back here after the ecom@yaikh.com sign-in. See ../route.ts. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { finishSignIn, SITE } from "@/lib/ecom-account";
import { privateStaff } from "@/lib/private-staff";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const back = (email: string) => {
    const res = NextResponse.redirect(`${SITE()}/task?email=${email}`);
    res.cookies.set("yai_ms", "", { path: "/api/messages/microsoft", maxAge: 0 });
    return res;
  };
  const staff = privateStaff();
  if (!staff?.open) return back("signed_out");
  const q = new URL(request.url).searchParams;
  const [state, verifier] = (cookies().get("yai_ms")?.value || "").split(".");
  if (!state || !verifier || q.get("state") !== state) return back("expired");
  const code = q.get("code");
  if (!code) return back("refused");
  try {
    return back((await finishSignIn(code, verifier, staff.viewer)) || "connected");
  } catch (e) {
    console.error("[ecom-account]", e instanceof Error ? e.name : "error");
    return back("refused");
  }
}
