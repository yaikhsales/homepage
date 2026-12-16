/* /api/payroll-bills — YHR Payroll Bill: the month's money requests to Accounting (spec in lib/payroll-runs.ts).
 *   Direct payroll bill: Payment 1 ($100 advance, by the 25th) + Payment 2 (balance, 10th of next month)
 *   Indirect payroll bill: one payment on the 10th
 *   (whatever the Payroll pay-schedule settings say). Only APPROVED department payroll counts.
 *
 *   GET ?ym=YYYY-MM   → { ok, ym, today, no, settings, payments: [{ key, group, period, due, status: draft|sent,
 *                         salary_bill_no, sent_by, sent_at, acct: { status, updatedAt } | null, group_approved,
 *                         live: totals of approved depts, frozen: totals when sent,
 *                         depts: [{ dept, status, totals, approved_by, approved_at }] }] }
 *   GET ?ym&key=direct:p1&lines=1 → { ok, lines } approved lines of one payment (section totals, bank file)
 *   GET (no ym)       → { ok, items } recent months
 *   POST { ym, key, action: "send", by } → needs the group sign-off (every department approved); creates the
 *        Accounting salary bill SAL-YYYY-MM-D1|D2|IN (status Submitted → Accounting Verified → Finance Approved → Paid).
 *        If Accounting rejected it, "send" again makes SAL-…-R2.
 */
