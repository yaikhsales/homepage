/* Shared org chart kit (Gamini 2026-12-17) — used by YHR → My Team and HR → Organization chart so both
 * draw the same mac.tl-style chart from the same people as Payroll and Benefits:
 *  - useWorkforce(): /api/workforce-master (fake demo people) + /api/hr-benefit-people (department + team,
 *    exactly as Benefits Direct / Indirect and Payroll show them).
 *  - toUnit(): people → the mac.tl unit shape for ./org-tree.js (departments, heads, parents, levels).
 *  - useMonthLeave(): /api/hr-leave for today's status chips.
 *  - <OrgCanvas>: level bands + sticky rail, tidy tree, links, Admin | Operations split, readable cards with
 *    Payslip · Profile · Leave, staff folded to "+N" tiles, fit-to-width, drag to pan, search scroll.
 *  - <PersonPopup>: payslip / profile / person actions.
 */
import WrapSheet from "./wrap-sheet";
import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Receipt, UserRound, CalendarX2, X, ChevronRight } from "lucide-react";
import { layout, BAND_NAME, BAND_KM, BAND_SHORT, BW, BH, SH, SG, SP, LEFT } from "./org-tree";
import { PayslipViewer } from "./payslip-viewer";
import { deptOf } from "../salary-bill/payroll-lines";

export const today = () => new Date().toISOString().slice(0, 10);
export const titleCase = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const COLORS = ["bg-indigo-500", "bg-emerald-500", "bg-sky-500", "bg-rose-500", "bg-amber-500", "bg-violet-500", "bg-teal-500", "bg-fuchsia-500"];
export const colorOf = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const rawTitle = (p) => (p.position && p.position !== "undefined" ? p.position : titleCase(p.skill_grade && p.skill_grade !== "undefined" ? p.skill_grade : "Staff"));
export const titleOf = (p) => p.title || rawTitle(p);

export function rankOf(title) {
  const s = String(title || "");
  if (/general manager|director/i.test(s)) return 0;
  if (/manager/i.test(s)) return 1;
  if (/supervisor/i.test(s)) return 2;
  if (/leader|team lead/i.test(s)) return 3;
  return 4;
}
const LEVELS = ["gm", "management", "supervisory", "leader"];
export const FACTORY = "Factory management";
// Operations reporting lines (a department's head reports to the parent department's head).
const PARENT = {
  [FACTORY]: "Management", "Production Office": FACTORY, Quality: FACTORY, "Mechanic Office": FACTORY,
  Production: "Production Office", Cutting: "Production Office", Warehouse: "Production Office", "Packing Office": "Production Office",
  Sewing: "Production", "Packing & Finishing": "Packing Office", Maintenance: "Mechanic Office", Security: "Admin",
};
const OPS = new Set([FACTORY, "Production Office", "Quality", "Mechanic Office", "Production", "Cutting", "Warehouse", "Packing Office", "Sewing", "Packing & Finishing", "Maintenance"]);

/** Demo people with Payroll's department + team. { people, depts:[{name,km,group,order}], err } */
export function useWorkforce() {
  const [state, setState] = useState({ people: [], depts: [], err: false });
  useEffect(() => {
    const ym = today().slice(0, 7);
    const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    Promise.all([get("/api/workforce-master?status=active"), get(`/api/hr-benefit-people?month=${ym}`), get("/api/hr-departments")]).then(([wf, split, deps]) => {
      if (!wf?.ok) { setState({ people: [], depts: [], err: true }); return; }
      const home = new Map();
      ((split?.ok && split.departments) || []).forEach((g) => (g.people || []).forEach((x) => home.set(x.no, { dept: g.dept, team: x.line || "", title: x.title })));
      const people = (wf.items || []).filter((p) => p.status === "active" || p.status === "leave").map((p) => {
        const h = home.get(p.no);
        return { ...p, dept: h?.dept || deptOf(p), team: h?.team ?? p.line ?? "", title: h?.title || rawTitle(p) };
      });
      const depts = ((deps?.ok && deps.items) || []).map((d, i) => ({ name: d.name, km: d.km || "", group: d.group === "direct" ? "direct" : "indirect", order: d.order ?? i }));
      setState({ people, depts, err: false });
    });
  }, []);
  return state;
}

