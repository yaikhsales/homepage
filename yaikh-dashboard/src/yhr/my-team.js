/* YHR → My Team (Gamini 2026-12-16/17): the signed-in user's own team as an org chart, laid out by
 * the same engine as mac.tl's Organization chart (./org-tree.js, ported from yai-cloud OrgTree.jsx):
 * level bands with a sticky left rail, tidy tree (boss centred over reports), leaf people stacked as
 * small cards, rounded bus connectors, Administration | Operations split under the GM, department
 * chips that focus a branch, zoom − / Fit / +. ONE slim toolbar row (no title row, no big unit block)
 * so the chart shows down to Supervisory on the first laptop screen with the PA open. Full cards:
 * initials, name, title, department, today's status and Payslip · Profile · Leave; small cards open
 * the same actions. The team leave calendar sits below the chart (collapsible).
 * Demo has no login: "Viewing as" picks the team (HR by default). Fake demo people only
 * (/api/workforce-master); leave from /api/hr-leave. No in-page back / camera / report buttons.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Receipt, UserRound, CalendarX2, X, Search, Minus, Plus, Maximize2, ChevronDown, ChevronUp } from "lucide-react";
import { buildTree, layout, subtree, BAND_NAME, BAND_KM, BAND_SHORT, BW, BH, SH, SG, SP, LEFT } from "./org-tree";
import { PayslipViewer } from "./payslip-viewer";
import { deptOf } from "../salary-bill/payroll-lines";
import { NAV_BOTTOM } from "../components/ScreenTop";

const MY = "my";
const ALL = "all";
const UNIT = "TEST FACTORY · HQ";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = () => new Date().toISOString().slice(0, 10);
const titleCase = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const COLORS = ["bg-indigo-500", "bg-emerald-500", "bg-sky-500", "bg-rose-500", "bg-amber-500", "bg-violet-500", "bg-teal-500", "bg-fuchsia-500"];
const colorOf = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const titleOf = (p) => (p.position && p.position !== "undefined" ? p.position : titleCase(p.skill_grade && p.skill_grade !== "undefined" ? p.skill_grade : "Staff"));

/** Department tag: the job title wins (HR Manager sits in "Management" on paper), then Payroll's mapping. */
function deptTag(p) {
  const t = String(p.position || "");
  if (/general manager|factory manager|director/i.test(t)) return "Management";
  if (/\bHR\b|payroll|recruit/i.test(t)) return "HR";
  if (/compliance/i.test(t)) return "Compliance";
  if (/\bIT\b/.test(t)) return "IT";
  if (/account|financ/i.test(t)) return "Accounting";
  if (/merchandis/i.test(t)) return "Merchandising";
  if (/planning/i.test(t)) return "Planning";
  if (/shipping/i.test(t)) return "Shipping";
  if (/quality|\bQC\b|\bQA\b/i.test(t)) return "Quality";
  if (/production/i.test(t)) return "Production";
  if (/cutting/i.test(t)) return "Cutting";
  if (/packing|finishing/i.test(t)) return "Packing & Finishing";
  if (/mechanic|maintenance/i.test(t)) return "Maintenance";
  return deptOf(p);
}
const isHr = (p) => deptTag(p) === "HR" || p.position === "Compliance Officer";
function rank(p) {
  const s = `${p.position || ""} ${p.skill_grade || ""}`;
  if (/general manager|director/i.test(s)) return 0;
  if (/manager/i.test(s)) return 1;
  if (/supervisor/i.test(s)) return 2;
  if (/leader|line_leader|team lead/i.test(s)) return 3;
  return 4;
}
const PRODUCTION = new Set(["Production", "Sewing", "Cutting", "Packing & Finishing", "Warehouse", "Maintenance", "Security"]);
const UNDER_PRODUCTION = new Set(["Sewing", "Cutting", "Packing & Finishing", "Warehouse", "Maintenance"]);
const LEVELS = ["gm", "management", "supervisory", "leader"];

