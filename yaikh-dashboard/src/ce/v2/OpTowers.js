// CE v2 · Operation Library as towers that turn like the picker of an iPhone (Gamini, 2026-12-30): department → category →
// style → operation, each operation named in Khmer, English and Chinese, and one picture of its time beside them: the IE standard,
// the AI analysis and the difference. Every number comes from the operation's own record (opStore).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Warehouse, Scissors, Flower2, Stamp, Spool, WashingMachine, Sparkles, Package, BadgeCheck, LayoutGrid, Play, Zap, Timer, Pencil, Trash2, Film, Factory, Truck, Ruler, Wrench, Layers, Shirt, Recycle, Droplets, Puzzle, Plus, Check } from "lucide-react";
import { h, fmt } from "./kit";
import { DEPTS, STYLES, catsOf, lookOf, shapeOf } from "./setup";

const LOOK = {
  "": [LayoutGrid, "#475569", "#0f172a"], Warehouse: [Warehouse, "#94a3b8", "#475569"], Cutting: [Scissors, "#fb7185", "#e11d48"], Embroidery: [Flower2, "#a78bfa", "#7c3aed"], Printing: [Stamp, "#38bdf8", "#0284c7"], Sewing: [Spool, "#f472b6", "#db2777"],
  Washing: [WashingMachine, "#60a5fa", "#2563eb"], Finishing: [Sparkles, "#fdba74", "#ea580c"], Packing: [Package, "#fbbf24", "#b45309"], "Quality Control": [BadgeCheck, "#2dd4bf", "#0f766e"],
  // for the departments an admin adds
  factory: [Factory, "#a8a29e", "#57534e"], layers: [Layers, "#818cf8", "#4338ca"], shirt: [Shirt, "#e879f9", "#a21caf"], ruler: [Ruler, "#a3e635", "#4d7c0f"], wrench: [Wrench, "#9ca3af", "#374151"], truck: [Truck, "#4ade80", "#15803d"], droplets: [Droplets, "#22d3ee", "#0e7490"], recycle: [Recycle, "#34d399", "#047857"],
};
export const LOOKS = Object.keys(LOOK).filter(Boolean);
const faceOf = (d) => LOOK[d && lookOf(d)] || LOOK[""];
// not the site's helper-line font stack: that one is hidden when the page is in Khmer, and an operation keeps its three names
const KM = { fontFamily: "'Noto Sans Khmer','Khmer Sangam MN',sans-serif" };
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
/** A department as an app icon. */
export const DeptIcon = ({ d, look, size = 36 }) => { const [I, a, b] = look ? LOOK[look] || LOOK[""] : faceOf(d); return h("span", { className: "inline-flex shrink-0 items-center justify-center text-white", style: { width: size, height: size, borderRadius: size * 0.28, background: `linear-gradient(160deg, ${a}, ${b})`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.35), 0 1px 3px rgba(15,23,42,.25)" } }, h(I, { size: size * 0.54, strokeWidth: 2 })); };

// ---- garments, one line drawing each -------------------------------------------------------------------------
const TEE = "M14 7 L5 12 L8 19 L12 17 V35 H28 V17 L32 19 L35 12 L26 7 Q20 12 14 7Z", LONG = "M14 8 L6 13 L4 32 H9 L12 19 V35 H28 V19 L31 32 H36 L34 13 L26 8 Q20 13 14 8Z", PANTS = "M12 6 H28 L31 35 H22.5 L20 17 L17.5 35 H9Z";
const DRAW = {
  "": [["M8 8h10v10H8z M22 8h10v10H22z M8 22h10v10H8z M22 22h10v10H22z"]], "T-Shirt": [[TEE]], Polo: [[TEE], ["M14 7 L20 14 L26 7 M20 14 V21 M20 17h.1"]], Hoodie: [[LONG], ["M14 8 Q20 1 26 8 Q20 15 14 8Z M15 27 h10 l2 6 M15 27 l-2 6"]],
  Jacket: [[LONG], ["M20 11 V35 M15 25 h2.5 M22.5 25 H25"]], Pants: [[PANTS], ["M12 10 H28 M20 10 V17"]], Skirt: [["M13 8 H27 L33 32 H7Z"], ["M12.4 11.5 H27.6"]], "Tank top": [["M14 6 V13 Q14 17 10 18 V35 H30 V18 Q26 17 26 13 V6 H23 Q23 14 20 14 Q17 14 17 6Z"]], Jogger: [[PANTS], ["M12 10 H28 M10 32 h8 M22.4 32 H30.6"]], Leggings: [["M14 6 H26 L25 35 H21 L20 16 L19 35 H15Z"], ["M14 9.5 H26"]], Shorts: [["M10 10 H30 L32 28 H22 L20 19 L18 28 H8Z"], ["M10 14 H30"]], Dress: [["M15 6 V13 L16 17 L9 35 H31 L24 17 L25 13 V6 Q20 12 15 6Z"], ["M16 17 H24"]],
};
export const SHAPES = Object.keys(DRAW).filter(Boolean);
export const StyleIcon = ({ g, shape, size = 30, color = "#334155" }) => h("svg", { width: size, height: size, viewBox: "0 0 40 40", className: "shrink-0", "aria-hidden": true }, (DRAW[shape || (g && shapeOf(g)) || ""] || DRAW["T-Shirt"]).map(([d], i) => h("path", { key: i, d, fill: i ? "none" : color + "22", stroke: color, strokeWidth: 1.8, strokeLinejoin: "round", strokeLinecap: "round" })));

// ---- the turning tower -----------------------------------------------------------------------------------------
/** items: [{ k, ... }]; the item under the blue band is the chosen one: in the middle of a short tower, near the top of a tall one, so
 *  the space is filled with the next choices. When every choice fits in the tower they all stay in sight and the band turns instead. Turn it with a finger, the wheel, a drag or the arrow keys. */
export const Tower = ({ name, title, items, value, onChange, itemH, height, render, empty, tight, slim }) => {
  const box = useRef(null), timer = useRef(0), raf = useRef(0), held = useRef(false), drag = useRef(null), slid = useRef(false), was = useRef("");
  const at = Math.max(0, items.findIndex((x) => x.k === value)), tall = height > 320, fits = tall && items.length * itemH <= height, pad = fits ? 0 : tall ? itemH * 2 : (height - itemH) / 2, keys = items.map((x) => x.k).join("|");
  const now = useRef(); now.current = { items, value, onChange };
  const paint = () => { const el = box.current; if (!el) return; const mid = fits ? at : el.scrollTop / itemH;
    for (let i = 0; i < el.children.length; i++) { const c = el.children[i], d = i - mid, a = Math.abs(d); if (a > (tall ? 30 : 7)) { c.style.opacity = 0; continue; }
      c.style.opacity = tall ? Math.max(0.55, 1 - a * 0.05) : Math.max(0.12, 1 - a * 0.2); const turn = tall ? 4 : 13; c.style.transform = `perspective(700px) rotateX(${Math.max(-62, Math.min(62, d * -turn))}deg) scale(${Math.max(0.8, 1 - a * (tall ? 0.01 : 0.035))})`; } };
  const settle = () => { const el = box.current, n = now.current; if (!el || held.current || fits) return; const x = n.items[Math.max(0, Math.min(n.items.length - 1, Math.round(el.scrollTop / itemH)))]; if (x && x.k !== n.value) n.onChange(x.k); };
  const later = () => { clearTimeout(timer.current); timer.current = setTimeout(settle, 130); };
  useLayoutEffect(() => { const el = box.current; if (!el) return; const same = was.current === keys + height; was.current = keys + height; const top = fits ? 0 : at * itemH;
    if (Math.abs(el.scrollTop - top) > 1) el.scrollTo({ top, behavior: same && !calm() ? "smooth" : "auto" }); paint(); }, [at, keys, height, itemH, fits]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { clearTimeout(timer.current); cancelAnimationFrame(raf.current); }, []);
  const hold = (v) => () => { held.current = v; if (!v) later(); };
  const key = (e) => { const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 5, PageUp: at - 5, Home: 0, End: items.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const x = items[Math.max(0, Math.min(items.length - 1, to))]; if (x) onChange(x.k); };
  const down = (e) => { slid.current = false; if (!fits && e.pointerType === "mouse" && e.button === 0) drag.current = { y: e.clientY, top: box.current.scrollTop, moved: false }; };
  const move = (e) => { const d = drag.current; if (!d) return; if (!e.buttons) { up(); return; } const dy = e.clientY - d.y; if (!d.moved && Math.abs(dy) < 5) return;
    if (!d.moved) { d.moved = true; held.current = true; box.current.style.scrollSnapType = "none"; try { box.current.setPointerCapture(e.pointerId); } catch (x) { /* old browsers */ } } box.current.scrollTop = d.top - dy; };
  const up = () => { const d = drag.current; drag.current = null; if (!d || !d.moved) return; slid.current = true; held.current = false; /* the click that ends a drag chooses nothing */ const el = box.current; el.scrollTo({ top: Math.round(el.scrollTop / itemH) * itemH, behavior: "smooth" }); setTimeout(() => { slid.current = false; }, 0); setTimeout(() => { el.style.scrollSnapType = "y mandatory"; }, 380); later(); };
  const spin = useRef({ sum: 0, t: 0 });
  const wheel = (e) => { const w = spin.current, t = Date.now(); if (t - w.t > 300) w.sum = 0; w.sum += e.deltaY; if (Math.abs(w.sum) < 40 || t - w.t < 70) { if (!w.t) w.t = t; return; } const x = items[at + Math.sign(w.sum)]; w.sum = 0; w.t = t; if (x) onChange(x.k); };
  return h("section", { "data-tower": name, className: "flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white shadow-sm" },
    h("div", { className: "flex items-baseline justify-between gap-1 pt-3 pb-1 " + (tight ? "px-2.5" : "px-4") }, h("h3", { className: (tight ? "text-[12px]" : "text-[13px]") + " font-bold text-gray-900" }, title), !tight && h("span", { "data-no-i18n": true, className: "text-[11.5px] tabular-nums text-gray-400" }, items.length ? at + 1 + " / " + items.length : "0")),
    h("div", { className: "relative overflow-hidden rounded-b-2xl", style: { height } },
      items.length > 0 && h("div", { "aria-hidden": true, className: "pointer-events-none absolute rounded-xl " + (tight ? "inset-x-1" : "inset-x-2") + " bg-blue-50 ring-1 ring-blue-200", style: { top: fits ? at * itemH : pad, height: itemH, transition: calm() || !fits ? "none" : "top .22s ease-out" } }),
      items.length ? h("div", { ref: box, role: "listbox", tabIndex: 0, "aria-label": title, "aria-activedescendant": "tw-" + name + "-" + at, onKeyDown: key, onWheel: fits ? wheel : undefined, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onTouchStart: hold(true), onTouchEnd: hold(false), onTouchCancel: hold(false),
        onScroll: () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(paint); later(); },
        className: "yai-tower absolute inset-0 select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-blue-400 " + (fits ? "cursor-pointer overflow-hidden" : "cursor-grab overflow-y-auto active:cursor-grabbing"), style: { paddingTop: pad, paddingBottom: fits ? 0 : height - itemH - pad, scrollPaddingTop: pad, scrollSnapType: "y mandatory", scrollBehavior: "auto", scrollbarWidth: "none" } },
        items.map((x, i) => h("div", { key: x.k, id: "tw-" + name + "-" + i, role: "option", "aria-selected": i === at, "data-item": x.k || "all", onClick: () => { if (!slid.current) onChange(x.k); slid.current = false; }, className: "flex items-center " + (tight ? "px-1.5" : slim ? "px-3" : "px-4"), style: { height: itemH, scrollSnapAlign: "start", willChange: "transform" } }, render(x, i === at))))
        : h("div", { className: "flex h-full items-center justify-center px-6 text-center text-[12.5px] text-gray-500" }, empty)));
};

const Count = ({ n, slim }) => h("span", { "data-no-i18n": true, className: "ml-auto shrink-0 pl-1 text-[12px] tabular-nums text-gray-400" }, slim && n > 999 ? (n < 9950 ? (n / 1000).toFixed(1) : Math.round(n / 1000)) + "k" : n.toLocaleString("en-US"));
/** An operation's three names: Khmer, English, Chinese. The machine and the stitch are shown beside the time, not in the name. */
export const shortOp = (r) => { const p = r.op.split(" – "); return p.length > 2 ? p[0] + " – " + p[1] : r.op; };
export const Names = ({ r, big, center }) => h("div", { "data-no-i18n": true, className: "min-w-0 " + (center ? "text-center" : "") },
  r.km && h("div", { style: KM, className: (big ? "text-[21px] leading-[1.5]" : "truncate text-[13.5px] leading-[1.5]") + " font-bold text-gray-900" }, r.km),
  h("div", { className: big ? "text-[15px] font-semibold text-gray-800" : "truncate text-[12.5px] leading-snug text-gray-700 " + (r.km ? "" : "font-bold") }, big ? r.op + (r.part && !r.op.includes(r.part) ? " - " + r.part : "") : shortOp(r)),
  r.zh && h("div", { className: big ? "text-[13.5px] text-gray-500" : "truncate text-[11.5px] leading-snug text-gray-500" }, r.zh));

/** The three names on one line: Khmer first, then English, then Chinese; the whole name shows when the mouse rests on it. */
export const LineNames = ({ r }) => h("div", { "data-no-i18n": true, title: [r.km, r.op, r.zh].filter(Boolean).join("  ·  "), className: "relative top-px grid min-w-0 items-baseline gap-x-3", style: { gridTemplateColumns: "minmax(0,1.1fr) minmax(0,1.25fr) minmax(0,0.6fr)" } },
  h("span", { style: KM, className: "truncate text-[13.5px] font-bold leading-[1.7] text-gray-900" }, r.km), h("span", { className: "truncate text-[13px] text-gray-800" }, shortOp(r)), h("span", { className: "truncate text-[12.5px] text-gray-500" }, r.zh));

/** The operations: a long list, made for a factory's 10,000. Turning it only looks; a click or the arrow keys choose. Only the lines
 *  on the screen are drawn. */
/** `pick` = { has(code), add(r), take(code), open(r), locked }: the list of Garment Analysis, where an operation is dragged or pushed into the garment. */
const OpList = ({ items, value, onChange, height, line, tight, empty, pick }) => {
  const box = useRef(null), raf = useRef(0), [top, setTop] = useState(0), itemH = line ? 34 : 74;
  const at = Math.max(0, items.findIndex((x) => x.k === value)), page = Math.max(1, Math.floor(height / itemH) - 1);
  useLayoutEffect(() => { const el = box.current; if (!el) return; const y = at * itemH; if (y < el.scrollTop || y + itemH > el.scrollTop + height) el.scrollTop = Math.max(0, y - (height - itemH) / 2); setTop(el.scrollTop); }, [at, items, height, itemH]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const key = (e) => { const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + page, PageUp: at - page, Home: 0, End: items.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const x = items[Math.max(0, Math.min(items.length - 1, to))]; if (x) onChange(x.k); };
  const from = Math.max(0, Math.floor(top / itemH) - 6), to = Math.min(items.length, Math.ceil((top + height) / itemH) + 6);
  const time = (r) => (r.smv ? h("span", { "data-no-i18n": true, className: "text-[14px] font-bold tabular-nums text-gray-900" }, fmt(r.smv * 60, 1) + " s") : h("span", { className: "text-[11.5px] font-semibold text-orange-600" }, "Pending AI"));
  const code = (r) => h("span", { "data-no-i18n": true, className: "truncate font-mono text-[11px] font-semibold text-blue-700" }, r.code);
  return h("section", { "data-tower": "op", className: "flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white shadow-sm" },
    h("div", { className: "flex items-baseline justify-between gap-1 pt-3 pb-1 " + (tight ? "px-2.5" : "px-4") }, h("h3", { className: "text-[13px] font-bold text-gray-900" }, "Operation"), h("span", { "data-no-i18n": true, className: "text-[11.5px] tabular-nums text-gray-400" }, items.length ? (at + 1).toLocaleString("en-US") + " / " + items.length.toLocaleString("en-US") : "0")),
    items.length ? h("div", { ref: box, role: "listbox", tabIndex: 0, "aria-label": "Operation", "aria-activedescendant": "tw-op-" + at, onKeyDown: key, onScroll: () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => box.current && setTop(box.current.scrollTop)); },
      className: "relative overflow-y-auto overscroll-contain rounded-b-2xl outline-none focus-visible:ring-2 focus-visible:ring-blue-400", style: { height, scrollbarWidth: "thin", scrollBehavior: "auto" } },
      h("div", { className: "relative", style: { height: items.length * itemH } }, items.slice(from, to).map(({ k, r }, j) => { const i = from + j, on = i === at;
        return h("div", { key: k, id: "tw-op-" + i, role: "option", "aria-selected": on, "aria-setsize": items.length, "aria-posinset": i + 1, "data-item": k, onClick: () => onChange(k), onDoubleClick: pick ? () => pick.open(r) : undefined, draggable: !!pick && !pick.locked && !pick.has(r.code), onDragStart: pick ? (e) => { e.dataTransfer.effectAllowed = "copy"; e.dataTransfer.setData("text/plain", "op:" + r.code); pick.drag(r.code); } : undefined, onDragEnd: pick ? () => pick.drag(null) : undefined, className: "absolute inset-x-2 flex cursor-pointer items-center gap-3 px-3 " + (on ? "rounded-lg bg-blue-50 ring-1 ring-inset ring-blue-300" : "border-b border-gray-100 hover:bg-slate-50"), style: { top: i * itemH, height: itemH } },
          h("div", { className: "min-w-0 flex-1" }, h(line ? LineNames : Names, { r })),
          line ? [h("span", { key: "c", className: "flex w-[76px] shrink-0 justify-end" }, code(r)), h("span", { key: "t", className: "w-[62px] shrink-0 whitespace-nowrap text-right" }, time(r))] : h("div", { className: "flex shrink-0 flex-col text-right" }, code(r), time(r)), pick && h(Put, { r, pick })); })))
      : h("div", { className: "flex items-center justify-center px-6 text-center text-[12.5px] text-gray-500", style: { height } }, empty));
};

export const inOrder = (rows) => { const o = (r) => DEPTS.indexOf(r.dept) * 100 + catsOf(r.dept).indexOf(r.cat); return rows.slice().sort((a, b) => o(a) - o(b) || a.code.localeCompare(b.code)); };
/** An operation without a style (spreading, packing…) is done for every style. */
export const forStyle = (r, g) => !g || !r.garment || r.garment === g;
/** The admin's styles, those without an operation of their own too, then any other style found in the records. */
export const stylesOf = (rows) => [...STYLES, ...new Set(rows.map((r) => r.garment).filter((g) => g && !STYLES.includes(g)))];

const Put = ({ r, pick }) => { const on = pick.has(r.code), label = on ? "Already in the garment, click to take it out" : "Add to the garment";
  return h("button", { type: "button", "data-put": r.code, "aria-label": label, title: label, "aria-pressed": on, disabled: pick.locked, onClick: (e) => { e.stopPropagation(); if (on) pick.take(r.code); else pick.add(r); }, onDoubleClick: (e) => e.stopPropagation(), className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-40 " + (on ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-300 bg-white text-blue-700 enabled:hover:border-blue-600 enabled:hover:bg-blue-600 enabled:hover:text-white") }, h(on ? Check : Plus, { size: 16 })); };

