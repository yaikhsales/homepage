/* POST /api/exam-students/enrol — the enrolment form on /claude-exam/<track>, in two calls.
 *
 *   { step: "contact", track, email, telegram, lang }  → { ok, token }            saved as "started"
 *   { step: "finish", token, password, name, … }       → { ok, no } + the student's sign-in cookie; the team is told
 *
 * An email that already finished enrolling gets { error: "exists" }: that person signs in instead.
 * Errors are the name of the field to correct. */
import { NextResponse } from "next/server";
import { isTrack, PARTNER_EMAIL_USD, PATHS, RULES_VERSION, TRAINING_USD } from "@/lib/exam-program";
import { confirmToPerson, notifyTeam } from "@/lib/exam-registration";
import { hashPassword, hashToken, newToken, nextStudentNo, openSession, students, type Student } from "@/lib/exam-students";
import { setStudentCookie } from "@/lib/exam-student-cookie";
import { rateOk } from "@/lib/join-server";
import { readTelegram } from "@/lib/telegram-contact";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** A real calendar day, for someone between 10 and 100 years old. */
function birthDateOk(v: string) {
  const d = new Date(`${v}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return false;
  const years = (Date.now() - d.getTime()) / (365.25 * 86400e3);
  return years >= 10 && years <= 100;
}

async function contact(body: Record<string, unknown>) {
  const email = clean(body.email, 160).toLowerCase();
  const telegram = readTelegram(clean(body.telegram, 80));
  if (!isTrack(body.track)) return bad("track");
  if (!/^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(email)) return bad("email");
  if (!telegram) return bad("telegram");
  const lang = /^[a-z]{2}$/.test(String(body.lang)) ? String(body.lang) : "";

  const col = await students();
  const token = newToken();
  const now = new Date();
  const set = { track: body.track, telegram, lang, draft: { hash: hashToken(token), until: new Date(now.getTime() + 24 * 3600e3) }, updatedAt: now };
  /* Someone who stopped half way starts again on the same row. */
  if ((await col.updateOne({ email, status: "started" }, { $set: set })).matchedCount) return NextResponse.json({ ok: true, token });
  if (await col.findOne({ email }, { projection: { _id: 1 } })) return bad("exists", 409);
  try {
    await col.insertOne({ no: await nextStudentNo(), email, status: "started", createdAt: now, ...set });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return bad("busy", 409);
    throw e;
  }
  return NextResponse.json({ ok: true, token });
}

async function finish(body: Record<string, unknown>) {
  const password = typeof body.password === "string" ? body.password : "";
  const name = clean(body.name, 80);
  const birthDate = clean(body.birthDate, 10);
  const school = clean(body.school, 120);
  const subject = clean(body.subject, 120);
  const path = PATHS.find((p) => p === body.path);
  if (password.length < 8 || password.length > 200) return bad("password");
  /* Pearson compares it with the ID, letter for letter, in Latin letters. */
  if (name.length < 2 || !/^[\p{Script=Latin}\p{M}' .-]+$/u.test(name)) return bad("name");
  if (!birthDateOk(birthDate)) return bad("birthDate");
  if (school.length < 2) return bad("school");
  if (subject.length < 2) return bad("subject");
  if (!path) return bad("path");
  if (body.agreed !== true) return bad("agreed");

  const col = await students();
  const draft = { status: "started" as const, "draft.hash": hashToken(String(body.token || "")), "draft.until": { $gt: new Date() } };
  const row = await col.findOne(draft);
  if (!row) return bad("expired", 409);
  const country = row.track === "cambodia" ? "Cambodia" : clean(body.country, 60);
  if (country.length < 2) return bad("country");

  const now = new Date();
  const done: Partial<Student> = {
    status: "new", password: await hashPassword(password), name, birthDate, school, subject, country, path,
    agreed: { version: RULES_VERSION, at: now, partnerEmailUsd: PARTNER_EMAIL_USD, trainingUsd: TRAINING_USD[row.track] },
    submittedAt: now, updatedAt: now,
  };
  /* The status is part of the match, so pressing twice finishes once. */
  if (!(await col.updateOne(draft, { $set: done, $unset: { draft: "" } })).matchedCount) return bad("expired", 409);

  const reg = { no: row.no, name, telegram: row.telegram, email: row.email, exam: `${path} · ${row.track === "cambodia" ? "Cambodian, free training" : "International"}`, lang: row.lang };
  void Promise.all([
    notifyTeam(reg).then((notified) => col.updateOne({ no: row.no }, { $set: { notified } as object })),
    confirmToPerson(reg, col as never),
  ]).catch(() => undefined);

  const res = NextResponse.json({ ok: true, no: row.no });
  setStudentCookie(res, await openSession(row.no));
  return res;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("bad request");
  /* Honeypot: real people never fill a field they cannot see. */
  if (clean(body.website, 80)) return NextResponse.json({ ok: true, token: "", no: "" });
  /* A class shares one school connection, so the limit is per class, not per person. */
  if (!rateOk(request, "exam-enrol", 150, 3600e3)) return bad("too many", 429);
  try {
    return body.step === "finish" ? await finish(body) : await contact(body);
  } catch (e) {
    console.error("[exam-enrol]", e instanceof Error ? e.message : e);
    return bad("server", 503);
  }
}
