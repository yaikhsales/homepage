/* YHR → My Team (Gamini 2026-12-16/17): the signed-in user's own team as an org chart, laid out by
 * the same engine as mac.tl's Organization chart (./org-tree.js, ported from yai-cloud OrgTree.jsx):
 * level bands with a sticky left rail, tidy tree (boss centred over reports), leaf people stacked as
 * small cards, rounded bus connectors, Administration | Operations split under the GM, department
 * chips that focus a branch, zoom − / Fit / +. ONE slim toolbar row (no title row, no big unit block)
 * so the chart shows down to Supervisory on the first laptop screen with the PA open. Full cards:
 * initials, name, title, department, today's status and Payslip · Profile · Leave; small cards open
 * the same actions. The team leave calendar sits below the chart (collapsible).
 * Demo has no login: "Viewing as" picks the team (HR by default). Fake demo people only
 * (/api/workforce-master) with Payroll's department + team (/api/hr-benefit-people); leave from /api/hr-leave.
 * The chart itself is ./org-chart-kit.js — shared with HR → Organization chart. No in-page back / camera / report buttons.
 */
import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarX2, X, Search, Minus, Plus, Maximize2, ChevronDown, ChevronUp, Users, SlidersHorizontal } from "lucide-react";
import { buildTree, subtree } from "./org-tree";
import { useWorkforce, useMonthLeave, toUnit, rankOf, titleOf, today, OrgCanvas, PersonPopup, CHIP, LABEL } from "./org-chart-kit";
import { NAV_BOTTOM } from "../components/ScreenTop";

