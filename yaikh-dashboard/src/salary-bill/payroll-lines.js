import React from "react";
/* Payroll lines for YHR Payroll (Direct / Indirect) and Payroll Bill — Gamini 2026-12-16, demo TEST FACTORY CO LTD.
 * Builds on yhr/payroll-calc.js (the TexLink-style payslip line: basic, OT 150/200%, attendance bonus, seniority,
 * transport, meal, rice, other, bonus, retro − absence, late/early, unpaid hours, NSSF 2%, TOS, union fees, other).
 * Adds here:
 *   - department + group from the person's job title (HR Settings → Departments), the same split as Benefits
 *     Direct / Indirect (/api/hr-benefit-people); workforce `section` only as a fallback.
 *     Gamini 12-16: Indirect = office incl. Production / Mechanic / Warehouse / Packing Office (managers, asst
 *     managers, senior supervisors), paid once on the 10th; Direct = production supervisors and below, paid
 *     $100 by the 25th + the balance on the 10th.
 *   - pay schedule per group (setting): twice = p1 first payment (advance) + p2 balance; monthly = m one payment
 *   - advance rule (setting): % of basic or a fixed $; nobody hired after the 15th gets a first payment
 *   - unpaid leave from /api/hr-leave?unpaid=YYYY-MM when it exists
 *   - pay method (bank / cash) — DEMO: fake bank + masked account, stable per person
 * Line shape (frozen into /api/payroll-runs when a department is checked; the payslip reads the same numbers):
 *   every payLine() field + { group, period, dept_name, line, advance_p1, unpaid_leave_days, unpaid_leave_ded,
 *   pay_method: "bank"|"cash", bank, account, att_source: "demo"|"scan" }
 *   p1 lines: { …head, period:"p1", basic, rule, gross = net = first payment, total_ded 0 }
 */
import { payLine, latestProfiles, demoAttendance, r2, DEFAULT_RATE } from "../yhr/payroll-calc";

export const API_RUNS = "/api/payroll-runs";
export const API_BILLS = "/api/payroll-bills";
export const COMPANY = "TEST FACTORY CO LTD";

/** workforce `section` → HR Settings department name. Office staff are split by position. */
const SECTION_DEPT = {
  Sewing: "Sewing", Cutting: "Cutting", Finishing: "Packing & Finishing", Packing: "Packing & Finishing", Warehouse: "Warehouse",
  Maintenance: "Maintenance", Production: "Production", Security: "Security", QC: "Quality", QA: "Quality", Quality: "Quality",
  Merchandising: "Merchandising", Planning: "Planning", Shipping: "Shipping", HR: "HR", Accounting: "Accounting",
  Compliance: "Compliance", Management: "Management", Admin: "Admin", IT: "IT",
};
const OFFICE_OF = { Production: "Production Office", Cutting: "Production Office", Sewing: "Production Office", "Packing & Finishing": "Packing Office", Warehouse: "Warehouse Office", Maintenance: "Mechanic Office" };
export function deptOf(p) {
  const pos = String(p.position || "");
  const base = SECTION_DEPT[p.section];
  if (/manager|senior supervisor|clerk/i.test(pos)) {
    if (/production|cutting|sewing/i.test(pos)) return "Production Office";
    if (OFFICE_OF[base]) return OFFICE_OF[base];
  }
  if (/cleaner|auntie|aunty|janitor|housekeep|canteen|cook|driver|gardener/i.test(pos)) return "Admin"; // Gamini: admin workers, cleaners, aunties → indirect
  if (p.section === "Office") {
    if (/\bHR\b|human/i.test(pos)) return "HR";
    if (/compliance/i.test(pos)) return "Compliance";
    if (/\bIT\b/i.test(pos)) return "IT";
    if (/account|financ/i.test(pos)) return "Accounting";
    return "Admin";
  }
  return SECTION_DEPT[p.section] || p.section || "Admin";
}