export const Towers = ({ pick, rows, cats, styles, dept, setDept, cat, setCat, style, setStyle, op, setOp, size, height, roomy }) => {
  const is = (d, c, g) => (r) => (!d || r.dept === d) && (!c || r.cat === c) && forStyle(r, g);
  const depts = useMemo(() => ["", ...DEPTS].map((d) => ({ k: d, n: rows.filter(is(d, "", style)).length })), [rows, style]);
  const kinds = useMemo(() => ["", ...cats].map((c) => ({ k: c, n: rows.filter(is(dept, c, style)).length })), [rows, cats, dept, style]);
  const gs = useMemo(() => ["", ...styles].map((g) => ({ k: g, n: rows.filter(is(dept, cat, g)).length })), [rows, styles, dept, cat]);
  const ops = useMemo(() => rows.filter(is(dept, cat, style)).map((r) => ({ k: r.id, r })), [rows, dept, cat, style]);
  const full = size === "full", phone = size === "phone", H = full ? height : 208;
  // on a phone the picture stands above the word, so three towers fit side by side
  const item = (x, on, pic, word) => h("div", { className: "flex w-full min-w-0 items-center " + (phone ? "flex-col justify-center gap-0.5 text-center" : roomy ? "gap-2.5" : "gap-2") + (x.n ? "" : " opacity-50") }, pic,
    h("span", { className: "min-w-0 leading-tight " + (phone ? "text-[11.5px] " : roomy ? "text-[14px] " : "text-[13px] ") + (on ? "font-bold text-gray-900" : "font-medium text-gray-700") }, word), !phone && h(Count, { n: x.n, slim: !roomy }));
  // the three choices keep the width their words need; the operations take all the rest
  const four = (roomy ? "212px 196px 156px" : "170px 142px 138px") + " minmax(0,1fr)";
  return h("div", { className: "grid " + (phone ? "gap-2" : "gap-3"), style: { gridTemplateColumns: full ? four : "repeat(3, minmax(0,1fr))" } },
    h("style", null, ".yai-tower::-webkit-scrollbar{display:none}"),
    h(Tower, { slim: full && !roomy, name: "dept", title: "Department", tight: phone, items: depts, value: dept, onChange: setDept, itemH: 52, height: H, render: (x, on) => item(x, on, h(DeptIcon, { d: x.k, size: phone ? 24 : roomy ? 34 : 28 }), x.k || "All departments") }),
    h(Tower, { slim: full && !roomy, name: "cat", title: "Category", tight: phone, items: kinds, value: cat, onChange: setCat, itemH: 52, height: H, render: (x, on) => item(x, on, phone ? null : h("span", { "aria-hidden": true, className: "h-2.5 w-2.5 shrink-0 rounded-full", style: { background: faceOf(dept)[2], opacity: on ? 1 : 0.45 } }), x.k || "All Categories") }),
    h(Tower, { slim: full && !roomy, name: "style", title: "Style", tight: phone, items: gs, value: style, onChange: setStyle, itemH: 52, height: H, render: (x, on) => item(x, on, h(StyleIcon, { g: x.k, size: phone ? 24 : roomy ? 30 : 24, color: on ? "#1d4ed8" : "#475569" }), x.k || "All styles") }),
    h("div", { className: "min-w-0", style: full ? undefined : { gridColumn: "1 / -1" } }, h(OpList, { items: ops, value: op, onChange: setOp, line: !phone && !pick, pick, tight: phone, height, empty: "No operation here. Try another category, style or search word." })));
};

