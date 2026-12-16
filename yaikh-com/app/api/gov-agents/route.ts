/* /api/gov-agents — YHR LACMS / FWCMS / NSSF form-handling agents (demo: SIMULATED runs).
 *
 *   GET ?portal=lacms|fwcms|nssf → { ok, today, portal, commands: [{…command, items, pending}],
 *                                   jobs, dues, rates? }
 *   POST { portal, command, employee_nos?: string[] }
 *        → creates GA-YYYY-NNNN in `gov_agent_jobs`; the run moves
 *          queued → login → filling → submitted → done as it is read back.
 * Never calls a government portal and never takes a password: in the real system
 * the agent drives a Chrome where the user signed in themselves.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { GOV_JOBS, PORTALS, PORTAL_KEYS, NSSF_RATES, SIM_STEPS, type PortalKey, type ItemSource } from "@/lib/gov-agents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Db = Awaited<ReturnType<typeof getDb>>;
type Item = { employee_no: string; name_en?: string; name_kh?: string; section?: string; line?: string | null; position?: string; date?: string; nationality?: string; wage_usd?: number; sent?: boolean; note?: string };
type Job = {
  no: string; portal: PortalKey; command: string; items: Item[]; status: string;
  log: { at: string; step: string }[]; result?: { receipt?: string; note?: string; error?: string };
  by?: string; demo?: boolean; sim?: boolean; createdAt: Date; updatedAt: Date;
};

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const FINAL = new Set(["done", "failed"]);

async function sources(db: Db, today: string) {
  const wf = db.collection("workforce_master");
  const proj = { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, hire_date: 1, nationality: 1 };
  const active = await wf.find({ status: "active" }, { projection: proj }).sort({ hire_date: -1 }).limit(3000).toArray();
  const toItem = (p: Record<string, unknown>, date?: string): Item => ({
    employee_no: String(p.no), name_en: p.name_en as string, name_kh: p.name_kh as string, section: p.section as string,
    line: (p.line as string) || null, position: p.position as string, date: date ?? (p.hire_date as string), nationality: p.nationality as string,
  });
  const since30 = addDays(today, -30), since60 = addDays(today, -60), since90 = addDays(today, -90);
  // Foreign staff come from YHR Visa & Work Permit (hr_foreigners); the workforce nationality is the fallback.
  const nextYear = Number(today.slice(0, 4)) + 1;
  const fdocs = await db.collection("hr_foreigners").find({}, { projection: { _id: 0, employee_no: 1, name_en: 1, nationality: 1, position: 1, department: 1, join_date: 1, workPermits: 1 } }).limit(2000).toArray();
  const OK = new Set(["applied", "approved", "issued", "renewing"]);
  const foreignAll: Record<string, unknown>[] = fdocs.length
    ? fdocs.map((f) => {
        const wp = ((f.workPermits || []) as { year: number; status: string }[]).find((w) => w.year === nextYear);
        return { no: f.employee_no, name_en: f.name_en, section: f.department, position: f.position, hire_date: f.join_date, nationality: f.nationality,
          sent: !!wp && OK.has(wp.status), note: `${nextYear} permit: ${wp?.status || "none"}` };
      })
    : active.filter((p) => p.nationality && p.nationality !== "KH");
  const leavers = await db.collection("hr_resignations").find({ last_day: { $gte: since60, $lte: today } }, { projection: { _id: 0 } }).sort({ last_day: -1 }).limit(500).toArray();
  const bps = await db.collection("benefit_profiles").find({ effective_to: null }, { projection: { _id: 0, employee_no: 1, base_salary_usd: 1 } }).toArray();
  const wage = new Map(bps.map((b) => [String(b.employee_no), Number(b.base_salary_usd) || 0]));
  const out: Record<ItemSource, Item[]> = {
    none: [],
    // started in the last 30 days (people who start later are not due yet)
    new_hires: active.filter((p) => { const d = String(p.hire_date || ""); return d >= since30 && d <= today; }).map((p) => toItem(p)),
    leavers: leavers.map((r) => ({ employee_no: String(r.employee_no), name_en: r.name_en, name_kh: r.name_kh, section: r.department, line: r.line || null, position: r.position, date: r.last_day })),
    foreign: foreignAll.map((p) => ({ ...toItem(p), ...(p.note ? { note: String(p.note), sent: !!p.sent } : {}) })),
    foreign_new: foreignAll.filter((p) => { const d = String(p.hire_date || ""); return d >= since90 && d <= today; }).map((p) => toItem(p)),
    nssf_all: active.map((p) => ({ ...toItem(p), wage_usd: wage.get(String(p.no)) || 0 })),
    headcount: [],
  };
  const by = (k: string) => active.reduce<Record<string, number>>((m, p) => { const v = String(p[k] || "—"); m[v] = (m[v] || 0) + 1; return m; }, {});
  return { out, headcount: { total: active.length, bySex: by("sex"), byNationality: by("nationality"), byDept: by("section") } };
}

/** Move a simulated run forward to where it should be now; persist when it changes. */
async function advance(db: Db, j: Job): Promise<Job> {
  if (!j.sim || FINAL.has(j.status)) return j;
  const secs = (Date.now() - new Date(j.createdAt).getTime()) / 1000;
  const reached = SIM_STEPS.filter((s) => secs >= s.at);
  const last = reached[reached.length - 1];
  if (!last || last.status === j.status) return j;
  const log = reached.map((s) => ({ at: new Date(new Date(j.createdAt).getTime() + s.at * 1000).toISOString(), step: s.step }));
  const upd: Partial<Job> = { status: last.status, log, updatedAt: new Date() };
  if (last.status === "done") {
    const ymd = todayPP().replace(/-/g, "");
    upd.result = { receipt: `${PORTALS[j.portal].name}-${ymd}-${j.no.slice(-4)}`, note: `Demo: simulated run — ${j.items.length || "no"} record(s) sent. The real agent drives the portal in your browser.` };
  }
  await db.collection(GOV_JOBS).updateOne({ no: j.no }, { $set: upd });
  return { ...j, ...upd };
}

