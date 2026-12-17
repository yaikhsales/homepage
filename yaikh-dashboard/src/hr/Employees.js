// HR · Worker directory. Default (2026-12-17): WorkforceEmployees below — the shared fake workforce, slim header.
// Older: the 1,032 people as a searchable, filterable, paged table (employee number,
// title for management, position, level, department, section, factory, line, grade, status, today,
// reports to, codes on other screens). Filters come from the data; the URL query carries them so the
// org chart can open the directory on a node. Click a row for the profile.
// Data: {"module":"hr","view":"employees", group, department, factory, line, level, grade, status, search, page}.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { NavCover, useScreenTop } from "../components/ScreenTop";
import { post, num, GROUP, LEVEL, HrNav, Chip, RoleIcon, todayChip, TODAY } from "./hr";
import HrBar from "./hr-bar";
import { buildTree } from "../yhr/org-tree";
import { useWorkforce, useMonthLeave, toUnit, rankOf, PersonPopup, LABEL } from "../yhr/org-chart-kit";

const FILTERS = ["group", "department", "factory", "line", "level", "grade", "status"];
const label = (opt) => (Array.isArray(opt) ? opt[1] : String(opt));
const value = (opt) => (Array.isArray(opt) ? opt[0] : String(opt));

const SimulatedEmployees = ({ onBack }) => {
  const navigate = useNavigate();
  const [topRef, topPad] = useScreenTop();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(params.get("search") || "");
  const back = () => (onBack ? onBack() : navigate(-1));
  const page = Number(params.get("page") || 1);
  const applied = useMemo(() => { const o = {}; FILTERS.forEach((k) => { const v = params.get(k); if (v) o[k] = v; }); const s = params.get("search"); if (s) o.search = s; return o; }, [params]);
  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); if (k !== "page") n.delete("page"); setParams(n, { replace: true }); };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const j = await post({ view: "employees", ...applied, page });
      setData(j);
    } catch (e) {
      setError("The directory is unavailable right now. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }, [applied, page]);
  useEffect(() => { load(); }, [load]);

  const d = data || {};
  const cols = d.columns || [];
  const rows = d.rows || [];
  const filters = d.filters || {};
  const pages = d.pages || 1;
  const cell = (r, k) => {
    const v = r[k];
    if (k === "emp_no") return <span className="inline-flex items-center gap-1.5"><RoleIcon level={r.level} size={13} /><b className="text-white">{v}</b></span>;
    if (k === "title") return v ? <b className="text-white">{v}</b> : <span className="text-slate-600">—</span>;
    if (k === "level") return <span className="text-slate-300">{(LEVEL[v] || {}).label || v}</span>;
    if (k === "today") return <Chip cls={todayChip(v)}>{v || "—"}</Chip>;
    if (k === "status") return <Chip cls={/active/.test(String(v)) ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" : "bg-amber-500/20 text-amber-300 border-amber-500/30"}>{v}</Chip>;
    if (k === "grade") return v ? <span className="font-bold text-white">{v}</span> : "—";
    if (k === "reports_to") return v ? <button onClick={(e) => { e.stopPropagation(); navigate("/dashboard/hr/employee/" + String(v).split(" ")[0]); }} className="text-sky-300 hover:underline text-left">{v}</button> : "—";
    if (k === "aliases") return v ? <span className="text-slate-400">{v}</span> : <span className="text-slate-600">—</span>;
    return v === "" || v === null || v === undefined ? <span className="text-slate-600">—</span> : String(v);
  };

  return (
    <div ref={topRef} style={{ paddingTop: topPad }} className="yai-pa-aware min-h-screen bg-slate-900 text-slate-200 px-3 md:px-5 pb-8 font-sans">
      <style>{`body.yai-pa-open .yai-pa-aware { padding-right: 436px; }`}</style>
      <NavCover />
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button onClick={back} className="p-1 -ml-1 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white" aria-label="Back"><ArrowLeft size={18} /></button>
        <h1 className="text-lg font-black text-white leading-none">Worker directory</h1>
        <HrNav current="employees" />
        <div className="ml-auto flex flex-wrap gap-x-3 text-xs text-slate-400">{(d.summary || []).map((x) => <span key={x.label} className="whitespace-nowrap">{x.label} <b className="text-white tabular-nums">{num(x.value)}</b></span>)}</div>
        <button onClick={load} className="p-1.5 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700" aria-label="Refresh"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button>
      </div>
      {error && <div className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 px-3 py-2 text-sm">{error}</div>}
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        <form onSubmit={(e) => { e.preventDefault(); set("search", q.trim()); }} className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1"><Search size={13} className="text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="YAI0259, OP-0712, LL-07, P-01…" className="bg-transparent outline-none text-xs w-48 text-white placeholder-slate-500" />{applied.search && <button type="button" onClick={() => { setQ(""); set("search", ""); }} className="text-slate-500 hover:text-white" aria-label="clear"><X size={12} /></button>}</form>
        {FILTERS.map((k) => (filters[k] || []).length > 0 && (
          <select key={k} value={applied[k] || ""} onChange={(e) => set(k, e.target.value)} className={`rounded-lg border px-2 py-1 text-xs ${applied[k] ? "border-sky-500/60 bg-sky-500/10 text-white" : "border-slate-700 bg-slate-800 text-slate-300"}`} aria-label={k}>
            <option value="">{k}: all</option>
            {filters[k].map((o) => <option key={value(o)} value={value(o)}>{label(o)}</option>)}
          </select>
        ))}
        {applied.line && !(filters.line || []).length && <Chip cls="bg-sky-500/20 text-sky-300 border-sky-500/30">line {applied.line} <button onClick={() => set("line", "")} className="ml-1" aria-label="clear line">×</button></Chip>}
        {Object.keys(applied).length > 0 && <button onClick={() => { setQ(""); setParams(new URLSearchParams(), { replace: true }); }} className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-700">clear filters</button>}
        <span className="ml-auto flex items-center gap-1 text-xs text-slate-400">
          <button disabled={page <= 1} onClick={() => set("page", String(page - 1))} className="p-1 rounded border border-slate-700 bg-slate-800 disabled:opacity-40" aria-label="previous page"><ChevronLeft size={14} /></button>
          page <b className="text-white">{page}</b> / {pages}
          <button disabled={page >= pages} onClick={() => set("page", String(page + 1))} className="p-1 rounded border border-slate-700 bg-slate-800 disabled:opacity-40" aria-label="next page"><ChevronRight size={14} /></button>
        </span>
      </div>
      <div className="rounded-2xl border border-slate-700 bg-slate-800/40 overflow-auto" style={{ maxHeight: "calc(100vh - 230px)" }}>
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-800 text-slate-400"><tr>{cols.map((c) => <th key={c.key} className="text-left font-semibold px-3 py-2 whitespace-nowrap uppercase tracking-wider text-[10px]">{c.label}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.emp_no} onClick={() => navigate("/dashboard/hr/employee/" + r.emp_no)} className={`border-t border-slate-700/60 cursor-pointer hover:bg-slate-700/40 ${r.group === "administrative" ? "bg-violet-500/5" : ""}`}>{cols.map((c) => <td key={c.key} className="px-3 py-1.5 whitespace-nowrap">{cell(r, c.key)}</td>)}</tr>)}
            {rows.length === 0 && <tr><td colSpan={Math.max(cols.length, 1)} className="px-3 py-10 text-center text-slate-500">{loading ? "Loading…" : "Nobody matches."}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 text-[10px] text-slate-500"><span>rows tinted violet = Administrative, plain = Operations</span><span className="flex gap-1.5"><Chip cls={GROUP.operations.chip}>Operations</Chip><Chip cls={GROUP.administrative.chip}>Administrative</Chip></span><span>{d.subtitle}</span></div>
    </div>
  );
};

// ---- Worker directory on the shared workforce (Gamini 2026-12-17): the same 363 fake people, Payroll's
// departments and teams, levels and reporting lines as the Organization chart (reports to = the chart's boss).
// Old links keep working: ?department= (name, else searched), ?group=operations|administrative, ?line=, ?search=.
const LV_LABEL = { gm: "General Manager", management: "Manager", supervisory: "Supervisor", leader: "Leader", staff: "Staff", worker: "Worker" };
const LV_ICON = { gm: "gm", management: "manager", supervisory: "supervisor", leader: "leader", staff: "staff", worker: "worker" };
const WorkforceEmployees = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { people, depts, err } = useWorkforce();
  const { statusOn } = useMonthLeave();
  const [pop, setPop] = useState(null);
  const unit = useMemo(() => toUnit(people, depts), [people, depts]);
  const t = useMemo(() => (unit.people.length ? buildTree(unit) : null), [unit]);
  const levelOf = useMemo(() => new Map(unit.people.map((p) => [p.id, p.level])), [unit]);
  const dmeta = useMemo(() => new Map(depts.map((d) => [d.name, d])), [depts]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const deptNames = useMemo(() => [...new Set(people.map((p) => p.dept))].sort((a, b) => (dmeta.get(a)?.order ?? 999) - (dmeta.get(b)?.order ?? 999) || a.localeCompare(b)), [people, dmeta]);
  const rawDept = params.get("department") || "";
  const dept = deptNames.find((d) => d.toLowerCase() === rawDept.toLowerCase()) || "";
  const grp = { operations: "direct", administrative: "indirect" }[params.get("group")] || params.get("group") || "";
  const line = params.get("line") || "";
  const level = params.get("level") || "";
  const today = params.get("today") || "";
  const [q, setQ] = useState(params.get("search") || (rawDept && !dept ? rawDept : ""));
  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  const teams = useMemo(() => [...new Set(people.filter((p) => !dept || p.dept === dept).map((p) => p.team).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [people, dept]);
  const s = q.trim().toLowerCase();
  const rows = people.filter((p) => (!dept || p.dept === dept) && (!grp || (dmeta.get(p.dept)?.group || "indirect") === grp) && (!line || p.team === line) && (!level || levelOf.get(p.no) === level) && (!today || statusOn(p) === today)
    && (!s || [p.name_en, p.name_kh, p.no, p.title, p.dept, p.team].some((x) => String(x || "").toLowerCase().includes(s))))
    .sort((a, b) => (dmeta.get(a.dept)?.order ?? 999) - (dmeta.get(b.dept)?.order ?? 999) || rankOf(a.title) - rankOf(b.title) || String(a.team).localeCompare(String(b.team), undefined, { numeric: true }) || a.name_en.localeCompare(b.name_en));
  const sel = (on) => `shrink-0 rounded-lg border px-1.5 py-1 text-xs ${on ? "border-indigo-300 bg-indigo-50 text-indigo-700 font-bold" : "border-slate-200 bg-white text-slate-600"}`;
  const onOpen = (kind, p) => (kind === "leave" ? navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`) : setPop({ kind, person: p }));
  const any = dept || grp || line || level || today || s;
  const TCHIP = { present: TODAY.present, leave: TODAY.leave, absent: TODAY.absent };
  return (
    <HrBar current="employees" dark tools={<>
      <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 w-48 shrink-0"><Search size={14} className="text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID, job title…" className="w-full bg-transparent text-xs outline-none" />{q && <button onClick={() => setQ("")} className="text-slate-400" aria-label="Clear search"><X size={12} /></button>}</label>
      <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
        <select value={dept} onChange={(e) => { const n = new URLSearchParams(params); if (e.target.value) n.set("department", e.target.value); else n.delete("department"); n.delete("line"); setParams(n, { replace: true }); }} className={sel(dept)} aria-label="department"><option value="">Department: all</option>{deptNames.map((d) => <option key={d} value={d}>{d}</option>)}</select>
        <select value={line} onChange={(e) => set("line", e.target.value)} className={sel(line)} aria-label="team"><option value="">Team / line: all</option>{teams.map((x) => <option key={x} value={x}>{x}</option>)}</select>
        <select value={level} onChange={(e) => set("level", e.target.value)} className={sel(level)} aria-label="level"><option value="">Level: all</option>{Object.entries(LV_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select value={grp} onChange={(e) => set("group", e.target.value)} className={sel(grp)} aria-label="group"><option value="">Direct + Indirect</option><option value="direct">Direct</option><option value="indirect">Indirect</option></select>
        <select value={today} onChange={(e) => set("today", e.target.value)} className={sel(today)} aria-label="today"><option value="">Today: all</option><option value="present">Present</option><option value="leave">On leave</option><option value="absent">Absent</option></select>
        {any && <button onClick={() => { setQ(""); setParams(new URLSearchParams(), { replace: true }); }} className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50">clear</button>}
      </div>
      <span className="shrink-0 text-xs text-slate-500"><b className="text-slate-800">{num(rows.length)}</b> of {num(people.length)}</span>
    </>}>
      {err && <div className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 px-3 py-2 text-sm">The directory is unavailable right now. Reload to try again.</div>}
      <div className="rounded-2xl border border-slate-700 bg-slate-800/40 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-800 text-slate-400"><tr>{["ID", "Name", "ឈ្មោះ", "Position", "Level", "Department", "Team / line", "Group", "Start date", "Today", "Reports to"].map((c) => <th key={c} className="text-left font-semibold px-3 py-2 whitespace-nowrap uppercase tracking-wider text-[10px]">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((p) => {
              const lv = levelOf.get(p.no); const st = statusOn(p); const g = dmeta.get(p.dept)?.group || "indirect"; const boss = t?.boss.get(p.no); const b = boss && byNo.get(boss);
              return (
                <tr key={p.no} onClick={() => setPop({ kind: "person", person: p })} className={`border-t border-slate-700/60 cursor-pointer hover:bg-slate-700/40 ${g === "indirect" ? "bg-violet-500/5" : ""}`}>
                  <td className="px-3 py-1.5 whitespace-nowrap"><span className="inline-flex items-center gap-1.5"><RoleIcon level={LV_ICON[lv]} size={13} /><b className="text-white">{p.no}</b></span></td>
                  <td className="px-3 py-1.5 whitespace-nowrap font-bold text-white">{p.name_en}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap text-slate-300">{p.name_kh || "—"}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{p.title}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap text-slate-300">{LV_LABEL[lv] || "—"}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{p.dept}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{p.team || <span className="text-slate-600">—</span>}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap"><Chip cls={g === "direct" ? GROUP.operations.chip : GROUP.administrative.chip}>{g === "direct" ? "Direct" : "Indirect"}</Chip></td>
                  <td className="px-3 py-1.5 whitespace-nowrap tabular-nums">{p.hire_date || "—"}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap"><Chip cls={TCHIP[st]}>{LABEL[st]}</Chip></td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{b ? <button onClick={(e) => { e.stopPropagation(); setPop({ kind: "person", person: b }); }} className="text-sky-300 hover:underline text-left">{b.name_en} · {b.title}</button> : <span className="text-slate-600">—</span>}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={11} className="px-3 py-10 text-center text-slate-500">{people.length ? "Nobody matches." : "Loading…"}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 text-[10px] text-slate-500"><span>rows tinted violet = Indirect, plain = Direct · click a row for Payslip · Profile · Leave</span><span>Demo people (fake names) — the same people as the org chart and Payroll</span></div>
      <PersonPopup pop={pop} onClose={() => setPop(null)} statusOf={(x) => statusOn(x)} onOpen={onOpen} />
    </HrBar>
  );
};

// ?source=simulated = the old M1 directory (1,032 IDs); default = the shared workforce
const Employees = (props) => { const [params] = useSearchParams(); return params.get("source") === "simulated" ? <SimulatedEmployees {...props} /> : <WorkforceEmployees />; };
export default Employees;
