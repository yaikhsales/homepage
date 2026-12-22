/* HR → Master organization chart, pastel "compact" style (Gamini 2026-12-22, layout from his SVG reference;
 * our fake TEST FACTORY people only). Large rounded pastel cards coloured by level, a round avatar "tab" on
 * the card's top-left edge, the employee code top-right, the name in UPPERCASE and the title under it.
 * Compact tree: a manager whose reports have no open teams stacks them in two columns either side of one
 * trunk line (elbow stubs), otherwise teams spread in a row under rounded-corner connectors. A blue counter
 * badge on each card with reports shows how many; click it to open / close the team. Below Supervisory is
 * closed by default. Hover a card → Payslip · Profile · Leave; click → the Employee Profile drawer.
 * Drag to pan, wheel to zoom, − Fit + from the toolbar. Light canvas by default, dark as a toggle.
 */
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Receipt, UserRound, CalendarX2 } from "lucide-react";
import { initials, titleOf, LABEL } from "../yhr/org-chart-kit";

const W = 232, H = 92, TAB = 20, VG = 64, HG = 28, CG = 52, RG = 40, PAD = 40;
export const CARD = {
  corporate: { bg: "#FFE59A", fg: "#3b2f00" },
  gm: { bg: "#FFE59A", fg: "#3b2f00" },
  management: { bg: "#DEDC7C", fg: "#2f2f00" },
  supervisory: { bg: "#DDEFF3", fg: "#0f3440" },
  leader: { bg: "#F59AB0", fg: "#4a0d1f" },
  staff: { bg: "#FBDDE3", fg: "#4a1d28" },
  worker: { bg: "#ECEFF3", fg: "#1f2937" },
  x: { bg: "#ECEFF3", fg: "#1f2937" },
};
const OPEN_BY_DEFAULT = new Set(["corporate", "gm", "management", "supervisory"]);
const DOT = { present: "#22c55e", leave: "#f59e0b", absent: "#ef4444" };

/** Compact layout. vis(id) → visible child ids. Returns { cards, paths, w, h }. */
function compact(rootIds, vis, levelOf) {
  const cards = [], paths = [];
  const kidsV = (id) => vis(id);
  const isLeaf = (id) => kidsV(id).length === 0;
  const measure = (id) => {
    const ks = kidsV(id);
    if (!ks.length) return { w: W, h: H };
    if (ks.every(isLeaf)) {
      if (ks.length === 1) return { w: W, h: H + VG + H };
      const rows = Math.ceil(ks.length / 2);
      return { w: Math.max(W, 2 * W + CG), h: H + VG + rows * H + (rows - 1) * RG };
    }
    const parts = groups(id).map((g) => (g.block ? blockSize(g.ids) : measure(g.id)));
    const sw = parts.reduce((a, p) => a + p.w, 0) + HG * (parts.length - 1);
    return { w: Math.max(W, sw), h: H + VG + Math.max(...parts.map((p) => p.h)) };
  };
  const blockSize = (ids) => { const rows = Math.ceil(ids.length / 2); return ids.length === 1 ? { w: W, h: H } : { w: 2 * W + CG, h: rows * H + (rows - 1) * RG }; };
  // a node with open teams: leaf reports gather in one two-column block, teams sit beside it
  const groups = (id) => {
    const ks = kidsV(id); const leaves = ks.filter(isLeaf), inner = ks.filter((k) => !isLeaf(k));
    const out = inner.map((k) => ({ id: k }));
    if (leaves.length) out.unshift({ block: true, ids: leaves });
    return out;
  };
  const card = (id, x, y) => { cards.push({ id, x, y, level: levelOf(id) }); };
  // two columns either side of a trunk at tx starting at y0; trunk starts at ty (parent bottom or bus)
  const pairs = (ids, tx, y0, ty) => {
    if (ids.length === 1) { card(ids[0], tx - W / 2, y0); paths.push(`M${tx},${ty}V${y0}`); return; }
    const rows = Math.ceil(ids.length / 2);
    const lastY = y0 + (rows - 1) * (H + RG) + H / 2;
    paths.push(`M${tx},${ty}V${lastY}`);
    ids.forEach((id, i) => {
      const r = Math.floor(i / 2), left = i % 2 === 0;
      const y = y0 + r * (H + RG), cy = y + H / 2;
      const x = left ? tx - CG / 2 - W : tx + CG / 2;
      card(id, x, y);
      paths.push(left ? `M${tx},${cy}H${x + W}` : `M${tx},${cy}H${x}`);
    });
  };
  const place = (id, x0, y0) => {
    const m = measure(id); const ks = kidsV(id);
    if (!ks.length) { card(id, x0 + (m.w - W) / 2, y0); return x0 + m.w / 2; }
    if (ks.every(isLeaf)) {
      const cx = x0 + m.w / 2; card(id, cx - W / 2, y0);
      pairs(ks, cx, y0 + H + VG, y0 + H);
      return cx;
    }
    const gs = groups(id);
    const sizes = gs.map((g) => (g.block ? blockSize(g.ids) : measure(g.id)));
    const sw = sizes.reduce((a, p) => a + p.w, 0) + HG * (gs.length - 1);
    let x = x0 + (m.w - sw) / 2; const cy0 = y0 + H + VG; const centers = [];
    gs.forEach((g, i) => {
      if (g.block) { const c = x + sizes[i].w / 2; pairs(g.ids, c, cy0, cy0 - VG / 2); centers.push({ c, block: true }); }
      else centers.push({ c: place(g.id, x, cy0) });
      x += sizes[i].w + HG;
    });
    const cx = (centers[0].c + centers[centers.length - 1].c) / 2;
    card(id, cx - W / 2, y0);
    const bus = y0 + H + VG / 2;
    paths.push(`M${cx},${y0 + H}V${bus}`);
    if (centers.length > 1) {
      const a = centers[0].c, b = centers[centers.length - 1].c, r = 10;
      paths.push(`M${a},${bus + r}Q${a},${bus} ${a + r},${bus}H${b - r}Q${b},${bus} ${b},${bus + r}`);
    }
    centers.forEach((c) => { if (!c.block) paths.push(`M${c.c},${bus}V${cy0}`); });
    return cx;
  };
  let x = PAD; let maxH = 0;
  rootIds.forEach((id) => { const m = measure(id); place(id, x, PAD + TAB); x += m.w + HG * 2; maxH = Math.max(maxH, m.h); });
  return { cards, paths: paths.join(""), w: x - HG * 2 + PAD, h: maxH + PAD * 2 + TAB };
}