async function nextNo(db: Db) {
  const y = todayPP().slice(0, 4);
  const last = await db.collection(GOV_JOBS).find({ no: { $regex: `^GA-${y}-` } }).sort({ no: -1 }).limit(1).toArray();
  const n = last.length ? Number(String(last[0].no).slice(-4)) + 1 : 1;
  return `GA-${y}-${String(n).padStart(4, "0")}`;
}

/** A few past runs so the demo shows history, including failures with their reasons. */
async function seed(db: Db, portal: PortalKey, src: Record<ItemSource, Item[]>) {
  const col = db.collection<Job>(GOV_JOBS);
  if (await col.countDocuments({ portal, demo: true })) return;
  const pick = (s: ItemSource, n: number) => src[s].slice(0, n);
  const mk = (command: string, at: string, status: "done" | "failed", items: Item[], result: Job["result"]): Omit<Job, "no"> => ({
    portal, command, items, status, result, by: "demo seed", demo: true, sim: false,
    log: [
      { at: `${at}T02:00:00.000Z`, step: "Opened the portal — signed in by HR." },
      { at: `${at}T02:01:10.000Z`, step: status === "done" ? "Filled and submitted the form." : "Stopped — see the reason." },
    ],
    createdAt: new Date(`${at}T02:00:00.000Z`), updatedAt: new Date(`${at}T02:01:10.000Z`),
  });
  const seeds: Omit<Job, "no">[] =
    portal === "nssf" ? [
      mk("monthly_declaration", "2026-12-08", "done", pick("nssf_all", 12), { receipt: "NSSF-20261208-0001", note: "November 2026 wages declared for all insured staff (sample of 12 shown)." }),
      mk("pay_contribution", "2026-12-12", "done", [], { receipt: "NSSF-20261212-0002", note: "November contributions paid by bank transfer — approved by the finance manager." }),
      mk("register_employee", "2026-12-14", "failed", pick("new_hires", 2), { error: "The portal asked for a one-time code (OTP) on the owner's phone. The agent waits for a person — sign in, enter the code, then run again." }),
    ] : portal === "lacms" ? [
      mk("declare_new_hires", "2026-12-05", "done", pick("new_hires", 3), { receipt: "LACMS-20261205-0003", note: "3 new contracts added to the staff list." }),
      mk("payroll_book", "2026-11-28", "done", [], { receipt: "LACMS-20261128-0004", note: "Payroll book template downloaded (Prakas 113/25)." }),
      mk("check_status", "2026-12-15", "failed", [], { error: "LACMS was under maintenance (the page showed 'Service temporarily unavailable'). Try again later." }),
    ] : [
      mk("quota_request", "2025-11-20", "done", pick("foreign", 4), { receipt: "FWCMS-20251120-0005", note: "2026 quota requested for 4 foreign staff." }),
      mk("renew_permit", "2026-03-18", "failed", pick("foreign", 2), { error: "Upload rejected: the patent tax certificate had expired. Upload the current certificate in Documents, then run again." }),
      mk("renew_permit", "2026-03-20", "done", pick("foreign", 2), { receipt: "FWCMS-20260320-0007", note: "2 permits renewed for 2026 after the new certificate was uploaded." }),
    ];
  for (const s of seeds) await col.insertOne({ ...s, no: await nextNo(db) } as Job);
}