/** Fallback when /api/hr-departments is down — same as lib/hr-departments.ts DEFAULT_DEPARTMENTS. */
const FALLBACK_DEPTS = [
  ["Management", "indirect", "គណៈគ្រប់គ្រង"], ["Merchandising", "indirect", "ផ្នែកទំនិញ"], ["Planning", "indirect", "ផែនការ"],
  ["Quality", "indirect", "គុណភាព"], ["Shipping", "indirect", "ដឹកជញ្ជូន"], ["Admin", "indirect", "រដ្ឋបាល"], ["HR", "indirect", "ធនធានមនុស្ស"],
  ["Compliance", "indirect", "អនុលោមភាព"], ["Accounting", "indirect", "គណនេយ្យ"], ["IT", "indirect", "ព័ត៌មានវិទ្យា"],
  ["Production Office", "indirect", "ការិយាល័យផលិតកម្ម"], ["Mechanic Office", "indirect", "ការិយាល័យមេកានិក"], ["Warehouse Office", "indirect", "ការិយាល័យឃ្លាំង"], ["Packing Office", "indirect", "ការិយាល័យវេចខ្ចប់"],
  ["Production", "direct", "ផលិតកម្ម"], ["Warehouse", "direct", "ឃ្លាំង"], ["Cutting", "direct", "កាត់"], ["Sewing", "direct", "ដេរ"],
  ["Packing & Finishing", "direct", "វេចខ្ចប់ និងបញ្ចប់"], ["Maintenance", "indirect", "ជួសជុល"], ["Security", "indirect", "សន្តិសុខ"],
].map(([name, group, km], i) => ({ name, group, km, order: i }));

/* Production section tree (Gamini 12-17) — Direct payroll sections, each paid twice (25th + 10th).
 * Department (approval block) → sub-section → team. Shared HR data is untouched: the place is derived here from
 * the person's line / position (Sewing Line-N → Team N, Section A = 1–10, B = 11–20, C = 21–30; F-Line-N → Team N). */
export const DIRECT_TREE = {
  Warehouse: [["Fabric warehouse", []], ["Accessories warehouse", []]],
  Cutting: [["Fabric relaxing", []], ["Cutting", []], ["Preparation", []], ["Transport", []]],
  Sewing: [["Section A", range(1, 10)], ["Section B", range(11, 20)], ["Section C", range(21, 30)]],
  "Packing & Finishing": [["Finishing", range(1, 8)], ["Packing", range(1, 8)], ["Export warehouse", []]],
};
function range(a, b) { return Array.from({ length: b - a + 1 }, (_, i) => `Team ${a + i}`); }
export function placeOf(p, dept, team) {
  const pos = String(p.position || "");
  const num = Number((String(team || p.line || "").match(/(\d+)/) || [])[1]) || 0;
  const h = hash(p.no || "");
  const boss = /supervisor|manager/i.test(pos);
  // a real sub-section on the person (workforce_master.sub_section) wins over guessing from the title
  const own = String(p.sub_section || "").trim();
  const node = own && DIRECT_TREE[dept]?.find(([n]) => n === own);
  if (node) return { sub: own, team: num && node[1].includes(`Team ${num}`) ? `Team ${num}` : "" };
  if (dept === "Sewing") return num ? { sub: num <= 10 ? "Section A" : num <= 20 ? "Section B" : "Section C", team: `Team ${num}` } : { sub: "Section A", team: "" };
  if (dept === "Packing & Finishing") {
    if (/export/i.test(pos)) return { sub: "Export warehouse", team: "" };
    return { sub: /pack/i.test(pos) ? "Packing" : "Finishing", team: num ? `Team ${num}` : "" };
  }
  if (dept === "Cutting") {
    if (/relax/i.test(pos)) return { sub: "Fabric relaxing", team: "" };
    if (/prep|bundl|number/i.test(pos)) return { sub: "Preparation", team: "" };
    if (/transport|trolley/i.test(pos)) return { sub: "Transport", team: "" };
    return { sub: boss ? "Cutting" : DIRECT_TREE.Cutting[h % 4][0], team: "" };
  }
  if (dept === "Warehouse") return { sub: /access|trim/i.test(pos) ? "Accessories warehouse" : /fabric/i.test(pos) ? "Fabric warehouse" : DIRECT_TREE.Warehouse[h % 2][0], team: "" };
  return { sub: team || "", team: "" }; // e.g. Merchandising Team 1–3, QA team
}

