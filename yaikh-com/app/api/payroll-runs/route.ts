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
 *
 * Payroll Management (Gamini 2026-12-21) — batches + activity feed on top of the same dept runs:
 *   GET ?feed=1                     → { ok, today, settings, months[{ ym, rows[batch rows] }] }  (Jan 2026 → now)
 *       row: { id, ym, group, period, dept, identity, people, net, gross, steps{prepared,hr,gm,paid}, deletable, hist, flagged }
 *   POST generate       { ym, group, period, dept?, scope, rate, people, totals, depts[], flagged[], bypass } → batch doc
 *   POST delete_batch   { ym, group, period, dept? } — removes the batch and ONLY the dept runs / group sign-off it created
 *                       (tagged created_by_batch at insert); runs that existed before are left as they are (unlinked).
 *                       Refused once a run or sign-off of its own is approved, or the payment is with Accounting.
 *   check / approve / approve_group accept batch_id: a doc INSERTED by that call is tagged created_by_batch.
 *   POST mark_paid      { ym, group, period, dept? } — after GM approval (demo)
 *   POST import_history — seeds Jan–Oct 2026 paid history batches (demo, idempotent; real runs never touched)
 */
import { NextResponse } from "next/server";
import type { Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import {
  RUNS, BILLS, SETTINGS, GROUPS, ALLOWANCE_KEYS, mergeSettings, paymentsOf, payKey, cleanTotals, loadSettings, paymentState, SALARY_BILLS,
} from "@/lib/payroll-runs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const YM = /^\d{4}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-[A-Z0-9]{3,6}$/;
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n = 80) => (typeof v === "string" ? v.trim().slice(0, n) : "");


