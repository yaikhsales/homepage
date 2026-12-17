/* YHR → My Attendance (Gamini 2026-12-16), demo TEST FACTORY CO LTD — fake people only.
 * "Viewing as" picks the person (no login in the demo). Period: year → month, a date range, or one day.
 * Each day: clock-in / clock-out with the face scan machine (HR Settings → Face scan machines), shift,
 * hours worked, late minutes, early out, OT, status (Present / Late / Absent / On leave / Holiday / Day off)
 * and period totals. Print → a clean A4 sheet (print to PDF) with the company header and the person's details.
 * Request a correction for a missed or wrong punch → supervisor → HR; once HR records it the day
 * is rewritten and marked "corrected". Corrections tab = my requests + the approvals inbox.
 * Checklist (all staff) — the HR-wide sheet from the old Attendance sub-menu — stays one click away.
 * API: /api/hr-attendance (spec in yaikh-com/lib/hr-attendance.ts). No in-page back arrow.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Fingerprint, Printer, ClipboardList, Check, X, Clock, Paperclip, Send, Wrench, Inbox, User, Sparkles, Pencil, DoorOpen } from "lucide-react";
import GatePassTab from "./gate-pass";

const COMPANY = "TEST FACTORY CO LTD";
const COMPANY_KH = "ក្រុមហ៊ុន តេស្ត ហ្វាក់ទ័រី ឯ.ក";
const API = "/api/hr-attendance";
const DEFAULT_EMP = "EMP-2026-0002";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const D = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const fmtShort = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : "—");
const h2 = (n) => (n ? (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1") : "·");
const minTxt = (m) => (m ? (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`) : "·");

const ST = {
  present: { en: "Present", km: "មានវត្តមាន", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  late: { en: "Late", km: "យឺត", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  absent: { en: "Absent", km: "អវត្តមាន", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  leave: { en: "On leave", km: "ច្បាប់", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  holiday: { en: "Holiday", km: "ថ្ងៃបុណ្យ", cls: "bg-teal-50 text-teal-700 border-teal-200" },
  dayoff: { en: "Day off", km: "ថ្ងៃសម្រាក", cls: "bg-slate-50 text-slate-500 border-slate-200" },
};
const FIX_ST = {
  pending_supervisor: ["Waiting supervisor", "bg-amber-50 text-amber-700 border-amber-200"],
  pending_hr: ["Waiting HR", "bg-blue-50 text-blue-700 border-blue-200"],
  approved: ["Corrected", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  rejected: ["Rejected", "bg-rose-50 text-rose-700 border-rose-200"],
  cancelled: ["Cancelled", "bg-slate-50 text-slate-500 border-slate-200"],
};
const KIND = { missing_in: "Missing clock-in", missing_out: "Missing clock-out", wrong_time: "Wrong time" };
const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
const L = ({ km, en }) => <div><div className="text-[11px] text-slate-400 leading-tight">{km}</div><div className="text-xs font-bold text-slate-600 leading-tight">{en}</div></div>;
const monthEnd = (ym) => `${ym}-${String(new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate()).padStart(2, "0")}`;

function Chain({ it }) {
  const by = (s) => [...(it.chain || [])].reverse().find((c) => c.step === s);
  const node = (label, who, c, waiting) => {
    const ok = c && ["approved", "recorded", "applied"].includes(c.action); const no = c && c.action === "rejected";
    return (
      <div className="flex items-center gap-1.5 min-w-0" title={c?.note || ""}>
        <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${ok ? "bg-emerald-500 text-white" : no ? "bg-rose-500 text-white" : waiting ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-400"}`}>{ok ? <Check size={12} /> : no ? <X size={12} /> : <Clock size={11} />}</span>
        <div className="leading-tight min-w-0"><div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div><div className="text-[11px] font-semibold text-slate-700 truncate">{c ? `${c.by}${c.at ? ` · ${fmtShort(String(c.at).slice(0, 10))}` : ""}` : who}</div></div>
      </div>
    );
  };
  const sup = by("supervisor"); const hr = by("hr");
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {node("Employee", it.name_en, (it.chain || [])[0])}<span className="text-slate-300">→</span>
      {node("Supervisor", it.supervisor?.name || "Department head", sup, it.status === "pending_supervisor")}<span className="text-slate-300">→</span>
      {node("HR records", "HR", hr, it.status === "pending_hr")}
      {[sup, hr].filter((c) => c?.note).map((c, i) => <span key={i} className="text-[11px] text-rose-600 italic">“{c.note}”</span>)}
    </div>
  );
}

export default function YhrAttendance() {
  const navigate = useNavigate();
  const location = useLocation();
  const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [tab, setTab] = useState(qs.get("tab") || "me");
  const [people, setPeople] = useState([]);
  const [emp, setEmp] = useState(qs.get("emp") || DEFAULT_EMP);
  const [mode, setMode] = useState("month");
  const [today, setToday] = useState(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10));
  const [ym, setYm] = useState(today.slice(0, 7));
  const [range, setRange] = useState({ from: `${today.slice(0, 7)}-01`, to: today });
  const [day, setDay] = useState(today);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [fixDay, setFixDay] = useState(null);
  const [print, setPrint] = useState(false);
  const [inbox, setInbox] = useState(null);

  useEffect(() => {
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error();
      const list = (j.items || []).filter((e) => e.status === "active").sort((a, b) => String(a.name_en).localeCompare(String(b.name_en)));
      setPeople(list);
      if (!list.some((p) => p.no === emp) && list.length) setEmp(list[0].no);
    }).catch(() => setErr("Could not load the people list."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const period = mode === "month" ? `month=${ym}` : mode === "range" ? `from=${range.from}&to=${range.to}` : `date=${day}`;
  const load = useCallback(() => {
    if (!emp) return;
    setData(null); setErr("");
    fetch(`${API}?employee_no=${encodeURIComponent(emp)}&${period}`).then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error(j?.error || "load failed");
      setData(j); setToday(j.today);
    }).catch((e) => setErr(e.message || "Could not load attendance."));
  }, [emp, period]);
  useEffect(() => { load(); }, [load]);
  const loadInbox = useCallback(() => { fetch(`${API}?inbox=all`).then((r) => r.json()).then((j) => setInbox(j?.ok ? j.items : [])).catch(() => setInbox([])); }, []);
  useEffect(() => { loadInbox(); }, [loadInbox]);

  const act = async (no, action, note = "") => {
    const r = await fetch(API, json("PATCH", { no, action, note })).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); return false; }
    loadInbox(); load(); return true;
  };
  const askPa = () => {
    const t = data?.totals; const p = data?.person;
    const text = p ? `Attendance for ${p.name_en} (${p.no}) ${data.from} to ${data.to}: ${t.present + t.late} days present, ${t.late} late (${t.late_min} min), ${t.absent} absent, ${t.leave} on leave, OT ${t.ot_h} h, ${t.missing} missed punches. Anything HR should follow up?` : "Attendance check";
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const years = []; for (let y = Number(today.slice(0, 4)); y >= 2026; y--) years.push(String(y));
  const inp = "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm";
  const myFixes = data?.fixes || [];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white flex items-center justify-center shadow-sm"><Fingerprint size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">My Attendance</h2>
          <div className="text-xs text-slate-400">វត្តមានរបស់ខ្ញុំ · {COMPANY}</div>
        </div>
        <div className="w-full md:w-auto md:ml-auto flex items-center gap-2 min-w-0">
          <span className="text-xs text-slate-500 shrink-0">Viewing as</span>
          <select value={emp} onChange={(e) => setEmp(e.target.value)} className="flex-1 md:flex-none min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 md:max-w-[260px]" title="Demo: pick whose attendance to see">
            {people.map((p) => <option key={p.no} value={p.no}>{p.name_en} · {p.no}</option>)}
          </select>
        </div>
      </div>

      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <div className="w-full md:w-auto grid grid-cols-3 md:flex gap-1 md:gap-2">
        {[["me", "My attendance", "Mine", User], ["fix", `Corrections${inbox ? ` (${inbox.length} waiting)` : ""}`, `Fixes${inbox ? ` (${inbox.length})` : ""}`, Inbox], ["gp", "Gate pass", "Gate pass", DoorOpen]].map(([k, l, sh, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center md:justify-start gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 bg-slate-50 md:bg-transparent hover:bg-slate-100"}`}><Icon size={15} className="shrink-0" /><span className="md:hidden">{sh}</span><span className="hidden md:inline">{l}</span></button>
        ))}
        </div>
        {tab === "me" && (
          <div className="flex flex-wrap items-center gap-1.5 md:ml-2">
            {[["month", "Month"], ["range", "Date range"], ["day", "One day"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`px-2.5 py-1 rounded-md border text-xs font-bold ${mode === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>)}
            {mode === "month" && <>
              <select value={ym.slice(0, 4)} onChange={(e) => setYm(`${e.target.value}-${ym.slice(5)}`)} className={inp}>{years.map((y) => <option key={y}>{y}</option>)}</select>
              <select value={ym.slice(5)} onChange={(e) => setYm(`${ym.slice(0, 4)}-${e.target.value}`)} className={inp}>{MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}</select>
            </>}
            {mode === "range" && <><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className={inp} /><span className="text-slate-400">→</span><input type="date" value={range.to} max={today} onChange={(e) => setRange({ ...range, to: e.target.value })} className={inp} /></>}
            {mode === "day" && <input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} className={inp} />}
          </div>
        )}
        <div className="w-full md:w-auto md:ml-auto flex items-center gap-1.5 md:gap-2">
          <button onClick={() => navigate("/dashboard/checklist-attendance")} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 whitespace-nowrap" title="HR-wide attendance checklist (all staff)"><ClipboardList size={15} /> Checklist<span className="hidden md:inline"> (all staff)</span></button>
          <button onClick={askPa} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"><Sparkles size={15} /> Ask<span className="hidden md:inline"> HR</span> PA</button>
          {tab === "me" && <button onClick={() => setPrint(true)} disabled={!data} className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-40"><Printer size={15} /> Print</button>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3">
        {err && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {tab === "me" && (!data ? !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div> : <MyDays data={data} onFix={setFixDay} />)}
        {tab === "fix" && <Corrections mine={myFixes} person={data?.person} inbox={inbox} act={act} />}
        {tab === "gp" && <GatePassTab emp={emp} today={today} />}
      </div>

      {fixDay && data && <FixForm day={fixDay} person={data.person} supervisor={data.supervisor} onClose={() => setFixDay(null)} onDone={() => { setFixDay(null); load(); loadInbox(); }} />}
      {print && data && createPortal(<PrintSheet data={data} onClose={() => setPrint(false)} />, document.body)}
    </div>
  );
}

function MyDays({ data, onFix }) {
  const { person: p, totals: t, days, shift, machines } = data;
  const pendingByDate = new Map((data.fixes || []).filter((f) => String(f.status).startsWith("pending")).map((f) => [f.date, f]));
  const passByDate = new Map((data.passes || []).filter((g) => g.status === "approved").map((g) => [g.date, g]));
  const cards = [
    ["វត្តមាន", "Present", t.present + t.late, "text-emerald-600", `of ${t.workdays} working days`],
    ["យឺត", "Late", t.late, "text-amber-500", minTxt(t.late_min)],
    ["អវត្តមាន", "Absent", t.absent, "text-rose-600", "no punch, no leave"],
    ["ច្បាប់", "On leave", t.leave, "text-indigo-600", `${t.holiday} holiday · ${t.dayoff} day off`],
    ["ម៉ោងធ្វើការ", "Hours worked", h2(t.worked_h), "text-slate-800", `early out ${minTxt(t.early_min)}`],
    ["ម៉ោងបន្ថែម", "OT hours", h2(t.ot_h), "text-violet-600", "after shift end"],
    ["ស្កេនខកខាន", "Missed punches", t.missing, t.missing ? "text-rose-600" : "text-slate-400", `${t.corrected} corrected`],
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="font-black text-slate-800">{p.name_en}</span><span className="text-slate-500">{p.name_kh}</span><span className="text-slate-500">{p.no}</span>
        <span className="text-slate-500">{[p.section, p.line, p.position].filter(Boolean).join(" · ")}</span>
        <span className="text-slate-500">Shift <b className="text-slate-700">{shift.en} {shift.start}–{shift.end}</b></span>
        <span className="text-slate-500">Scans at <b className="text-slate-700">{machines.in}</b> / <b className="text-slate-700">{machines.out}</b></span>
        <span className="text-slate-500 ml-auto">{fmt(data.from)} → {fmt(data.to)}</span>
      </div>
      <div className="grid grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-2">
        {cards.map(([km, en, v, cls, sub]) => (
          <div key={en} className="rounded-xl bg-white border border-slate-200 px-3 py-2"><L km={km} en={en} /><div className={`text-2xl font-black ${cls}`}>{v}</div><div className="text-[10px] text-slate-400 truncate">{sub}</div></div>
        ))}
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500 sticky top-0">
            <tr>{["Date", "Shift", "Clock-in", "Clock-out", "Worked", "Late", "Early out", "OT", "Status", ""].map((h, i) => <th key={i} className={`px-2 py-2 font-bold ${i < 4 ? "text-left" : "text-center"}`}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {days.map((d) => {
              const off = ["holiday", "dayoff"].includes(d.status);
              const pend = pendingByDate.get(d.date);
              return (
                <tr key={d.date} className={off ? "bg-slate-50/60 text-slate-400" : d.status === "absent" ? "bg-rose-50/40" : ""}>
                  <td className="px-2 py-1.5 whitespace-nowrap"><b className="text-slate-700">{fmtShort(d.date)}</b> <span className="text-slate-400">{DOWS[D(d.date).getUTCDay()]}</span></td>
                  <td className="px-2 whitespace-nowrap">{off ? (d.holiday || "—") : `${d.shift.start}–${d.shift.end}`}</td>
                  <td className="px-2 whitespace-nowrap">{d.in ? <><b className={d.late_min ? "text-amber-600" : "text-slate-800"}>{d.in}</b> <span className="text-slate-400">{d.in_machine}</span></> : d.missing === "in" ? <span className="text-rose-600 font-bold">missing</span> : "—"}</td>
                  <td className="px-2 whitespace-nowrap">{d.out ? <><b className={d.early_min ? "text-rose-600" : "text-slate-800"}>{d.out}</b> <span className="text-slate-400">{d.out_machine}</span></> : d.missing === "out" ? <span className="text-rose-600 font-bold">missing</span> : d.today && d.in ? <span className="text-slate-400">at work</span> : "—"}</td>
                  <td className="text-center">{h2(d.worked_h)}</td>
                  <td className={`text-center ${d.late_min ? "text-amber-600 font-bold" : ""}`}>{minTxt(d.late_min)}</td>
                  <td className={`text-center ${d.early_min ? "text-rose-600 font-bold" : ""}`}>{minTxt(d.early_min)}</td>
                  <td className={`text-center ${d.ot_h ? "text-violet-600 font-bold" : ""}`}>{h2(d.ot_h)}</td>
                  <td className="text-center whitespace-nowrap">
                    <Chip cls={ST[d.status]?.cls}>{d.today && d.status === "absent" ? "Not in yet" : d.status === "leave" ? `Leave · ${d.leave?.type}` : ST[d.status]?.en}</Chip>
                    {d.leave?.half_day && d.status !== "leave" && <span className="ml-1 text-[10px] text-indigo-600">½ {d.leave.type}</span>}
                    {d.corrected && <span className="ml-1"><Chip cls="bg-sky-50 text-sky-700 border-sky-200">corrected</Chip></span>}
                    {passByDate.get(d.date) && <span className="ml-1" title={`${passByDate.get(d.date).no} · out ${passByDate.get(d.date).time_out}${passByDate.get(d.date).returning ? ` back ${passByDate.get(d.date).time_back}` : " not returning"}`}><Chip cls="bg-emerald-50 text-emerald-700 border-emerald-200">gate pass</Chip></span>}
                    {d.early_min > 0 && !passByDate.get(d.date) && <span className="ml-1"><Chip cls="bg-rose-50 text-rose-700 border-rose-200">early, no pass</Chip></span>}
                  </td>
                  <td className="px-2 text-right whitespace-nowrap">
                    {pend ? <Chip cls={FIX_ST[pend.status][1]}>{FIX_ST[pend.status][0]}</Chip>
                      : !off && d.status !== "leave" && !d.today && <button onClick={() => onFix(d)} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${d.missing || d.status === "absent" ? "border-rose-300 text-rose-700 hover:bg-rose-50" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><Wrench size={11} />Fix</button>}
                  </td>
                </tr>
              );
            })}
            {!days.length && <tr><td colSpan={10} className="p-6 text-center text-slate-400">No attendance in this period (records start {fmt(data.since)}{p.hire_date > data.since ? `, joined ${fmt(p.hire_date)}` : ""}).</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FixForm({ day, person, supervisor, onClose, onDone }) {
  const initKind = day.missing === "in" || day.status === "absent" ? "missing_in" : day.missing === "out" ? "missing_out" : "wrong_time";
  const [f, setF] = useState({ kind: initKind, which: "in", time: "", reason: "", file: null });
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const which = f.kind === "missing_in" ? "in" : f.kind === "missing_out" ? "out" : f.which;
  const submit = async () => {
    setMsg("");
    if (!f.time || !f.reason.trim()) { setMsg("Enter the correct time and a reason."); return; }
    setBusy(true);
    const r = await fetch(API, json("POST", { employee_no: person.no, date: day.date, kind: f.kind, which, time: f.time, reason: f.reason, attachment: f.file ? { name: f.file.name, size: f.file.size } : null })).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error || "Failed"); return; }
    onDone();
  };
  const inp = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm bg-white";
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2"><Pencil size={16} className="text-indigo-600" /><L km="ស្នើកែវត្តមាន" en={`Request a correction · ${fmt(day.date)} ${DOWS[D(day.date).getUTCDay()]}`} /><button onClick={onClose} className="ml-auto text-slate-400"><X size={16} /></button></div>
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Shift {day.shift.start}–{day.shift.end} · in <b>{day.in || "missing"}</b> · out <b>{day.out || "missing"}</b></div>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.entries(KIND).map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={`rounded-lg border px-2 py-1.5 text-xs font-bold ${f.kind === k ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}>{l}</button>)}
        </div>
        {f.kind === "wrong_time" && <div className="flex gap-1.5 text-xs">{[["in", "Clock-in"], ["out", "Clock-out"]].map(([k, l]) => <button key={k} onClick={() => setF({ ...f, which: k })} className={`px-2.5 py-1 rounded-md border font-bold ${f.which === k ? "bg-slate-800 text-white border-slate-800" : "border-slate-200 text-slate-600"}`}>{l} {k === "in" ? day.in || "" : day.out || ""}</button>)}</div>}
        <label className="block text-[11px] font-bold text-slate-500">Correct {which === "in" ? "clock-in" : "clock-out"} time · ម៉ោងត្រឹមត្រូវ<input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={inp} /></label>
        <label className="block text-[11px] font-bold text-slate-500">Reason · មូលហេតុ<textarea rows={2} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={inp} placeholder="e.g. the scanner did not read my face at the gate" /></label>
        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 hover:bg-slate-50 font-bold"><Paperclip size={13} />Attachment</span>
          <span className="truncate text-slate-500">{f.file ? f.file.name : "optional — e.g. supervisor's note, gate log photo"}</span>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setF({ ...f, file: e.target.files?.[0] || null })} />
        </label>
        <div className="text-[11px] text-slate-500">Goes to <b>{supervisor?.name || "your supervisor"}</b>, then HR. When HR records it, the day updates and shows “corrected”.</div>
        {msg && <div className="text-xs rounded-lg px-2.5 py-1.5 bg-rose-50 text-rose-700">{msg}</div>}
        <button onClick={submit} disabled={busy} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50"><Send size={15} />{busy ? "Sending…" : "Send to supervisor"}</button>
      </div>
    </div>
  );
}

function Corrections({ mine, person, inbox, act }) {
  const [rej, setRej] = useState(null); const [note, setNote] = useState("");
  const Row = ({ it, actions }) => (
    <div className="px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {actions && <span className="text-sm font-black text-slate-800">{it.name_en}</span>}
        {actions && <span className="text-xs text-slate-400">{it.employee_no} · {[it.department, it.line].filter(Boolean).join(" · ")}</span>}
        <span className="text-sm font-bold text-slate-700">{fmt(it.date)}</span>
        <Chip cls="bg-slate-50 text-slate-600 border-slate-200">{KIND[it.kind]}</Chip>
        <span className="text-xs text-slate-600">{it.which === "in" ? "Clock-in" : "Clock-out"} {it.was ? <><s className="text-slate-400">{it.was}</s> → </> : ""}<b>{it.time}</b></span>
        {it.attachment && <span className="flex items-center gap-1 text-[11px] text-slate-500"><Paperclip size={12} />{it.attachment.name}</span>}
        <span className="text-[11px] text-slate-400">{it.no}</span>
        <span className="ml-auto flex items-center gap-1.5">
          <Chip cls={FIX_ST[it.status]?.[1]}>{FIX_ST[it.status]?.[0]}</Chip>
          {actions && <>
            <button onClick={() => act(it.no, "approve")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"><Check size={13} />{it.status === "pending_hr" ? "Record" : "Approve"}</button>
            <button onClick={() => { setRej(rej === it.no ? null : it.no); setNote(""); }} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold"><X size={13} />Reject</button>
          </>}
          {!actions && String(it.status).startsWith("pending") && <button onClick={() => window.confirm(`Cancel ${it.no}?`) && act(it.no, "cancel")} className="text-[11px] font-bold text-slate-500 hover:text-rose-600 underline">Cancel</button>}
        </span>
      </div>
      <div className="text-xs text-slate-500 mt-0.5 mb-1.5">{it.reason}</div>
      <Chain it={it} />
      {rej === it.no && <div className="mt-2 flex gap-2"><input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for rejecting" className="flex-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-sm" /><button disabled={!note.trim()} onClick={async () => { if (await act(it.no, "reject", note)) setRej(null); }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold disabled:opacity-40">Reject</button></div>}
    </div>
  );
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 items-start">
      <div className="rounded-xl bg-white border border-slate-200">
        <div className="px-4 py-2 border-b border-slate-100"><L km="សំណើកែរបស់ខ្ញុំ" en={`My corrections${person ? ` · ${person.name_en}` : ""} (${mine.length})`} /></div>
        {!mine.length && <div className="p-6 text-center text-sm text-slate-400">No corrections asked. Use “Fix” on a day.</div>}
        <div className="divide-y divide-slate-100">{mine.map((it) => <Row key={it.no} it={it} />)}</div>
      </div>
      <div className="rounded-xl bg-white border border-slate-200">
        <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between"><L km="រង់ចាំអនុម័ត" en={`Approvals inbox (${inbox ? inbox.length : "…"})`} /><span className="text-[11px] text-slate-400">supervisor → HR records · demo: anyone can act</span></div>
        {inbox && !inbox.length && <div className="p-6 text-center text-sm text-slate-400">Nothing waiting.</div>}
        <div className="divide-y divide-slate-100">{(inbox || []).map((it) => <Row key={it.no} it={it} actions />)}</div>
      </div>
    </div>
  );
}

/* A4 sheet: on screen a preview with a Print button; in print only the sheet shows. */
function PrintSheet({ data, onClose }) {
  const { person: p, totals: t, days, shift } = data;
  const printed = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  return (
    <div className="att-print-root fixed inset-0 z-[200] bg-slate-900/50 overflow-auto">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body > *:not(.att-print-root) { display: none !important; }
          .att-print-root { position: static !important; background: white !important; overflow: visible !important; }
          .att-no-print { display: none !important; }
          .att-sheet { box-shadow: none !important; margin: 0 !important; width: auto !important; padding: 0 !important; }
          .att-sheet tr { break-inside: avoid; }
        }
      `}</style>
      <div className="att-no-print sticky top-0 z-10 flex items-center gap-2 px-4 py-2 bg-slate-800 text-white">
        <Printer size={16} /><b className="text-sm">Print preview</b>
        <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-white text-slate-800 text-sm font-bold">Print / Save PDF</button>
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-white/30 text-sm font-bold">Close</button>
        <span className="text-xs text-slate-300">Choose “Save as PDF” in the print window for a PDF.</span>
      </div>
      <div className="att-sheet ml-6 my-4 bg-white shadow-2xl text-slate-900" style={{ width: "210mm", minHeight: "297mm", padding: "12mm", fontSize: 10.5 }}>
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-2">
          <div><div className="text-[13px]">{COMPANY_KH}</div><div className="text-lg font-black tracking-wide">{COMPANY}</div><div className="text-[10px] text-slate-500">Human Resources · demo company</div></div>
          <div className="text-right"><div className="text-[13px]">របាយការណ៍វត្តមាន</div><div className="text-base font-black">ATTENDANCE REPORT</div><div className="text-[10px] text-slate-500">{fmt(data.from)} – {fmt(data.to)}</div></div>
        </div>
        <table className="w-full mt-2 text-[10.5px]"><tbody>
          <tr><td className="py-0.5 text-slate-500 w-24">Name</td><td className="font-bold">{p.name_en} <span className="font-normal">{p.name_kh}</span></td><td className="text-slate-500 w-24">Employee no</td><td className="font-bold">{p.no}</td></tr>
          <tr><td className="py-0.5 text-slate-500">Department</td><td>{[p.section, p.line].filter(Boolean).join(" · ") || "—"}</td><td className="text-slate-500">Position</td><td>{p.position || "—"}</td></tr>
          <tr><td className="py-0.5 text-slate-500">Shift</td><td>{shift.en} {shift.start}–{shift.end}</td><td className="text-slate-500">Joined</td><td>{fmt(p.hire_date)}</td></tr>
        </tbody></table>
        <div className="grid grid-cols-7 gap-1 my-2 text-center">
          {[["Present", t.present + t.late], ["Late", `${t.late} (${t.late_min}m)`], ["Absent", t.absent], ["Leave", t.leave], ["Worked h", h2(t.worked_h)], ["OT h", h2(t.ot_h)], ["Missed", t.missing]].map(([k, v]) => <div key={k} className="border border-slate-300 rounded px-1 py-1"><div className="text-[9px] text-slate-500 uppercase">{k}</div><div className="font-black text-[12px]">{v}</div></div>)}
        </div>
        <table className="w-full border-collapse text-[9.5px]">
          <thead><tr className="bg-slate-100">{["Date", "Day", "In", "Machine", "Out", "Machine", "Worked", "Late", "Early", "OT", "Status"].map((h) => <th key={h} className="border border-slate-300 px-1 py-0.5 text-left">{h}</th>)}</tr></thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date} className={["holiday", "dayoff"].includes(d.status) ? "text-slate-400" : ""}>
                <td className="border border-slate-300 px-1">{d.date}</td><td className="border border-slate-300 px-1">{DOWS[D(d.date).getUTCDay()]}</td>
                <td className="border border-slate-300 px-1 font-bold">{d.in || (d.missing === "in" ? "MISSING" : "")}</td><td className="border border-slate-300 px-1">{d.in_machine || ""}</td>
                <td className="border border-slate-300 px-1 font-bold">{d.out || (d.missing === "out" ? "MISSING" : "")}</td><td className="border border-slate-300 px-1">{d.out_machine || ""}</td>
                <td className="border border-slate-300 px-1 text-right">{d.worked_h ? h2(d.worked_h) : ""}</td><td className="border border-slate-300 px-1 text-right">{d.late_min || ""}</td>
                <td className="border border-slate-300 px-1 text-right">{d.early_min || ""}</td><td className="border border-slate-300 px-1 text-right">{d.ot_h || ""}</td>
                <td className="border border-slate-300 px-1">{d.today && d.status === "absent" ? "Today — not in yet" : d.today ? `${ST[d.status]?.en} (today)` : d.status === "leave" ? `Leave (${d.leave?.type})` : d.status === "holiday" ? d.holiday : ST[d.status]?.en}{d.corrected ? " · corrected" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid grid-cols-3 gap-6 mt-8 text-[10px] text-center">
          {["Employee", "Supervisor", "HR"].map((r) => <div key={r}><div className="border-t border-slate-500 pt-1">{r} signature · date</div></div>)}
        </div>
        <div className="mt-4 text-[9px] text-slate-400">Printed {printed} (Phnom Penh) · face scan records · late after {5} minutes grace · OT in half hours from 30 minutes · YHR demo — fake data.</div>
      </div>
    </div>
  );
}
