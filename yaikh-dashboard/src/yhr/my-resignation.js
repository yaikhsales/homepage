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
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DoorOpen, Send, X, FileText, CheckCircle2, Circle, XCircle, Clock, Calculator, Paperclip, ExternalLink } from "lucide-react";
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

const STEPS = [["employee", "Submitted"], ["supervisor", "Supervisor"], ["hr", "HR"], ["done", "Approved"]];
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
        <div className="grid xl:grid-cols-[1.2fr_1fr] gap-3">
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
              : open ? <RequestStatus it={open} onChanged={(t) => { setMsg(t); load(); }} goHr={() => navigate("/dashboard/hr-resign?tab=requests")} />
                : <SubmitForm emp={emp} today={today} rule={rule} onDone={(it) => { setMsg(`Resignation request ${it.no} sent to ${it.supervisor?.name || "your supervisor"}.`); load(); }} />}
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

function SubmitForm({ emp, today, rule, onDone }) {
  const [f, setF] = useState({ reason: "", note: "", notice_date: today, last_day: addDays(today, rule.days), handover: "", file: null });
  useEffect(() => setF((x) => ({ ...x, notice_date: today, last_day: addDays(today, rule.days) })), [emp, today, rule.days]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const minLast = addDays(f.notice_date || today, rule.days);
  const short = f.last_day < minLast;
  const set = (k) => (e) => setF((x) => {
    const v = e.target.value; const n = { ...x, [k]: v };
    if (k === "notice_date" && v) n.last_day = addDays(v, rule.days);
    return n;
  });
  const send = async () => {
    setErr("");
    if (!f.reason) { setErr("Pick a reason."); return; }
    if (!window.confirm(`Send your resignation, last working day ${fmtD(f.last_day)}? Your supervisor and HR will review it.`)) return;
    setBusy(true);
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ employee_no: emp, reason: f.reason, note: f.note, notice_date: f.notice_date, last_day: f.last_day, notice_days: between(f.notice_date, f.last_day), handover: f.handover, letter: f.file ? { name: f.file.name, size: f.file.size } : null }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setErr(r.error || "Failed"); return; }
    onDone(r.item);
  };
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
      <div className="flex items-center gap-2"><Send size={16} className="text-rose-600" /><div className="font-black text-slate-800">Submit a resignation request</div></div>
      <div className="rounded-lg bg-indigo-50/70 border border-indigo-100 px-3 py-2 text-[12px] text-indigo-900"><b>Notice period:</b> {rule.days ? `${rule.days} days` : "none"} · {rule.law} · HR confirms.</div>
      <div className="grid md:grid-cols-2 gap-3">
        <label><span className={lab}>Reason</span><select value={f.reason} onChange={set("reason")} className={sel}><option value="">Pick a reason…</option>{REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label><span className={lab}>Note (optional)</span><input value={f.note} onChange={set("note")} placeholder="Anything HR should know" className={sel} /></label>
        <label><span className={lab}>Notice date</span><input type="date" value={f.notice_date} min={today} onChange={set("notice_date")} className={sel} /></label>
        <label><span className={lab}>Last working day</span><input type="date" value={f.last_day} min={f.notice_date} onChange={set("last_day")} className={`${sel} ${short ? "border-amber-400" : ""}`} />
          <span className={`block text-[11px] mt-1 ${short ? "text-amber-600 font-semibold" : "text-slate-400"}`}>{short ? `Shorter than the ${rule.days}-day notice (earliest ${fmtD(minLast)}) — HR may ask you to work the full notice.` : `Earliest by the rule: ${fmtD(minLast)}`}</span></label>
        <label className="md:col-span-2"><span className={lab}>Handover note</span><textarea value={f.handover} onChange={set("handover")} rows={3} placeholder="Who takes over your work, open tasks, tools and ID card to return…" className={sel} /></label>
        <label className="md:col-span-2"><span className={lab}>Resignation letter (optional)</span>
          <span className="flex items-center gap-2"><input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setF((x) => ({ ...x, file: e.target.files?.[0] || null }))} className="text-sm" />{f.file && <span className="text-xs text-slate-500 flex items-center gap-1"><Paperclip size={12} />{f.file.name}</span>}</span>
          <span className="block text-[11px] text-slate-400 mt-1">Demo: only the file name is kept.</span></label>
      </div>
      {err && <div className="text-sm text-rose-600">{err}</div>}
      <div className="flex justify-end"><button disabled={busy} onClick={send} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50"><Send size={15} /><span>{busy ? "Sending…" : "Submit resignation"}</span></button></div>
    </div>
  );
}

function RequestStatus({ it, onChanged, goHr }) {
  const rejected = it.status === "rejected";
  const doneIdx = it.status === "pending_supervisor" ? 1 : it.status === "pending_hr" ? 2 : 4;
  const cancel = async () => {
    if (!window.confirm(`Cancel resignation request ${it.no}?`)) return;
    const r = await fetch(API, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: it.no, action: "cancel" }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    if (!r.ok) { alert(r.error || "Failed"); return; }
    onChanged(`Request ${it.no} cancelled.`);
  };
  const reason = REASONS.find(([k]) => k === it.reason)?.[1] || it.reason;
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <FileText size={16} className="text-rose-600" /><div className="font-black text-slate-800">Resignation request {it.no}</div>
        <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${STATUS_TONE[it.status]}`}>{STATUS_LABEL[it.status]}</span>
        {it.resign_no && <span className="text-xs text-emerald-700 font-semibold">On the Resign list as {it.resign_no}</span>}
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
      <div className="grid sm:grid-cols-2 gap-2 text-sm">
        <div><span className={lab}>Reason</span>{reason}{it.note ? ` — ${it.note}` : ""}</div>
        <div><span className={lab}>Supervisor</span>{it.supervisor?.name || "—"}</div>
        <div><span className={lab}>Notice date</span>{fmtD(it.notice_date)}</div>
        <div><span className={lab}>Last working day</span><b>{fmtD(it.last_day)}</b> ({it.notice_days} days' notice)</div>
        {it.handover && <div className="sm:col-span-2"><span className={lab}>Handover note</span>{it.handover}</div>}
        {it.letter && <div className="sm:col-span-2 text-xs text-slate-500 flex items-center gap-1"><Paperclip size={12} />{it.letter.name}</div>}
      </div>
      <div className="border-t border-slate-100 pt-2 space-y-1">
        {(it.chain || []).map((c, i) => <div key={i} className="text-xs text-slate-500"><b className="text-slate-700">{c.role}</b> · {c.by} · {c.action} · {new Date(c.at).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "medium", timeStyle: "short" })}{c.note ? ` — “${c.note}”` : ""}</div>)}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {String(it.status).startsWith("pending") && <button onClick={goHr} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50"><ExternalLink size={13} /><span>Demo: decide as supervisor / HR</span></button>}
        {String(it.status).startsWith("pending") && <button onClick={cancel} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-bold"><X size={13} /><span>Cancel request</span></button>}
      </div>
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