const BATCH = "batch";
const TFC = "TFC";
const identityOf = (group: string, dept: string) => `${TFC}-${(dept || group).toUpperCase().replace(/&/g, "AND").replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
const HIST_FROM = "2026-01", HIST_TO = "2026-10";
let histSeeded = 0;
function hashStr(s: string) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
/** Demo history Jan–Oct 2026: one paid batch per payment, sized from Nov 2026's real runs (headcount grows over the year). */
async function seedHistory(db: Awaited<ReturnType<typeof getDb>>, force = false) {
  if (!force && Date.now() - histSeeded < 3600_000) return 0;
  histSeeded = Date.now();
  const runs = db.collection(RUNS);
  const yms = Array.from({ length: 10 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`);
  // one round of reads (settings, Nov sizes, what already exists), then one bulk upsert of what is missing
  const [settings, nov, haveRuns, haveHist] = await Promise.all([
    loadSettings(db),
    runs.find({ kind: "dept", ym: "2026-11" }, { projection: { _id: 0, group: 1, period: 1, totals: 1 } }).toArray(),
    runs.find({ kind: "dept", ym: { $in: yms } }, { projection: { _id: 0, ym: 1, group: 1, period: 1 } }).toArray(),
    runs.find({ kind: BATCH, ym: { $in: yms }, dept: "" }, { projection: { _id: 0, ym: 1, group: 1, period: 1 } }).toArray(),
  ]);
  const base: Record<string, { people: number; gross: number; net: number }> = {};
  nov.forEach((r) => { const k = payKey(r.group, r.period); base[k] ||= { people: 0, gross: 0, net: 0 }; base[k].people += Number(r.totals?.people) || 0; base[k].gross += Number(r.totals?.gross) || 0; base[k].net += Number(r.totals?.net) || 0; });
  const fallback: Record<string, { people: number; gross: number; net: number }> = { "direct:p1": { people: 270, gross: 27000, net: 27000 }, "direct:p2": { people: 270, gross: 86000, net: 58000 }, "indirect:m": { people: 90, gross: 61000, net: 55000 } };
  const has = new Set([...haveRuns, ...haveHist].map((r) => `${r.ym}|${r.group}|${r.period}`));
  const ops: Document[] = [];
  let n = 0;
  for (let m = 1; m <= 10; m++) {
    const ym = `2026-${String(m).padStart(2, "0")}`;
    for (const p of paymentsOf(settings, ym)) {
      const key = { kind: BATCH, ym, group: p.group, period: p.period, dept: "" };
      if (has.has(`${ym}|${p.group}|${p.period}`)) continue;
      const b = base[p.key]?.people ? base[p.key] : fallback[p.key] || fallback["indirect:m"];
      const jit = 1 + (((hashStr(`${ym}${p.key}`) % 41) - 20) / 1000);
      const grow = 0.86 + 0.014 * (m - 1);
      const people = Math.max(1, Math.round(b.people * grow));
      const per = (v: number) => (b.people ? v / b.people : 0);
      const gross = Math.round(per(b.gross) * people * jit * 100) / 100;
      const net = Math.round(per(b.net) * people * jit * 100) / 100;
      const due = String(p.due || `${ym}-25`);
      ops.push({ updateOne: { filter: key, upsert: true, update: { $setOnInsert: { ...key, hist: true, scope: p.group, identity: identityOf(p.group, ""), people, totals: { people, gross, net }, status: "paid",
        generated_by: "Payroll clerk (history)", generated_at: `${addDays(due, -4)}T09:00:00.000Z`, checked_at: `${addDays(due, -3)}T10:00:00.000Z`, approved_at: `${addDays(due, -2)}T15:00:00.000Z`, paid_at: `${due}T08:00:00.000Z`, createdAt: new Date() } } } });
    }
  }
  if (ops.length) n = (await runs.bulkWrite(ops as never, { ordered: false })).upsertedCount;
  return n;
}
function addDays(d: string, n: number) { const t = new Date(`${d.slice(0, 10)}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }

async function feed(db: Awaited<ReturnType<typeof getDb>>) {
  await seedHistory(db).catch(() => 0);
  const settings = await loadSettings(db);
  const today = todayPP();
  const runsC = db.collection(RUNS);
  const [runs, groups, batches, bills] = await Promise.all([
    runsC.find({ kind: "dept" }, { projection: { _id: 0, ym: 1, group: 1, period: 1, dept: 1, status: 1, created_by_batch: 1, "totals.people": 1, "totals.net": 1, "totals.gross": 1 } }).toArray(),
    runsC.find({ kind: "group" }, { projection: { _id: 0, ym: 1, group: 1, period: 1, status: 1, approved_at: 1, approved_by: 1, created_by_batch: 1 } }).toArray(),
    runsC.find({ kind: BATCH }, { projection: { _id: 0 } }).toArray(),
    db.collection(BILLS).find({}, { projection: { _id: 0, ym: 1, payments: 1 } }).toArray(),
  ]);
  const salNos = bills.flatMap((b) => Object.values((b.payments || {}) as Record<string, Document>).filter((x) => x?.status === "sent" && x.salary_bill_no).map((x) => String(x.salary_bill_no)));
  const sal = salNos.length ? await db.collection(SALARY_BILLS).find({ no: { $in: salNos } }, { projection: { _id: 0, no: 1, status: 1 } }).toArray() : [];
  const salSt = new Map(sal.map((x) => [String(x.no), String(x.status || "Submitted")]));
  const acctOf = (ym: string, g: string, p: string) => {
    const st = bills.find((b) => b.ym === ym)?.payments?.[payKey(g, p)];
    return st?.status === "sent" && st.salary_bill_no ? salSt.get(String(st.salary_bill_no)) || "Submitted" : null;
  };
  const rows = new Map<string, Document>();
  const rowKey = (ym: string, g: string, p: string, d: string) => `${ym}|${g}|${p}|${d}`;
  batches.forEach((b) => rows.set(rowKey(b.ym, b.group, b.period, b.dept || ""), { batch: b }));
  runs.forEach((r) => { const k = rowKey(r.ym, r.group, r.period, ""); if (!rows.has(k) && ![...rows.keys()].some((x) => x.startsWith(`${r.ym}|${r.group}|${r.period}|`))) rows.set(k, { batch: null }); });
  const out = [...rows.entries()].map(([k, v]) => {
    const [ym, group, period, dept] = k.split("|");
    const b = v.batch as Document | null;
    const rs = runs.filter((r) => r.ym === ym && r.group === group && r.period === period && (!dept || r.dept === dept));
    const gdoc = groups.find((g) => g.ym === ym && g.group === group && g.period === period);
    const acct = acctOf(ym, group, period);
    const want: string[] = dept ? [dept] : (b?.depts || []);
    const done = (st: string[]) => (want.length ? want.every((d) => rs.some((r) => r.dept === d && st.includes(r.status))) : rs.length > 0 && rs.every((r) => st.includes(r.status)));
    const hist = !!b?.hist;
    const gm = hist || (dept ? done(["approved"]) : !!gdoc);
    const hr = hist || gm || done(["checked", "approved"]);
    const paid = hist || !!b?.paid_at || acct === "Paid";
    const sum = (f: string) => Math.round(rs.reduce((s, r) => s + (Number(r.totals?.[f]) || 0), 0) * 100) / 100;
    const people = Number(b?.totals?.people ?? b?.people) || sum("people");
    const net = b?.totals?.net != null ? Number(b.totals.net) : sum("net");
    const gross = b?.totals?.gross != null ? Number(b.totals.gross) : sum("gross");
    const locked = !!acct && acct !== "Rejected";
    const own = b?.batch_id || "";
    const deletable = !!b && !hist && !b.paid_at && !locked && !(own && rs.some((r) => r.created_by_batch === own && r.status === "approved")) && !(own && gdoc?.created_by_batch === own);
    return {
      id: k, ym, group, period, dept, identity: b?.identity || identityOf(group, dept), scope: b?.scope || group, people, net, gross, hist,
      steps: { prepared: true, hr, gm, paid }, batch_id: own || null, acct, locked, deletable, flagged: (b?.flagged || []).length, bypass: !!b?.bypass, rate: b?.rate || null,
      generated_by: b?.generated_by || null, generated_at: b?.generated_at || null, paid_at: b?.paid_at || null, gm_by: gdoc?.approved_by || null, gm_at: gdoc?.approved_at || null,
      depts: rs.length, drafts: Math.max(0, (want.length || rs.length) - rs.length),
    };
  });
  const months = [...new Set(out.map((r) => r.ym))].sort().reverse().map((ym) => ({ ym, rows: out.filter((r) => r.ym === ym).sort((a, b) => (a.period + a.group + a.dept).localeCompare(b.period + b.group + b.dept)) }));
  return { ok: true, today, settings, months };
}

export async function GET(req: Request) {
  try {
    const u = new URL(req.url).searchParams;
    const db = await getDb();
    if (u.get("settings")) return NextResponse.json({ ok: true, settings: await loadSettings(db) });
    if (u.get("feed")) return NextResponse.json(await feed(db));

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
    const [list, groups, bill, batches] = await Promise.all([
      runs.find({ kind: "dept", ym }, { projection: { _id: 0, lines: 0 } }).toArray(),
      runs.find({ kind: "group", ym }, { projection: { _id: 0 } }).toArray(),
      db.collection(BILLS).findOne({ ym }),
      runs.find({ kind: BATCH, ym }, { projection: { _id: 0 } }).toArray(),
    ]);
    const payments = await Promise.all(paymentsOf(settings, ym).map(async (p) => {
      const ps = bill?.payments?.[p.key]?.status === "sent" ? await paymentState(db, ym, p.key) : null;
      return { ...p, bill_status: ps?.locked ? `sent · ${ps.acct}` : "draft", salary_bill_no: ps?.st?.salary_bill_no || null };
    }));
    return NextResponse.json({ ok: true, ym, today: todayPP(), settings, payments, runs: list, groups, batches, bill_no: bill?.no || `PB-${ym}` });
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

    if (action === "import_history") {
      const n = await seedHistory(db, true);
      return NextResponse.json({ ok: true, added: n });
    }

    const ym = str(b.ym, 7), group = str(b.group, 10), period = str(b.period, 3);
    if (!YM.test(ym) || !GROUPS.includes(group as never) || !["p1", "p2", "m"].includes(period)) return bad("ym, group (direct|indirect) and period (p1|p2|m) are required");
    const ps = await paymentState(db, ym, payKey(group, period));
    const locked = ps.locked;
    const billStatus = `sent to Accounting (${ps.acct})`;
    const at = now.toISOString();


    if (action === "generate" || action === "delete_batch" || action === "mark_paid") {
      const dept = str(b.dept, 60);
      const key = { kind: BATCH, ym, group, period, dept };
      const gdoc = await runs.findOne({ kind: "group", ym, group, period });
      const scopeRuns = await runs.find({ kind: "dept", ym, group, period, ...(dept ? { dept } : {}) }, { projection: { _id: 0, dept: 1, status: 1, created_by_batch: 1 } }).toArray();
      const cur = await runs.findOne(key);
      if (action === "generate") {
        if (locked) return bad(`This payment is already ${billStatus}.`, 409);
        if (cur?.hist) return bad("That month is closed history.", 409);
        if (!dept && gdoc) return bad("This payment is already GM-approved — open Review instead.", 409);
        if (dept && scopeRuns.some((r) => r.status === "approved")) return bad(`${dept} is already approved — open Review instead.`, 409);
        const totals = cleanTotals(b.totals);
        const depts = Array.isArray(b.depts) ? b.depts.map((d: unknown) => str(d, 60)).filter(Boolean).slice(0, 60) : [];
        const flagged = Array.isArray(b.flagged) ? b.flagged.map((d: unknown) => str(d, 20)).filter(Boolean).slice(0, 600) : [];
        const rate = Math.min(10000, Math.max(1000, Number(b.rate) || 4100));
        await runs.updateOne(key, { $set: { ...key, scope: str(b.scope, 60) || group, identity: identityOf(group, dept), people: totals.people || 0, totals, depts, flagged, bypass: !!b.bypass, rate, status: "prepared", generated_by: by, generated_at: at, updatedAt: now },
          $push: { history: { action: cur ? "regenerate" : "generate", by, at } } as never, $setOnInsert: { createdAt: now, batch_id: `B-${ym}-${group}-${period}${dept ? `-${identityOf(group, dept).slice(4)}` : ""}-${now.getTime().toString(36)}` } }, { upsert: true });
        const saved = await runs.findOne(key, { projection: { _id: 0, batch_id: 1 } });
        return NextResponse.json({ ok: true, identity: identityOf(group, dept), batch_id: saved?.batch_id || null, regenerated: !!cur });
      }
      if (action === "delete_batch") {
        if (!cur) return bad("No batch to delete here.", 404);
        if (cur.hist) return bad("History batches cannot be deleted.", 409);
        if (cur.paid_at) return bad("A paid batch cannot be deleted.", 409);
        if (locked) return bad(`Already ${billStatus}.`, 409);
        const own = String(cur.batch_id || "");
        // only what THIS batch created; runs that existed before it (any status) stay exactly as they are
        if (own && (scopeRuns.some((r) => r.created_by_batch === own && r.status === "approved") || gdoc?.created_by_batch === own)) return bad("This batch's approvals must be undone in Review first.", 409);
        const removed = own ? (await runs.deleteMany({ kind: "dept", ym, group, period, created_by_batch: own, status: { $ne: "approved" }, ...(dept ? { dept } : {}) })).deletedCount : 0;
        await runs.deleteOne(key);
        return NextResponse.json({ ok: true, removed_runs: removed, kept_runs: scopeRuns.length - removed });
      }
      const gmOk = dept ? scopeRuns.some((r) => r.status === "approved") : !!gdoc;
      if (!gmOk) return bad("GM approval comes first.", 409);
      await runs.updateOne(key, { $set: { ...key, identity: identityOf(group, dept), status: "paid", paid_by: by, paid_at: at, updatedAt: now }, $push: { history: { action: "paid", by, at } } as never, $setOnInsert: { createdAt: now, scope: group } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }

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
      const bid = str(b.batch_id, 80);
      await runs.updateOne(key, { $set: { ...key, status: "approved", depts, approved_by: by, approved_at: at, updatedAt: now }, ...(bid ? { $setOnInsert: { created_by_batch: bid } } : {}) }, { upsert: true });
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
      const bid = str(b.batch_id, 80);
      await runs.updateOne(key, { $set: set, $push: { history: hist } as never, $setOnInsert: { createdAt: now, ...(bid ? { created_by_batch: bid } : {}) } }, { upsert: true });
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
