/* Sign-in for the student list in the team calendar, and the people who have it. See lib/exam-staff.ts.
 * POST   { email, password }  sign in            PUT    { password, next }   choose an own password (password: not after a first one)
 * PATCH  { email, password }  owner: add a person, or give them a new first password
 * DELETE { email }            owner: remove a person */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { addPerson, badPassword, changePassword, isOwner, people, removePerson, setStaffCookie, signIn, studentStaff } from "@/lib/exam-staff";
import { rateOk } from "@/lib/join-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const no = (error: string, status = 400) => reply({ ok: false, error }, status);
const read = async (request: Request) => {
  const b = await request.json().catch(() => null);
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : "");
  return { email: text(b?.email).trim().toLowerCase(), password: text(b?.password), next: text(b?.next) };
};
const guard = (f: (request: Request) => Promise<Response>) => async (request: Request) => {
  try { return await f(request); } catch (e) { console.error("[exam-staff]", e instanceof Error ? e.message : e); return no("server", 503); }
};

/* Guesses at one account, wherever they come from. In memory: the site runs as one instance. */
const wrong = new Map<string, number[]>();
const WINDOW = 15 * 60e3;

export const POST = guard(async (request) => {
  const { email, password } = await read(request);
  const tries = (wrong.get(email) || []).filter((t) => Date.now() - t < WINDOW);
  if (tries.length >= 8 || !rateOk(request, "exam-staff-sign-in", 40, WINDOW)) return no("too many", 429);
  // Counted before the password is checked, so guesses sent at the same moment cannot slip past the limit.
  if (wrong.size > 5000) wrong.clear();
  wrong.set(email, [...tries, Date.now()]);
  const done = await signIn(email, password);
  if (!done) return no("wrong", 401);
  wrong.delete(email);
  const res = reply({ ok: true, first: done.first });
  setStaffCookie(res, done.token);
  return res;
});

export const PUT = guard(async (request) => {
  const { password, next } = await read(request);
  if (!rateOk(request, "exam-staff-password", 20, WINDOW)) return no("too many", 429);
  const bad = badPassword(next) || (await changePassword(cookies(), password, next));
  return bad ? no(bad, bad === "wrong" ? 401 : 400) : reply({ ok: true });
});

const ownerOnly = async () => { const s = await studentStaff(cookies()); return "viewer" in s && s.owner ? s : null; };

export const PATCH = guard(async (request) => {
  const me = await ownerOnly(), { email, password } = await read(request);
  if (!me) return no("owner", 403);
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return no("email");
  if (isOwner(email)) return no("yourself");
  const bad = badPassword(password);
  if (bad) return no(bad);
  await addPerson(email, password, me.viewer);
  return reply({ ok: true, people: await people() });
});

export const DELETE = guard(async (request) => {
  const { email } = await read(request);
  if (!(await ownerOnly()) || isOwner(email)) return no("owner", 403);
  await removePerson(email);
  return reply({ ok: true, people: await people() });
});
