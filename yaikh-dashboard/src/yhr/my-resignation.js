/* YHR → My Resignation (employee self-service, Gamini 2026-12-21). Demo TEST FACTORY CO LTD, fake people; "Viewing as"
 * picks the person (the demo has no login), like Leave and Payslip.
 *   Submit  — reason (list + note), notice date, last working day (notice period worked out from the contract type and
 *             tenure — Labour Law Art. 75 for UDC, Art. 73 for FDC, none on probation; HR confirms), handover note,
 *             resignation letter (file name only in the demo).
 *   Status  — Submitted → Supervisor → HR → Approved / Rejected; cancel while it is pending.
 *   Final settlement preview (estimate): last month's pay pro-rata, remaining annual leave paid out, seniority indemnity.
 * API: /api/hr-resign-requests (+ /api/hr-leave for the leave balance, /api/benefit-profiles for the basic wage).
 * HR decides in Settings › Resign → Resignation requests; it also shows in My Task Agent (HR approvals).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DoorOpen, Send, X, FileText, CheckCircle2, Circle, XCircle, Clock, Calculator, ExternalLink, Printer } from "lucide-react";
import { contractKind, KIND_LABEL, KIND_TONE } from "./EmployeeMaster";

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-resign-requests";
const DEFAULT_EMP = "EMP-2026-0002";
const DAYMS = 864e5;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtD = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * DAYMS).toISOString().slice(0, 10);
const between = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAYMS);
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const r2 = (n) => Math.round(n * 100) / 100;
const REASONS = [
  ["better_pay", "Better pay elsewhere"], ["family", "Family reasons"], ["health", "Health / pregnancy"], ["home_province", "Returning to home province"],
  ["abroad", "Migrating abroad (Thailand / Korea / Japan)"], ["supervisor", "Supervisor treatment"], ["harassment", "Harassment"], ["workload", "Workload / OT"],
  ["transport", "Transport / distance"], ["study", "Study"], ["other", "Other"],
];
const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm w-full";
const lab = "block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1";

/** Notice the worker gives, by contract type and tenure (demo rule — HR confirms). */
export function noticeRule(kind, tenureDays) {
  const m = tenureDays / 30.44;
  if (kind === "probation") return { days: 0, law: "Probation — no notice needed (Art. 68)" };
  if (kind === "intern") return { days: 7, law: "Internship — 7 days (company rule)" };
  if (kind === "fdc") return m > 12 ? { days: 15, law: "FDC over 1 year — 15 days (Art. 73)" } : m > 6 ? { days: 10, law: "FDC over 6 months — 10 days (Art. 73)" } : { days: 7, law: "FDC up to 6 months — 7 days (company rule)" };
  if (m < 6) return { days: 7, law: "UDC under 6 months — 7 days (Art. 75)" };
  if (m < 24) return { days: 15, law: "UDC 6 months – 2 years — 15 days (Art. 75)" };
  if (m < 60) return { days: 30, law: "UDC 2 – 5 years — 1 month (Art. 75)" };
  if (m < 120) return { days: 60, law: "UDC 5 – 10 years — 2 months (Art. 75)" };
  return { days: 90, law: "UDC over 10 years — 3 months (Art. 75)" };
}
function workDays(from, to) { let n = 0; for (let d = from; d <= to; d = addDays(d, 1)) if (new Date(`${d}T00:00:00Z`).getUTCDay() !== 0) n += 1; return n; }

