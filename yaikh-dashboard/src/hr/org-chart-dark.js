/* HR → Master organization chart, dark banded canvas (Gamini 2026-12-22).
 * Same tree as before (../yhr/org-tree.js on the demo workforce), drawn the "level bands" way:
 * full-width bands GENERAL MANAGEMENT & DIRECTORS (orange) · MANAGEMENT (blue) · SUPERVISORY (teal) ·
 * LEADER (yellow) · STAFF / WORKER, a coloured label rail on the left, compact dark glass cards with an
 * avatar ring in the band colour, a presence dot and a small department pill; officers stack as one
 * mini-list card; staff fold to "+N". Hover a card → Payslip · Profile · Leave; click → the Employee
 * Profile drawer. Drag to pan, wheel to zoom, − Fit + from the toolbar, collapse/expand a subtree.
 */
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Receipt, UserRound, CalendarX2, ChevronRight, Plus, Minus } from "lucide-react";
import { layout, BAND_KM, BAND_SHORT } from "../yhr/org-tree";
import { initials, titleOf, LABEL } from "../yhr/org-chart-kit";

export const DIMS = { BW: 132, BH: 92, SH: 34, SG: 3, SP: 5, GX: 12, TG: 30, LEFT: 0, TOP: 12 };
const { BW, BH, SH, SG, SP } = DIMS;
const RAIL = 128;

export const BAND_STYLE = {
  corporate: { name: "Corporate", ring: "#f97316", text: "text-orange-400", bar: "bg-orange-500", bg: "rgba(249,115,22,0.06)" },
  gm: { name: "General Management & Directors", ring: "#f97316", text: "text-orange-400", bar: "bg-orange-500", bg: "rgba(249,115,22,0.07)" },
  management: { name: "Management", ring: "#3b82f6", text: "text-blue-400", bar: "bg-blue-500", bg: "rgba(59,130,246,0.06)" },
  supervisory: { name: "Supervisory", ring: "#14b8a6", text: "text-teal-400", bar: "bg-teal-500", bg: "rgba(20,184,166,0.06)" },
  leader: { name: "Leader", ring: "#eab308", text: "text-yellow-400", bar: "bg-yellow-500", bg: "rgba(234,179,8,0.05)" },
  staff: { name: "Staff", ring: "#94a3b8", text: "text-slate-300", bar: "bg-slate-400", bg: "rgba(148,163,184,0.04)" },
  worker: { name: "Worker", ring: "#94a3b8", text: "text-slate-300", bar: "bg-slate-400", bg: "rgba(148,163,184,0.03)" },
  x: { name: "Other", ring: "#64748b", text: "text-slate-400", bar: "bg-slate-500", bg: "transparent" },
};
const DOT = { present: "bg-emerald-400", leave: "bg-amber-400", absent: "bg-rose-500" };

