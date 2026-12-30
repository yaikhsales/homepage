/* GET /api/exam-students — the "Claude certification" tab of the team calendar: enrolled students, plus the older
 * contact requests from the first version of /claude-exam. Team only, see studentStaff(). */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { studentStaff, students } from "@/lib/exam-students";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const staff = studentStaff(cookies());
  if ("error" in staff) return NextResponse.json({ ok: false, error: staff.error }, { status: staff.error === "locked" ? 403 : 401, headers });
  try {
    const [rows, old] = await Promise.all([
      (await students()).find({}, { projection: { _id: 0, password: 0, sessions: 0, draft: 0, mockOpen: 0 } }).sort({ createdAt: -1 }).limit(2000).toArray(),
      (await getDb()).collection("exam_registrations").find({}, { projection: { _id: 0, no: 1, name: 1, email: 1, telegram: 1, exam: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(500).toArray(),
    ]);
    return NextResponse.json({ ok: true, students: rows, requests: old }, { headers });
  } catch (e) {
    console.error("[exam-students]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 503, headers });
  }
}