const STEPS = [["employee", "Submitted"], ["supervisor", "Leader"], ["hr", "HR"], ["done", "Approved"]];
const STATUS_TONE = { pending_supervisor: "bg-amber-50 text-amber-700 border-amber-200", pending_hr: "bg-blue-50 text-blue-700 border-blue-200", approved: "bg-emerald-50 text-emerald-700 border-emerald-200", rejected: "bg-rose-50 text-rose-700 border-rose-200", cancelled: "bg-slate-50 text-slate-500 border-slate-200" };
const STATUS_LABEL = { pending_supervisor: "Waiting supervisor", pending_hr: "Waiting HR", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled" };

export default function MyResignation() {
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [emp, setEmp] = useState(() => localStorage.getItem("yai-demo-me") || DEFAULT_EMP);
  const [leave, setLeave] = useState(null);
  const [basic, setBasic] = useState(null);
  const [items, setItems] = useState(null);
  const [today, setToday] = useState(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10));
  const [msg, setMsg] = useState("");

  useEffect(() => { fetch("/api/workforce-master?status=active").then((r) => r.json()).then((j) => setPeople((j.items || []).sort((a, b) => String(a.name_en).localeCompare(String(b.name_en))))).catch(() => {}); }, []);
  const me = useMemo(() => people.find((p) => p.no === emp) || null, [people, emp]);
  const load = useCallback(() => {
    setItems(null); setLeave(null); setBasic(null);
    fetch(`${API}?employee_no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((j) => { setItems(j.items || []); if (j.today) setToday(j.today); }).catch(() => setItems([]));
    fetch(`/api/hr-leave?employee_no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((j) => setLeave(j?.ok ? j : null)).catch(() => {});
    fetch(`/api/benefit-profiles?employee_no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((j) => setBasic(Number(j?.items?.[0]?.base_salary_usd) || null)).catch(() => {});
  }, [emp]);
  useEffect(() => { localStorage.setItem("yai-demo-me", emp); load(); }, [emp, load]);

  const kind = me ? contractKind(me) : "";
  const tenure = me?.hire_date ? between(me.hire_date, today) : 0;
  const rule = noticeRule(kind, tenure);
  const open = (items || []).find((i) => ["pending_supervisor", "pending_hr", "approved"].includes(i.status));

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 text-white flex items-center justify-center shadow-sm"><DoorOpen size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">My Resignation</h2>
          <div className="text-xs text-slate-400">ការលាឈប់របស់ខ្ញុំ · {COMPANY}</div>
        </div>
        <div className="w-full md:w-auto md:ml-auto flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">Viewing as</span>
          <select value={emp} onChange={(e) => setEmp(e.target.value)} className="flex-1 md:flex-none min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 md:max-w-[280px]" title="Demo: pick who is signed in">
            {!people.length && <option value={emp}>{emp}</option>}
            {people.map((p) => <option key={p.no} value={p.no}>{p.name_en} · {p.no}</option>)}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3">
        {msg && <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center gap-2"><CheckCircle2 size={16} /><span>{msg}</span><button onClick={() => setMsg("")} className="ml-auto"><X size={14} /></button></div>}
        <div className="grid xl:grid-cols-[minmax(0,1fr)_380px] gap-3 items-start">
          <div className="space-y-3">
            <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black flex items-center justify-center">{String(me?.name_en || "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
              <div className="min-w-0">
                <div className="font-black text-slate-800">{me?.name_en || emp}</div>
                <div className="text-xs text-slate-500">{me?.name_kh ? `${me.name_kh} · ` : ""}{emp} · {[me?.section, me?.line, me?.position].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="ml-auto flex flex-wrap gap-2 text-xs">
                {kind && <span className={`inline-flex items-center px-2 py-0.5 rounded-md border font-bold ${KIND_TONE[kind]}`}>{KIND_LABEL[kind]}</span>}
                <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 font-bold text-slate-600">Joined {fmtD(me?.hire_date)} · {(tenure / 30.44).toFixed(1)} months</span>
              </div>
            </div>
            {items === null ? <div className="text-center text-slate-400 text-sm py-10">Loading…</div>
              : open ? <RequestStatus it={open} me={me} kind={kind} today={today} onChanged={(t) => { setMsg(t); load(); }} goHr={() => navigate("/dashboard/hr-resign?tab=requests")} />
                : <SubmitForm emp={emp} me={me} kind={kind} today={today} rule={rule} onDone={(it) => { setMsg(`Resignation request ${it.no} sent to ${it.supervisor?.name || "your supervisor"}.`); load(); }} />}
            {(items || []).filter((i) => i !== open).length > 0 && (
              <div className="rounded-xl bg-white border border-slate-200 p-3">
                <div className="font-black text-slate-800 mb-2 text-sm">Earlier requests</div>
                {(items || []).filter((i) => i !== open).map((i) => (
                  <div key={i.no} className="flex flex-wrap items-center gap-2 border-t border-slate-100 py-1.5 text-sm">
                    <span className="font-mono text-xs text-slate-500">{i.no}</span><span>{fmtD(i.last_day)}</span>
                    <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${STATUS_TONE[i.status]}`}>{STATUS_LABEL[i.status]}</span>
                    {i.chain?.at(-1)?.note && <span className="text-xs text-slate-400 truncate">“{i.chain.at(-1).note}”</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <Settlement me={me} kind={kind} today={today} lastDay={open?.last_day || addDays(today, rule.days)} basic={basic} leave={leave} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- The Resign Request letter (KH / EN / ZH), printable ---------------- */
const COMPANY_KM = "ក្រុមហ៊ុន ធេស្ត ហ្វាក់ធ័រី ឯ.ក";
const ADDRESS = "ផ្លូវជាតិលេខ ៤ សង្កាត់ចោមចៅ ខណ្ឌពោធិ៍សែនជ័យ រាជធានីភ្នំពេញ · National Road 4, Chaom Chau, Pou Senchey, Phnom Penh · 金边";
const SEX = { M: ["ប្រុស", "Male", "男"], F: ["ស្រី", "Female", "女"] };
const KH_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const maskId = (no) => { let h = 7; for (const c of String(no)) h = (h * 31 + c.charCodeAt(0)) % 1e9; return `•••••${String(h).slice(-4).padStart(4, "0")}`; };
const L3 = ({ km, en, zh }) => (<span className="block leading-tight"><span className="text-[11px] text-slate-700">{km}</span> <span className="text-[11px] font-bold text-slate-800">{en}</span> <span className="text-[10px] text-slate-500">{zh}</span></span>);
const Line = ({ km, en, zh, children, wide }) => (
  <div className={`flex items-end gap-2 ${wide ? "col-span-2" : ""}`}>
    <span className="shrink-0"><L3 km={km} en={en} zh={zh} /></span>
    <span className="flex-1 min-w-0 border-b border-dotted border-slate-400 pb-0.5 text-[13px] font-semibold text-slate-900">{children}</span>
  </div>
);
function printNode(node) {
  if (!node) return;
  const w = window.open("", "_blank", "width=900,height=1200");
  if (!w) { window.print(); return; }
  const css = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Resign request</title>${css}<style>@page{size:A4;margin:12mm}body{background:#fff}.no-print{display:none!important}</style></head><body>${node.outerHTML}</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 700);
}

/** The letter. `f` = form values; `edit` = inputs live; `it` = a sent request (read-only, with the approval trail). */
function Letter({ me, kind, f, set, edit, rule, today, it, sigOnFile }) {
  const sex = SEX[me?.sex] || ["", me?.sex || "", ""];
  const d = it ? String(it.createdAt || today).slice(0, 10) : today;
  const dateKm = `ភ្នំពេញ ថ្ងៃទី ${Number(d.slice(8, 10))} ខែ${KH_MONTHS[Number(d.slice(5, 7)) - 1]} ឆ្នាំ ${d.slice(0, 4)}`;
  const from = it ? it.last_day : f.last_day;
  const short = edit && rule.days > 0 && from < addDays(f.notice_date || today, rule.days);
  const reason = REASONS.find(([k]) => k === (it ? it.reason : f.reason))?.[1];
  const chain = it?.chain || [];
  const sup = chain.find((c) => c.step === "supervisor"); const hr = chain.find((c) => c.step === "hr");
  const Sig = ({ who, step, name }) => (
    <div className="text-center">
      <L3 {...who} />
      <div className="h-14 flex items-center justify-center">
        {step?.action === "approved" ? <span className="font-[cursive] text-lg text-indigo-800 italic">{step.by}</span>
          : step?.action === "rejected" ? <span className="text-xs font-bold text-rose-600">Rejected</span>
            : step?.action === "submitted" || (who.en === "Requested by" && sigOnFile) ? <span className="font-[cursive] text-lg text-indigo-800 italic">{name}</span> : null}
      </div>
      <div className="border-t border-slate-400 pt-0.5 text-[11px] font-semibold text-slate-700">{step?.by || (who.en === "Requested by" ? name : "")}&nbsp;</div>
      {step?.at && <div className="text-[10px] text-slate-400">{new Date(step.at).toLocaleDateString("en-GB", { timeZone: "Asia/Phnom_Penh" })}</div>}
    </div>
  );
  return (
    <div className="bg-white rounded-md shadow-[0_2px_18px_rgba(15,23,42,.12)] border border-slate-200 px-6 md:px-10 py-8 text-slate-900 max-w-[820px] mx-auto">
      <div className="flex items-start gap-3 border-b-2 border-slate-800 pb-3">
        <img src={`${process.env.PUBLIC_URL || ""}/brand/test-factory-logo.svg`} alt="" className="w-12 h-12 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
        <div className="flex-1 text-center">
          <div className="text-base font-bold">{COMPANY_KM}</div>
          <div className="text-lg font-black tracking-wide">{COMPANY}</div>
          <div className="text-[10px] text-slate-500">{ADDRESS}</div>
        </div>
      </div>
      <div className="text-center my-4">
        <div className="text-xl font-bold">ពាក្យសុំលាឈប់</div>
        <div className="text-lg font-black tracking-[0.2em]">RESIGN REQUEST</div>
        <div className="text-sm text-slate-500">辞职请求</div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <Line km="ឈ្មោះ" en="Name" zh="姓名">{me?.name_kh ? `${me.name_kh} · ` : ""}{me?.name_en || ""}</Line>
        <Line km="ភេទ" en="Sex" zh="性别">{sex.join(" / ")}</Line>
        <Line km="អត្តលេខ" en="Employee ID" zh="工号">{me?.no || ""}</Line>
        <Line km="មុខតំណែង" en="Position" zh="职位">{me?.position || ""}</Line>
        <Line km="ផ្នែក / ក្រុមហ៊ុន" en="Department / Company" zh="部门 / 公司">{[me?.section, me?.line].filter(Boolean).join(" · ")} / {COMPANY}</Line>
        <Line km="ថ្ងៃចូលធ្វើការ" en="Start date" zh="入职日期">{fmtD(me?.hire_date)} {kind ? `(${KIND_LABEL[kind]})` : ""}</Line>
        <Line km="សុំលាឈប់ចាប់ពីថ្ងៃទី" en="Resign from" zh="离职日期" wide>
          {edit ? <input type="date" value={f.last_day} min={today} onChange={set("last_day")} className="no-print bg-transparent outline-none font-semibold" /> : fmtD(from)}
          {edit && <span className="text-[11px] font-normal text-slate-500 ml-2">{rule.days ? `notice ${rule.days} days · ${rule.law}` : rule.law}</span>}
        </Line>
      </div>
      {short && <div className="no-print mt-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-1.5 text-[12px] text-amber-800 font-semibold">⚠ តិចជាងការជូនដំណឹង {rule.days} ថ្ងៃ · Under {rule.days}-day notice (earliest {fmtD(addDays(f.notice_date || today, rule.days))}) · 少于 {rule.days} 天通知期 — HR may ask you to work the full notice.</div>}
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
        <div className="col-span-2 md:col-span-1">
          <L3 km="ប្រភេទមូលហេតុ" en="Reason category" zh="原因类别" />
          {edit ? <select value={f.reason} onChange={set("reason")} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"><option value="">Pick a reason… / ជ្រើសរើស</option>{REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            : <div className="mt-1 border-b border-dotted border-slate-400 text-[13px] font-semibold">{reason}</div>}
        </div>
        <div className="col-span-2">
          <L3 km="សូមរៀបរាប់មូលហេតុលម្អិត" en="Describe your reason in detail" zh="请详细说明原因" />
          {edit ? <textarea value={f.note} onChange={set("note")} rows={3} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" placeholder="…" />
            : <div className="mt-1 min-h-[40px] border-b border-dotted border-slate-400 text-[13px] whitespace-pre-wrap">{it?.note || ""}</div>}
        </div>
        <div className="col-span-2">
          <L3 km="ការប្រគល់ការងារ (ស្រេចចិត្ត)" en="Handover notes — who will take over pending duties (optional)" zh="交接说明（可选）" />
          {edit ? <textarea value={f.handover} onChange={set("handover")} rows={2} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" placeholder="…" />
            : <div className="mt-1 min-h-[28px] border-b border-dotted border-slate-400 text-[13px] whitespace-pre-wrap">{it?.handover || ""}</div>}
        </div>
      </div>
      <div className="mt-4 rounded-md bg-slate-50 border border-slate-200 px-4 py-3 text-[12px] leading-relaxed space-y-1">
        <p>ខ្ញុំបាទ/នាងខ្ញុំ សូមលាឈប់ពីការងារដោយស្ម័គ្រចិត្ត គ្មានការបង្ខិតបង្ខំពីនរណាម្នាក់ឡើយ ហើយនឹងប្រគល់ទ្រព្យសម្បត្តិរបស់ក្រុមហ៊ុន (កាតបុគ្គលិក ឯកសណ្ឋាន ឧបករណ៍) មុនថ្ងៃធ្វើការចុងក្រោយ។</p>
        <p><b>I resign of my own free will, without pressure from anyone,</b> and I will return all company property (staff ID card, uniform, tools) before my last working day.</p>
        <p className="text-slate-500">本人自愿辞职，未受任何人强迫，并将在最后工作日前归还公司全部财物（工卡、制服、工具）。</p>
      </div>
      <div className="mt-5 text-right text-[12px]"><span>{dateKm}</span><span className="text-slate-500"> · Phnom Penh, {fmtD(d)}</span></div>
      <div className="mt-3 grid grid-cols-3 gap-4">
        <Sig who={{ km: "ស្នើសុំដោយ", en: "Requested by", zh: "申请人" }} step={chain.find((c) => c.step === "employee")} name={me?.name_en} />
        <Sig who={{ km: "ប្រធានក្រុម", en: "Leader", zh: "组长" }} step={sup} />
        <Sig who={{ km: "នាយក (ធនធានមនុស្ស)", en: "Director (HR)", zh: "人事主管" }} step={hr} />
      </div>
      <div className="mt-6 border-t-2 border-dashed border-slate-300 pt-4">
        <div className="text-center font-bold text-sm">បង្កាន់ដៃទទួលប្រាក់ · PAYMENT RECEIPT · 收款收据</div>
        <p className="text-[11px] text-slate-600 mt-1 text-center">ខ្ញុំបានទទួលប្រាក់ទូទាត់ចុងក្រោយគ្រប់ចំនួន · I have received my final settlement in full · 本人已全额收到最终结算款</p>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
          <Line km="ឈ្មោះ" en="Name" zh="姓名">{me?.name_en || ""}</Line>
          <Line km="អត្តសញ្ញាណប័ណ្ណ" en="ID card" zh="身份证">{me ? maskId(me.no) : ""}</Line>
          <Line km="ថ្ងៃ / ខែ / ឆ្នាំ" en="Day / Month / Year" zh="日 / 月 / 年">&nbsp;</Line>
          <Line km="រដ្ឋបាលធនធានមនុស្ស" en="HR Administration" zh="人事行政">&nbsp;</Line>
        </div>
      </div>
    </div>
  );
}

function SubmitForm({ emp, me, kind, today, rule, onDone }) {
  const [f, setF] = useState({ reason: "", note: "", notice_date: today, last_day: addDays(today, rule.days), handover: "" });
  useEffect(() => setF((x) => ({ ...x, notice_date: today, last_day: addDays(today, rule.days) })), [emp, today, rule.days]);
  const [agree, setAgree] = useState(false);
  const [sigOnFile, setSigOnFile] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => setAgree(false), [emp]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const send = async () => {
    setErr("");
    if (!f.reason) { setErr("Pick a reason category."); return; }
    if (!f.note.trim()) { setErr("Describe your reason in detail."); return; }
    setBusy(true);
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ employee_no: emp, reason: f.reason, note: f.note, notice_date: f.notice_date, last_day: f.last_day, notice_days: between(f.notice_date, f.last_day), handover: f.handover, declared: true, signature: sigOnFile ? "on_file" : "none" }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setErr(r.error || "Failed"); return; }
    onDone(r.item);
  };
  return (
    <div className="space-y-3">
      <Letter me={me} kind={kind} f={f} set={set} edit rule={rule} today={today} sigOnFile={sigOnFile} />
      <div className="max-w-[820px] mx-auto rounded-xl bg-white border border-slate-200 p-4 space-y-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sigOnFile} onChange={(e) => setSigOnFile(e.target.checked)} /><span>Use signature on file · ប្រើហត្ថលេខាដែលមានក្នុងប្រព័ន្ធ</span></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span><b>ខ្ញុំសូមបញ្ជាក់ និងយល់ព្រមលើការប្រកាសទាំងអស់ខាងលើ</b><br />I confirm and agree to all the declarations stated above.</span></label>
        {err && <div className="text-sm text-rose-600">{err}</div>}
        <button disabled={!agree || busy} onClick={send} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black tracking-wide disabled:opacity-40 disabled:cursor-not-allowed"><Send size={16} /><span>{busy ? "SENDING…" : "SUBMIT RESIGN REQUEST"}</span></button>
        <p className="text-center text-[11px] text-slate-500">Your request will be digitally delivered to the HR department for verification · សំណើរបស់អ្នកនឹងត្រូវបញ្ជូនជាឌីជីថលទៅផ្នែកធនធានមនុស្សដើម្បីផ្ទៀងផ្ទាត់</p>
      </div>
    </div>
  );
}

function RequestStatus({ it, me, kind, today, onChanged, goHr }) {
  const ref = useRef(null);
  const rejected = it.status === "rejected";
  const doneIdx = it.status === "pending_supervisor" ? 1 : it.status === "pending_hr" ? 2 : 4;
  const cancel = async () => {
    if (!window.confirm(`Cancel resignation request ${it.no}?`)) return;
    const r = await fetch(API, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: it.no, action: "cancel" }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    if (!r.ok) { alert(r.error || "Failed"); return; }
    onChanged(`Request ${it.no} cancelled.`);
  };
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <FileText size={16} className="text-rose-600" /><div className="font-black text-slate-800">Resign request {it.no}</div>
          <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${STATUS_TONE[it.status]}`}>{STATUS_LABEL[it.status]}</span>
          {it.resign_no && <span className="text-xs text-emerald-700 font-semibold">On the Resign list as {it.resign_no}</span>}
          <span className="ml-auto flex flex-wrap gap-2">
            <button onClick={() => printNode(ref.current)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"><Printer size={13} /><span>Print / PDF</span></button>
            {String(it.status).startsWith("pending") && <button onClick={goHr} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50"><ExternalLink size={13} /><span>Demo: decide as leader / HR</span></button>}
            {String(it.status).startsWith("pending") && <button onClick={cancel} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-bold"><X size={13} /><span>Cancel request</span></button>}
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto py-1">
          {STEPS.map(([k, l], i) => {
            const done = i < doneIdx; const cur = i === doneIdx && !rejected; const Icon = done ? CheckCircle2 : rejected && i === doneIdx ? XCircle : cur ? Clock : Circle;
            return (
              <React.Fragment key={k}>
                {i > 0 && <span className={`h-0.5 w-8 md:w-14 ${done ? "bg-emerald-400" : "bg-slate-200"}`} />}
                <span className={`flex items-center gap-1 text-xs font-bold whitespace-nowrap ${done ? "text-emerald-700" : cur ? "text-amber-600" : "text-slate-400"}`}><Icon size={16} />{l}</span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      <div ref={ref}><Letter me={me} kind={kind} f={{}} it={it} today={today} rule={{ days: 0 }} sigOnFile={it.signature === "on_file"} /></div>
    </div>
  );
}

function Settlement({ me, kind, today, lastDay, basic, leave }) {
  const s = useMemo(() => {
    if (!me || !basic) return null;
    const daily = basic / 26;
    const ms = `${lastDay.slice(0, 7)}-01`;
    const wd = Math.min(26, workDays(ms, lastDay));
    const lastPay = r2(daily * wd);
    const intern = kind === "intern";
    const monthsAhead = Math.max(0, Math.floor(between(today, lastDay) / 30.44));
    const remain = intern ? null : Math.max(0, r2(Number(leave?.balance?.annual?.remaining || 0) + 1.5 * monthsAhead));
    const alPay = intern ? 0 : r2(remain * daily);
    let sen = 0; let senNote = "";
    if (kind === "udc") {
      const y = Number(lastDay.slice(0, 4)); const half = lastDay.slice(5) > "06-30" ? `${y}-06-30` : `${y - 1}-12-31`;
      const start = me.hire_date && me.hire_date > half ? me.hire_date : half;
      const months = Math.max(0, between(start, lastDay) / 30.44);
      sen = r2(7.5 * daily * Math.min(6, months) / 6);
      senNote = `7.5 days' wages per half-year, pro-rata ${months.toFixed(1)} months since ${fmtD(start)} (Prakas 443/2018)`;
    } else if (kind === "fdc") senNote = "FDC: the 5% severance is paid at the contract end, not on an early resignation (Art. 73)";
    else senNote = kind === "intern" ? "Internship: no seniority indemnity" : "Probation: no seniority indemnity";
    return { daily, wd, lastPay, remain, alPay, sen, senNote, total: r2(lastPay + alPay + sen) };
  }, [me, kind, today, lastDay, basic, leave]);
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-4 h-fit">
      <div className="flex items-center gap-2 mb-1"><Calculator size={16} className="text-emerald-600" /><div className="font-black text-slate-800">Final settlement preview</div></div>
      <div className="text-[11px] text-slate-400 mb-3">Estimate for a last working day of {fmtD(lastDay)} — HR and payroll confirm the real figures.</div>
      {!s ? <div className="text-sm text-slate-400 py-6 text-center">Loading pay and leave…</div> : (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-xs text-slate-500"><span>Basic wage {usd(basic)} / month · daily {usd(s.daily)} (÷ 26)</span></div>
          <Row l="Last month's pay (pro-rata)" sub={`${s.wd} working days in ${MONTHS[Number(lastDay.slice(5, 7)) - 1]}`} v={usd(s.lastPay)} />
          <Row l="Remaining annual leave paid out" sub={s.remain == null ? "Internship — no annual-leave entitlement" : `${s.remain} days (balance + 1.5 days a month to the last day)`} v={usd(s.alPay)} />
          <Row l="Seniority indemnity" sub={s.senNote} v={usd(s.sen)} />
          <div className="flex justify-between items-center border-t-2 border-slate-200 pt-2"><span className="font-black text-slate-800">Estimated total (before tax / NSSF)</span><span className="text-xl font-black text-emerald-700">{usd(s.total)}</span></div>
          <div className="text-[11px] text-slate-400">Paid with the final settlement after the last working day; ID card, uniform and tools are returned at handover.</div>
        </div>
      )}
    </div>
  );
}
const Row = ({ l, sub, v }) => (
  <div className="flex justify-between gap-3 border-t border-slate-100 pt-2">
    <div><div className="font-semibold text-slate-700">{l}</div><div className="text-[11px] text-slate-400">{sub}</div></div>
    <div className="font-mono font-bold text-slate-800 whitespace-nowrap">{v}</div>
  </div>
);