/** Demo workforce → the mac.tl unit shape (people + departments with heads and parents). */
function toUnit(list) {
  const people = list.map((p) => {
    const d = deptTag(p), r = rank(p);
    return { id: p.no, name: p.name_en || p.no, title: titleOf(p), deptId: d, line: p.line || "", level: r < 4 ? LEVELS[r] : PRODUCTION.has(d) ? "worker" : "staff", src: p };
  });
  const names = [...new Set(people.map((p) => p.deptId))];
  const deputy = (p) => (/assistant|asst|deputy|coordinator|junior/i.test(p.title) ? 1 : 0); // the manager heads, not the assistant
  const headOf = (d) => people.filter((p) => p.deptId === d).sort((a, b) => rank(a.src) - rank(b.src) || deputy(a) - deputy(b) || a.name.localeCompare(b.name))[0]?.id;
  const depts = names.map((d) => ({
    id: d, name: d, side: PRODUCTION.has(d) ? "production" : "admin", headId: headOf(d),
    parentId: d === "Management" ? null : UNDER_PRODUCTION.has(d) && names.includes("Production") ? "Production" : names.includes("Management") ? "Management" : null,
  })).sort((a, b) => (a.side === b.side ? 0 : a.side === "admin" ? -1 : 1) || a.name.localeCompare(b.name));
  return { people, depts };
}

function normLeave(x) {
  const emp = x.employee_no || x.emp_no || x.no;
  const from = String(x.from || x.start_date || x.start || x.date || "").slice(0, 10);
  const to = String(x.to || x.end_date || x.end || from).slice(0, 10);
  const status = String(x.status || "approved").toLowerCase();
  if (!emp || !from || /reject|cancel/.test(status)) return null;
  return { emp, from, to, type: titleCase(x.type || x.leave_type || "Leave"), status, pending: /pending/.test(status), half: x.half_day || null, absent: /absent|awol/i.test(x.type || x.leave_type || "") };
}