/** People → mac.tl unit: departments with heads + parents; levels gm/management/supervisory/leader/staff/worker. */
export function toUnit(list, deptList = []) {
  const meta = new Map(deptList.map((d) => [d.name, d]));
  const names0 = new Set(list.map((p) => p.dept));
  const deptIdOf = (p) => {
    if (/factory manager/i.test(p.title) && p.dept === "Management") return FACTORY;
    // an office manager named after a section heads that section (Cutting Manager → Cutting)
    if (/ Office$/.test(p.dept)) { const own = p.dept.replace(/ Office$/, ""); const w = String(p.title).split(/\s/)[0]; const sec = w !== own && [...names0].find((d) => !/ Office$/.test(d) && d.split(/\s/)[0] === w); if (sec && /manager/i.test(p.title)) return sec; }
    return p.dept;
  };
  const people = list.map((p) => {
    const d = deptIdOf(p), r = rankOf(p.title);
    const direct = meta.get(p.dept)?.group === "direct";
    return { id: p.no, name: p.name_en || p.no, title: p.title, deptId: d, line: p.team || "", level: r < 4 ? LEVELS[r] : direct ? "worker" : "staff", src: p };
  });
  const names = [...new Set(people.map((p) => p.deptId))];
  const deputy = (p) => (/assistant|asst|deputy|coordinator|junior/i.test(p.title) ? 1 : 0); // the manager heads, not the assistant
  const headOf = (d) => people.filter((p) => p.deptId === d).sort((a, b) => rankOf(a.title) - rankOf(b.title) || deputy(a) - deputy(b) || a.name.localeCompare(b.name))[0]?.id;
  const parentOf = (d) => { if (d === "Management") return null; for (let p = PARENT[d]; p; p = PARENT[p]) if (names.includes(p)) return p; return names.includes("Management") ? "Management" : null; };
  const order = (d) => meta.get(d)?.order ?? (d === FACTORY ? 11 : 999);
  const depts = names.map((d) => ({ id: d, name: d, km: meta.get(d)?.km || "", side: OPS.has(d) ? "production" : "admin", headId: headOf(d), parentId: parentOf(d) }))
    .sort((a, b) => (a.side === b.side ? 0 : a.side === "admin" ? -1 : 1) || order(a.id) - order(b.id) || a.name.localeCompare(b.name));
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

/** This month's leave → { state, items, holidays, days, ym, leaveOf, leaveOn, offDay, statusOn } */
export function useMonthLeave() {
  const ym = today().slice(0, 7);
  const days = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
  const [leave, setLeave] = useState({ state: "loading", items: [], holidays: [] });
  useEffect(() => {
    fetch(`/api/hr-leave?from=${ym}-01&to=${ym}-${String(days).padStart(2, "0")}&status=approved,pending_supervisor,pending_hr`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setLeave({ state: j?.ok === false ? "missing" : "ok", items: (j.items || []).map(normLeave).filter(Boolean), holidays: (j.holidays || []).map((h) => h.date) }))
      .catch(() => setLeave({ state: "missing", items: [], holidays: [] }));
  }, [ym, days]);
  return useMemo(() => {
    const leaveOf = (no) => leave.items.filter((l) => l.emp === no);
    const offDay = (d) => new Date(`${d}T00:00:00`).getDay() === 0 || leave.holidays.includes(d);
    const leaveOn = (p, d) => (offDay(d) ? null : leaveOf(p.no).find((l) => l.from <= d && d <= l.to));
    const statusOn = (p, d = today()) => { const h = leaveOn(p, d); if (h) return h.absent ? "absent" : "leave"; if (d === today() && p.status === "leave") return "leave"; return "present"; };
    return { ...leave, ym, days, leaveOf, offDay, leaveOn, statusOn };
  }, [leave, ym, days]);
}

export const CHIP = { present: "bg-emerald-50 text-emerald-700 border-emerald-200", leave: "bg-amber-50 text-amber-700 border-amber-200", absent: "bg-rose-50 text-rose-700 border-rose-200" };
export const DOT = { present: "bg-emerald-500", leave: "bg-amber-400", absent: "bg-rose-500" };
export const LABEL = { present: "Present", leave: "On leave", absent: "Absent" };

export function Actions({ p, small, onOpen }) {
  const b = `flex-1 flex items-center justify-center gap-0.5 rounded border font-bold ${small ? "py-1.5 text-xs" : "py-0.5 text-[10px]"}`;
  return (
    <div className="flex gap-1">
      <button onClick={() => onOpen("payslip", p)} className={`${b} border-indigo-200 text-indigo-700 hover:bg-indigo-50`}><Receipt size={small ? 13 : 11} /> Payslip</button>
      <button onClick={() => onOpen("profile", p)} className={`${b} border-slate-200 text-slate-600 hover:bg-slate-50`}><UserRound size={small ? 13 : 11} /> Profile</button>
      <button onClick={() => onOpen("leave", p)} className={`${b} border-amber-200 text-amber-700 hover:bg-amber-50`}><CalendarX2 size={small ? 13 : 11} /> Leave</button>
    </div>
  );
}

/**
 * The chart. Props: t (buildTree), focus (person id or null), fold, byNo (no → person), isHit(p), q,
 * statusOf(p), onOpen(kind, p), onUnfold(), badge(scale) → node, height (css).
 * Ref: { zoomIn, zoomOut, fit }.
 */
export const OrgCanvas = forwardRef(function OrgCanvas({ t, focus, fold, byNo, isHit, q, statusOf, onOpen, onUnfold, badge, height }, ref) {
  const L = useMemo(() => (t ? layout(t, focus, { fold }) : null), [t, focus, fold]);
  const [scale, setScale] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [wrapW, setWrapW] = useState(0);
  const wrap = useRef(null);
  const drag = useRef(null);
  const fitTo = () => {
    const w = wrap.current; if (!w || !L) return 1;
    // fit to width, but never so big that the Supervisory band falls below the first screen
    const sup = [...L.bands].reverse().find((b) => ["supervisory", "management", "gm"].includes(b.level));
    const k = Math.min((w.clientWidth - 8) / L.W, sup ? (w.clientHeight - 8) / sup.y1 : 1);
    // phone: never shrink below a readable 0.55 — pan or pinch for the rest
    const floor = w.clientWidth < 768 ? 0.55 : focus ? 0.6 : 0.3;
    return Math.round(Math.max(floor, Math.min(1, k)) * 100) / 100;
  };
  useImperativeHandle(ref, () => ({
    zoomIn: () => setScale((x) => Math.min(1.4, +((x || 1) + 0.1).toFixed(2))),
    zoomOut: () => setScale((x) => Math.max(0.15, +((x || 1) - 0.1).toFixed(2))),
    fit: () => setScale(fitTo()),
  }));
  useLayoutEffect(() => { setScale(fitTo()); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    const ro = new ResizeObserver(() => setWrapW(w.clientWidth));
    ro.observe(w); setWrapW(w.clientWidth);
    return () => ro.disconnect();
  }, [L]);
  const hitP = (id) => { const p = byNo.get(id); return !!p && isHit(p); };
  useLayoutEffect(() => {
    const w = wrap.current; if (!w || !L || !scale || pinch.current) return;
    const first = q && L.all.find((n) => (n.kind === "box" && hitP(n.id)) || ((n.kind === "stack" || n.kind === "group") && n.ids.some(hitP)));
    const c = first || L.all[0];
    const cw = w.clientWidth;
    const pad = cw < 768
      ? Math.max(0, 64 - LEFT * scale, (cw - (L.W - LEFT) * scale) / 2 - LEFT * scale)
      : Math.max(0, 104 - LEFT * scale, (cw - L.W * scale) / 2);
    w.scrollLeft = Math.max(0, c.cx * scale + pad - w.clientWidth / 2);
    w.scrollTop = first ? Math.max(0, first.y * scale - 60) : 0;
  }, [scale, L, q]); // eslint-disable-line react-hooks/exhaustive-deps

  // Touch: one finger scrolls natively; two fingers pinch-zoom the chart. Mouse: drag to pan.
  const pts = useRef(new Map());
  const pinch = useRef(null);
  const down = (e) => {
    if (e.pointerType !== "mouse") {
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: scale || 1 }; }
      return;
    }
    if (e.target.closest("button")) return; drag.current = { x: e.clientX, y: e.clientY, l: wrap.current.scrollLeft, t: wrap.current.scrollTop };
  };
  const move = (e) => {
    if (e.pointerType !== "mouse") {
      if (!pts.current.has(e.pointerId)) return;
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch.current && pts.current.size === 2) { const [a, b] = [...pts.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); setScale(Math.round(Math.min(1.6, Math.max(0.2, pinch.current.k * d / pinch.current.d)) * 100) / 100); }
      return;
    }
    const d = drag.current; if (!d) return; wrap.current.scrollLeft = d.l - (e.clientX - d.x); wrap.current.scrollTop = d.t - (e.clientY - d.y);
  };
  const up = (e) => { drag.current = null; if (e && e.pointerType !== "mouse") { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null; } };
  if (!L) return null;

  const Full = ({ id }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = statusOf(p);
    const headed = t.headed.get(id)?.name;
    return (
      <div className={`h-full rounded-xl border bg-white p-2 shadow-sm flex flex-col gap-1 ${isHit(p) ? "border-amber-400 ring-2 ring-amber-300" : "border-slate-200"}`} title={`${p.name_en} · ${titleOf(p)}`}>
        <div className="flex items-start gap-2">
          <div className={`w-11 h-11 shrink-0 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black`}>{initials(p.name_en)}</div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[13px] leading-tight text-slate-800 truncate">{p.name_en}</div>
            <div className="text-[11px] leading-tight text-slate-500 line-clamp-2">{titleOf(p)}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{headed || p.dept}{p.team ? ` · ${p.team}` : ""}</span>
          <span className={`shrink-0 rounded-full border px-1.5 text-[10px] font-bold ${CHIP[st]}`}>{LABEL[st]}</span>
        </div>
        <div className="mt-auto"><Actions p={p} onOpen={onOpen} /></div>
      </div>
    );
  };
  const Small = ({ id }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = statusOf(p);
    const team = (t.kids.get(id) || []).length;
    return (
      <button onClick={() => onOpen("person", p)} style={{ height: SH }} className={`w-full rounded-lg border bg-white px-1.5 flex items-center gap-1.5 text-left hover:bg-slate-50 ${isHit(p) ? "border-amber-400 ring-2 ring-amber-300" : "border-slate-200"}`} title={`${p.name_en} · ${titleOf(p)} — Payslip · Profile · Leave`}>
        <span className={`w-7 h-7 shrink-0 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black text-[10px]`}>{initials(p.name_en)}</span>
        <span className="min-w-0 flex-1"><b className="block text-[11px] leading-tight text-slate-800 truncate">{p.name_en}</b><span className="block text-[10px] leading-tight text-slate-500 truncate">{titleOf(p)}{p.team ? ` · ${p.team}` : ""}</span></span>
        {team > 0 && <span className="shrink-0 rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600" title={`${team} in this team (folded)`}>+{team}</span>}
        <i className={`w-2 h-2 shrink-0 rounded-full ${DOT[st]}`} title={LABEL[st]} />
      </button>
    );
  };
  const Folded = ({ n }) => {
    const ps = n.ids.map((id) => byNo.get(id)).filter(Boolean);
    const away = ps.filter((p) => statusOf(p) !== "present").length;
    return (
      <button onClick={onUnfold} style={{ height: SH }} className="w-full rounded-lg border border-dashed border-slate-300 bg-white px-1.5 flex items-center gap-1.5 text-left hover:bg-indigo-50" title={`${ps.length} ${n.level === "worker" ? "workers" : "staff"}: ${ps.slice(0, 12).map((p) => p.name_en).join(", ")}${ps.length > 12 ? "…" : ""} — show all`}>
        <span className="flex -space-x-2 shrink-0">{ps.slice(0, 3).map((p) => <span key={p.no} className={`w-6 h-6 rounded-full ring-2 ring-white ${colorOf(p.no)} text-white flex items-center justify-center font-black text-[9px]`}>{initials(p.name_en)}</span>)}</span>
        <span className="min-w-0 flex-1"><b className="block text-[12px] leading-tight text-slate-800">+{ps.length} {n.level === "worker" ? (ps.length === 1 ? "worker" : "workers") : "staff"}</b><span className="block text-[10px] leading-tight text-slate-500 truncate">{away ? `${away} away today · ` : ""}show</span></span>
        <ChevronRight size={14} className="text-slate-400 shrink-0" />
      </button>
    );
  };
  const k = scale || 1;
  // Keep cards clear of the 104px rail, and centre a chart narrower than the view.
  const RAIL = wrapW && wrapW < 768 ? 64 : 104; // phone: narrower level rail
  // phone: centre the boxes themselves on the screen (L.W includes the LEFT label gutter), never under the rail
  const padL = wrapW && wrapW < 768
    ? Math.max(0, RAIL - LEFT * k, (wrapW - (L.W - LEFT) * k) / 2 - LEFT * k)
    : Math.max(0, RAIL - LEFT * k, (wrapW - L.W * k) / 2);

  return (
    <div className="relative" style={{ height: height || "calc(100vh - 150px)", minHeight: 360 }}>
      {/* sticky left rail with the level names */}
      <div className="absolute left-0 top-0 bottom-0 z-20 overflow-hidden pointer-events-none" style={{ width: RAIL }}>
        {L.bands.map((b) => (
          <div key={b.level} className="absolute left-0 right-0 flex flex-col justify-center px-2 border-r border-b border-slate-200 bg-white" style={{ top: b.y0 * k - scrollTop, height: (b.y1 - b.y0) * k }}>
            <div className="text-[9px] font-black uppercase tracking-wider text-slate-500 leading-tight">{k < 0.45 || RAIL < 104 ? BAND_SHORT[b.level] : BAND_NAME[b.level]}</div>
            <div className="text-[9px] text-slate-400 leading-tight">{BAND_KM[b.level]}</div>
          </div>
        ))}
      </div>
      {badge && <div className="absolute bottom-2 right-4 z-20 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 bg-white/90 rounded-full px-2 py-0.5 border border-slate-200">{badge(k)}</div>}
      <div ref={wrap} className="absolute inset-0 overflow-auto cursor-grab active:cursor-grabbing" style={{ touchAction: "pan-x pan-y" }} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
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
              if (n.kind === "stack") return <div key={`s${i}`} className="rounded-xl bg-slate-200/50 flex flex-col" style={{ ...pos, padding: SP, gap: SG }}>{n.folded ? <Folded n={n} /> : n.ids.map((id) => <Small key={id} id={id} />)}</div>;
              return <div key={n.id} style={{ ...pos, height: BH }}><Full id={n.id} /></div>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
});

