/* YHR → Attendance Hub (Gamini 2026-12-17), demo TEST FACTORY CO LTD — fake people only. HR / management view.
 * Tabs: Direct (production) · Indirect (office) — the same department split as Payroll / Benefits — and Gate passes.
 * Pick a day, a week or a month. Department by department (and line by line), then the people:
 *   who is on leave or asked for leave (/api/hr-leave records), who came in late at the gate and who left the gate early
 *   (CCTV gate camera = the face machines at the gates, the same in / out times as My Attendance), early exits without
 *   a gate pass flagged, gate passes out, absences, and the POSSIBLE deduction hours — "possible, HR to confirm".
 *   HR confirms a department's month → payroll's attendance deduction reads the confirmed hours only.
 * Excel (xlsx) and PDF (print preview → Save as PDF). API: /api/hr-attendance?hub=1, /api/hr-gate-pass.
 * No in-page back / camera / report buttons — the top bar has them.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import { Building2, ScanFace, Factory, Briefcase, DoorOpen, FileSpreadsheet, Printer, Sparkles, AlarmClock, LogOut, UserX, CalendarX2, Clock, Users, BadgeCheck, AlertTriangle, ShieldCheck } from "lucide-react";
import { PassSteps, GateLine, GP_STATUS, reasonLabel } from "./gate-pass";
import { usePaPageContext } from "../chatbot/page-context";
import AttendanceDaily from "./attendance-daily";

const COMPANY = "TEST FACTORY CO LTD";
const COMPANY_KH = "ក្រុមហ៊ុន តេស្ត ហ្វាក់ទ័រី ឯ.ក";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const D = (s) => new Date(`${s}T00:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => iso(new Date(D(s).getTime() + n * 864e5));
const fmt = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : "—");
const fmtY = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const h2 = (n) => (n ? (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, "") : "·");
const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
const L = ({ km, en }) => <div><div className="text-[11px] text-slate-400 leading-tight">{km}</div><div className="text-xs font-bold text-slate-600 leading-tight">{en}</div></div>;
const REASONS_FALLBACK = [];

function rangeOf(mode, date) {
  if (mode === "day") return [date, date];
  if (mode === "week") { const dow = (D(date).getUTCDay() + 6) % 7; const a = addDays(date, -dow); return [a, addDays(a, 6)]; }
  const ym = date.slice(0, 7); const last = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
  return [`${ym}-01`, `${ym}-${String(last).padStart(2, "0")}`];
}

export default function AttendanceHub() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const view = sp.get("view");
  // Gamini 2026-12-21: the Attendance app opens on the AI CAM daily report; ?view=hub opens the KPI hub (Direct / Indirect / Gate passes).
  // Tabs (Gamini 2026-12-21): Daily report first · All staff (Direct + Indirect in one, with a toggle) · Gate passes.
  const [tab, setTabState] = useState(["hub", "direct", "indirect", "staff"].includes(view) ? "staff" : view === "gp" ? "gp" : "daily");
  const setTab = (k) => { setTabState(k); const n = new URLSearchParams(sp); n.set("view", k === "staff" ? "hub" : k); setSp(n, { replace: true }); };
  const [grp, setGrp] = useState(view === "indirect" ? "indirect" : view === "direct" ? "direct" : "all");
  const [mode, setMode] = useState("day");
  const [date, setDate] = useState(ppToday());
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [dept, setDept] = useState("");
  const [line, setLine] = useState("");
  const [reasons, setReasons] = useState(REASONS_FALLBACK);
  const [print, setPrint] = useState(false);
  const [busy, setBusy] = useState("");
  const [from, to] = rangeOf(mode, date);

  const load = useCallback(() => {
    setData(null); setErr("");
    fetch(`/api/hr-attendance?hub=1&from=${from}&to=${to}`).then((r) => r.json()).then((j) => { if (!j?.ok) throw new Error(j?.error || "load failed"); setData(j); }).catch((e) => setErr(e.message || "Could not load."));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/hr-gate-pass").then((r) => r.json()).then((j) => j?.ok && setReasons(j.reasons)).catch(() => {}); }, []);
  useEffect(() => { setDept(""); setLine(""); }, [tab, grp]);

  const group = grp;
  const byNo = useMemo(() => new Map((data?.people || []).map((p) => [p.no, p])), [data]);
  const inScope = useCallback((p) => p && (tab === "gp" || group === "all" || p.group === group) && (!dept || p.dept === dept) && (!line || p.line === line), [tab, group, dept, line]);
  const v = useMemo(() => {
    if (!data) return null;
    const people = data.people.filter(inScope);
    const late = data.late.filter((e) => inScope(byNo.get(e.no)));
    const early = data.early.filter((e) => inScope(byNo.get(e.no)));
    const absent = data.absent.filter((e) => inScope(byNo.get(e.no)));
    const passes = data.passes.filter((g) => inScope(byNo.get(g.employee_no)));
    const leaves = data.leaves.filter((q) => inScope(byNo.get(q.employee_no)));
    const sum = (k) => people.reduce((a, p) => a + (Number(p[k]) || 0), 0);
    const ded = people.reduce((a, p) => a + p.deduction.possible_h, 0);
    const conf = people.reduce((a, p) => a + (p.deduction.confirmed_h || 0), 0);
    return { people, late, early, absent, passes, leaves, present: sum("present"), days: sum("days"), ded, conf, noPass: early.filter((e) => e.flag).length };
  }, [data, inScope, byNo]);
  usePaPageContext(v ? {
    page: "Attendance Hub", group: tab, section: [dept, line].filter(Boolean).join(" · ") || undefined, month: from.slice(0, 7),
    summary: `${tab === "gp" ? "Gate passes" : group === "all" ? "All staff" : group === "direct" ? "Direct" : "Indirect"} · ${from}${to !== from ? ` to ${to}` : ""}${dept ? ` · ${dept}` : ""}${line ? ` · ${line}` : ""}: headcount ${v.people.length}, ${v.late.length} late at the gate (${v.late.reduce((a, e) => a + e.late_min, 0)} min), ${v.early.length} left early (${v.noPass} without a gate pass), ${v.absent.length} absent, ${v.leaves.length} leave requests, ${v.passes.length} gate passes, possible deduction ${h2(v.ded)} h (HR to confirm), confirmed ${h2(v.conf)} h.`,
  } : null);
  const depts = (data?.departments || []).filter((d) => group === "all" || d.group === group);
  const deptStats = useMemo(() => {
    if (!data) return [];
    const keyOf = (p) => (dept ? p.line || "—" : p.dept);
    const m = new Map();
    for (const p of data.people.filter((x) => (group === "all" || x.group === group) && (!dept || x.dept === dept))) {
      const k = keyOf(p); const r = m.get(k) || { k, hc: 0, late: 0, early: 0, noPass: 0, absent: 0, leave: 0, ded: 0 };
      r.hc++; r.late += p.late; r.early += p.early; r.noPass += p.early_no_pass; r.absent += p.absent; r.leave += p.leave; r.ded += p.deduction.possible_h;
      m.set(k, r);
    }
    return [...m.values()].sort((a, b) => b.ded - a.ded || a.k.localeCompare(b.k));
  }, [data, group, dept]);

  const ym = date.slice(0, 7);
  const confirmOf = (d) => (data?.confirms || []).find((c) => c.ym === ym && c.dept === d);
  const confirm = async (d, undo) => {
    setBusy(d);
    const r = await fetch("/api/hr-attendance", json("POST", { action: undo ? "unconfirm" : "confirm", ym, dept: d, by: "HR (demo)" })).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy("");
    if (!r.ok) { alert(r.error || "Failed"); return; }
    load();
  };
  const excel = () => {
    if (!v) return;
    const wb = XLSX.utils.book_new();
    const ppl = v.people.map((p) => ({ "Employee no": p.no, Name: p.name, Department: p.dept, Line: p.line || "", Title: p.title, "Work days": p.days, Present: p.present, Late: p.late, "Late min": p.late_min, "Left early": p.early, "Early min": p.early_min, "Early, no pass": p.early_no_pass, Absent: p.absent, Leave: p.leave, "OT h": p.ot_h, "Gate passes": p.passes, "Late h": p.deduction.late_h, "Early h": p.deduction.early_h, "Pass out h": p.deduction.pass_h, "Absent h": p.deduction.absent_h, "Possible deduction h (HR to confirm)": p.deduction.possible_h, "Confirmed h": p.deduction.confirmed_h ?? "" }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ppl), "People");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(v.late.map((e) => ({ Date: e.date, No: e.no, Name: e.name, Department: e.dept, Line: e.line || "", In: e.in, "Shift start": e.shift_start, "Late min": e.late_min, Source: e.source }))), "Late at gate");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(v.early.map((e) => ({ Date: e.date, No: e.no, Name: e.name, Department: e.dept, Line: e.line || "", Out: e.out, "Shift end": e.shift_end, "Early min": e.early_min, Source: e.source, "Gate pass": e.pass_no || "NO PASS", Reason: e.reason || "", Paid: e.paid ? "yes" : "no" }))), "Left early");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(v.passes.map((g) => ({ Pass: g.no, Date: g.date, No: g.employee_no, Name: g.name_en, Department: g.dept, Out: g.time_out, Back: g.returning ? g.time_back : "not returning", Reason: reasonLabel(reasons, g), Status: g.status, "Gate out": g.gate?.out_at || "", "Gate back": g.gate?.back_at || "" }))), "Gate passes");
    XLSX.writeFile(wb, `attendance-hub-${tab}-${from}${to !== from ? `_${to}` : ""}.xlsx`);
  };
  const askPa = () => {
    const text = v ? `Attendance Hub ${tab} ${from}${to !== from ? ` to ${to}` : ""}${dept ? ` · ${dept}` : ""}: ${v.late.length} late at the gate, ${v.early.length} left early (${v.noPass} without a gate pass), ${v.absent.length} absent, ${v.leaves.length} leave requests, ${v.passes.length} gate passes, possible deduction ${h2(v.ded)} h (HR to confirm). What should HR follow up?` : "Attendance Hub";
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };
  const inp = "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm";
  const period = (
    <>
      {[["day", "Day"], ["week", "Week"], ["month", "Month"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`px-2.5 py-1 rounded-md border text-xs font-bold ${mode === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>)}
      <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${inp} min-w-0 flex-1 md:flex-none`} />
      <span className="text-xs text-slate-500 hidden xl:inline">{from === to ? `${DOWS[D(from).getUTCDay()]} ${fmtY(from)}` : `${fmt(from)} – ${fmtY(to)}`}</span>
    </>
  );
  const mobileFilter = tab !== "gp" && (
    <div className="md:hidden grid grid-cols-2 gap-2">
      <select value={dept} onChange={(e) => { setDept(e.target.value); setLine(""); }} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-bold min-w-0">
        <option value="">All {group === "all" ? "staff" : group === "direct" ? "Direct" : "Indirect"} ({depts.reduce((a, d) => a + d.headcount, 0)})</option>
        {depts.map((d) => <option key={d.name} value={d.name}>{d.name} ({d.headcount})</option>)}
      </select>
      <select value={line} disabled={!dept} onChange={(e) => setLine(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm min-w-0 disabled:opacity-50">
        <option value="">{dept ? "All lines / teams" : "Pick a department"}</option>
        {(depts.find((d) => d.name === dept)?.lines || []).slice().sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
  );
  const TABS = [["daily", "Daily report", "របាយការណ៍ប្រចាំថ្ងៃ", ScanFace], ["staff", "All staff", "បុគ្គលិកទាំងអស់", Users], ["gp", "Gate passes", "លិខិតអនុញ្ញាតចេញ", DoorOpen]];
  const GROUPS = [["all", "All", Users], ["direct", "Direct", Factory], ["indirect", "Indirect", Briefcase]];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 text-white flex items-center justify-center shadow-sm"><Building2 size={18} /></div>
        <div className="min-w-0">
          <div className="text-xs text-slate-400 truncate">មជ្ឈមណ្ឌលវត្តមាន<span className="hidden md:inline"> · {COMPANY} · CCTV gate cameras + face scan</span></div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Attendance Hub</h2>
        </div>
        {tab !== "daily" && <div className="ml-auto hidden md:flex items-center gap-1.5">{period}</div>}
      </div>

      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-col md:flex-row md:items-center gap-2">
        <div className="grid grid-cols-3 md:flex md:items-center gap-1 md:gap-2">
          {TABS.map(([k, en, km, Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center md:justify-start gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold min-w-0 ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 bg-slate-50 md:bg-transparent hover:bg-slate-100"}`}>
              <Icon size={15} className="shrink-0 hidden md:block" />
              <span className="flex flex-col md:flex-row-reverse md:items-center md:gap-1.5 leading-tight min-w-0"><span className={`text-[10px] md:text-[11px] font-normal truncate ${tab === k ? "text-indigo-100" : "text-slate-400"}`}>{km}</span><span className="truncate">{en}</span></span>
            </button>
          ))}
        </div>
        {tab === "staff" && (
          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 self-start md:self-auto">
            {GROUPS.map(([k, l, Icon]) => <button key={k} onClick={() => setGrp(k)} className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${grp === k ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}><Icon size={13} /><span>{l}</span></button>)}
          </div>
        )}
        {tab !== "daily" && <div className="md:hidden flex items-center gap-1.5">{period}</div>}
        {tab !== "daily" && <div className="grid grid-cols-3 md:flex md:ml-auto md:items-center gap-1.5 md:gap-2">
          <button onClick={askPa} className="flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"><Sparkles size={15} /> <span className="md:hidden">Ask PA</span><span className="hidden md:inline">Ask HR PA</span></button>
          <button onClick={excel} disabled={!v} className="flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"><FileSpreadsheet size={15} /> Excel</button>
          <button onClick={() => setPrint(true)} disabled={!v} className="flex items-center justify-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-40"><Printer size={15} /> PDF</button>
        </div>}
      </div>

      {tab === "daily" ? (
        <div className="flex-1 overflow-hidden bg-slate-50 flex flex-col min-h-0"><AttendanceDaily initialView={view === "logs" || view === "review" ? view : "daily"} onBack={() => setTab("staff")} /></div>
      ) : (
      <div className="flex-1 overflow-hidden bg-slate-50 flex">
        {tab !== "gp" && (
          <div className="hidden md:block w-[210px] shrink-0 border-r border-slate-200 bg-white overflow-y-auto py-2">
            <button onClick={() => { setDept(""); setLine(""); }} className={`w-full text-left px-3 py-1.5 text-sm font-bold ${!dept ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"}`}>All {group === "all" ? "staff" : group === "direct" ? "Direct" : "Indirect"} <span className="text-xs font-normal text-slate-400">{depts.reduce((a, d) => a + d.headcount, 0)}</span></button>
            {depts.map((d) => {
              const st = deptStats.find((x) => x.k === d.name) || (dept === d.name ? { late: v?.late.length || 0, early: v?.early.length || 0 } : null);
              return (
                <div key={d.name}>
                  <button onClick={() => { setDept(d.name); setLine(""); }} className={`w-full text-left px-3 py-1.5 flex items-center gap-1.5 ${dept === d.name ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                    <div className="min-w-0 flex-1"><div className="text-[10px] text-slate-400 leading-tight truncate">{d.km}</div><div className={`text-xs font-bold leading-tight truncate ${dept === d.name ? "text-indigo-700" : "text-slate-700"}`}>{d.name} <span className="font-normal text-slate-400">{d.headcount}</span></div></div>
                    {!dept && st?.late > 0 && <span className="text-[10px] font-bold px-1 rounded bg-amber-100 text-amber-700" title="late">{st.late}</span>}
                    {!dept && st?.noPass > 0 && <span className="text-[10px] font-bold px-1 rounded bg-rose-100 text-rose-700" title="left early, no pass">{st.noPass}</span>}
                  </button>
                  {dept === d.name && d.lines.length > 0 && (
                    <div className="pb-1">
                      {[...d.lines].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).map((l) => <button key={l} onClick={() => setLine(line === l ? "" : l)} className={`w-full text-left pl-6 pr-3 py-1 text-xs ${line === l ? "text-indigo-700 font-bold" : "text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-2.5 md:px-4 py-3 min-w-0">
          {err && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
          {!v && !err && <div className="text-center text-slate-400 text-sm py-10">Loading {mode === "month" ? "the month — first time takes a few seconds" : "…"}</div>}
          {v && tab === "gp" && <PassesTab passes={v.passes} reasons={reasons} navigate={navigate} />}
          {v && tab !== "gp" && (
            <Dashboard v={v} deptStats={deptStats} dept={dept} line={line} mode={mode} from={from} to={to} ym={ym} reasons={reasons}
              confirmOf={confirmOf} confirm={confirm} busy={busy} navigate={navigate} today={data.today} mobileFilter={mobileFilter} />
          )}
        </div>
      </div>
      )}
      {print && v && createPortal(<PrintHub v={v} tab={tab} grp={grp} dept={dept} line={line} from={from} to={to} deptStats={deptStats} onClose={() => setPrint(false)} />, document.body)}
    </div>
  );
}

function Card({ km, en, value, sub, cls = "text-slate-800", icon: Icon }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 px-3 py-2 min-w-0">
      <div className="flex items-start justify-between gap-1"><L km={km} en={en} />{Icon && <Icon size={14} className="text-slate-300 shrink-0" />}</div>
      <div className={`text-2xl font-black ${cls}`}>{value}</div>
      <div className="text-[10px] text-slate-400 truncate">{sub}</div>
    </div>
  );
}

function Dashboard({ v, deptStats, dept, line, mode, from, to, ym, confirmOf, confirm, busy, navigate, today, reasons, mobileFilter }) {
  const max = Math.max(1, ...deptStats.map((d) => Math.max(d.late, d.early, d.ded)));
  const c = dept ? confirmOf(dept) : null;
  const [ask, setAsk] = useState(false);
  useEffect(() => { setAsk(false); }, [dept, ym]);
  const [sort, setSort] = useState("ded");
  const people = [...v.people].sort((a, b) => sort === "ded" ? b.deduction.possible_h - a.deduction.possible_h || a.name.localeCompare(b.name) : sort === "late" ? b.late_min - a.late_min : sort === "early" ? b.early_min - a.early_min : a.name.localeCompare(b.name));
  const leaveNow = v.leaves.filter((q) => q.status === "approved");
  const leaveAsk = v.leaves.filter((q) => String(q.status).startsWith("pending"));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
        <Card km="បុគ្គលិក" en="Headcount" value={v.people.length} sub={`${v.present} present person-days`} icon={Users} />
        <Card km="មកយឺត" en="Late at gate" value={v.late.length} sub={`${v.late.reduce((a, e) => a + e.late_min, 0)} min`} cls="text-amber-500" icon={AlarmClock} />
        <Card km="ចេញមុនម៉ោង" en="Left gate early" value={v.early.length} sub={`${v.noPass} without a pass`} cls={v.noPass ? "text-rose-600" : "text-slate-800"} icon={LogOut} />
        <Card km="ច្បាប់" en="On leave" value={leaveNow.length} sub={`${leaveAsk.length} asked, waiting`} cls="text-indigo-600" icon={CalendarX2} />
        <Card km="អវត្តមាន" en="Absent" value={v.absent.length} sub="no punch, no leave" cls={v.absent.length ? "text-rose-600" : "text-slate-800"} icon={UserX} />
        <Card km="លិខិតចេញ" en="Gate passes" value={v.passes.filter((g) => g.status === "approved").length} sub={`${v.passes.filter((g) => g.status === "pending").length} waiting approval`} cls="text-emerald-600" icon={DoorOpen} />
        <Card km="ម៉ោងកាត់ (អាចមាន)" en="Possible deduction" value={`${v.ded ? h2(v.ded) : 0} h`} sub="possible – HR to confirm" cls="text-violet-600" icon={Clock} />
        <Card km="បានបញ្ជាក់" en="Confirmed (payroll)" value={`${v.conf ? h2(v.conf) : 0} h`} sub={`for ${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`} cls="text-emerald-700" icon={BadgeCheck} />
      </div>
      {mobileFilter}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-3 items-start">
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-2"><L km={dept ? "តាមខ្សែ / ក្រុម" : "តាមផ្នែក"} en={dept ? `${dept} by line / team` : "By department"} />
            <div className="flex gap-3 text-[10px] text-slate-500"><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-400" />late</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-rose-400" />left early</span><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-violet-500" />possible h</span></div></div>
          <div className="space-y-1.5 max-h-[230px] overflow-y-auto pr-1">
            {deptStats.map((d) => (
              <div key={d.k} className={`grid grid-cols-[88px_1fr_74px] md:grid-cols-[130px_1fr_70px] items-center gap-2 text-[11px] ${line && d.k === line ? "font-bold" : ""}`}>
                <div className="truncate text-slate-700">{d.k} <span className="text-slate-400">{d.hc}</span></div>
                <div className="space-y-0.5">
                  <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${(d.late / max) * 100}%`, minWidth: d.late ? 3 : 0 }} />
                  <div className="h-1.5 rounded-full bg-rose-400" style={{ width: `${(d.early / max) * 100}%`, minWidth: d.early ? 3 : 0 }} />
                  <div className="h-1.5 rounded-full bg-violet-500" style={{ width: `${(d.ded / max) * 100}%`, minWidth: d.ded ? 3 : 0 }} />
                </div>
                <div className="text-right text-slate-500">{d.late}/{d.early}{d.noPass ? <b className="text-rose-600"> ({d.noPass}!)</b> : ""} · {h2(d.ded)}h</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
          <L km="បញ្ជាក់ម៉ោងកាត់សម្រាប់បៀវត្សរ៍" en={`Confirm for payroll · ${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`} />
          <div className="text-[11px] text-slate-500">Possible deduction = late + early out without a pass (or a not-paid reason) + time out on a not-paid pass + absent days × shift hours. Payroll uses only what HR confirms, per department, for the month.</div>
          {!dept && <div className="text-[11px] text-amber-700 flex items-center gap-1"><AlertTriangle size={12} />Pick a department on the left to confirm it.</div>}
          {dept && (c ? (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-xs text-emerald-800">
              <div className="flex items-center gap-1 font-bold"><BadgeCheck size={14} />{dept}: {h2(c.total_h)} h confirmed</div>
              <div className="text-[11px]">by {c.by} · {String(c.at).slice(0, 10)} · through {fmt(c.through)} · {Object.keys(c.people || {}).length} people</div>
              <button disabled={busy === dept} onClick={() => confirm(dept, true)} className="mt-1 text-[11px] underline text-emerald-700">Undo</button>
            </div>
          ) : (
            ask ? (
              <div className="rounded-lg border border-violet-200 bg-violet-50 p-2 space-y-1.5">
                <div className="text-[11px] text-violet-800">Payroll will deduct the possible hours of <b>{dept}</b> for {ym} (up to yesterday). Sure?</div>
                <div className="flex gap-2">
                  <button disabled={busy === dept} onClick={() => confirm(dept)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold disabled:opacity-50"><BadgeCheck size={14} />{busy === dept ? "Confirming…" : "Yes, confirm"}</button>
                  <button onClick={() => setAsk(false)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600">Not now</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setAsk(true)} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold"><BadgeCheck size={15} />HR confirm {dept} · {ym}</button>
            )
          ))}
          {mode !== "month" && <div className="text-[10px] text-slate-400">Confirm counts the whole month up to yesterday, not just the {mode} shown.</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <EventBox km="មកយឺតតាមច្រកទ្វារ" en={`Late at the gate (${v.late.length})`} empty="Nobody late.">
          {v.late.slice(0, 200).map((e, i) => (
            <Row key={i} e={e} navigate={navigate} show={from !== to}>
              <span className="text-amber-600 font-bold">{e.in}</span><span className="text-slate-400">shift {e.shift_start}</span><b className="text-amber-600">+{e.late_min}m</b><span className="text-[10px] text-slate-400">{e.source}</span>
            </Row>
          ))}
        </EventBox>
        <EventBox km="ចេញពីច្រកទ្វារមុនម៉ោង" en={`Left the gate early (${v.early.length})`} empty="Nobody left early.">
          {v.early.slice(0, 200).map((e, i) => (
            <Row key={i} e={e} navigate={navigate} show={from !== to} flag={e.flag}>
              <span className="text-rose-600 font-bold">{e.out}</span><span className="text-slate-400">shift {e.shift_end}</span><b className="text-rose-600">−{e.early_min}m</b>
              {e.pass_no ? <Chip cls={e.paid ? "bg-sky-50 text-sky-700 border-sky-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}>{e.pass_no}{e.paid ? " · paid" : ""}</Chip> : <Chip cls="bg-rose-50 text-rose-700 border-rose-300">NO PASS</Chip>}
              <span className="text-[10px] text-slate-400">{e.source}</span>
            </Row>
          ))}
        </EventBox>
        <EventBox km="ច្បាប់ / សំណើច្បាប់" en={`Leave — on leave & asked (${v.leaves.length})`} empty="No leave.">
          {v.leaves.slice(0, 200).map((q) => (
            <div key={q.no} className="px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs">
              <button onClick={() => navigate(`/dashboard/hr-leave?emp=${q.employee_no}`)} className="font-bold text-slate-800 hover:text-indigo-700">{q.name_en}</button>
              <span className="text-slate-400">{q.line || q.department}</span>
              <Chip cls="bg-indigo-50 text-indigo-700 border-indigo-200">{q.type}</Chip>
              <span>{q.from === q.to ? fmt(q.from) : `${fmt(q.from)} → ${fmt(q.to)}`} · {q.days}d</span>
              <span className="ml-auto"><Chip cls={q.status === "approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : q.status === "rejected" ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-amber-50 text-amber-700 border-amber-200"}>{q.status.replace("_", " ")}</Chip></span>
            </div>
          ))}
        </EventBox>
        <EventBox km="លិខិតអនុញ្ញាតចេញ" en={`Gate passes (${v.passes.length})`} empty="No gate passes.">
          {v.passes.slice(0, 200).map((g) => (
            <div key={g.no} className="px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs">
              <button onClick={() => navigate(`/dashboard/my-attendance?emp=${g.employee_no}&tab=gp`)} className="font-bold text-slate-800 hover:text-indigo-700">{g.name_en}</button>
              {from !== to && <span className="text-slate-400">{fmt(g.date)}</span>}
              <span>out <b>{g.time_out}</b> {g.returning ? `→ ${g.time_back}` : "· not back"}</span>
              <span className="text-slate-500">{reasonLabel(reasons, g)}</span>
              <span className="ml-auto flex items-center gap-1.5"><GateLine g={g} /><Chip cls={GP_STATUS[g.status]?.[1]}>{GP_STATUS[g.status]?.[0]}</Chip></span>
            </div>
          ))}
        </EventBox>
      </div>

      <div className="rounded-xl bg-white border border-slate-200">
        <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-3">
          <L km="បុគ្គលិក" en={`People${dept ? ` · ${dept}` : ""}${line ? ` · ${line}` : ""} (${v.people.length})`} />
          <span className="text-[11px] text-slate-400">click a name to open their attendance</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="ml-auto rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white"><option value="ded">Sort: possible deduction</option><option value="late">Sort: late minutes</option><option value="early">Sort: early minutes</option><option value="name">Sort: name</option></select>
        </div>
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 sticky top-0"><tr>
              {["Name", "Dept / line", "Days", "Late", "Early", "No pass", "Absent", "Leave", "OT h", "Passes", "Possible h", "Confirmed h"].map((h, i) => <th key={h} className={`px-2 py-1.5 font-bold ${i < 2 ? "text-left" : "text-center"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {people.slice(0, 400).map((p) => (
                <tr key={p.no} className="hover:bg-slate-50">
                  <td className="px-2 py-1 whitespace-nowrap"><button onClick={() => navigate(`/dashboard/my-attendance?emp=${p.no}`)} className="font-bold text-slate-800 hover:text-indigo-700">{p.name}</button> <span className="text-slate-400">{p.no}</span></td>
                  <td className="px-2 whitespace-nowrap text-slate-500">{p.dept}{p.line ? ` · ${p.line}` : ""}</td>
                  <td className="text-center">{p.days}</td>
                  <td className={`text-center ${p.late ? "text-amber-600 font-bold" : "text-slate-300"}`}>{p.late ? `${p.late} · ${p.late_min}m` : "·"}</td>
                  <td className={`text-center ${p.early ? "text-rose-600 font-bold" : "text-slate-300"}`}>{p.early ? `${p.early} · ${p.early_min}m` : "·"}</td>
                  <td className={`text-center ${p.early_no_pass ? "text-rose-700 font-black" : "text-slate-300"}`}>{p.early_no_pass || "·"}</td>
                  <td className={`text-center ${p.absent ? "text-rose-600 font-bold" : "text-slate-300"}`}>{p.absent || "·"}</td>
                  <td className={`text-center ${p.leave ? "text-indigo-600" : "text-slate-300"}`}>{p.leave || "·"}</td>
                  <td className={`text-center ${p.ot_h ? "text-violet-600" : "text-slate-300"}`}>{h2(p.ot_h)}</td>
                  <td className={`text-center ${p.passes ? "text-emerald-600" : "text-slate-300"}`}>{p.passes || "·"}</td>
                  <td className="text-center" title={`late ${h2(p.deduction.late_h)} · early ${h2(p.deduction.early_h)} · pass ${h2(p.deduction.pass_h)} · absent ${h2(p.deduction.absent_h)}`}>{p.deduction.possible_h ? <span className="font-bold text-violet-700">{h2(p.deduction.possible_h)}<span className="text-[9px] font-normal text-slate-400"> possible</span></span> : <span className="text-slate-300">·</span>}</td>
                  <td className="text-center">{p.deduction.confirmed_h != null ? <b className="text-emerald-700">{h2(p.deduction.confirmed_h)}</b> : <span className="text-slate-300">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EventBox({ km, en, empty, children }) {
  const arr = React.Children.toArray(children);
  return (
    <div className="rounded-xl bg-white border border-slate-200 min-w-0">
      <div className="px-3 py-2 border-b border-slate-100"><L km={km} en={en} /></div>
      <div className="divide-y divide-slate-100 max-h-[220px] overflow-y-auto">{arr.length ? arr : <div className="p-4 text-center text-xs text-slate-400">{empty}</div>}</div>
    </div>
  );
}
function Row({ e, navigate, show, flag, children }) {
  return (
    <div className={`px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs ${flag ? "bg-rose-50/60" : ""}`}>
      <button onClick={() => navigate(`/dashboard/my-attendance?emp=${e.no}`)} className="font-bold text-slate-800 hover:text-indigo-700">{e.name}</button>
      <span className="text-slate-400">{e.line || e.dept}</span>
      {show && <span className="text-slate-400">{fmt(e.date)}</span>}
      <span className="ml-auto flex items-center gap-2">{children}</span>
    </div>
  );
}

function PassesTab({ passes, reasons, navigate }) {
  const [st, setSt] = useState("");
  const list = passes.filter((g) => !st || g.status === st);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {[["", `All (${passes.length})`], ...Object.entries(GP_STATUS).map(([k, [l]]) => [k, `${l} (${passes.filter((g) => g.status === k).length})`])].map(([k, l]) => (
          <button key={k} onClick={() => setSt(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${st === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
        ))}
        <span className="ml-auto text-[11px] text-slate-400 flex items-center gap-1"><ShieldCheck size={12} />HR view is read-only — supervisors, managers, the Factory Manager and the GM approve in My Attendance → Gate pass.</span>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
        {!list.length && <div className="p-8 text-center text-sm text-slate-400">No gate passes in this period.</div>}
        {list.map((g) => (
          <div key={g.no} className="px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => navigate(`/dashboard/my-attendance?emp=${g.employee_no}&tab=gp`)} className="text-sm font-black text-slate-800 hover:text-indigo-700">{g.name_en}</button>
              <span className="text-xs text-slate-400">{g.employee_no} · {g.dept}{g.line ? ` · ${g.line}` : ""} · {g.position} · {g.group}</span>
              <span className="text-xs"><b>{fmtY(g.date)}</b> out <b>{g.time_out}</b> {g.returning ? `→ back ${g.time_back}` : "· not returning"}</span>
              <Chip cls={g.paid ? "bg-sky-50 text-sky-700 border-sky-200" : "bg-slate-50 text-slate-600 border-slate-200"}>{reasonLabel(reasons, g)}{g.paid ? " · paid" : ""}</Chip>
              <span className="text-[11px] text-slate-400">{g.no}</span>
              <span className="ml-auto"><Chip cls={GP_STATUS[g.status]?.[1]}>{GP_STATUS[g.status]?.[0]}</Chip></span>
            </div>
            {g.note && <div className="text-xs text-slate-500 mt-0.5">{g.note}</div>}
            <div className="mt-1.5 flex flex-wrap items-center gap-3"><PassSteps g={g} /><GateLine g={g} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PrintHub({ v, tab, grp, dept, line, from, to, deptStats, onClose }) {
  const printed = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  const title = tab === "gp" ? "Gate passes" : `${grp === "all" ? "All staff" : grp === "direct" ? "Direct" : "Indirect"}${dept ? ` · ${dept}` : ""}${line ? ` · ${line}` : ""}`;
  const cell = "border border-slate-300 px-1";
  return (
    <div className="hub-print-root fixed inset-0 z-[200] bg-slate-900/50 overflow-auto">
      <style>{`@media print { @page { size: A4 landscape; margin: 9mm; } body > *:not(.hub-print-root) { display: none !important; } .hub-print-root { position: static !important; background: white !important; overflow: visible !important; } .hub-no-print { display: none !important; } .hub-sheet { box-shadow: none !important; margin: 0 !important; width: auto !important; padding: 0 !important; } .hub-sheet tr { break-inside: avoid; } }`}</style>
      <div className="hub-no-print sticky top-0 z-10 flex items-center gap-2 px-4 py-2 bg-slate-800 text-white">
        <Printer size={16} /><b className="text-sm">Print preview</b>
        <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-white text-slate-800 text-sm font-bold">Print / Save PDF</button>
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-white/30 text-sm font-bold">Close</button>
      </div>
      <div className="hub-sheet ml-6 my-4 bg-white shadow-2xl text-slate-900" style={{ width: "297mm", minHeight: "210mm", padding: "10mm", fontSize: 10 }}>
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-2">
          <div><div className="text-[12px]">{COMPANY_KH}</div><div className="text-lg font-black">{COMPANY}</div><div className="text-[10px] text-slate-500">Human Resources · Attendance Hub</div></div>
          <div className="text-right"><div className="text-[12px]">របាយការណ៍មជ្ឈមណ្ឌលវត្តមាន</div><div className="text-base font-black">ATTENDANCE HUB · {title}</div><div className="text-[10px] text-slate-500">{fmtY(from)}{to !== from ? ` – ${fmtY(to)}` : ""}</div></div>
        </div>
        <div className="grid grid-cols-7 gap-1 my-2 text-center">
          {[["Headcount", v.people.length], ["Late at gate", v.late.length], ["Left early", v.early.length], ["No pass", v.noPass], ["Absent", v.absent.length], ["Gate passes", v.passes.length], ["Possible ded. h", h2(v.ded)]].map(([k, x]) => <div key={k} className="border border-slate-300 rounded px-1 py-1"><div className="text-[9px] text-slate-500 uppercase">{k}</div><div className="font-black text-[12px]">{x}</div></div>)}
        </div>
        {tab !== "gp" && <table className="w-full border-collapse text-[9px] mb-2"><thead><tr className="bg-slate-100">{[dept ? "Line / team" : "Department", "HC", "Late", "Left early", "No pass", "Absent", "Leave days", "Possible h"].map((h) => <th key={h} className={`${cell} text-left`}>{h}</th>)}</tr></thead>
          <tbody>{deptStats.map((d) => <tr key={d.k}><td className={cell}>{d.k}</td><td className={cell}>{d.hc}</td><td className={cell}>{d.late}</td><td className={cell}>{d.early}</td><td className={cell}>{d.noPass}</td><td className={cell}>{d.absent}</td><td className={cell}>{d.leave}</td><td className={cell}>{h2(d.ded)}</td></tr>)}</tbody></table>}
        <table className="w-full border-collapse text-[8.5px]">
          <thead><tr className="bg-slate-100">{["No", "Name", "Dept / line", "Days", "Late (min)", "Early (min)", "No pass", "Absent", "Leave", "OT h", "Passes", "Possible h", "Confirmed h"].map((h) => <th key={h} className={`${cell} text-left`}>{h}</th>)}</tr></thead>
          <tbody>{[...v.people].filter((p) => p.late || p.early || p.absent || p.leave || p.passes || tab === "gp").sort((a, b) => b.deduction.possible_h - a.deduction.possible_h).slice(0, 300).map((p) => (
            <tr key={p.no}><td className={cell}>{p.no}</td><td className={cell}>{p.name}</td><td className={cell}>{p.dept}{p.line ? ` · ${p.line}` : ""}</td><td className={cell}>{p.days}</td><td className={cell}>{p.late ? `${p.late} (${p.late_min})` : ""}</td><td className={cell}>{p.early ? `${p.early} (${p.early_min})` : ""}</td><td className={cell}>{p.early_no_pass || ""}</td><td className={cell}>{p.absent || ""}</td><td className={cell}>{p.leave || ""}</td><td className={cell}>{p.ot_h || ""}</td><td className={cell}>{p.passes || ""}</td><td className={cell}>{p.deduction.possible_h || ""}</td><td className={cell}>{p.deduction.confirmed_h ?? ""}</td></tr>
          ))}</tbody>
        </table>
        <div className="mt-3 text-[8px] text-slate-400">Printed {printed} (Phnom Penh) · gate times from the CCTV gate cameras / face scan · possible deduction hours are for HR to confirm before payroll · YHR demo — fake data. People with nothing to report are left out.</div>
      </div>
    </div>
  );
}