import { NextResponse } from "next/server";
import type { Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { RUNS, BILLS, SALARY_BILLS, SAL_SUFFIX, loadSettings, paymentsOf, addTotals, cleanTotals, paymentState, type Totals } from "@/lib/payroll-runs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const YM = /^\d{4}-\d{2}$/;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dl = (s: string) => `${Number(s.slice(8, 10))} ${MON[Number(s.slice(5, 7)) - 1]}`;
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
      return NextResponse.json({ ok: true, items: items.map((b) => ({ ym: b.ym, no: b.no, payments: Object.fromEntries(Object.entries(b.payments || {}).map(([k, v]) => [k, (v as Document).salary_bill_no || (v as Document).status])) })) });
    }
    if (!YM.test(ym)) return bad("ym=YYYY-MM");
    const key = u.get("key");
    if (key && u.get("lines")) {
      const [group, period] = key.split(":");
      const docs = await db.collection(RUNS).find({ kind: "dept", ym, group, period, status: "approved" }, { projection: { _id: 0, dept: 1, lines: 1 } }).toArray();
      return NextResponse.json({ ok: true, lines: docs.flatMap((d) => (d.lines || []).map((l: Document) => ({ ...l, dept_name: l.dept_name || d.dept }))) });
    }
    const settings = await loadSettings(db);
    const [bill, runs, groups] = await Promise.all([
      db.collection(BILLS).findOne({ ym }),
      db.collection(RUNS).find({ kind: "dept", ym }, { projection: { _id: 0, lines: 0, history: 0 } }).toArray(),
      db.collection(RUNS).find({ kind: "group", ym }, { projection: { _id: 0 } }).toArray(),
    ]);
    const nos = Object.values(bill?.payments || {}).map((v) => (v as Document).salary_bill_no).filter(Boolean);
    const sal = nos.length ? await db.collection(SALARY_BILLS).find({ no: { $in: nos } }, { projection: { _id: 0, no: 1, status: 1, updatedAt: 1, paidVia: 1 } }).toArray() : [];
    const payments = paymentsOf(settings, ym).map((p) => {
      const mine = runs.filter((r) => r.group === p.group && r.period === p.period);
      const approved = mine.filter((r) => r.status === "approved");
      const st = (bill?.payments?.[p.key] || {}) as Document;
      const g = groups.find((x) => x.group === p.group && x.period === p.period);
      const s = st.salary_bill_no ? sal.find((x) => x.no === st.salary_bill_no) : null;
      return {
        ...p, status: st.status === "sent" ? "sent" : "draft", salary_bill_no: st.salary_bill_no || null, sent_by: st.sent_by || null, sent_at: st.sent_at || null,
        acct: s ? { status: s.status, updatedAt: s.updatedAt, paidVia: s.paidVia || null } : null, history: st.history || [],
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
    const ym = str(b.ym, 7), key = str(b.key, 20), action = str(b.action, 20), by = str(b.by, 60) || "Payroll clerk";
    if (!YM.test(ym) || !/^(direct|indirect):(p1|p2|m)$/.test(key)) return bad("ym and key (e.g. direct:p1) are required");
    if (action !== "send") return bad("unknown action");
    const db = await getDb();
    const settings = await loadSettings(db);
    const pay = paymentsOf(settings, ym).find((p) => p.key === key);
    if (!pay) return bad("That payment is not in this month's pay schedule (check Payroll settings).");
    const ps = await paymentState(db, ym, key);
    if (ps.locked) return bad(`Already sent to Accounting as ${ps.st.salary_bill_no} (${ps.acct}).`, 409);
    const g = await db.collection(RUNS).findOne({ kind: "group", ym, group: pay.group, period: pay.period });
    if (!g) return bad("Only approved payroll can be sent: approve every department, then the group, in Payroll.", 409);
    const runs = await db.collection(RUNS).find({ kind: "dept", ym, group: pay.group, period: pay.period, status: "approved" }, { projection: { totals: 1 } }).toArray();
    const t: Totals = addTotals(runs.map((r) => cleanTotals(r.totals)));
    if (!t.people || !(t.net > 0)) return bad("Nothing approved to pay.", 409);

    const sal = db.collection(SALARY_BILLS);
    let no = `SAL-${ym}-${SAL_SUFFIX[key] || "X"}`;
    for (let i = 2; await sal.findOne({ no }); i++) no = `SAL-${ym}-${SAL_SUFFIX[key] || "X"}-R${i}`;
    const now = new Date();
    const label = pay.group === "direct"
      ? pay.period === "p1" ? `Direct payroll · Payment 1 (advance, by ${dl(pay.due)})` : pay.period === "p2" ? `Direct payroll · Payment 2 (balance, ${dl(pay.due)})` : `Direct payroll · monthly (${dl(pay.due)})`
      : pay.period === "m" ? `Indirect payroll · monthly (${dl(pay.due)})` : `Indirect payroll · Payment ${pay.period === "p1" ? 1 : 2} (${dl(pay.due)})`;
    await sal.insertOne({
      no, period: ym, cycle: label, headcount: t.people, gross: t.gross, nssf: t.nssf_emp, tax: t.tos, net: t.net,
      bank: t.bank_net, cash: t.cash_net, bank_people: t.bank_people, cash_people: t.cash_people,
      paidVia: null, status: "Submitted", date: todayPP(),
      note: `YHR Payroll Bill PB-${ym} · ${label} · ${t.people} people · bank $${t.bank_net.toFixed(2)} (${t.bank_people}) · cash $${t.cash_net.toFixed(2)} (${t.cash_people}) · sent by ${by}`,
      source: "yhr-payroll-bill", payroll_key: key, due: pay.due, attachments: [], createdAt: now, updatedAt: now,
    });
    const at = now.toISOString();
    const P = `payments.${key}`;
    await db.collection(BILLS).updateOne(
      { ym },
      { $set: { [`${P}.status`]: "sent", [`${P}.salary_bill_no`]: no, [`${P}.totals`]: t, [`${P}.sent_by`]: by, [`${P}.sent_at`]: at, [`${P}.due`]: pay.due, updatedAt: now },
        $push: { [`${P}.history`]: { action: "send", by, at, salary_bill_no: no } } as never, $setOnInsert: { ym, no: `PB-${ym}`, createdAt: now } },
      { upsert: true },
    );
    return NextResponse.json({ ok: true, salary_bill_no: no });
  } catch (e) { return fail(e); }
}
