/* YHR → Benefit Profile → "By contract type" + "Employee benefits" (Gamini 2026-12-21).
 * What a normal factory worker gets, by contract type (Probation · Intern · FDC · UDC — same order, badges and
 * contract rule as Employee Information / Contract Management), then one person's benefits with today's values.
 * Demo / illustrative only (TEST FACTORY CO LTD, fake people). Amounts come from the same sources Payroll uses:
 *   /api/hr-pay-profiles   allowance catalogue (attendance $10, transport $7 + $2.50, OT meal $0.50, child $9, seniority indemnity 15 days)
 *   /api/hr-benefit-people basic per person + the minimum wage in force ($210 in 2026, $212 from 1 Jan 2027)
 *   /api/hr-leave?register annual-leave accrued / taken / available (= the Attendance daily report's Annual Leave card)
 *   /api/workforce-master  the roster (contract type via contractKind)
 * NSSF rates as lib/hr-payroll NSSF (pension 2% + 2%, occupational risk 0.8% and health care 2.6% employer; KHR 600,000–1,500,000).
 * "Edit policy" overrides are kept in this browser only (localStorage).
 */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, X, CircleDot, Search, Settings2, Users, Wallet, CalendarClock, Hourglass, ArrowRight, RotateCcw, Info } from "lucide-react";
import { contractKind, KIND_LABEL, KIND_TONE } from "./EmployeeMaster";
import { useTranslation } from "../translate/TranslationContext";
import { tb, fmtDate } from "./benefit-i18n";

const KINDS = ["probation", "intern", "fdc", "udc"];
const POLICY_KEY = "yaikh-benefit-policy-v1";
const PRODUCTION = new Set(["Sewing", "Cutting", "Finishing", "Packing", "Packing & Finishing", "QC", "Warehouse", "Maintenance", "Production"]);
const SPECIALISED = /mechanic|technician|electrician|engineer|qc|quality|marker|pattern|sample/i;
const NSSF = { floor: 600000, ceiling: 1500000, pensionEe: 0.02, pensionEr: 0.02, risk: 0.008, health: 0.026 };