const BANKS = ["ABA", "ABA", "ABA", "ACLEDA", "Wing"];
function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
/** DEMO pay method: office, supervisors and up → bank; production workers ~80% bank, the rest cash. */
export function payMethodOf(p, group) {
  const h = hash(p.no || "");
  const cash = group === "direct" && !["supervisor", "leader", "management", "executive"].includes(p.role) && h % 5 === 0;
  if (cash) return { pay_method: "cash", bank: "", account: "" };
  return { pay_method: "bank", bank: BANKS[h % BANKS.length], account: `*** ${String(h % 1000).padStart(3, "0")} ${String((h >> 10) % 1000).padStart(3, "0")}` };
}

/** First month whose late / early deduction uses the Attendance Hub's HR-confirmed hours. Approved / paid months never change. */
export const CONFIRM_FROM = "2026-12";
const lastDay = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();

export function firstPayment(basic, hire, ym, settings) {
  if (hire && hire.slice(0, 7) === ym && Number(hire.slice(8, 10)) > 15) return 0;
  const a = settings?.advance || { mode: "fixed", fixed_usd: 100 };
  return r2(a.mode === "fixed" ? Math.min(basic, Number(a.fixed_usd) || 0) : (basic * (Number(a.pct) || 0)) / 100);
}

/** Load everything one month needs (tolerant: adjustments / leave may not exist yet).
 *  Memoised per month for 90 s so Payroll → Payroll Bill → TOS → payslip don't refetch ~1 MB each (audit 2026-12-21). */
const MONTH_TTL = 90_000;
const monthMemo = new Map();
export function loadMonth(ym) {
  const hit = monthMemo.get(ym);
  if (hit && Date.now() - hit.at < MONTH_TTL) return hit.p;
  const p = fetchMonth(ym).catch((e) => { monthMemo.delete(ym); throw e; });
  monthMemo.set(ym, { at: Date.now(), p });
  return p;
}

/** Shown while a month loads: a few grey bars instead of a bare "Loading…" line. */
export function LoadingSkeleton({ label }) {
  return (
    <div className="space-y-2 animate-pulse" aria-busy="true" aria-label={label}>
      <div className="grid grid-cols-5 gap-2">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-200" />)}</div>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-9 rounded-lg bg-slate-200/80" />)}
      <div className="text-center text-slate-400 text-xs pt-1">{label}</div>
    </div>
  );
}

