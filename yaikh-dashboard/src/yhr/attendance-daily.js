/* YHR → Attendance Hub → AI CAM face-detection daily report (Gamini 2026-12-21), demo TEST FACTORY CO LTD — fake people only.
 * Two tabs: "Employee daily attendance" (one row per person per day) and "Attendance logs" (the raw face-scan events).
 * Same days as the hub (/api/hr-attendance), so the hub's late / on-leave / absent counts match this report.
 * Columns follow the platform's daily report, WITHOUT the flexi columns (Gamini: drop Flexi balance / Flexi time taken).
 * Contract type uses the same rule as Employee Information (contractKind) → interns have no annual-leave entitlement.
 * Snapshots are placeholders only — no face photos in the demo.
 */
import { AgentHero, AgentFindings } from "../components/AgentDesk";
import { Link } from "react-router-dom";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { ChevronLeft, ChevronDown, Filter, History, ListChecks, ScanFace, Search, UserRound, ClipboardList, ClipboardCheck, Camera, FileSpreadsheet, Printer, FileText } from "lucide-react";
import { contractKind } from "./EmployeeMaster";
import AttendanceReview from "./attendance-review";

const COMPANY_CODE = "TFC";
// AI-native top: who is late, who has no scan, who is on leave — then the full table below.
function DayDesk({ rows, byNo, onFind, stepped, day }) {
  const late = rows.filter((r) => r.late_min > 0).sort((a, b) => b.late_min - a.late_min), absent = rows.filter((r) => r.status === "absent"), leave = rows.filter((r) => r.status === "leave");
  const here = rows.filter((r) => r.status === "present" || r.status === "late").length;
  const rec = (r, value) => ({ id: r.no, label: byNo.get(r.no)?.name || r.no, value });
  const names = (l) => l.slice(0, 5).map((r) => byNo.get(r.no)?.name || r.no).join(", ");
  return (
    <div className="p-4 space-y-4 bg-slate-50 border-b border-slate-200">
      {stepped && <div className="rounded-xl bg-sky-50 ring-1 ring-sky-200 text-sky-900 text-[14px] font-semibold px-4 py-2.5"><span>Today is a day off. This is the last working day:</span> <b className="tabular-nums">{day}</b></div>}
      <AgentHero agent="HR agent" checked={rows.length} checkedLabel="people checked." need={late.length + absent.length} needLabel="need you." stats={[{ value: here, label: "At work" }, { value: `${rows.length ? Math.round((here / rows.length) * 100) : 0}%`, label: "Attendance" }]} />
      <AgentFindings bot="hr-bot" onOpen={onFind} findings={[
        absent.length > 0 && { key: "absent", tone: "red", title: "No face scan and no leave", value: absent.length, why: "Call them today. If they are sick, open the leave request for them.", records: absent.map((r) => rec(r, byNo.get(r.no)?.line || "")), action: "Prepare the message", ask: `Write a short, kind message to ${names(absent)}: we did not see you at work on ${day}. Are you well?` },
        late.length > 0 && { key: "late", tone: "amber", title: "Late at the gate", value: late.length, why: "The longest first, in minutes. Payroll already has them.", records: late.map((r) => rec(r, r.late_min)), action: "Find the reason", ask: `Who was late on ${day}, on which lines, and do the same people come late often?` },
        leave.length > 0 && { key: "leave", tone: "blue", title: "On approved leave", value: leave.length, why: "Nothing to do. Their line leader already knows.", records: leave.map((r) => rec(r, byNo.get(r.no)?.line || "")), action: "Who covers for them?", ask: `Who covers for ${names(leave)} on ${day}?` },
      ]} />
    </div>
  );
}

