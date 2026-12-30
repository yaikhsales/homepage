/* PATCH /api/exam-students/<no> { status?, note? } — the team's answer to a student. Team only, see studentStaff(). */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Status } from "@/lib/exam-program";
import { studentStaff, students } from "@/lib/exam-students";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const TEAM_SETS: Status[] = ["new", "contacted", "accepted", "declined"];

export async function PATCH(request: Request, { params }: { params: { no: string } }) {
  const staff = studentStaff(cookies());
  if ("error" in staff) return NextResponse.json({ ok: false, error: staff.error }, { status: staff.error === "locked" ? 403 : 401 });
  const body = await request.json().catch(() => null);
  const status = TEAM_SETS.find((s) => s === body?.status);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : undefined;
  if (!status && note === undefined) return NextResponse.json({ ok: false, error: "nothing to change" }, { status: 400 });
  const now = new Date();
  try {
    /* Someone who has not finished the form cannot be accepted: there is nothing agreed yet. */
    const row = await (await students()).findOneAndUpdate(
      { no: params.no, ...(status ? { status: { $ne: "started" as Status } } : {}) },
      { $set: { ...(status ? { status } : {}), ...(note === undefined ? {} : { note }), updatedAt: now }, ...(status ? { $push: { log: { at: now, by: staff.viewer, status } } } : {}) },
      { returnDocument: "after", projection: { _id: 0, password: 0, sessions: 0, draft: 0 } },
    );
    return row ? NextResponse.json({ ok: true, student: row }) : NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 });
  }
}
