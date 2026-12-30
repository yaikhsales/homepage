// CE v2 · small isometric drawings for the SAM flow, in the look of the factory floor strip: white tile, navy people, blue and amber things.
import { h } from "./kit";

const U = 4.7, CX = 64, CY = 40, A = 0.866, N = "#22344f", BLUE = "#5b7fb8", SKY = "#a9c0e2", AMB = "#d9973f", GRN = "#2f9e6e", PAPER = "#ffffff", LINE = "#1f2d43";
const P = (x, y, z = 0) => [CX + (x - y) * A * U, CY + (x + y) * 0.5 * U - z * U];
const pts = (l) => l.map((p) => P(...p).map((v) => v.toFixed(1)).join(",")).join(" ");
const dark = (c, k) => { const n = parseInt(c.slice(1), 16); return "#" + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, "0")).join(""); };
const poly = (key, l, fill, w = 0.7) => h("polygon", { key, points: pts(l), fill, stroke: LINE, strokeWidth: w, strokeLinejoin: "round" });
/** A block at x, y, z with its width, depth and height: top, left and right side. */
const box = (k, x, y, z, w, d, t, c) => h("g", { key: k },
  poly("l", [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + t], [x, y + d, z + t]], dark(c, 0.86)),
  poly("r", [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + t], [x + w, y, z + t]], dark(c, 0.72)),
  poly("t", [[x, y, z + t], [x + w, y, z + t], [x + w, y + d, z + t], [x, y + d, z + t]], c));
/** A drawing on an upright sheet that faces the viewer's left; u and v are in tile units from the sheet's top left. */
const sheet = (k, x, y, z, w, t, c, kids) => { const [ox, oy] = P(x, y, z + t); return h("g", { key: k }, box("b", x, y - 0.35, z, w, 0.35, t, c), h("g", { transform: `matrix(${A * U},${0.5 * U},0,${U},${ox},${oy})` }, kids)); };
const bar = (k, x, y, w, t, c) => h("rect", { key: k, x, y, width: w, height: t, fill: c, rx: 0.12 });
const legs = (k, x, y, w, d, t) => [[x, y + d - 0.3], [x + w - 0.3, y + d - 0.3], [x + w - 0.3, y]].map(([a, b], i) => box(k + i, a, b, 0, 0.3, 0.3, t, N));
const desk = (k, x, y, w, d, t = 2.4) => h("g", { key: k }, legs("g", x, y, w, d, t), box("t", x, y, t, w, d, 0.35, "#f7f7f4"));
const person = (k, x, y, c = N) => { const [a, b] = P(x, y); return h("g", { key: k, stroke: LINE, strokeWidth: 0.7 },
  h("path", { d: `M${a - 4.6} ${b} v-15 q0 -5 4.6 -5 q4.6 0 4.6 5 v15 q-4.6 2.6 -9.2 0z`, fill: c }), h("path", { d: `M${a - 4.6} ${b - 9} h9.2`, stroke: "#6f87ad" }), h("circle", { cx: a, cy: b - 23.4, r: 4, fill: "#e6b58f" }), h("path", { d: `M${a - 4} ${b - 23.6} a4 4 0 0 1 8 0 q-4 -2.4 -8 0z`, fill: "#1b2436" })); };