async function fetchMonth(ym) {
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [wf, bp, adj, deps, leave, split, pp, attF, incF] = await Promise.all([
    get("/api/workforce-master?status=active"), get(`/api/benefit-profiles?month=${ym}`), get(`/api/hr-pay-adjustments?ym=${ym}`),
    get("/api/hr-departments"), get(`/api/hr-leave?unpaid=${ym}`), get(`/api/hr-benefit-people?month=${ym}`), get("/api/hr-pay-profiles"), get(`/api/hr-attendance?payroll=${ym}`), get(`/api/hr-incentives?payroll=${ym}`),
  ]);
  if (!wf?.ok || !bp?.ok) throw new Error("Could not load staff or benefit profiles.");
  const depts = (deps?.ok && deps.items?.length ? deps.items : FALLBACK_DEPTS).map((d, i) => ({ name: d.name, km: d.km || "", group: d.group === "direct" ? "direct" : "indirect", order: d.order ?? i }));
  // person → department / team, exactly as Benefits Direct / Indirect shows them
  const home = new Map();
  ((split?.ok && split.departments) || []).forEach((g) => (g.people || []).forEach((x) => home.set(x.no, { dept: g.dept, group: g.group, team: x.line || "", titleKey: x.titleKey, basic: Number(x.basic) || 0, personal: !!x.personal })));
  ((split?.ok && split.departments) || []).forEach((g) => { if (!depts.some((d) => d.name === g.dept)) depts.push({ name: g.dept, km: g.km || "", group: g.group, order: g.order ?? 999 }); });
  return {
    ym, people: wf.items || [], prof: latestProfiles(bp.items), home,
    titles: new Map(((pp?.ok && pp.items) || []).map((t) => [t.key, t])),
    // scan attendance only when the feed covers the whole month (a part month would under-pay); else demo values
    att: attF?.ok && attF.through >= `${ym}-${String(lastDay(ym)).padStart(2, "0")}` ? new Map((attF.items || []).map((x) => [x.employee_no, x])) : null,
    workingDays: Number(leave?.working_days) || 26,
    // released / paid incentives of the month (line incentive + special allowances), paid with the final payment
    incentive: new Map(((incF?.ok && incF.items) || []).map((x) => [x.employee_no, Number(x.incentive_usd) || 0])),
    adj: new Map(((adj?.ok && adj.items) || []).map((x) => [x.employee_no, x])),
    unpaid: new Map(((leave?.ok && leave.items) || []).map((x) => [x.employee_no, Number(x.unpaid_days) || 0])),
    depts, leaveLive: !!leave?.ok, adjLive: !!adj?.ok,
  };
}

/** All lines of one group + period for the month, each with dept_name. */
/* Allowance labels (Pay & benefits keys) for the Extended view. */
export const ALW_LABEL = {
  attendance: ["Attendance bonus", "រង្វាន់វត្តមាន"], transport: ["Transport $7", "ធ្វើដំណើរ"], transport_temp: ["Transport top-up", "ធ្វើដំណើរបន្ថែម"],
  seniority: ["Seniority", "អតីតភាព"], ot_meal: ["OT meal", "អាហារថែមម៉ោង"], meal: ["Meal", "អាហារ"], travel: ["Travel", "ធ្វើដំណើរការងារ"],
  dorm: ["Housing", "ស្នាក់នៅ"], phone: ["Phone", "ទូរស័ព្ទ"], child: ["Child / milk", "កូន"], position: ["Position", "មុខតំណែង"], skill: ["Skill", "ជំនាញ"],
};
const OT_SECTIONS = ["Sewing", "Cutting", "Finishing", "QC", "Warehouse", "Production", "Maintenance", "Packing", "Shipping"];
const yearsAt = (hire, end) => { if (!hire) return 0; const a = new Date(`${hire}T00:00:00Z`), b = new Date(`${end}T00:00:00Z`); let y = b.getUTCFullYear() - a.getUTCFullYear(); if (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())) y -= 1; return Math.max(0, y); };
const seniorityBonus = (y) => (y >= 1 ? Math.min(Math.floor(y) + 1, 11) : 0); // $2 in the 2nd year … $11 (lib/hr-pay.ts)

/** Pay inputs for one person in one tab: the job title's Pay & benefits profile (HR Settings) + the person's basic
 *  (personal raises included), filtered by the tab's allowance list; falls back to the old benefit-profiles record.
 *  DIRECT = worker-style (daily/hourly basis, OT from attendance, garment-sector allowances);
 *  INDIRECT = staff-style (fixed monthly salary, staff allowances, OT only for OT-eligible titles). */
