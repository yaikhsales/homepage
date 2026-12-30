/* POST /api/exam-students/training { key, done } — an accepted student ticks off one part of the training. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { acceptedStudent, students } from "@/lib/exam-students";
import { TRAINING_KEYS } from "@/lib/exam-training";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const key = TRAINING_KEYS.find((k) => k === body?.key);
  if (!key || typeof body.done !== "boolean") return reply({ ok: false, error: "key" }, 400);
  try {
    const s = await acceptedStudent(cookies());
    if (!s) return reply({ ok: false, error: "unauthorized" }, 401);
    const change = body.done ? { $addToSet: { training: key } } : { $pull: { training: key } };
    const row = await (await students()).findOneAndUpdate({ no: s.no }, change, { returnDocument: "after", projection: { training: 1 } });
    return reply({ ok: true, training: row?.training || [] });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return reply({ ok: false, error: "server" }, 503);
  }
}
