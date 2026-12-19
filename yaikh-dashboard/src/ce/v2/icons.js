// CE v2 icon set — one line style for every CE card: 64×64 viewBox, slate outline (stroke 2.4, round caps),
// one accent colour per column (Standard Time blue, Production green, People violet, Machine amber) used for
// the fills that say what the module does. Each picture matches its module's name. React.createElement only.
import React from "react";

const h = React.createElement;
const INK = "#334155";
const S = { fill: "none", stroke: INK, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" };
const soft = (c) => ({ fill: c, fillOpacity: 0.18, stroke: "none" });
const solid = (c) => ({ fill: c, stroke: "none" });
const B = "#2563eb", BD = "#1e40af", O = "#f97316", G = "#16a34a";
const line = (c, w = 2.4) => ({ fill: "none", stroke: c, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" });

// a T-shirt outline used by several garment icons
const tee = (x, y, s, extra = {}) => h("path", { d: `M${x + 10 * s} ${y} l${-10 * s} ${6 * s} l${4 * s} ${8 * s} l${5 * s} ${-2 * s} v${20 * s} h${22 * s} v${-20 * s} l${5 * s} ${2 * s} l${4 * s} ${-8 * s} l${-10 * s} ${-6 * s} q${-6 * s} ${6 * s} ${-12 * s} 0 z`, ...S, ...extra });

const DRAW = {
  // Operation Video sub-modules: flat blue / orange illustrations in the style of the ym CE v2 hub cards
  "ai-motion": () => {
    const finger = (d, k) => [h("path", { key: k + "o", d, ...line(BD, 6.4) }), h("path", { key: k + "i", d, ...line("#fff", 4.2) })];
    const bones = (pts, k) => [h("path", { key: k + "b", d: "M" + pts.map((p) => p.join(" ")).join(" L"), ...line(O, 1.2) }), ...pts.map(([x, y], i) => h("circle", { key: k + i, cx: x, cy: y, r: 1.5, fill: B }))];
    return [
      h("path", { key: "f", d: "M0 40 q14 -8 30 -2 t34 -4 v30 h-64 z", fill: B }), h("path", { key: "f2", d: "M0 52 q16 -6 32 0 t32 -2 v14 h-64 z", fill: BD, opacity: 0.6 }),
      h("path", { key: "m", d: "M2 3 h34 a5 5 0 0 1 5 5 v5 h-20 v9 h-9 v-9 h-10 z", fill: B }), h("path", { key: "mh", d: "M6 6 h26", ...line("#93c5fd", 1.6) }),
      h("rect", { key: "nb", x: 14.5, y: 22, width: 3, height: 8, fill: "#64748b" }), h("rect", { key: "pf", x: 10, y: 30, width: 12, height: 2.6, rx: 1, fill: "#94a3b8" }),
      h("path", { key: "sl1", d: "M64 42 l-12 2 l2 14 l10 2 z", fill: O }), h("path", { key: "sl2", d: "M64 18 l-10 1 l1 11 l9 1 z", fill: O }),
      h("ellipse", { key: "p1", cx: 47, cy: 49, rx: 7, ry: 5.5, fill: "#fff", stroke: BD, strokeWidth: 1.1 }),
      ...finger("M42 46 L26 41", "a"), ...finger("M41 49 L24 47", "b"), ...finger("M42 52 L27 53", "c"), ...finger("M46 44 L38 37", "d"),
      h("ellipse", { key: "p1i", cx: 47, cy: 49, rx: 5.8, ry: 4.4, fill: "#fff" }),
      ...bones([[26, 41], [34, 43.5], [47, 49]], "x"), ...bones([[24, 47], [33, 48], [47, 49]], "y"), ...bones([[27, 53], [35, 52.5], [47, 49]], "z"), ...bones([[38, 37], [43, 41], [47, 49]], "w"),
      h("ellipse", { key: "p2", cx: 50, cy: 25, rx: 6, ry: 4.6, fill: "#fff", stroke: BD, strokeWidth: 1.1 }),
      ...finger("M46 23 L33 21", "e"), ...finger("M46 27 L34 28", "g"), ...finger("M48 29 L42 34", "t"),
      h("ellipse", { key: "p2i", cx: 50, cy: 25, rx: 4.8, ry: 3.6, fill: "#fff" }),
      ...bones([[33, 21], [40, 22], [50, 25]], "u"), ...bones([[34, 28], [41, 27.5], [50, 25]], "v"), ...bones([[42, 34], [50, 25]], "s"),
    ];
  },
  "work-video": () => [
    h("rect", { key: "b", x: 25, y: 3, width: 35, height: 25, rx: 3, fill: "#f0fdf4", stroke: G, strokeWidth: 2.2 }),
    h("path", { key: "bc", d: "M30 22 l7 -5 l6 3 l11 -9", ...line(G, 2) }), h("path", { key: "bl", d: "M30 9 h18", stroke: G, strokeWidth: 1.2, strokeDasharray: "2.5 2" }),
    h("circle", { key: "ok", cx: 57, cy: 6, r: 6, fill: G, stroke: "#fff", strokeWidth: 1.5 }), h("path", { key: "okc", d: "M54 6.2 l2.2 2.2 l4 -4.4", ...line("#fff", 1.8) }),
    h("rect", { key: "f", x: 3, y: 20, width: 37, height: 28, rx: 3.5, fill: O }), h("rect", { key: "fi", x: 6, y: 23, width: 31, height: 18, rx: 2, fill: "#fff7ed" }),
    h("circle", { key: "p", cx: 21.5, cy: 32, r: 6.5, fill: O }), h("path", { key: "pt", d: "M19.5 28.8 l5.5 3.2 l-5.5 3.2 z", fill: "#fff" }),
    h("rect", { key: "pr", x: 6, y: 43.5, width: 31, height: 2, rx: 1, fill: "#fed7aa" }), h("rect", { key: "pr2", x: 6, y: 43.5, width: 13, height: 2, rx: 1, fill: "#fff" }),
    h("circle", { key: "sp", cx: 39, cy: 21, r: 6, fill: "#fff", stroke: O, strokeWidth: 1.5 }), h("path", { key: "spa", d: "M39 17.2 a3.8 3.8 0 1 1 -3.6 2.6", ...line(O, 1.8) }), h("path", { key: "spb", d: "M34.6 17.8 l0.8 2.2 l2.2 -0.6", ...line(O, 1.4) }),
    ...[[4, 9, "#8b5cf6"], [15, 13, B], [30, 8, G], [40, 13, B], [55, 4, "#06b6d4"]].map(([x, w, c], i) => h("rect", { key: "t" + i, x, y: 54, width: w, height: 5, rx: 1.5, fill: "none", stroke: c, strokeWidth: 1.6 })),
  ],
  "ai-standing": () => [
    h("path", { key: "c", d: "M4 16 V4 h12 M48 4 h12 v12 M60 48 v12 h-12 M16 60 H4 V48", ...line(O, 3.2) }),
    h("path", { key: "l3", d: "M9 50 l23 -8 l23 8 l-23 8 z", fill: "#e2e8f0", stroke: "#94a3b8", strokeWidth: 0.8 }), h("path", { key: "l2", d: "M9 47 l23 -8 l23 8 l-23 8 z", fill: BD }), h("path", { key: "l1", d: "M9 44 l23 -8 l23 8 l-23 8 z", fill: B }),
    h("path", { key: "o", d: "M20 44 l12 -4.5 l12 4.5 l-12 4.5 z", fill: O }),
    h("path", { key: "body", d: "M21 34 q-1 -14 11 -16 q12 2 11 16 z", fill: O }), h("path", { key: "ap", d: "M27 20 h10 l1 14 h-12 z", fill: B }),
    h("circle", { key: "hd", cx: 32, cy: 12, r: 5.5, fill: "#fde4cf", stroke: BD, strokeWidth: 1 }), h("path", { key: "hr", d: "M26.6 11 q1 -6 5.4 -6 q4.4 0 5.4 6 q-3 -2.6 -5.4 -2.6 q-2.4 0 -5.4 2.6 z", fill: "#1e293b" }),
    h("path", { key: "a1o", d: "M23 23 q-4 8 2 15", ...line(BD, 5.6) }), h("path", { key: "a1", d: "M23 23 q-4 8 2 15", ...line("#fde4cf", 3.6) }),
    h("path", { key: "a2o", d: "M41 23 q5 6 2 11", ...line(BD, 5.6) }), h("path", { key: "a2", d: "M41 23 q5 6 2 11", ...line("#fde4cf", 3.6) }),
    h("rect", { key: "d", x: 39, y: 30, width: 11, height: 6.5, rx: 2, fill: O, stroke: "#c2410c", strokeWidth: 0.8 }), h("rect", { key: "dh", x: 44, y: 35, width: 3.5, height: 6, rx: 1, fill: "#c2410c" }), h("path", { key: "db", d: "M39 33 h-4", stroke: "#475569", strokeWidth: 1.6 }),
  ],
  "ai-feeling": () => {
    const face = (cx, cy, k, parts) => h("g", { key: k }, h("circle", { cx, cy, r: 12.5, fill: "#fff", stroke: B, strokeWidth: 2.4 }), ...parts.map((p, i) => h("path", { key: i, d: p.d, ...(p.fill ? { fill: p.fill } : line(p.c || O, 2)) })));
    return [
      face(16, 16, "happy", [{ d: "M9.5 13 q2.5 -3 5 0", c: B }, { d: "M17.5 13 q2.5 -3 5 0", c: B }, { d: "M10 19 q6 6 12 0" }]),
      face(48, 16, "sad", [{ d: "M41 14 l5 -2.4", c: B }, { d: "M55 14 l-5 -2.4", c: B }, { d: "M42.5 16.5 q2 1.6 4 0 M49.5 16.5 q2 1.6 4 0", c: B }, { d: "M42.5 23 q5.5 -5 11 0" }, { d: "M53 15 q1.6 3 0 4.4 q-1.6 -1.4 0 -4.4 z", fill: "#60a5fa" }]),
      face(16, 48, "surprised", [{ d: "M12 44 m-2.2 0 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0" }, { d: "M20 44 m-2.2 0 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0" }, { d: "M16 50.5 m-2.6 0 a2.6 3.2 0 1 0 5.2 0 a2.6 3.2 0 1 0 -5.2 0" }]),
      face(48, 48, "angry", [{ d: "M40.5 42 l6 2.5", c: B }, { d: "M55.5 42 l-6 2.5", c: B }, { d: "M43 54 q5 -4.5 10 0" }, { d: "M44 46.5 h0.1 M52 46.5 h0.1", c: O }]),
    ];
  },
  // ---------------- Standard Time
  "operation-video": (c) => [h("rect", { key: 1, x: 6, y: 10, width: 52, height: 34, rx: 4, ...soft(c) }), h("rect", { key: 2, x: 6, y: 10, width: 52, height: 34, rx: 4, ...S }), h("path", { key: 3, d: "M27 19 l12 8 l-12 8 z", ...solid(c) }), h("path", { key: 4, d: "M24 52 h16 M32 44 v8", ...S }), h("path", { key: 5, d: "M12 39 h14", ...line(c, 3) })],
  "standard-time": (c) => [h("circle", { key: 1, cx: 32, cy: 36, r: 20, ...soft(c) }), h("circle", { key: 2, cx: 32, cy: 36, r: 20, ...S }), h("path", { key: 3, d: "M28 8 h8 M32 8 v8 M48 18 l4 -4", ...S }), h("path", { key: 4, d: "M32 36 V24 M32 36 l9 6", ...line(c, 3) }), h("circle", { key: 5, cx: 32, cy: 36, r: 2.5, ...solid(INK) })],
  // ---------------- Production
  "product-development": (c) => [tee(14, 22, 1.3, { ...soft(c), key: "ta" }), tee(14, 22, 1.3, { key: "tb" }), h("path", { key: 2, d: "M32 4 a7 7 0 0 1 4 13 v3 h-8 v-3 a7 7 0 0 1 4 -13 z", ...line(c) }), h("path", { key: 3, d: "M30 23 h4", ...line(c) })],
  "garment-analysis": (c) => [tee(6, 12, 1.25, { key: "t" }), h("circle", { key: 1, cx: 42, cy: 40, r: 10, ...soft(c) }), h("circle", { key: 2, cx: 42, cy: 40, r: 10, ...line(c, 2.6) }), h("path", { key: 3, d: "M49 47 l8 8", ...line(c, 3.4) }), h("path", { key: 4, d: "M38 40 h8 M42 36 v8", ...line(c, 2) })],
  "operation-breakdown": (c) => [h("rect", { key: 1, x: 10, y: 6, width: 44, height: 52, rx: 4, ...S }), ...[16, 30, 44].map((y, i) => h("g", { key: "r" + i }, h("circle", { cx: 20, cy: y, r: 5, ...solid(c) }), h("text", { x: 20, y: y + 3.5, fontSize: 8, fontWeight: 700, textAnchor: "middle", fill: "#fff" }, i + 1), h("path", { d: `M30 ${y} h17`, ...S })))],
  "line-balancing": (c) => [h("path", { key: 1, d: "M32 8 v44 M18 56 h28 M10 18 h44", ...S }), h("path", { key: 2, d: "M10 18 l-6 14 h12 z M54 18 l-6 14 h12 z", ...line(c) }), h("path", { key: 3, d: "M4 32 a6 4 0 0 0 12 0 z M48 32 a6 4 0 0 0 12 0 z", ...solid(c) }), h("circle", { key: 4, cx: 32, cy: 8, r: 3, ...solid(INK) })],
  "style-costing": (c) => [h("path", { key: 1, d: "M10 8 h26 l20 20 l-24 24 l-22 -22 z", ...soft(c) }), h("path", { key: 2, d: "M10 8 h26 l20 20 l-24 24 l-22 -22 z", ...S }), h("circle", { key: 3, cx: 20, cy: 18, r: 3, ...S }), h("path", { key: 4, d: "M38 24 c-3 -3 -9 -1 -7 3 c2 4 9 1 8 6 c-1 4 -7 4 -9 1 M34 21 v2 M33 36 v2", ...line(c, 2.4) })],
  "cost-centers": (c) => [h("circle", { key: 1, cx: 32, cy: 32, r: 24, ...S }), h("path", { key: 2, d: "M32 32 V8 A24 24 0 0 1 55 38 z", ...solid(c) }), h("path", { key: 3, d: "M32 32 L55 38", ...S }), h("path", { key: 4, d: "M32 32 L14 48", ...S })],
  cpm: (c) => [h("path", { key: 1, d: "M12 32 L26 14 L42 14 L54 32 M12 32 L26 50 L42 50 L54 32 M26 14 L26 50", ...S }), h("path", { key: 2, d: "M12 32 L26 14 L42 14 L54 32", ...line(c, 3.6) }), ...[[12, 32], [26, 14], [42, 14], [54, 32]].map(([x, y], i) => h("circle", { key: "n" + i, cx: x, cy: y, r: 5, ...solid(c) })), ...[[26, 50], [42, 50]].map(([x, y], i) => h("circle", { key: "m" + i, cx: x, cy: y, r: 5, fill: "#fff", ...S }))],
  // ---------------- People
  productivity: (c) => [h("circle", { key: 1, cx: 12, cy: 16, r: 5, ...S }), h("circle", { key: 2, cx: 12, cy: 30, r: 5, ...S }), h("path", { key: 3, d: "M16 19 l10 8 M16 27 l10 -8", ...S }), h("path", { key: 4, d: "M34 8 v22 M31 12 h6", ...line(c, 2.6) }), h("path", { key: 5, d: "M34 30 c4 0 4 -4 8 -4", ...line(c) }), h("path", { key: 6, d: "M44 38 l10 -6 l-10 -6 l-10 6 z M34 32 v12 l10 6 l10 -6 v-12", ...S }), h("path", { key: 7, d: "M6 54 h52", ...line(c, 3) }), h("path", { key: 8, d: "M48 50 l6 4 l-6 4", ...line(c, 2.4) })],
  "team-performance": (c) => [h("circle", { key: 1, cx: 32, cy: 14, r: 6, ...S }), h("circle", { key: 2, cx: 16, cy: 20, r: 5, ...S }), h("circle", { key: 3, cx: 48, cy: 20, r: 5, ...S }), h("path", { key: 4, d: "M22 38 a10 10 0 0 1 20 0 M8 40 a8 8 0 0 1 14 -6 M56 40 a8 8 0 0 0 -14 -6", ...S }), h("path", { key: 5, d: "M10 56 h44", ...S }), h("path", { key: 6, d: "M14 54 l12 -8 l8 4 l14 -10", ...line(c, 3) }), h("path", { key: 7, d: "M42 40 h6 v6", ...line(c, 3) })],
  "skill-inventory": (c) => [h("circle", { key: 1, cx: 18, cy: 16, r: 7, ...S }), h("path", { key: 2, d: "M6 40 a12 12 0 0 1 24 0", ...S }), ...[14, 30, 46].map((y, i) => h("g", { key: "s" + i }, h("rect", { x: 36, y: y - 5, width: 22, height: 10, rx: 2, ...(i < 2 ? soft(c) : { fill: "none" }), stroke: INK, strokeWidth: 2 }), h("path", { d: `M40 ${y} l2 2 l4 -4`, ...(i < 2 ? line(c, 2.2) : { stroke: "none", fill: "none" }) }))), h("path", { key: 3, d: "M12 50 l3 6 l6 1 l-4 4 l1 6", ...line(c, 2) })],
  "learning-curve": (c) => [h("path", { key: 1, d: "M8 8 v48 h50", ...S }), h("path", { key: 2, d: "M12 50 C26 50 28 16 54 14", ...line(c, 3.4) }), ...[[12, 50], [24, 44], [32, 28], [44, 18], [54, 14]].map(([x, y], i) => h("circle", { key: "p" + i, cx: x, cy: y, r: 3, ...solid(c) }))],
  downtimes: (c) => [h("circle", { key: 1, cx: 26, cy: 34, r: 18, ...S }), h("path", { key: 2, d: "M26 34 V22 M26 34 l8 5", ...S }), h("path", { key: 3, d: "M22 8 h8", ...S }), h("rect", { key: 4, x: 40, y: 36, width: 20, height: 20, rx: 10, ...solid(c) }), h("path", { key: 5, d: "M47 41 v10 M53 41 v10", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round" })],
  // ---------------- Machine
  "machine-allocation": (c) => [h("rect", { key: 1, x: 22, y: 6, width: 20, height: 14, rx: 2, ...soft(c) }), h("rect", { key: 2, x: 22, y: 6, width: 20, height: 14, rx: 2, ...S }), h("path", { key: 3, d: "M32 20 v8 M12 28 h40 M12 28 v8 M32 28 v8 M52 28 v8", ...line(c, 2.6) }), ...[4, 24, 44].map((x, i) => h("rect", { key: "b" + i, x, y: 38, width: 16, height: 18, rx: 2, ...S }))],
  "machine-layout": (c) => [h("rect", { key: 1, x: 6, y: 6, width: 52, height: 52, rx: 3, ...S }), h("path", { key: 2, d: "M6 32 h52 M32 6 v52", stroke: INK, strokeWidth: 1.4, strokeDasharray: "3 3" }), ...[[11, 11], [20, 11], [11, 20], [20, 20], [37, 37], [46, 37], [37, 46], [46, 46]].map(([x, y], i) => h("rect", { key: "m" + i, x, y, width: 7, height: 7, rx: 1, ...solid(c) })), h("path", { key: 3, d: "M40 14 h12 M40 20 h8 M12 42 h12 M12 48 h8", ...S })],
  "machine-inventory": (c) => [h("rect", { key: 1, x: 12, y: 10, width: 40, height: 48, rx: 4, ...S }), h("rect", { key: 2, x: 24, y: 6, width: 16, height: 8, rx: 2, ...soft(c), stroke: INK, strokeWidth: 2 }), ...[24, 34, 44].map((y, i) => h("g", { key: "l" + i }, h("rect", { x: 18, y: y - 3, width: 6, height: 6, rx: 1, ...solid(c) }), h("path", { d: `M28 ${y} h18`, ...S })))],
  "line-plan": (c) => [h("rect", { key: 1, x: 6, y: 10, width: 52, height: 46, rx: 4, ...S }), h("path", { key: 2, d: "M6 20 h52 M18 6 v8 M46 6 v8", ...S }), h("rect", { key: 3, x: 12, y: 26, width: 24, height: 6, rx: 3, ...solid(c) }), h("rect", { key: 4, x: 22, y: 36, width: 28, height: 6, rx: 3, ...solid(c), fillOpacity: 0.7 }), h("rect", { key: 5, x: 16, y: 46, width: 18, height: 6, rx: 3, ...solid(c), fillOpacity: 0.45 })],
  "machine-requirement": (c) => [h("path", { key: 1, d: "M8 44 h34 M12 44 V22 h26 v8 h-6 v14", ...S }), h("path", { key: 2, d: "M30 30 v8", ...S }), h("rect", { key: 3, x: 6, y: 44, width: 38, height: 6, rx: 2, ...soft(c), stroke: INK, strokeWidth: 2 }), h("circle", { key: 4, cx: 48, cy: 18, r: 11, ...solid(c) }), h("path", { key: 5, d: "M48 12 v12 M42 18 h12", stroke: "#fff", strokeWidth: 2.8, strokeLinecap: "round" })],
  // ---------------- Operation Video sub-modules
};

export const COL_COLOR = { "standard-time": "#2563eb", production: "#059669", people: "#7c3aed", machine: "#d97706" };

export const CeIcon = ({ name, color = "#2563eb", size = 64, className = "" }) =>
  h("svg", { viewBox: "0 0 64 64", width: size, height: size, className, "aria-hidden": true }, (DRAW[name] || DRAW["standard-time"])(color));