function payInputs(ctx, p, group, settings, end) {
  const h = ctx.home?.get(p.no);
  const old = ctx.prof.get(p.no);
  // a title not in the job-title list (e.g. "Recruiter"): pay the person's basic, no title allowances — HR should add the title
  const t = h && (ctx.titles?.get(h.titleKey) || (h.basic > 0 && !old ? { allowances: [], ot: { eligible: group === "direct" }, missing: true } : null));
  const otRule = settings?.ot?.[group] || "eligible";
  if (!t) {
    if (!old) return null;
    const otOk = otRule !== "none";
    return { bp: old, person: otOk ? p : { ...p, section: "Office" }, alw: null, otOk, source: "benefit-profile" };
  }
  const on = new Set(settings?.allowances?.[group] || []);
  const years = yearsAt(p.hire_date, end);
  const A = {};
  (t.allowances || []).forEach((a) => {
    if (!a.on || !on.has(a.key)) return;
    if (a.key === "seniority") A.seniority = seniorityBonus(years);
    else if (a.unit === "month") A[a.key] = Number(a.amount) || 0;
    else if (a.unit === "ot_day") A[a.key] = 0; // filled after attendance
    // "year" (seniority indemnity, Jun/Dec) is not part of the monthly run
  });
  const otOk = otRule !== "none" && !!t.ot?.eligible;
  const person = otOk ? { ...p, section: OT_SECTIONS.includes(p.section) ? p.section : "Production", role: ["manager", "management", "gm"].includes(p.role) ? "staff" : p.role } : { ...p, section: "Office" };
  if ("ot_meal" in A) {
    const sc = ctx.att?.get(p.no);
    const at = sc ? { ot150_h: Number(sc.ot_h) || 0 } : demoAttendance(person, ctx.ym);
    const otDays = Math.ceil(((at.ot150_h || 0) + (at.ot_sun_h || 0) + (at.ot_hol_h || 0) + (at.ot_night_h || 0)) / 2);
    const rule = (t.allowances || []).find((a) => a.key === "ot_meal");
    A.ot_meal = r2(otDays * (Number(rule?.amount) || 0));
  }
  const basic = h.basic || Number(old?.base_salary_usd) || Number(t.basic) || 0;
  const bp = {
    base_salary_usd: basic,
    attendance_bonus_usd: A.attendance || 0,
    seniority_usd: A.seniority || 0,
    transport_usd: r2((A.transport || 0) + (A.transport_temp || 0) + (A.travel || 0) + (A.dorm || 0)),
    meal_usd: r2((A.meal || 0) + (A.ot_meal || 0)),
    rice_allowance_usd: 0,
    other_usd: r2((A.phone || 0) + (A.position || 0) + (A.skill || 0) + (A.child || 0)),
    personal_applied: h.personal ? ["personal"] : [],
  };
  const alw = Object.fromEntries(Object.entries(A).map(([k, v]) => [`alw_${k}`, r2(v)]));
  return { bp, person, alw, otOk, source: t.missing ? "no-job-title" : "pay-benefits", title_key: h.titleKey };
}

/** Everyone payable this month (active, hired by month end, with pay inputs) → { direct: [...], indirect: [...], none: [...] }. */
export function headcountCheck(ctx, settings) {
  const end = `${ctx.ym}-${String(lastDay(ctx.ym)).padStart(2, "0")}`;
  const groupOf = new Map(ctx.depts.map((d) => [d.name, d.group]));
  const act = ctx.people.filter((p) => p.status === "active" && (!p.hire_date || p.hire_date <= end));
  const out = { total: act.length, direct: 0, indirect: 0, none: [] };
  act.forEach((p) => {
    const h = ctx.home?.get(p.no); const dept = h?.dept || deptOf(p); const g = h?.group || groupOf.get(dept) || "indirect";
    if (!payInputs(ctx, p, g, settings, end)) out.none.push(p.name_en || p.no); else out[g] += 1;
  });
  return out;
}