const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const hhmm = (h) => { if (!h) return "00:00"; const m = Math.round(Number(h) * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const dShort = (s) => { const d = new Date(`${s}T00:00:00Z`); return `${String(d.getUTCDate()).padStart(2, "0")} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const tv = (v) => (v && typeof v === "object" ? `${v.t} (avg ${v.n}×)` : v || "");
const dd = (n) => `${Math.round(Number(n) * 10) / 10}d`;
const LEAVE_EN = { annual: "Annual leave", sick: "Sick leave", special: "Special leave", maternity: "Maternity leave", unpaid: "Unpaid leave" };
const toM = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const fromM = (m) => { const x = Math.round(m); return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
const SEX = (s) => { const x = String(s || "").toLowerCase(); return x.startsWith("f") ? "F" : x.startsWith("m") ? "M" : "—"; };

function Dropdown({ label, icon: Icon, items, dark, left }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { const off = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false); document.addEventListener("mousedown", off); return () => document.removeEventListener("mousedown", off); }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className={`h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-black uppercase tracking-wide border ${dark ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>
        {Icon && <Icon size={14} />}<span>{label}</span><ChevronDown size={13} />
      </button>
      {open && (
        <div className={`absolute ${left ? "left-0" : "right-0"} mt-1 w-52 rounded-xl border border-slate-200 bg-white shadow-xl z-30 py-1`}>
          {items.map((it) => (
            <button key={it.label} onClick={() => { setOpen(false); it.onClick(); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-indigo-50 flex items-center gap-2">
              {it.icon && <it.icon size={14} className="text-slate-400" />}<span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const Field = ({ label, children, className = "" }) => (
  <label className={`flex flex-col gap-1 min-w-0 ${className}`}>
    <span className="text-[10px] font-black tracking-wider text-slate-500 uppercase text-center">{label}</span>
    {children}
  </label>
);

function EmployeeCard({ p, kind, date, multi }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 min-w-0">
      <div className="text-[12px] font-black text-slate-800 uppercase truncate">{p?.name || "—"}</div>
      {p?.name_kh && <div className="text-[11px] text-slate-500 truncate leading-tight">{p.name_kh}</div>}
      <div className="text-[10px] font-mono text-slate-500 truncate">{p?.no}</div>
      <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase truncate">
        <span>{SEX(p?.sex)}</span><span className="text-slate-300">|</span><span>{COMPANY_CODE}</span><span className="text-slate-300">|</span>
        <span className="truncate">{p?.line || p?.dept}</span>
        {kind === "intern" && <span className="ml-1 px-1 rounded bg-fuchsia-100 text-fuchsia-700 normal-case">Intern</span>}
      </div>
      {multi && <div className="text-[10px] text-indigo-600 font-bold mt-0.5">{dShort(date)}</div>}
    </div>
  );
}

function T({ v, tone = "text-slate-700", sub }) {
  const avg = v && typeof v === "object";
  return (
    <div className="flex flex-col items-center">
      <span className={`font-mono text-[12px] ${v ? tone : "text-slate-300"}`}>{avg ? v.t : v || "-"}</span>
      {avg && <span className="text-[9px] font-bold text-slate-400">avg · {v.n}×</span>}
      {sub && <span className="text-[9px] font-bold text-amber-600">{sub}</span>}
    </div>
  );
}

function LeaveCard({ al, kind }) {
  if (kind === "intern") return (
    <div className="text-center">
      <div className="text-[13px] font-black text-slate-700">N/A</div>
      <div className="text-[9px] font-black text-slate-400 uppercase leading-tight">Internship</div>
      <div className="text-[9px] font-black text-slate-400 uppercase leading-tight">No AL entitlement</div>
    </div>
  );
  if (!al) return <div className="text-center text-slate-300">-</div>;
  const row = (l, v, c) => <div className="flex justify-between gap-2"><span className="text-slate-500">{l}</span><span className={`font-bold ${c}`}>{v}</span></div>;
  return (
    <div className="text-[10px] leading-snug min-w-[130px]">
      {row("Accrued to date", dd(al.accrued), "text-indigo-700")}
      {row("Leave taken", dd(al.taken), "text-rose-600")}
      {al.deductions > 0 && row("Deductions", dd(al.deductions), "text-amber-600")}
      <div className={`mt-0.5 flex justify-between gap-2 rounded px-1 ${al.available > 0 ? "bg-emerald-50" : "bg-rose-50"}`}>
        <span className="font-bold text-slate-700">Available</span>
        <span className={`text-[12px] font-black ${al.available > 0 ? "text-emerald-600" : "text-rose-600"}`}>{dd(al.available)}</span>
      </div>
    </div>
  );
}

function StatusSpan({ r }) {
  let cls = "bg-slate-50 text-slate-500 border-slate-200", text = "";
  if (r.status === "leave") { cls = "bg-violet-50 text-violet-700 border-violet-200"; text = `On leave · ${LEAVE_EN[r.leave_type] || r.leave_type || ""}`; }
  else if (r.status === "holiday") { cls = "bg-sky-50 text-sky-700 border-sky-200"; text = `Public holiday${r.holiday ? ` · ${r.holiday}` : ""}`; }
  else if (r.status === "dayoff") text = "Day off";
  else if (r.status === "absent") { cls = "bg-rose-50 text-rose-700 border-rose-200"; text = "Absent · no face scan"; }
  else if (r.status === "range") { cls = r.absent ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-violet-50 text-violet-700 border-violet-200"; text = [r.leave ? `On leave ${r.leave}d` : "", r.absent ? `Absent ${r.absent}d` : "", r.holiday ? `Holiday ${r.holiday}d` : ""].filter(Boolean).join(" · ") || "No scans"; }
  return <span className={`inline-flex px-3 py-1 rounded-full border text-[11px] font-black uppercase tracking-wide ${cls}`}>{text}</span>;
}

const th = "px-2 py-2 text-[10px] font-black uppercase tracking-wider text-white text-center border-r border-white/15";

export default function AttendanceDaily({ initialView = "daily", onBack }) {
  const today = ppToday();
  const [view, setView] = useState(initialView);
  const [form, setForm] = useState({ from: today, to: today, dept: "", line: "", q: "", per: 50 });
  const [applied, setApplied] = useState(form);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [auto, setAuto] = useState(0); // first opening on a day off: step back to the last working day
  const [err, setErr] = useState("");
  const [wf, setWf] = useState(() => new Map());

  const load = useCallback(() => {
    if (view === "review") return;
    setData(null); setErr("");
    const kind = view === "logs" ? "logs" : "daily";
    fetch(`/api/hr-attendance?${kind}=1&from=${applied.from}&to=${applied.to}`).then((r) => r.json())
      .then((j) => { if (!j?.ok) throw new Error(j?.error || "Could not load.");
        if (kind === "daily" && auto >= 0 && auto < 7 && applied.from === applied.to && (j.rows || []).length && j.rows.every((r) => r.status === "dayoff" || r.status === "holiday")) { const d = addDays(applied.from, -1); setAuto(auto + 1); setForm((f) => ({ ...f, from: d, to: d })); setApplied((f) => ({ ...f, from: d, to: d })); return; }
        setData({ ...j, kind }); })
      .catch((e) => setErr(e.message || "Could not load."));
  }, [view, applied.from, applied.to]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/workforce-master?status=active").then((r) => r.json()).then((r) => setWf(new Map((r.items || []).map((p) => [p.no, p])))).catch(() => {}); }, []);
  useEffect(() => { setPage(1); }, [applied, view]);

  const byNo = useMemo(() => new Map((data?.people || []).map((p) => [p.no, p])), [data]);
  const kindOf = useCallback((no) => { const p = wf.get(no); return p ? contractKind(p) : ""; }, [wf]);
  const depts = data?.departments || [];
  const lines = (depts.find((d) => d.name === form.dept)?.lines || []).slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const keep = useCallback((no) => {
    const p = byNo.get(no); if (!p) return false;
    if (applied.dept && p.dept !== applied.dept) return false;
    if (applied.line && p.line !== applied.line) return false;
    const s = applied.q.trim().toLowerCase();
    return !s || [p.name, p.name_kh, p.no].some((x) => String(x || "").toLowerCase().includes(s));
  }, [byNo, applied]);

  const list = useMemo(() => {
    if (!data) return [];
    if (data.kind === "logs") return (data.logs || []).filter((e) => keep(e.no));
    const order = new Map((data.people || []).map((p, i) => [p.no, i]));
    const rows = (data.rows || []).filter((r) => keep(r.no) && r.status !== "dayoff");
    if (applied.from === applied.to) return rows.sort((a, b) => order.get(a.no) - order.get(b.no));
    // A date range: one row per person, every hours column summed over the range; times = average scan time (n scans).
    const by = new Map();
    for (const r of rows.sort((a, b) => a.date.localeCompare(b.date))) { if (!by.has(r.no)) by.set(r.no, []); by.get(r.no).push(r); }
    const avg = (xs) => { const v = xs.filter(Boolean).map(toM); if (!v.length) return null; return { t: fromM(v.reduce((a, b) => a + b, 0) / v.length), n: v.length }; };
    return [...by.entries()].sort((a, b) => order.get(a[0]) - order.get(b[0])).map(([no, rs]) => {
      const sum = (k) => Math.round(rs.reduce((a, r) => a + (Number(r[k]) || 0), 0) * 100) / 100;
      const scans = rs.filter((r) => r.status === "present" || r.status === "late");
      const last = rs[rs.length - 1];
      return {
        no, date: last.date, range: true, status: scans.length ? "present" : "range", days: scans.length,
        leave: rs.filter((r) => r.status === "leave").length, absent: rs.filter((r) => r.status === "absent").length, holiday: rs.filter((r) => r.status === "holiday").length,
        in: avg(scans.map((r) => r.in)), lunch_out: avg(scans.map((r) => r.lunch_out)), lunch_in: avg(scans.map((r) => r.lunch_in)), out: avg(scans.map((r) => r.out)), ot_in: avg(scans.map((r) => r.ot_in)), ot_out: avg(scans.map((r) => r.ot_out)),
        late_min: sum("late_min"), late_days: rs.filter((r) => r.late_min > 0).length, early_min: sum("early_min"),
        worked_h: sum("worked_h"), paid_h: sum("paid_h"), ot_h: sum("ot_h"), total_h: sum("total_h"), week: last.week, week_h: last.week_h,
      };
    });
  }, [data, keep, applied.from, applied.to]);
  const per = Number(applied.per) || 50;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const shown = list.slice((page - 1) * per, page * per);
  const multi = applied.from !== applied.to;

  const apply = () => { setAuto(-1); setApplied({ ...form }); };
  const reset = (patch) => { setAuto(-1); const f = { ...form, ...patch }; setForm(f); setApplied(f); };

  const exportXlsx = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    if (data.kind === "logs") {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(list.map((e) => { const p = byNo.get(e.no) || {}; return { Date: e.date, Time: e.time, "Employee no": e.no, Name: p.name, Department: p.dept, Line: p.line || "", Event: e.kind, Direction: e.dir, Camera: e.camera, "Match %": e.confidence }; })), "Face-scan logs");
    } else {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(list.map((r) => { const p = byNo.get(r.no) || {}; const al = data.leave?.[r.no]; const intern = kindOf(r.no) === "intern"; return { Date: r.date, "Employee no": r.no, Name: p.name, Department: p.dept, Line: p.line || "", Status: r.status, "Morning in": tv(r.in), "Lunch out": tv(r.lunch_out), "Lunch in": tv(r.lunch_in), "Evening out": tv(r.out), "OT in": tv(r.ot_in), "OT out": tv(r.ot_out), "Actual work hrs": hhmm(r.worked_h), "Paid hrs": hhmm(r.paid_h), [`Week ${r.week} hrs`]: hhmm(r.week_h), "AL accrued": intern ? "N/A" : al?.accrued, "AL taken": intern ? "N/A" : al?.taken, "AL deductions": intern ? "N/A" : al?.deductions, "AL available": intern ? "N/A" : al?.available, "Total hours": hhmm(r.total_h), "Total OT": hhmm(r.ot_h) }; })), "Daily report");
    }
    XLSX.writeFile(wb, `ai-cam-${data.kind}-${applied.from}${multi ? `_${applied.to}` : ""}.xlsx`);
  };
  const exportCsv = () => {
    if (!data) return;
    const ws = data.kind === "logs"
      ? XLSX.utils.json_to_sheet(list.map((e) => ({ date: e.date, time: e.time, employee_no: e.no, name: byNo.get(e.no)?.name, event: e.kind, dir: e.dir, camera: e.camera, match: e.confidence })))
      : XLSX.utils.json_to_sheet(list.map((r) => ({ date: r.date, employee_no: r.no, name: byNo.get(r.no)?.name, in: tv(r.in), lunch_out: tv(r.lunch_out), lunch_in: tv(r.lunch_in), out: tv(r.out), ot_in: tv(r.ot_in), ot_out: tv(r.ot_out), worked_h: r.worked_h, paid_h: r.paid_h, ot_h: r.ot_h })));
    const blob = new Blob([XLSX.utils.sheet_to_csv(ws)], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `ai-cam-${data.kind}-${applied.from}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const inp = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300";
  const TABS = [["daily", "Employee daily attendance", UserRound], ["logs", "Attendance logs", History], ["review", "Attendance review", ClipboardCheck]];

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-3 shrink-0">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} onClick={() => setView(k)} className={`flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-bold border-b-2 -mb-px ${view === k ? "border-rose-500 text-rose-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            <Icon size={14} /><span>{l}</span>
          </button>
        ))}
      </div>

      {/* Logs and Review are sub-tabs of the Daily report: the top-bar Back returns to the Daily report first
          (then to YHR). Hidden; the top-bar arrow drives it (Gamini 2026-12-21). */}
      {view !== "daily" && view !== initialView && <button type="button" data-yai-back="1" aria-hidden="true" tabIndex={-1} onClick={() => setView("daily")} className="hidden">Back</button>}
      {view === "review" ? <div className="flex-1 min-h-0"><AttendanceReview /></div> : (<>
      <div className="p-2.5 md:p-3 shrink-0">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-3 py-2.5 flex flex-wrap items-end gap-2">
          <div className="flex items-center gap-2 mr-auto self-center min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0"><ScanFace size={17} /></div>
            <div className="min-w-0">
              <div className="text-[13px] md:text-sm font-black text-slate-800 uppercase tracking-tight leading-tight">AI CAM face detection record daily report</div>
              <div className="text-[11px] text-slate-400 leading-tight">{view === "logs" ? "Raw face-scan events · CCTV gate and canteen cameras" : "Morning · evening · OT scans, hours and annual leave"}</div>
            </div>
          </div>
          <Field label="From date" className="w-[132px]"><input type="date" value={form.from} max={today} onChange={(e) => e.target.value && setForm({ ...form, from: e.target.value })} className={inp} /></Field>
          <Field label="To date" className="w-[132px]"><input type="date" value={form.to} max={today} onChange={(e) => e.target.value && setForm({ ...form, to: e.target.value })} className={inp} /></Field>
          <Field label="Department" className="w-[150px]">
            <select value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value, line: "" })} className={inp}>
              <option value="">All Departments</option>
              {depts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Section" className="w-[130px]">
            <select value={form.line} disabled={!lines.length} onChange={(e) => setForm({ ...form, line: e.target.value })} className={`${inp} disabled:opacity-50`}>
              <option value="">All Sections</option>
              {lines.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Search employee" className="w-[170px]">
            <div className="relative"><Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" /><input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && apply()} placeholder="Name or ID…" className={`${inp} pl-7`} /></div>
          </Field>
          <Field label="Per page" className="w-[72px]">
            <select value={form.per} onChange={(e) => setForm({ ...form, per: Number(e.target.value) })} className={inp}>{[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </Field>
          <button onClick={apply} className="h-9 flex items-center gap-1.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-black uppercase tracking-wide hover:bg-indigo-700"><Filter size={13} />Apply</button>
          <Dropdown left label="History" icon={History} items={[
            { label: "Today", onClick: () => reset({ from: today, to: today }) },
            { label: "Yesterday", onClick: () => reset({ from: addDays(today, -1), to: addDays(today, -1) }) },
            { label: "Last 7 days", onClick: () => reset({ from: addDays(today, -6), to: today }) },
            { label: "This month", onClick: () => reset({ from: `${today.slice(0, 7)}-01`, to: today }) },
          ]} />
          <Dropdown dark label="Actions" icon={ListChecks} items={[
            { label: "Export Excel", icon: FileSpreadsheet, onClick: exportXlsx },
            { label: "Export CSV", icon: FileText, onClick: exportCsv },
            { label: "Print / PDF", icon: Printer, onClick: () => window.print() },
          ]} />
        </div>
      </div>

      <div className="flex-1 min-h-0 px-2.5 md:px-3 pb-2 flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          {err && <div className="m-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
          {!data && !err && <div className="text-center text-slate-400 text-sm py-16">Loading face-scan records…</div>}
          {data && data.kind === "daily" && !multi && list.length > 0 && !applied.q && page === 1 && <DayDesk rows={list} byNo={byNo} day={applied.from} stepped={auto > 0} onFind={(no) => reset({ q: no })} />}
          {data && data.kind === "daily" && (
            <table className="w-full min-w-[1280px] border-collapse text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-indigo-600">
                  <th rowSpan={2} className={`${th} w-10`}>#</th>
                  <th rowSpan={2} className={`${th} text-left w-[220px]`}>Employee</th>
                  <th colSpan={2} className={`${th} bg-indigo-700`}>Morning</th>
                  <th colSpan={2} className={`${th} bg-violet-700`}>Evening</th>
                  <th colSpan={2} className={`${th} bg-fuchsia-700`}>OT</th>
                  <th rowSpan={2} className={th}>Actual work hrs</th>
                  <th rowSpan={2} className={th}>Paid hrs</th>
                  <th rowSpan={2} className={th}>Weekly hours</th>
                  <th rowSpan={2} className={th}>Annual leave</th>
                  <th rowSpan={2} className={th}>Total hours</th>
                  <th rowSpan={2} className={`${th} border-r-0`}>Total OT</th>
                </tr>
                <tr className="bg-indigo-500">
                  <th className={th}>In</th><th className={th}>Lunch out</th>
                  <th className={th}>Lunch in</th><th className={th}>Out</th>
                  <th className={th}>In</th><th className={th}>Out</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => {
                  const p = byNo.get(r.no); const kind = kindOf(r.no);
                  const scans = r.status === "present" || r.status === "late";
                  return (
                    <tr key={`${r.no}|${r.date}`} className="border-t border-slate-100 hover:bg-indigo-50/30 align-middle">
                      <td className="px-2 py-2 text-center text-[12px] font-bold text-slate-500">{(page - 1) * per + i + 1}</td>
                      <td className="px-2 py-1.5"><EmployeeCard p={p} kind={kind} date={r.date} multi={false} />{r.range && <div className="text-[10px] font-bold text-indigo-600 mt-0.5 pl-1">{r.days} day{r.days === 1 ? "" : "s"} scanned{r.leave ? ` · leave ${r.leave}d` : ""}{r.absent ? ` · absent ${r.absent}d` : ""}</div>}</td>
                      {scans ? (
                        <>
                          <td className="px-2 text-center bg-indigo-50/20"><T v={r.in} tone={r.late_min ? "text-amber-600 font-bold" : "text-slate-700"} sub={r.range ? (r.late_days ? `late ${r.late_days}d · ${r.late_min}m` : "") : r.late_min ? `+${r.late_min}m late` : r.missing === "in" ? "missing" : ""} /></td>
                          <td className="px-2 text-center bg-indigo-50/20"><T v={r.lunch_out} /></td>
                          <td className="px-2 text-center bg-violet-50/20"><T v={r.lunch_in} /></td>
                          <td className="px-2 text-center bg-violet-50/20"><T v={r.out} tone={r.early_min ? "text-rose-600 font-bold" : "text-slate-700"} sub={r.range ? "" : r.early_min ? `-${r.early_min}m early` : r.missing === "out" ? "missing" : ""} /></td>
                          <td className="px-2 text-center bg-fuchsia-50/20"><T v={r.ot_in} tone="text-fuchsia-700" /></td>
                          <td className="px-2 text-center bg-fuchsia-50/20"><T v={r.ot_out} tone="text-fuchsia-700" /></td>
                        </>
                      ) : (
                        <td colSpan={6} className="px-2 text-center"><StatusSpan r={r} /></td>
                      )}
                      <td className="px-2 text-center font-mono text-[12px] font-bold text-slate-700">{r.worked_h ? hhmm(r.worked_h) : "-"}</td>
                      <td className="px-2 text-center font-mono text-[12px] font-bold text-emerald-700">{r.paid_h ? hhmm(r.paid_h) : "-"}</td>
                      <td className="px-2 text-center">
                        <div className="text-[9px] font-black text-indigo-600 uppercase">Week {r.week}</div>
                        <div className="font-mono text-[13px] font-black text-slate-800">{hhmm(r.week_h)}</div>
                        <div className="text-[9px] text-slate-400">/ 48:00</div>
                      </td>
                      <td className="px-2 py-1.5"><LeaveCard al={data.leave?.[r.no]} kind={kind} /></td>
                      <td className="px-2 text-center font-mono text-[13px] font-black text-slate-800">{r.total_h ? hhmm(r.total_h) : "-"}</td>
                      <td className="px-2 text-center font-mono text-[13px] font-black text-fuchsia-700">{r.ot_h ? <Link to={`/dashboard/hr-ot-management?tab=actuals&emp=${r.no}`} title="Open in OT Management" className="hover:underline">{hhmm(r.ot_h)}</Link> : "-"}</td>
                    </tr>
                  );
                })}
                {!shown.length && <tr><td colSpan={14} className="text-center text-slate-400 py-12">No records for these filters.</td></tr>}
              </tbody>
            </table>
          )}
          {data && data.kind === "logs" && (
            <table className="w-full min-w-[1000px] border-collapse text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-indigo-600">
                  <th className={`${th} w-10`}>#</th>
                  <th className={th}>Date</th>
                  <th className={th}>Time</th>
                  <th className={`${th} text-left`}>Employee</th>
                  <th className={th}>Event</th>
                  <th className={th}>Direction</th>
                  <th className={th}>Camera</th>
                  <th className={th}>Match</th>
                  <th className={`${th} border-r-0`}>Snapshot</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e, i) => {
                  const p = byNo.get(e.no);
                  return (
                    <tr key={`${e.no}|${e.date}|${e.time}|${e.kind}`} className="border-t border-slate-100 hover:bg-indigo-50/30">
                      <td className="px-2 py-1.5 text-center text-[12px] font-bold text-slate-500">{(page - 1) * per + i + 1}</td>
                      <td className="px-2 text-center text-[12px] text-slate-600 whitespace-nowrap">{dShort(e.date)}</td>
                      <td className="px-2 text-center font-mono text-[13px] font-black text-slate-800">{e.time}</td>
                      <td className="px-2 py-1">
                        <div className="text-[12px] font-black text-slate-800 uppercase">{p?.name || e.no}</div>
                        <div className="text-[10px] text-slate-500"><span className="font-mono">{e.no}</span> · {p?.line || p?.dept}</div>
                      </td>
                      <td className="px-2 text-center text-[12px] font-bold text-slate-700">{e.kind}{e.late && <span className="ml-1 text-[10px] px-1 rounded bg-amber-100 text-amber-700">Late</span>}</td>
                      <td className="px-2 text-center"><span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-black ${e.dir === "IN" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-orange-50 text-orange-700 border border-orange-200"}`}>{e.dir}</span></td>
                      <td className="px-2 text-center text-[12px] text-slate-600"><span className="inline-flex items-center gap-1"><Camera size={12} className="text-slate-400" />{e.camera}</span></td>
                      <td className="px-2 text-center"><span className={`font-mono text-[12px] font-bold ${e.confidence >= 97 ? "text-emerald-600" : "text-indigo-600"}`}>{e.confidence}%</span></td>
                      <td className="px-2 py-1 text-center"><div className="mx-auto w-9 h-9 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center text-slate-400" title="Snapshot hidden in the demo"><ScanFace size={18} /></div></td>
                    </tr>
                  );
                })}
                {!shown.length && <tr><td colSpan={9} className="text-center text-slate-400 py-12">No face-scan events for these filters.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex items-center gap-2 pt-2 text-[12px] text-slate-500 shrink-0">
          <ClipboardList size={14} className="text-slate-400" />
          <span>Showing {list.length ? (page - 1) * per + 1 : 0} to {Math.min(page * per, list.length)} of {list.length} {data?.kind === "logs" ? "scans" : "employees"}</span>
          {data?.kind === "daily" && multi && <span className="text-slate-400">· {applied.from} → {applied.to}, hours summed</span>}
          <div className="ml-auto flex items-center gap-1">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-40">‹ Prev</button>
            <span className="px-2 font-bold text-slate-700">{page} / {pages}</span>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-40">Next ›</button>
          </div>
        </div>
      </div>
      </>)}
    </div>
  );
}
