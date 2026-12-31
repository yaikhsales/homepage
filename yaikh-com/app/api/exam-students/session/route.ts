/* The student's own sign-in (/claude-exam/my). GET = who am I, POST { email, password } = sign in, DELETE = sign out.
 * The email is the yaikh.com address Texlink gave them, or before that the one they enrolled with. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashToken, openSession, ownView, passwordOk, STUDENT_COOKIE, studentByCookie, students } from "@/lib/exam-students";
import { setStudentCookie } from "@/lib/exam-student-cookie";
import { rateOk } from "@/lib/join-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/* Guesses at one account, wherever they come from. In memory: the site runs as one instance. */
const wrong = new Map<string, number[]>();
const WINDOW = 15 * 60e3;

export async function GET() {
  try {
    const s = await studentByCookie(cookies().get(STUDENT_COOKIE)?.value);
    return reply({ ok: true, student: s ? ownView(s) : null });
  } catch {
    return reply({ ok: false, error: "server" }, 503);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 160) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  const tries = (wrong.get(email) || []).filter((t) => Date.now() - t < WINDOW);
  if (tries.length >= 8 || !rateOk(request, "exam-sign-in", 100, WINDOW)) return reply({ ok: false, error: "too many" }, 429);
  // Counted before the password is checked, so guesses sent at the same moment cannot slip past the limit.
  if (wrong.size > 5000) wrong.clear();
  wrong.set(email, [...tries, Date.now()]);
  try {
    // The address the team gave out comes first: anyone can type any address into the enrolment form.
    const all = await students();
    const s = email ? (await all.findOne({ partnerEmail: email, status: "accepted" })) || (await all.findOne({ email })) : null;
    if (!(await passwordOk(password, s?.password)) || !s) return reply({ ok: false, error: "wrong" }, 401);
    wrong.delete(email);
    const res = reply({ ok: true, student: ownView(s) });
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