/** All lines of one group + period for the month, each with dept_name, sub-section and team. */
export function buildLines(ctx, group, period, settings) {
  const { ym } = ctx;
  const rate = Number(settings?.rate) || DEFAULT_RATE;
  const end = `${ym}-${String(lastDay(ym)).padStart(2, "0")}`;
  const groupOf = new Map(ctx.depts.map((d) => [d.name, d.group]));
  return ctx.people
    .filter((p) => p.status === "active" && (!p.hire_date || p.hire_date <= end))
    .map((p) => { const h = ctx.home?.get(p.no); const dept = h?.dept || deptOf(p); return { p, dept, g: h?.group || groupOf.get(dept) || "indirect", team: h?.team || p.line || "" }; })
    .filter(({ g }) => g === group)
    .map((x) => ({ ...x, inp: payInputs(ctx, x.p, group, settings, end) }))
    .filter(({ inp }) => inp)
    .map(({ p, dept, team, inp }) => {
      const { bp, person, alw } = inp;
      const sc = ctx.att?.get(p.no);
      // HR-confirmed deduction hours apply from Dec 2026 (months not yet approved); older months keep the minutes rule
      const hrc = ym >= CONFIRM_FROM ? { ded_h_confirmed: sc?.deduction_h_confirmed ?? null, possible_ded_h: Number(sc?.possible_deduction_h) || 0 } : {};
      const a0 = sc ? { ...(ctx.adj.get(p.no) || {}), ...hrc, att: { absent_days: Number(sc.absent) || 0, late_min: Number(sc.late_min) || 0, early_min: Number(sc.early_min) || 0, ot150_h: inp.otOk ? Number(sc.ot_h) || 0 : 0, ot_sun_h: 0, ot_hol_h: 0, ot_night_h: 0 } } : ctx.adj.get(p.no);
      const inc = ctx.incentive?.get(p.no) || 0;
      const a = inc ? { ...(a0 || {}), incentive_usd: inc } : a0;
      const basic = Number(bp.base_salary_usd || 0);
      const adv1 = firstPayment(basic, p.hire_date, ym, settings);
      const pm = payMethodOf(p, group);
      const place = placeOf(p, dept, team);
      const extra = { group, period, dept_name: dept, line: team, sub: place.sub, team: place.team, role: p.role || "", ...pm, alw_incentive: period === "p1" ? 0 : r2(inc), att_source: sc ? "scan" : "demo", calc: group === "direct" ? "worker" : "staff", pay_source: inp.source, ot_eligible: inp.otOk, ...(alw || {}) };
      if (period === "p1") {
        const head = payLine(person, bp, a, ym, rate, "advance");
        return { ...head, ...extra, basic, rule: settings?.advance?.mode === "pct" ? `${settings.advance.pct}% of basic` : `$${settings?.advance?.fixed_usd ?? 100} advance`, advance_p1: adv1, gross: adv1, total_ded: 0, advance: 0, net: adv1, net_khr: Math.round(adv1 * rate) };
      }
      const l = payLine(person, bp, a, ym, rate, "final");
      const ulDays = Math.min(ctx.unpaid.get(p.no) || 0, Math.max(0, l.worked_days));
      const ulDed = r2(ulDays * (basic / (ctx.workingDays || 26))); // same as the Leave page: basic ÷ working days × unpaid days
      const total_ded = r2(l.total_ded + ulDed);
      const advance = r2((period === "p2" ? adv1 : 0) + Number(l.mid_advance || 0));
      const net = r2(l.gross - total_ded - advance);
      return { ...l, ...extra, advance_p1: period === "p2" ? adv1 : 0, unpaid_leave_days: ulDays, unpaid_leave_ded: ulDed, total_ded, advance, net, net_khr: Math.round(net * rate) };
    })
    .sort((x, y) => String(x.sub).localeCompare(String(y.sub), undefined, { numeric: true }) || String(x.team).localeCompare(String(y.team), undefined, { numeric: true }) || String(x.name_en).localeCompare(String(y.name_en)));
}