export default function MyTeam() {
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [err, setErr] = useState(false);
  const [view, setView] = useState("my"); // my | all | dept:<name> | line:<line>
  const [q, setQ] = useState("");
  const [scale, setScale] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [wrapW, setWrapW] = useState(0);
  const [calOpen, setCalOpen] = useState(true);
  const [leave, setLeave] = useState({ state: "loading", items: [], holidays: [] });
  const [pop, setPop] = useState(null);
  const wrap = useRef(null);
  const drag = useRef(null);
  const calRef = useRef(null);
  const ym = today().slice(0, 7);
  const days = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();

  useEffect(() => {
    fetch("/api/workforce-master?status=active")
      .then((r) => r.json())
      .then((j) => { if (!j?.ok) throw new Error(); setPeople((j.items || []).filter((p) => p.status === "active" || p.status === "leave")); })
      .catch(() => setErr(true));
    fetch(`/api/hr-leave?from=${ym}-01&to=${ym}-${String(days).padStart(2, "0")}&status=approved,pending_supervisor,pending_hr`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setLeave({ state: j?.ok === false ? "missing" : "ok", items: (j.items || []).map(normLeave).filter(Boolean), holidays: (j.holidays || []).map((h) => h.date) }))
      .catch(() => setLeave({ state: "missing", items: [], holidays: [] }));
  }, [ym, days]);

  const unit = useMemo(() => toUnit(people), [people]);
  const t = useMemo(() => (unit.people.length ? buildTree(unit) : null), [unit]);
  const lineTeams = useMemo(() => [...new Set(people.filter((p) => p.section === "Sewing" && p.line).map((p) => p.line))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [people]);
  const chips = useMemo(() => unit.depts.filter((d) => d.headId && t && d.headId !== t.root), [unit, t]);
  const focus = useMemo(() => {
    if (!t || view === "all") return null;
    if (view === "my") return unit.depts.find((d) => d.id === "HR")?.headId || null;
    if (view.startsWith("dept:")) return unit.depts.find((d) => d.id === view.slice(5))?.headId || null;
    const line = view.slice(5);
    return unit.people.filter((p) => p.line === line && p.deptId === "Sewing").sort((a, b) => rank(a.src) - rank(b.src))[0]?.id || null;
  }, [t, view, unit]);
  const L = useMemo(() => (t ? layout(t, focus) : null), [t, focus]);
  const teamIds = useMemo(() => (t ? (focus ? subtree(t, focus) : [...t.byId.keys()]) : []), [t, focus]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const members = useMemo(() => teamIds.map((id) => byNo.get(id)).filter(Boolean), [teamIds, byNo]);
  const s = q.trim().toLowerCase();
  const hit = (p) => !!s && [p.name_en, p.name_kh, p.no, titleOf(p), deptTag(p), p.line].some((x) => String(x || "").toLowerCase().includes(s));

  // Fit to width — a branch opens readable (≥ 60 %), the whole company shows its shape (≥ 30 %), like mac.tl.
  const fitTo = (min, both) => {
    const w = wrap.current; if (!w || !L) return 1;
    let k = (w.clientWidth - 8) / L.W; if (both) k = Math.min(k, (w.clientHeight - 8) / L.H);
    return Math.round(Math.max(min, Math.min(1, k)) * 100) / 100;
  };
  useLayoutEffect(() => { setScale(fitTo(focus ? 0.6 : 0.3)); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    const ro = new ResizeObserver(() => setWrapW(w.clientWidth));
    ro.observe(w); setWrapW(w.clientWidth);
    return () => ro.disconnect();
  }, [L]);
  useLayoutEffect(() => {
    const w = wrap.current; if (!w || !L || !scale) return;
    const first = s && L.all.find((n) => (n.kind === "box" && hit(byNo.get(n.id) || {})) || (n.kind === "stack" && n.ids.some((id) => hit(byNo.get(id) || {}))));
    const c = first || L.all[0];
    const pad = Math.max(0, 104 - LEFT * scale, (w.clientWidth - L.W * scale) / 2);
    w.scrollLeft = Math.max(0, c.cx * scale + pad - w.clientWidth / 2);
    w.scrollTop = first ? Math.max(0, first.y * scale - 60) : 0;
  }, [scale, L, s]); // eslint-disable-line react-hooks/exhaustive-deps

  const leaveOf = (no) => leave.items.filter((l) => l.emp === no);
  const offDay = (d) => new Date(`${d}T00:00:00`).getDay() === 0 || leave.holidays.includes(d);
  const leaveOn = (p, d) => (offDay(d) ? null : leaveOf(p.no).find((l) => l.from <= d && d <= l.to));
  const statusOn = (p, d) => {
    const h = leaveOn(p, d);
    if (h) return h.absent ? "absent" : "leave";
    if (d === today() && p.status === "leave") return "leave";
    return "present";
  };
  const CHIP = { present: "bg-emerald-50 text-emerald-700 border-emerald-200", leave: "bg-amber-50 text-amber-700 border-amber-200", absent: "bg-rose-50 text-rose-700 border-rose-200" };
  const DOT = { present: "bg-emerald-500", leave: "bg-amber-400", absent: "bg-rose-500" };
  const LABEL = { present: "Present", leave: "On leave", absent: "Absent" };
  const counts = members.reduce((c, p) => { const st = statusOn(p, today()); c[st] = (c[st] || 0) + 1; return c; }, {});
  const chipCls = (on) => `shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`;
  const tb = "p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50";
  const calMembers = members.length > 40 ? members.filter((p) => leaveOf(p.no).length) : members;
  const headedName = (id) => t?.headed.get(id)?.name;

  const down = (e) => { if (e.target.closest("button")) return; drag.current = { x: e.clientX, y: e.clientY, l: wrap.current.scrollLeft, t: wrap.current.scrollTop }; };
  const move = (e) => { const d = drag.current; if (!d) return; wrap.current.scrollLeft = d.l - (e.clientX - d.x); wrap.current.scrollTop = d.t - (e.clientY - d.y); };
  const up = () => { drag.current = null; };

  const Actions = ({ p, small }) => {
    const b = `flex-1 flex items-center justify-center gap-0.5 rounded border font-bold ${small ? "py-1.5 text-xs" : "py-0.5 text-[10px]"}`;
    return (
      <div className="flex gap-1">
        <button onClick={() => setPop({ kind: "payslip", person: p })} className={`${b} border-indigo-200 text-indigo-700 hover:bg-indigo-50`}><Receipt size={small ? 13 : 11} /> Payslip</button>
        <button onClick={() => setPop({ kind: "profile", person: p })} className={`${b} border-slate-200 text-slate-600 hover:bg-slate-50`}><UserRound size={small ? 13 : 11} /> Profile</button>
        <button onClick={() => navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`)} className={`${b} border-amber-200 text-amber-700 hover:bg-amber-50`}><CalendarX2 size={small ? 13 : 11} /> Leave</button>
      </div>
    );
  };
  const Full = ({ id }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = statusOn(p, today());
    return (
      <div className={`h-full rounded-xl border bg-white p-2 shadow-sm flex flex-col gap-1 ${hit(p) ? "border-amber-400 ring-2 ring-amber-300" : "border-slate-200"}`} title={`${p.name_en} · ${titleOf(p)}`}>
        <div className="flex items-start gap-2">
          <div className={`w-11 h-11 shrink-0 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black`}>{initials(p.name_en)}</div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[13px] leading-tight text-slate-800 truncate">{p.name_en}</div>
            <div className="text-[11px] leading-tight text-slate-500 line-clamp-2">{titleOf(p)}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{headedName(id) || deptTag(p)}{p.line ? ` · ${p.line}` : ""}</span>
          <span className={`shrink-0 rounded-full border px-1.5 text-[10px] font-bold ${CHIP[st]}`}>{LABEL[st]}</span>
        </div>
        <div className="mt-auto"><Actions p={p} /></div>
      </div>
    );
  };
  const Small = ({ id }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = statusOn(p, today());
    return (
      <button onClick={() => setPop({ kind: "person", person: p })} style={{ height: SH }} className={`w-full rounded-lg border bg-white px-1.5 flex items-center gap-1.5 text-left hover:bg-slate-50 ${hit(p) ? "border-amber-400 ring-2 ring-amber-300" : "border-slate-200"}`} title={`${p.name_en} · ${titleOf(p)} — Payslip · Profile · Leave`}>
        <span className={`w-7 h-7 shrink-0 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black text-[10px]`}>{initials(p.name_en)}</span>
        <span className="min-w-0 flex-1"><b className="block text-[11px] leading-tight text-slate-800 truncate">{p.name_en}</b><span className="block text-[10px] leading-tight text-slate-500 truncate">{titleOf(p)}{p.line ? ` · ${p.line}` : ""}</span></span>
        <i className={`w-2 h-2 shrink-0 rounded-full ${DOT[st]}`} title={LABEL[st]} />
      </button>
    );
  };
  const k = scale || 1;
  // Keep cards clear of the 104px rail, and centre a chart narrower than the view.
  const padL = L ? Math.max(0, 104 - LEFT * k, (wrapW - L.W * k) / 2) : 0;

  return (
    <div className="yai-pa-popup fixed left-0 right-0 bottom-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden" style={{ top: NAV_BOTTOM }}>
      {/* ONE slim toolbar row */}
      <div className="h-11 px-3 border-b border-slate-100 bg-white shrink-0 flex items-center gap-2">
        <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 w-48 shrink-0">
          <Search size={14} className="text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person or job title…" className="w-full bg-transparent text-xs outline-none" />
          {q && <button onClick={() => setQ("")} className="text-slate-400" aria-label="Clear search"><X size={12} /></button>}
        </label>
        <select className="shrink-0 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold text-slate-600 w-32" title="Unit / branch" defaultValue={UNIT}><option>{UNIT}</option></select>
        <select value={view} onChange={(e) => setView(e.target.value)} className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-1.5 py-1 text-xs font-bold text-indigo-700 w-36" title="Viewing as (demo: whose team)">
          <option value="my">My team · HR</option>
          <option value="all">Whole company</option>
          {chips.map((d) => <option key={d.id} value={`dept:${d.id}`}>{d.name}</option>)}
          {lineTeams.map((l) => <option key={l} value={`line:${l}`}>Sewing · {l}</option>)}
        </select>
        <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
          <button onClick={() => setView("all")} className={chipCls(view === "all")}>Whole company</button>
          {chips.map((d) => <button key={d.id} onClick={() => setView(`dept:${d.id}`)} className={chipCls(view === `dept:${d.id}` || (view === "my" && d.id === "HR"))}>{d.name}</button>)}
        </div>
        <div className="shrink-0 flex items-center gap-1">
          <button onClick={() => setScale((x) => Math.max(0.15, +((x || 1) - 0.1).toFixed(2)))} className={tb} title="Zoom out"><Minus size={14} /></button>
          <button onClick={() => setScale(fitTo(focus ? 0.6 : 0.3))} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1`} title="Fit to width"><Maximize2 size={12} /> Fit</button>
          <button onClick={() => setScale((x) => Math.min(1.4, +((x || 1) + 0.1).toFixed(2)))} className={tb} title="Zoom in"><Plus size={14} /></button>
          <button onClick={() => { setCalOpen(true); setTimeout(() => calRef.current?.scrollIntoView({ behavior: "smooth" }), 50); }} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1`} title="Team leave calendar"><CalendarX2 size={12} /> Leave</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
        {err && <div className="m-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Could not load the team. Reload to try again.</div>}
        {!err && !L && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {L && (
          <>
            <div className="relative" style={{ height: "calc(100vh - 150px)", minHeight: 360 }}>
              {/* sticky left rail with the level names */}
              <div className="absolute left-0 top-0 bottom-0 z-20 overflow-hidden pointer-events-none" style={{ width: 104 }}>
                {L.bands.map((b) => (
                  <div key={b.level} className="absolute left-0 right-0 flex flex-col justify-center px-2 border-r border-b border-slate-200 bg-white" style={{ top: b.y0 * k - scrollTop, height: (b.y1 - b.y0) * k }}>
                    <div className="text-[9px] font-black uppercase tracking-wider text-slate-500 leading-tight">{k < 0.45 ? BAND_SHORT[b.level] : BAND_NAME[b.level]}</div>
                    <div className="text-[9px] text-slate-400 leading-tight">{BAND_KM[b.level]}</div>
                  </div>
                ))}
              </div>
              <div className="absolute top-1 right-3 z-20 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 bg-white/90 rounded-full px-2 py-0.5 border border-slate-200">
                <b className="text-slate-700">{members.length}</b> people
                {["present", "leave", "absent"].map((st) => <span key={st} className={`rounded-full border px-1.5 ${CHIP[st]}`}>{LABEL[st]} {counts[st] || 0}</span>)}
                <span>· {Math.round(k * 100)}%</span>
              </div>
              <div ref={wrap} className="absolute inset-0 overflow-auto cursor-grab active:cursor-grabbing" onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
                <div style={{ width: L.W * k, height: L.H * k, position: "relative", marginLeft: padL }}>
                  <div className="absolute left-0 top-0 origin-top-left" style={{ width: L.W, height: L.H, transform: `scale(${k})` }}>
                    {L.bands.map((b, i) => <div key={b.level} className={`absolute left-0 right-0 ${i % 2 ? "bg-white" : "bg-slate-100/70"}`} style={{ top: b.y0, height: b.y1 - b.y0 }} />)}
                    <svg className="absolute left-0 top-0 pointer-events-none" width={L.W} height={L.H}>
                      <path d={L.links} fill="none" stroke="#94a3b8" strokeWidth={1.5} />
                      {L.split && <line x1={L.split.x} x2={L.split.x} y1={L.split.y} y2={L.H} stroke="#94a3b8" strokeDasharray="6 6" />}
                    </svg>
                    {L.split && <>
                      <span className="absolute text-center text-[11px] font-black uppercase tracking-wider text-indigo-500" style={{ left: L.split.admin[0], width: L.split.admin[1] - L.split.admin[0], top: L.split.y }}>Administration</span>
                      <span className="absolute text-center text-[11px] font-black uppercase tracking-wider text-emerald-600" style={{ left: L.split.ops[0], width: L.split.ops[1] - L.split.ops[0], top: L.split.y }}>Operations</span>
                    </>}
                    {L.all.map((n, i) => {
                      const pos = { left: n.x, top: n.y, width: n.bw, position: "absolute" };
                      if (n.kind === "group") return <div key="gms" className="flex gap-2" style={pos}>{n.ids.map((id) => <div key={id} style={{ width: BW, height: BH }}><Full id={id} /></div>)}</div>;
                      if (n.kind === "stack") return <div key={`s${i}`} className="rounded-xl bg-slate-200/50 flex flex-col" style={{ ...pos, padding: SP, gap: SG }}>{n.ids.map((id) => <Small key={id} id={id} />)}</div>;
                      return <div key={n.id} style={{ ...pos, height: BH }}><Full id={n.id} /></div>;
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Team leave calendar — below the chart, collapsible */}
            <div ref={calRef} className="m-3 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <button onClick={() => setCalOpen((v) => !v)} className="w-full px-3 py-2 border-b border-slate-100 flex flex-wrap items-center gap-2 text-left">
                {calOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span className="font-bold text-sm">ប្រតិទិនច្បាប់ក្រុម · Team leave calendar — {MONTHS[Number(ym.slice(5, 7)) - 1]} {ym.slice(0, 4)}</span>
                {members.length > 40 && <span className="text-[11px] text-slate-500">(people with leave this month)</span>}
                <span className="ml-auto flex items-center gap-2 text-[11px] text-slate-500"><i className="inline-block w-3 h-3 rounded bg-amber-300" /> on leave <i className="inline-block w-3 h-3 rounded bg-amber-100 border border-amber-300" /> pending <i className="inline-block w-3 h-3 rounded bg-rose-400" /> absent <i className="inline-block w-3 h-3 rounded bg-slate-100 border border-slate-200" /> Sunday / holiday</span>
              </button>
              {calOpen && (
                <>
                  {leave.state === "missing" && <div className="px-3 py-1.5 text-[12px] bg-amber-50 text-amber-800 border-b border-amber-100">Leave data could not be loaded — everyone shows present.</div>}
                  <div className="overflow-x-auto">
                    <table className="text-[11px] border-collapse">
                      <thead>
                        <tr>
                          <th className="sticky left-0 bg-white text-left px-2 py-1 font-semibold text-slate-500 min-w-[150px]">Name</th>
                          {Array.from({ length: days }, (_, i) => {
                            const d = `${ym}-${String(i + 1).padStart(2, "0")}`;
                            return <th key={d} className={`w-6 text-center font-semibold ${d === today() ? "text-indigo-700" : offDay(d) ? "text-slate-300" : "text-slate-500"}`}>{i + 1}</th>;
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {calMembers.map((p) => (
                          <tr key={p.no} className="border-t border-slate-50">
                            <td className="sticky left-0 bg-white px-2 py-0.5 whitespace-nowrap font-semibold text-slate-700">{p.name_en}</td>
                            {Array.from({ length: days }, (_, i) => {
                              const d = `${ym}-${String(i + 1).padStart(2, "0")}`;
                              const hit = leaveOn(p, d);
                              const cls = hit ? (hit.absent ? "bg-rose-400" : hit.pending ? "bg-amber-100 border border-amber-300" : "bg-amber-300") : offDay(d) ? "bg-slate-100" : "";
                              return <td key={d} className={`p-0 ${d === today() ? "ring-1 ring-inset ring-indigo-300" : ""}`}><div className={`w-6 h-5 ${cls}`} title={hit ? `${p.name_en}: ${hit.type}${hit.half ? ` (${hit.half})` : ""} ${hit.from}${hit.to !== hit.from ? ` → ${hit.to}` : ""} · ${hit.status.replace(/_/g, " ")}` : undefined} /></td>;
                            })}
                          </tr>
                        ))}
                        {!calMembers.length && <tr><td className="px-3 py-3 text-slate-400" colSpan={days + 1}>No leave this month.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
            <div className="pb-3 text-[11px] text-slate-400 text-center">Demo people (fake names). On the real system My Team is the signed-in user's own team.</div>
          </>
        )}
      </div>

      {pop && (
        <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={() => setPop(null)}>
          <div className={`bg-white rounded-2xl w-full ${pop.kind === "payslip" ? "max-w-[860px] max-h-[94vh]" : "max-w-md"} flex flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
              <div className="font-black uppercase tracking-tight">{pop.kind === "payslip" ? "Payslip" : pop.kind === "profile" ? "Profile" : "Person"}</div>
              <div className="text-xs text-slate-400 truncate">{pop.person.name_en} · {pop.person.no}</div>
              <button onClick={() => setPop(null)} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
            </div>
            {pop.kind === "payslip" && <PayslipViewer key={pop.person.no} person={pop.person} />}
            {pop.kind === "person" && (
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full ${colorOf(pop.person.no)} text-white flex items-center justify-center font-black`}>{initials(pop.person.name_en)}</div>
                  <div><div className="font-bold">{pop.person.name_en}</div><div className="text-xs text-slate-500">{titleOf(pop.person)} · {deptTag(pop.person)}{pop.person.line ? ` · ${pop.person.line}` : ""}</div></div>
                  <span className={`ml-auto rounded-full border px-2 py-0.5 text-xs font-bold ${CHIP[statusOn(pop.person, today())]}`}>{LABEL[statusOn(pop.person, today())]}</span>
                </div>
                <Actions p={pop.person} small />
              </div>
            )}
            {pop.kind === "profile" && (
              <div className="p-4 grid grid-cols-2 gap-3 text-sm">
                {[["ឈ្មោះ", "Name", pop.person.name_en], ["ឈ្មោះខ្មែរ", "Khmer name", pop.person.name_kh], ["អត្តលេខ", "Employee ID", pop.person.no], ["មុខតំណែង", "Position", titleOf(pop.person)],
                  ["ផ្នែក", "Department", deptTag(pop.person)], ["ខ្សែ", "Line", pop.person.line], ["ថ្ងៃចូលធ្វើការ", "Start date", pop.person.hire_date], ["ភេទ", "Sex", pop.person.sex],
                  ["សញ្ជាតិ", "Nationality", pop.person.nationality], ["ប.ស.ស", "NSSF no.", pop.person.nssf_no], ["កិច្ចសន្យា", "Contract", pop.person.contract_type && pop.person.contract_type !== "undefined" ? titleCase(pop.person.contract_type) : ""]].map(([km, en, v]) => (
                  <div key={en}><div className="text-[11px] text-slate-500 leading-tight">{km}</div><div className="text-[12px] text-slate-600">{en}</div><div className="font-bold text-slate-800">{v || "—"}</div></div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
