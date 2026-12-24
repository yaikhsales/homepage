// CE v2 · presentation blocks for Product Development (style sheet) and Garment Analysis (line build), laid
// out like the real CE-System sheets (Operation List Reference, View Details, Machine Layout) — Gamini
// 2026-12-24, plan approved on the design canvas. Training demo: TEST FACTORY CO LTD, invented styles and
// buyers; the SAM ladder, prices and operator efficiencies are seeded from the style so every visitor sees
// the same numbers. Nothing is stored.
import { useState } from "react";
import { h, Card, fmt, rnd } from "./kit";
import { Sketch } from "../sketches";

export const MIN_DAY = 480;
export const CURVE = [40, 65, 80, 90, 100, 100]; // % of the daily target, day 1–6 on a new style

// GSD = the approved / latest operation version; production = measured on the line; target = what the line
// is paid on; quote = what the buyer's price was built on. Prices are per piece.
export const samOf = (s, gsd) => ({ gsd, prod: gsd * rnd(s.fsn + "pr", 0.9, 0.97), target: gsd * rnd(s.fsn + "tg", 1.14, 1.24), quote: gsd * rnd(s.fsn + "qu", 1.75, 2.05) });
export const priceOf = (s, sam) => {
  const sec = rnd(s.fsn + "ps", 0.0024, 0.0031), qu = sam.quote * 60 * sec;
  return { sec, qu, expense: qu * rnd(s.fsn + "ex", 0.38, 0.47), wash: /Swim|Trousers/.test(s.garment) ? 0 : rnd(s.fsn + "w", 0.06, 0.18), labour: sam.target * 60 * sec };
};
// the day the order is finished at this ramp-up (after day 6 the line runs at 100 %)
export const rampOf = (perDay, qty) => {
  let cum = 0, done = null;
  const days = CURVE.map((p, i) => { const out = Math.round((perDay * p) / 100); cum += out; if (done == null && cum >= qty) done = i + 1; return { d: i + 1, p, out }; });
  if (done == null) done = 6 + Math.ceil((qty - cum) / Math.max(1, perDay));
  return { days, done };
};
// operation grade by work content: the heaviest quarter is A (most skilled), then B, C, and D for the lightest
export const gradeOps = (ops) => {
  const by = [...ops].sort((a, b) => b.smv - a.smv), g = new Map();
  by.forEach((o, i) => { const f = i / by.length; g.set(o, f < 0.25 ? "A" : f < 0.55 ? "B" : f < 0.85 ? "C" : "D"); });
  return g;
};
export const GRADE_TONE = { A: "#b91c1c", B: "#ea580c", C: "#2563eb", D: "#475569" };
const SEC_TONE = { Preparation: "bg-sky-50 text-sky-700 border-sky-200", Assembly: "bg-pink-50 text-pink-700 border-pink-200", Finishing: "bg-amber-50 text-amber-700 border-amber-200" };
export const SecChip = ({ s, n }) => h("span", { className: "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold " + (SEC_TONE[s] || "bg-gray-50 text-gray-700 border-gray-200") }, s, n != null && h("b", null, n));

const Meter = ({ label, v, max, color }) =>
  h("div", { className: "flex items-center gap-2 text-[11.5px]" }, h("span", { className: "w-20 text-gray-600" }, label),
    h("div", { className: "flex-1 h-2.5 rounded bg-gray-100" }, h("div", { className: "h-2.5 rounded", style: { width: Math.min(100, (v / max) * 100) + "%", background: color } })),
    h("b", { className: "w-12 text-right tabular-nums" }, fmt(v, 2)));