/** Payslip / profile / person popup. pop = { kind, person } */
export function PersonPopup({ pop, onClose, statusOf, onOpen }) {
  if (!pop) return null;
  if (pop.kind === "profile") return <WrapSheet no={pop.person.no} onClose={onClose} />; // the one employee profile (Wrap sheet)
  const p = pop.person;
  const st = statusOf(p);
  return (
    <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className={`bg-white rounded-2xl w-full ${pop.kind === "payslip" ? "max-w-[860px] max-h-[94vh]" : "max-w-md"} flex flex-col overflow-hidden text-slate-900`} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
          <div className="font-black uppercase tracking-tight">{pop.kind === "payslip" ? "Payslip" : pop.kind === "profile" ? "Profile" : "Person"}</div>
          <div className="text-xs text-slate-400 truncate">{p.name_en} · {p.no}</div>
          <button onClick={onClose} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
        </div>
        {pop.kind === "payslip" && <PayslipViewer key={p.no} person={p} />}
        {pop.kind === "person" && (
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black`}>{initials(p.name_en)}</div>
              <div><div className="font-bold">{p.name_en}</div><div className="text-xs text-slate-500">{titleOf(p)} · {p.dept}{p.team ? ` · ${p.team}` : ""}</div></div>
              <span className={`ml-auto rounded-full border px-2 py-0.5 text-xs font-bold ${CHIP[st]}`}>{LABEL[st]}</span>
            </div>
            <Actions p={p} small onOpen={onOpen} />
          </div>
        )}
        {pop.kind === "profile" && (
          <div className="p-4 grid grid-cols-2 gap-3 text-sm">
            {[["ឈ្មោះ", "Name", p.name_en], ["ឈ្មោះខ្មែរ", "Khmer name", p.name_kh], ["អត្តលេខ", "Employee ID", p.no], ["មុខតំណែង", "Position", titleOf(p)],
              ["ផ្នែក", "Department", p.dept], ["ក្រុម / ខ្សែ", "Team / line", p.team], ["ថ្ងៃចូលធ្វើការ", "Start date", p.hire_date], ["ភេទ", "Sex", p.sex],
              ["សញ្ជាតិ", "Nationality", p.nationality], ["ប.ស.ស", "NSSF no.", p.nssf_no], ["កិច្ចសន្យា", "Contract", p.contract_type && p.contract_type !== "undefined" ? titleCase(p.contract_type) : ""]].map(([km, en, v]) => (
              <div key={en}><div className="text-[11px] text-slate-500 leading-tight">{km}</div><div className="text-[12px] text-slate-600">{en}</div><div className="font-bold text-slate-800">{v || "—"}</div></div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
