// CE v2 · the "Coming Soon" cards — demo previews that run in the browser (the old M1 simulator they used is
// gone, so they showed "data is unavailable"). Every figure comes from the same TEST FACTORY demo stores the
// live modules use, so the modules agree: styles + approved operation breakdowns (Product Development /
// Operation Breakdown), lines + stations + machines + operators (Machine Layout / Inventory), and the line
// balance (Line Balancing). Seeded, so every visitor sees the same factory. Made-up names and figures.
import { useMemo, useState } from "react";
import { h, Shell, Chip, Card, Btn, Select, Table, Modal, useToast, ST_OPS, rnd, fmt, daysAgo, KM } from "./kit";
import { ceProd, ceTotalSmv, balance } from "./Production";
import { ceMachine, ceWorkerName } from "./Machine";
import { usePaPageContext } from "../../chatbot/page-context";
import { Sketch } from "../sketches";

// ---------------------------------------------------------------------------------------------------
// the shared demo world
const WAGE = 262, LINE_OH = 9200, MIN_DAY = 480, DAYS = 26, EFF_T = 85;
const HOURS = ["07-08", "08-09", "09-10", "10-11", "11-12", "13-14", "14-15", "15-16"];
const MC_NAME = { SNLS: "Single Needle Lockstitch", OL4: "4-Thread Overlock", FL: "Flatlock / Interlock", BT: "Bartack", BH: "Button Hole", BS: "Button Sew", HP: "Heat Press", MAN: "Manual / Table", DNLS: "Double Needle Lockstitch", OL5: "5-Thread Safety Stitch", CS: "Chain Stitch", IRON: "Steam Iron" };
const mcOfName = (name) => (ST_OPS.find((o) => o.machine === name) || {}).mc || "MAN";
const opsOf = (st) => st.versions[st.versions.length - 1].ops;

let W = null;
const world = () => {
  if (W) return W;
  const prod = ceProd(), mach = ceMachine();
  const lines = mach.lines.map((l) => {
    const st = prod.styles.find((s) => s.fsn === l.style) || prod.styles[0];
    const ops = opsOf(st), smv = ceTotalSmv(ops);
    const opers = l.slots.filter((s) => s.worker).length;
    const target = Math.floor((opers * MIN_DAY * EFF_T) / 100 / smv);
    const hourly = HOURS.map((hr, i) => Math.round((target / 8) * rnd(l.name + hr, 0.86, 1.1) * (i === 0 ? 0.84 : i === 5 ? 0.92 : 1)));
    const out = hourly.reduce((a, b) => a + b, 0);
    const eff = (out * smv) / (opers * MIN_DAY) * 100;
    const cost = opers * WAGE + LINE_OH, minutes = opers * MIN_DAY * DAYS;
    const cpm = cost / minutes, ecpm = cpm / (eff / 100);
    return { ...l, st, ops, smv, opers, target, hourly, out, eff, cost, minutes, cpm, ecpm, cut: Math.round(out * rnd(l.name + "c", 1.04, 1.12)), pack: Math.round(out * rnd(l.name + "p", 0.86, 0.97)) };
  });
  W = { prod, mach, lines };
  return W;
};
const Kpis = ({ items }) => h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, items.map(([l, v, tone, sub]) =>
  h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2.5" }, h("div", { className: "text-[10.5px] font-semibold uppercase tracking-wide text-gray-500" }, l),
    h("div", { className: "text-[20px] font-extrabold tabular-nums " + ({ green: "text-emerald-600", red: "text-red-600", amber: "text-amber-600", blue: "text-blue-600" }[tone] || "text-gray-900") }, v),
    sub && h("div", { className: "text-[10.5px] text-gray-500" }, sub))));
const Head = ({ km, title, sub, right }) => h("div", { className: "flex flex-wrap items-end justify-between gap-3 mb-3" },
  h("div", null, h(Chip, { tone: "gray", dot: true }, "Coming soon in CE v2 · demo preview"), h("div", { className: "mt-2 text-[12px] text-gray-500", style: KM }, km),
    h("h1", { className: "text-[22px] font-extrabold text-gray-900 leading-tight" }, title), h("p", { className: "mt-1 text-[12.5px] text-gray-600 max-w-3xl" }, sub)), right || null);
