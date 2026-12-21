// CE v2 icon set — one line style for every CE card: 64×64 viewBox, slate outline (stroke 2.4, round caps),
// one accent colour per column (Standard Time blue, Production green, People violet, Machine amber) used for
// the fills that say what the module does. Each picture matches its module's name. React.createElement only.
import React from "react";

const h = React.createElement;
const INK = "#334155";
const S = { fill: "none", stroke: INK, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" };
const soft = (c) => ({ fill: c, fillOpacity: 0.18, stroke: "none" });
const solid = (c) => ({ fill: c, stroke: "none" });
// ym CE v2 card-art palette
const K = "#262626", YB = "#4088f0", YP = "#a048f0", YY = "#f8c818", YL = "#f8e070", YR = "#f86068", YG = "#585858", YD = "#404040", SK = "#f0b880";
const line = (c, w = 2.4) => ({ fill: "none", stroke: c, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" });

// a T-shirt outline used by several garment icons
const tee = (x, y, s, extra = {}) => h("path", { d: `M${x + 10 * s} ${y} l${-10 * s} ${6 * s} l${4 * s} ${8 * s} l${5 * s} ${-2 * s} v${20 * s} h${22 * s} v${-20 * s} l${5 * s} ${2 * s} l${4 * s} ${-8 * s} l${-10 * s} ${-6 * s} q${-6 * s} ${6 * s} ${-12 * s} 0 z`, ...S, ...extra });

const DRAW = {
  // Operation Video sub-modules: flat, dark-outlined illustrations in the palette of ym's own CE v2 card art
  // (/ce-icon/*.png: blue #4088f0, purple #a048f0, gold #f8c818, yellow #f8e070, red #f86068, dark frames).
  "ai-motion": () => {
    const tips = [[26.2, 15.5], [30.2, 13.5], [34.2, 14.5], [38.1, 17.5], [17.6, 23.6]];
    return [
      h("rect", { key: "fr", x: 4, y: 5, width: 56, height: 40, rx: 4, fill: YG, stroke: K, strokeWidth: 2 }),
      h("rect", { key: "sc", x: 8, y: 9, width: 48, height: 32, rx: 1.5, fill: YB, stroke: K, strokeWidth: 1.4 }),
      h("path", { key: "st", d: "M27 45 h10 l2 8 h-14 z", fill: YD, stroke: K, strokeWidth: 1.6, strokeLinejoin: "round" }),
      h("rect", { key: "bs", x: 18, y: 53, width: 28, height: 5, rx: 2.5, fill: YG, stroke: K, strokeWidth: 1.6 }),
      h("rect", { key: "th", x: 15.5, y: 25.4, width: 12, height: 4, rx: 2, fill: SK, stroke: K, strokeWidth: 1.4, transform: "rotate(35 21.5 27.4)" }),
      ...[[24.5, 14, 13], [28.5, 12, 15], [32.5, 13, 14], [36.5, 16, 11]].map(([x, y, hh], i) => h("rect", { key: "fg" + i, x, y, width: 3.4, height: hh, rx: 1.7, fill: SK, stroke: K, strokeWidth: 1.4 })),
      h("rect", { key: "pm", x: 23.5, y: 24, width: 17, height: 14, rx: 5, fill: SK, stroke: K, strokeWidth: 1.4 }),
      ...tips.map(([x, y], i) => h("path", { key: "ln" + i, d: `M32 31 L${x} ${y}`, stroke: YY, strokeWidth: 1.4, strokeLinecap: "round" })),
      ...[[32, 31], ...tips].map(([x, y], i) => h("circle", { key: "dt" + i, cx: x, cy: y, r: 1.9, fill: YP, stroke: "#fff", strokeWidth: 0.8 })),
      h("circle", { key: "rec", cx: 51, cy: 14, r: 2.6, fill: YR, stroke: K, strokeWidth: 1 }),
      h("rect", { key: "g1", x: 11, y: 35, width: 9, height: 3, rx: 1, fill: YY }), h("rect", { key: "g2", x: 44, y: 35, width: 9, height: 3, rx: 1, fill: YY }),
    ];
  },
  // two clips: green = already analysed (✓), orange = being analysed (play + progress) — as Gamini asked
  "work-video": () => [
    h("rect", { key: "gc", x: 22, y: 4, width: 38, height: 28, rx: 3.5, fill: "#22c55e", stroke: K, strokeWidth: 2 }),
    h("rect", { key: "gs", x: 25.5, y: 7.5, width: 31, height: 17, rx: 1.5, fill: "#dcfce7", stroke: K, strokeWidth: 1.2 }),
    h("path", { key: "gl", d: "M28 21 l6 -4 l5 2.5 l8 -6 l6 3", fill: "none", stroke: "#15803d", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }),
    h("circle", { key: "ok", cx: 54, cy: 28, r: 5.5, fill: "#16a34a", stroke: K, strokeWidth: 1.6 }), h("path", { key: "okc", d: "M51.3 28.2 l2 2 l3.8 -4", fill: "none", stroke: "#fff", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" }),
    h("rect", { key: "oc", x: 4, y: 22, width: 38, height: 29, rx: 3.5, fill: "#f97316", stroke: K, strokeWidth: 2 }),
    h("rect", { key: "os", x: 7.5, y: 25.5, width: 31, height: 17, rx: 1.5, fill: "#ffedd5", stroke: K, strokeWidth: 1.2 }),
    h("circle", { key: "pl", cx: 23, cy: 34, r: 6, fill: YY, stroke: K, strokeWidth: 1.6 }), h("path", { key: "plt", d: "M21 30.8 l5.2 3.2 l-5.2 3.2 z", fill: K }),
    h("rect", { key: "pb", x: 7.5, y: 45.5, width: 31, height: 3, rx: 1.5, fill: "#fed7aa", stroke: K, strokeWidth: 1 }), h("rect", { key: "pf", x: 7.5, y: 45.5, width: 14, height: 3, rx: 1.5, fill: "#fff", stroke: K, strokeWidth: 1 }),
    h("rect", { key: "t1", x: 46, y: 40, width: 14, height: 4.5, rx: 1.2, fill: YY, stroke: K, strokeWidth: 1.2 }),
    h("rect", { key: "t2", x: 46, y: 47, width: 9, height: 4.5, rx: 1.2, fill: YP, stroke: K, strokeWidth: 1.2 }),
    h("rect", { key: "t3", x: 46, y: 54, width: 12, height: 4.5, rx: 1.2, fill: YB, stroke: K, strokeWidth: 1.2 }),
    h("path", { key: "mk", d: "M50 38 v22", stroke: YR, strokeWidth: 1.6, strokeLinecap: "round" }),
  ],
  "ai-standing": () => {
    const jt = [[22, 12], [22, 19.5], [31, 25], [38, 29.5], [22, 34], [20.5, 44.5], [19.5, 54]];
    return [
      h("ellipse", { key: "fl", cx: 32, cy: 58.5, rx: 27, ry: 3.5, fill: "#e8e8f0" }),
      h("path", { key: "cn", d: "M4 15 V5 h10 M50 5 h10 v10 M60 49 v10 h-10 M14 59 H4 V49", fill: "none", stroke: YR, strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("rect", { key: "lg1", x: 55, y: 37, width: 3, height: 20, fill: YD, stroke: K, strokeWidth: 1.2 }),
      h("path", { key: "mc", d: "M40 33 v-10 h15 v4.5 h-4.5 v5.5 z", fill: "#e8e8f0", stroke: K, strokeWidth: 1.5, strokeLinejoin: "round" }), h("circle", { key: "mw", cx: 51, cy: 25, r: 1.4, fill: YR }),
      h("rect", { key: "tb", x: 36, y: 33, width: 24, height: 4.5, rx: 1, fill: YG, stroke: K, strokeWidth: 1.6 }),
      h("rect", { key: "l1", x: 17, y: 34, width: 5, height: 21, rx: 1.5, fill: YD, stroke: K, strokeWidth: 1.4 }), h("rect", { key: "l2", x: 22, y: 34, width: 5, height: 21, rx: 1.5, fill: YD, stroke: K, strokeWidth: 1.4 }),
      h("path", { key: "sh", d: "M15 56 h7 M22.5 56 h7", stroke: K, strokeWidth: 2.6, strokeLinecap: "round" }),
      h("path", { key: "ao", d: "M26 21 L31 25 L38 29.5", fill: "none", stroke: K, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("path", { key: "ai", d: "M26 21 L31 25 L38 29.5", fill: "none", stroke: SK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("rect", { key: "tr", x: 15.5, y: 18, width: 13, height: 18, rx: 4.5, fill: YB, stroke: K, strokeWidth: 1.6 }),
      h("circle", { key: "hd", cx: 22, cy: 12, r: 5.2, fill: SK, stroke: K, strokeWidth: 1.5 }),
      h("path", { key: "hr", d: "M16.8 11.2 q0.6 -6 5.2 -6 q4.6 0 5.2 6 q-2.6 -2.4 -5.2 -2.4 q-2.6 0 -5.2 2.4 z", fill: K }),
      h("path", { key: "sk", d: "M22 12 L22 19.5 L31 25 L38 29.5 M22 19.5 L22 34 L20.5 44.5 L19.5 54", fill: "none", stroke: YY, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" }),
      ...jt.map(([x, y], i) => h("circle", { key: "j" + i, cx: x, cy: y, r: 1.8, fill: YP, stroke: "#fff", strokeWidth: 0.8 })),
      h("path", { key: "ang", d: "M22 28 a6 6 0 0 1 4.6 2.2", fill: "none", stroke: YY, strokeWidth: 1.4 }),
    ];
  },
  "ai-feeling": () => [
    h("path", { key: "cn", d: "M5 21 V13 h8 M39 13 h8 v8 M47 49 v8 h-8 M13 57 H5 V49", fill: "none", stroke: YR, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" }),
    h("circle", { key: "fc", cx: 26, cy: 35, r: 17, fill: YL, stroke: K, strokeWidth: 2 }),
    h("ellipse", { key: "e1", cx: 20, cy: 31, rx: 2, ry: 2.7, fill: K }), h("ellipse", { key: "e2", cx: 32, cy: 31, rx: 2, ry: 2.7, fill: K }),
    h("path", { key: "b1", d: "M16.5 25.5 q3 -2 6 0 M29.5 25.5 q3 -2 6 0", fill: "none", stroke: K, strokeWidth: 1.5, strokeLinecap: "round" }),
    h("circle", { key: "c1", cx: 16, cy: 38, r: 2.6, fill: YR, opacity: 0.6 }), h("circle", { key: "c2", cx: 36, cy: 38, r: 2.6, fill: YR, opacity: 0.6 }),
    h("path", { key: "mo", d: "M18.5 40 q7.5 7 15 0", fill: "none", stroke: K, strokeWidth: 2, strokeLinecap: "round" }),
    ...[[14, 24], [38, 24], [26, 19.5], [26, 51], [15, 45], [37, 45], [26, 36]].map(([x, y], i) => h("circle", { key: "m" + i, cx: x, cy: y, r: 1.3, fill: YP, stroke: "#fff", strokeWidth: 0.6 })),
    h("rect", { key: "r1", x: 50, y: 28, width: 4, height: 29, rx: 1, fill: YB, stroke: K, strokeWidth: 1.2 }),
    h("rect", { key: "r2", x: 55, y: 38, width: 4, height: 19, rx: 1, fill: YP, stroke: K, strokeWidth: 1.2 }),
    h("rect", { key: "r3", x: 60, y: 47, width: 3.4, height: 10, rx: 1, fill: YR, stroke: K, strokeWidth: 1.2 }),
    h("path", { key: "hb", d: "M49 9 c0 -3.4 4.4 -4 5 -1 c0.6 -3 5 -2.4 5 1 c0 3 -5 6 -5 6 s-5 -3 -5 -6 z", fill: YR, stroke: K, strokeWidth: 1.3 }),
  ],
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
