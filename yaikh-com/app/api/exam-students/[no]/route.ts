/* PATCH /api/exam-students/<no> { status?, note?, paid?, login?, exam?, intern? } — the team's answer to a student, and the
 * steps only the team can confirm: the fee has arrived, the exam is passed, the internship has started. Team only, see studentStaff().
 *
 * login: { username, password } gives an accepted student a login or a new password; login: null closes it. Both sign the
 * student out everywhere. The password is stored as a hash, so the team can replace it but never read it again. Without a
 * password only the username changes. exam: a mark of markExam(). */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { EXAM_MARKS, markExam, type Status } from "@/lib/exam-program";
import { studentStaff } from "@/lib/exam-staff";
import { hashPassword, students } from "@/lib/exam-students";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const TEAM_SETS: Status[] = ["new", "contacted", "accepted", "declined"];

export async function PATCH(request: Request, { params }: { params: { no: string } }) {
  const staff = await studentStaff(cookies()).catch(() => null);
  if (!staff) return NextResponse.json({ ok: false, error: "server" }, { status: 503 });
  if ("error" in staff) return NextResponse.json({ ok: false, error: staff.error }, { status: 401 });
  const body = await request.json().catch(() => null);
  const status = TEAM_SETS.find((s) => s === body?.status);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : undefined;
  const username = typeof body?.login?.username === "string" ? body.login.username.trim().toLowerCase() : "", password = body?.login?.password;
  const give = !!body?.login, close = body?.login === null;
  if (give && !/^[a-z0-9][a-z0-9._-]{0,60}@yaikh\.com$/.test(username)) return NextResponse.json({ ok: false, error: "username" }, { status: 400 });
  if (give && password !== undefined && (typeof password !== "string" || password.length < 8 || password.length > 72 || password !== password.trim())) return NextResponse.json({ ok: false, error: "password" }, { status: 400 });
  const marks = { paidAt: body?.paid, internAt: body?.intern };
  const exam = EXAM_MARKS.find((m) => m === body?.exam);
  const steps = give || close || !!exam || Object.values(marks).some((v) => typeof v === "boolean");
  if (!status && note === undefined && !steps) return NextResponse.json({ ok: false, error: "nothing to change" }, { status: 400 });
  const now = new Date();
  const set: Record<string, unknown> = { ...(status ? { status } : {}), ...(note === undefined ? {} : { note }), ...(give ? { partnerEmail: username, sessions: [], ...(password === undefined ? {} : { password: await hashPassword(password), loginAt: now, loginBy: staff.viewer }) } : close ? { sessions: [] } : {}), updatedAt: now };
  const unset: Record<string, ""> = close ? { password: "", loginAt: "", loginBy: "" } : {};
  for (const [k, v] of Object.entries(marks)) if (v === true) set[k] = now; else if (v === false) unset[k] = "";
  if (body?.paid === true) set.paidBy = staff.viewer; else if (body?.paid === false) unset.paidBy = "";
  try {
    const only: Record<string, unknown> = give && password === undefined ? { loginAt: { $exists: true } } : {};
    if (exam) {
      const row = await (await students()).findOne({ no: params.no, status: "accepted" }), tries = row && markExam(row.exams, exam, staff.viewer, now);
      if (!tries) return NextResponse.json({ ok: false, error: "exam" }, { status: 400 });
      set.exams = tries;
      if (tries[tries.length - 1]?.result === "pass") set.passedAt = now; else unset.passedAt = "";
      only.updatedAt = row.updatedAt; // two people marking at the same moment must not lose a try
    }
    // Students sign in with this address, so it belongs to one of them only.
    if (give && (await (await students()).findOne({ partnerEmail: username, no: { $ne: params.no } }))) return NextResponse.json({ ok: false, error: "taken" }, { status: 400 });
    /* Someone who has not finished the form cannot be accepted: there is nothing agreed yet. The later steps need an
     * accepted student. */
    const row = await (await students()).findOneAndUpdate(
      { no: params.no, ...only, ...(steps && status !== "accepted" ? { status: "accepted" as Status } : status ? { status: { $ne: "started" as Status } } : {}) },
      { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}), ...(status ? { $push: { log: { at: now, by: staff.viewer, status } } } : {}) },
      { returnDocument: "after", projection: { _id: 0, password: 0, sessions: 0, draft: 0, mockOpen: 0 } },
    );
    return row ? NextResponse.json({ ok: true, student: row }) : NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 });
  }
}
