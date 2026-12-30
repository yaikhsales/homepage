/* POST /api/exam-students/mock — a mock exam for an accepted student.
 *   { step: "start", set }        the questions without their answers. The clock lives on the row, so a reload or a second
 *                                 phone carries on with the same time.
 *   { step: "finish", set, answers: { id: [index] } }   the score, and the right answers with their reasons. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { grade, questionsOf } from "@/lib/exam-mock";
import { acceptedStudent, students } from "@/lib/exam-students";
import { MOCK_MINUTES, type MockResult, type MockSet } from "@/lib/exam-training";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const LIMIT = MOCK_MINUTES * 60e3;
const KEEP = 20;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const set = body?.set as MockSet;
  if ((set !== 1 && set !== 2) || !["start", "finish"].includes(body.step)) return reply({ ok: false, error: "set" }, 400);
  try {
    const s = await acceptedStudent(cookies());
    if (!s) return reply({ ok: false, error: "unauthorized" }, 401);
    if (set === 2 && !s.mocks?.some((m) => m.set === 1)) return reply({ ok: false, error: "first" }, 409);
    const col = await students();
    const now = new Date();

    if (body.step === "start") {
      let at = s.mockOpen?.set === set && now.getTime() - s.mockOpen.at.getTime() < LIMIT ? s.mockOpen.at : null;
      if (!at) {
        at = now;
        await col.updateOne({ no: s.no }, { $set: { mockOpen: { set, at } } });
      }
      return reply({ ok: true, questions: questionsOf(set).map(({ id, d, q, a, right }) => ({ id, d, q, a, pick: right.length })), startedAt: at.getTime(), leftMs: LIMIT - (now.getTime() - at.getTime()) });
    }

    const { review, ...score } = grade(set, body.answers && typeof body.answers === "object" ? body.answers : {});
    const result: MockResult = { set, at: now.toISOString(), ...score };
    /* Taking the open exam away in the same step makes a double press count once. */
    const done = await col.updateOne({ no: s.no, "mockOpen.set": set }, { $unset: { mockOpen: "" }, $push: { mocks: { $each: [result], $slice: -KEEP } } });
    if (!done.modifiedCount) return reply({ ok: false, error: "closed" }, 409);
    return reply({ ok: true, result, review });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return reply({ ok: false, error: "server" }, 503);
  }
}