const tick = (k, x, y, r = 5, c = GRN) => h("g", { key: k }, h("circle", { cx: x, cy: y, r, fill: c, stroke: "#fff", strokeWidth: 1 }), h("path", { d: `M${x - r * 0.45} ${y} l${r * 0.33} ${r * 0.36} l${r * 0.62} ${-r * 0.72}`, fill: "none", stroke: "#fff", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" }));
const turn = (k, x, y, n) => h("g", { key: k }, h("circle", { cx: x, cy: y, r: 7.4, fill: "#fff", stroke: AMB, strokeWidth: 1.8, strokeDasharray: "36 10.5", transform: `rotate(-40 ${x} ${y})` }), h("path", { d: `M${x + 3.4} ${y - 9.2} l5 1.6 l-3.6 3.6z`, fill: AMB }), h("text", { x, y: y + 3.2, fontSize: 9, fontWeight: 800, textAnchor: "middle", fill: "#8a5510", fontFamily: "Inter, sans-serif" }, n));
const paper = (w, t, more = []) => [bar("h", 0.5, 0.6, w - 1, 0.55, BLUE), ...Array.from({ length: Math.floor((t - 2.4) / 0.9) }, (_, i) => bar(i, 0.5, 1.8 + i * 0.9, (w - 1) * (i % 2 ? 0.62 : 0.9), 0.36, "#b9c4d6")), ...more];
const machine = (k, x, y) => h("g", { key: k }, desk("d", x, y, 4, 2.6), box("a", x + 0.7, y + 1, 2.75, 2.4, 0.8, 0.35, "#cfd8e6"), box("b", x + 2.4, y + 1, 3.1, 0.7, 0.8, 1.3, BLUE), box("c", x + 0.6, y + 1, 4.2, 2.5, 0.8, 0.6, BLUE), box("e", x + 0.6, y + 1.2, 3.2, 0.45, 0.45, 1, "#e8edf5"));
const watch = (k, x, y, r) => h("g", { key: k }, h("rect", { x: x - 1.6, y: y - r - 3.4, width: 3.2, height: 3, rx: 0.8, fill: N }), h("circle", { cx: x, cy: y, r, fill: "#fff", stroke: N, strokeWidth: 2 }), h("path", { d: `M${x} ${y} L${x} ${y - r + 3} A${r - 3} ${r - 3} 0 0 1 ${x + (r - 3) * 0.87} ${y + (r - 3) * 0.5}Z`, fill: "#f3c98a" }), h("path", { d: `M${x} ${y - r + 3.4} V${y} L${x + 4} ${y + 2.4}`, fill: "none", stroke: N, strokeWidth: 1.5, strokeLinecap: "round" }));
const shirt = (k, x, y) => h("path", { key: k, transform: `translate(${x} ${y})`, d: "M-5 -9 L-10.5 -5.5 L-8 -1 L-5.6 -2.4 V9 H5.6 V-2.4 L8 -1 L10.5 -5.5 L5 -9 Q0 -5.6 -5 -9Z", fill: SKY, stroke: LINE, strokeWidth: 0.8, strokeLinejoin: "round" });
const at2 = (x, y, z, f) => f(...P(x, y, z));

const doc = (n) => [desk("d", 1.6, 3.4, 5.6, 3.4), sheet("p", 2.2, 4.6, 2.75, 4.2, 5.4, PAPER, paper(4.2, 5.4)), person("w", 9, 2.6), n && at2(6.6, 4.4, 7.6, (a, b) => turn("n", a, b, n))];
const ART = {
  alloc: () => [sheet("w", 0.8, 1.6, 1.2, 8, 6, "#eef1f5", [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => bar(r + "-" + c, 0.5 + c * 1.85, 0.6 + r * 1.75, 1.5, 1.3, [BLUE, AMB, GRN, SKY][(r * 3 + c) % 4])))), box("p1", 0.9, 1.3, 0, 0.3, 0.3, 1.2, N), box("p2", 8.3, 1.3, 0, 0.3, 0.3, 1.2, N), person("a", 4.4, 6), person("b", 7, 7.4, BLUE)],
  request: () => [desk("d", 1.4, 3, 6, 3.6), box("pc", 1.9, 3.6, 2.75, 2, 1.4, 0.9, SKY), box("s", 4.8, 4, 2.75, 1.7, 1.7, 0.6, PAPER), person("w", 9, 3.2), at2(5.4, 3.6, 8.2, (a, b) => h("g", { key: "q" }, h("path", { d: `M${a - 13} ${b - 8} h26 v14 h-16 l-5 5 v-5 h-5z`, fill: "#fff", stroke: N, strokeWidth: 1.1, strokeLinejoin: "round" }), h("text", { x: a, y: b + 2.6, fontSize: 9, fontWeight: 800, textAnchor: "middle", fill: "#1d4ed8", fontFamily: "Inter, sans-serif" }, "SAM?")))],
  process: () => [desk("d", 1.2, 3.2, 6.4, 3.4), sheet("m", 1.8, 4.4, 3.2, 3.6, 2.8, N, [bar("s", 0.3, 0.3, 3, 2.1, "#dbe7f8"), bar("a", 0.7, 1.5, 0.4, 0.7, BLUE), bar("b", 1.4, 1.1, 0.4, 1.1, BLUE), bar("c", 2.1, 0.7, 0.4, 1.5, AMB)]), person("w", 4.4, 1.6), at2(8.4, 5.2, 5.6, (a, b) => watch("t", a, b, 10))],
  sample: () => [machine("m", 1, 3.8), person("w", 2.6, 2.2), box("st", 7.6, 4.4, 0, 1.6, 1.6, 0.3, N), at2(8.4, 5.2, 0.3, (a, b) => h("path", { key: "po", d: `M${a} ${b} v-16`, stroke: N, strokeWidth: 1.8 })), at2(8.4, 5.2, 5, (a, b) => shirt("sh", a, b))],
  quote: () => [...doc(), at2(7.4, 5.4, 4, (a, b) => h("g", { key: "c" }, h("circle", { cx: a, cy: b, r: 7, fill: "#f3c98a", stroke: "#8a5510", strokeWidth: 1.2 }), h("text", { x: a, y: b + 3.4, fontSize: 9.5, fontWeight: 800, textAnchor: "middle", fill: "#7a4a0d", fontFamily: "Inter, sans-serif" }, "$")))],
  q1: () => doc(1), q2: () => doc(2), q3: () => doc(3), q4: () => doc(4),
  pp: () => [sheet("p", 0.8, 2, 0.6, 3.8, 5, PAPER, paper(3.8, 5)), machine("m", 4.6, 4.6), person("w", 7.6, 2.6), at2(2.8, 2, 6.6, (a, b) => tick("t", a, b, 6))],
  p1: () => [machine("m", 1.4, 4), person("w", 3.4, 2.2), at2(8, 3.6, 4.6, (a, b) => turn("n", a, b, 1)), box("k", 7.2, 5, 0, 1.6, 1.6, 1.4, AMB)],
  p2: () => [machine("m", 1.4, 4), person("w", 3.4, 2.2), at2(8, 3.6, 4.6, (a, b) => turn("n", a, b, 2)), box("k", 7.2, 5, 0, 1.6, 1.6, 1.4, AMB), box("k2", 7.2, 5, 1.4, 1.6, 1.6, 1.4, AMB)],
  conf: () => [box("b", 2.4, 3, 0, 5, 4, 0.8, SKY), sheet("p", 3, 5.4, 0.8, 4, 5.4, PAPER, paper(4, 5.4)), at2(6.6, 5.4, 3, (a, b) => tick("t", a, b, 8)), person("w", 9, 2.8)],
  post: () => [desk("d", 1.2, 3, 7, 4), sheet("s", 1.8, 4.2, 2.75, 3.8, 4.4, PAPER, [bar("a", 0.5, 2.4, 0.7, 1.5, BLUE), bar("b", 1.5, 1.6, 0.7, 2.3, AMB), bar("c", 2.5, 0.8, 0.7, 3.1, GRN)]), ...[0, 1, 2].map((i) => box("c" + i, 6.2, 4.6, 2.75 + i * 0.5, 1.3, 1.3, 0.5, "#eec07a")), person("w", 9.2, 2.6)],
};
export const Station = ({ k, side, color = "#5b7fb8" }) => { const [lx, ly] = P(0, 10, 0);
  return h("svg", { viewBox: "0 0 128 98", className: "block h-auto w-full", "aria-hidden": true, "data-no-i18n": true },
    h("g", null, poly("l", [[0, 10, -1.6], [10, 10, -1.6], [10, 10, 0], [0, 10, 0]], "#d3dbd6"), poly("r", [[10, 0, -1.6], [10, 10, -1.6], [10, 10, 0], [10, 0, 0]], "#aebcb7"), poly("t", [[0, 0], [10, 0], [10, 10], [0, 10]], "#fcfcfa"),
      h("g", { transform: `matrix(${A},0.5,0,1,${lx},${ly})` }, h("text", { x: 4, y: 5.8, fontSize: 5, fontWeight: 700, letterSpacing: 0.4, fill: color, fontFamily: "ui-monospace, monospace" }, side))),
    ART[k]()); };
