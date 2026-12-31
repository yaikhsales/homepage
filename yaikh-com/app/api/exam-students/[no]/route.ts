/* PATCH /api/exam-students/<no> { status?, note?, partnerEmail?, passed?, intern? } — the team's answer to a student, and
 * the steps only the team can confirm: the yaikh.com email is made, the exam is passed, the internship has started. Team only, see studentStaff(). */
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
  const partnerEmail = typeof body?.partnerEmail === "string" ? body.partnerEmail.trim().toLowerCase() : undefined;
  if (partnerEmail && !/^[a-z0-9][a-z0-9._-]{0,60}@yaikh\.com$/.test(partnerEmail)) return NextResponse.json({ ok: false, error: "email" }, { status: 400 });
  const marks = { passedAt: body?.passed, internAt: body?.intern };
  const steps = partnerEmail !== undefined || Object.values(marks).some((v) => typeof v === "boolean");
  if (!status && note === undefined && !steps) return NextResponse.json({ ok: false, error: "nothing to change" }, { status: 400 });
  const now = new Date();
  const set: Record<string, unknown> = { ...(status ? { status } : {}), ...(note === undefined ? {} : { note }), ...(partnerEmail ? { partnerEmail } : {}), updatedAt: now };
  const unset: Record<string, ""> = partnerEmail === "" ? { partnerEmail: "" } : {};
  for (const [k, v] of Object.entries(marks)) if (v === true) set[k] = now; else if (v === false) unset[k] = "";
  try {
    // Students sign in with this address, so it belongs to one of them only.
    if (partnerEmail && (await (await students()).findOne({ partnerEmail, no: { $ne: params.no } }))) return NextResponse.json({ ok: false, error: "email" }, { status: 400 });
    /* Someone who has not finished the form cannot be accepted: there is nothing agreed yet. The later steps need an
     * accepted student. */
    const row = await (await students()).findOneAndUpdate(
      { no: params.no, ...(steps ? { status: "accepted" as Status } : status ? { status: { $ne: "started" as Status } } : {}) },
      { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}), ...(status ? { $push: { log: { at: now, by: staff.viewer, status } } } : {}) },
      { returnDocument: "after", projection: { _id: 0, password: 0, sessions: 0, draft: 0, mockOpen: 0 } },
    );
    return row ? NextResponse.json({ ok: true, student: row }) : NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 503 });
  }
}
