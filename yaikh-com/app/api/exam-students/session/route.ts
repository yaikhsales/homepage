/* The student's own sign-in (/claude-exam/login). POST { email, password } = sign in, DELETE = sign out.
 * Only with the login the team gave out: an address at one of our two domains and its password. The part before @ is enough
 * as long as only one student has it. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashToken, openSession, passwordOk, STUDENT_COOKIE, students } from "@/lib/exam-students";
import { setStudentCookie } from "@/lib/exam-student-cookie";
import { rateOk } from "@/lib/join-server";
import { DOMAINS } from "@/lib/student-domains";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/* Guesses at one account, wherever they come from. In memory: the site runs as one instance. */
const wrong = new Map<string, number[]>();
const WINDOW = 15 * 60e3;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const typed = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 160) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  const open = { status: "accepted" as const, loginAt: { $exists: true } };
  const found = typed ? await students().then((c) => c.find({ partnerEmail: { $in: typed.includes("@") ? [typed] : DOMAINS.map((d) => `${typed}@${d}`) }, ...open }).limit(2).toArray()).catch(() => null) : [];
  if (!found) return reply({ ok: false, error: "server" }, 503);
  const s = found.length === 1 ? found[0] : null, email = s?.partnerEmail || typed; // one count for an account, with or without the domain
  const tries = (wrong.get(email) || []).filter((t) => Date.now() - t < WINDOW);
  if (tries.length >= 8 || !rateOk(request, "exam-sign-in", 100, WINDOW)) return reply({ ok: false, error: "too many" }, 429);
  // Counted before the password is checked, so guesses sent at the same moment cannot slip past the limit.
  if (wrong.size > 5000) wrong.clear();
  wrong.set(email, [...tries, Date.now()]);
  try {
    if (!(await passwordOk(password, s?.password)) || !s) return reply({ ok: false, error: "wrong" }, 401);
    wrong.delete(email);
    const res = reply({ ok: true });
    setStudentCookie(res, await openSession(s.no));
    return res;
  } catch {
    return reply({ ok: false, error: "server" }, 503);
  }
}

export async function DELETE() {
  const token = cookies().get(STUDENT_COOKIE)?.value;
  if (token) await students().then((c) => c.updateOne({ "sessions.hash": hashToken(token) }, { $pull: { sessions: { hash: hashToken(token) } } })).catch(() => undefined);
  const res = reply({ ok: true });
  setStudentCookie(res, "");
  return res;
}
