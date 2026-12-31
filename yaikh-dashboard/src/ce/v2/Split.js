// CE v2 · two panes with a bar between them that the user moves left or right (Gamini, 2026-12-31): with the mouse, a finger or the
// arrow keys; a double click puts it back. The place is remembered in this browser.
import { useRef, useState } from "react";
import { h } from "./kit";

const BAR = 16;
const readW = (id) => { try { const v = Number(localStorage.getItem("yai-ce-split-" + id)); return v > 0 ? v : null; } catch (e) { return null; } };
const keepW = (id, v) => { try { if (v) localStorage.setItem("yai-ce-split-" + id, String(v)); else localStorage.removeItem("yai-ce-split-" + id); } catch (e) { /* storage closed */ } };
/** left(width) and right(width) draw the panes; def = the right pane's first width. */
export const Split = ({ id, width, def, minL, minR, left, right }) => {
  const [w, setW] = useState(() => readW(id)), [on, setOn] = useState(false), from = useRef(null);
  const max = Math.max(minR, width - minL - BAR), clamp = (v) => Math.round(Math.max(minR, Math.min(max, v))), r = clamp(w || def), go = (v, done) => { const c = clamp(v); setW(c); if (done) keepW(id, c); };
  const down = (e) => { if (e.button > 0) return; from.current = { x: e.clientX, r }; setOn(true); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* old browsers */ } e.preventDefault(); };
  const move = (e) => { if (from.current) go(from.current.r + from.current.x - e.clientX); };
  const up = (e) => { if (!from.current) return; go(from.current.r + from.current.x - e.clientX, true); from.current = null; setOn(false); };
  const key = (e) => { const d = { ArrowLeft: 32, ArrowRight: -32 }[e.key]; if (d) { e.preventDefault(); go(r + d, true); } else if (e.key === "Home" || e.key === "Enter") { e.preventDefault(); setW(null); keepW(id, null); } };
  return h("div", { className: "grid items-stretch", style: { gridTemplateColumns: `minmax(0,1fr) ${BAR}px ${r}px`, userSelect: on ? "none" : undefined } },
    h("div", { className: "min-w-0" }, left(width - r - BAR)),
    h("div", { role: "separator", tabIndex: 0, "data-split": id, "aria-orientation": "vertical", "aria-label": "Move left or right to change the width", title: "Move left or right to change the width", "aria-valuenow": r, "aria-valuemin": minR, "aria-valuemax": max, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onDoubleClick: () => { setW(null); keepW(id, null); }, onKeyDown: key,
      className: "group relative flex cursor-col-resize touch-none items-center justify-center outline-none" },
      h("span", { "aria-hidden": true, className: "absolute inset-y-2 w-0.5 rounded-full transition-colors " + (on ? "bg-blue-600" : "bg-transparent group-hover:bg-blue-400 group-focus-visible:bg-blue-600") }),
      h("span", { "aria-hidden": true, className: "relative flex h-14 w-2.5 flex-col items-center justify-center gap-1 rounded-full border shadow-sm transition-colors " + (on ? "border-blue-600 bg-blue-600" : "border-gray-300 bg-white group-hover:border-blue-500 group-focus-visible:border-blue-600") }, [0, 1, 2].map((i) => h("span", { key: i, className: "h-1 w-1 rounded-full " + (on ? "bg-white" : "bg-gray-400 group-hover:bg-blue-500") })))),
    h("div", { className: "min-w-0" }, right(r)));
};
