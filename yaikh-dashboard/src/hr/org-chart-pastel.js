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
import { UserRound, CalendarX2 } from "lucide-react";
import { subtree } from "../yhr/org-tree";
import { initials, titleOf, LABEL } from "../yhr/org-chart-kit";

const W = 214, H = 86, TAB = 20, VG = 50, HG = 16, CG = 26, RG = 30, PAD = 14;
/** Demo faces: generated portraits kept in our repo (public/IMG/org-faces, f01–f16 and m01–m21, older faces first).
 *  Only GM, managers and supervisors get one, each a different face matched to sex; leaders, staff and workers
 *  show initials, so no face repeats on screen. */
const FACE_N = { f: 16, m: 21 };
// demo given names → sex (the seeded sex field is random for some people); else the employee's sex field
const FEMALE = /^(srey\w*|thida|bopha|kanha|leakhena|sophea|sopheap|malis|maria|channary|chanthou|kunthea|sokunthea|dalin|pisey|nita|chenda|sotheary|theary|ratana|rachana|kalyan|sophy|lina|mey|sreymom|sreypov|vanny|navy|kanika|monika|sokhim|thyda)$/;
const MALE = /^(vibol|vuthy|dara|rithy|piseth|sambath|makara|vannak|kimheng|sokhom|guoqiang|wei|lei|nimal|kasun|ji-hoon|chee|keong|hai|samnang|virak|vichea|sopheak|visal|ratanak|chamroeun|bunthoeun|kosal|veasna|rotanak|fernando|perera)$/;
export function sexOf(p) {
  const ws = String(p?.name_en || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (ws.some((w) => FEMALE.test(w))) return "f";
  if (ws.some((w) => MALE.test(w))) return "m";
  return String(p?.sex || "").toUpperCase().startsWith("F") ? "f" : "m";
}
const FACE_LEVELS = new Set(["corporate", "gm", "management", "supervisory"]);
const RANK = { corporate: 0, gm: 0, management: 1, supervisory: 2 };
export function faceMap(t, byNo) {
  const ids = [...t.byId.keys()].filter((id) => FACE_LEVELS.has(t.byId.get(id)?.level) && byNo.get(id))
    .sort((a, b) => RANK[t.byId.get(a).level] - RANK[t.byId.get(b).level] || String(a).localeCompare(String(b)));
  const used = { f: 0, m: 0 }; const out = new Map();
  for (const id of ids) {
    const sx = sexOf(byNo.get(id));
    if (used[sx] >= FACE_N[sx]) continue; // more seniors than faces: the rest keep initials
    used[sx] += 1;
    out.set(id, `${process.env.PUBLIC_URL || ""}/IMG/org-faces/${sx}${String(used[sx]).padStart(2, "0")}.webp`);
  }
  return out;
}
function Face({ p, src, size, fg, text }) {
  const [bad, setBad] = useState(false);
  if (bad || !src) return <span className="font-black" style={{ color: fg, fontSize: text }}>{initials(p.name_en)}</span>;
  return <img src={src} alt="" draggable={false} onError={() => setBad(true)} className="rounded-full object-cover" style={{ width: size, height: size }} />;
}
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

/** Compact layout. vis(id) → visible child ids. Returns { cards, frames, paths, w, h }.
 *  Up to 6 leaf reports: two columns either side of one trunk. 7 or more (a big team): a framed grid of
 *  small cards under the person, so 73 packers stay a compact block, not one long column. */
const GRID_MIN = 7, SW = 176, SH2 = 60, GX2 = 12, GY2 = 22, GP = 14;
const gridCols = (n) => Math.min(8, Math.max(3, Math.ceil(Math.sqrt(n * 1.8))));
function compact(rootIds, vis, levelOf) {
  const cards = [], paths = [], frames = [];
  const kidsV = (id) => vis(id);
  const isLeaf = (id) => kidsV(id).length === 0;
  const blockSize = (ids) => {
    if (ids.length >= GRID_MIN) { const c = gridCols(ids.length), r = Math.ceil(ids.length / c); return { w: c * SW + (c - 1) * GX2 + 2 * GP, h: r * SH2 + (r - 1) * GY2 + 2 * GP + 8 }; }
    const rows = Math.ceil(ids.length / 2);
    return ids.length === 1 ? { w: W, h: H } : { w: 2 * W + CG, h: rows * H + (rows - 1) * RG };
  };
  const measure = (id) => {
    const ks = kidsV(id);
    if (!ks.length) return { w: W, h: H };
    if (ks.every(isLeaf)) { const b = blockSize(ks); return { w: Math.max(W, b.w), h: H + VG + b.h }; }
    const parts = groups(id).map((g) => (g.block ? blockSize(g.ids) : measure(g.id)));
    const sw = parts.reduce((a, p) => a + p.w, 0) + HG * (parts.length - 1);
    return { w: Math.max(W, sw), h: H + VG + Math.max(...parts.map((p) => p.h)) };
  };
  // a node with open teams: leaf reports gather in one block, teams sit beside it
  const groups = (id) => {
    const ks = kidsV(id); const leaves = ks.filter(isLeaf), inner = ks.filter((k) => !isLeaf(k));
    const out = inner.map((k) => ({ id: k }));
    if (leaves.length) out.unshift({ block: true, ids: leaves });
    return out;
  };
  const card = (id, x, y, small) => { cards.push({ id, x, y, w: small ? SW : W, h: small ? SH2 : H, small: !!small, level: levelOf(id) }); };
  // leaf reports under a trunk at tx starting at y0; the trunk starts at ty (parent bottom or bus)
  const leafBlock = (ids, tx, y0, ty, owner) => {
    if (ids.length >= GRID_MIN) {
      const b = blockSize(ids), c = gridCols(ids.length);
      const fx = tx - b.w / 2;
      frames.push({ x: fx, y: y0, w: b.w, h: b.h, owner, n: ids.length });
      paths.push(`M${tx},${ty}V${y0}`);
      ids.forEach((id, i) => card(id, fx + GP + (i % c) * (SW + GX2), y0 + GP + 8 + Math.floor(i / c) * (SH2 + GY2), true));
      return;
    }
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
      leafBlock(ks, cx, y0 + H + VG, y0 + H, id);
      return cx;
    }
    const gs = groups(id);
    const sizes = gs.map((g) => (g.block ? blockSize(g.ids) : measure(g.id)));
    const sw = sizes.reduce((a, p) => a + p.w, 0) + HG * (gs.length - 1);
    let x = x0 + (m.w - sw) / 2; const cy0 = y0 + H + VG; const centers = [];
    gs.forEach((g, i) => {
      if (g.block) { const c = x + sizes[i].w / 2; leafBlock(g.ids, c, cy0, cy0 - VG / 2, id); centers.push({ c, block: true }); }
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
  return { cards, frames, paths: paths.join(""), w: x - HG * 2 + PAD, h: maxH + PAD * 2 + TAB };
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
  // default view: the top three rows (the person at the top, their reports, and the next row); badges open more
  const depthOf = useMemo(() => {
    const top = focus || t.root; const memo = new Map([[top, 0]]);
    const d = (id) => { if (memo.has(id)) return memo.get(id); const b = t.boss.get(id); const v = b == null ? 0 : d(b) + 1; memo.set(id, v); return v; };
    return d;
  }, [t, focus]);
  const vis = useCallback((id) => {
    const all = t.kids.get(id) || [];
    let ks;
    if (shut.has(id)) ks = [];
    else if (open.has(id) || showAll) ks = all;
    else if (hitSet) ks = all.filter((k) => hitSet.has(k) || OPEN_BY_DEFAULT.has(levelOf(k)));
    else ks = depthOf(id) < 2 ? all.filter((k) => OPEN_BY_DEFAULT.has(levelOf(k))) : [];
    if (side && id === t.root && !focus) ks = ks.filter((k) => t.sideOf(k) === side);
    return ks;
  }, [t, open, shut, showAll, hitSet, side, focus, levelOf, depthOf]);
  const L = useMemo(() => {
    const roots = focus ? [focus] : [t.root, ...t.co];
    return compact(roots, (id) => (t.co.includes(id) ? [] : vis(id)), levelOf);
  }, [t, focus, vis, levelOf]);

  const faces = useMemo(() => faceMap(t, byNo), [t, byNo]);
  const totalOf = useCallback((id) => subtree(t, id).length - 1, [t]);
  const panTo = useRef(null);
  const toggle = (id, isOpen) => { panTo.current = { id, opening: !isOpen }; onToggle(id, isOpen); };
  const wrap = useRef(null);
  const [view, setView] = useState({ k: 0, x: 0, y: 0 });
  const [hover, setHover] = useState(null);
  const vRef = useRef(view); vRef.current = view;
  const fitView = useCallback(() => {
    const w = wrap.current; if (!w) return { k: 1, x: 0, y: 0 };
    const cw = w.clientWidth - 12, ch = w.clientHeight - 46; // 46: room for the footer pill
    const k = Math.max(0.15, Math.min(1.35, cw / L.w, ch / L.h));
    return { k, x: (w.clientWidth - L.w * k) / 2, y: Math.max(0, (ch - L.h * k) / 2) };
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
    setView({ k, x: w.clientWidth / 2 - (c.x + c.w / 2) * k, y: w.clientHeight / 2 - (c.y + c.h / 2) * k });
  }, [q, L]); // eslint-disable-line react-hooks/exhaustive-deps
  // after opening a team: pan (same zoom) so the person and the people under them are in view
  useLayoutEffect(() => {
    const tg = panTo.current; const w = wrap.current;
    if (!tg || !w) return;
    panTo.current = null;
    const id = tg.id;
    // the whole chart still fits at a readable size → refit; closing a team → refit; else pan to the opened team
    const fit = fitView();
    if (!tg.opening || fit.k >= 0.72) { setView(fit); return; }
    const own = L.cards.find((c) => c.id === id); if (!own) return;
    const box = [own, ...L.cards.filter((c) => t.boss.get(c.id) === id), ...L.frames.filter((f) => f.owner === id)];
    const x0 = Math.min(...box.map((b) => b.x)), x1 = Math.max(...box.map((b) => b.x + (b.w || W)));
    const y0 = Math.min(...box.map((b) => b.y)) - TAB - 10, y1 = Math.max(...box.map((b) => b.y + (b.h || H)));
    let k = vRef.current.k || 1;
    const fitK = Math.min((w.clientWidth - 40) / (x1 - x0), (w.clientHeight - 60) / (y1 - y0));
    if (fitK < k) k = Math.max(0.35, fitK);
    const bw = (x1 - x0) * k, bh = (y1 - y0) * k;
    setView({ k, x: bw < w.clientWidth ? (w.clientWidth - bw) / 2 - x0 * k : 20 - x0 * k, y: bh < w.clientHeight - 40 ? Math.max(10, (w.clientHeight - 40 - bh) / 2) - y0 * k : 10 - y0 * k });
  }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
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
        {L.frames.map((f) => <div key={`f${f.owner}`} className={`absolute rounded-2xl border border-dashed ${dark ? "border-white/20 bg-white/[0.03]" : "border-slate-300 bg-white/60"}`} style={{ left: f.x, top: f.y, width: f.w, height: f.h }}><span className={`absolute left-3 top-1 text-[10px] font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>{byNo.get(f.owner)?.name_en} · {f.n}</span></div>)}
        {L.cards.map((c) => {
          const p = byNo.get(c.id); if (!p) return null;
          const st = CARD[c.level] || CARD.x;
          const direct = (t.kids.get(c.id) || []).length;
          const shown = vis(c.id).length;
          const isOpen = direct > 0 && shown === direct;
          const hit = q && isHit(p);
          const dot = statusOf(p);
          const sm = c.small;
          return (
            <div key={c.id} className="absolute" style={{ left: c.x, top: c.y, width: c.w, height: c.h }} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover((h) => (h === c.id ? null : h))}>
              <button onClick={() => onPerson(p)} className={`relative w-full h-full rounded-xl text-left shadow-sm hover:shadow-md transition ${sm ? "pl-12 pr-2 pt-2 pb-1" : "px-3.5 pt-7 pb-2"} ${hit ? "ring-4 ring-blue-500" : ""}`} style={{ background: st.bg, color: st.fg }} title={`${p.name_en} · ${titleOf(p)}`}>
                <span className={`absolute right-2 top-1.5 font-semibold opacity-70 tabular-nums ${sm ? "text-[8.5px]" : "text-[11px] right-3 top-2"}`}>{p.no}</span>
                <b className={`block leading-tight uppercase truncate font-semibold tracking-wide ${sm ? "text-[11.5px] mt-2.5" : "text-[16px]"}`}>{p.name_en}</b>
                <span className={`block leading-tight truncate opacity-90 ${sm ? "text-[10px] mt-0.5" : "text-[13px] mt-0.5"}`}>{titleOf(p)}</span>
              </button>
              {/* avatar: a tab on the top-left edge (small cards: inside, left) */}
              {sm ? (
                <span className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center pointer-events-none" style={{ color: st.fg }}>
                  <Face p={p} src={faces.get(c.id)} size={32} fg={st.fg} text={10} />
                  <i className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white" style={{ background: DOT[dot] }} />
                </span>
              ) : (
                <div className="absolute z-[5] rounded-full flex items-center justify-center pointer-events-none" style={{ left: 18, top: -TAB, width: 2 * TAB + 6, height: 2 * TAB + 6, background: st.bg }}>
                  <span className="relative w-10 h-10 rounded-full bg-white/80 flex items-center justify-center" style={{ color: st.fg }}>
                    <Face p={p} src={faces.get(c.id)} size={40} fg={st.fg} text={12} />
                    <i className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white" style={{ background: DOT[dot] }} title={LABEL[dot]} />
                  </span>
                </div>
              )}
              {direct > 0 && (
                <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggle(c.id, isOpen); }}
                  className={`absolute left-1/2 -translate-x-1/2 z-20 cursor-pointer rounded-full font-black text-white flex items-center justify-center gap-0.5 shadow-md ring-2 ${sm ? "-bottom-3 h-[22px] min-w-[34px] px-1.5 text-[10px]" : "-bottom-4 h-[30px] min-w-[44px] px-2 text-[12px]"} ${dark ? "ring-slate-900" : "ring-white"} ${isOpen ? "bg-blue-800" : "bg-blue-500 hover:bg-blue-600"}`}
                  title={`${direct} direct · ${totalOf(c.id)} total — ${isOpen ? "click to close" : "click to show the people under"}`}>
                  {direct}<span className="text-[9px] leading-none">{isOpen ? "▴" : "▾"}</span>
                </button>
              )}
              {hover === c.id && (
                <div className="absolute right-1 -top-8 z-30 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-xl whitespace-nowrap" onPointerDown={(e) => e.stopPropagation()}>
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
