/* YHR · Employee Wrap Sheet (Gamini 2026-12-18) — ONE profile for the whole life of an employee.
 * Opened from Contract Management (column before Type), Performance Evaluation, My Team (Profile) and the
 * Worker directory (Profile) — always this same component, data from /api/wrap-sheet (no copies).
 * Sections: Profile (13-tab induction) · Contracts · Attendance (monthly sums, 12 months) · Salary · Promotions
 * timeline · Performance (trend) · Training · Discipline. Salary parts only for HR, the management chain and the
 * person (server decides). Print → A4 PDF. Fits the page area with the PA open; one column on a phone.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Award, BadgeCheck, Download, Loader2, Briefcase, CalendarCheck, ChevronRight, FileSignature, GraduationCap, Lock, ShieldAlert, TrendingUp, UserRound, Wallet, X } from "lucide-react";
import { NAV_BOTTOM } from "../components/ScreenTop";

const api = async (url) => (await fetch(url)).json().catch(() => ({ ok: false }));
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (d) => { if (!d) return "—"; const [y, m, x] = String(d).slice(0, 10).split("-"); return x ? `${Number(x)} ${MON[Number(m) - 1]} ${y}` : `${MON[Number(m) - 1]} ${y}`; };
const ymL = (ym) => `${MON[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;
const usd = (n) => (n === null || n === undefined || n === "" ? "—" : `$${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`);
const v = (x) => (x === null || x === undefined || x === "" ? "—" : Array.isArray(x) ? x.join(", ") : typeof x === "object" ? Object.values(x).filter(Boolean).join(", ") || "—" : String(x));
const cap = (s) => String(s || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const SECTIONS = [
  ["profile", "ប្រវត្តិរូប", "Profile", UserRound], ["contracts", "កិច្ចសន្យា", "Contracts", FileSignature], ["attendance", "វត្តមាន", "Attendance", CalendarCheck],
  ["salary", "ប្រាក់ខែ", "Salary", Wallet], ["timeline", "ការដំឡើង", "Promotions", TrendingUp], ["performance", "ការវាយតម្លៃ", "Performance", Award],
  ["training", "វគ្គបណ្តុះបណ្តាល", "Training", GraduationCap], ["discipline", "វិន័យ", "Discipline", ShieldAlert],
];
const H = ({ id, km, en, icon: Icon, right }) => (
  <div id={`ws-${id}`} className="flex items-end gap-2 border-b-2 border-slate-800 pb-1 mb-2 scroll-mt-24">
    {Icon && <Icon size={16} className="text-blue-700 mb-0.5" />}
    <div className="leading-tight"><div className="text-[12px] text-slate-500">{km}</div><div className="text-[13px] font-black uppercase tracking-wide text-slate-900">{en}</div></div>
    {right && <div className="ml-auto">{right}</div>}
  </div>
);
const F = ({ km, en, val, wide }) => (
  <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}>
    <div className="text-[11px] text-slate-500 leading-tight truncate">{km}</div>
    <div className="text-[10px] text-slate-500 leading-tight truncate">{en}</div>
    <div className="text-[12px] font-semibold text-slate-800 break-words">{v(val)}</div>
  </div>
);
const Locked = () => (
  <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12px] text-slate-500">
    <Lock size={15} /><span><b>Salary is private.</b> Only HR, the person's management chain and the person can see it.</span>
  </div>
);

/* 13-tab induction → compact cards (Khmer above English). */
const TABS = [
  ["ព័ត៌មានផ្ទាល់ខ្លួន", "Personal", (d) => [["ឈ្មោះខ្មែរ", "Khmer name", d.name_kh], ["ឈ្មោះ", "Name", d.name_en], ["ភេទ", "Sex", d.sex], ["ថ្ងៃកំណើត", "Date of birth", fmt(d.dob)],
    ["សញ្ជាតិ", "Nationality", d.nationality], ["អត្តសញ្ញាណប័ណ្ណ", "ID card no.", d.id_card], ["ទូរស័ព្ទ", "Phone", d.phone], ["អ៊ីមែល", "Email", d.email],
    ["ស្ថានភាពគ្រួសារ", "Marital", d.marital], ["ទីកន្លែងកំណើត", "Place of birth", d.pob?.province], ["អាសយដ្ឋាន", "Address", d.present?.line || d.present?.province],
    ["ករណីបន្ទាន់", "Emergency", d.emergency?.name ? `${d.emergency.name} (${d.emergency.relation || ""}) ${d.emergency.tel || ""}` : null]]],
  ["ការងារ", "Working", (d) => [["មុខតំណែង", "Position", d.position], ["ផ្នែក", "Department", d.department], ["ខ្សែ / ក្រុម", "Section / line", d.section], ["តួនាទី", "Role", cap(d.role)],
    ["ថ្ងៃចូលធ្វើការ", "Start date", fmt(d.start_date)], ["វេន", "Shift", cap(d.shift_id)], ["ក្រុមប្រាក់ខែ", "Payroll group", d.payroll_group], ["ប្រតិទិន", "Calendar", cap(d.calendar)], ["ស្ថានភាព", "Status", d.emp_status]]],
  ["កិច្ចសន្យា", "Contract", (d) => [["ប្រភេទ", "Type", String(d.contract_type || "").toUpperCase()], ["រយៈពេល", "Months", d.duration_months], ["ចាប់ផ្តើម", "Start", fmt(d.c_start)], ["បញ្ចប់", "End", fmt(d.c_end)],
    ["កម្រិតប្រាក់ខែ", "Pay grade", d.pay_grade], ["ប្រាក់ខែគោល", "Basic salary", d.basic_salary !== undefined ? usd(d.basic_salary) : null], ["ប្រាក់បំណាច់", "Severance", d.severance], ["អតីតភាព", "Seniority pay", d.seniority_pay]]],
  ["វាលបន្ថែម", "Custom fields", (d) => [["ប្រភេទកម្មករ", "Worker type", d.worker_type], ["ធនាគារ", "Bank name", d.bank_name_en], ["គណនី USD", "Bank USD", d.bank_no_usd]]],
  ["ការសិក្សា", "Education", (d) => (d.education || []).map((e) => [`${e.from || ""}–${e.to || ""}`, e.level, `${e.major || ""} · ${e.school || ""}`]), true],
  ["វគ្គបណ្តុះបណ្តាល", "Training (before)", (d) => (d.training || []).map((e) => [fmt(e.from), e.topic, `${e.result || ""} · ${e.trainer || ""}`]), true],
  ["បទពិសោធន៍", "Experience", (d) => (d.experience || []).map((e) => [`${e.from || ""}–${e.to || ""}`, e.position, e.company]), true],
  ["គ្រួសារ", "Family", (d) => (d.family || []).map((e) => [e.relation, e.name, e.occupation]), true],
  ["ទំនាក់ទំនង", "Contacts", (d) => (d.contacts || []).map((e) => [e.relation, e.name, e.phone]), true],
  ["រង្វាន់", "Awards", (d) => (d.awards || []).map((e) => [fmt(e.date), e.title || e.award, e.by || e.note]), true],
  ["ឯកសារ", "Documents", (d) => Object.entries(d.documents || {}).filter(([, x]) => x).map(([k]) => [cap(k), "on file", ""]), true],
  ["ភាសា", "Languages", (d) => (d.languages || []).map((e) => [e.language, `R ${e.reading || "—"} · W ${e.writing || "—"}`, `S ${e.speaking || "—"}`]), true],
  ["ប្រព័ន្ធ", "System", (d) => [["ប.ស.ស", "NSSF", d.nssf_no || cap(d.nssf_status)], ["បើកប្រាក់ខែ", "Payroll", cap(d.payroll_status)], ["ពន្ធ", "Tax by", cap(d.tax_by)], ["ច្បាប់ឈប់សម្រាក", "Leave policy", cap(d.leave_policy)]]],
];
function Profile({ data, from = 0, to = TABS.length, cls = "grid-cols-1 md:grid-cols-2 xl:grid-cols-3" }) {
  const d = { ...data.profile.data, documents: data.profile.documents };
  return (
    <div className={`grid ${cls} gap-2`}>
      {TABS.slice(from, to).map(([km, en, fn, list], j) => {
        const i = from + j;
        const rows = fn(d);
        return (
          <div key={en} className="rounded-lg border border-slate-200 bg-white p-2 break-inside-avoid">
            <div className="flex items-baseline gap-1.5 mb-1"><span className="text-[10px] font-black text-white bg-slate-800 rounded px-1">{i + 1}</span><span className="text-[11px] text-slate-500">{km}</span><span className="text-[12px] font-bold text-slate-800">{en}</span></div>
            {list ? (rows.length ? <div className="space-y-0.5">{rows.map((r, j) => <div key={j} className="grid grid-cols-[86px_1fr] gap-1 text-[11px]"><span className="text-slate-500 truncate">{v(r[0])}</span><span className="text-slate-800 truncate"><b>{v(r[1])}</b> <span className="text-slate-500">{r[2] ? `· ${v(r[2])}` : ""}</span></span></div>)}</div> : <div className="text-[11px] text-slate-400">None recorded</div>)
              : <div className="grid grid-cols-2 gap-x-2 gap-y-1">{rows.map(([k, e, val]) => <F key={e} km={k} en={e} val={val} />)}</div>}
          </div>
        );
      })}
    </div>
  );
}