// Product Development · the style sheet above the operation versions
export const StyleSheet = ({ s, ops }) => {
  const [opers, setOpers] = useState(28);
  const gsd = ops.reduce((a, o) => a + o.smv, 0);
  if (!gsd) return null;
  const sam = samOf(s, gsd), pr = priceOf(s, sam);
  const perDay = Math.floor((opers * MIN_DAY) / sam.target), ramp = rampOf(perDay, s.qty);
  const secs = ops.reduce((a, o) => ({ ...a, [o.section]: (a[o.section] || 0) + 1 }), {});
  const ladder = [["GSD · engineered", sam.gsd, "bg-blue-50", "text-blue-700", "#2563eb"], ["Production · measured", sam.prod, "bg-emerald-50", "text-emerald-700", "#059669"],
    ["Target · line", sam.target, "bg-amber-50", "text-amber-700", "#d97706"], ["Quote · buyer", sam.quote, "bg-violet-50", "text-violet-700", "#7c3aed"]];
  return h("div", { className: "grid gap-3 mb-3" },
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" },
      h(Card, { title: s.fsn, sub: s.buyer + " · " + s.bsn },
        h("div", { className: "flex justify-center" }, h(Sketch, { text: s.garment, size: 190, card: false, label: false })),
        h("div", { className: "mt-2 flex flex-wrap gap-1.5 text-[11px]" },
          h("span", { className: "rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 font-semibold" }, s.qty.toLocaleString() + " pcs"),
          h("span", { className: "rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 font-semibold" }, ops.length + " operations"),
          h("span", { className: "rounded-full bg-orange-50 text-orange-700 px-2.5 py-0.5 font-semibold" }, s.garment + " · " + s.fabric)),
        h("div", { className: "mt-2 flex flex-wrap gap-1.5" }, Object.entries(secs).map(([k, n]) => h(SecChip, { key: k, s: k, n })))),
      h(Card, { title: "SAM ladder · minutes per piece", sub: "From the engineered time to the buyer's quote" },
        h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2" }, ladder.map(([l, v, bg, tx]) =>
          h("div", { key: l, className: "rounded-xl px-3 py-2.5 " + bg }, h("div", { className: "text-[10.5px] font-semibold " + tx }, l), h("div", { className: "text-[24px] font-extrabold tabular-nums text-gray-900" }, fmt(v, 2))))),
        h("div", { className: "mt-3 space-y-1.5" }, ladder.map(([l, v, , , c]) => h(Meter, { key: l, label: l.split(" · ")[0], v, max: sam.quote, color: c }))),
        h("p", { className: "mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800" },
          "The line sews it in " + fmt(sam.prod, 2) + " min against a " + fmt(sam.quote, 2) + " min quote: " + fmt(sam.quote - sam.prod, 2) + " min of margin per piece."))),
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" },
      h(Card, { title: "Price per piece · USD" },
        h("div", { className: "grid grid-cols-2 gap-2" }, [["QU total price", "$" + fmt(pr.qu, 4)], ["Expense price", "$" + fmt(pr.expense, 4)], ["Target price / sec", "$" + fmt(pr.sec, 6)], ["Wash price", pr.wash ? "$" + fmt(pr.wash, 2) : "—"], ["Labour at target", "$" + fmt(pr.labour, 4)], ["Margin vs target", fmt(((pr.qu - pr.labour) / pr.qu) * 100, 0) + "%"]].map(([l, v]) =>
          h("div", { key: l, className: "rounded-lg border border-gray-200 px-3 py-2" }, h("div", { className: "text-[11px] text-gray-500" }, l), h("div", { className: "text-[17px] font-bold tabular-nums" }, v))))),
      h(Card, { title: "Learning curve · first week on the line", sub: "Target " + perDay.toLocaleString() + " pcs / day at the target SAM",
        right: h("label", { className: "flex items-center gap-1.5 text-[12px] text-gray-600" }, "Operators", h("input", { type: "number", min: 1, value: opers, onChange: (e) => setOpers(Math.max(1, Number(e.target.value) || 1)), className: "w-16 rounded-md border border-gray-300 px-2 py-1 text-[12px]" })) },
        h("div", { className: "grid grid-cols-6 gap-2 items-end", style: { height: 150 } }, ramp.days.map((x) =>
          h("div", { key: x.d, className: "flex flex-col items-center justify-end gap-1 text-[11px]" }, h("b", { className: "tabular-nums" }, x.out.toLocaleString()),
            h("div", { className: "w-3/4 rounded-t-md", style: { height: x.p, background: x.p >= 100 ? "#059669" : x.p >= 80 ? "#fb923c" : "#fdba74" } }),
            h("span", { className: "text-gray-600" }, "Day " + x.d + " · " + x.p + "%")))),
        h("p", { className: "mt-2 text-[12px] text-gray-600" }, "The " + s.qty.toLocaleString() + "-piece order is finished on day " + ramp.done + "."))));
};

// Garment Analysis · the machine layout chart, seconds per station against takt
export const StationChart = ({ stations, takt }) => {
  const W = 720, H = 190, P = 36, max = Math.max(takt, ...stations.map((s) => s.load)) * 1.12, bw = (W - P - 8) / stations.length;
  const y = (v) => H - 20 - (v / max) * (H - 30), heavy = Math.max(...stations.map((s) => s.load));
  return h("div", { className: "overflow-x-auto" }, h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full min-w-[560px]", role: "img", "aria-label": "Seconds per station against takt" },
    stations.map((s, i) => { const c = s.load >= heavy - 1e-9 || s.load > takt * 1.15 ? "#dc2626" : s.load > takt * 1.02 ? "#f59e0b" : "#059669";
      return h("g", { key: i }, h("rect", { x: P + i * bw + 1.5, y: y(s.load), width: Math.max(2, bw - 3), height: H - 20 - y(s.load), rx: 2, fill: c }, h("title", null, "Station " + s.n + " · " + fmt(s.load * 60, 1) + " s")),
        (stations.length <= 24 || i % 2 === 0) && h("text", { x: P + i * bw + bw / 2, y: H - 6, fontSize: 9, textAnchor: "middle", fill: "#6b7280" }, s.n)); }),
    h("line", { x1: P, x2: W - 8, y1: y(takt), y2: y(takt), stroke: "#334155", strokeDasharray: "6 4", strokeWidth: 1.5 }),
    h("rect", { x: W - 84, y: y(takt) - 18, width: 76, height: 15, rx: 3, fill: "#fff", stroke: "#cbd5e1" }),
    h("text", { x: W - 46, y: y(takt) - 7, fontSize: 10, fontWeight: 700, textAnchor: "middle", fill: "#334155" }, "takt " + fmt(takt * 60, 1) + " s"),
    h("text", { x: 2, y: 12, fontSize: 9, fill: "#6b7280" }, "sec")));
};
