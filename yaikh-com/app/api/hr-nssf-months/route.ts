/* /api/hr-nssf-months — YHR NSSF → Monthly contributions: payment status per month.
 *
 *   GET              → { ok, items: [{ ym, status, rate?, paid_at?, receipt?, by? }], nssf: rates & wage bounds }
 *   PUT { ym, status: paid|pending, receipt?, by? } → mark a month paid (receipt / NSSF slip no.) or back to pending
 *   PUT { ym, rate }  → the month's NSSF exchange rate (KHR per USD)
 *   PUT { register: EMP-…, nssf_no } → record a person's NSSF number on workforce_master (after the agent registers them)
 * The amounts are calculated in the page from the same payroll lines as Payroll (payroll-calc.js).
 * Demo site (TEST FACTORY CO LTD): simulated — nothing is sent to the NSSF portal.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { NSSF, NSSF_MONTHS } from "@/lib/hr-payroll";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET() {
  try {
    const items = await (await getDb()).collection(NSSF_MONTHS).find({}, { projection: { _id: 0 } }).sort({ ym: -1 }).limit(120).toArray();
    return NextResponse.json({ ok: true, items, nssf: NSSF });
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    if (b.register !== undefined) {
      const emp = String(b.register || ""), nssf = typeof b.nssf_no === "string" ? b.nssf_no.trim().slice(0, 30) : "";
      if (!/^[A-Z]{2,5}-\d{4}-\d{3,5}$/.test(emp)) return bad("Pick a person.");
      if (!/^[0-9A-Za-z-]{6,30}$/.test(nssf)) return bad("Give the NSSF number.");
      const r = await (await getDb()).collection("workforce_master").updateOne({ no: emp }, { $set: { nssf_no: nssf, nssf_registered_at: new Date(), updatedAt: new Date() } });
      return r.matchedCount ? NextResponse.json({ ok: true }) : bad("Person not found.", 404);
    }
    const ym = String(b.ym || "");
    if (!YM.test(ym)) return bad("Pick a month.");
    const now = new Date();
    const col = (await getDb()).collection(NSSF_MONTHS);
    if (b.rate !== undefined && b.status === undefined) {
      const rate = Math.round(Number(b.rate));
      if (!(rate >= 3000 && rate <= 6000)) return bad("Exchange rate looks wrong (KHR per USD).");
      await col.updateOne({ ym }, { $set: { rate, updatedAt: now, demo: true }, $setOnInsert: { ym, status: "pending", createdAt: now } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }
    const paid = b.status === "paid";
    const receipt = typeof b.receipt === "string" ? b.receipt.trim().slice(0, 60) : "";
    if (paid && !receipt) return bad("Give the NSSF payment slip / receipt number.");
    const by = typeof b.by === "string" && b.by.trim() ? b.by.trim().slice(0, 60) : "HR officer";
    await col.updateOne(
      { ym },
      { $set: paid ? { status: "paid", paid_at: now, receipt, by, updatedAt: now, demo: true } : { status: "pending", receipt: "", by, updatedAt: now, demo: true }, $setOnInsert: { ym, createdAt: now } },
      { upsert: true },
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
