// HR · Organization chart (2026-12-17 M4 style): ONE slim toolbar row — view picker (Headcount / Master chart /
// Section list / Worker directory), search, organization picker, Whole company + department chips, Show N staff,
// − Fit +. The default organization "TEST FACTORY · HQ" is the mac.tl-style chart from ../yhr/org-chart-kit.js
// (shared with My Team), drawn from the same fake people, departments and teams as Payroll and Benefits.
// The older views stay in the organization picker. Previously:
// Gamini's master chart: a classic top-down box tree (OrgTree.js) from the General
// Manager down to and ENDING at the leaders (GM → factory manager / department managers → supervisors →
// leaders), every box title + YAI ID with its team size; a sewing supervisor carries "Line 1" / "Line 2" buttons, a section supervisor
// one button for its section, a leader its line — each opens the section-by-section chart (the custom
// chart: compact ID grids) scrolled to that line. The ~920 workers are never drawn here. A second tab,
// "By department", shows group → department → section with headcounts, present / on leave, heads and
// people loaded in place.
// Data: {"module":"hr","view":"org-tree"} → tree[], mgmt; people of a node from {"view":"employees", …}.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, ExternalLink, Users, LayoutGrid, Search, X, Minus, Plus, Maximize2, SlidersHorizontal, ArrowLeft, Check, MessageCircle, Sun, Moon } from "lucide-react";
import { NAV_BOTTOM } from "../components/ScreenTop";
import { post, num, GROUP, Person, RoleIcon, Chip } from "./hr";
import { HrViewSelect } from "./hr-bar";
import { buildTree, subtree } from "../yhr/org-tree";
import { useWorkforce, useMonthLeave, toUnit, titleOf, PersonPopup, initials } from "../yhr/org-chart-kit";
import { BAND_STYLE } from "./org-chart-dark";
import OrgChartPastel from "./org-chart-pastel";
import { EmployeeDrawer } from "../yhr/EmployeeMaster";
import OrgTree, { defaultOpen } from "./OrgTree";
import SewingQualityRoles from "./SewingQualityRoles";
import YaiOrganization from "./YaiOrganization";
import Committees from "./Committees";

const DEPT_KEY = { "Accounting / Finance": "accounting", "Admin (office, canteen, dorm, drivers, Y-Shop)": "admin", "CSR — Compliance": "csr", Cutting: "cutting", Embroidery: "embroidery", "Factory management": "factory", Finishing: "finishing", "General management": "gm", HR: "hr", IT: "it", "Maintenance (YTM mechanics)": "ytm", "Merchandising (YPI, incl. sample room & CAD)": "ypi", Packaging: "packaging", "Planning (4DP, incl. MRP desk)": "4dp", Printing: "printing", "QC / QA": "qa" };
const deptKey = (label, id) => DEPT_KEY[label] || (id ? String(id).split("/")[1] : "") || label;

// the people of a node, loaded in place (first page of the directory for that node)
const People = ({ node, onPerson }) => {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    const body = { view: "employees", page: 1 };
    if (node.kind === "group") body.group = node.id;
    if (node.kind === "department") body.department = deptKey(node.label, node.id);
    if (node.kind === "section") { body.department = deptKey(node.parentLabel, node.id); if (/^Line L\d+/.test(node.label)) body.line = node.label.replace("Line ", ""); else body.search = node.label; }
    if (node.kind === "mgmt") body.search = node.emp_no;
    post(body).then((j) => live && setD(j)).catch(() => live && setErr("People are unavailable right now."));
    return () => { live = false; };
  }, [node]);
  if (err) return <div className="text-xs text-amber-200">{err}</div>;
  if (!d) return <div className="text-xs text-slate-500">Loading people…</div>;
  const rows = d.rows || [];
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {rows.map((p) => <Person key={p.emp_no} p={p} onClick={() => onPerson(p.emp_no)} />)}
      {d.pages > 1 && <span className="text-[11px] text-slate-500">first {rows.length} of {num((d.summary || []).find((x) => x.label === "Matching")?.value)} — open the directory for all</span>}
      {rows.length === 0 && <span className="text-xs text-slate-500">No people listed here.</span>}
    </div>
  );
};