// ---- one operation, its time as a picture ------------------------------------------------------------------------
const Ring = ({ pct, px = 136 }) => { const R = 52, C = 2 * Math.PI * R, c = pct == null ? "#cbd5e1" : pct >= 95 ? "#059669" : pct >= 85 ? "#d97706" : "#dc2626";
  return h("div", { className: "relative shrink-0", style: { width: px, height: px } }, h("svg", { viewBox: "0 0 128 128", className: "h-full w-full -rotate-90", "aria-hidden": true }, h("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: "#eef2f7", strokeWidth: 12 }), pct != null && h("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: c, strokeWidth: 12, strokeLinecap: "round", strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(1, pct / 100)), style: { transition: calm() ? "none" : "stroke-dashoffset .5s ease-out, stroke .3s" } })),
    h("div", { className: "absolute inset-0 flex flex-col items-center justify-center" }, h("span", { "data-no-i18n": true, className: (px < 120 ? "text-[21px]" : "text-[27px]") + " font-extrabold tabular-nums leading-none text-gray-900" }, pct == null ? "–" : pct + "%"), h("span", { className: "mt-1 text-[11.5px] text-gray-500" }, "Efficiency"))); };
const Bar = ({ label, sub, min, max, tone, light, parts, none }) => h("div", null,
  h("div", { className: "flex flex-wrap items-baseline gap-x-2" }, h("span", { className: "text-[12.5px] font-bold", style: { color: tone } }, label), h("span", { className: "text-[11.5px] text-gray-500" }, sub),
    min ? h("span", { "data-no-i18n": true, className: "ml-auto text-[20px] font-extrabold tabular-nums leading-none text-gray-900" }, fmt(min * 60, 1), h("span", { className: "ml-0.5 text-[12px] font-semibold text-gray-500" }, "s")) : null),
  h("div", { className: "mt-1.5 h-5 overflow-hidden rounded-full", style: { background: light } }, min ? h("div", { className: "flex h-full overflow-hidden rounded-full", style: { width: (min / max) * 100 + "%", background: tone, transition: calm() ? "none" : "width .5s ease-out" } }, parts ? h("span", { className: "ml-auto h-full", style: { width: parts + "%", background: "repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 3px, transparent 3px 7px)" } }) : null) : null),
  h("div", { className: "mt-1 flex flex-wrap gap-x-4 text-[11.5px] text-gray-500" }, min ? [h("span", { key: "m", "data-no-i18n": true, className: "tabular-nums" }, fmt(min, 4) + " min"), h("span", { key: "p" }, h("b", { "data-no-i18n": true, className: "tabular-nums text-gray-800" }, Math.round(60 / min)), " ", h("span", null, "pieces per hour"))] : h("span", null, none)));
const Fact = ({ l, children }) => h("div", { className: "min-w-0" }, h("dt", { className: "text-[11px] text-gray-500" }, l), h("dd", { className: "truncate text-[13px] font-semibold text-gray-900" }, children));

export const OpCard = ({ r, height, slim, clip, extra, onMotions, onAi, onStudy, onEdit, onDelete, onTick, onVideos }) => {
  const both = r.smv && r.std, diff = both ? (r.smv - r.std) * 60 : null, off = both ? ((r.smv - r.std) / r.std) * 100 : null, top = Math.max(r.smv || 0, r.std || 0) * 1.08 || 1;
  const verdict = off == null ? null : Math.abs(off) <= 5 ? ["on standard", "bg-emerald-50 text-emerald-800"] : off > 0 ? ["slower than standard", off > 15 ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"] : ["faster than standard", "bg-sky-50 text-sky-800"];
  const act = (I, label, on, cls) => h("button", { type: "button", onClick: on, className: "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold " + cls }, h(I, { size: 15 }), h("span", null, label));
  const hatch = { background: "repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 3px, transparent 3px 7px), #059669" };
  const quiet = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";
  const film = clip && h("button", { type: "button", onClick: onAi, "aria-label": "AI Study", className: "group relative h-[92px] w-[150px] shrink-0 overflow-hidden rounded-xl bg-black" }, h("img", { src: clip, alt: "", className: "h-full w-full object-cover opacity-90 group-hover:opacity-100" }), h("span", { className: "absolute inset-0 m-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-violet-700" }, h(Play, { size: 18, fill: "currentColor" })));
  return h("section", { "data-op-card": r.code, className: "flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white shadow-sm", style: height ? { height } : undefined },
    h("div", { className: "flex min-h-0 flex-1 flex-col " + (height ? "overflow-y-auto" : "") },
    h("div", { className: "flex flex-wrap items-start gap-3 p-4 pb-3" }, h(DeptIcon, { d: r.dept, size: slim ? 40 : 54 }),
      h("div", { className: "min-w-0 flex-1 basis-[200px]" }, h("span", { "data-no-i18n": true, className: "font-mono text-[12px] font-bold text-blue-700" }, r.code), h(Names, { r, big: true })),
      !slim && film),
    h("dl", { className: "mx-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl bg-slate-50 p-3 " + (slim ? "" : "sm:grid-cols-3") },
      h(Fact, { l: "Department" }, r.dept), h(Fact, { l: "Category" }, r.cat), h(Fact, { l: "Style" }, h("span", { className: "inline-flex items-center gap-1" }, h(StyleIcon, { g: r.garment, size: 18 }), h("span", null, r.garment || "All styles"))),
      h(Fact, { l: "Machine" }, h("span", { title: r.machine }, r.machine || "–")), h(Fact, { l: "Times on one garment" }, h("span", { "data-no-i18n": true }, r.freq)), h(Fact, { l: "Last timed" }, h("span", { "data-no-i18n": true }, r.date || "–"))),
    extra,
    h("div", { className: "flex flex-1 flex-wrap items-center gap-x-6 gap-y-4 p-4 " + (slim ? "content-start" : "") }, h(Ring, { px: slim ? 104 : 136, pct: both ? Math.round((r.std / r.smv) * 100) : null }), slim && film,
      h("div", { className: "min-w-0 flex-1 basis-[260px] space-y-3.5" },
        h(Bar, { label: "IE standard", sub: "time given by IE", min: r.std, max: top, tone: "#7c3aed", light: "#f5f3ff", none: "not set" }),
        h(Bar, { label: r.ai || !r.smv ? "AI analysis" : "Hand timing", sub: r.ai || !r.smv ? "time measured from the video" : "time taken with the stopwatch", min: r.smv, max: top, tone: "#059669", light: "#ecfdf5", parts: r.obs && r.allow ? (r.allow / (100 + r.allow)) * 100 : 0, none: "Waiting for the first AI study" }),
        verdict && h("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 text-[12.5px] " + verdict[1] }, h("b", { "data-no-i18n": true, className: "text-[15px] tabular-nums" }, (diff > 0 ? "+" : "") + fmt(diff, 1) + " s"), h("span", null, "per piece"), h("b", { "data-no-i18n": true, className: "tabular-nums" }, (off > 0 ? "+" : "") + fmt(off, 1) + "%"), h("span", { className: "font-semibold" }, verdict[0])),
        r.smv ? h("div", { className: "flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-gray-600" }, [["Pieces timed", r.cycles], ["Observed time", r.obs ? fmt(r.obs * 60, 1) + " s" : "–"], ["Allowance", (r.allow || 0) + "%"]].map(([l, v]) => h("span", { key: l }, l === "Allowance" && h("span", { "aria-hidden": true, className: "mr-1 inline-block h-2.5 w-4 rounded-sm align-middle", style: hatch }), h("span", null, l), " ", h("b", { "data-no-i18n": true, className: "tabular-nums text-gray-900" }, v)))) : null))),
    h("div", { className: "flex flex-wrap items-center gap-2 border-t border-gray-100 px-4 py-3" },
      r.hand ? act(Timer, "Time study", onStudy, "bg-violet-600 text-white hover:bg-violet-700") : act(Zap, "AI Study", onAi, "bg-violet-600 text-white hover:bg-violet-700"), onMotions && act(Puzzle, "Motion codes", onMotions, quiet), act(Pencil, "Edit", onEdit, quiet), act(Trash2, "Delete", onDelete, "text-red-600 hover:bg-red-50"),
      r.videos > 0 && h("span", { className: "ml-auto flex items-center gap-3" }, h("button", { type: "button", onClick: onVideos, className: "inline-flex items-center gap-1 text-[12px] font-semibold text-blue-700 hover:underline" }, h(Film, { size: 14 }), h("span", { "data-no-i18n": true }, r.videos), h("span", null, r.videos > 1 ? "videos" : "video")), h("label", { className: "inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-gray-700" }, h("input", { type: "checkbox", checked: !!r.sel, onChange: onTick }), h("span", null, "Pick for video analysis")))));
};
