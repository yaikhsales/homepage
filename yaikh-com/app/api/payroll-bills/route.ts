/* /api/payroll-bills — YHR Payroll Bill: the month's salaries to pay (spec in lib/payroll-runs.ts).
 *   Indirect monthly salary (one payment) + Direct salary payment 1 (by the 25th) and payment 2 (10th of next month)
 *   — or whatever the pay-schedule setting says.
 * Only APPROVED department payroll counts; departments still draft/checked show as pending.
 *
 *   GET ?ym=YYYY-MM   → { ok, ym, today, no, settings, payments: [{ key, group, period, due, status, history,
 *                         verified_by/at, gm_by/at, paid_by/at, paid_ref, group_approved,
 *                         live: totals of approved depts, frozen: totals at Finance verify,
 *                         depts: [{ dept, status, totals, approved_by, approved_at }] }] }
 *   GET ?ym&key=direct:p1&lines=1 → { ok, lines } approved lines of one payment (bank transfer file)
 *   GET (no ym)       → { ok, items: [{ ym, no, payments: { key: status } }] } recent months
 *   POST { ym, key, action: verify|gm_approve|pay|back, by, ref? }
 *     verify      draft → verified     Finance; needs the group sign-off (all its departments approved); freezes totals
 *     gm_approve  verified → gm_approved
 *     pay         gm_approved → paid   (ref = bank batch / cash voucher no.)
 *     back        verified|gm_approved → draft (payroll can then be unapproved and fixed)
 */
import { NextResponse } from "next/server";
import type { Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { RUNS, BILLS, loadSettings, paymentsOf, addTotals, cleanTotals, type Totals } from "@/lib/payroll-runs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const YM = /^\d{4}-\d{2}$/;
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n = 80) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function GET(req: Request) {
  try {
    const u = new URL(req.url).searchParams;
    const db = await getDb();
    const ym = u.get("ym") || "";
    if (!ym) {
      const items = await db.collection(BILLS).find({}, { projection: { _id: 0, ym: 1, no: 1, payments: 1 } }).sort({ ym: -1 }).limit(24).toArray();
      return NextResponse.json({ ok: true, items: items.map((b) => ({ ym: b.ym, no: b.no, payments: Object.fromEntries(Object.entries(b.payments || {}).map(([k, v]) => [k, (v as Document).status])) })) });
    }
    if (!YM.test(ym)) return bad("ym=YYYY-MM");
    const key = u.get("key");
    if (key && u.get("lines")) {
      const [group, period] = key.split(":");
      const docs = await db.collection(RUNS).find({ kind: "dept", ym, group, period, status: "approved" }, { projection: { _id: 0, dept: 1, lines: 1 } }).toArray();
      return NextResponse.json({ ok: true, lines: docs.flatMap((d) => (d.lines || []).map((l: Document) => ({ ...l, dept_name: d.dept }))) });
    }
    const settings = await loadSettings(db);
    const [bill, runs, groups] = await Promise.all([
      db.collection(BILLS).findOne({ ym }),
      db.collection(RUNS).find({ kind: "dept", ym }, { projection: { _id: 0, lines: 0, history: 0 } }).toArray(),
      db.collection(RUNS).find({ kind: "group", ym }, { projection: { _id: 0 } }).toArray(),
    ]);
    const payments = paymentsOf(settings, ym).map((p) => {
      const mine = runs.filter((r) => r.group === p.group && r.period === p.period);
      const approved = mine.filter((r) => r.status === "approved");
      const st = (bill?.payments?.[p.key] || {}) as Document;
      const g = groups.find((x) => x.group === p.group && x.period === p.period);
      return {
        ...p, ...st, status: st.status || "draft", history: st.history || [],
        group_approved: g ? { by: g.approved_by, at: g.approved_at, depts: g.depts } : null,
        live: addTotals(approved.map((r) => cleanTotals(r.totals))),
        frozen: st.totals || null,
        depts: mine.map((r) => ({ dept: r.dept, status: r.status, totals: cleanTotals(r.totals), approved_by: r.approved_by || null, approved_at: r.approved_at || null })),
      };
    });
    return NextResponse.json({ ok: true, ym, today: todayPP(), no: bill?.no || `PB-${ym}`, settings, payments });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return bad("JSON body required");
    const ym = str(b.ym, 7), key = str(b.key, 20), action = str(b.action, 20), by = str(b.by, 60) || "Finance";
    if (!YM.test(ym) || !/^(direct|indirect):(p1|p2|m)$/.test(key)) return bad("ym and key (e.g. direct:p1) are required");
    const db = await getDb();
    const settings = await loadSettings(db);
    const pay = paymentsOf(settings, ym).find((p) => p.key === key);
    if (!pay) return bad("That payment is not in this month's pay schedule (check Payroll settings).");
    const bills = db.collection(BILLS);
    const bill = await bills.findOne({ ym });
    const st = (bill?.payments?.[key] || {}) as Document;
    const status = st.status || "draft";
    const at = new Date().toISOString();
    const set: Document = {};
    const P = `payments.${key}`;

    if (action === "verify") {
      if (status !== "draft") return bad(`Already ${status}.`, 409);
      const g = await db.collection(RUNS).findOne({ kind: "group", ym, group: pay.group, period: pay.period });
      if (!g) return bad("Payroll for this payment is not fully approved yet (approve every department, then the group).", 409);
      const runs = await db.collection(RUNS).find({ kind: "dept", ym, group: pay.group, period: pay.period, status: "approved" }, { projection: { totals: 1 } }).toArray();
      const totals: Totals = addTotals(runs.map((r) => cleanTotals(r.totals)));
      Object.assign(set, { [`${P}.status`]: "verified", [`${P}.totals`]: totals, [`${P}.verified_by`]: by, [`${P}.verified_at`]: at });
    } else if (action === "gm_approve") {
      if (status !== "verified") return bad("Finance must verify first.", 409);
      Object.assign(set, { [`${P}.status`]: "gm_approved", [`${P}.gm_by`]: by, [`${P}.gm_at`]: at });
    } else if (action === "pay") {
      if (status !== "gm_approved") return bad("GM must approve first.", 409);
      Object.assign(set, { [`${P}.status`]: "paid", [`${P}.paid_by`]: by, [`${P}.paid_at`]: at, [`${P}.paid_ref`]: str(b.ref, 60) || null });
    } else if (action === "back") {
      if (!["verified", "gm_approved"].includes(status)) return bad("Only a verified or GM-approved payment goes back to draft.", 409);
      Object.assign(set, { [`${P}.status`]: "draft", [`${P}.totals`]: null, [`${P}.verified_by`]: null, [`${P}.verified_at`]: null, [`${P}.gm_by`]: null, [`${P}.gm_at`]: null });
    } else return bad("unknown action");

    await bills.updateOne(
      { ym },
      { $set: { ...set, [`${P}.due`]: pay.due, updatedAt: new Date() }, $push: { [`${P}.history`]: { action, by, at } } as never, $setOnInsert: { ym, no: `PB-${ym}`, createdAt: new Date() } },
      { upsert: true },
    );
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