// one box of the department tree
const Box = ({ node, depth, open, toggle, showPeople, togglePeople, onPerson, group, parentLabel }) => {
  const navigate = useNavigate();
  const g = GROUP[group] || GROUP.operations;
  const kids = node.children || [];
  const isOpen = open.has(node.id);
  const people = showPeople.has(node.id);
  const pct = node.count ? Math.round(((node.present || 0) / node.count) * 100) : 0;
  const toDirectory = () => {
    const q = new URLSearchParams();
    if (node.kind === "group") q.set("group", node.id);
    if (node.kind === "department") q.set("department", deptKey(node.label, node.id));
    if (node.kind === "section") { q.set("department", deptKey(parentLabel, node.id)); if (/^Line L\d+/.test(node.label)) q.set("line", node.label.replace("Line ", "")); else q.set("search", node.label); }
    navigate("/dashboard/hr/employees?" + q.toString());
  };
  return (
    <div className="relative" style={{ marginLeft: depth ? 22 : 0 }}>
      {depth > 0 && <div className="absolute -left-3 top-0 bottom-0 border-l border-slate-700" />}
      <div className={`rounded-xl border bg-slate-800/60 px-3 py-2 mb-1.5 ${g.box} ${node.kind === "group" ? "border-2" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          {kids.length > 0 ? <button onClick={() => toggle(node.id)} className="p-0.5 rounded hover:bg-slate-700 text-slate-400" aria-label={isOpen ? "collapse" : "expand"}>{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button> : <span className="w-5" />}
          <span className={`font-black text-white ${node.kind === "group" ? "text-base" : "text-sm"}`}>{node.label}</span>
          <span className="text-[10px] uppercase tracking-wider text-slate-500">{node.kind}</span>
          <Chip cls={g.chip}><Users size={11} className="inline mr-1 -mt-0.5" />{num(node.count)}</Chip>
          <span className="text-[11px] text-slate-400">present <b className="text-emerald-300">{num(node.present)}</b> · on leave <b className="text-amber-300">{num(node.on_leave)}</b> · {pct}% in</span>
          <span className="ml-auto flex items-center gap-1">
            <button onClick={() => togglePeople(node.id)} className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${people ? "bg-white text-slate-900 border-white" : "border-slate-600 text-slate-300 hover:bg-slate-700"}`}>{people ? "hide people" : "people"}</button>
            <button onClick={toDirectory} className="inline-flex items-center gap-1 rounded-md border border-sky-500/50 text-sky-300 hover:bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold"><ExternalLink size={11} />directory</button>
          </span>
        </div>
        {(node.heads || []).length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{node.heads.map((hd) => <Person key={hd.emp_no} p={{ ...hd, level: hd.level || (/General/.test(hd.title) ? "gm" : /Factory Manager/.test(hd.title) ? "factory_manager" : /Manager/.test(hd.title) ? "manager" : /Supervisor/.test(hd.title) ? "supervisor" : "leader") }} onClick={() => onPerson(hd.emp_no)} />)}</div>}
        {people && <div className="mt-2 border-t border-slate-700/60 pt-2"><People node={{ ...node, parentLabel }} onPerson={onPerson} /></div>}
      </div>
      {isOpen && kids.map((k) => <Box key={k.id} node={k} depth={depth + 1} open={open} toggle={toggle} showPeople={showPeople} togglePeople={togglePeople} onPerson={onPerson} group={group} parentLabel={node.label} />)}
    </div>
  );
};


const collect = (nodes, kinds, out = []) => { (nodes || []).forEach((n) => { if (kinds.includes(n.kind)) out.push(n.id); collect(n.children, kinds, out); }); return out; };

const ORGS = [["factory", "TEST FACTORY · HQ"], ["small", "Committees and lines"], ["yai", "YAIKH organization"], ["sewing", "Sewing quality roles"], ["mgmt", "Simulated factory (M1)"], ["dept", "Simulated departments (M1)"]];

