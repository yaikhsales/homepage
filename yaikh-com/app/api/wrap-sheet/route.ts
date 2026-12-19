/* /api/wrap-sheet — YHR employee Wrap Sheet (Gamini 2026-12-18): ONE profile for the whole life of an employee.
 * Contract Management, Performance Evaluation, My Team (Profile) and the Worker directory all open this same view.
 *
 *   GET ?no=EMP-…&viewer=hr|EMP-…   → { ok, today, person, profile, contracts, attendance, salary, timeline,
 *                                       performance, training, discipline, access, chain }
 *
 * Sources (no copies — each section reads the module that owns it):
 *   profile     inductions.data (the 13-tab induction) else workforce_master
 *   contracts   contracts (type probation/FDC/UDC, start/end, renewal, sign_state, history)
 *   attendance  /api/hr-attendance ?month (stored hr_attendance_days) for months from ATT_FROM; hr_leave_requests
 *               (approved, by type); hr_gate_passes (approved). Months before Yai = "imported" monthly summary.
 *   salary      /api/hr-benefit-people ?no — the SAME basic Payroll uses (title basic → personal raises in
 *               hr_benefit_overrides by effective date → minimum wage floor); monthly net / gross / incentive /
 *               allowances from frozen payroll_runs lines.
 *   timeline    hire, minimum-wage steps, personal raises (overrides history — performance raises approved in
 *               /api/hr-perf-evals write there), level_history, title_history, contract issues/renewals.
 *   performance hr_perf_evals (every type) — average trend.
 *   training    hr_training_sessions attendees + hr_training_programs.
 *   discipline  hr_discipline { no, employee_no, date, kind: verbal|written|final, reason, by, ack } + evals with
 *               recommendation "warning".
 * Access: salary sections (salary, raise amounts in timeline/performance) only for HR, the person's management
 * chain (supervisor → … → GM) and the person themself. Others get salary: null, access.salary false.
 * Profile: a plain staff/worker viewer who is not the person, HR or in the chain gets { denied: true } only
 * ("Only HR and their managers can open this profile"); leaders outside the chain see it without salary.
 * Demo site: the viewer comes from the query (mac.tl must take it from the signed-in user).
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { ATT_FROM } from "@/lib/hr-attendance";
import { LEAVES, LEAVE_TYPES, daysInMonth, supervisorFor } from "@/lib/hr-leave";
import { PASSES } from "@/lib/hr-gatepass";
import { PERF_EVALS } from "@/lib/hr-perf";
import { CONTRACTS, todayPP, statusOf } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
const bad = (m: string, s = 400) => NextResponse.json({ ok: false, error: m }, { status: s });
type Doc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/* Garment-sector minimum wage history (Prakas) — the floor under a title basic. */
const MIN_HIST = [
  { from: "2023-01-01", usd: 200 }, { from: "2024-01-01", usd: 204 }, { from: "2025-01-01", usd: 208 },
  { from: "2026-01-01", usd: 210 }, { from: "2027-01-01", usd: 212 },
];
const minOn = (d: string) => [...MIN_HIST].reverse().find((m) => m.from <= d)?.usd || 0;
const ymOf = (d: string) => d.slice(0, 7);
function lastMonths(today: string, n: number): string[] {
  const [y, m] = today.split("-").map(Number); const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const t = new Date(Date.UTC(y, m - 1 - i, 1)); out.push(t.toISOString().slice(0, 7)); }
  return out;
}
function rnd(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
const workdays = (ym: string) => { let n = 0; const [y, m] = ym.split("-").map(Number); const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); for (let d = 1; d <= last; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() !== 0) n++; return n; };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const no = String(u.searchParams.get("no") || "");
  const viewer = String(u.searchParams.get("viewer") || "hr");
  if (!EMP.test(no)) return bad("bad no");
  const db = await getDb();
  const today = todayPP();
  const people = await db.collection<Doc>("workforce_master").find({ status: { $ne: "deleted" } }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, section: 1, line: 1, position: 1, status: 1 } }).toArray();
  const p = await db.collection<Doc>("workforce_master").findOne({ no }, { projection: { _id: 0 } });
  if (!p) return bad("not found", 404);

  // ---- who may see salary: HR, the person, their management chain
  const active = people.filter((x) => x.status === "active");
  const chain: { no: string; name: string; position: string }[] = [];
  let cur: Doc | undefined = p; const seen = new Set([no]);
  for (let i = 0; i < 6 && cur; i++) {
    const s = supervisorFor(cur as never, active as never);
    if (!s || seen.has(s.no)) break;
    seen.add(s.no); const sp = people.find((x) => x.no === s.no);
    chain.push({ no: s.no, name: s.name, position: sp?.position || "" }); cur = sp;
    if (/general manager|managing director|\bceo\b/i.test(sp?.position || "")) break; // top of the chain
  }
  const vp = people.find((x) => x.no === viewer);
  const isHR = viewer === "hr" || (vp && /^(HR)$/i.test(vp.section || "")) || (vp && /\bHR\b|human resource/i.test(vp.position || ""));
  const canSalary = !!(isHR || viewer === no || chain.some((c) => c.no === viewer));
  const LEAD = /(supervisor|manager|head|leader|chief|director)/i;
  const vfull = vp ? await db.collection<Doc>("workforce_master").findOne({ no: viewer }, { projection: { _id: 0, role: 1, level: 1, position: 1 } }) : null;
  const viewerLeads = !!vfull && (LEAD.test(vfull.position || "") || ["management", "executive", "supervisor"].includes(String(vfull.role || "")) || /^(leader|supervisor)/.test(String(vfull.level || "")));
  const role = viewer === no ? "self" : isHR ? "hr" : chain.some((c) => c.no === viewer) ? "chain" : viewerLeads ? "leader" : "other";

  // demo viewer choices: HR, self, the chain, a leader outside the chain, a plain colleague
  const leader = active.find((x) => x.no !== no && LEAD.test(x.position || "") && !chain.some((c) => c.no === x.no) && !/HR/i.test(x.section || "") && x.section !== p.section)
    || active.find((x) => x.no !== no && LEAD.test(x.position || "") && !chain.some((c) => c.no === x.no) && !/HR/i.test(x.section || ""));
  const plain = active.find((x) => x.no !== no && x.section === p.section && !LEAD.test(x.position || "") && !chain.some((c) => c.no === x.no))
    || active.find((x) => x.no !== no && !LEAD.test(x.position || "") && !/HR/i.test(x.section || "") && !chain.some((c) => c.no === x.no));
  const viewers = [{ key: "hr", en: "HR" }, { key: no, en: `${p.name_en} (self)` }, ...chain.slice(0, 2).map((c) => ({ key: c.no, en: `${c.name} (${c.position || "manager"})` })),
    ...(leader ? [{ key: leader.no, en: `${leader.name_en} (${leader.position || "leader"}, other dept)` }] : []),
    ...(plain ? [{ key: plain.no, en: `${plain.name_en} (colleague, ${plain.position || "staff"})` }] : [])];
  // plain staff / workers open only their OWN sheet (it holds ID, address, family)
  if (role === "other") return NextResponse.json({ ok: true, denied: true, today,
    person: { no: p.no, name_en: p.name_en, name_kh: p.name_kh, position: p.position || "", section: p.section, line: p.line, hire_date: p.hire_date },
    access: { salary: false, profile: false, viewer, role }, viewers, message: "Only HR and their managers can open this profile." });

  // ---- internal reads of the owning modules (same numbers those pages show)
  // the app calls itself on its own port first (Railway: the public host is not reachable from inside), then the public origin
  const bases = [`http://127.0.0.1:${process.env.PORT || 3000}`, u.origin];
  const getJson = async (path: string) => {
    for (const b of bases) { try { const r = await fetch(b + path, { cache: "no-store", signal: AbortSignal.timeout(8000) }); if (r.ok) return await r.json(); } catch { /* next */ } }
    return null;
  };
  const months = lastMonths(today, 12);
  const hire = String(p.hire_date || "");
  const attMonths = months.filter((m) => m >= ymOf(ATT_FROM) && (!hire || m >= ymOf(hire)));
  const [ben, ...attRes] = await Promise.all([
    getJson(`/api/hr-benefit-people?no=${encodeURIComponent(no)}`),
    ...attMonths.map((m) => getJson(`/api/hr-attendance?employee_no=${encodeURIComponent(no)}&month=${m}`)),
  ]);

  const [ind, contract, leaves, passes, evals, sessions, programs, discipline, runs] = await Promise.all([
    db.collection<Doc>("inductions").find({ employee_no: no }).sort({ updatedAt: -1 }).limit(1).next(),
    db.collection<Doc>(CONTRACTS).findOne({ employee_no: no }, { projection: { _id: 0 } }),
    db.collection<Doc>(LEAVES).find({ employee_no: no, status: "approved" }, { projection: { _id: 0, no: 1, type: 1, from: 1, to: 1, half_day: 1, days: 1, reason: 1 } }).toArray(),
    db.collection<Doc>(PASSES).find({ employee_no: no }, { projection: { _id: 0, no: 1, date: 1, time_out: 1, time_back: 1, returning: 1, reason: 1, status: 1 } }).toArray(),
    db.collection<Doc>(PERF_EVALS).find({ employee_no: no }, { projection: { _id: 0 } }).sort({ review_date: 1 }).toArray(),
    db.collection<Doc>("hr_training_sessions").find({ "attendees.employee_no": no }, { projection: { _id: 0, no: 1, program: 1, date: 1, trainer: 1, status: 1, place: 1, "attendees.$": 1 } }).sort({ date: -1 }).toArray(),
    db.collection<Doc>("hr_training_programs").find({}, { projection: { _id: 0, key: 1, en: 1, km: 1, hours: 1, mandatory: 1 } }).toArray(),
    db.collection<Doc>("hr_discipline").find({ employee_no: no }, { projection: { _id: 0 } }).sort({ date: -1 }).toArray(),
    db.collection<Doc>("payroll_runs").find({ kind: "dept", "lines.employee_no": no }, { projection: { _id: 0, ym: 1, group: 1, period: 1, status: 1, "lines.$": 1 } }).toArray(),
  ]);

  // ---- profile: the induction's 13 tabs, else what the workforce record holds
  const d: Doc = ind?.data || {};
  const profile = {
    source: ind ? (ind.imported ? "imported" : "induction") : "workforce",
    induction_no: ind?.no || null,
    documents: Object.fromEntries(Object.entries(ind?.documents || {}).map(([k, x]) => [k, !!x])),
    data: { name_en: p.name_en, name_kh: p.name_kh, sex: p.sex, dob: p.dob, nationality: p.nationality, phone: p.phone, email: p.email,
      position: p.position, department: p.section, section: p.line, start_date: p.hire_date, nssf_no: p.nssf_no, id_card: p.id_card,
      bank_name_en: p.bank_name, bank_no_usd: p.bank_no_usd, ...d, photo_id: d.photo_id || p.photo_id || null },
  };

  if (!canSalary) for (const k of ["basic_salary", "allow", "pay_grade", "bank_name_en", "bank_no_usd", "experience"]) delete (profile.data as Doc)[k];

  // ---- attendance by month
  const ltKeys = LEAVE_TYPES.map((t) => t.key);
  const attByYm = new Map<string, Doc>();
  attMonths.forEach((m, i) => { const r = attRes[i] as Doc | null; if (r?.ok) attByYm.set(m, r); });
  const isDirect = /sewing|cutting|finishing|packing|warehouse|production/i.test(p.section || "");
  const attendance = months.map((ym) => {
    const leave: Record<string, number> = Object.fromEntries(ltKeys.map((k) => [k, 0]));
    for (const l of leaves) { const { days } = daysInMonth(l as never, ym); if (days) leave[l.type] = (leave[l.type] || 0) + days; }
    const gp = passes.filter((g) => String(g.date || "").startsWith(ym) && g.status !== "rejected" && g.status !== "cancelled").length;
    if (hire && ym < ymOf(hire)) return { ym, before_hire: true };
    const a = attByYm.get(ym);
    if (a) {
      const t = a.totals || {}; const days: Doc[] = a.days || [];
      return { ym, source: "scan", workdays: t.workdays, worked: t.present, late: t.late, late_min: t.late_min, early: days.filter((x) => Number(x.early_min) > 0).length, early_min: t.early_min,
        absent: t.absent, leave, leave_days: t.leave, ot_h: t.ot_h, worked_h: t.worked_h, gate_passes: gp, corrected: t.corrected };
    }
    // before Yai: the monthly summary imported from the previous time system (demo figures, stable per person+month)
    const r = (k: string) => rnd(`${no}|${ym}|${k}`);
    const wd = workdays(ym); const lv = Object.values(leave).reduce((s, x) => s + x, 0);
    const absent = r("a") > 0.85 ? 1 : 0; const late = Math.floor(r("l") * (isDirect ? 4 : 2)); const early = r("e") > 0.8 ? 1 : 0;
    return { ym, source: "imported", workdays: wd, worked: Math.max(0, wd - absent - lv), late, late_min: late * Math.round(4 + r("lm") * 10), early, early_min: early * 25,
      absent, leave, leave_days: lv, ot_h: isDirect ? Math.round(12 + r("o") * 30) : Math.round(r("o") * 6), worked_h: (wd - absent - lv) * 8, gate_passes: gp, corrected: 0 };
  });

  // ---- salary: the Payroll basic, monthly pay from frozen runs
  const history: Doc[] = (ben?.history || []).filter((h: Doc) => h.field === "basic").sort((a: Doc, b: Doc) => String(a.effective).localeCompare(String(b.effective)));
  const titleBasic = Number(ben?.titleProfile?.basic) || 0;
  const startBasic = history.length ? Number(history[0].old) : titleBasic;
  const floorPaid = titleBasic > 0 && titleBasic <= 212;
  const basicOn = (date: string) => {
    let b = floorPaid ? Math.max(titleBasic, minOn(hire || date)) : startBasic;
    for (const h of history) if (String(h.effective) <= date) b = Number(h.new);
    return floorPaid ? Math.max(b, minOn(date)) : b;
  };
  const payBy = new Map<string, Doc>();
  for (const r of runs) {
    const ln = r.lines?.[0]; if (!ln) continue;
    const m = payBy.get(r.ym) || { ym: r.ym, gross: 0, net: 0, incentive: 0, allowances: 0, ot_pay: 0, ded: 0, runs: [] as string[] };
    const alw = Object.entries(ln).filter(([k, v]) => k.startsWith("alw_") && k !== "alw_incentive" && typeof v === "number").reduce((s, [, v]) => s + Number(v), 0);
    m.gross += Number(ln.gross) || 0; m.net += Number(ln.net) || 0; m.incentive += Number(ln.alw_incentive) || 0; m.allowances += alw; m.ot_pay += Number(ln.ot_pay) || 0; m.ded += Number(ln.total_ded) || 0;
    m.runs.push(`${r.group}:${r.period}:${r.status}`); payBy.set(r.ym, m);
  }
  const money = (n: number) => Math.round(n * 100) / 100;
  const salaryMonths = months.map((ym) => {
    if (hire && ym < ymOf(hire)) return { ym, before_hire: true };
    const basic = basicOn(`${ym}-28`);
    const pr = payBy.get(ym);
    return { ym, basic, min_wage: minOn(`${ym}-01`), source: pr ? "payroll" : ym >= today.slice(0, 7) ? "open" : "imported",
      gross: pr ? money(pr.gross) : null, net: pr ? money(pr.net) : null, incentive: pr ? money(pr.incentive) : null, allowances: pr ? money(pr.allowances) : null, ot_pay: pr ? money(pr.ot_pay) : null, runs: pr?.runs || [] };
  });
  const resolved = ben?.resolved || null;
  const salary = canSalary ? {
    title: ben?.person?.title || p.position || "", title_key: ben?.person?.titleKey || null, title_basic: titleBasic,
    basic_now: basicOn(today), basic_next: basicOn("2099-12-31"), min_wage_now: minOn(today),
    allowances: (resolved?.allowances || []).filter((a: Doc) => a.on !== false).map((a: Doc) => ({ key: a.key, en: a.en, km: a.km, amount: a.amount, unit: a.unit, basis: a.basis })),
    months: salaryMonths, history,
  } : null;

  // ---- timeline: salary + promotions in one line
  const tl: Doc[] = [];
  if (hire) tl.push({ date: hire, kind: "hire", en: `Joined as ${(p.title_history?.[0]?.to) || p.position || "staff"}`, amount: canSalary ? basicOn(hire) : null, by: "HR" });
  if (floorPaid) for (const m of MIN_HIST) if (hire && m.from > hire) tl.push({ date: m.from, kind: "min_wage", en: "Minimum wage (Prakas)", old: canSalary ? minOn(String(Number(m.from.slice(0, 4)) - 1) + "-06-01") : null, new: canSalary ? m.usd : null, future: m.from > today, by: "MoLVT" });
  for (const h of history) tl.push({ date: h.effective, kind: "raise", en: `${h.reason || "Raise"}`, old: canSalary ? h.old : null, new: canSalary ? h.new : null, by: h.by, ref: h.ref || null, future: String(h.effective) > today });
  for (const l of p.level_history || []) if (l.ref !== "hire") tl.push({ date: l.effective, kind: "level", en: `Level ${l.from || "—"} → ${l.level}`, from: l.from, to: l.level, by: l.by || (String(l.ref || "").startsWith("PE-") ? "HR (evaluation)" : "HR"), ref: l.ref, future: String(l.effective) > today });
  for (const t of p.title_history || []) if (t.ref !== "hire") tl.push({ date: t.effective, kind: "title", en: `Promoted: ${t.from} → ${t.to}`, from: t.from, to: t.to, by: t.by || "HR", ref: t.ref, future: String(t.effective) > today });
  for (const h of contract?.history || []) if (h.action !== "signed") tl.push({ date: h.start || String(h.at).slice(0, 10), kind: "contract", en: `Contract ${h.action}: ${String(h.type || "").toUpperCase()}${h.end ? ` to ${h.end}` : ""}`, by: h.by, ref: h.note || null });
  tl.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const progBy = new Map(programs.map((x) => [x.key, x]));
  const training = sessions.map((s) => { const a = s.attendees?.[0] || {}; const pg: Doc = progBy.get(s.program) || {};
    return { no: s.no, program: s.program, en: pg.en || s.program, km: pg.km || "", hours: pg.hours || null, mandatory: !!pg.mandatory, date: s.date, trainer: s.trainer, status: s.status,
      attended: a.attended ?? null, result: a.result ?? null, score: a.score ?? null, cert_no: a.cert_no || null, expires: a.expires || null }; });

  const performance = evals.map((e) => ({
    no: e.no, type: e.type, part: e.part, period: e.period, review_date: e.review_date, evaluator: e.evaluator, title: e.title, level: e.level,
    scores: e.scores, average: e.average, rating: e.rating, result: e.result, recommendation: e.recommendation, comments: e.comments, score_comments: e.score_comments,
    status: e.status, proposed_level: e.proposed_level, proposed_title: e.proposed_title, ack: e.ack,
    increase: e.increase ? (canSalary ? e.increase : { mode: e.increase.mode, hidden: true }) : null,
    applied: e.applied ? (canSalary ? e.applied : { effective: e.applied.effective, hidden: true }) : null, level_applied: e.level_applied || null,
    approvals: { supervisor: e.supervisor || null, head: e.head || null, hr: e.hr || null },
  }));
  const disc = [...discipline, ...evals.filter((e) => e.recommendation === "warning").map((e) => ({ no: e.no, date: e.review_date, kind: "warning", reason: e.comments, by: e.evaluator, source: "evaluation" }))];

  return NextResponse.json({
    ok: true, today,
    person: { no: p.no, name_en: p.name_en, name_kh: p.name_kh, sex: p.sex, position: p.position || ben?.person?.title || "", section: p.section, line: p.line, hire_date: p.hire_date, status: p.status,
      level: p.level || null, role: p.role || null, worker_class: p.worker_class || (isDirect ? "Direct" : "Indirect"), nssf_no: p.nssf_no, photo_id: p.photo_id || d.photo_id || null, id_card: d.id_card || p.id_card || null },
    profile, contracts: contract ? { ...contract, state: statusOf(contract as never, today) } : null,
    attendance, salary, timeline: tl, performance, training, discipline: disc,
    access: { salary: canSalary, profile: true, viewer, role },
    chain, viewers,
  });
}