const Avatar = ({ p, ring, size = 34, dot }) => (
  <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
    <span className="w-full h-full rounded-full flex items-center justify-center font-black text-white bg-slate-700/90" style={{ boxShadow: `0 0 0 2px ${ring}, 0 0 10px ${ring}55`, fontSize: size * 0.34 }}>{initials(p.name_en)}</span>
    {dot && <i className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-slate-900 ${DOT[dot]}`} title={LABEL[dot]} />}
  </span>
);

/**
 * Props: t, focus, side, fold, collapsed (Set), onToggle(id), byNo, isHit(p), q, statusOf(p),
 * onPerson(p) (card click → drawer), onQuick(kind, p) (payslip | profile | leave), onUnfold(), footer.
 * Ref: { zoomIn, zoomOut, fit }.
 */
const OrgChartDark = forwardRef(function OrgChartDark({ t, focus, side, fold, collapsed, onToggle, byNo, isHit, q, statusOf, onPerson, onQuick, onUnfold, footer, deptLabel }, ref) {
  const L = useMemo(() => (t ? layout(t, focus, { fold, collapsed, side, dims: DIMS, maxRows: 5 }) : null), [t, focus, fold, collapsed, side]);
  const wrap = useRef(null);
  const [view, setView] = useState({ k: 0, x: 0, y: 0 });
  const [hover, setHover] = useState(null);
  const vRef = useRef(view); vRef.current = view;

  const fitView = useCallback(() => {
    const w = wrap.current; if (!w || !L) return { k: 1, x: RAIL, y: 0 };
    const cw = w.clientWidth - RAIL - 24, ch = w.clientHeight - 44;
    const k = Math.max(0.2, Math.min(1.25, cw / L.W, ch / L.H));
    return { k: Math.round(k * 1000) / 1000, x: RAIL + 12 + Math.max(0, (cw - L.W * k) / 2), y: 6 };
  }, [L]);
  const zoomAt = useCallback((f, cx, cy) => {
    const w = wrap.current; if (!w) return;
    const v = vRef.current;
    const px = cx ?? (RAIL + (w.clientWidth - RAIL) / 2), py = cy ?? w.clientHeight / 2;
    const k = Math.max(0.15, Math.min(2.2, v.k * f));
    setView({ k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k });
  }, []);
  useImperativeHandle(ref, () => ({ zoomIn: () => zoomAt(1.2), zoomOut: () => zoomAt(1 / 1.2), fit: () => setView(fitView()) }), [zoomAt, fitView]);
  // new layout (department chip, fold, collapse) → fit the whole of it
  useLayoutEffect(() => { setView(fitView()); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    let last = `${w.clientWidth}x${w.clientHeight}`;
    // refit only when the box really changes size (the observer also fires once on observe)
    const ro = new ResizeObserver(() => { const now = `${w.clientWidth}x${w.clientHeight}`; if (now !== last) { last = now; setView(fitView()); } });
    ro.observe(w);
    return () => ro.disconnect();
  }, [fitView]);
  // search → zoom to the first person found
  const hitP = useCallback((id) => { const p = byNo.get(id); return !!p && isHit(p); }, [byNo, isHit]);
  useEffect(() => {
    const w = wrap.current; if (!w || !L || !q) return;
    const n = L.all.find((m) => (m.kind === "box" && hitP(m.id)) || ((m.kind === "stack" || m.kind === "group") && m.ids.some(hitP)));
    if (!n) return;
    const k = 1.1;
    let cy = n.y + (n.h || BH) / 2, cx = n.cx;
    if (n.kind === "stack") { const i = n.ids.findIndex(hitP); const r = i % (n.rows || n.ids.length), c = Math.floor(i / (n.rows || n.ids.length)); cy = n.y + SP + r * (SH + SG) + SH / 2; cx = n.x + SP + c * (BW + SG) + BW / 2; }
    setView({ k, x: RAIL + (w.clientWidth - RAIL) / 2 - cx * k, y: w.clientHeight / 2 - cy * k });
  }, [q, L]); // eslint-disable-line react-hooks/exhaustive-deps
  // wheel = zoom at the cursor (non-passive so the page does not scroll)
  useEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    const onWheel = (e) => { e.preventDefault(); const r = w.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); };
    w.addEventListener("wheel", onWheel, { passive: false });
    return () => w.removeEventListener("wheel", onWheel);
  }, [zoomAt]);
  // drag = pan; two fingers = pinch
  const drag = useRef(null);
  const pts = useRef(new Map());
  const down = (e) => {
    if (e.target.closest("button")) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; drag.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: vRef.current.k }; return; }
    drag.current = { x: e.clientX, y: e.clientY, v: vRef.current };
  };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (d.pinch && pts.current.size === 2) { const [a, b] = [...pts.current.values()]; const r = wrap.current.getBoundingClientRect(); zoomAt((d.k * Math.hypot(a.x - b.x, a.y - b.y)) / d.pinch / vRef.current.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return; }
    if (d.v) setView({ ...d.v, x: d.v.x + e.clientX - d.x, y: d.v.y + e.clientY - d.y });
  };
  const up = (e) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) drag.current = null; };

  if (!L) return null;
  const { k, x: ox, y: oy } = view;
  const kk = k || 1;
  const kidsOf = (id) => (t.kids.get(id) || []).length;

  const Quick = ({ p }) => (
    <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-30 flex gap-1 rounded-lg border border-white/10 bg-slate-900/95 p-1 shadow-xl whitespace-nowrap" onPointerDown={(e) => e.stopPropagation()}>
      <button onClick={(e) => { e.stopPropagation(); onQuick("payslip", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/20"><Receipt size={11} /> Payslip</button>
      <button onClick={(e) => { e.stopPropagation(); onQuick("profile", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-white/10"><UserRound size={11} /> Profile</button>
      <button onClick={(e) => { e.stopPropagation(); onQuick("leave", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20"><CalendarX2 size={11} /> Leave</button>
    </div>
  );
  const Toggle = ({ id, hidden }) => {
    const n = kidsOf(id); if (!n) return null;
    const closed = collapsed.has(id);
    return (
      <button onClick={(e) => { e.stopPropagation(); onToggle(id); }} className={`absolute left-1/2 -translate-x-1/2 -bottom-2.5 z-20 h-5 min-w-[20px] px-1 rounded-full border text-[10px] font-black flex items-center justify-center gap-0.5 ${closed ? "bg-sky-500 border-sky-400 text-white" : "bg-slate-800 border-white/20 text-slate-300 hover:bg-slate-700"}`} title={closed ? `Show ${hidden} people` : "Collapse this team"}>
        {closed ? <><Plus size={10} />{hidden}</> : <Minus size={10} />}
      </button>
    );
  };
  const Card = ({ id, level, hidden }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = BAND_STYLE[level] || BAND_STYLE.x;
    const hit = isHit(p);
    const dept = deptLabel ? deptLabel(id, p) : p.dept;
    return (
      <div className="relative h-full" onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover((h) => (h === id ? null : h))}>
        <button onClick={() => onPerson(p)} className={`w-full h-full rounded-xl border bg-gradient-to-b from-slate-800/90 to-slate-900/90 backdrop-blur px-1.5 pt-2 pb-1.5 flex flex-col items-center text-center gap-0.5 transition hover:border-white/30 ${hit ? "border-amber-400 ring-2 ring-amber-400/60" : "border-white/10"}`} title={`${p.name_en} · ${titleOf(p)}`}>
          <Avatar p={p} ring={st.ring} size={32} dot={statusOf(p)} />
          <b className="mt-1 block w-full truncate text-[10.5px] leading-tight text-white">{p.name_en}</b>
          <span className="block w-full truncate text-[9px] leading-tight text-slate-400">{titleOf(p)}</span>
          {dept && <span className="mt-auto max-w-full truncate rounded-full px-1.5 text-[7.5px] font-black uppercase tracking-wider" style={{ color: st.ring, background: `${st.ring}22`, border: `1px solid ${st.ring}55` }}>{dept}</span>}
        </button>
        {Toggle({ id, hidden })}
        {hover === id && Quick({ p })}
      </div>
    );
  };
  const Row = ({ id, level }) => {
    const p = byNo.get(id); if (!p) return null;
    const st = BAND_STYLE[level] || BAND_STYLE.x;
    const team = kidsOf(id);
    return (
      <div className="relative" style={{ height: SH }} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover((h) => (h === id ? null : h))}>
        <button onClick={() => onPerson(p)} className={`w-full h-full rounded-lg px-1.5 flex items-center gap-1.5 text-left hover:bg-white/10 ${isHit(p) ? "bg-amber-400/15 ring-1 ring-amber-400" : "bg-white/[0.03]"}`} title={`${p.name_en} · ${titleOf(p)}`}>
          <Avatar p={p} ring={st.ring} size={22} dot={statusOf(p)} />
          <span className="min-w-0 flex-1"><b className="block text-[9.5px] leading-tight text-white truncate">{p.name_en}</b><span className="block text-[8.5px] leading-tight text-slate-400 truncate">{titleOf(p)}{p.team ? ` · ${p.team}` : ""}</span></span>
          {team > 0 && <span className="shrink-0 rounded-full bg-white/10 px-1 text-[8.5px] font-bold text-slate-300">+{team}</span>}
        </button>
        {hover === id && Quick({ p })}
      </div>
    );
  };
  const Folded = ({ n }) => {
    const ps = n.ids.map((id) => byNo.get(id)).filter(Boolean);
    const away = ps.filter((p) => statusOf(p) !== "present").length;
    return (
      <button onClick={onUnfold} style={{ height: SH }} className="w-full rounded-lg border border-dashed border-white/20 px-1.5 flex items-center gap-1.5 text-left hover:bg-white/10" title={`${ps.length} ${n.level === "worker" ? "workers" : "staff"} — show all`}>
        <span className="flex -space-x-1.5 shrink-0">{ps.slice(0, 3).map((p) => <span key={p.no} className="w-5 h-5 rounded-full ring-2 ring-slate-900 bg-slate-600 text-white flex items-center justify-center font-black text-[7.5px]">{initials(p.name_en)}</span>)}</span>
        <span className="min-w-0 flex-1"><b className="block text-[10px] leading-tight text-white">+{ps.length} {n.level === "worker" ? "workers" : "staff"}</b><span className="block text-[8.5px] leading-tight text-slate-400 truncate">{away ? `${away} away today · ` : ""}show</span></span>
        <ChevronRight size={12} className="text-slate-500 shrink-0" />
      </button>
    );
  };

  return (
    <div ref={wrap} className="relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing bg-[#0b1222]" style={{ touchAction: "none" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
      {/* full-width level bands + the coloured label rail */}
      {L.bands.map((b) => {
        const st = BAND_STYLE[b.level] || BAND_STYLE.x;
        const top = oy + b.y0 * kk, h = (b.y1 - b.y0) * kk;
        return (
          <div key={b.level} className="absolute left-0 right-0 border-b border-white/5 pointer-events-none" style={{ top, height: h, background: st.bg }}>
            <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${st.bar}`} />
            <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-center pl-3 pr-2 bg-[#0b1222]/80 border-r border-white/5" style={{ width: RAIL }}>
              <div className={`text-[10px] font-black uppercase tracking-wider leading-tight ${st.text}`}>{h < 46 ? BAND_SHORT[b.level] : st.name}</div>
              {h >= 30 && <div className="text-[9px] text-slate-500 leading-tight mt-0.5">{BAND_KM[b.level]}</div>}
            </div>
          </div>
        );
      })}
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: L.W, height: L.H, transform: `translate(${ox}px, ${oy}px) scale(${kk})` }}>
        <svg className="absolute left-0 top-0 pointer-events-none overflow-visible" width={L.W} height={L.H}>
          <path d={L.links} fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth={1.3} />
          {L.split && !side && <line x1={L.split.x} x2={L.split.x} y1={L.split.y} y2={L.H} stroke="rgba(148,163,184,0.35)" strokeDasharray="5 6" />}
        </svg>
        {L.split && !side && <>
          <span className="absolute text-center text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300/80" style={{ left: L.split.admin[0], width: L.split.admin[1] - L.split.admin[0], top: L.split.y + 2 }}>Administration</span>
          <span className="absolute text-center text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300/80" style={{ left: L.split.ops[0], width: L.split.ops[1] - L.split.ops[0], top: L.split.y + 2 }}>Operations</span>
        </>}
        {L.all.map((n, i) => {
          const pos = { left: n.x, top: n.y, width: n.bw, position: "absolute" };
          if (n.kind === "group") return <div key="gms" className="flex gap-2 rounded-2xl bg-orange-500/[0.06] border border-orange-400/20 p-1.5 -m-1.5" style={{ ...pos, width: n.bw + 12, height: BH + 12 }}>{n.ids.map((id) => <div key={id} style={{ width: BW, height: BH }}>{Card({ id, level: n.level })}</div>)}</div>;
          if (n.kind === "stack") return <div key={`s${i}`} className="rounded-xl border border-white/10 bg-slate-900/80 grid" style={{ ...pos, padding: SP, gap: SG, gridTemplateColumns: `repeat(${n.cols || 1}, ${BW}px)`, gridAutoFlow: "column", gridTemplateRows: `repeat(${n.rows || 1}, ${SH}px)` }}>{n.folded ? Folded({ n }) : n.ids.map((id) => <React.Fragment key={id}>{Row({ id, level: n.level })}</React.Fragment>)}</div>;
          return <div key={n.id} style={{ ...pos, height: BH }}>{Card({ id: n.id, level: n.level, hidden: n.hidden })}</div>;
        })}
      </div>
      {footer && <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300 bg-slate-900/90 rounded-full px-3 py-1 border border-white/10 shadow-lg">{footer(kk)}</div>}
    </div>
  );
});

export default OrgChartDark;
