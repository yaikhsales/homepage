// CE v2 · AI Motion — the Two-Handed Process Chart built from the live engine's hand elements.
// Each hand's track (LiveStage.js) is a list of elements {k, from, to}. Rows are the time slices where either hand
// changes element, so the left and right columns line up in time like a classic two-hand chart. The symbol columns
// (○ operation · ⇨ transport · D delay · ▽ hold · □ inspect) get a zig-zag line per hand; the row under the playing
// video is highlighted and a click seeks the video to that element.
import React, { useEffect, useMemo, useRef } from "react";

const h = React.createElement;
export const TMU_PER_S = 27.78;
export const SYMS = ["op", "tr", "dl", "hd", "in"];
export const SYM_CH = { op: "○", tr: "⇨", dl: "D", hd: "▽", in: "□" };
export const SYM_NAME = { op: "Operation", tr: "Transport", dl: "Delay", hd: "Hold", in: "Inspect" };
// hand elements → motion code, description, symbol, 4-action phase
export const EL = {
  reach: { code: "REACH", desc: "Reach to panel / hanger", sym: "tr", ph: "pick" },
  grasp: { code: "GRASP", desc: "Grasp panel", sym: "op", ph: "pick" },
  move: { code: "MOVE", desc: "Move panel to presser foot", sym: "tr", ph: "adjust" },
  position: { code: "PLACE", desc: "Position / align parts", sym: "op", ph: "adjust" },
  guide: { code: "SEW", desc: "Guide fabric at needle (sewing)", sym: "op", ph: "sew" },
  hold: { code: "HOLD", desc: "Hold panel", sym: "hd", ph: "sew" },
  inspect: { code: "CHECK", desc: "Inspect / check seam", sym: "in", ph: "sew" },
  release: { code: "ASIDE", desc: "Release / aside finished part", sym: "tr", ph: "place" },
  idle: { code: "WAIT", desc: "Idle / Delay", sym: "dl", ph: "idle" },
};
// the company's main code set gives the codes (codeSets.js); without one the names above are used
let coder = () => null;
export const setCoder = (f) => { coder = f; };
export const codeName = (k) => { const c = coder(k); return c ? c.code : EL[k].code; };
export const codeDesc = (k) => { const c = coder(k); return c ? c.desc : EL[k].desc; };
const fmt = (v, d = 1) => (v === null || v === undefined || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
const ts = (s) => Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0");
const elAt = (list, t) => { for (let i = list.length - 1; i >= 0; i--) if (t >= list[i].from - 1e-6) return t < list[i].to + 1e-6 ? list[i] : null; return null; };

/** Time-aligned rows from both hands' element lists. */
export function chartRows(lEl = [], rEl = []) {
  const cuts = Array.from(new Set([...lEl, ...rEl].flatMap((e) => [e.from, e.to]).map((x) => Math.round(x * 100) / 100))).sort((a, b) => a - b);
  const rows = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.05) continue; const mid = (a + b) / 2;
    const L = elAt(lEl, mid), R = elAt(rEl, mid);
    const lk = L ? L.k : "idle", rk = R ? R.k : "idle";
    const last = rows[rows.length - 1];
    if (last && last.lk === lk && last.rk === rk && Math.abs(last.to - a) < 0.06) last.to = b; else rows.push({ from: a, to: b, lk, rk });
  }
  return rows;
}

/** Per-hand totals: seconds per element, Σ, value-added %, utilisation %. */
export function handTotals(list = []) {
  const per = {}; let sum = 0, idle = 0;
  list.forEach((e) => { const d = e.to - e.from; per[e.k] = (per[e.k] || 0) + d; sum += d; if (e.k === "idle") idle += d; });
  return { per, sum, idle, util: sum ? ((sum - idle) / sum) * 100 : 0 };
}