function dues(portal: PortalKey, today: string, pending: Record<string, number>) {
  const [y, m] = today.split("-").map(Number);
  const out: { label: string; date: string; note?: string; level: "due" | "info" | "overdue" }[] = [];
  if (portal === "nssf") {
    const pay = `${y}-${String(m).padStart(2, "0")}-15`;
    const next = today <= pay ? pay : `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-15`;
    out.push({ label: "Monthly contributions due", date: next, level: "due", note: "Occupational risk + health care (+ pension), by the 15th of the next month." });
    if (pending.register_employee) out.push({ label: `${pending.register_employee} new employee(s) not yet registered`, date: today, level: "overdue", note: "Register within 3 days of the start date." });
    if (pending.deregister_leaver) out.push({ label: `${pending.deregister_leaver} leaver(s) still on the NSSF list`, date: today, level: "due" });
  } else if (portal === "lacms") {
    out.push({ label: "Half-year self-declaration", date: m <= 6 ? `${y}-06-30` : `${y}-12-31`, level: "due", note: "June and December each year (end of month assumed — confirm)." });
    if (pending.declare_new_hires) out.push({ label: `${pending.declare_new_hires} new contract(s) not on the staff list`, date: today, level: "overdue", note: "Due within 7 days of signing." });
    if (pending.declare_leavers) out.push({ label: `${pending.declare_leavers} leaver(s) not declared`, date: today, level: "due" });
  } else {
    out.push({ label: pending.renew_permit ? `Work permit renewals due — ${pending.renew_permit} not applied yet` : "Work permit renewals due", date: `${m >= 4 ? y + 1 : y}-03-31`, level: "due", note: "Every foreign worker, each year." });
    out.push({ label: "Next quota window", date: `${m >= 12 ? y + 1 : y}-09-01`, level: "info", note: "Foreign Manpower Quota for the following year: 1 Sep – 30 Nov." });
    if (pending.new_work_permit) out.push({ label: `${pending.new_work_permit} new arrival(s) without a permit`, date: today, level: "overdue", note: "Apply within 90 days of arrival." });
  }
  return out;
}

export async function GET(req: Request) {
  try {
    const portal = new URL(req.url).searchParams.get("portal") as PortalKey;
    if (!PORTAL_KEYS.includes(portal)) return bad("Unknown portal.");
    const db = await getDb();
    const today = todayPP();
    const { out, headcount } = await sources(db, today);
    await seed(db, portal, out);
    const raw = await db.collection<Job>(GOV_JOBS).find({ portal }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(60).toArray();
    const jobs = await Promise.all(raw.map((j) => advance(db, j as Job)));
    const def = PORTALS[portal];
    const pendingCount: Record<string, number> = {};
    const commands = def.commands.map((c) => {
      const items = out[c.items] || [];
      let pending = items;
      if (c.declares) {
        const sent = new Set(jobs.filter((j) => j.command === c.key && j.status === "done").flatMap((j) => j.items.map((i) => i.employee_no)));
        pending = items.filter((i) => !sent.has(i.employee_no) && !i.sent);
      }
      pendingCount[c.key] = c.declares ? pending.length : 0;
      const lastRun = jobs.find((j) => j.command === c.key) || null;
      return { ...c, items, pending: c.declares ? pending.map((i) => i.employee_no) : null, lastRun: lastRun && { no: lastRun.no, status: lastRun.status, at: lastRun.createdAt } };
    });
    return NextResponse.json({
      ok: true, today, portal: { ...def, commands: undefined }, commands, jobs, headcount,
      dues: dues(portal, today, pendingCount),
      rates: portal === "nssf" ? NSSF_RATES : undefined,
    });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const portal = b.portal as PortalKey;
  if (!PORTAL_KEYS.includes(portal)) return bad("Unknown portal.");
  const cmd = PORTALS[portal].commands.find((c) => c.key === b.command);
  if (!cmd) return bad("Unknown command.");
  const wanted = Array.isArray(b.employee_nos) ? (b.employee_nos as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 3000) : null;
  try {
    const db = await getDb();
    const col = db.collection<Job>(GOV_JOBS);
    if ((await col.countDocuments({ portal, status: { $nin: ["done", "failed"] } })) >= 5) return bad("The agent already has 5 runs going on this portal — wait for one to finish.", 429);
    const { out } = await sources(db, todayPP());
    let items = out[cmd.items] || [];
    if (wanted) { const w = new Set(wanted); items = items.filter((i) => w.has(i.employee_no)); }
    if (cmd.items !== "none" && cmd.items !== "headcount" && !items.length) return bad("Nothing to send for this command.");
    const now = new Date();
    const job: Job = {
      no: await nextNo(db), portal, command: cmd.key, items, status: "queued",
      log: [{ at: now.toISOString(), step: SIM_STEPS[0].step }], by: "HR (demo)", demo: true, sim: true, createdAt: now, updatedAt: now,
    };
    await col.insertOne({ ...job });
    return NextResponse.json({ ok: true, job });
  } catch (e) {
    return fail(e);
  }
}
