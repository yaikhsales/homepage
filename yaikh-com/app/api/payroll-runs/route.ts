/* /api/payroll-runs — YHR Payroll Direct / Indirect, department by department (spec in lib/payroll-runs.ts).
 *
 *   GET ?ym=YYYY-MM                 → { ok, ym, today, settings, payments[{key,group,period,due,bill_status}],
 *                                       runs[dept runs, no lines], groups[group approvals] }
 *   GET ?ym&group&period&dept       → { ok, item } one dept run with its frozen lines (null if still draft)
 *   GET ?ym&employee_no=EMP-…       → { ok, items[{group,period,dept,status,approved_at,line}] } — for the payslip
 *   GET ?settings=1                 → { ok, settings }
 *   GET ?period=YYYY-MM             → legacy monthly run records (old HR PA seed)
 *   POST { action, ym, group, period, dept?, by, lines?, totals?, depts?, settings? }
 *     check       draft → checked    (needs lines + totals: the clerk's view is frozen)
 *     approve     checked → approved (lines/totals may be re-sent)
 *     unapprove   approved → checked (refused once that payment is sent to Accounting, unless Accounting rejected it)
 *     reset       checked → draft    (drops the frozen lines)
 *     approve_group   every dept in `depts` approved → group approved
 *     unapprove_group (refused once billed)
 *     settings    save { schedule, advance, days, rate }
 */
import { NextResponse } from "next/server";
import type { Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import {
  RUNS, BILLS, SETTINGS, GROUPS, ALLOWANCE_KEYS, mergeSettings, paymentsOf, payKey, cleanTotals, loadSettings, paymentState,
} from "@/lib/payroll-runs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const YM = /^\d{4}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-[A-Z0-9]{3,6}$/;
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n = 80) => (typeof v === "string" ? v.trim().slice(0, n) : "");


export async function GET(req: Request) {
  try {
    const u = new URL(req.url).searchParams;
    const db = await getDb();
    if (u.get("settings")) return NextResponse.json({ ok: true, settings: await loadSettings(db) });

    const legacy = u.get("period");
    if (legacy && !u.get("ym")) {
      const items = await db.collection(RUNS).find({ period: legacy, kind: { $exists: false } }).limit(60).toArray();
      return NextResponse.json({ ok: true, count: items.length, items });
    }

    const ym = u.get("ym") || "";
    if (!YM.test(ym)) return bad("ym=YYYY-MM is required");
    const runs = db.collection(RUNS);

    const emp = u.get("employee_no");
    if (emp) {
      if (!EMP.test(emp)) return bad("bad employee_no");
      const docs = await runs.find({ kind: "dept", ym, "lines.employee_no": emp }, { projection: { _id: 0, group: 1, period: 1, dept: 1, status: 1, approved_at: 1, approved_by: 1, "lines.$": 1 } }).toArray();
      return NextResponse.json({ ok: true, ym, items: docs.map((d) => ({ group: d.group, period: d.period, dept: d.dept, status: d.status, approved_by: d.approved_by || null, approved_at: d.approved_at || null, line: d.lines?.[0] || null })) });
    }

    const dept = u.get("dept");
    if (dept) {
      const item = await runs.findOne({ kind: "dept", ym, group: u.get("group"), period: u.get("period"), dept }, { projection: { _id: 0 } });
      return NextResponse.json({ ok: true, item });
    }

    const settings = await loadSettings(db);
    const [list, groups, bill] = await Promise.all([
      runs.find({ kind: "dept", ym }, { projection: { _id: 0, lines: 0 } }).toArray(),
      runs.find({ kind: "group", ym }, { projection: { _id: 0 } }).toArray(),
      db.collection(BILLS).findOne({ ym }),
    ]);
    const payments = await Promise.all(paymentsOf(settings, ym).map(async (p) => {
      const ps = bill?.payments?.[p.key]?.status === "sent" ? await paymentState(db, ym, p.key) : null;
      return { ...p, bill_status: ps?.locked ? `sent · ${ps.acct}` : "draft", salary_bill_no: ps?.st?.salary_bill_no || null };
    }));
    return NextResponse.json({ ok: true, ym, today: todayPP(), settings, payments, runs: list, groups, bill_no: bill?.no || `PB-${ym}` });
  } catch (e) { return fail(e); }
}