const OrgChart = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("factory");
  // ---- TEST FACTORY · HQ: the dark banded master chart (Gamini 2026-12-22) ----
  const { people, depts, err: wfErr } = useWorkforce();
  const leaveData = useMonthLeave();
  const { statusOn } = leaveData;
  const [view, setView] = useState("all"); // all | side:admin | side:production | dept:<name>
  const [q, setQ] = useState("");
  const [foldPref, setFoldPref] = useState(null);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [openSet, setOpenSet] = useState(() => new Set());
  const [shutSet, setShutSet] = useState(() => new Set());
  const [showAll, setShowAll] = useState(false);
  const [darkCanvas, setDarkCanvas] = useState(() => { try { return localStorage.getItem("org-chart-theme") === "dark"; } catch (e) { return false; } });
  const toggleTheme = () => setDarkCanvas((v) => { try { localStorage.setItem("org-chart-theme", v ? "light" : "dark"); } catch (e) { /* storage blocked */ } return !v; });
  const onTeam = useCallback((id, isOpen) => {
    setOpenSet((o) => { const n = new Set(o); if (isOpen) n.delete(id); else n.add(id); return n; });
    setShutSet((c) => { const n = new Set(c); if (isOpen) n.add(id); else n.delete(id); return n; });
  }, []);
  const [pop, setPop] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [userOpen, setUserOpen] = useState(false);
  const [meNo, setMeNo] = useState(() => { try { return localStorage.getItem("org-chart-me") || ""; } catch (e) { return ""; } });
  const canvas = useRef(null);
  const unit = useMemo(() => toUnit(people, depts), [people, depts]);
  const t = useMemo(() => (unit.people.length ? buildTree(unit) : null), [unit]);
  const chips = useMemo(() => unit.depts.filter((x) => x.headId && t && x.headId !== t.root), [unit, t]);
  const focus = useMemo(() => (t && view.startsWith("dept:") ? unit.depts.find((x) => x.id === view.slice(5))?.headId || null : null), [t, view, unit]);
  const side = view.startsWith("side:") ? view.slice(5) : null;
  const teamIds = useMemo(() => {
    if (!t) return [];
    if (focus) return subtree(t, focus);
    if (side) return [t.root, ...t.co, ...(t.kids.get(t.root) || []).filter((k) => t.sideOf(k) === side).flatMap((k) => subtree(t, k))];
    return [...t.byId.keys()];
  }, [t, focus, side]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const leafCount = useMemo(() => teamIds.filter((id) => ["staff", "worker"].includes(t?.byId.get(id)?.level)).length, [teamIds, t]);
  const s = q.trim().toLowerCase();
  const isHit = useCallback((p) => !!s && [p.name_en, p.name_kh, p.no, titleOf(p), p.dept, p.team].some((x) => String(x || "").toLowerCase().includes(s)), [s]);
  const fold = !s && (foldPref ?? leafCount > 40);
  const pick = (v) => { setView(v); setFoldPref(null); setCollapsed(new Set()); setOpenSet(new Set()); setShutSet(new Set()); setShowAll(false); };
  const onToggle = useCallback((id) => setCollapsed((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const onQuick = (kind, p) => (kind === "leave" ? navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`) : kind === "profile" ? setDrawer(p) : setPop({ kind, person: p }));
  const counts = teamIds.reduce((c, id) => { const p = byNo.get(id); if (p) { const st = statusOn(p); c[st] = (c[st] || 0) + 1; } return c; }, {});
  // header: who is looking (Switch user among the managers), greeting by Phnom Penh time, approvals waiting
  const bosses = useMemo(() => (t ? unit.people.filter((p) => ["gm", "management"].includes(p.level)).map((p) => byNo.get(p.id)).filter(Boolean) : []), [t, unit, byNo]);
  const me = byNo.get(meNo) || (t && byNo.get(t.root)) || null;
  const hour = new Date(Date.now() + 7 * 3600e3).getUTCHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const approvals = (leaveData.items || []).filter((l) => l.pending).length;
  const meLevel = me && t ? t.byId.get(me.no)?.level : null;
  const switchTo = (no) => { setMeNo(no); setUserOpen(false); try { localStorage.setItem("org-chart-me", no); } catch (e) { /* storage blocked */ } };
  const openPa = () => { try { window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } })); } catch (e) { /* old browsers */ } };
  const deptLabel = useCallback((id, p) => t?.headed.get(id)?.name || p.dept, [t]);

  // ---- older views (M1 simulated directory) ----
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(() => new Set());
  const [showPeople, setShowPeople] = useState(() => new Set());
  const [mopen, setMopen] = useState(() => new Set());
  const onPerson = useCallback((no) => navigate("/dashboard/hr/employee/" + no), [navigate]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const j = await post({ view: "org-tree" });
      setData(j);
      setOpen(new Set(collect(j.tree, ["group"])));
      setMopen(defaultOpen(j.mgmt));
    } catch (e) {
      setError("The organization chart is unavailable right now. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { if ((mode === "mgmt" || mode === "dept") && !data && !loading) load(); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = data || {};
  const tree = d.tree || [];
  const mgmt = d.mgmt;
  const toggle = (id) => setOpen((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const togglePeople = (id) => setShowPeople((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const gm = useMemo(() => (mgmt ? { emp_no: mgmt.emp_no, title: mgmt.title, level: mgmt.level } : null), [mgmt]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const chipCls = (on) => `shrink-0 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition ${on ? "bg-orange-500/20 text-orange-200 border-orange-400/60" : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/10"}`;
  const tb = "h-8 px-2 rounded-lg border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10 flex items-center justify-center";
  const small = "shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10 whitespace-nowrap";
  const meRing = (BAND_STYLE[meLevel] || BAND_STYLE.gm).ring;

  return (
    <div className="yai-pa-popup fixed left-0 right-0 bottom-0 flex flex-col z-[50] font-sans text-slate-200 overflow-hidden bg-[#0b1222]" style={{ top: NAV_BOTTOM, backgroundImage: "radial-gradient(1200px 500px at 15% -10%, rgba(59,130,246,0.12), transparent), radial-gradient(900px 500px at 95% 110%, rgba(139,92,246,0.10), transparent)" }}>
      {/* header: greeting + role, view / organization pickers, Switch user, Approvals, HR PA */}
      <div className="px-3 md:px-4 py-2 shrink-0 flex flex-wrap items-center gap-2 md:gap-3 border-b border-white/5">
        {me && (
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 shrink-0 rounded-full bg-slate-700 text-white flex items-center justify-center font-black text-xs" style={{ boxShadow: `0 0 0 2px ${meRing}, 0 0 12px ${meRing}66` }}>{initials(me.name_en)}</span>
            <div className="min-w-0">
              <div className="text-[15px] font-black text-white leading-tight truncate">{greet}, {String(me.name_en || "").split(/\s+/).slice(-1)[0]}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 leading-tight"><span className="truncate">{me.name_en}</span><span className="shrink-0 rounded-full px-2 py-px text-[10px] font-bold text-orange-200 bg-orange-500/20 border border-orange-400/40">{titleOf(me)}</span></div>
            </div>
          </div>
        )}
        <div className="flex-1" />
        {(mode === "factory" || mode === "small") && <button onClick={() => setMode(mode === "small" ? "factory" : "small")} className="shrink-0 h-8 rounded-lg bg-orange-700 hover:bg-orange-600 px-3 text-xs font-bold text-white">{mode === "small" ? "Whole company" : "Committees and lines"}</button>}
        <HrViewSelect current="org-chart-master" />
        <select value={mode} onChange={(e) => setMode(e.target.value)} className="shrink-0 rounded-lg border border-white/10 bg-slate-800 px-1.5 py-1 text-xs font-bold text-sky-200 w-36" title="Organization">
          {ORGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <div className="relative shrink-0">
          <button onClick={() => setUserOpen((v) => !v)} className="h-8 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-1">Switch user <ChevronDown size={13} /></button>
          {userOpen && (
            <div className="absolute right-0 top-full mt-1 z-[60] w-64 max-h-80 overflow-auto rounded-xl border border-white/10 bg-slate-900 shadow-2xl p-1">
              {bosses.map((p) => (
                <button key={p.no} onClick={() => switchTo(p.no)} className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/10">
                  <span className="w-6 h-6 rounded-full bg-slate-700 text-white flex items-center justify-center font-black text-[9px]">{initials(p.name_en)}</span>
                  <span className="min-w-0 flex-1"><b className="block text-[12px] text-white truncate">{p.name_en}</b><span className="block text-[10px] text-slate-400 truncate">{titleOf(p)}</span></span>
                  {me && me.no === p.no && <Check size={14} className="text-emerald-400" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <button onClick={() => navigate("/dashboard/hr-leave")} className="shrink-0 h-8 rounded-lg border border-orange-400/50 bg-orange-500/10 px-3 text-xs font-bold text-orange-200 hover:bg-orange-500/20 flex items-center gap-1.5" title="Leave requests waiting for approval"><Check size={13} /> Approvals {approvals > 0 && <span className="rounded-full bg-orange-500 text-white px-1.5 text-[10px] leading-4">{approvals}</span>}</button>
        <button onClick={openPa} className="shrink-0 h-8 rounded-lg border border-sky-400/50 bg-sky-500/10 px-3 text-xs font-bold text-sky-200 hover:bg-sky-500/20 flex items-center gap-1.5" title="Open the HR PA"><MessageCircle size={13} /> HR PA</button>
      </div>

      {/* toolbar: back · search · department chips · Show N staff · − Fit + */}
      <div className="px-3 md:px-4 py-1.5 shrink-0 flex flex-wrap lg:flex-nowrap items-center gap-2">
        <button onClick={() => navigate("/dashboard/submenu/org-chart")} className={`${tb} w-8 shrink-0`} title="Back" aria-label="Back"><ArrowLeft size={15} /></button>
        {mode === "factory" && (
          <label className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 h-8 flex-1 md:flex-none md:w-60 shrink-0 min-w-0">
            <Search size={14} className="text-slate-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person or job title…" className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none" />
            {q && <button onClick={() => setQ("")} className="text-slate-500 hover:text-slate-300" aria-label="Clear search"><X size={12} /></button>}
          </label>
        )}
        <button onClick={() => setFiltersOpen((v) => !v)} className={`md:hidden shrink-0 h-8 rounded-lg border px-3 text-xs font-bold flex items-center gap-1.5 ${filtersOpen ? "border-orange-400/60 text-orange-200" : "border-white/10 text-slate-300"}`} aria-expanded={filtersOpen}><SlidersHorizontal size={14} /> Filters</button>
        <div className={`${filtersOpen ? "max-md:basis-full" : "max-md:hidden"} flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:thin]`}>
          {mode === "factory" && <>
            <button onClick={() => pick("all")} className={chipCls(view === "all")}>Whole company</button>
            <button onClick={() => pick("side:admin")} className={chipCls(view === "side:admin")}>Administration</button>
            <button onClick={() => pick("side:production")} className={chipCls(view === "side:production")}>Operations</button>
            <span className="shrink-0 w-px h-5 bg-white/10" />
            {chips.map((x) => <button key={x.id} onClick={() => pick(`dept:${x.id}`)} className={chipCls(view === `dept:${x.id}`)}>{x.name}</button>)}
          </>}
          {mode === "dept" && <>
            <button onClick={() => setOpen(new Set(collect(tree, ["group", "department", "section"])))} className={small}>expand all</button>
            <button onClick={() => setOpen(new Set(collect(tree, ["group"])))} className={small}>departments only</button>
            <button onClick={() => { setOpen(new Set()); setShowPeople(new Set()); }} className={small}>collapse all</button>
          </>}
          {(mode === "mgmt" || mode === "dept") && <button onClick={() => navigate("/dashboard/hr/sections")} className={`${small} inline-flex items-center gap-1 text-sky-300`}><LayoutGrid size={12} />section-by-section chart</button>}
          {(mode === "mgmt" || mode === "dept") && (d.summary || []).map((x) => <span key={x.label} className="shrink-0 text-[11px] text-slate-400 whitespace-nowrap">{x.label} <b className="text-slate-100 tabular-nums">{num(x.value)}</b></span>)}
        </div>
        {mode === "factory" && (
          <div className="shrink-0 flex items-center gap-1 max-md:basis-full max-md:justify-end">
            <button onClick={() => setShowAll((v) => !v)} className={`${tb} text-[11px] font-bold px-2.5 gap-1 ${showAll ? "border-sky-400/50 text-sky-200" : ""}`} title="Open every team down to the workers, or close back to Supervisory"><Users size={13} /> {showAll ? "Fold staff" : <><span>Show staff</span> <b>{leafCount}</b></>}</button>
            <button onClick={toggleTheme} className={`${tb} w-8`} title={darkCanvas ? "Light chart" : "Dark chart"} aria-label="Chart theme">{darkCanvas ? <Sun size={14} /> : <Moon size={14} />}</button>
            <button onClick={() => canvas.current?.zoomOut()} className={`${tb} w-8`} title="Zoom out"><Minus size={14} /></button>
            <button onClick={() => canvas.current?.fit()} className={`${tb} text-[11px] font-bold px-2.5 gap-1`} title="Fit the whole chart"><Maximize2 size={12} /> Fit</button>
            <button onClick={() => canvas.current?.zoomIn()} className={`${tb} w-8`} title="Zoom in"><Plus size={14} /></button>
          </div>
        )}
      </div>

      {mode === "factory" ? (
        <div className="flex-1 min-h-0 mx-2 md:mx-3 mb-2 md:mb-3 rounded-2xl border border-white/10 overflow-hidden">
          {wfErr && <div className="m-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">Could not load the organization. Reload to try again.</div>}
          {!wfErr && !t && <div className="text-center text-slate-500 text-sm py-10">Loading…</div>}
          {t && <OrgChartPastel ref={canvas} t={t} focus={focus} side={side} showAll={showAll} open={openSet} shut={shutSet} onToggle={onTeam} byNo={byNo} isHit={isHit} q={s} statusOf={statusOn} dark={darkCanvas}
            onPerson={(p) => setDrawer(p)} onQuick={onQuick}
            footer={(k) => <><b>{teamIds.length}</b> people <span className="rounded-full border border-emerald-400/50 bg-emerald-500/10 text-emerald-600 px-1.5">Present {counts.present || 0}</span><span className="rounded-full border border-amber-400/50 bg-amber-500/10 text-amber-600 px-1.5">On leave {counts.leave || 0}</span><span className="rounded-full border border-rose-400/50 bg-rose-500/10 text-rose-600 px-1.5">Absent {counts.absent || 0}</span><span className="opacity-60">· {Math.round(k * 100)}%</span></>} />} />}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-auto bg-slate-900 text-slate-200 px-3 md:px-5 py-3">
          {mode === "small" && <Committees people={people} onPerson={(p) => setDrawer(byNo.get(p.no) || p)} />}
          {mode === "yai" && <YaiOrganization />}
          {mode === "sewing" && <SewingQualityRoles />}
          {error && (mode === "mgmt" || mode === "dept") && <div className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 px-3 py-2 text-sm">{error}</div>}
          {mode === "dept" && tree.length > 0 && (
            <div>
              {gm && <div className="rounded-xl border-2 border-amber-400 bg-slate-800/60 px-3 py-2 mb-2 inline-flex items-center gap-3"><RoleIcon level="gm" size={18} /><button onClick={() => onPerson(gm.emp_no)} className="font-black text-white hover:underline">{gm.title}</button><span className="text-[11px] text-slate-400">{gm.emp_no} · {num(mgmt.team)} people · {num(mgmt.direct)} direct</span></div>}
              <div className="grid gap-3 xl:grid-cols-2 items-start">
                {tree.map((g) => <div key={g.id}><Box node={g} depth={0} open={open} toggle={toggle} showPeople={showPeople} togglePeople={togglePeople} onPerson={onPerson} group={g.id} parentLabel="" /></div>)}
              </div>
            </div>
          )}
          {mode === "mgmt" && mgmt && <OrgTree mgmt={mgmt} onPerson={onPerson} open={mopen} setOpen={setMopen} />}
          {!data && (mode === "mgmt" || mode === "dept") && <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">{loading ? "Loading the organization…" : ""}</div>}
          {(mode === "mgmt" || mode === "dept") && <p className="mt-3 text-[10px] text-slate-500">{d.as_of ? `As of ${String(d.as_of).replace("T", " ").slice(0, 16)} · ` : ""}simulated factory — employee numbers and roles only, no real person</p>}
        </div>
      )}
      {createPortal(<>
        <PersonPopup pop={pop} onClose={() => setPop(null)} statusOf={(p) => statusOn(p)} onOpen={onQuick} />
        {drawer && <EmployeeDrawer person={drawer} onClose={() => setDrawer(null)} />}
      </>, document.body)}
      <button onClick={openPa} className="absolute bottom-5 right-5 z-[45] h-12 pl-3 pr-4 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-2xl hover:scale-105 transition flex items-center gap-2" title="Open the HR PA" aria-label="Open the HR PA"><MessageCircle className="w-6 h-6" /><span className="font-bold text-sm whitespace-nowrap">HR PA</span></button>
    </div>
  );
};

export default OrgChart;