const TYPE = { probation: "Probation", fdc: "FDC", udc: "UDC", internship: "Internship" };
function Contracts({ c }) {
  if (!c) return <div className="text-[12px] text-slate-400">No contract on file.</div>;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2">
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        <span className="rounded bg-slate-800 text-white font-bold px-1.5 text-[11px]">{TYPE[c.type] || c.type}</span>
        <span>{fmt(c.start)} → <b>{c.end ? fmt(c.end) : "open-ended"}</b></span>
        <span className="rounded-full border px-2 text-[11px] font-bold border-slate-300">{c.state}</span>
        <span className={`rounded px-1.5 text-[10px] font-bold ${c.sign_state === "draft" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{c.sign_state === "draft" ? "DRAFT · TO SIGN" : "SIGNED"}</span>
        {c.renewal?.decision && <span className="text-[11px] text-slate-500">Renewal: {c.renewal.decision === "renew" ? `renew as ${TYPE[c.renewal.new_type] || c.renewal.new_type}` : "not renew"} ({c.renewal.state || "pending"})</span>}
      </div>
      <div className="mt-1.5 border-t border-slate-100 pt-1 space-y-0.5">
        {(c.history || []).slice().reverse().map((h, i) => (
          <div key={i} className="grid grid-cols-[78px_70px_1fr] gap-2 text-[11px]"><span className="text-slate-500">{fmt(h.at || h.start)}</span><b className="capitalize">{h.action}</b><span className="text-slate-600 truncate">{TYPE[h.type] || h.type || ""} {h.start ? `${fmt(h.start)} → ${h.end ? fmt(h.end) : "open"}` : ""} {h.by ? `· ${h.by}` : ""} {h.note ? `· ${h.note}` : ""}</span></div>
        ))}
      </div>
    </div>
  );
}

const LV = [["annual", "AL"], ["sick", "SL"], ["special", "SP"], ["maternity", "ML"], ["unpaid", "UL"]];
function Attendance({ rows, no, pdf }) {
  const live = rows.filter((r) => !r.before_hire);
  const sum = (k) => live.reduce((s, r) => s + (Number(r[k]) || 0), 0);
  const sumLv = (k) => live.reduce((s, r) => s + (Number(r.leave?.[k]) || 0), 0);
  const th = "px-1.5 py-1 text-right font-bold";
  const td = "px-1.5 py-0.5 text-right tabular-nums";
  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
      <table className="w-full text-[11px] min-w-[620px]">
        <thead className="bg-slate-800 text-white">
          <tr><th className="px-1.5 py-1 text-left">Month</th><th className={th}>Worked</th><th className={th}>Late</th><th className={th}>Early-out</th><th className={th}>Absent</th>
            {LV.map(([k, a]) => <th key={k} className={th} title={k}>{a}</th>)}<th className={th}>OT h</th><th className={th}>Gate pass</th><th className="px-1.5 text-left font-bold">Src</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => r.before_hire ? (
            <tr key={r.ym} className="border-t border-slate-100 text-slate-300"><td className="px-1.5 py-0.5">{ymL(r.ym)}</td><td colSpan={12} className="px-1.5 text-center">before hire</td></tr>
          ) : (
            <tr key={r.ym} className="border-t border-slate-100">
              <td className="px-1.5 py-0.5 font-semibold">{ymL(r.ym)}</td>
              <td className={td}>{r.worked}/{r.workdays}</td>
              <td className={`${td} ${r.late ? "text-amber-700" : "text-slate-400"}`}>{r.late}{r.late ? <span className="text-slate-400"> · {r.late_min}m</span> : ""}</td>
              <td className={`${td} ${r.early ? "text-amber-700" : "text-slate-400"}`}>{r.early}{r.early ? <span className="text-slate-400"> · {r.early_min}m</span> : ""}</td>
              <td className={`${td} ${r.absent ? "text-rose-600 font-bold" : "text-slate-400"}`}>{r.absent}</td>
              {LV.map(([k]) => <td key={k} className={`${td} ${r.leave?.[k] ? "text-blue-700" : "text-slate-300"}`}>{r.leave?.[k] || 0}</td>)}
              <td className={td}>{r.ot_h}</td>
              <td className={`${td} ${r.gate_passes ? "" : "text-slate-300"}`}>{r.gate_passes}</td>
              <td className="px-1.5 text-[10px] text-slate-400">{r.source === "scan" ? "scan" : "imp."}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-slate-800 bg-slate-50 font-black">
            <td className="px-1.5 py-1">12 months</td><td className={td}>{sum("worked")}/{sum("workdays")}</td><td className={td}>{sum("late")} · {sum("late_min")}m</td><td className={td}>{sum("early")}</td><td className={td}>{sum("absent")}</td>
            {LV.map(([k]) => <td key={k} className={td}>{sumLv(k)}</td>)}<td className={td}>{Math.round(sum("ot_h") * 10) / 10}</td><td className={td}>{sum("gate_passes")}</td><td />
          </tr>
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-x-3 px-2 py-1 text-[10px] text-slate-500 border-t border-slate-100">
        <span>AL annual · SL sick · SP special · ML maternity · UL unpaid (days)</span><span>scan = face machines in Yai · imp. = monthly summary imported from the previous system</span>
        {!pdf && <a href={`/experience/dashboard/my-attendance?emp=${encodeURIComponent(no)}`} className="ws-noprint ml-auto font-bold text-blue-700 hover:underline inline-flex items-center">View in My Attendance <ChevronRight size={12} /></a>}
      </div>
    </div>
  );
}

function Salary({ s }) {
  if (!s) return <Locked />;
  const live = s.months.filter((m) => !m.before_hire);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[["ប្រាក់ខែគោលបច្ចុប្បន្ន", "Basic now", usd(s.basic_now), "bg-blue-50 border-blue-200"], ["ចាប់ពីការអនុម័តបន្ទាប់", "Next approved", s.basic_next !== s.basic_now ? usd(s.basic_next) : "—", s.basic_next !== s.basic_now ? "bg-emerald-50 border-emerald-200" : ""],
          ["តួនាទីគោល", `Title basic · ${s.title}`, usd(s.title_basic), ""], ["ប្រាក់ឈ្នួលអប្បបរមា", "Minimum wage", usd(s.min_wage_now), ""]].map(([km, en, val, c]) => (
          <div key={en} className={`rounded-lg border p-2 ${c || "border-slate-200 bg-white"}`}><div className="text-[10px] text-slate-500">{km}</div><div className="text-[10px] text-slate-600 truncate">{en}</div><div className="text-base font-black">{val}</div></div>
        ))}
      </div>
      {s.allowances.length > 0 && <div className="flex flex-wrap gap-1">{s.allowances.map((a) => <span key={a.key} className="rounded-full border border-slate-200 bg-white px-2 text-[10px]"><span className="text-slate-500">{a.km} · </span>{a.en} <b>{a.unit === "auto" ? "auto" : usd(a.amount)}</b></span>)}</div>}
      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-[11px] min-w-[560px]">
          <thead className="bg-slate-800 text-white"><tr>{["Month", "Basic", "Min wage", "Allowances", "Incentive", "OT pay", "Gross", "Net", "Src"].map((h, i) => <th key={h} className={`px-1.5 py-1 font-bold ${i && i < 8 ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
          <tbody>
            {s.months.map((m) => m.before_hire ? <tr key={m.ym} className="border-t border-slate-100 text-slate-300"><td className="px-1.5">{ymL(m.ym)}</td><td colSpan={8} className="text-center">before hire</td></tr> : (
              <tr key={m.ym} className="border-t border-slate-100">
                <td className="px-1.5 py-0.5 font-semibold">{ymL(m.ym)}</td><td className="px-1.5 text-right font-bold">{usd(m.basic)}</td><td className="px-1.5 text-right text-slate-400">{usd(m.min_wage)}</td>
                <td className="px-1.5 text-right">{usd(m.allowances)}</td><td className="px-1.5 text-right">{usd(m.incentive)}</td><td className="px-1.5 text-right">{usd(m.ot_pay)}</td>
                <td className="px-1.5 text-right">{usd(m.gross)}</td><td className="px-1.5 text-right font-black">{usd(m.net)}</td>
                <td className="px-1.5 text-[10px] text-slate-400">{m.source === "payroll" ? "payroll" : m.source === "open" ? "open" : "basic only"}</td>
              </tr>))}
            <tr className="border-t-2 border-slate-800 bg-slate-50 font-black"><td className="px-1.5 py-1">Paid in Yai</td><td colSpan={5} /><td className="px-1.5 text-right">{usd(live.reduce((t, m) => t + (m.gross || 0), 0))}</td><td className="px-1.5 text-right">{usd(live.reduce((t, m) => t + (m.net || 0), 0))}</td><td /></tr>
          </tbody>
        </table>
        <div className="px-2 py-1 text-[10px] text-slate-500 border-t border-slate-100">Basic = Payroll's source: title basic → personal raises by effective date → minimum-wage floor. Gross / net from approved payroll runs.</div>
      </div>
    </div>
  );
}

const KIND = { hire: ["Joined", "bg-slate-800"], min_wage: ["Minimum wage", "bg-slate-400"], raise: ["Raise", "bg-emerald-600"], level: ["Level up", "bg-blue-600"], title: ["Promotion", "bg-violet-600"], contract: ["Contract", "bg-amber-500"] };
function Timeline({ items, canSalary }) {
  return (
    <div className="relative pl-4">
      <div className="absolute left-[7px] top-1 bottom-1 w-0.5 bg-slate-200" />
      {items.map((t, i) => {
        const [lab, dot] = KIND[t.kind] || [t.kind, "bg-slate-400"];
        return (
          <div key={i} className="relative pb-1.5 break-inside-avoid">
            <span className={`absolute -left-[13px] top-1 w-3 h-3 rounded-full ring-2 ring-white ${dot}`} />
            <div className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
              <b className="w-[74px] shrink-0">{fmt(t.date)}</b>
              <span className="rounded px-1 text-[10px] font-bold bg-slate-100 text-slate-700">{lab}</span>
              <span className="text-slate-800">{t.en}</span>
              {(t.old !== undefined || t.new !== undefined) && (canSalary ? <b className="text-emerald-700">{t.old ? `${usd(t.old)} → ` : ""}{usd(t.new)}</b> : <Lock size={11} className="text-slate-400" />)}
              {t.kind === "hire" && canSalary && t.amount ? <b className="text-slate-600">{usd(t.amount)}</b> : null}
              {t.future && <span className="rounded bg-emerald-100 text-emerald-700 px-1 text-[10px] font-bold">approved · from {fmt(t.date)}</span>}
              <span className="text-slate-400 text-[10px]">{t.by ? `by ${t.by}` : ""}{t.ref ? ` · ${t.ref}` : ""}</span>
            </div>
          </div>
        );
      })}
      {!items.length && <div className="text-[12px] text-slate-400">Nothing yet.</div>}
    </div>
  );
}

const ETYPE = { entry_interview: "Interview", entry_skill_test: "Gate test", probation: "Probation", quarterly: "Quarterly", annual: "Annual", contract: "Contract", special: "Special" };
function Trend({ pts }) {
  const W = 340, Ht = 110, P = 22;
  if (pts.length < 1) return null;
  const x = (i) => P + (pts.length === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (pts.length - 1));
  const y = (s) => Ht - P - ((s - 1) / 4) * (Ht - 2 * P);
  return (
    <svg viewBox={`0 0 ${W} ${Ht}`} className="w-full max-w-[420px] h-auto">
      {[1, 2, 3, 4, 5].map((s) => <g key={s}><line x1={P} x2={W - 6} y1={y(s)} y2={y(s)} stroke="#e2e8f0" /><text x={4} y={y(s) + 3} fontSize="8" fill="#94a3b8">{s}</text></g>)}
      <polyline fill="none" stroke="#2563eb" strokeWidth="2" points={pts.map((p, i) => `${x(i)},${y(p.average)}`).join(" ")} />
      {pts.map((p, i) => <g key={p.no}><circle cx={x(i)} cy={y(p.average)} r="3.5" fill="#2563eb" /><text x={x(i)} y={y(p.average) - 6} fontSize="8" textAnchor="middle" fill="#0f172a" fontWeight="700">{p.average.toFixed(1)}</text><text x={x(i)} y={Ht - 6} fontSize="7" textAnchor="middle" fill="#64748b">{ymL(p.review_date.slice(0, 7))}</text></g>)}
    </svg>
  );
}
const TrendCard = ({ items }) => <div className="rounded-lg border border-slate-200 bg-white p-1"><div className="text-[10px] text-slate-500 px-1">ការវិវត្តពិន្ទុ · Score trend (1–5)</div><Trend pts={items.filter((e) => typeof e.average === "number" && e.average > 0)} /></div>;
function Performance({ items, part = "both" }) {
  if (!items.length) return <div className="text-[12px] text-slate-400">No evaluations yet.</div>;
  if (part === "trend") return <TrendCard items={items} />;
  return (
    <div className={part === "list" ? "" : "grid grid-cols-1 md:grid-cols-[minmax(0,420px)_1fr] gap-2 items-start"}>
      {part !== "list" && <TrendCard items={items} />}
      <div className="space-y-1">
        {items.slice().reverse().map((e) => (
          <div key={e.no} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] break-inside-avoid">
            <div className="flex flex-wrap items-center gap-x-2">
              <b>{fmt(e.review_date)}</b><span className="rounded bg-slate-800 text-white px-1 text-[10px] font-bold">{ETYPE[e.type] || e.type}</span>
              {e.average ? <b className="text-blue-700">{e.average.toFixed(2)}</b> : null}{e.rating && <span className="rounded border border-blue-200 bg-blue-50 px-1 font-bold text-blue-700">{e.rating}</span>}
              {e.result && <span className={`font-bold uppercase ${e.result === "pass" ? "text-emerald-600" : "text-rose-600"}`}>{e.result}</span>}
              {e.recommendation && e.recommendation !== "none" && <span className="rounded bg-emerald-50 border border-emerald-200 px-1 text-emerald-700 font-bold capitalize">{e.recommendation}</span>}
              {e.increase && (e.increase.hidden ? <Lock size={11} className="text-slate-400" /> : <span className="text-emerald-700 font-bold">{e.increase.old ? `${usd(e.increase.old)} → ` : ""}{usd(e.increase.new)}{e.increase.effective ? ` from ${fmt(e.increase.effective)}` : ""}</span>)}
              {e.proposed_title && <span className="text-violet-700 font-bold">→ {e.proposed_title}</span>}{e.proposed_level && <span className="text-blue-700 font-bold">→ {e.proposed_level}</span>}
              <span className="ml-auto text-[10px] text-slate-400">{e.no} · {cap(e.status)}</span>
            </div>
            {e.comments && <div className="text-slate-600">“{e.comments}” <span className="text-slate-400">— {e.evaluator}</span></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Training({ items }) {
  if (!items.length) return <div className="text-[12px] text-slate-400">No training records.</div>;
  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
      <table className="w-full text-[11px] min-w-[420px]"><thead className="bg-slate-800 text-white"><tr>{["Date", "Program", "Result", "Certificate", "Expires"].map((h) => <th key={h} className="px-1.5 py-1 text-left font-bold">{h}</th>)}</tr></thead>
        <tbody>{items.map((t) => (
          <tr key={t.no} className="border-t border-slate-100"><td className="px-1.5 py-0.5">{fmt(t.date)}</td><td className="px-1.5"><div className="text-[10px] text-slate-500 leading-tight">{t.km}</div><div className="font-semibold leading-tight">{t.en}</div></td>
            <td className="px-1.5">{t.status === "planned" ? <span className="text-slate-400">planned</span> : <b className={t.result === "pass" ? "text-emerald-600" : t.result ? "text-rose-600" : "text-slate-400"}>{t.result || (t.attended === false ? "absent" : "—")}</b>}</td>
            <td className="px-1.5 font-mono">{t.cert_no || "—"}</td><td className="px-1.5">{fmt(t.expires)}</td></tr>))}
        </tbody></table>
    </div>
  );
}
function Discipline({ items }) {
  if (!items.length) return <div className="flex items-center gap-2 text-[12px] text-emerald-700"><BadgeCheck size={15} /> No warnings on record.</div>;
  return <div className="space-y-1">{items.map((d) => (
    <div key={d.no} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px]"><b>{fmt(d.date)}</b> <span className="rounded bg-rose-600 text-white px-1 text-[10px] font-bold uppercase">{d.kind}</span> {d.reason} <span className="text-slate-500">— {d.by}{d.ack ? " · acknowledged" : ""}</span></div>))}</div>;
}

/* Ctrl+P fallback; the A4 PDF button makes the file itself (makePdf). */
const PRINT_CSS = `
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  html, body, #root { height: auto !important; overflow: visible !important; background: #fff !important; }
  body * { visibility: hidden !important; }
  .ws-root, .ws-root * { visibility: visible !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .ws-root { position: absolute !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important; width: 100% !important; height: auto !important; overflow: visible !important; z-index: 0 !important; }
  .ws-scroll { overflow: visible !important; height: auto !important; flex: none !important; }
  .ws-noprint, .ws-pdf-src { display: none !important; }
  .ws-root .break-inside-avoid, .ws-root tr, .ws-root section > div { break-inside: avoid; }
}`;

/* The PDF layout: one column, A4 content width; every [data-pdf] block is placed whole on a page. */
const PDF_W = 720;
function PdfBody({ data, no }) {
  const p = data.person;
  const B = ({ children }) => <div data-pdf="1" className="pb-1">{children}</div>;
  const S = (id) => SECTIONS.find((x) => x[0] === id);
  const Hd = ({ id, en }) => { const [, km, e, icon] = S(id); return <H id={`pdf-${id}`} km={km} en={en || e} icon={icon} />; };
  return (
    <div className="bg-white text-slate-900 font-sans p-1" style={{ width: PDF_W }}>
      <B>
        <div className="flex items-center gap-3 border-b-4 border-slate-900 pb-2">
          <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-black">{(p.name_en || "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
          <div className="min-w-0">
            <div className="text-[13px] text-slate-500">{p.name_kh}</div>
            <div className="text-xl font-black leading-tight">{p.name_en} <span className="text-[12px] font-mono font-normal text-slate-500">{no}</span></div>
            <div className="text-[12px] text-slate-600">{p.position} · {p.section}{p.line ? ` · ${p.line}` : ""} · {p.worker_class} · since {fmt(p.hire_date)}{p.id_card ? ` · ID ${p.id_card}` : ""}</div>
          </div>
          <div className="ml-auto text-right"><div className="text-[11px] text-slate-500">ប្រវត្តិរូបបុគ្គលិក</div><div className="text-[13px] font-black uppercase">Employee wrap sheet</div><div className="text-[10px] text-slate-400">TEST FACTORY CO LTD · demo data</div></div>
        </div>
      </B>
      {[[0, 4], [4, 8], [8, 11], [11, 13]].map(([a, b], i) => <B key={a}>{i === 0 && <Hd id="profile" en="Profile · 13-tab induction" />}<Profile data={data} from={a} to={b} cls="grid-cols-2" /></B>)}
      <B><Hd id="contracts" /><Contracts c={data.contracts} /></B>
      <B><Hd id="timeline" en="Salary & promotions timeline" /><Timeline items={data.timeline} canSalary={data.access.salary} /></B>
      <B><Hd id="attendance" en="Attendance · monthly summary, last 12 months" /><Attendance rows={data.attendance} no={no} pdf /></B>
      <B><Hd id="salary" /><Salary s={data.salary} /></B>
      <B><Hd id="performance" en="Performance evaluation" /><Performance items={data.performance} part="trend" /></B>
      {data.performance.length > 0 && <B><Performance items={data.performance} part="list" /></B>}
      <B><Hd id="training" en="Training & certificates" /><Training items={data.training} /></B>
      <B><Hd id="discipline" en="Discipline & warnings" /><Discipline items={data.discipline} /></B>
    </div>
  );
}
async function makePdf(root, data, no) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const X = 12, W = 186, TOP = 15, BOT = 283; // 12 mm margins; header + page no. sit in the margins
  let y = TOP;
  for (const el of root.querySelectorAll("[data-pdf]")) {
    const c = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: PDF_W + 40 });
    let w = W, h = (c.height * W) / c.width;
    if (h > BOT - TOP) { const f = (BOT - TOP) / h; w *= f; h *= f; }
    if (y + h > BOT && y > TOP) { pdf.addPage(); y = TOP; }
    pdf.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", X, y, w, h);
    y += h + 2;
  }
  const n = pdf.getNumberOfPages();
  const p = data.person;
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(80);
    pdf.text("TEST FACTORY CO LTD  ·  Employee wrap sheet", X, 9);
    pdf.text(`${p.name_en}  ·  ${no}  ·  printed ${fmt(data.today)}`, X + W, 9, { align: "right" });
    pdf.setDrawColor(40); pdf.setLineWidth(0.3); pdf.line(X, 11, X + W, 11);
    pdf.text(`Page ${i} / ${n}`, 105, 291, { align: "center" });
  }
  return pdf;
}

export default function WrapSheet({ no, onClose, viewer: initialViewer = "hr" }) {
  const [viewer, setViewer] = useState(initialViewer);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const pdfRef = useRef(null);
  useEffect(() => {
    if (!pdfBusy || !data) return;
    let live = true;
    (async () => {
      await new Promise((r) => setTimeout(r, 150));
      try { const pdf = await makePdf(pdfRef.current, data, no); if (live) pdf.save(`wrap-sheet-${no}.pdf`); }
      catch (e) { if (live) setErr("Could not make the PDF — try again."); }
      if (live) setPdfBusy(false);
    })();
    return () => { live = false; };
  }, [pdfBusy, data, no]);
  useEffect(() => {
    let live = true; setErr("");
    api(`/api/wrap-sheet?no=${encodeURIComponent(no)}&viewer=${encodeURIComponent(viewer)}`).then((j) => { if (!live) return; if (j.ok) setData(j); else setErr(j.error || "Could not load"); });
    return () => { live = false; };
  }, [no, viewer]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const go = (id) => document.getElementById(`ws-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const p = data?.person;
  const yrs = useMemo(() => (p?.hire_date ? Math.max(0, (Date.parse(data.today) - Date.parse(p.hire_date)) / 3.156e10) : 0), [p, data]);

  return (
    <div className="ws-root yai-pa-popup fixed left-0 right-0 bottom-0 z-[320] bg-slate-100 flex flex-col text-slate-900 font-sans" style={{ top: NAV_BOTTOM }}>
      <style>{PRINT_CSS}</style>
      {pdfBusy && data && !data.denied && createPortal(<div className="ws-pdf-src" style={{ position: "fixed", left: -10000, top: 0, zIndex: -1 }} ref={pdfRef}><PdfBody data={data} no={no} /></div>, document.body)}
      {/* header */}
      <div className="bg-white border-b border-slate-200 px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
        <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-black shrink-0 overflow-hidden">
          {data?.profile?.documents?.photo && data.profile.induction_no ? <img alt="" src={`/api/induction/doc?no=${data.profile.induction_no}&doc=photo`} className="w-full h-full object-cover" /> : (p?.name_en || "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}
        </div>
        <div className="min-w-0">
          <div className="text-[12px] text-slate-500 leading-tight">{p?.name_kh}</div>
          <div className="text-base font-black leading-tight">{p?.name_en || "Loading…"} <span className="text-[11px] font-mono font-normal text-slate-500">{no}</span></div>
          {p && <div className="text-[11px] text-slate-600 leading-tight">{p.position} · {p.section}{p.line ? ` · ${p.line}` : ""}{p.worker_class ? ` · ${p.worker_class}` : ""} · since {fmt(p.hire_date)} ({yrs.toFixed(1)} y){p.id_card ? ` · ID ${p.id_card}` : ""}</div>}
        </div>
        <div className="text-[10px] uppercase tracking-widest font-black text-slate-400 hidden lg:block">ប្រវត្តិរូបបុគ្គលិក · Wrap sheet</div>
        <div className="ml-auto flex items-center gap-2 ws-noprint">
          {data && (
            <label className="flex items-center gap-1 text-[11px] text-slate-500">View as
              <select value={viewer} onChange={(e) => setViewer(e.target.value)} className="h-7 rounded-md border border-slate-300 bg-white px-1 text-[11px] text-slate-800 max-w-[170px]">
                {data.viewers.map((o) => <option key={o.key} value={o.key}>{o.en}</option>)}
              </select>
            </label>
          )}
          <button disabled={!data || data.denied || pdfBusy} onClick={() => setPdfBusy(true)} className="h-8 flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-2.5 text-[12px] font-bold disabled:opacity-60">{pdfBusy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} A4 PDF</button>
          {onClose && <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-300 bg-white" aria-label="Close"><X size={16} /></button>}
        </div>
      </div>
      {/* section nav */}
      <div className="ws-noprint bg-white border-b border-slate-200 px-2 py-1 flex gap-1 overflow-x-auto shrink-0">
        {SECTIONS.map(([id, km, en, Icon]) => (
          <button key={id} onClick={() => go(id)} className="shrink-0 flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 hover:bg-blue-50">
            <Icon size={13} className="text-blue-700" /><span className="leading-none text-left"><span className="block text-[11px] text-slate-500 leading-tight">{km}</span><span className="block text-[12px] font-bold leading-tight">{en}</span></span>
            {data && (data.denied || (id === "salary" && !data.access.salary)) && <Lock size={11} className="text-slate-400" />}
          </button>
        ))}
      </div>
      <div className="ws-scroll flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-3">
        {err && <div className="text-rose-600 text-sm">{err}</div>}
        {!data && !err && <div className="text-slate-400 text-sm py-10 text-center">Loading the wrap sheet…</div>}
        {data && data.denied && (
          <div className="max-w-md mx-auto mt-10 rounded-xl border border-slate-300 bg-white p-5 text-center">
            <Lock size={28} className="mx-auto text-slate-400" />
            <div className="mt-2 text-[13px] text-slate-500">មានតែផ្នែកធនធានមនុស្ស និងអ្នកគ្រប់គ្រងរបស់គាត់ទេ ដែលអាចបើកប្រវត្តិរូបនេះបាន</div>
            <div className="text-[15px] font-black text-slate-800">{data.message}</div>
            <div className="mt-1 text-[12px] text-slate-500">The wrap sheet holds ID, address and family details. Staff and workers can open their own.</div>
          </div>
        )}
        {data && !data.denied && (
          <>
            <section><H id="profile" km="ប្រវត្តិរូប (ទម្រង់ ១៣ ផ្នែក)" en={`Profile · 13-tab induction${data.profile.induction_no ? ` · ${data.profile.induction_no}` : ""}`} icon={Briefcase} right={<span className="text-[10px] text-slate-400 max-md:hidden">{data.profile.source === "workforce" ? "from the workforce record (no induction form)" : data.profile.source === "imported" ? "imported record" : "from onboarding"}</span>} /><Profile data={data} /></section>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <section><H id="contracts" km="កិច្ចសន្យា" en="Contracts" icon={FileSignature} /><Contracts c={data.contracts} /></section>
              <section><H id="timeline" km="ប្រាក់ខែ និងការដំឡើងតំណែង" en="Salary & promotions timeline" icon={TrendingUp} /><Timeline items={data.timeline} canSalary={data.access.salary} /></section>
            </div>
            <section><H id="attendance" km="វត្តមានប្រចាំខែ (១២ ខែ)" en="Attendance · monthly summary, last 12 months" icon={CalendarCheck} /><Attendance rows={data.attendance} no={no} /></section>
            <section><H id="salary" km="ប្រាក់ខែ" en="Salary" icon={Wallet} /><Salary s={data.salary} /></section>
            <section><H id="performance" km="ការវាយតម្លៃការងារ" en="Performance evaluation" icon={Award} /><Performance items={data.performance} /></section>
            <div className="grid grid-cols-1 xl:grid-cols-[3fr_2fr] gap-3">
              <section><H id="training" km="វគ្គបណ្តុះបណ្តាល និងវិញ្ញាបនបត្រ" en="Training & certificates" icon={GraduationCap} /><Training items={data.training} /></section>
              <section><H id="discipline" km="វិន័យ និងការព្រមាន" en="Discipline & warnings" icon={ShieldAlert} /><Discipline items={data.discipline} /></section>
            </div>
            <div className="text-[10px] text-slate-400 text-center pb-2">TEST FACTORY CO LTD · demo data · printed {fmt(data.today)} · viewer: {data.access.role}</div>
          </>
        )}
      </div>
    </div>
  );
}

/* Small button used in tables ("Wrap sheet" column). */
export const WrapButton = ({ onClick }) => (
  <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} title="Open the employee wrap sheet"
    className="inline-flex items-center gap-0.5 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1">
    <UserRound size={10} strokeWidth={3} /> Wrap sheet
  </button>
);
