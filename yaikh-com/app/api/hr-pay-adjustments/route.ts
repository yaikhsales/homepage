/* /api/hr-pay-adjustments — YHR Benefit & Deduction Entry → Manual adjustments for one month.
 *
 *   GET ?ym=YYYY-MM  → { ok, items: [{ ym, employee_no, one_time_bonus, retro_hours, mid_advance,
 *                        other_deduction, unpaid_hours, union_fee_1..3, note, by, updatedAt }] }
 *   PUT { ym, employee_no, …fields, note?, by? } → save one person's entries (all zero = removed)
 * Money fields are USD; retro_hours / unpaid_hours are hours (paid / docked at basic ÷ 208).
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { ADJUSTMENTS, ADJ_FIELDS } from "@/lib/hr-payroll";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;

export async function GET(req: Request) {
  try {
    const ym = new URL(req.url).searchParams.get("ym") || "";
    if (!YM.test(ym)) return bad("Pick a month.");
    const db = await getDb();
    const items = await db.collection(ADJUSTMENTS).find({ ym }, { projection: { _id: 0 } }).limit(5000).toArray();
    return NextResponse.json({ ok: true, items });
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const ym = String(b.ym || ""), employee_no = String(b.employee_no || "");
    if (!YM.test(ym)) return bad("Pick a month.");
    if (!EMP.test(employee_no)) return bad("Pick a person.");
    const db = await getDb();
    const set: Record<string, unknown> = {};
    for (const k of ADJ_FIELDS) {
      const v = Number(b[k] ?? 0);
      if (!Number.isFinite(v) || v < 0 || v > 100000) return bad(`${k.replace(/_/g, " ")} must be 0 or more.`);
      set[k] = Math.round(v * 100) / 100;
    }
    const col = db.collection(ADJUSTMENTS);
    if (ADJ_FIELDS.every((k) => !set[k])) {
      await col.deleteOne({ ym, employee_no });
      return NextResponse.json({ ok: true, removed: true });
    }
    set.note = typeof b.note === "string" ? b.note.trim().slice(0, 300) : "";
    set.by = typeof b.by === "string" && b.by.trim() ? b.by.trim().slice(0, 60) : "HR officer";
    set.updatedAt = new Date();
    await col.updateOne({ ym, employee_no }, { $set: { ...set, demo: true }, $setOnInsert: { ym, employee_no, createdAt: new Date() } }, { upsert: true });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