const usd = (n) => `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const usd0 = (n) => `$${Math.round(Number(n || 0)).toLocaleString()}`;
const D = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00Z`) : null);
const addMonths = (dt, m) => { const x = new Date(dt); x.setUTCMonth(x.getUTCMonth() + m); return x; };
const todayPP = () => { const t = new Date(Date.now() + 7 * 3600e3); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())); };
const monthsBetween = (a, b) => Math.max(0, (b - a) / (30.44 * 864e5));
const seniorityBonus = (years) => (years >= 1 ? Math.min(Math.floor(years) + 1, 11) : 0);
const initials = (n) => String(n || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
const get = (u) => fetch(u).then((r) => r.json()).then((j) => { if (j && j.ok === false) throw new Error(j.error || "error"); return j; });

export const DEFAULT_POLICY = { minWage: 210, minWageProbation: 208, minWage2027: 212, attendance: 10, transport: 7, transportTemp: 2.5, otMeal: 0.5, child: 9, siDays: 15, fdcPct: 5, internStipend: 120, rate: 4100 };

function loadOverrides() { try { return JSON.parse(localStorage.getItem(POLICY_KEY) || "{}") || {}; } catch { return {}; } }

/* Probation length by job: workers 1 month, specialised 2, staff 3 (Labour Law Art. 68). */
function probationMonths(p) {
  if (SPECIALISED.test(`${p.position || ""} ${p.skill_grade || ""}`)) return 2;
  return PRODUCTION.has(p.section) ? 1 : 3;
}
/* Notice period on termination (Labour Law Art. 75) by length of service. */
function noticeFor(kind, months) {
  if (kind === "probation") return "None during probation";
  if (kind === "intern") return "Per internship agreement";
  if (kind === "fdc") return months > 12 ? "15 days before contract end" : months > 6 ? "10 days before contract end" : "None (contract ≤ 6 months)";
  if (months < 6) return "7 days";
  if (months < 24) return "15 days";
  if (months < 60) return "1 month";
  if (months < 120) return "2 months";
  return "3 months";
}

/* The benefit matrix: one row per benefit, a [status, detail] per contract type. status: yes | no | partial. */
export function buildMatrix(P, L) {
  const x = (en, vars) => tb(L, en, vars);
  const c = (st, en, vars) => [st, x(en, vars)];
  const law = (a) => x("Labour Law Art. {a}", { a });
  const mw = { a: usd0(P.minWage), b: usd0(P.minWage2027) };
  const allow = ["{a} + {b} / month", { a: usd(P.transport), b: usd(P.transportTemp) }];
  const att = ["{a} / month, no unauthorised absence", { a: usd(P.attendance) }];
  const meal = ["Factory canteen · OT meal {a} per OT day", { a: usd(P.otMeal) }];
  const sen = "$2 / month in year 2, +$1 a year, max $11";
  const ot = "150% working days · 200% night, rest day, holiday";
  const al = "1.5 days / month (18 / year) + 1 day per 3 years";
  const mat = "90 days · employer 50% after 1 year · NSSF 70%";
  const nssf = "Pension 2% employee + 2% employer · risk 0.8% + health 2.6% employer";
  const ppe = "Uniform, mask, gloves, scissors guard";
  const med = "Factory infirmary & nurse, first aid";
  const nurse = ["2 × 30 min breaks · nursing room · child allowance {a} / month", { a: usd0(P.child) }];
  return [
    { key: "wage", label: "Minimum wage", law: x("Prakas 214/25 · 226/26"), cells: {
      probation: c("yes", "{a} / month (probation rate) · {b} from 1 Jan 2027", { a: usd0(P.minWageProbation), b: usd0(P.minWage2027) }),
      intern: c("partial", "Stipend {a} / month (demo policy, not a wage)", { a: usd0(P.internStipend) }),
      fdc: c("yes", "{a} / month · {b} from 1 Jan 2027", mw), udc: c("yes", "{a} / month · {b} from 1 Jan 2027", mw) } },
    { key: "attendance", label: "Attendance bonus", law: x("Garment sector Prakas"), cells: {
      probation: c("yes", ...att), intern: c("no", "Not paid to interns"), fdc: c("yes", ...att), udc: c("yes", ...att) } },
    { key: "seniority", label: "Seniority bonus", law: x("Garment sector Prakas"), cells: {
      probation: c("no", "Starts in the 2nd year of service"), intern: c("no", "Not paid to interns"), fdc: c("yes", sen), udc: c("yes", sen) } },
    { key: "indemnity", label: "Seniority indemnity", law: x("Prakas 443/18"), cells: {
      probation: c("no", "UDC only"), intern: c("no", "UDC only"), fdc: c("no", "FDC gets the completion indemnity instead"),
      udc: c("yes", "{a} days' wages a year · {b} days in June + {b} days in December", { a: P.siDays, b: P.siDays / 2 }) } },
    { key: "fdc_end", label: "FDC completion indemnity", law: law(73), cells: {
      probation: c("no", "—"), intern: c("no", "—"), fdc: c("yes", "≥ {a}% of total wages paid over the contract", { a: P.fdcPct }), udc: c("no", "Paid out when FDC turned into UDC") } },
    { key: "transport", label: "Transport & accommodation", law: x("Garment sector Prakas"), cells: {
      probation: c("yes", ...allow), intern: c("partial", "Company bus / dorm if available (policy)"), fdc: c("yes", ...allow), udc: c("yes", ...allow) } },
    { key: "meal", label: "Meal / OT meal", law: x("Garment sector Prakas"), cells: {
      probation: c("yes", ...meal), intern: c("partial", "Factory canteen only"), fdc: c("yes", ...meal), udc: c("yes", ...meal) } },
    { key: "ot", label: "Overtime pay", law: law(139), cells: {
      probation: c("yes", ot), intern: c("no", "No overtime for interns"), fdc: c("yes", ot), udc: c("yes", ot) } },
    { key: "al", label: "Annual leave", law: law("166–167"), cells: {
      probation: c("partial", "Accrues 1.5 days / month; taken after probation"), intern: c("no", "N/A · Internship · No AL entitlement"), fdc: c("yes", al), udc: c("yes", al) } },
    { key: "holidays", label: "Public holidays", law: law(161), cells: {
      probation: c("yes", "Paid days off"), intern: c("yes", "Days off"), fdc: c("yes", "Paid days off · 200% if worked"), udc: c("yes", "Paid days off · 200% if worked") } },
    { key: "sick", label: "Sick leave", law: law("71–72"), cells: {
      probation: c("yes", "With medical certificate"), intern: c("partial", "With medical certificate, unpaid"), fdc: c("yes", "With medical certificate"), udc: c("yes", "With medical certificate") } },
    { key: "special", label: "Special leave", law: law(171), cells: {
      probation: c("yes", "Up to 7 days (family events)"), intern: c("partial", "Unpaid, by approval"), fdc: c("yes", "Up to 7 days (family events)"), udc: c("yes", "Up to 7 days (family events)") } },
    { key: "maternity", label: "Maternity leave", law: x("Labour Law Art. {a} · NSSF", { a: "182–183" }), cells: {
      probation: c("partial", "90 days · NSSF 70% if 9 months' contributions"), intern: c("no", "Not covered"), fdc: c("yes", mat), udc: c("yes", mat) } },
    { key: "nursing", label: "Breastfeeding & childcare", law: law("184–186"), cells: {
      probation: c("yes", "2 × 30 min paid breaks a day · nursing room"), intern: c("yes", "2 × 30 min breaks · nursing room"), fdc: c("yes", ...nurse), udc: c("yes", ...nurse) } },
    { key: "nssf", label: "NSSF", law: x("Prakas 234/26"), cells: {
      probation: c("yes", nssf), intern: c("partial", "Occupational risk 0.8% + health 2.6% (employer)"), fdc: c("yes", nssf), udc: c("yes", nssf) } },
    { key: "ppe", label: "Uniform & PPE", law: law(229), cells: {
      probation: c("yes", ppe), intern: c("yes", "Uniform & PPE"), fdc: c("yes", ppe), udc: c("yes", ppe) } },
    { key: "medical", label: "Medical / infirmary", law: law(242), cells: {
      probation: c("yes", med), intern: c("yes", "Factory infirmary & nurse"), fdc: c("yes", med), udc: c("yes", med) } },
    { key: "notice", label: "Notice period", law: law(75), cells: {
      probation: c("no", "None during probation"), intern: c("partial", "Per internship agreement"),
      fdc: c("partial", "10 days (> 6 months) · 15 days (> 1 year) before end"), udc: c("yes", "7 days → 3 months by length of service") } },
    { key: "probation", label: "Probation period", law: law(68), cells: {
      probation: c("partial", "Max 1 month workers · 2 months specialised · 3 months staff"), intern: c("no", "No probation"), fdc: c("yes", "Completed"), udc: c("yes", "Completed") } },
  ];
}

/* One person's money values for today. */
export function personValues(p, kind, basic, P, today, bal) {
  const hire = D(p.hire_date);
  const months = hire && hire <= today ? monthsBetween(hire, today) : 0;
  const years = months / 12;
  const worker = basic < 500;
  const intern = kind === "intern";
  const allowances = !intern && worker ? P.attendance + P.transport + P.transportTemp : 0;
  const senBonus = kind === "fdc" || kind === "udc" ? seniorityBonus(years) : 0;
  const wageKhr = Math.min(NSSF.ceiling, Math.max(NSSF.floor, (basic + allowances + senBonus) * P.rate));
  const nssfBase = wageKhr / P.rate;
  const nssf = intern
    ? { ee: 0, erPension: 0, risk: nssfBase * NSSF.risk, health: nssfBase * NSSF.health }
    : { ee: nssfBase * NSSF.pensionEe, erPension: nssfBase * NSSF.pensionEr, risk: nssfBase * NSSF.risk, health: nssfBase * NSSF.health };
  const dayWage = basic / 26;
  // Seniority indemnity: UDC, 7.5 days in June and in December, pro rata for service inside the half-year.
  const y = today.getUTCFullYear(), m = today.getUTCMonth();
  const half = m < 6 ? { end: new Date(Date.UTC(y, 5, 30)), start: new Date(Date.UTC(y, 0, 1)), label: "June {a}", year: y } : { end: new Date(Date.UTC(y, 11, 31)), start: new Date(Date.UTC(y, 6, 1)), label: "December {a}", year: y };
  let si = null;
  if (kind === "udc" && hire && hire <= half.end) {
    const served = Math.min(6, monthsBetween(hire > half.start ? hire : half.start, half.end));
    si = { when: half.label, year: half.year, amount: dayWage * (P.siDays / 2) * (served / 6), days: (P.siDays / 2) * (served / 6) };
  }
  const fdcAccrued = kind === "fdc" ? (basic + allowances + senBonus) * months * (P.fdcPct / 100) : 0;
  const probEnd = hire ? addMonths(hire, probationMonths(p)) : null;
  const monthlyCost = allowances + senBonus + nssf.erPension + nssf.risk + nssf.health
    + (kind === "udc" ? (dayWage * P.siDays) / 12 : 0) + (kind === "fdc" ? (basic + allowances + senBonus) * (P.fdcPct / 100) : 0);
  return { months, years, allowances, senBonus, nssf, nssfBase, si, fdcAccrued, probEnd, monthlyCost, dayWage, al: bal?.annual || null, notice: noticeFor(kind, months) };
}

function Cell({ s, text }) {
  const Icon = s === "yes" ? Check : s === "no" ? X : CircleDot;
  const tone = s === "yes" ? "bg-emerald-100 text-emerald-700" : s === "no" ? "bg-slate-100 text-slate-400" : "bg-amber-100 text-amber-700";
  return (
    <div className="flex items-start gap-1.5">
      <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${tone}`}><Icon size={12} strokeWidth={3} /></span>
      <span className={`text-[12.5px] leading-snug ${s === "no" ? "text-slate-400" : "text-slate-700"}`}>{text}</span>
    </div>
  );
}

export default function BenefitContract({ tab, side }) {
  const { language: L } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [overrides, setOverrides] = useState(loadOverrides);
  const [editing, setEditing] = useState(false);
  const today = useMemo(todayPP, []);

  const load = () => {
    setErr("");
    Promise.all([
      get("/api/workforce-master?status=active"),
      get("/api/hr-benefit-people?group=direct"),
      get("/api/hr-benefit-people?group=indirect"),
      get("/api/hr-pay-profiles").catch(() => ({})),
      get(`/api/hr-leave?register=${today.getUTCFullYear()}`).catch(() => ({ balances: [] })),
    ]).then(([wf, dir, ind, pay, leave]) => {
      const basic = new Map(), group = new Map();
      for (const [gk, src] of [["direct", dir], ["indirect", ind]]) for (const g of src.departments || []) for (const p of g.people || []) { basic.set(p.no, p.basic); group.set(p.no, gk); }
      const cat = Object.fromEntries((pay.allowances || []).map((a) => [a.key, a.amount]));
      const base = { ...DEFAULT_POLICY, minWage: dir.minWage || DEFAULT_POLICY.minWage };
      if (cat.attendance != null) base.attendance = cat.attendance;
      if (cat.transport != null) base.transport = cat.transport;
      if (cat.transport_temp != null) base.transportTemp = cat.transport_temp;
      if (cat.ot_meal != null) base.otMeal = cat.ot_meal;
      if (cat.child) base.child = cat.child;
      if (cat.seniority_indemnity) base.siDays = cat.seniority_indemnity;
      setData({ people: wf.items || [], basic, group, base, balances: new Map((leave.balances || []).map((b) => [b.no, b])) });
    }).catch((e) => setErr(e?.message || "Could not load the benefit data."));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const P = useMemo(() => ({ ...(data?.base || DEFAULT_POLICY), ...overrides }), [data, overrides]);
  const matrix = useMemo(() => buildMatrix(P, L), [P, L]);
  const rows = useMemo(() => (data ? data.people.filter((p) => side === "all" || (data.group.get(p.no) || "direct") === side).map((p) => {
    const kind = contractKind(p);
    const basic = data.basic.get(p.no) || (kind === "probation" ? P.minWageProbation : P.minWage);
    return { p, kind, basic, v: personValues(p, kind, basic, P, today, data.balances.get(p.no)) };
  }) : []), [data, P, today, side]);

  const summary = useMemo(() => {
    const count = Object.fromEntries(KINDS.map((k) => [k, 0]));
    let cost = 0, siTotal = 0, siPeople = 0, siWhen = "";
    const probEnding = [];
    const in30 = new Date(today.getTime() + 30 * 864e5);
    for (const r of rows) {
      count[r.kind] += 1;
      cost += r.v.monthlyCost;
      if (r.v.si) { siTotal += r.v.si.amount; siPeople += 1; siWhen = tb(L, r.v.si.when, { a: r.v.si.year }); }
      if (r.kind === "probation" && r.v.probEnd && r.v.probEnd >= today && r.v.probEnd <= in30) probEnding.push(r);
    }
    probEnding.sort((a, b) => a.v.probEnd - b.v.probEnd);
    return { count, cost, siTotal, siPeople, siWhen, probEnding };
  }, [rows, today, L]);

  const openPerson = (no) => navigate(`${location.pathname}?${new URLSearchParams({ ...(params.get("group") ? { group: params.get("group") } : {}), tab: "employee", emp: no })}`, { replace: true });

  if (err) return <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3"><span>{err}</span><button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>;
  if (!data) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3 space-y-3">
      <Summary summary={summary} onPerson={openPerson} L={L} />
      {tab === "contract" ? (
        <Matrix L={L} matrix={matrix} count={summary.count} side={side} onEdit={() => setEditing(true)} edited={Object.keys(overrides).length > 0} />
      ) : (
        <EmployeeBenefits L={L} rows={rows} matrix={matrix} P={P} selected={params.get("emp")} onPick={openPerson} today={today} />
      )}
      {editing && <PolicyEditor P={P} base={data.base} overrides={overrides} onClose={() => setEditing(false)}
        onSave={(o) => { setOverrides(o); try { localStorage.setItem(POLICY_KEY, JSON.stringify(o)); } catch {} setEditing(false); }} />}
    </div>
  );
}

function Summary({ summary, onPerson, L }) {
  const { count, cost, siTotal, siPeople, siWhen, probEnding } = summary;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400"><Users size={13} /><span>Headcount by contract type</span></div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {KINDS.map((k) => (
            <div key={k} className={`rounded-lg border px-2 py-1 text-center ${KIND_TONE[k]}`}>
              <div className="text-[11px] font-bold">{KIND_LABEL[k]}</div>
              <div className="text-lg font-black leading-tight">{count[k]}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400"><Wallet size={13} /><span>Benefit cost per month</span></div>
        <div className="mt-1 text-2xl font-black text-indigo-700">{usd0(cost)}</div>
        <div className="text-[11px] text-slate-500"><span>Estimate</span> · <span>allowances, seniority, NSSF employer, indemnity accrual</span></div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400"><CalendarClock size={13} /><span>Next seniority indemnity payout</span></div>
        <div className="mt-1 text-2xl font-black text-emerald-700">{usd0(siTotal)}</div>
        <div className="text-[11px] text-slate-500">{tb(L, "{a} · {b} UDC staff", { a: siWhen, b: siPeople })}</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400"><Hourglass size={13} /><span>Probation ending in 30 days</span></div>
        <div className="mt-1 text-2xl font-black text-amber-600">{probEnding.length}</div>
        <div className="flex flex-wrap gap-1 mt-0.5">
          {probEnding.slice(0, 4).map((r) => (
            <button key={r.p.no} onClick={() => onPerson(r.p.no)} className="text-[11px] rounded-full border border-amber-200 bg-amber-50 text-amber-800 px-2 py-0.5 hover:bg-amber-100">{r.p.name_en} · {fmtDate(L, r.v.probEnd)}</button>
          ))}
          {probEnding.length > 4 && <span className="text-[11px] text-slate-400">+{probEnding.length - 4}</span>}
        </div>
      </div>
    </div>
  );
}

function Matrix({ L, matrix, count, side, onEdit, edited }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3 md:px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center gap-2">
        <h3 className="text-base font-black text-slate-800">Benefits by contract type</h3>
        <span className="text-[11px] rounded-full bg-slate-100 text-slate-500 px-2 py-0.5 font-semibold">Demo / illustrative · Cambodian Labour Law & garment sector practice</span>
        {side === "indirect" && <span className="text-[11px] text-slate-500">{tb(L, "Office staff: same law rows; supervisors and managers get position / phone allowances instead of attendance & transport.")}</span>}
        <div className="ml-auto flex items-center gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1"><Check size={12} className="text-emerald-600" /><span>Eligible</span></span>
          <span className="flex items-center gap-1"><CircleDot size={12} className="text-amber-600" /><span>Partial</span></span>
          <span className="flex items-center gap-1"><X size={12} className="text-slate-400" /><span>Not eligible</span></span>
          <button onClick={onEdit} className="flex items-center gap-1 rounded-lg border border-indigo-200 text-indigo-700 px-2.5 py-1 font-bold hover:bg-indigo-50"><Settings2 size={13} /><span>Edit policy</span>{edited && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-amber-500" />}</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-3 md:px-4 py-2 text-[11px] uppercase tracking-wider text-slate-500 w-[220px]">Benefit</th>
              {KINDS.map((k) => (
                <th key={k} className="text-left px-3 py-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-black ${KIND_TONE[k]}`}>{KIND_LABEL[k]}<span className="font-semibold opacity-75">({count[k]})</span></span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((r) => (
              <tr key={r.key} className="border-t border-slate-100 align-top hover:bg-indigo-50/30">
                <td className="px-3 md:px-4 py-2">
                  <div className="font-bold text-slate-800 leading-tight">{r.label}</div>
                  <div className="text-[10.5px] text-slate-400">{r.law}</div>
                </td>
                {KINDS.map((k) => <td key={k} className="px-3 py-2"><Cell s={r.cells[k][0]} text={r.cells[k][1]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-3 md:px-4 py-2.5 border-t border-slate-100 bg-indigo-50/40 text-[12px] text-slate-600 flex items-start gap-2">
        <Info size={14} className="text-indigo-500 mt-0.5 shrink-0" />
        <div>
          <span className="font-bold">After probation:</span> <span>{tb(L, "annual leave can be taken, the probation wage rises to the regular minimum wage, notice periods apply, and service counts from the first day for the seniority bonus and indemnity.")}</span>{" "}
          <span className="font-bold">FDC → UDC:</span> <span>{tb(L, "after 2 years (or renewals beyond 2 years) the contract becomes UDC; the completion indemnity is paid and the seniority indemnity starts.")}</span>
        </div>
      </div>
    </div>
  );
}

function EmployeeBenefits({ L, rows, matrix, P, selected, onPick, today }) {
  const [q, setQ] = useState("");
  const [kindF, setKindF] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (!kindF || r.kind === kindF) && (!s || [r.p.name_en, r.p.name_kh, r.p.no, r.p.position, r.p.section, r.p.line].some((x) => String(x || "").toLowerCase().includes(s))));
  }, [rows, q, kindF]);
  const cur = rows.find((r) => r.p.no === selected) || list[0] || null;
  return (
    <div className="flex max-lg:flex-col gap-3 min-h-[560px]">
      <div className="lg:w-[340px] shrink-0 rounded-xl border border-slate-200 bg-white flex flex-col max-lg:max-h-[320px]">
        <div className="p-2.5 border-b border-slate-100 space-y-2">
          <div className="relative">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or ID…" className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-wrap gap-1">
            <button onClick={() => setKindF("")} className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${!kindF ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200"}`}>All {rows.length}</button>
            {KINDS.map((k) => <button key={k} onClick={() => setKindF(kindF === k ? "" : k)} className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${KIND_TONE[k]} ${kindF === k ? "ring-2 ring-indigo-400" : ""}`}>{KIND_LABEL[k]}</button>)}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {list.slice(0, 200).map((r) => (
            <button key={r.p.no} onClick={() => onPick(r.p.no)} className={`w-full text-left px-3 py-1.5 border-b border-slate-50 flex items-center gap-2 ${cur?.p.no === r.p.no ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
              <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center justify-center shrink-0">{initials(r.p.name_en)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight truncate">{r.p.name_en}</span>
                <span className="block text-[11px] text-slate-400 truncate">{r.p.no} · {r.p.position}</span>
              </span>
              <span className={`text-[10px] font-black rounded-full border px-1.5 ${KIND_TONE[r.kind]}`}>{KIND_LABEL[r.kind]}</span>
            </button>
          ))}
          {list.length > 200 && <div className="text-center text-[11px] text-slate-400 py-2">Showing 200 of {list.length} — refine the search</div>}
          {list.length === 0 && <div className="text-center text-sm text-slate-400 py-8">No one found.</div>}
        </div>
      </div>
      <div className="flex-1 min-w-0">{cur ? <PersonBenefits L={L} r={cur} matrix={matrix} P={P} today={today} /> : null}</div>
    </div>
  );
}

function PersonBenefits({ L, r, matrix, P, today }) {
  const x = (en, vars) => tb(L, en, vars);
  const { p, kind, basic, v } = r;
  const [target, setTarget] = useState(kind === "udc" ? "fdc" : "udc");
  useEffect(() => { setTarget(kind === "udc" ? "fdc" : "udc"); }, [kind, p.no]);
  const hire = D(p.hire_date);
  const tenure = hire && hire <= today ? x("{a}y {b}m", { a: Math.floor(v.months / 12), b: Math.floor(v.months % 12) }) : x("Starts soon");
  const female = String(p.sex).toUpperCase() === "F";
  const pm = (n) => x("{a} / month", { a: usd(n) });
  const items = [
    ["Basic wage", x(basic < (kind === "probation" ? P.minWageProbation : P.minWage) && kind !== "intern" ? "Below minimum — raised to the minimum in payroll" : "At or above the minimum wage"), kind === "intern" ? x("{a} stipend", { a: usd(P.internStipend) }) : pm(basic), true],
    ["Attendance bonus", x(kind === "intern" ? "Not paid to interns" : v.allowances ? "If no unauthorised absence" : "Staff package (position / phone instead)"), v.allowances ? pm(P.attendance) : "—", !!v.allowances],
    ["Transport & accommodation", v.allowances ? x("Garment sector Prakas") : "—", v.allowances ? pm(P.transport + P.transportTemp) : "—", !!v.allowances],
    ["Seniority bonus", kind === "fdc" || kind === "udc" ? x("{a} completed years of service", { a: Math.floor(v.years) }) : x("Starts in the 2nd year of service"), v.senBonus ? pm(v.senBonus) : "—", !!v.senBonus],
    ["Annual leave", kind === "intern" ? x("N/A · Internship · No AL entitlement") : v.al ? x("Accrued {a} · taken {b}", { a: v.al.accrued, b: v.al.taken }) : x("1.5 days / month"), kind === "intern" ? x("N/A") : v.al ? x("{a} days available", { a: v.al.available }) : "—", kind !== "intern"],
    ["Seniority indemnity", kind === "udc" ? x("Next payout {a} · {b} days", { a: v.si ? x(v.si.when, { a: v.si.year }) : "—", b: (v.si?.days || 0).toFixed(1) }) : x("UDC only"), v.si ? usd(v.si.amount) : "—", kind === "udc"],
    ["FDC completion indemnity", kind === "fdc" ? x("{a}% of wages paid so far", { a: P.fdcPct }) : x("FDC only"), kind === "fdc" ? x("{a} accrued", { a: usd(v.fdcAccrued) }) : "—", kind === "fdc"],
    ["NSSF — employee", kind === "intern" ? x("No pension contribution") : x("Pension 2% of {a}", { a: usd(v.nssfBase) }), kind === "intern" ? "—" : pm(v.nssf.ee), kind !== "intern"],
    ["NSSF — employer", x(kind === "intern" ? "Occupational risk 0.8% + health 2.6%" : "Pension 2% + risk 0.8% + health 2.6%"), pm(v.nssf.erPension + v.nssf.risk + v.nssf.health), true],
    ...(female ? [["Maternity leave", x(v.months >= 12 ? "90 days · employer 50% · NSSF 70%" : v.months >= 9 ? "90 days · NSSF 70% (employer 50% after 1 year)" : "90 days · after 9 months' contributions for NSSF 70%"), x("90 days"), kind !== "intern"]] : []),
    ["Notice period", x("Labour Law Art. {a}", { a: 75 }), x(v.notice), kind === "udc" || kind === "fdc"],
    ...(kind === "probation" ? [["Probation ends", x("{a} month(s) for this job", { a: probationMonths(p) }), fmtDate(L, v.probEnd), true]] : []),
  ];
  const diff = matrix.filter((row) => row.cells[kind][0] !== row.cells[target][0]);
  const rank = { no: 0, partial: 1, yes: 2 };
  const tv = personValues(p, target, target === "probation" ? Math.max(basic, P.minWageProbation) : Math.max(basic, P.minWage), P, today, null);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3 md:p-4 flex flex-wrap items-center gap-3">
        <span className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black flex items-center justify-center">{initials(p.name_en)}</span>
        <div className="min-w-0">
          <div className="text-lg font-black text-slate-800 leading-tight">{p.name_en} <span className="text-sm font-semibold text-slate-400">{p.name_kh}</span></div>
          <div className="text-xs text-slate-500">{p.no} · {p.position} · {p.section}{p.line ? ` · ${p.line}` : ""}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full border px-2.5 py-0.5 font-black ${KIND_TONE[kind]}`}>{KIND_LABEL[kind]}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600"><span>Joined</span> {fmtDate(L, hire)}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600"><span>Tenure</span> {tenure}</span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700"><span>Benefit cost</span> {usd(v.monthlyCost)} / <span>month</span></span>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-3 md:px-4 py-2 border-b border-slate-100 text-sm font-black text-slate-800">Entitlements today</div>
        <table className="w-full text-sm">
          <tbody>
            {items.map(([label, rule, value, on]) => (
              <tr key={label} className="border-t border-slate-50">
                <td className="px-3 md:px-4 py-1.5 w-8">{on ? <Check size={15} className="text-emerald-600" /> : <X size={15} className="text-slate-300" />}</td>
                <td className="py-1.5 font-semibold text-slate-800">{label}</td>
                <td className="py-1.5 px-2 text-[12px] text-slate-500">{rule}</td>
                <td className={`py-1.5 px-3 md:px-4 text-right font-bold whitespace-nowrap ${on ? "text-slate-800" : "text-slate-400"}`}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3 md:p-4">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-sm font-black text-slate-800">If the contract type changes</span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-black ${KIND_TONE[kind]}`}>{KIND_LABEL[kind]}</span>
          <ArrowRight size={14} className="text-slate-400" />
          {KINDS.filter((k) => k !== kind).map((k) => (
            <button key={k} onClick={() => setTarget(k)} className={`rounded-full border px-2 py-0.5 text-[11px] font-black ${KIND_TONE[k]} ${target === k ? "ring-2 ring-indigo-400" : "opacity-70"}`}>{KIND_LABEL[k]}</button>
          ))}
          <span className="ml-auto text-xs text-slate-500"><span>Benefit cost</span> {usd(v.monthlyCost)} → <b className="text-indigo-700">{usd(tv.monthlyCost)}</b> / <span>month</span></span>
        </div>
        <div className="grid md:grid-cols-2 gap-1.5">
          {diff.map((row) => {
            const up = rank[row.cells[target][0]] > rank[row.cells[kind][0]];
            return (
              <div key={row.key} className={`rounded-lg border px-2.5 py-1.5 text-[12.5px] ${up ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"}`}>
                <span className={`font-black mr-1 ${up ? "text-emerald-700" : "text-rose-700"}`}>{up ? "Gains" : "Loses"}</span>
                <span className="font-bold text-slate-800">{row.label}</span>
                <div className="text-[11.5px] text-slate-500">{row.cells[target][1]}</div>
              </div>
            );
          })}
          {diff.length === 0 && <div className="text-sm text-slate-400">No change in benefits.</div>}
        </div>
      </div>
    </div>
  );
}

function PolicyEditor({ P, base, overrides, onSave, onClose }) {
  const FIELDS = [
    ["minWage", "Minimum wage ($ / month)"], ["minWageProbation", "Probation minimum wage ($ / month)"], ["minWage2027", "Minimum wage from 1 Jan 2027"],
    ["attendance", "Attendance bonus ($ / month)"], ["transport", "Transport / accommodation ($ / month)"], ["transportTemp", "Temporary transport top-up ($ / month)"],
    ["otMeal", "OT meal ($ / OT day)"], ["child", "Child allowance ($ / month)"], ["siDays", "Seniority indemnity (days / year)"],
    ["fdcPct", "FDC completion indemnity (%)"], ["internStipend", "Intern stipend ($ / month)"], ["rate", "NSSF exchange rate (KHR / USD)"],
  ];
  const [v, setV] = useState(() => ({ ...P }));
  const save = () => {
    const o = {};
    for (const [k] of FIELDS) { const n = Number(v[k]); if (Number.isFinite(n) && n !== base[k]) o[k] = n; }
    onSave({ ...Object.fromEntries(Object.entries(overrides).filter(([k]) => !FIELDS.some(([f]) => f === k))), ...o });
  };
  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/50 flex items-center justify-center p-3" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <Settings2 size={18} className="text-indigo-600" />
          <div className="font-black text-slate-800">Edit policy</div>
          <span className="text-[11px] text-slate-400">Demo — saved in this browser only</span>
          <button onClick={onClose} className="ml-auto p-1 rounded-lg hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-4 grid sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto">
          {FIELDS.map(([k, l]) => (
            <label key={k} className="block">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">{l}</span>
              <input type="number" step="0.01" value={v[k]} onChange={(e) => setV((s) => ({ ...s, [k]: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
              {Number(v[k]) !== base[k] && <span className="text-[10.5px] text-amber-600"><span>Default</span> {base[k]}</span>}
            </label>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-2">
          <button onClick={() => onSave({})} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-600 hover:bg-slate-50"><RotateCcw size={14} /><span>Reset to defaults</span></button>
          <button onClick={onClose} className="ml-auto rounded-lg px-3 py-1.5 text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={save} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-bold">Save</button>
        </div>
      </div>
    </div>
  );
}

