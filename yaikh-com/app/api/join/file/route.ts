/* GET /api/join/file?id=<uuid> — open an applicant's CV or photo (YHR → Recruitment).
 *
 * Signed-in staff (yai_session) only. Files of demo applicants (demo:true,
 * TEST FACTORY workshop data) also open without a session so the public
 * /experience demo can show them. Unused uploads never open.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/mongo";
import { r2Get } from "@/lib/r2";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { FILES } from "@/lib/join-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const db = await getDb();
  const f = await db.collection(FILES).findOne({ id });
  if (!f || !f.used_by) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const staff = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!staff) {
    const cand = await db.collection("candidates").findOne({ no: f.used_by }, { projection: { demo: 1 } });
    if (!cand?.demo) return NextResponse.json({ ok: false, error: "Sign in to open applicant files." }, { status: 401 });
  }
  const r = await r2Get(f.key);
  if (!r.ok) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const ext = String(f.key).split(".").pop();
  return new Response(r.body, {
    headers: {
      "Content-Type": f.type,
      "Content-Disposition": `${f.kind === "photo" ? "inline" : "inline"}; filename="${f.used_by}-${f.kind}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