export function totalsOf(lines) {
  const t = { people: lines.length, gross: 0, total_ded: 0, advance: 0, net: 0, nssf_emp: 0, nssf_er: 0, tos: 0, ot_pay: 0, allow_total: 0, bank_net: 0, bank_people: 0, cash_net: 0, cash_people: 0 };
  lines.forEach((l) => {
    ["gross", "total_ded", "advance", "net", "nssf_emp", "nssf_er", "tos", "ot_pay", "allow_total"].forEach((k) => { t[k] += Number(l[k] || 0); });
    if (l.pay_method === "cash") { t.cash_net += l.net; t.cash_people += 1; } else { t.bank_net += l.net; t.bank_people += 1; }
  });
  Object.keys(t).forEach((k) => { t[k] = r2(t[k]); });
  return t;
}

/** Group lines by department in HR Settings order. */
export function byDept(lines, depts) {
  const order = new Map(depts.map((d, i) => [d.name, d.order ?? i]));
  const m = new Map();
  lines.forEach((l) => { if (!m.has(l.dept_name)) m.set(l.dept_name, []); m.get(l.dept_name).push(l); });
  return [...m.entries()].sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99)).map(([dept, ls]) => ({ dept, km: depts.find((d) => d.name === dept)?.km || "", lines: ls }));
}

export const PERIOD_LABEL = { p1: "1st payment", p2: "2nd payment", m: "Monthly" };
export const PERIOD_KM = { p1: "បើកលើកទី១", p2: "បើកលើកទី២", m: "ប្រចាំខែ" };
export const GROUP_LABEL = { direct: "Direct", indirect: "Indirect" };
export const GROUP_KM = { direct: "បៀវត្សផ្ទាល់", indirect: "បៀវត្សប្រយោល" };
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const ymLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const dLabel = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : "—");
// stored times are UTC ISO; show them in Phnom Penh time (UTC+7)
export const atLabel = (s) => { if (!s) return ""; const d = new Date(s); if (isNaN(d)) return String(s); const t = new Date(d.getTime() + 7 * 3600e3).toISOString(); return `${dLabel(t.slice(0, 10))} ${t.slice(11, 16)}`; };
export const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const money0 = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
/** Demo signers (FAKE names). */
export const SIGNERS = [
  { name: "Sok Dara", role: "Payroll clerk" },
  { name: "Keo Malis", role: "HR Manager" },
  { name: "Lim Sopheak", role: "Finance" },
  { name: "Heng Vuthy", role: "General Manager" },
];
export function monthsAround(today) {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  return Array.from({ length: 8 }, (_, i) => { const d = new Date(Date.UTC(y, m - 1 + 1 - i, 1)); return d.toISOString().slice(0, 7); });
}
export function csvDownload(name, rows) {
  const esc = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const CSV_COLS = [
  ["employee_no", "Emp no"], ["name_en", "Name"], ["dept_name", "Department"], ["line", "Line"], ["position", "Position"],
  ["basic", "Basic"], ["worked_days", "Days worked"], ["base_days", "Base days"], ["ot150_h", "OT 150% h"], ["ot_sun_h", "Sun h"], ["ot_hol_h", "Hol h"], ["ot_pay", "OT $"],
  ["att_bonus", "Attendance bonus"], ["seniority", "Seniority"], ["transport", "Transport/housing"], ["meal", "Meal"], ["rice", "Rice"], ["other_allow", "Other allowance"],
  ["one_time_bonus", "One-time bonus"], ["incentive", "Incentive"], ["retro_pay", "Retro pay"], ["gross", "Gross"], ["absence_ded", "Absence"], ["late_ded", "Late/early"], ["unpaid_ded", "Unpaid hours"],
  ["unpaid_leave_ded", "Unpaid leave"], ["nssf_emp", "NSSF employee"], ["tos", "TOS"], ["union_fees", "Union fees"], ["other_ded", "Other deduction"], ["total_ded", "Total deductions"],
  ["advance", "Advance (paid 25th)"], ["net", "Net"], ["net_khr", "Net KHR"], ["pay_method", "Pay"], ["bank", "Bank"], ["account", "Account"],
];