/**
 * Props: t, focus, side, showAll, open (Set), shut (Set), onToggle(id, visibleNow), byNo, isHit(p), q,
 * statusOf(p), onPerson(p), onQuick(kind, p), footer(k), dark. Ref: { zoomIn, zoomOut, fit }.
 */
const OrgChartPastel = forwardRef(function OrgChartPastel({ t, focus, side, showAll, open, shut, onToggle, byNo, isHit, q, statusOf, onPerson, onQuick, footer, dark }, ref) {
  const levelOf = useCallback((id) => t.byId.get(id)?.level || "x", [t]);
  const hitSet = useMemo(() => {
    if (!q) return null;
    const s = new Set();
    for (const [id] of t.byId) { const p = byNo.get(id); if (p && isHit(p)) for (let b = id; b; b = t.boss.get(b)) s.add(b); }
    return s;
  }, [q, t, byNo, isHit]);
  const vis = useCallback((id) => {
    const all = t.kids.get(id) || [];
    let ks;
    if (shut.has(id)) ks = [];
    else if (open.has(id) || showAll) ks = all;
    else if (hitSet) ks = all.filter((k) => hitSet.has(k) || OPEN_BY_DEFAULT.has(levelOf(k)));
    else ks = all.filter((k) => OPEN_BY_DEFAULT.has(levelOf(k)));
    if (side && id === t.root && !focus) ks = ks.filter((k) => t.sideOf(k) === side);
    return ks;
  }, [t, open, shut, showAll, hitSet, side, focus, levelOf]);
  const L = useMemo(() => {
    const roots = focus ? [focus] : [t.root, ...t.co];
    return compact(roots, (id) => (t.co.includes(id) ? [] : vis(id)), levelOf);
  }, [t, focus, vis, levelOf]);

  const wrap = useRef(null);
  const [view, setView] = useState({ k: 0, x: 0, y: 0 });
  const [hover, setHover] = useState(null);
  const vRef = useRef(view); vRef.current = view;
  const fitView = useCallback(() => {
    const w = wrap.current; if (!w) return { k: 1, x: 0, y: 0 };
    const cw = w.clientWidth - 16, ch = w.clientHeight - 40;
    const k = Math.max(0.15, Math.min(1, cw / L.w, ch / L.h));
    return { k, x: Math.max(8, (w.clientWidth - L.w * k) / 2), y: 4 };
  }, [L]);
  const zoomAt = useCallback((f, cx, cy) => {
    const w = wrap.current; if (!w) return;
    const v = vRef.current; const px = cx ?? w.clientWidth / 2, py = cy ?? w.clientHeight / 2;
    const k = Math.max(0.1, Math.min(2.5, v.k * f));
    setView({ k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k });
  }, []);
  useImperativeHandle(ref, () => ({ zoomIn: () => zoomAt(1.2), zoomOut: () => zoomAt(1 / 1.2), fit: () => setView(fitView()) }), [zoomAt, fitView]);
  const lastFit = useRef("");
  useLayoutEffect(() => {
    // refit on a new filter / search / show-all, not on opening one team (keeps the place)
    const sig = `${focus}|${side}|${showAll}|${q}`;
    if (sig !== lastFit.current || !vRef.current.k) { lastFit.current = sig; if (!q) setView(fitView()); }
  }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    let last = `${w.clientWidth}x${w.clientHeight}`;
    const ro = new ResizeObserver(() => { const now = `${w.clientWidth}x${w.clientHeight}`; if (now !== last) { last = now; setView(fitView()); } });
    ro.observe(w);
    return () => ro.disconnect();
  }, [fitView]);
  useEffect(() => {
    const w = wrap.current; if (!w || !q) return;
    const c = L.cards.find((n) => { const p = byNo.get(n.id); return p && isHit(p); });
    if (!c) return;
    const k = 0.9;
    setView({ k, x: w.clientWidth / 2 - (c.x + W / 2) * k, y: w.clientHeight / 2 - (c.y + H / 2) * k });
  }, [q, L]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const w = wrap.current; if (!w) return undefined;
    const onWheel = (e) => { e.preventDefault(); const r = w.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); };
    w.addEventListener("wheel", onWheel, { passive: false });
    return () => w.removeEventListener("wheel", onWheel);
  }, [zoomAt]);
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

  const k = view.k || 1;
  const line = dark ? "rgba(203,213,225,0.35)" : "#CFCBD8";
  return (
    <div ref={wrap} className={`relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing ${dark ? "bg-[#0b1222]" : "bg-[#f7f7fa]"}`} style={{ touchAction: "none" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: L.w, height: L.h, transform: `translate(${view.x}px, ${view.y}px) scale(${k})` }}>
        <svg className="absolute left-0 top-0 pointer-events-none overflow-visible" width={L.w} height={L.h}>
          <path d={L.paths} fill="none" stroke={line} strokeWidth={1.4} />
        </svg>
        {L.cards.map((c) => {
          const p = byNo.get(c.id); if (!p) return null;
          const st = CARD[c.level] || CARD.x;
          const total = (t.kids.get(c.id) || []).length;
          const shown = vis(c.id).length;
          const hit = q && isHit(p);
          const dot = statusOf(p);
          return (
            <div key={c.id} className="absolute" style={{ left: c.x, top: c.y, width: W, height: H }} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover((h) => (h === c.id ? null : h))}>
              <button onClick={() => onPerson(p)} className={`relative w-full h-full rounded-xl text-left px-4 pt-8 pb-2 shadow-sm hover:shadow-md transition ${hit ? "ring-4 ring-blue-500" : ""}`} style={{ background: st.bg, color: st.fg }} title={`${p.name_en} · ${titleOf(p)}`}>
                <span className="absolute right-3 top-2 text-[11px] font-semibold opacity-80 tabular-nums">{p.no}</span>
                <b className="block text-[15px] leading-tight uppercase truncate font-semibold tracking-wide">{p.name_en}</b>
                <span className="block text-[12px] leading-tight mt-1 truncate opacity-90">{titleOf(p)}</span>
              </button>
              {/* avatar tab on the top-left edge */}
              <div className="absolute z-[5] rounded-full flex items-center justify-center pointer-events-none" style={{ left: 18, top: -TAB, width: 2 * TAB + 6, height: 2 * TAB + 6, background: st.bg }}>
                <span className="relative w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-[12px] font-black" style={{ color: st.fg }}>
                  {initials(p.name_en)}
                  <i className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white" style={{ background: DOT[dot] }} title={LABEL[dot]} />
                </span>
              </div>
              {total > 0 && (
                <button onClick={(e) => { e.stopPropagation(); onToggle(c.id, shown === total); }} className={`absolute left-1/2 -translate-x-1/2 -bottom-3 z-10 min-w-[26px] h-[26px] px-1.5 rounded-full text-[11px] font-black text-white flex items-center justify-center shadow ring-2 ${dark ? "ring-slate-900" : "ring-white"} ${shown === total ? "bg-blue-700" : "bg-blue-500 hover:bg-blue-600"}`} title={shown === total ? "Close this team" : `Open ${total} direct reports`}>
                  {total}
                </button>
              )}
              {hover === c.id && (
                <div className="absolute right-2 -bottom-9 z-30 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-xl whitespace-nowrap" onPointerDown={(e) => e.stopPropagation()}>
                  <button onClick={(e) => { e.stopPropagation(); onQuick("payslip", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"><Receipt size={12} /> Payslip</button>
                  <button onClick={(e) => { e.stopPropagation(); onQuick("profile", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"><UserRound size={12} /> Profile</button>
                  <button onClick={(e) => { e.stopPropagation(); onQuick("leave", p); }} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold text-amber-700 hover:bg-amber-50"><CalendarX2 size={12} /> Leave</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {footer && <div className={`absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center gap-1.5 text-[11px] rounded-full px-3 py-1 border shadow ${dark ? "bg-slate-900/90 border-white/10 text-slate-300" : "bg-white/95 border-slate-200 text-slate-600"}`}>{footer(k)}</div>}
    </div>
  );
});

export default OrgChartPastel;