const ROW = 44;
const SymCols = ({ rows, side, cur }) => {
  const W = 20, cols = side === "L" ? SYMS : [...SYMS].reverse();
  const key = side === "L" ? "lk" : "rk";
  const pts = rows.map((r, i) => [cols.indexOf(EL[r[key]].sym) * W + W / 2, i * ROW + ROW / 2]);
  return h("div", { className: "relative shrink-0", style: { width: W * 5, height: rows.length * ROW } },
    h("svg", { className: "absolute inset-0 pointer-events-none", width: W * 5, height: rows.length * ROW },
      pts.length > 1 && h("polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: side === "L" ? "#38bdf8" : "#fb923c", strokeWidth: 1.6 }),
      pts.map((p, i) => h("circle", { key: i, cx: p[0], cy: p[1], r: i === cur ? 5 : 3.2, fill: i === cur ? "#facc15" : side === "L" ? "#38bdf8" : "#fb923c" }))),
    rows.map((r, i) => h("div", { key: i, className: "absolute left-0 flex", style: { top: i * ROW, height: ROW } },
      cols.map((c) => h("div", { key: c, className: "flex items-center justify-center text-[11px] " + (EL[r[key]].sym === c ? "opacity-0" : "text-slate-600"), style: { width: W } }, SYM_CH[c])))));
};

const Desc = ({ r, k, side, onSeek }) => {
  const e = EL[k], d = r.to - r.from;
  return h("button", { type: "button", onClick: () => onSeek(r.from), title: "Play from " + ts(r.from), className: "w-full h-full px-1.5 text-left leading-tight overflow-hidden " + (side === "R" ? "text-right" : "") },
    h("div", { className: "truncate text-[11px] " + (k === "idle" ? "text-red-400" : side === "L" ? "text-sky-300" : "text-orange-300") }, h("b", null, "[" + codeName(k) + "] "), codeDesc(k)),
    h("div", { className: "truncate font-mono text-[9.5px] text-slate-400" }, fmt(d, 2) + "s · " + fmt(d / 60, 3) + "min · " + Math.round(d * TMU_PER_S) + " TMU"));
};

export function TwoHandChart({ lEl, rEl, t, onSeek, live, len, side, maxH, minW }) {
  const rows = useMemo(() => chartRows(lEl, rEl), [lEl, rEl]);
  const cur = rows.findIndex((r) => t >= r.from && t < r.to);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current; if (!el || cur < 0 || !live) return;
    const top = cur * ROW, bottom = top + ROW;
    if (top < el.scrollTop || bottom > el.scrollTop + el.clientHeight) el.scrollTop = Math.max(0, top - el.clientHeight / 3);
  }, [cur, live]);
  const L = handTotals(lEl), R = handTotals(rEl);
  const tot = (x) => h("div", { className: "font-mono text-[10.5px] text-slate-300" }, "Σ " + fmt(x.sum, 1) + "s · " + fmt(x.sum / 60, 3) + "min · " + Math.round(x.sum * TMU_PER_S) + " TMU", h("span", { className: "ml-1.5 rounded px-1 " + (x.util >= 70 ? "bg-emerald-700/50 text-emerald-200" : x.util >= 45 ? "bg-amber-700/50 text-amber-200" : "bg-red-800/50 text-red-200") }, "util " + fmt(x.util, 0) + "%"));
  return h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200" },
    h("div", { className: "flex flex-wrap items-center gap-2 mb-1" },
      h("b", { className: "text-[13px]" }, h("span", { className: "text-indigo-400" }, "● "), "TWO-HANDED PROCESS CHART"),
      h("span", { className: "rounded bg-indigo-600/30 text-indigo-200 text-[10px] px-1.5" }, rows.length + " ROWS"),
      live && h("span", { className: "rounded bg-emerald-600/30 text-emerald-200 text-[10px] px-1.5" }, "● LIVE"),
      h("span", { className: "ml-auto rounded border border-orange-700 px-1.5 text-[10px] text-orange-300 font-mono" }, "Total " + fmt(len, 1) + "s · " + fmt(len / 60, 3) + "min · " + Math.round(len * TMU_PER_S) + " TMU")),
    h("div", { className: "text-[10.5px] text-slate-400 mb-2" }, "Every element of both hands, measured by the hand tracker on this video. Click a row to watch it; the yellow row follows the video. ",
      SYMS.map((s) => h("span", { key: s, className: "ml-1 whitespace-nowrap" }, SYM_CH[s] + " " + SYM_NAME[s]))),
    rows.length === 0 ? h("div", { className: "text-[11px] text-slate-500 py-6 text-center" }, "Play the video with Hand tracking on — elements appear here as the hands move.")
      : h("div", { className: "overflow-x-auto" }, h("div", { style: { minWidth: minW || (side ? 460 : 640) } },
        h("div", { className: "flex text-[10px] font-bold text-slate-400 border-b border-slate-700 pb-1" },
          h("div", { className: "flex-1 px-1.5" }, "L/H DESCRIPTION"), h("div", { className: "text-center", style: { width: 100 } }, SYMS.map((s) => SYM_CH[s]).join("   ")),
          h("div", { className: "text-center", style: { width: 92 } }, "TIME"), h("div", { className: "text-center", style: { width: 100 } }, [...SYMS].reverse().map((s) => SYM_CH[s]).join("   ")),
          h("div", { className: "flex-1 px-1.5 text-right" }, "R/H DESCRIPTION")),
        h("div", { ref: box, className: "relative overflow-y-auto", style: { maxHeight: maxH || (side ? "max(300px, calc(100vh - 700px))" : 440) } },
          h("div", { className: "relative flex", style: { height: rows.length * ROW } },
            h("div", { className: "absolute inset-x-0 pointer-events-none" }, rows.map((r, i) => h("div", { key: i, className: "border-b border-slate-800/80 " + (i === cur ? "bg-yellow-400/15" : i % 2 ? "bg-slate-900/40" : ""), style: { height: ROW } }))),
            h("div", { className: "relative flex-1 min-w-0" }, rows.map((r, i) => h("div", { key: i, style: { height: ROW } }, h(Desc, { r, k: r.lk, side: "L", onSeek })))),
            h(SymCols, { rows, side: "L", cur }),
            h("div", { className: "relative shrink-0", style: { width: 92 } }, rows.map((r, i) => h("button", { key: i, type: "button", onClick: () => onSeek(r.from), className: "w-full flex flex-col items-center justify-center font-mono text-[9.5px] " + (i === cur ? "text-yellow-300 font-bold" : "text-slate-400"), style: { height: ROW } }, h("span", null, ts(r.from) + "–" + ts(r.to)), h("span", null, fmt(r.to - r.from, 2) + "s")))),
            h(SymCols, { rows, side: "R", cur }),
            h("div", { className: "relative flex-1 min-w-0" }, rows.map((r, i) => h("div", { key: i, style: { height: ROW } }, h(Desc, { r, k: r.rk, side: "R", onSeek })))))),
        h("div", { className: "mt-2 grid grid-cols-2 gap-3 border-t border-slate-700 pt-2" },
          h("div", null, h("div", { className: "text-[10px] font-bold text-sky-300" }, "L/H"), tot(L)),
          h("div", { className: "text-right" }, h("div", { className: "text-[10px] font-bold text-orange-300" }, "R/H"), tot(R))),
        h("div", { className: "mt-1.5 grid grid-cols-2 gap-3 text-[10px] text-slate-400" },
          [["L", L], ["R", R]].map(([s, x]) => h("div", { key: s, className: s === "R" ? "text-right" : "" }, Object.keys(EL).filter((k) => x.per[k]).map((k) => h("div", { key: k, className: "font-mono" }, codeName(k) + " " + SYM_CH[EL[k].sym] + " " + fmt(x.per[k], 1) + "s · " + Math.round(x.per[k] * TMU_PER_S) + " TMU"))))))));
}