const csv = (name, rows) => { const a = document.createElement("a"); a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n")); a.download = name; a.click(); };
const money = (v, d = 0) => "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const pctTone = (p) => (p >= 85 ? "text-emerald-600" : p >= 70 ? "text-amber-600" : "text-red-600");

// bar chart: bars [{label, v, tone?, sub?}], optional line value (target)
const Bars = ({ bars, line, unit = "", height = 180, fmtV = (v) => fmt(v, 0) }) => {
  const max = Math.max(line || 0, ...bars.map((b) => b.v)) * 1.12 || 1;
  const w = 100 / bars.length;
  return h("div", { className: "relative", style: { height: height + 34 } },
    h("svg", { viewBox: `0 0 100 ${height}`, preserveAspectRatio: "none", className: "absolute inset-x-0 top-0 w-full", style: { height } },
      bars.map((b, i) => { const bh = (b.v / max) * height; return h("rect", { key: i, x: i * w + w * 0.18, y: height - bh, width: w * 0.64, height: bh, rx: 0.6, fill: b.tone || "#3b82f6" }); }),
      line ? h("line", { x1: 0, x2: 100, y1: height - (line / max) * height, y2: height - (line / max) * height, stroke: "#ef4444", strokeWidth: 0.5, strokeDasharray: "1.5 1", vectorEffect: "non-scaling-stroke" }) : null),
    h("div", { className: "absolute inset-x-0 top-0 flex", style: { height } }, bars.map((b, i) => h("div", { key: i, className: "flex-1 relative" }, h("div", { className: "absolute inset-x-0 text-center text-[10px] font-semibold text-gray-700 tabular-nums", style: { bottom: (b.v / max) * height + 2 } }, fmtV(b.v) + unit)))),
    h("div", { className: "absolute inset-x-0 flex", style: { top: height + 4 } }, bars.map((b, i) => h("div", { key: i, className: "flex-1 text-center text-[10px] text-gray-500 leading-tight truncate px-0.5" }, b.label, b.sub && h("div", { className: "text-gray-400" }, b.sub)))));
};
// line chart: series [{name, color, pts:[numbers]}], x labels
const Lines = ({ series, xs, height = 170, max, min = 0, unit = "" }) => {
  const vals = series.flatMap((s) => s.pts).filter((v) => v != null);
  const mx = max || Math.max(...vals) * 1.1, mn = min === "auto" ? Math.min(...vals) * 0.9 : min;
  const X = (i) => 4 + (i / (xs.length - 1)) * 92, Y = (v) => height - 14 - ((v - mn) / (mx - mn)) * (height - 24);
  return h("div", null,
    h("svg", { viewBox: `0 0 100 ${height}`, preserveAspectRatio: "none", className: "w-full", style: { height } },
      [0.25, 0.5, 0.75, 1].map((f) => h("line", { key: f, x1: 4, x2: 96, y1: Y(mn + (mx - mn) * f), y2: Y(mn + (mx - mn) * f), stroke: "#e5e7eb", strokeWidth: 0.4, vectorEffect: "non-scaling-stroke" })),
      series.map((s) => h("polyline", { key: s.name, points: s.pts.map((v, i) => (v == null ? null : X(i) + "," + Y(v))).filter(Boolean).join(" "), fill: "none", stroke: s.color, strokeWidth: 2, strokeDasharray: s.dash ? "4 3" : undefined, vectorEffect: "non-scaling-stroke" }))),
    h("div", { className: "flex justify-between px-[4%] text-[10px] text-gray-500" }, xs.map((x, i) => h("span", { key: i }, x))),
    h("div", { className: "mt-1 flex flex-wrap gap-3 text-[11px]" }, series.map((s) => h("span", { key: s.name, className: "inline-flex items-center gap-1" }, h("span", { className: "w-3 h-0.5", style: { background: s.color } }), s.name)), unit && h("span", { className: "text-gray-400" }, unit)));
};

// ===================================================================================================
// GARMENT ANALYSIS — SMV by part, section and machine for every style
export const GarmentAnalysisV2 = () => {
  usePaPageContext({ page: "Garment Analysis" });
  const { prod } = world();
  const [id, setId] = useState(prod.styles[0].fsn);
  const st = prod.styles.find((s) => s.fsn === id), ops = opsOf(st), t = ceTotalSmv(ops);
  const group = (k) => Object.entries(ops.reduce((a, o) => ({ ...a, [o[k]]: (a[o[k]] || 0) + o.smv }), {})).sort((a, b) => b[1] - a[1]);
  const parts = group("part"), secs = group("section"), mcs = group("mc");
  const cx = Math.min(10, (ops.length / 13) * 5 + (t / 6) * 5);
  return h(Shell, { km: "ការវិភាគសម្លៀកបំពាក់", title: "Garment Analysis" },
    h(Head, { km: "ការវិភាគ SMV តាមផ្នែកសម្លៀកបំពាក់", title: "Garment Analysis", sub: "Where the minutes go in each garment — by part, by section and by machine — from the style's latest operation version.",
      right: h(Select, { value: id, onChange: setId, options: prod.styles.map((s) => ({ value: s.fsn, label: s.fsn + " · " + s.garment + " · " + s.status })) }) }),
    h(Kpis, { items: [["Total SMV", fmt(t, 3), "blue", "minutes / piece"], ["Operations", ops.length], ["Pieces / hour @100%", fmt(60 / t, 1), null, "one operator"], ["Complexity", fmt(cx, 1) + " / 10", cx > 7 ? "red" : cx > 5 ? "amber" : "green"]] }),
    h("div", { className: "grid md:grid-cols-[220px_1fr] gap-3 mb-3" },
      h(Card, { title: st.fsn, sub: st.buyer + " · " + st.bsn }, h("div", { className: "flex justify-center" }, h(Sketch, { text: st.garment, size: 150, card: false, label: false })),
        h("div", { className: "mt-2 text-[11.5px] text-gray-600 space-y-0.5" }, h("div", null, st.fabric + " · " + st.comp), h("div", null, st.weight + " · " + st.sizes + " · " + st.colors + " colours"), h("div", null, st.qty.toLocaleString() + " pcs · " + st.po))),
      h(Card, { title: "SMV by garment part", sub: "minutes per piece" }, h(Bars, { bars: parts.map(([k, v]) => ({ label: k, v, tone: "#2563eb" })), fmtV: (v) => fmt(v, 2) }))),
    h("div", { className: "grid md:grid-cols-2 gap-3 mb-3" },
      h(Card, { title: "By section" }, secs.map(([k, v]) => h("div", { key: k, className: "mb-2" }, h("div", { className: "flex justify-between text-[12px]" }, h("span", null, k), h("b", { className: "tabular-nums" }, fmt(v, 3) + " · " + fmt((v / t) * 100, 0) + "%")),
        h("div", { className: "h-2 rounded bg-gray-100" }, h("div", { className: "h-2 rounded bg-emerald-500", style: { width: (v / t) * 100 + "%" } }))))),
      h(Card, { title: "By machine" }, mcs.map(([k, v]) => h("div", { key: k, className: "mb-2" }, h("div", { className: "flex justify-between text-[12px]" }, h("span", null, MC_NAME[k] || k), h("b", { className: "tabular-nums" }, fmt(v, 3) + " · " + fmt((v / t) * 100, 0) + "%")),
        h("div", { className: "h-2 rounded bg-gray-100" }, h("div", { className: "h-2 rounded bg-orange-500", style: { width: (v / t) * 100 + "%" } })))))),
    h(Card, { title: "Operations", pad: false, right: h(Btn, { small: true, onClick: () => csv(st.fsn + "-garment-analysis.csv", [["Seq", "Code", "Operation", "Part", "Section", "Machine", "SMV"], ...ops.map((o) => [o.seq, o.code, o.op, o.part, o.section, o.machine, o.smv])]) }, "Export CSV") },
      h(Table, { dense: true, rows: ops, cols: [{ key: "seq", label: "#" }, { key: "code", label: "Code", render: (o) => h("b", { className: "text-blue-700" }, o.code) }, { key: "op", label: "Operation" }, { key: "part", label: "Part" }, { key: "section", label: "Section" }, { key: "machine", label: "Machine" },
        { key: "smv", label: "SMV", right: true, render: (o) => fmt(o.smv, 3) }, { key: "p", label: "% of garment", right: true, render: (o) => fmt((o.smv / t) * 100, 1) + "%" }] })));
};

// ===================================================================================================
// STYLE COSTING — FOB build-up per style; CM from SMV × the line's effective CPM
const costOf = (st, w) => {
  const smv = ceTotalSmv(opsOf(st)), line = w.lines.find((l) => l.style === st.fsn), ecpm = line ? line.ecpm : w.lines.reduce((a, l) => a + l.ecpm, 0) / w.lines.length;
  const gsm = parseInt(st.weight, 10) || 180, kgDz = +(gsm / 180 * rnd(st.fsn + "k", 1.9, 2.4) * (/Outer|Jacket|Trousers/.test(st.garment) ? 1.6 : 1)).toFixed(2), kgPrice = +rnd(st.fsn + "p", 4.2, 6.8).toFixed(2);
  const fabric = (kgDz * kgPrice) / 12, trims = rnd(st.fsn + "t", 0.18, 0.62) + (/Polo|Jacket/.test(st.garment) ? 0.35 : 0), wash = /Swim|Trousers/.test(st.garment) ? 0 : rnd(st.fsn + "w", 0.06, 0.18), print = rnd(st.fsn + "pr", 0, 1) > 0.5 ? rnd(st.fsn + "pp", 0.12, 0.35) : 0;
  const cm = smv * ecpm, sub = fabric + trims + wash + print + cm, oh = sub * 0.08, profit = (sub + oh) * 0.1, fob = sub + oh + profit;
  return { smv, ecpm, kgDz, kgPrice, fabric, trims, wash, print, cm, oh, profit, fob, quote: +(fob * rnd(st.fsn + "q", 0.97, 1.06)).toFixed(2) };
};
export const StyleCostingV2 = () => {
  usePaPageContext({ page: "Style Costing" });
  const w = world();
  const [open, setOpen] = useState(null);
  const rows = w.prod.styles.map((s) => ({ id: s.fsn, s, c: costOf(s, w) }));
  const parts = (c) => [["Fabric", c.fabric, "#2563eb"], ["Trims", c.trims, "#7c3aed"], ["Wash", c.wash, "#0891b2"], ["Print / emb.", c.print, "#db2777"], ["CM (SMV × CPM)", c.cm, "#059669"], ["Overhead 8%", c.oh, "#64748b"], ["Profit 10%", c.profit, "#f59e0b"]];
  return h(Shell, { km: "ថ្លៃដើមតាមម៉ូដ", title: "Style Costing" },
    h(Head, { km: "ការគណនាតម្លៃ FOB តាមម៉ូដ", title: "Style Costing", sub: "FOB per piece built up from fabric, trims, wash, print and CM. CM = the style's SMV × the effective cost per minute of the line that sews it (see CPM)." }),
    h(Kpis, { items: [["Styles costed", rows.length], ["Average FOB", money(rows.reduce((a, r) => a + r.c.fob, 0) / rows.length, 2), "blue"], ["Average CM", money(rows.reduce((a, r) => a + r.c.cm, 0) / rows.length, 2), "green"], ["Below buyer price", rows.filter((r) => r.c.quote < r.c.fob).length, "red", "quote < cost"]] }),
    h(Card, { title: "Cost per piece by style", sub: "stacked FOB build-up (USD)" }, h("div", { className: "space-y-2" }, rows.map((r) => h("div", { key: r.id, className: "flex items-center gap-2 cursor-pointer", onClick: () => setOpen(r) },
      h("div", { className: "w-20 text-[12px] font-semibold text-blue-700" }, r.id), h("div", { className: "flex-1 flex h-5 rounded overflow-hidden bg-gray-100" }, parts(r.c).map(([k, v, col]) => h("div", { key: k, title: k + " " + money(v, 2), style: { width: (v / (Math.max(...rows.map((x) => x.c.fob)) * 1.04)) * 100 + "%", background: col } }))),
      h("div", { className: "w-16 text-right text-[12px] font-bold tabular-nums" }, money(r.c.fob, 2))))),
      h("div", { className: "mt-3 flex flex-wrap gap-3 text-[11px]" }, parts(rows[0].c).map(([k, , col]) => h("span", { key: k, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-sm", style: { background: col } }), k)))),
    h("div", { className: "mt-3" }, h(Card, { title: "Costing sheet", pad: false, right: h(Btn, { small: true, onClick: () => csv("style-costing.csv", [["Style", "Garment", "SMV", "CPM", "Fabric", "Trims", "CM", "FOB", "Buyer price"], ...rows.map((r) => [r.id, r.s.garment, fmt(r.c.smv, 3), fmt(r.c.ecpm, 4), fmt(r.c.fabric, 2), fmt(r.c.trims, 2), fmt(r.c.cm, 2), fmt(r.c.fob, 2), r.c.quote])]) }, "Export CSV") },
      h(Table, { rows, onRow: setOpen, cols: [{ key: "id", label: "Style", render: (r) => h("div", null, h("b", { className: "text-blue-700" }, r.id), h("div", { className: "text-[11px] text-gray-500" }, r.s.buyer)) }, { key: "g", label: "Garment", render: (r) => r.s.garment },
        { key: "smv", label: "SMV", right: true, render: (r) => fmt(r.c.smv, 3) }, { key: "cpm", label: "CPM", right: true, render: (r) => "$" + fmt(r.c.ecpm, 4) }, { key: "f", label: "Fabric", right: true, render: (r) => money(r.c.fabric, 2) },
        { key: "cm", label: "CM", right: true, render: (r) => money(r.c.cm, 2) }, { key: "fob", label: "FOB / pc", right: true, render: (r) => h("b", null, money(r.c.fob, 2)) },
        { key: "q", label: "Buyer price", right: true, render: (r) => h("span", { className: r.c.quote < r.c.fob ? "text-red-600 font-semibold" : "text-emerald-700" }, money(r.c.quote, 2)) },
        { key: "m", label: "Margin", right: true, render: (r) => fmt(((r.c.quote - (r.c.fob - r.c.profit)) / r.c.quote) * 100, 1) + "%" }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? "Costing sheet · " + open.id + " · " + open.s.garment : "", width: 520 }, open && h("div", { className: "text-[12.5px]" },
      h("div", { className: "text-gray-500 mb-2" }, open.s.buyer + " · " + open.s.bsn + " · " + open.s.qty.toLocaleString() + " pcs · " + open.s.comp + " " + open.s.weight),
      h(Table, { dense: true, rows: [["Fabric", open.c.kgDz + " kg/dz × " + money(open.c.kgPrice, 2) + "/kg ÷ 12", open.c.fabric], ["Trims", "labels, thread, tags, poly bag, carton", open.c.trims], ["Wash", open.c.wash ? "garment wash" : "none", open.c.wash], ["Print / emb.", open.c.print ? "front print" : "none", open.c.print], ["CM", fmt(open.c.smv, 3) + " SMV × $" + fmt(open.c.ecpm, 4) + "/min", open.c.cm], ["Overhead", "8% of cost", open.c.oh], ["Profit", "10%", open.c.profit], ["FOB", "per piece", open.c.fob]].map(([k, b, v]) => ({ id: k, k, b, v })),
        cols: [{ key: "k", label: "Item", render: (r) => h("b", null, r.k) }, { key: "b", label: "Basis" }, { key: "v", label: "USD / pc", right: true, render: (r) => money(r.v, 3) }] }),
      h("div", { className: "mt-2 text-gray-600" }, "Order value at buyer price: ", h("b", null, money(open.c.quote * open.s.qty)), " · cost ", money((open.c.fob - open.c.profit) * open.s.qty)))));
};

// ===================================================================================================
// COST CENTERS — direct / indirect monthly cost by department
const centers = (w) => {
  const sew = w.lines.map((l) => ({ id: "CC-S" + (l.id + 1), name: "Sewing " + l.name, kind: "Direct", head: l.opers + 2, wage: (l.opers + 2) * WAGE, oh: LINE_OH * 0.55, out: l.out * DAYS }));
  const other = [["CC-C1", "Cutting", "Direct", 22], ["CC-F1", "Finishing & ironing", "Direct", 18], ["CC-P1", "Packing", "Direct", 14], ["CC-Q1", "Quality (QC / QA)", "Indirect", 16], ["CC-M1", "Maintenance (mechanics)", "Indirect", 8], ["CC-W1", "Warehouse", "Indirect", 9], ["CC-I1", "IE / CE office", "Indirect", 5], ["CC-A1", "Admin & HR", "Indirect", 12]]
    .map(([id, name, kind, head]) => ({ id, name, kind, head, wage: head * WAGE * (kind === "Indirect" ? 1.35 : 1), oh: rnd(id, 1800, 5200), out: null }));
  return [...sew, ...other].map((c) => ({ ...c, total: c.wage + c.oh, trend: Array.from({ length: 6 }, (_, i) => (c.wage + c.oh) * rnd(c.id + i, 0.93, 1.05)) }));
};
const MONTHS = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 5 + i); return d.toLocaleString("en-US", { month: "short" }); });
export const CostCentersV2 = () => {
  usePaPageContext({ page: "Cost Centers" });
  const w = world(), cc = centers(w);
  const [open, setOpen] = useState(null);
  const tot = cc.reduce((a, c) => a + c.total, 0), dir = cc.filter((c) => c.kind === "Direct").reduce((a, c) => a + c.total, 0);
  return h(Shell, { km: "មជ្ឈមណ្ឌលថ្លៃដើម", title: "Cost Centers" },
    h(Head, { km: "ការវិភាគថ្លៃដើមផ្ទាល់ និងប្រយោល", title: "Cost Centers", sub: "This month's cost by department — wages plus allocated overhead (power, rent, depreciation). Sewing centres carry the operators on each line." }),
    h(Kpis, { items: [["Monthly cost", money(tot), "blue"], ["Direct", money(dir), "green", fmt((dir / tot) * 100, 0) + "%"], ["Indirect", money(tot - dir), "amber", fmt(((tot - dir) / tot) * 100, 0) + "%"], ["Headcount", cc.reduce((a, c) => a + c.head, 0)]] }),
    h(Card, { title: "Cost by centre", sub: "USD this month" }, h(Bars, { bars: cc.map((c) => ({ label: c.name.replace("Sewing ", "").replace(/ \(.*\)/, "").replace(" & ironing", ""), v: c.total, tone: c.kind === "Direct" ? "#059669" : "#f59e0b" })), fmtV: (v) => fmt(v / 1000, 1) + "k" })),
    h("div", { className: "mt-3" }, h(Card, { title: "Cost centres", pad: false, right: h(Btn, { small: true, onClick: () => csv("cost-centers.csv", [["Code", "Centre", "Type", "Headcount", "Wages", "Overhead", "Total"], ...cc.map((c) => [c.id, c.name, c.kind, c.head, fmt(c.wage, 0), fmt(c.oh, 0), fmt(c.total, 0)])]) }, "Export CSV") },
      h(Table, { rows: cc, onRow: setOpen, cols: [{ key: "id", label: "Code", render: (c) => h("b", { className: "text-blue-700" }, c.id) }, { key: "name", label: "Centre" }, { key: "kind", label: "Type", render: (c) => h(Chip, { tone: c.kind === "Direct" ? "green" : "amber" }, c.kind) },
        { key: "head", label: "Heads", right: true }, { key: "wage", label: "Wages", right: true, render: (c) => money(c.wage) }, { key: "oh", label: "Overhead", right: true, render: (c) => money(c.oh) }, { key: "total", label: "Total", right: true, render: (c) => h("b", null, money(c.total)) },
        { key: "pc", label: "Cost / pc", right: true, render: (c) => (c.out ? "$" + fmt(c.total / c.out, 3) : "—") }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.id + " · " + open.name : "", width: 560 }, open && h("div", null,
      h(Kpis, { items: [["Headcount", open.head], ["Wages", money(open.wage)], ["Overhead", money(open.oh)], ["Total", money(open.total), "blue"]] }),
      h(Lines, { series: [{ name: "Monthly cost (USD)", color: "#2563eb", pts: open.trend }], xs: MONTHS, height: 140 }),
      open.out ? h("div", { className: "mt-2 text-[12px] text-gray-600" }, "Output this month ≈ " + open.out.toLocaleString() + " pcs → $" + fmt(open.total / open.out, 3) + " per piece.") : null)));
};

// ===================================================================================================
// CPM — cost per minute per line, 6-month trend
export const CpmV2 = () => {
  usePaPageContext({ page: "CPM" });
  const w = world();
  const [open, setOpen] = useState(null);
  const avg = w.lines.reduce((a, l) => a + l.ecpm, 0) / w.lines.length;
  const trend = (l) => MONTHS.map((m, i) => l.ecpm * rnd(l.name + m, 0.9, 1.1) * (1 + (5 - i) * 0.012));
  return h(Shell, { km: "ថ្លៃដើមក្នុងមួយនាទី", title: "CPM — Cost per Minute" },
    h(Head, { km: "ថ្លៃដើមក្នុងមួយនាទី តាមខ្សែផលិតកម្ម", title: "CPM — Cost per Minute", sub: "Line cost per month ÷ minutes available = CPM at 100%. Divided by the line's real efficiency it is the effective CPM — what each SMV minute really costs (used by Style Costing)." }),
    h(Kpis, { items: [["Factory effective CPM", "$" + fmt(avg, 4), "blue"], ["Best line", w.lines.slice().sort((a, b) => a.ecpm - b.ecpm)[0].name, "green"], ["Wage / operator", money(WAGE) + "/mo"], ["Overhead / line", money(LINE_OH) + "/mo"]] }),
    h(Card, { title: "Effective CPM trend", sub: "USD per SMV minute, last 6 months" }, h(Lines, { series: w.lines.map((l, i) => ({ name: l.name + " · " + l.style, color: ["#2563eb", "#059669", "#f59e0b", "#db2777"][i], pts: trend(l) })), xs: MONTHS, min: "auto", unit: "USD / min" })),
    h("div", { className: "mt-3" }, h(Card, { title: "CPM by line", pad: false }, h(Table, { rows: w.lines.map((l) => ({ ...l, id: l.name })), onRow: setOpen, cols: [
      { key: "name", label: "Line", render: (l) => h("b", { className: "text-blue-700" }, l.name) }, { key: "style", label: "Style", render: (l) => l.style + " · " + l.garment }, { key: "opers", label: "Operators", right: true },
      { key: "cost", label: "Monthly cost", right: true, render: (l) => money(l.cost) }, { key: "min", label: "Minutes", right: true, render: (l) => l.minutes.toLocaleString() }, { key: "cpm", label: "CPM @100%", right: true, render: (l) => "$" + fmt(l.cpm, 4) },
      { key: "eff", label: "Efficiency", right: true, render: (l) => h("span", { className: pctTone(l.eff) }, fmt(l.eff, 1) + "%") }, { key: "ecpm", label: "Effective CPM", right: true, render: (l) => h("b", null, "$" + fmt(l.ecpm, 4)) }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.name + " · CPM build-up" : "", width: 500 }, open && h(Table, { dense: true, rows: [["Operators", open.opers], ["Wages", money(open.opers * WAGE)], ["Line overhead", money(LINE_OH)], ["Monthly cost", money(open.cost)], ["Minutes (" + open.opers + " × " + MIN_DAY + " × " + DAYS + ")", open.minutes.toLocaleString()], ["CPM at 100%", "$" + fmt(open.cpm, 4)], ["Efficiency today", fmt(open.eff, 1) + "%"], ["Effective CPM", "$" + fmt(open.ecpm, 4)], ["CM of " + open.style + " (" + fmt(open.smv, 3) + " SMV)", money(open.smv * open.ecpm, 3)]].map(([k, v]) => ({ id: k, k, v })), cols: [{ key: "k", label: "Item" }, { key: "v", label: "Value", right: true, render: (r) => h("b", null, r.v) }] })));
};

// ===================================================================================================
// CUT / SEW / PACK PRODUCTIVITY — hour by hour, per line
export const ProductivityV2 = () => {
  usePaPageContext({ page: "Cut, Sew, Pack productivity" });
  const w = world();
  const [li, setLi] = useState("0");
  const l = w.lines[+li];
  const tot = (k) => w.lines.reduce((a, x) => a + x[k], 0);
  return h(Shell, { km: "ផលិតភាព កាត់ ដេរ វេចខ្ចប់", title: "Cut, Sew, Pack productivity" },
    h(Head, { km: "ផលិតផលប្រចាំម៉ោង តាមខ្សែ", title: "Cut, Sew, Pack productivity", sub: "Today's output hour by hour against the hourly target from Line Balancing (operators × 60 × 85% ÷ SMV).", right: h(Select, { value: li, onChange: setLi, options: w.lines.map((x, i) => ({ value: String(i), label: x.name + " · " + x.style })) }) }),
    h(Kpis, { items: [["Cut today", tot("cut").toLocaleString(), null, "pcs"], ["Sewn today", tot("out").toLocaleString(), "blue", "of " + tot("target").toLocaleString() + " target"], ["Packed today", tot("pack").toLocaleString(), null, "pcs"], ["Factory efficiency", fmt(w.lines.reduce((a, x) => a + x.out * x.smv, 0) / w.lines.reduce((a, x) => a + x.opers * MIN_DAY, 0) * 100, 1) + "%", "green"]] }),
    h(Card, { title: l.name + " · " + l.style + " " + l.garment + " — hourly output", sub: l.opers + " operators · SMV " + fmt(l.smv, 3) + " · target " + Math.round(l.target / 8) + " pcs/h (red line)" },
      h(Bars, { bars: l.hourly.map((v, i) => ({ label: HOURS[i], v, tone: v >= l.target / 8 ? "#059669" : v >= l.target / 8 * 0.9 ? "#f59e0b" : "#ef4444" })), line: l.target / 8 })),
    h("div", { className: "mt-3" }, h(Card, { title: "Lines today", pad: false }, h(Table, { rows: w.lines.map((x, i) => ({ ...x, id: x.name, i })), onRow: (x) => setLi(String(x.i)), cols: [
      { key: "name", label: "Line", render: (x) => h("b", { className: "text-blue-700" }, x.name) }, { key: "style", label: "Style", render: (x) => x.style + " · " + x.garment }, { key: "cut", label: "Cut", right: true, render: (x) => x.cut.toLocaleString() },
      { key: "out", label: "Sewn", right: true, render: (x) => h("b", null, x.out.toLocaleString()) }, { key: "target", label: "Target", right: true, render: (x) => x.target.toLocaleString() }, { key: "pack", label: "Packed", right: true, render: (x) => x.pack.toLocaleString() },
      { key: "wip", label: "Sewing WIP", right: true, render: (x) => (x.cut - x.out).toLocaleString() }, { key: "eff", label: "Efficiency", right: true, render: (x) => h("b", { className: pctTone(x.eff) }, fmt(x.eff, 1) + "%") }] }))));
};

// ===================================================================================================
// TEAM PERFORMANCE — operator efficiency per line (earned minutes ÷ attended minutes)
const team = (l) => l.slots.filter((s) => s.worker).map((s) => {
  const code = (s.op || "").split(" ")[0], o = l.ops.find((x) => x.code === code) || ST_OPS.find((x) => x.code === code) || { smv: 0.4 };
  const eff = rnd(s.worker + "eff", 58, 112), pcs = Math.round((eff / 100) * MIN_DAY / o.smv);
  return { id: s.worker, name: ceWorkerName(s.worker), st: "S" + s.no, op: s.op, smv: o.smv, pcs, eff, rft: rnd(s.worker + "rft", 93, 99.6), grade: eff >= 95 ? "A" : eff >= 80 ? "B" : eff >= 65 ? "C" : "D" };
});
export const TeamPerformanceV2 = () => {
  usePaPageContext({ page: "Team Performance" });
  const w = world();
  const [li, setLi] = useState("0"), [open, setOpen] = useState(null);
  const l = w.lines[+li], rows = team(l).sort((a, b) => b.eff - a.eff);
  const avg = rows.reduce((a, r) => a + r.eff, 0) / rows.length;
  return h(Shell, { km: "សមិទ្ធផលក្រុម", title: "Team Performance" },
    h(Head, { km: "ប្រសិទ្ធភាពប្រតិបត្តិករ តាមខ្សែ", title: "Team Performance", sub: "Each operator's efficiency today = pieces × the operation's SMV ÷ minutes worked. Grades: A ≥ 95%, B ≥ 80%, C ≥ 65%.", right: h(Select, { value: li, onChange: setLi, options: w.lines.map((x, i) => ({ value: String(i), label: x.name + " · " + x.style })) }) }),
    h(Kpis, { items: [["Operators", rows.length], ["Average efficiency", fmt(avg, 1) + "%", avg >= 85 ? "green" : "amber"], ["Grade A", rows.filter((r) => r.grade === "A").length, "green"], ["Below 65%", rows.filter((r) => r.eff < 65).length, "red", "need coaching"]] }),
    h(Card, { title: "Efficiency by operator", sub: l.name + " · " + l.style + " — sorted, 85% target (red line)" }, h(Bars, { bars: rows.map((r) => ({ label: r.st, v: r.eff, tone: r.eff >= 85 ? "#059669" : r.eff >= 65 ? "#f59e0b" : "#ef4444" })), line: 85, height: 150 })),
    h("div", { className: "mt-3" }, h(Card, { title: "Operators", pad: false }, h(Table, { dense: true, rows, onRow: setOpen, cols: [
      { key: "name", label: "Operator", render: (r) => h("div", null, h("b", null, r.name), h("div", { className: "text-[10.5px] text-gray-400" }, r.id)) }, { key: "st", label: "Station" }, { key: "op", label: "Operation" },
      { key: "pcs", label: "Pieces", right: true }, { key: "eff", label: "Efficiency", right: true, render: (r) => h("b", { className: pctTone(r.eff) }, fmt(r.eff, 1) + "%") }, { key: "rft", label: "Right first time", right: true, render: (r) => fmt(r.rft, 1) + "%" },
      { key: "grade", label: "Grade", render: (r) => h(Chip, { tone: { A: "green", B: "blue", C: "amber", D: "red" }[r.grade] }, r.grade) }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.name + " · " + open.id : "", width: 520 }, open && h("div", null,
      h("div", { className: "text-[12px] text-gray-600 mb-2" }, l.name + " " + open.st + " · " + open.op + " · SMV " + fmt(open.smv, 3)),
      h(Lines, { series: [{ name: "Efficiency %", color: "#2563eb", pts: Array.from({ length: 10 }, (_, i) => rnd(open.id + "d" + i, open.eff * 0.88, Math.min(118, open.eff * 1.08))) }, { name: "Target 85%", color: "#ef4444", dash: true, pts: Array(10).fill(85) }], xs: Array.from({ length: 10 }, (_, i) => daysAgo(9 - i).slice(5)), max: 125, height: 150 }))));
};

// ===================================================================================================
// SKILL INVENTORY — operators × machine skills
const SKILLS = ["SNLS", "OL4", "FL", "DNLS", "BT", "BH", "BS"];
const skillsOf = (id, own) => SKILLS.map((k) => { const v = k === own ? rnd(id + k, 0.7, 1) : rnd(id + k, 0, 1); return v > 0.86 ? "A" : v > 0.66 ? "B" : v > 0.48 ? "C" : ""; });
export const SkillInventoryV2 = () => {
  usePaPageContext({ page: "Skill Inventory" });
  const w = world();
  const [li, setLi] = useState("0"), [open, setOpen] = useState(null), [toast, toastNode] = useToast();
  const l = w.lines[+li];
  const rows = l.slots.filter((s) => s.worker).map((s) => ({ id: s.worker, name: ceWorkerName(s.worker), st: "S" + s.no, own: s.mtype, sk: skillsOf(s.worker, s.mtype), cert: daysAgo(Math.floor(rnd(s.worker + "c", 20, 400))) }));
  const multi = rows.filter((r) => r.sk.filter(Boolean).length >= 3).length;
  const col = { A: "bg-emerald-500 text-white", B: "bg-emerald-200 text-emerald-900", C: "bg-amber-100 text-amber-800", "": "bg-gray-50 text-gray-300" };
  return h(Shell, { km: "បញ្ជីជំនាញ", title: "Skill Inventory" },
    toastNode,
    h(Head, { km: "ម៉ាទ្រីសជំនាញប្រតិបត្តិករ", title: "Skill Inventory", sub: "Which operator can run which machine, and how well (A = certified, full speed · B = trained · C = learning). Use it to cover absentees and plan the next style.", right: h(Select, { value: li, onChange: setLi, options: w.lines.map((x, i) => ({ value: String(i), label: x.name + " · " + x.style })) }) }),
    h(Kpis, { items: [["Operators", rows.length], ["Multi-skilled (3+)", multi, "green"], ["Single-skill", rows.filter((r) => r.sk.filter(Boolean).length <= 1).length, "amber"], ["Certifications due", rows.filter((r) => r.cert < daysAgo(365)).length, "red", "older than 1 year"]] }),
    h(Card, { title: "Skill matrix · " + l.name, pad: false, right: h(Btn, { small: true, onClick: () => csv(l.name.replace(" ", "-") + "-skills.csv", [["ID", "Operator", "Station", ...SKILLS], ...rows.map((r) => [r.id, r.name, r.st, ...r.sk])]) }, "Export CSV") },
      h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full text-[12px]" },
        h("thead", null, h("tr", { className: "bg-gray-50 text-[10.5px] uppercase text-gray-500" }, h("th", { className: "px-3 py-2 text-left" }, "Operator"), h("th", { className: "px-2 py-2 text-left" }, "Station"), SKILLS.map((k) => h("th", { key: k, className: "px-1 py-2 text-center", title: MC_NAME[k] }, k)), h("th", { className: "px-3 py-2 text-right" }, "Skills"))),
        h("tbody", null, rows.map((r) => h("tr", { key: r.id, className: "border-t border-gray-100 cursor-pointer hover:bg-blue-50/40", onClick: () => setOpen(r) },
          h("td", { className: "px-3 py-1.5 whitespace-nowrap" }, h("b", null, r.name)), h("td", { className: "px-2 py-1.5" }, r.st),
          r.sk.map((g, i) => h("td", { key: i, className: "px-1 py-1 text-center" }, h("span", { className: "inline-block w-7 rounded text-[11px] font-bold py-0.5 " + col[g] + (SKILLS[i] === r.own ? " ring-2 ring-blue-500" : "") }, g || "·"))),
          h("td", { className: "px-3 py-1.5 text-right font-semibold" }, r.sk.filter(Boolean).length))))))),
    h("div", { className: "mt-2 text-[11px] text-gray-500" }, "Blue ring = the machine the operator runs today (Machine Layout)."),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.name + " · " + open.id : "", width: 480 }, open && h("div", { className: "text-[12.5px]" },
      h("div", { className: "mb-2 text-gray-600" }, l.name + " " + open.st + " · runs " + (MC_NAME[open.own] || open.own) + " · last certified " + open.cert),
      h(Table, { dense: true, rows: SKILLS.map((k, i) => ({ id: k, k, g: open.sk[i] })), cols: [{ key: "k", label: "Machine", render: (r) => MC_NAME[r.k] }, { key: "g", label: "Grade", render: (r) => (r.g ? h(Chip, { tone: r.g === "A" ? "green" : r.g === "B" ? "blue" : "amber" }, r.g) : h("span", { className: "text-gray-400" }, "not trained")) }] }),
      h("div", { className: "mt-3 flex justify-end" }, h(Btn, { tone: "blue", onClick: () => { toast("Training request noted in the demo."); setOpen(null); } }, "Request training")))));
};

// ===================================================================================================
// LEARNING CURVE — new operators day by day vs the standard curve
export const LearningCurveV2 = () => {
  usePaPageContext({ page: "Learning Curve" });
  const w = world();
  const news = w.lines.flatMap((l) => l.slots.filter((s) => s.worker).slice(-3).map((s) => ({ l, s }))).slice(0, 10).map(({ l, s }, i) => {
    const days = 12 + Math.floor(rnd(s.worker + "d", 0, 18)), k = rnd(s.worker + "k", 6.5, 13);
    const pts = Array.from({ length: days }, (_, d) => Math.max(15, 88 * (1 - Math.exp(-(d + 1) / k)) + rnd(s.worker + d, -5, 5)));
    const hit = pts.findIndex((p) => p >= 60);
    return { id: s.worker, name: ceWorkerName(s.worker), line: l.name, st: "S" + s.no, op: s.op, joined: daysAgo(days), days, pts, now: pts[pts.length - 1], hit: hit < 0 ? null : hit + 1, k, color: ["#2563eb", "#059669", "#f59e0b", "#db2777", "#7c3aed", "#0891b2", "#ef4444", "#65a30d", "#ea580c", "#475569"][i] };
  });
  const [pick, setPick] = useState(news.slice(0, 4).map((n) => n.id));
  const std = Array.from({ length: 30 }, (_, d) => 88 * (1 - Math.exp(-(d + 1) / 9)));
  const xs = Array.from({ length: 30 }, (_, d) => (d % 5 === 0 ? "D" + (d + 1) : ""));
  return h(Shell, { km: "ខ្សែកោងការរៀន", title: "Learning Curve" },
    h(Head, { km: "ការរីកចម្រើនរបស់កម្មករថ្មី", title: "Learning Curve", sub: "New operators' daily efficiency since they joined, against the factory's standard curve (60% by day 8, 80% by day 22). Click a name to show or hide it." }),
    h(Kpis, { items: [["New operators", news.length, null, "last 30 days"], ["On or above curve", news.filter((n) => n.now >= std[Math.min(29, n.days - 1)]).length, "green"], ["Behind curve", news.filter((n) => n.now < std[Math.min(29, n.days - 1)] - 5).length, "red"], ["Avg days to 60%", fmt(news.filter((n) => n.hit).reduce((a, n) => a + n.hit, 0) / Math.max(1, news.filter((n) => n.hit).length), 1), "blue"]] }),
    h(Card, { title: "Efficiency by day since joining", sub: "dashed = standard curve" },
      h(Lines, { series: [{ name: "Standard", color: "#94a3b8", dash: true, pts: std }, ...news.filter((n) => pick.includes(n.id)).map((n) => ({ name: n.name, color: n.color, pts: [...n.pts, ...Array(30 - n.days).fill(null)] }))], xs, max: 100, unit: "%" })),
    h("div", { className: "mt-3" }, h(Card, { title: "New operators", pad: false }, h(Table, { dense: true, rows: news, onRow: (n) => setPick((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id])), cols: [
      { key: "s", label: "", render: (n) => h("span", { className: "inline-block w-3 h-3 rounded-full border", style: { background: pick.includes(n.id) ? n.color : "transparent", borderColor: n.color } }) },
      { key: "name", label: "Operator", render: (n) => h("b", null, n.name) }, { key: "line", label: "Line", render: (n) => n.line + " " + n.st }, { key: "op", label: "Operation" }, { key: "joined", label: "Joined" }, { key: "days", label: "Days", right: true },
      { key: "hit", label: "Reached 60%", right: true, render: (n) => (n.hit ? "day " + n.hit : "—") }, { key: "now", label: "Today", right: true, render: (n) => h("b", { className: pctTone(n.now + 10) }, fmt(n.now, 0) + "%") },
      { key: "v", label: "vs curve", right: true, render: (n) => { const d = n.now - std[Math.min(29, n.days - 1)]; return h("span", { className: d >= 0 ? "text-emerald-600" : d > -5 ? "text-amber-600" : "text-red-600" }, (d >= 0 ? "+" : "") + fmt(d, 0)); } }] }))));
};

// ===================================================================================================
// DOWNTIMES — stoppage log + Pareto
const REASONS = [["Needle break", 6, 14], ["Thread break / re-thread", 3, 9], ["Waiting mechanic", 12, 35], ["Machine breakdown", 25, 80], ["Waiting cut panels", 15, 45], ["Style changeover", 40, 120], ["Power cut", 10, 30], ["Quality hold", 10, 40]];
const MECH = ["Mech. Sokun", "Mech. Rithy", "Mech. Vannak", "Mech. Bora"];
const downtimes = (w) => Array.from({ length: 46 }, (_, i) => {
  const l = w.lines[Math.floor(rnd("dl" + i, 0, w.lines.length))], s = l.slots.filter((x) => x.machine)[Math.floor(rnd("ds" + i, 0, l.slots.filter((x) => x.machine).length))];
  const r = REASONS[Math.min(REASONS.length - 1, Math.floor(Math.pow(rnd("dr" + i, 0, 1), 1.6) * REASONS.length))], min = Math.round(rnd("dm" + i, r[1], r[2]));
  const day = Math.floor(rnd("dd" + i, 0, 7)), hh = 7 + Math.floor(rnd("dh" + i, 0, 9));
  return { id: "DT-" + String(2600 + i), date: daysAgo(day), start: String(hh === 12 ? 13 : hh).padStart(2, "0") + ":" + String(Math.floor(rnd("dmm" + i, 0, 59))).padStart(2, "0"), line: l.name, st: "S" + s.no, machine: s.machine, reason: r[0], min, mech: /Waiting cut|Quality|Power/.test(r[0]) ? "—" : MECH[i % 4], lost: Math.round((min / l.smv) * 0.85) };
}).sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1));
export const DowntimesV2 = () => {
  usePaPageContext({ page: "Downtimes" });
  const w = world(), all = useMemo(() => downtimes(w), [w]);
  const [line, setLine] = useState("All lines"), [open, setOpen] = useState(null);
  const rows = all.filter((d) => line === "All lines" || d.line === line);
  const by = Object.entries(rows.reduce((a, d) => ({ ...a, [d.reason]: (a[d.reason] || 0) + d.min }), {})).sort((a, b) => b[1] - a[1]);
  const tot = rows.reduce((a, d) => a + d.min, 0);
  return h(Shell, { km: "ពេលម៉ាស៊ីនឈប់", title: "Downtimes" },
    h(Head, { km: "កំណត់ហេតុការឈប់ដំណើរការ", title: "Downtimes", sub: "Every stoppage of the last 7 days — which machine, why, how long, which mechanic, and the pieces lost (minutes ÷ the line's SMV at 85%).", right: h(Select, { value: line, onChange: setLine, options: ["All lines", ...w.lines.map((l) => l.name)] }) }),
    h(Kpis, { items: [["Stoppages", rows.length], ["Minutes lost", tot.toLocaleString(), "red"], ["Pieces lost", rows.reduce((a, d) => a + d.lost, 0).toLocaleString(), "amber"], ["Top reason", by[0] ? by[0][0] : "—", null, by[0] ? fmt((by[0][1] / tot) * 100, 0) + "% of minutes" : ""]] }),
    h(Card, { title: "Pareto — minutes by reason" }, h(Bars, { bars: by.map(([k, v], i) => ({ label: k.replace(" / re-thread", ""), v, tone: i < 2 ? "#ef4444" : i < 4 ? "#f59e0b" : "#94a3b8" })), unit: "m", height: 150 })),
    h("div", { className: "mt-3" }, h(Card, { title: "Stoppage log", pad: false, right: h(Btn, { small: true, onClick: () => csv("downtimes.csv", [["ID", "Date", "Start", "Line", "Station", "Machine", "Reason", "Minutes", "Mechanic", "Pieces lost"], ...rows.map((d) => [d.id, d.date, d.start, d.line, d.st, d.machine, d.reason, d.min, d.mech, d.lost])]) }, "Export CSV") },
      h(Table, { dense: true, rows, onRow: setOpen, cols: [{ key: "id", label: "ID", render: (d) => h("b", { className: "text-blue-700" }, d.id) }, { key: "date", label: "Date", render: (d) => d.date + " " + d.start }, { key: "line", label: "Line", render: (d) => d.line + " " + d.st },
        { key: "machine", label: "Machine" }, { key: "reason", label: "Reason" }, { key: "min", label: "Min", right: true, render: (d) => h("b", { className: d.min >= 45 ? "text-red-600" : "" }, d.min) }, { key: "mech", label: "Mechanic" }, { key: "lost", label: "Pcs lost", right: true }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.id + " · " + open.reason : "", width: 460 }, open && h(Table, { dense: true, rows: [["Date / start", open.date + " " + open.start], ["Line / station", open.line + " " + open.st], ["Machine", open.machine], ["Reason", open.reason], ["Minutes", open.min], ["Mechanic", open.mech], ["Pieces lost", open.lost], ["Same machine, 7 days", all.filter((d) => d.machine === open.machine).length + " stoppage(s)"]].map(([k, v]) => ({ id: k, k, v })), cols: [{ key: "k", label: "Field" }, { key: "v", label: "Value", render: (r) => h("b", null, r.v) }] })));
};

// ===================================================================================================
// MACHINE ALLOCATION / REQUIREMENT / LINE PLAN — from the balance of each style vs the floor
const need = (ops) => { const t = ceTotalSmv(ops), n = Math.max(ops.length, Math.round(t / 0.16)); const st = balance(ops, t / n); return st.reduce((a, s) => { const k = mcOfName(s.mc); return { ...a, [k]: (a[k] || 0) + 1 }; }, {}); };
const freePool = (mach) => mach.machines.filter((m) => m.status === "Active" && !/^Line/.test(m.location)).reduce((a, m) => ({ ...a, [m.type]: (a[m.type] || 0) + 1 }), {});
export const MachineAllocationV2 = () => {
  usePaPageContext({ page: "Machine Allocation" });
  const w = world(), pool = freePool(w.mach);
  const [open, setOpen] = useState(null);
  const rows = w.lines.map((l) => { const nd = need(l.ops), have = l.slots.filter((s) => s.machine).reduce((a, s) => ({ ...a, [s.mtype]: (a[s.mtype] || 0) + 1 }), {}); const keys = [...new Set([...Object.keys(nd), ...Object.keys(have)])]; return { ...l, id: l.name, nd, have, keys, short: keys.reduce((a, k) => a + Math.max(0, (nd[k] || 0) - (have[k] || 0)), 0), extra: keys.reduce((a, k) => a + Math.max(0, (have[k] || 0) - (nd[k] || 0)), 0) }; });
  return h(Shell, { km: "ការបែងចែកម៉ាស៊ីន", title: "Machine Allocation" },
    h(Head, { km: "ម៉ាស៊ីនដែលត្រូវការ ធៀបនឹងម៉ាស៊ីនលើខ្សែ", title: "Machine Allocation", sub: "For the style on each line: machines the balanced line needs (Line Balancing) against machines placed on the line (Machine Layout), and what the store can lend." }),
    h(Kpis, { items: [["Lines", rows.length], ["Machines on lines", rows.reduce((a, r) => a + r.slots.filter((s) => s.machine).length, 0)], ["Short", rows.reduce((a, r) => a + r.short, 0), "red", "to bring in"], ["Free in store", Object.values(pool).reduce((a, b) => a + b, 0), "green", "active, not on a line"]] }),
    h("div", { className: "grid md:grid-cols-2 gap-3" }, rows.map((r) => h(Card, { key: r.id, title: r.name + " · " + r.style + " " + r.garment, sub: "SMV " + fmt(r.smv, 3) + " · " + r.opers + " operators", right: h(Chip, { tone: r.short ? "red" : "green" }, r.short ? r.short + " short" : "OK") },
      h(Table, { dense: true, rows: r.keys.map((k) => ({ id: k, k, n: r.nd[k] || 0, hv: r.have[k] || 0, p: pool[k] || 0 })), cols: [{ key: "k", label: "Machine", render: (x) => h("span", null, h("b", null, x.k), " ", h("span", { className: "text-gray-500 text-[11px]" }, MC_NAME[x.k] || "")) },
        { key: "n", label: "Need", right: true }, { key: "hv", label: "On line", right: true }, { key: "d", label: "Gap", right: true, render: (x) => { const d = x.hv - x.n; return h("b", { className: d < 0 ? "text-red-600" : d > 0 ? "text-amber-600" : "text-emerald-600" }, d > 0 ? "+" + d : d); } }, { key: "p", label: "In store", right: true }] }),
      h("div", { className: "mt-2 text-right" }, h(Btn, { small: true, tone: "ghost", onClick: () => setOpen(r) }, "Station list →"))))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.name + " · stations" : "", width: 640 }, open && h(Table, { dense: true, rows: open.slots.map((s) => ({ ...s, id: s.no })), cols: [{ key: "no", label: "Stn", render: (s) => "S" + s.no }, { key: "machine", label: "Machine", render: (s) => s.machine || h("span", { className: "text-gray-400" }, "— open —") }, { key: "mtype", label: "Type" }, { key: "op", label: "Operation", render: (s) => s.op || "—" }, { key: "w", label: "Operator", render: (s) => (s.worker ? ceWorkerName(s.worker) : "—") }] })));
};

export const MachineRequirementV2 = () => {
  usePaPageContext({ page: "Machine Requirement" });
  const w = world(), pool = freePool(w.mach);
  const [toast, toastNode] = useToast();
  const next = w.prod.styles.filter((s) => s.status !== "Approved" || !w.lines.some((l) => l.style === s.fsn));
  const [id, setId] = useState((next[0] || w.prod.styles[0]).fsn);
  const st = w.prod.styles.find((s) => s.fsn === id), ops = opsOf(st), nd = need(ops);
  const rows = Object.entries(nd).map(([k, n]) => ({ id: k, k, n, free: pool[k] || 0, buy: Math.max(0, n - (pool[k] || 0)) }));
  return h(Shell, { km: "តម្រូវការម៉ាស៊ីន", title: "Machine Requirement" },
    toastNode,
    h(Head, { km: "ម៉ាស៊ីនដែលម៉ូដត្រូវការ", title: "Machine Requirement", sub: "Machines the next style needs for a balanced line (one station per ~0.16 SMV), against active machines free in the store. The gap is what to move, rent or buy before the line changes over.",
      right: h(Select, { value: id, onChange: setId, options: w.prod.styles.map((s) => ({ value: s.fsn, label: s.fsn + " · " + s.garment + " · " + s.status })) }) }),
    h(Kpis, { items: [["Style SMV", fmt(ceTotalSmv(ops), 3), "blue"], ["Machines needed", rows.reduce((a, r) => a + r.n, 0)], ["Free in store", rows.reduce((a, r) => a + Math.min(r.n, r.free), 0), "green"], ["To rent / buy", rows.reduce((a, r) => a + r.buy, 0), "red"]] }),
    h(Card, { title: st.fsn + " · " + st.garment + " — machines by type", pad: false, right: h(Btn, { small: true, onClick: () => toast("Rental request for " + rows.reduce((a, r) => a + r.buy, 0) + " machine(s) noted in the demo.") }, "Request rental") },
      h(Table, { rows, cols: [{ key: "k", label: "Machine type", render: (r) => h("span", null, h("b", null, r.k), " · " + (MC_NAME[r.k] || "")) }, { key: "ops", label: "Operations", render: (r) => ops.filter((o) => o.mc === r.k).map((o) => o.code).join(", ") },
        { key: "n", label: "Needed", right: true, render: (r) => h("b", null, r.n) }, { key: "free", label: "Free in store", right: true }, { key: "buy", label: "Rent / buy", right: true, render: (r) => h("b", { className: r.buy ? "text-red-600" : "text-emerald-600" }, r.buy || "✓") }] })),
    h("div", { className: "mt-3" }, h(Card, { title: "All styles at a glance", pad: false }, h(Table, { dense: true, rows: w.prod.styles.map((s) => { const n = need(opsOf(s)); return { id: s.fsn, s, n, tot: Object.values(n).reduce((a, b) => a + b, 0), line: (w.lines.find((l) => l.style === s.fsn) || {}).name || "not on a line" }; }), onRow: (r) => setId(r.id),
      cols: [{ key: "id", label: "Style", render: (r) => h("b", { className: "text-blue-700" }, r.id) }, { key: "g", label: "Garment", render: (r) => r.s.garment }, { key: "st", label: "Status", render: (r) => r.s.status }, { key: "line", label: "Line" }, { key: "tot", label: "Machines", right: true },
        { key: "mix", label: "Mix", render: (r) => Object.entries(r.n).map(([k, v]) => k + "×" + v).join("  ") }] }))));
};

export const LinePlanV2 = () => {
  usePaPageContext({ page: "Line Plan" });
  const w = world();
  const [toast, toastNode] = useToast();
  const plan = w.lines.map((l, i) => {
    const queue = [...w.prod.styles.filter((s) => !w.lines.some((x) => x.style === s.fsn)), ...w.prod.styles.filter((s) => s.status === "Approved")].filter((s) => s.fsn !== l.style);
    const nextSt = queue[i % queue.length], nops = opsOf(nextSt);
    const nd = need(nops), have = l.slots.filter((s) => s.machine).reduce((a, s) => ({ ...a, [s.mtype]: (a[s.mtype] || 0) + 1 }), {});
    const moves = [...new Set([...Object.keys(nd), ...Object.keys(have)])].map((k) => ({ k, keep: Math.min(nd[k] || 0, have[k] || 0), add: Math.max(0, (nd[k] || 0) - (have[k] || 0)), out: Math.max(0, (have[k] || 0) - (nd[k] || 0)) }));
    const changes = moves.reduce((a, m) => a + m.add + m.out, 0), hrs = +(changes * 0.35 + 1.5).toFixed(1);
    const remain = Math.round(l.st.qty * rnd(l.name + "left", 0.22, 0.68)), days = Math.max(1, Math.ceil(remain / l.target));
    return { id: l.name, l, nextSt, moves, changes, hrs, remain, days, date: (() => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); })(), mech: MECH[i % MECH.length] };
  });
  const [open, setOpen] = useState(null);
  return h(Shell, { km: "ផែនការខ្សែផលិតកម្ម", title: "Line Plan" },
    toastNode,
    h(Head, { km: "ផែនការប្តូរម៉ូដ និងជាងម៉ាស៊ីន", title: "Line Plan — Mechanic changeover", sub: "When each line finishes its current style (remaining qty ÷ daily target), what it sews next, and which machines the mechanics must keep, bring in or take out." }),
    h(Kpis, { items: [["Changeovers planned", plan.length], ["Machine moves", plan.reduce((a, p) => a + p.changes, 0), "amber"], ["Mechanic hours", fmt(plan.reduce((a, p) => a + p.hrs, 0), 1), "blue"], ["Next changeover", plan.slice().sort((a, b) => (a.date < b.date ? -1 : 1))[0].date, "green"]] }),
    h(Card, { title: "Changeover schedule", pad: false }, h(Table, { rows: plan, onRow: setOpen, cols: [
      { key: "id", label: "Line", render: (p) => h("b", { className: "text-blue-700" }, p.id) }, { key: "now", label: "Now", render: (p) => p.l.style + " · " + p.l.garment }, { key: "rem", label: "Remaining", right: true, render: (p) => p.remain.toLocaleString() + " pcs" },
      { key: "date", label: "Changeover", render: (p) => h("b", null, p.date) }, { key: "next", label: "Next style", render: (p) => p.nextSt.fsn + " · " + p.nextSt.garment }, { key: "changes", label: "Moves", right: true },
      { key: "hrs", label: "Hours", right: true, render: (p) => fmt(p.hrs, 1) }, { key: "mech", label: "Mechanic" }] })),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.id + " → " + open.nextSt.fsn + " on " + open.date : "", width: 560 }, open && h("div", null,
      h(Table, { dense: true, rows: open.moves.map((m) => ({ ...m, id: m.k })), cols: [{ key: "k", label: "Machine", render: (m) => h("span", null, h("b", null, m.k), " " + (MC_NAME[m.k] || "")) }, { key: "keep", label: "Keep", right: true }, { key: "add", label: "Bring in", right: true, render: (m) => h("b", { className: m.add ? "text-blue-600" : "text-gray-400" }, m.add) }, { key: "out", label: "Take out", right: true, render: (m) => h("b", { className: m.out ? "text-amber-600" : "text-gray-400" }, m.out) }] }),
      h("div", { className: "mt-3 flex items-center justify-between text-[12px] text-gray-600" }, h("span", null, open.mech + " · about " + fmt(open.hrs, 1) + " h, start after the last bundle of " + open.l.style), h(Btn, { tone: "blue", onClick: () => { toast("Changeover for " + open.id + " sent to " + open.mech + " (demo)."); setOpen(null); } }, "Assign mechanic")))));
};