const UNIT = "TEST FACTORY · HQ";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function MyTeam() {
  const navigate = useNavigate();
  const { people, depts, err } = useWorkforce();
  const lv = useMonthLeave();
  const { ym, days, leaveOf, leaveOn, offDay, statusOn } = lv;
  const [view, setView] = useState("my"); // my | all | dept:<name> | line:<team>
  const [q, setQ] = useState("");
  const [foldPref, setFoldPref] = useState(null);
  const [calOpen, setCalOpen] = useState(true);
  const [pop, setPop] = useState(null);
  const canvas = useRef(null);
  const calRef = useRef(null);

  const unit = useMemo(() => toUnit(people, depts), [people, depts]);
  const t = useMemo(() => (unit.people.length ? buildTree(unit) : null), [unit]);
  const lineTeams = useMemo(() => [...new Set(people.filter((p) => p.dept === "Sewing" && p.team).map((p) => p.team))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [people]);
  const chips = useMemo(() => unit.depts.filter((d) => d.headId && t && d.headId !== t.root), [unit, t]);
  const focus = useMemo(() => {
    if (!t || view === "all") return null;
    if (view === "my") return unit.depts.find((d) => d.id === "HR")?.headId || null;
    if (view.startsWith("dept:")) return unit.depts.find((d) => d.id === view.slice(5))?.headId || null;
    const line = view.slice(5);
    return unit.people.filter((p) => p.line === line && p.deptId === "Sewing").sort((a, b) => rankOf(a.title) - rankOf(b.title))[0]?.id || null;
  }, [t, view, unit]);
  const teamIds = useMemo(() => (t ? (focus ? subtree(t, focus) : [...t.byId.keys()]) : []), [t, focus]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const members = useMemo(() => teamIds.map((id) => byNo.get(id)).filter(Boolean), [teamIds, byNo]);
  const leafCount = useMemo(() => teamIds.filter((id) => ["staff", "worker"].includes(t?.byId.get(id)?.level)).length, [teamIds, t]);
  const s = q.trim().toLowerCase();
  const isHit = (p) => !!s && [p.name_en, p.name_kh, p.no, titleOf(p), p.dept, p.team].some((x) => String(x || "").toLowerCase().includes(s));
  const fold = !s && (foldPref ?? leafCount > 40);
  const pick = (v) => { setView(v); setFoldPref(null); };
  const onOpen = (kind, p) => (kind === "leave" ? navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`) : setPop({ kind, person: p }));

  const counts = members.reduce((c, p) => { const st = statusOn(p); c[st] = (c[st] || 0) + 1; return c; }, {});
  const chipCls = (on) => `shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`;
  const tb = "p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50";
  const calMembers = members.length > 40 ? members.filter((p) => leaveOf(p.no).length) : members;
  const leave = lv;

  const [filtersOpen, setFiltersOpen] = useState(false);
  return (
    <div className="yai-pa-popup fixed left-0 right-0 bottom-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden" style={{ top: NAV_BOTTOM }}>
      {/* ONE slim toolbar row (phone: search + Filters, then zoom; the rest opens under Filters) */}
      <div className="md:h-11 px-3 py-1.5 md:py-0 border-b border-slate-100 bg-white shrink-0 flex flex-wrap md:flex-nowrap items-center gap-2">
        <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 flex-1 md:flex-none md:w-48 shrink-0 min-w-0">
          <Search size={14} className="text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person or job title…" className="w-full bg-transparent text-xs outline-none" />
          {q && <button onClick={() => setQ("")} className="text-slate-400" aria-label="Clear search"><X size={12} /></button>}
        </label>
        <button onClick={() => setFiltersOpen((v) => !v)} className={`md:hidden shrink-0 h-10 rounded-lg border px-3 text-xs font-bold flex items-center gap-1.5 ${filtersOpen ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`} aria-expanded={filtersOpen}><SlidersHorizontal size={14} /> Filters</button>
        <select className={`${filtersOpen ? "" : "max-md:hidden"} shrink-0 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold text-slate-600 w-32 max-md:flex-1`} title="Unit / branch" defaultValue={UNIT}><option>{UNIT}</option></select>
        <select value={view} onChange={(e) => pick(e.target.value)} className={`${filtersOpen ? "" : "max-md:hidden"} shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-1.5 py-1 text-xs font-bold text-indigo-700 w-36 max-md:flex-1`} title="Viewing as (demo: whose team)">
          <option value="my">My team · HR</option>
          <option value="all">Whole company</option>
          {chips.map((d) => <option key={d.id} value={`dept:${d.id}`}>{d.name}</option>)}
          {lineTeams.map((l) => <option key={l} value={`line:${l}`}>Sewing · {l}</option>)}
        </select>
        <div className={`${filtersOpen ? "max-md:basis-full" : "max-md:hidden"} flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]`}>
          <button onClick={() => pick("all")} className={chipCls(view === "all")}>Whole company</button>
          {chips.map((d) => <button key={d.id} onClick={() => pick(`dept:${d.id}`)} className={chipCls(view === `dept:${d.id}` || (view === "my" && d.id === "HR"))}>{d.name}</button>)}
        </div>
        <div className="shrink-0 flex items-center gap-1 max-md:basis-full max-md:justify-end">
          {leafCount > 0 && <button onClick={() => setFoldPref(!fold)} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1 ${fold ? "" : "bg-indigo-50 text-indigo-700 border-indigo-200"}`} title="Fold or show staff and workers"><Users size={12} /> {fold ? `Show ${leafCount} staff` : "Fold staff"}</button>}
          <button onClick={() => canvas.current?.zoomOut()} className={tb} title="Zoom out"><Minus size={14} /></button>
          <button onClick={() => canvas.current?.fit()} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1`} title="Fit to width"><Maximize2 size={12} /> Fit</button>
          <button onClick={() => canvas.current?.zoomIn()} className={tb} title="Zoom in"><Plus size={14} /></button>
          <button onClick={() => { setCalOpen(true); setTimeout(() => calRef.current?.scrollIntoView({ behavior: "smooth" }), 50); }} className={`${tb} text-[11px] font-bold px-2 flex items-center gap-1`} title="Team leave calendar"><CalendarX2 size={12} /> Leave</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
        {err && <div className="m-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Could not load the team. Reload to try again.</div>}
        {!err && !t && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {t && (
          <>
            <OrgCanvas ref={canvas} t={t} focus={focus} fold={fold} byNo={byNo} isHit={isHit} q={s} statusOf={(p) => statusOn(p)} onOpen={onOpen} onUnfold={() => setFoldPref(false)}
              badge={(k) => <><b className="text-slate-700">{members.length}</b> people {["present", "leave", "absent"].map((st) => <span key={st} className={`rounded-full border px-1.5 ${CHIP[st]}`}>{LABEL[st]} {counts[st] || 0}</span>)}<span>· {Math.round(k * 100)}%</span></>} />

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

      <PersonPopup pop={pop} onClose={() => setPop(null)} statusOf={(p) => statusOn(p)} onOpen={onOpen} />
    </div>
  );
}
