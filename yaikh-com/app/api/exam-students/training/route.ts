/* POST /api/exam-students/training — an accepted student's own study record. One of:
 *   { key, done }              tick or untick one part of the plan
 *   { key: "q…", done: true } the question of a lesson was answered; ticks the lesson too
 *   { study: { plan, start } } the plan and the first day. The short plan also ticks what it takes as done.
 *   { lang }                   the language of the study pages */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BEFORE_SHORT, STUDY_LANGS, TICK_KEYS, type Study } from "@/lib/exam-plan";
import { acceptedStudent, students } from "@/lib/exam-students";
import { QUIZ_KEYS } from "@/app/claude-exam/training/our-lessons";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

function asStudy(v: unknown): Study | null {
  const { plan, start } = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  if ((plan !== "full" && plan !== "short") || typeof start !== "string" || !/^20\d\d-\d\d-\d\d$/.test(start)) return null;
  const at = new Date(`${start}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(start) ? { plan, start } : null; // no 31 February
}

function changeOf(body: Record<string, unknown> | null) {
  const key = TICK_KEYS.find((k) => k === body?.key);
  if (key && typeof body?.done === "boolean") return body.done ? { $addToSet: { training: key } } : { $pull: { training: key } };
  const quiz = QUIZ_KEYS.find((k) => k === body?.key);
  if (quiz && body?.done === true) return { $addToSet: { training: { $each: [quiz, `l${quiz.slice(1)}`] } } };
  const study = asStudy(body?.study);
  if (study) return { $set: { study }, ...(study.plan === "short" ? { $addToSet: { training: { $each: BEFORE_SHORT } } } : {}) };
  const studyLang = STUDY_LANGS.find((l) => l === body?.lang);
  return studyLang ? { $set: { studyLang } } : null;
}

export async function POST(request: Request) {
  const change = changeOf(await request.json().catch(() => null));
  if (!change) return reply({ ok: false, error: "change" }, 400);
  try {
    const s = await acceptedStudent(cookies());
    if (!s) return reply({ ok: false, error: "unauthorized" }, 401);
    const row = await (await students()).findOneAndUpdate({ no: s.no }, change, { returnDocument: "after", projection: { training: 1, study: 1 } });
    return reply({ ok: true, training: row?.training || [], study: row?.study });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return reply({ ok: false, error: "server" }, 503);
  }
}
