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
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, ExternalLink, Users, LayoutGrid, Search, X, Minus, Plus, Maximize2, SlidersHorizontal } from "lucide-react";
import { NAV_BOTTOM } from "../components/ScreenTop";
import { post, num, GROUP, Person, RoleIcon, Chip } from "./hr";
import { HrViewSelect } from "./hr-bar";
import { buildTree, subtree } from "../yhr/org-tree";
import { useWorkforce, useMonthLeave, toUnit, titleOf, OrgCanvas, PersonPopup, CHIP, LABEL } from "../yhr/org-chart-kit";
import OrgTree, { defaultOpen } from "./OrgTree";
import SewingQualityRoles from "./SewingQualityRoles";
import YaiOrganization from "./YaiOrganization";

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

const ORGS = [["factory", "TEST FACTORY · HQ"], ["yai", "YAIKH organization"], ["sewing", "Sewing quality roles"], ["mgmt", "Simulated factory (M1)"], ["dept", "Simulated departments (M1)"]];

const OrgChart = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("factory");
  // ---- TEST FACTORY · HQ: the shared mac.tl-style chart ----
  const { people, depts, err: wfErr } = useWorkforce();
  const { statusOn } = useMonthLeave();
  const [view, setView] = useState("all"); // all | dept:<name>
  const [q, setQ] = useState("");
  const [foldPref, setFoldPref] = useState(null);
  const [pop, setPop] = useState(null);
  const canvas = useRef(null);
  const unit = useMemo(() => toUnit(people, depts), [people, depts]);
  const t = useMemo(() => (unit.people.length ? buildTree(unit) : null), [unit]);
  const chips = useMemo(() => unit.depts.filter((x) => x.headId && t && x.headId !== t.root), [unit, t]);
  const focus = useMemo(() => (t && view.startsWith("dept:") ? unit.depts.find((x) => x.id === view.slice(5))?.headId || null : null), [t, view, unit]);
  const teamIds = useMemo(() => (t ? (focus ? subtree(t, focus) : [...t.byId.keys()]) : []), [t, focus]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const leafCount = useMemo(() => teamIds.filter((id) => ["staff", "worker"].includes(t?.byId.get(id)?.level)).length, [teamIds, t]);
  const s = q.trim().toLowerCase();
  const isHit = (p) => !!s && [p.name_en, p.name_kh, p.no, titleOf(p), p.dept, p.team].some((x) => String(x || "").toLowerCase().includes(s));
  const fold = !s && (foldPref ?? leafCount > 40);
  const pick = (v) => { setView(v); setFoldPref(null); };
  const onOpen = (kind, p) => (kind === "leave" ? navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`) : setPop({ kind, person: p }));
  const counts = teamIds.reduce((c, id) => { const p = byNo.get(id); if (p) { const st = statusOn(p); c[st] = (c[st] || 0) + 1; } return c; }, {});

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
  const chipCls = (on) => `shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`;
  const tb = "p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50";
  const small = "shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 whitespace-nowrap";

  return (
    <div className="yai-pa-popup fixed left-0 right-0 bottom-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden" style={{ top: NAV_BOTTOM }}>
      {/* ONE slim toolbar row (phone: view · search · Filters, then zoom; the rest opens under Filters) */}
      <div className="md:h-11 px-3 py-1.5 md:py-0 border-b border-slate-100 bg-white shrink-0 flex flex-wrap md:flex-nowrap items-center gap-2">
        <HrViewSelect current="org-chart-master" />
        {mode === "factory" && (
          <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 flex-1 md:flex-none md:w-44 shrink-0 min-w-0">
            <Search size={14} className="text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person or job title…" className="w-full bg-transparent text-xs outline-none" />
            {q && <button onClick={() => setQ("")} className="text-slate-400" aria-label="Clear search"><X size={12} /></button>}
          </label>
        )}
        <button onClick={() => setFiltersOpen((v) => !v)} className={`md:hidden shrink-0 h-10 rounded-lg border px-3 text-xs font-bold flex items-center gap-1.5 ${filtersOpen ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`} aria-expanded={filtersOpen}><SlidersHorizontal size={14} /> Filters</button>
        <select value={mode} onChange={(e) => setMode(e.target.value)} className={`${filtersOpen ? "max-md:basis-full" : "max-md:hidden"} shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-1.5 py-1 text-xs font-bold text-indigo-700 w-40`} title="Organization">
          {ORGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <div className={`${filtersOpen ? "max-md:basis-full" : "max-md:hidden"} flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]`}>
          {mode === "factory" && <>
            <button onClick={() => pick("all")} className={chipCls(view === "all")}>Whole company</button>
            {chips.map((x) => <button key={x.id} onClick={() => pick(`dept:${x.id}`)} className={chipCls(view === `dept:${x.id}`)}>{x.name}</button>)}
          </>}
          {mode === "dept" && <>
            <button onClick={() => setOpen(new Set(collect(tree, ["group", "department", "section"])))} className={small}>expand all</button>
            <button onClick={() => setOpen(new Set(collect(tree, ["group"])))} className={small}>departments only</button>
            <button onClick={() => { setOpen(new Set()); setShowPeople(new Set()); }} className={small}>collapse all</button>
          </>}
          {(mode === "mgmt" || mode === "dept") && <button onClick={() => navigate("/dashboard/hr/sections")} className={`${small} inline-flex items-center gap-1 text-sky-700 border-sky-200`}><LayoutGrid size={12} />section-by-section chart</button>}
          {(mode === "mgmt" || mode === "dept") && (d.summary || []).map((x) => <span key={x.label} className="shrink-0 text-[11px] text-slate-500 whitespace-nowrap">{x.label} <b className="text-slate-800 tabular-nums">{num(x.value)}</b></span>)}
        </div>
        {mode === "factory" && (
          <div className="shrink-0 flex items-center gap-1 max-md:basis-full max-md:justify-end">
            {leafCount > 0 && <button onClick={() => setFoldPref(!fold)} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1 ${fold ? "" : "bg-indigo-50 text-indigo-700 border-indigo-200"}`} title="Fold or show staff and workers"><Users size={12} /> {fold ? `Show ${leafCount} staff` : "Fold staff"}</button>}
            <button onClick={() => canvas.current?.zoomOut()} className={tb} title="Zoom out"><Minus size={14} /></button>
            <button onClick={() => canvas.current?.fit()} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1`} title="Fit to width"><Maximize2 size={12} /> Fit</button>
            <button onClick={() => canvas.current?.zoomIn()} className={tb} title="Zoom in"><Plus size={14} /></button>
          </div>
        )}
      </div>

      {mode === "factory" ? (
        <div className="flex-1 min-h-0 bg-slate-50">
          {wfErr && <div className="m-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Could not load the organization. Reload to try again.</div>}
          {!wfErr && !t && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
          {t && <OrgCanvas ref={canvas} t={t} focus={focus} fold={fold} byNo={byNo} isHit={isHit} q={s} statusOf={(p) => statusOn(p)} onOpen={onOpen} onUnfold={() => setFoldPref(false)} height="100%"
            badge={(k) => <><b className="text-slate-700">{teamIds.length}</b> people {["present", "leave", "absent"].map((st) => <span key={st} className={`rounded-full border px-1.5 ${CHIP[st]}`}>{LABEL[st]} {counts[st] || 0}</span>)}<span>· {Math.round(k * 100)}%</span></>} />}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-auto bg-slate-900 text-slate-200 px-3 md:px-5 py-3">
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
      <PersonPopup pop={pop} onClose={() => setPop(null)} statusOf={(p) => statusOn(p)} onOpen={onOpen} />
    </div>
  );
};

export default OrgChart;