function cleanLines(v: unknown) {
  if (!Array.isArray(v) || v.length > 600) return null;
  return v.map((l) => {
    const o: Record<string, string | number | boolean | null> = {};
    if (!l || typeof l !== "object") return o;
    Object.entries(l as Record<string, unknown>).slice(0, 90).forEach(([k, x]) => {
      if (!/^[a-z0-9_]{1,30}$/i.test(k)) return;
      if (typeof x === "number" && Number.isFinite(x)) o[k] = Math.round(x * 100) / 100;
      else if (typeof x === "string") o[k] = x.slice(0, 120);
      else if (typeof x === "boolean" || x === null) o[k] = x;
    });
    return o;
  });
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return bad("JSON body required");
    const action = str(b.action, 20);
    const by = str(b.by, 60) || "Payroll clerk";
    const db = await getDb();
    const runs = db.collection(RUNS);
    const now = new Date();

    if (action === "settings") {
      const s = mergeSettings(b.settings);
      if (!["twice", "monthly"].includes(s.schedule.direct) || !["twice", "monthly"].includes(s.schedule.indirect)) return bad("schedule is twice | monthly");
      s.advance.mode = s.advance.mode === "fixed" ? "fixed" : "pct";
      s.advance.pct = Math.min(100, Math.max(0, Number(s.advance.pct) || 0));
      s.advance.fixed_usd = Math.min(5000, Math.max(0, Number(s.advance.fixed_usd) || 0));
      (["p1", "p2", "m"] as const).forEach((k) => { s.days[k] = Math.min(28, Math.max(1, Math.round(Number(s.days[k]) || 1))); });
      (["direct", "indirect"] as const).forEach((g) => {
        s.allowances[g] = Array.isArray(s.allowances[g]) ? s.allowances[g].filter((k) => ALLOWANCE_KEYS.includes(k)) : [];
        s.ot[g] = s.ot[g] === "none" ? "none" : "eligible";
      });
      await db.collection(SETTINGS).updateOne({ _id: "settings" as unknown as Document["_id"] }, { $set: { ...s, by, updatedAt: now } }, { upsert: true });
      return NextResponse.json({ ok: true, settings: s });
    }

    const ym = str(b.ym, 7), group = str(b.group, 10), period = str(b.period, 3);
    if (!YM.test(ym) || !GROUPS.includes(group as never) || !["p1", "p2", "m"].includes(period)) return bad("ym, group (direct|indirect) and period (p1|p2|m) are required");
    const ps = await paymentState(db, ym, payKey(group, period));
    const locked = ps.locked;
    const billStatus = `sent to Accounting (${ps.acct})`;
    const at = now.toISOString();

    if (action === "approve_group" || action === "unapprove_group") {
      const key = { kind: "group", ym, group, period };
      if (action === "unapprove_group") {
        if (locked) return bad(`Already ${billStatus} — Accounting must reject it first.`, 409);
        await runs.deleteOne(key);
        return NextResponse.json({ ok: true });
      }
      const depts = Array.isArray(b.depts) ? b.depts.map((d: unknown) => str(d, 60)).filter(Boolean) : [];
      if (!depts.length) return bad("depts[] required");
      const ok = await runs.countDocuments({ kind: "dept", ym, group, period, dept: { $in: depts }, status: "approved" });
      if (ok !== depts.length) return bad(`${depts.length - ok} department(s) are not approved yet.`, 409);
      await runs.updateOne(key, { $set: { ...key, status: "approved", depts, approved_by: by, approved_at: at, updatedAt: now } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }

    const dept = str(b.dept, 60);
    if (!dept) return bad("dept required");
    const key = { kind: "dept", ym, group, period, dept };
    const cur = await runs.findOne(key);
    const status = cur?.status || "draft";
    const hist = { action, by, at };

    if (action === "check" || action === "approve") {
      if (locked) return bad(`This payment is already ${billStatus}.`, 409);
      if (action === "approve" && status !== "checked" && !b.lines) return bad("Check the department first.", 409);
      if (status === "approved") return bad("Already approved.", 409);
      const lines = b.lines ? cleanLines(b.lines) : null;
      if (b.lines && !lines) return bad("lines must be an array (max 600)");
      if (!lines && !cur?.lines) return bad("lines + totals required");
      const set: Document = { ...key, updatedAt: now };
      if (lines) { set.lines = lines; set.totals = cleanTotals(b.totals); }
      if (action === "check") { set.status = "checked"; set.checked_by = by; set.checked_at = at; }
      else {
        set.status = "approved"; set.approved_by = by; set.approved_at = at;
        if (status === "draft") { set.checked_by = by; set.checked_at = at; }
      }
      await runs.updateOne(key, { $set: set, $push: { history: hist } as never, $setOnInsert: { createdAt: now } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }
    if (action === "unapprove") {
      if (status !== "approved") return bad("Not approved.", 409);
      if (locked) return bad(`Already ${billStatus} — Accounting must reject it first.`, 409);
      await runs.updateOne(key, { $set: { status: "checked", approved_by: null, approved_at: null, updatedAt: now }, $push: { history: hist } as never });
      await runs.deleteOne({ kind: "group", ym, group, period }); // the group sign-off no longer holds
      return NextResponse.json({ ok: true });
    }
    if (action === "reset") {
      if (status !== "checked") return bad("Only a checked department goes back to draft.", 409);
      await runs.updateOne(key, { $set: { status: "draft", lines: [], totals: cleanTotals({}), checked_by: null, checked_at: null, updatedAt: now }, $push: { history: hist } as never });
      return NextResponse.json({ ok: true });
    }
    return bad("unknown action");
  } catch (e) { return fail(e); }
}
