// CE v2 · the modules that were "Coming Soon" — now live demo screens that run in the browser (Gamini
// 2026-12-22: every CE card is live). Edits a visitor makes are kept in this browser. Every figure comes from the same TEST FACTORY demo stores the
// live modules use, so the modules agree: styles + approved operation breakdowns (Product Development /
// Operation Breakdown), lines + stations + machines + operators (Machine Layout / Inventory), and the line
// balance (Line Balancing). Seeded, so every visitor sees the same factory. Made-up names and figures.
import { useMemo, useState } from "react";
import { h, Shell, Chip, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, rnd, fmt, daysAgo, KM } from "./kit";
import { ceProd, ceTotalSmv, balance, lineTarget, useProd, takeGarment, SendPlan } from "./Production";
import { GarmentBuild } from "./GarmentBuild";
import { ceMachine, ceWorkerName } from "./Machine";
import { usePaPageContext } from "../../chatbot/page-context";
import { Sketch } from "../sketches";
import { GRADE_TONE, StationChart } from "./Present";
import { opOf, nameIn } from "./opStore";
import { useLang } from "./opKit";
import { useFlow } from "./flowStore";
import { StageCost, FlowTabs, TABS, flowSummary } from "./Flow";
import { useLocation } from "react-router-dom";

// ---------------------------------------------------------------------------------------------------
// the shared demo world
const WAGE = 262, LINE_OH = 9200, MIN_DAY = 480, DAYS = 26, EFF_T = 85;
const HOURS = ["07-08", "08-09", "09-10", "10-11", "11-12", "13-14", "14-15", "15-16"];
const MC_NAME = { SNLS: "Single Needle Lockstitch", OL4: "4-Thread Overlock", FL: "Flatlock / Interlock", BT: "Bartack", BH: "Button Hole", BS: "Button Sew", HP: "Heat Press", MAN: "Manual / Table", DNLS: "Double Needle Lockstitch", OL5: "5-Thread Safety Stitch", CS: "Chain Stitch", IRON: "Steam Iron" };
const mcOfName = (name) => (ST_OPS.find((o) => o.machine === name) || {}).mc || "MAN";
const opsOf = (st) => st.versions[st.versions.length - 1].ops;
// edits a visitor makes on these screens are kept in this browser (demo), per screen
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const useLS = (k, d) => {
  const [v, setV] = useState(() => lsGet(k, d));
  const set = (f) => setV((p) => { const n = typeof f === "function" ? f(p) : f; try { localStorage.setItem(k, JSON.stringify(n)); } catch (e) { /* private mode */ } return n; });
  return [v, set];
};
const Field = ({ label, children }) => h("label", { className: "block" }, h("span", { className: "block text-[11px] font-semibold text-gray-600 mb-0.5" }, label), children);

let W = null;
const world = () => {
  if (W && W.prod === ceProd()) return W; // a confirmed garment makes a new store
  const prod = ceProd(), mach = ceMachine();
  const lines = mach.lines.filter((l) => !l.planned).map((l) => { // a planned line has no output yet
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
const Kpis = ({ items }) => h("div", { className: "grid grid-cols-2 gap-2 mb-3 " + (items.length > 4 ? "md:grid-cols-5" : "md:grid-cols-4") }, items.map(([l, v, tone, sub]) =>
  h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2.5" }, h("div", { className: "text-[10.5px] font-semibold uppercase tracking-wide text-gray-500" }, l),
    h("div", { className: "text-[20px] font-extrabold tabular-nums " + ({ green: "text-emerald-600", red: "text-red-600", amber: "text-amber-600", blue: "text-blue-600", violet: "text-violet-600" }[tone] || "text-gray-900") }, v),
    sub && h("div", { className: "text-[10.5px] text-gray-500" }, sub))));
const Head = ({ km, title, sub, right }) => h("div", { className: "flex flex-wrap items-end justify-between gap-3 mb-3" },
  h("div", null, h(Chip, { tone: "green", dot: true }, "Live · TEST FACTORY demo"), h("div", { className: "mt-2 text-[12px] text-gray-500", style: KM }, km),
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
// first view: the garment built from the operations of the library; then the ten stages turned into the cost of a piece, and the sewing analysis
export const GarmentAnalysisV2 = () => { const v = new URLSearchParams(useLocation().search).get("view"); return v === "sewing" ? h(SewingAnalysis) : v === "cost" ? h(CostPage) : h(BuildPage); };
const BuildPage = () => { useProd(); return h(GarmentBuild, { styles: ceProd().styles, taken: takeGarment, planOf: (fsn) => ceProd().breakdowns.find((b) => b.style === fsn), Send: SendPlan }); };
const CostPage = () => { const { prod } = world(); useFlow(); usePaPageContext({ page: "Garment Analysis", summary: flowSummary(prod.styles) }); return h(StageCost, { styles: prod.styles }); };
const SewingAnalysis = () => {
  usePaPageContext({ page: "Garment Analysis" });
  const { prod, lines } = world();
  const [id, setId] = useState(prod.styles[0].fsn);
  const lang = useLang();
  const st = prod.styles.find((s) => s.fsn === id), ops = opsOf(st), t = ceTotalSmv(ops);
  const group = (k) => Object.entries(ops.reduce((a, o) => ({ ...a, [o[k]]: (a[o[k]] || 0) + o.smv }), {})).sort((a, b) => b[1] - a[1]);
  const parts = group("part"), secs = group("section"), mcs = group("mc");
  // the line build: the style's line (else a 28-operator line) balanced at takt = total SMV ÷ operators
  const line = lines.find((l) => l.style === st.fsn), opers = line ? line.opers : 28, eff = EFF_T / 100;
  const takt = t / opers, stations = balance(ops, takt), loads = stations.map((s) => s.load).sort((a, b) => b - a), heavy = loads[0];
  const bal = (t / (stations.length * heavy)) * 100, outH = (60 / heavy) * eff, perDay = lineTarget(stations, MIN_DAY, EFF_T, opers).day;
  const hs = stations.find((s) => s.load === heavy), fixH = (60 / Math.max(loads[1] || 0, heavy / 2)) * eff;
  const grade = new Map(ops.map((o) => [o, (opOf(o.code) || {}).grade || "D"])), gc = ["A", "B", "C", "D"].map((g) => [g, ops.filter((o) => grade.get(o) === g).length]);
  const top = [...stations].sort((a, b) => b.load - a.load).slice(0, 5);
  const gradeOfSt = (s) => grade.get(ops.find((o) => s.ops[0].startsWith(o.code))) || "C";
  const row = (k, v, color, label) => h("div", { key: k, className: "mb-2" }, h("div", { className: "flex justify-between text-[12px]" }, h("span", null, label || k), h("b", { className: "tabular-nums" }, fmt(v, 2) + " · " + fmt((v / t) * 100, 0) + "%")),
    h("div", { className: "h-2 rounded bg-gray-100" }, h("div", { className: "h-2 rounded", style: { width: (v / t) * 100 + "%", background: color } })));
  return h(Shell, { km: "ការវិភាគសម្លៀកបំពាក់", title: "Garment Analysis" },
    h(FlowTabs, { now: "garment-analysis?view=sewing", tabs: TABS.ga }),
    h(Head, { km: "ការវិភាគ SMV តាមផ្នែកសម្លៀកបំពាក់", title: "Garment Analysis", sub: "Where the minutes go in the garment, and how the line is built to sew it.",
      right: h("div", { className: "flex flex-wrap items-center gap-2" }, h(Select, { value: id, onChange: setId, options: prod.styles.map((s) => ({ value: s.fsn, label: s.fsn + " · " + s.garment + " · " + s.status })) }), h(Btn, { onClick: () => window.print() }, "Print / PDF")) }),
    h("div", { className: "grid gap-3 mb-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]" },
      h(Card, { title: st.fsn, sub: st.buyer + " · " + st.bsn }, h("div", { className: "flex justify-center" }, h(Sketch, { text: st.garment, size: 230, card: false, label: false })),
        h("div", { className: "mt-2 text-[12px] text-gray-600" }, st.garment + " · " + st.fabric + " · " + st.comp + " · " + st.weight + " · " + st.qty.toLocaleString() + " pcs" + (line ? " · " + line.name : ""))),
      h("div", { className: "grid grid-cols-2 md:grid-cols-3 gap-2 content-start" }, [["Total SAM", fmt(t, 2), "text-blue-700", "min / piece"], ["Operations", ops.length, "", "on " + stations.length + " stations"], ["Target", perDay.toLocaleString(), "", "pcs / day · " + opers + " operators"],
        ["Bottleneck station", fmt(heavy * 60, 1) + " s", "text-orange-700", "S" + hs.n + " · " + (hs.names[0] || "")], ["Line balance", fmt(bal, 0) + "%", pctTone(bal), fmt(100 - bal, 0) + "% imbalance"], ["Expected output", fmt(outH, 0), "text-emerald-700", "pcs / hour"]].map(([l, v, tone, sub]) =>
        h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2.5" }, h("div", { className: "text-[10.5px] font-semibold uppercase tracking-wide text-gray-500" }, l), h("div", { className: "text-[24px] font-extrabold tabular-nums " + (tone || "text-gray-900") }, v), h("div", { className: "text-[11px] text-gray-500 truncate" }, sub))))),
    h("div", { className: "grid gap-3 mb-3 md:grid-cols-2 xl:grid-cols-4" },
      h(Card, { title: "SAM by garment part" }, parts.map(([k, v]) => row(k, v, "#2563eb"))),
      h(Card, { title: "SAM by section" }, secs.map(([k, v]) => row(k, v, "#db2777"))),
      h(Card, { title: "SAM by machine type" }, mcs.map(([k, v]) => row(k, v, "#ea580c", MC_NAME[k] || k))),
      h(Card, { title: "Skill grade mix", sub: "A = the hardest operations" },
        h("div", { className: "flex h-7 overflow-hidden rounded-lg text-[11px] font-semibold text-white" }, gc.filter(([, n]) => n).map(([g, n]) => h("div", { key: g, className: "flex items-center justify-center", style: { width: (n / ops.length) * 100 + "%", background: GRADE_TONE[g] } }, g + " " + n))),
        h("p", { className: "mt-3 text-[12px] text-gray-700" }, (gc.find(([, n]) => n) || gc[0])[1] + " of " + ops.length + " operations need a grade " + (gc.find(([, n]) => n) || gc[0])[0] + " operator: plan them first."),
        h("p", { className: "mt-1 text-[12px] text-gray-500" }, "Fabric: " + st.fabric + " · " + st.comp))),
    h(Card, { title: "Machine layout · seconds per station", sub: (line ? line.name : "A 28-operator line") + " · takt = total SAM ÷ operators", className: "mb-3",
      right: h("div", { className: "flex flex-wrap gap-3 text-[11px] text-gray-600" }, [["#059669", "balanced"], ["#f59e0b", "heavy"], ["#dc2626", "bottleneck"]].map(([c, l]) => h("span", { key: l, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-sm", style: { background: c } }), l))) },
      h(StationChart, { stations, takt }),
      h("p", { className: "mt-2 rounded-lg bg-orange-50 px-3 py-2 text-[12px] text-orange-800" }, "Station " + hs.n + " (" + (hs.names[0] || "") + ", " + fmt(heavy * 60, 1) + " s) sets the pace at " + fmt(outH, 0) + " pcs/h. One more operator there lifts the line to about " + fmt(fixH, 0) + " pcs/h.")),
    h(Card, { title: "Heaviest stations · who sews them", pad: false, className: "mb-3" },
      h(Table, { dense: true, rows: top.map((s) => ({ ...s, id: s.n })), cols: [{ key: "n", label: "Station", render: (s) => "S" + s.n }, { key: "names", label: "Operation", render: (s) => h("span", { "data-no-i18n": true }, [...new Set((s.seqs || []).map((n) => ops.find((o) => o.seq === n)).filter(Boolean).map((o) => nameIn(opOf(o.code) || o, lang)))].join(", ") || s.names[0]) }, { key: "mc", label: "Machine" },
        { key: "load", label: "Time (s)", right: true, render: (s) => h("b", { className: s.load === heavy ? "text-red-700" : "" }, fmt(s.load * 60, 1)) }, { key: "pph", label: "Target pcs/h", right: true, render: (s) => fmt(60 / s.load, 0) },
        { key: "worker", label: "Operator" }, { key: "eff", label: "Efficiency", right: true, render: (s) => { const e = rnd(st.fsn + "e" + s.n, 55, 135); return h("b", { className: e >= 85 ? "text-emerald-700" : "text-amber-700" }, fmt(e, 0) + "%"); } },
        { key: "g", label: "Grade", render: (s) => { const g = gradeOfSt(s); return h("span", { className: "rounded px-1.5 py-0.5 text-[11px] font-bold text-white", style: { background: GRADE_TONE[g] } }, g); } }] })),
    h(Card, { title: "Operations", pad: false, right: h(Btn, { small: true, onClick: () => csv(st.fsn + "-garment-analysis.csv", [["Seq", "Code", "Operation", "Part", "Section", "Machine", "SMV", "Grade"], ...ops.map((o) => [o.seq, o.code, o.op, o.part, o.section, o.machine, o.smv, grade.get(o)])]) }, "Export CSV") },
      h(Table, { dense: true, rows: ops, cols: [{ key: "seq", label: "#" }, { key: "code", label: "Code", render: (o) => h("b", { className: "text-blue-700" }, o.code) }, { key: "op", label: "Operation", render: (o) => h("span", { "data-no-i18n": true }, nameIn(opOf(o.code) || o, lang)) }, { key: "part", label: "Part" }, { key: "section", label: "Section" }, { key: "machine", label: "Machine" },
        { key: "smv", label: "SMV", right: true, render: (o) => fmt(o.smv, 3) }, { key: "g", label: "Grade", render: (o) => h("b", { style: { color: GRADE_TONE[grade.get(o)] } }, grade.get(o)) }, { key: "p", label: "% of garment", right: true, render: (o) => fmt((o.smv / t) * 100, 1) + "%" }] })));
};

// ===================================================================================================
// STYLE COSTING — FOB build-up per style; CM from SMV × the line's effective CPM. Every input is editable
// (fabric price, consumption, trims, CPM, overhead %, profit %, buyer price) and the sheet recalculates.
const costOf = (st, w, ov = {}) => {
  const smv = ceTotalSmv(opsOf(st)), line = w.lines.find((l) => l.style === st.fsn), ecpm0 = line ? line.ecpm : w.lines.reduce((a, l) => a + l.ecpm, 0) / w.lines.length;
  const gsm = parseInt(st.weight, 10) || 180;
  const num = (k, d) => (ov[k] === undefined || ov[k] === "" || Number.isNaN(Number(ov[k])) ? d : Number(ov[k]));
  const kgDz = num("kgDz", +(gsm / 180 * rnd(st.fsn + "k", 1.9, 2.4) * (/Outer|Jacket|Trousers/.test(st.garment) ? 1.6 : 1)).toFixed(2)), kgPrice = num("kgPrice", +rnd(st.fsn + "p", 4.2, 6.8).toFixed(2));
  const ecpm = num("cpm", +ecpm0.toFixed(4)), ohPct = num("ohPct", 8), profitPct = num("profitPct", 10);
  const fabric = (kgDz * kgPrice) / 12, trims = num("trims", +(rnd(st.fsn + "t", 0.18, 0.62) + (/Polo|Jacket/.test(st.garment) ? 0.35 : 0)).toFixed(2)), wash = /Swim|Trousers/.test(st.garment) ? 0 : rnd(st.fsn + "w", 0.06, 0.18), print = rnd(st.fsn + "pr", 0, 1) > 0.5 ? rnd(st.fsn + "pp", 0.12, 0.35) : 0;
  const cm = smv * ecpm, sub = fabric + trims + wash + print + cm, oh = sub * ohPct / 100, profit = (sub + oh) * profitPct / 100, fob = sub + oh + profit;
  const quote0 = +(((fabric + trims + wash + print + smv * ecpm0) * 1.08 * 1.1) * rnd(st.fsn + "q", 0.97, 1.06)).toFixed(2);
  return { smv, ecpm, ecpm0, kgDz, kgPrice, fabric, trims, wash, print, cm, oh, ohPct, profit, profitPct, fob, quote: num("quote", quote0), edited: Object.keys(ov).length > 0 };
};
const COST_FIELDS = [["kgPrice", "Fabric price (USD / kg)", 0.01], ["kgDz", "Consumption (kg / dozen)", 0.01], ["trims", "Trims (USD / pc)", 0.01], ["cpm", "Effective CPM (USD / min)", 0.0001], ["ohPct", "Overhead %", 0.5], ["profitPct", "Profit %", 0.5], ["quote", "Buyer price (USD / pc)", 0.01]];
export const StyleCostingV2 = () => {
  const w = world();
  const [ov, setOv] = useLS("ce-v2-style-costing", {});
  const [openId, setOpenId] = useState(null), [draft, setDraft] = useState({});
  const [toast, toastNode] = useToast();
  const rows = w.prod.styles.map((s) => ({ id: s.fsn, s, c: costOf(s, w, ov[s.fsn] || {}) }));
  const open = rows.find((r) => r.id === openId) || null;
  const live = open ? costOf(open.s, w, { ...(ov[open.id] || {}), ...draft }) : null;
  const avgFob = rows.reduce((a, r) => a + r.c.fob, 0) / rows.length;
  usePaPageContext({ page: "Style Costing", summary: rows.map((r) => `${r.id} ${r.s.garment}: SMV ${fmt(r.c.smv, 3)}, CM $${fmt(r.c.cm, 2)}, FOB $${fmt(r.c.fob, 2)}, buyer $${fmt(r.c.quote, 2)}`).join("; ") });
  const parts = (c) => [["Fabric", c.fabric, "#2563eb"], ["Trims", c.trims, "#7c3aed"], ["Wash", c.wash, "#0891b2"], ["Print / emb.", c.print, "#db2777"], ["CM (SMV × CPM)", c.cm, "#059669"], ["Overhead", c.oh, "#64748b"], ["Profit", c.profit, "#f59e0b"]];
  const openRow = (r) => { setOpenId(r.id); setDraft({}); };
  return h(Shell, { km: "ថ្លៃដើមតាមម៉ូដ", title: "Style Costing" },
    toastNode,
    h(Head, { km: "ការគណនាតម្លៃ FOB តាមម៉ូដ", title: "Style Costing", sub: "FOB per piece built up from fabric, trims, wash, print and CM. CM = the style's SMV × the effective cost per minute of the line that sews it. Click a style to change its inputs — the sheet recalculates." }),
    h(Kpis, { items: [["Styles costed", rows.length], ["Average FOB", money(avgFob, 2), "blue"], ["Average CM", money(rows.reduce((a, r) => a + r.c.cm, 0) / rows.length, 2), "green"], ["Below buyer price", rows.filter((r) => r.c.quote < r.c.fob).length, "red", "quote < cost"]] }),
    h(Card, { title: "Cost per piece by style", sub: "stacked FOB build-up (USD)" }, h("div", { className: "space-y-2" }, rows.map((r) => h("div", { key: r.id, className: "flex items-center gap-2 cursor-pointer", onClick: () => openRow(r) },
      h("div", { className: "w-20 text-[12px] font-semibold text-blue-700" }, r.id), h("div", { className: "flex-1 flex h-5 rounded overflow-hidden bg-gray-100" }, parts(r.c).map(([k, v, col]) => h("div", { key: k, title: k + " " + money(v, 2), style: { width: (v / (Math.max(...rows.map((x) => x.c.fob)) * 1.04)) * 100 + "%", background: col } }))),
      h("div", { className: "w-16 text-right text-[12px] font-bold tabular-nums" }, money(r.c.fob, 2))))),
      h("div", { className: "mt-3 flex flex-wrap gap-3 text-[11px]" }, parts(rows[0].c).map(([k, , col]) => h("span", { key: k, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-sm", style: { background: col } }), k)))),
    h("div", { className: "mt-3" }, h(Card, { title: "Costing sheet", pad: false, right: h("span", { className: "flex gap-2" }, Object.keys(ov).length ? h(Btn, { small: true, onClick: () => { setOv({}); toast("All styles back to the standard inputs"); } }, "Reset all") : null, h(Btn, { small: true, onClick: () => csv("style-costing.csv", [["Style", "Garment", "SMV", "CPM", "Fabric", "Trims", "CM", "FOB", "Buyer price"], ...rows.map((r) => [r.id, r.s.garment, fmt(r.c.smv, 3), fmt(r.c.ecpm, 4), fmt(r.c.fabric, 2), fmt(r.c.trims, 2), fmt(r.c.cm, 2), fmt(r.c.fob, 2), r.c.quote])]) }, "Export CSV")) },
      h(Table, { rows, onRow: openRow, cols: [{ key: "id", label: "Style", render: (r) => h("div", null, h("b", { className: "text-blue-700" }, r.id), r.c.edited ? h("span", { className: "ml-1 text-[10px] font-bold text-amber-600" }, "edited") : null, h("div", { className: "text-[11px] text-gray-500" }, r.s.buyer)) }, { key: "g", label: "Garment", render: (r) => r.s.garment },
        { key: "smv", label: "SMV", right: true, render: (r) => fmt(r.c.smv, 3) }, { key: "cpm", label: "CPM", right: true, render: (r) => "$" + fmt(r.c.ecpm, 4) }, { key: "f", label: "Fabric", right: true, render: (r) => money(r.c.fabric, 2) },
        { key: "cm", label: "CM", right: true, render: (r) => money(r.c.cm, 2) }, { key: "fob", label: "FOB / pc", right: true, render: (r) => h("b", null, money(r.c.fob, 2)) },
        { key: "q", label: "Buyer price", right: true, render: (r) => h("span", { className: r.c.quote < r.c.fob ? "text-red-600 font-semibold" : "text-emerald-700" }, money(r.c.quote, 2)) },
        { key: "m", label: "Margin", right: true, render: (r) => fmt(((r.c.quote - (r.c.fob - r.c.profit)) / r.c.quote) * 100, 1) + "%" }] }))),
    h(Modal, { open: !!open, onClose: () => setOpenId(null), title: open ? "Costing sheet · " + open.id + " · " + open.s.garment : "", width: 640 }, open && live && h("div", { className: "text-[12.5px]" },
      h("div", { className: "text-gray-500 mb-2" }, open.s.buyer + " · " + open.s.bsn + " · " + open.s.qty.toLocaleString() + " pcs · " + open.s.comp + " " + open.s.weight),
      h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, COST_FIELDS.map(([k, label, step]) => h(Field, { key: k, label }, h(Input, { type: "number", step, value: draft[k] !== undefined ? draft[k] : live[k], onChange: (e) => setDraft((d) => ({ ...d, [k]: e.target.value })) })))),
      h(Table, { dense: true, rows: [["Fabric", live.kgDz + " kg/dz × " + money(live.kgPrice, 2) + "/kg ÷ 12", live.fabric], ["Trims", "labels, thread, tags, poly bag, carton", live.trims], ["Wash", live.wash ? "garment wash" : "none", live.wash], ["Print / emb.", live.print ? "front print" : "none", live.print], ["CM", fmt(live.smv, 3) + " SMV × $" + fmt(live.ecpm, 4) + "/min", live.cm], ["Overhead", fmt(live.ohPct, 1) + "% of the above", live.oh], ["Profit", fmt(live.profitPct, 1) + "%", live.profit], ["FOB", "cost per piece", live.fob]].map(([k, b, v]) => ({ id: k, k, b, v })),
        cols: [{ key: "k", label: "Item", render: (r) => h("b", null, r.k) }, { key: "b", label: "Basis" }, { key: "v", label: "USD / pc", right: true, render: (r) => money(r.v, 3) }] }),
      h("div", { className: "mt-2 text-gray-600" }, "Buyer price ", h("b", { className: live.quote < live.fob ? "text-red-600" : "text-emerald-700" }, money(live.quote, 2)), " · margin ", h("b", null, fmt(((live.quote - (live.fob - live.profit)) / live.quote) * 100, 1) + "%"), " · order value ", h("b", null, money(live.quote * open.s.qty))),
      h("div", { className: "mt-3 flex flex-wrap justify-end gap-2" },
        ov[open.id] ? h(Btn, { onClick: () => { setOv((o) => { const n = { ...o }; delete n[open.id]; return n; }); setDraft({}); toast(open.id + " back to the standard inputs"); } }, "Reset to standard") : null,
        h(Btn, { onClick: () => setOpenId(null) }, "Close"),
        h(Btn, { tone: "blue", onClick: () => { const clean = Object.fromEntries(Object.entries(draft).filter(([, v]) => v !== "" && !Number.isNaN(Number(v))).map(([k, v]) => [k, Number(v)])); setOv((o) => ({ ...o, [open.id]: { ...(o[open.id] || {}), ...clean } })); setDraft({}); toast("Costing for " + open.id + " saved — FOB " + money(live.fob, 2)); } }, "Save costing")))));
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
  const w = world(), cc = centers(w);
  const [open, setOpen] = useState(null);
  const tot = cc.reduce((a, c) => a + c.total, 0), dir = cc.filter((c) => c.kind === "Direct").reduce((a, c) => a + c.total, 0);
  const sam = w.lines.reduce((a, l) => a + l.out * DAYS * l.smv, 0), cpsm = tot / Math.max(1, sam);
  const trendTot = MONTHS.map((m, i) => cc.reduce((a, c) => a + c.trend[i], 0)), trendCpsm = trendTot.map((t, i) => (t / (sam * rnd("sam" + i, 0.92, 1.04))) * 100);
  usePaPageContext({ page: "Cost Centers", summary: `Monthly cost ${money(tot)}, direct ${fmt((dir / tot) * 100, 0)}%, cost per standard minute $${fmt(cpsm, 4)}; ` + cc.map((c) => `${c.name} ${money(c.total)}`).join(", ") });
  return h(Shell, { km: "មជ្ឈមណ្ឌលថ្លៃដើម", title: "Cost Centers" },
    h(Head, { km: "ការវិភាគថ្លៃដើមផ្ទាល់ និងប្រយោល", title: "Cost Centers", sub: "This month's cost by department — wages plus allocated overhead (power, rent, depreciation). Sewing centres carry the operators on each line." }),
    h(Kpis, { items: [["Monthly cost", money(tot), "blue"], ["Direct", money(dir), "green", fmt((dir / tot) * 100, 0) + "%"], ["Indirect", money(tot - dir), "amber", fmt(((tot - dir) / tot) * 100, 0) + "%"], ["Cost / standard minute", "$" + fmt(cpsm, 4), "violet", fmt(sam, 0) + " SAM produced"], ["Headcount", cc.reduce((a, c) => a + c.head, 0)]] }),
    h("div", { className: "grid lg:grid-cols-2 gap-3 mb-3" },
      h(Card, { title: "Total cost — 6-month trend", sub: "USD per month" }, h(Lines, { series: [{ name: "Factory cost", color: "#2563eb", pts: trendTot }], xs: MONTHS, height: 140 })),
      h(Card, { title: "Cost per standard minute — trend", sub: "US cents per SAM produced" }, h(Lines, { series: [{ name: "¢ / SAM", color: "#7c3aed", pts: trendCpsm }], xs: MONTHS, height: 140 }))),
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
// CPM tab 2 — cost per minute per line, 6-month trend
const CostPerMinute = ({ tabs }) => {
  usePaPageContext({ page: "CPM — Cost per minute" });
  const w = world();
  const [open, setOpen] = useState(null);
  const avg = w.lines.reduce((a, l) => a + l.ecpm, 0) / w.lines.length;
  const trend = (l) => MONTHS.map((m, i) => l.ecpm * rnd(l.name + m, 0.9, 1.1) * (1 + (5 - i) * 0.012));
  return h(Shell, { km: "ថ្លៃដើមក្នុងមួយនាទី", title: "CPM — Cost per Minute" },
    h(Head, { km: "ថ្លៃដើមក្នុងមួយនាទី តាមខ្សែផលិតកម្ម", title: "CPM — Cost per Minute", sub: "Line cost per month ÷ minutes available = CPM at 100%. Divided by the line's real efficiency it is the effective CPM — what each SMV minute really costs (used by Style Costing).", right: tabs }),
    h(Kpis, { items: [["Factory effective CPM", "$" + fmt(avg, 4), "blue"], ["Best line", w.lines.slice().sort((a, b) => a.ecpm - b.ecpm)[0].name, "green"], ["Wage / operator", money(WAGE) + "/mo"], ["Overhead / line", money(LINE_OH) + "/mo"]] }),
    h(Card, { title: "Effective CPM trend", sub: "USD per SMV minute, last 6 months" }, h(Lines, { series: w.lines.map((l, i) => ({ name: l.name + " · " + l.style, color: ["#2563eb", "#059669", "#f59e0b", "#db2777"][i], pts: trend(l) })), xs: MONTHS, min: "auto", unit: "USD / min" })),
    h("div", { className: "mt-3" }, h(Card, { title: "CPM by line", pad: false }, h(Table, { rows: w.lines.map((l) => ({ ...l, id: l.name })), onRow: setOpen, cols: [
      { key: "name", label: "Line", render: (l) => h("b", { className: "text-blue-700" }, l.name) }, { key: "style", label: "Style", render: (l) => l.style + " · " + l.garment }, { key: "opers", label: "Operators", right: true },
      { key: "cost", label: "Monthly cost", right: true, render: (l) => money(l.cost) }, { key: "min", label: "Minutes", right: true, render: (l) => l.minutes.toLocaleString() }, { key: "cpm", label: "CPM @100%", right: true, render: (l) => "$" + fmt(l.cpm, 4) },
      { key: "eff", label: "Efficiency", right: true, render: (l) => h("span", { className: pctTone(l.eff) }, fmt(l.eff, 1) + "%") }, { key: "ecpm", label: "Effective CPM", right: true, render: (l) => h("b", null, "$" + fmt(l.ecpm, 4)) }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.name + " · CPM build-up" : "", width: 500 }, open && h(Table, { dense: true, rows: [["Operators", open.opers], ["Wages", money(open.opers * WAGE)], ["Line overhead", money(LINE_OH)], ["Monthly cost", money(open.cost)], ["Minutes (" + open.opers + " × " + MIN_DAY + " × " + DAYS + ")", open.minutes.toLocaleString()], ["CPM at 100%", "$" + fmt(open.cpm, 4)], ["Efficiency today", fmt(open.eff, 1) + "%"], ["Effective CPM", "$" + fmt(open.ecpm, 4)], ["CM of " + open.style + " (" + fmt(open.smv, 3) + " SMV)", money(open.smv * open.ecpm, 3)]].map(([k, v]) => ({ id: k, k, v })), cols: [{ key: "k", label: "Item" }, { key: "v", label: "Value", right: true, render: (r) => h("b", null, r.v) }] })));
};

// CPM — critical path management: the T&A (time & action) calendar of each order. Planned dates come from a
// forward pass from the order start; the latest dates from a backward pass from the ship date; tasks with no
// slack are the critical path. Actual / forecast dates roll forward, so one late task shows its knock-on delay.
// A visitor can enter an actual finish date for any task (kept in this browser). The cost-per-minute view is the
// second tab.
const TA_TASKS = [
  ["fab", "Fabric in-house", 12, []], ["trim", "Trims in-house", 9, []], ["pps", "PP sample", 7, []], ["ppm", "PP meeting", 1, ["pps", "fab"]],
  ["cut", "Cutting", 4, ["ppm", "fab"]], ["sew", "Sewing", 0, ["cut", "trim"]], ["inl", "Inline inspection", 0, ["cut"]], ["fin", "Final inspection", 2, ["sew", "inl"]], ["exf", "Ex-factory", 1, ["fin"]],
];
const dDiff = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5);
const taOf = (o, acts = {}) => {
  const dur = { sew: o.sewDays, inl: Math.max(2, Math.ceil(o.sewDays * 0.7)) };
  const T = TA_TASKS.map(([id, name, d, deps]) => ({ id, name, dur: dur[id] || d, deps }));
  const by = Object.fromEntries(T.map((t) => [t.id, t]));
  T.forEach((t) => { t.es = Math.max(0, ...t.deps.map((d) => by[d].ef)); t.ef = t.es + t.dur; });
  const total = by.exf.ef, start0 = -(total - dDiff(o.ship, addDays(0)) + 2); // planned ex-factory = ship − 2 days
  [...T].reverse().forEach((t) => { const succ = T.filter((x) => x.deps.includes(t.id)); t.lf = succ.length ? Math.min(...succ.map((x) => x.ls)) : t.ef; t.ls = t.lf - t.dur; t.slack = t.ls - t.es; t.crit = t.slack === 0; });
  T.forEach((t) => {
    t.pStart = addDays(start0 + t.es); t.pEnd = addDays(start0 + t.ef);
    const ready = t.deps.length ? T.filter((x) => t.deps.includes(x.id)).reduce((m, x) => (x.fEnd > m ? x.fEnd : m), "0000") : t.pStart;
    const fStart = ready > t.pStart ? ready : t.pStart;
    const natural = addDays(dDiff(fStart, addDays(0)) + t.dur);
    const slip = rnd(o.id + t.id, 0, 1) > 0.72 ? Math.round(rnd(o.id + t.id + "s", 1, 5)) : 0;
    if (acts[t.id]) { t.fEnd = acts[t.id]; t.done = t.fEnd <= addDays(0); t.manual = true; }
    else if (t.pEnd < addDays(0)) { t.fEnd = addDays(dDiff(natural, addDays(0)) + slip); t.done = t.fEnd <= addDays(0); if (!t.done) t.fEnd = natural > addDays(1) ? natural : addDays(1); }
    else { t.fEnd = natural; t.done = false; }
    t.fStart = fStart; t.delay = dDiff(t.fEnd, t.pEnd); t.state = t.done ? "Done" : t.fStart <= addDays(0) ? "In progress" : "Not started";
  });
  const exf = by.exf;
  return { T, exf, late: dDiff(exf.fEnd, o.ship), start: addDays(start0), end: o.ship };
};
const CriticalPath = ({ tabs }) => {
  const w = world();
  const orders = useMemo(() => w.prod.styles.map((s) => { const run = w.lines.find((l) => l.style === s.fsn); const cap = run ? run.out : 850;
    return { id: s.fsn, s, po: s.po, qty: s.qty, sewDays: Math.max(4, Math.ceil(s.qty / cap)), ship: addDays(Math.round(rnd(s.fsn + "ta", 12, 48))), line: run ? run.name : "not yet on a line" }; }), [w]);
  const [acts, setActs] = useLS("ce-v2-cpm-actuals", {});
  const [toast, toastNode] = useToast();
  const rows = orders.map((o) => ({ ...o, ta: taOf(o, acts[o.id] || {}) }));
  const [sel, setSel] = useState(rows[0].id);
  const cur = rows.find((r) => r.id === sel) || rows[0];
  const atRisk = rows.filter((r) => r.ta.late > 0);
  usePaPageContext({ page: "CPM — Critical path", summary: rows.map((r) => `${r.id} ${r.s.garment}: ship ${r.ship}, forecast ex-factory ${r.ta.exf.fEnd} (${r.ta.late > 0 ? r.ta.late + " days late" : "on time"}), critical: ` + r.ta.T.filter((t) => t.crit).map((t) => t.name).join(" → ")).join("; ") });
  const span = [cur.ta.start, ...cur.ta.T.map((t) => t.fEnd), cur.ship].sort(), d0 = span[0], dN = span[span.length - 1], total = Math.max(1, dDiff(dN, d0) + 1);
  const X = (d) => (dDiff(d, d0) / total) * 100;
  const setAct = (tid, v) => { setActs((a) => { const o = { ...(a[cur.id] || {}) }; if (v) o[tid] = v; else delete o[tid]; return { ...a, [cur.id]: o }; }); toast(v ? cur.id + " · " + tid + " actual set to " + v : "Actual cleared"); };
  return h(Shell, { km: "ការគ្រប់គ្រងផ្លូវសំខាន់", title: "CPM — Critical Path" },
    toastNode,
    h(Head, { km: "ប្រតិទិន T&A តាមការបញ្ជាទិញ", title: "CPM — Critical Path Management", sub: "The T&A calendar of every order: fabric and trims in-house, PP sample and meeting, cutting, sewing, inline and final inspection, ex-factory. Red tasks have no slack — any delay there moves the ship date. Enter an actual date to see the knock-on effect.", right: tabs }),
    h(Kpis, { items: [["Orders tracked", rows.length], ["At risk", atRisk.length, atRisk.length ? "red" : "green", "forecast after ship date"], ["Tasks late now", rows.reduce((a, r) => a + r.ta.T.filter((t) => t.delay > 0 && !t.done).length, 0), "amber"], ["Next ex-factory", rows.slice().sort((a, b) => (a.ship < b.ship ? -1 : 1))[0].ship, "blue"]] }),
    h(Card, { title: "Orders", pad: false }, h(Table, { dense: true, rows, onRow: (r) => setSel(r.id), cols: [
      { key: "id", label: "Order", render: (r) => h("b", { className: r.id === sel ? "text-blue-700 underline" : "text-blue-700" }, r.id) }, { key: "g", label: "Garment", render: (r) => r.s.garment + " · " + r.qty.toLocaleString() + " pcs" }, { key: "line", label: "Line" },
      { key: "ship", label: "Ship date" }, { key: "f", label: "Forecast ex-factory", render: (r) => h("b", { className: r.ta.late > 0 ? "text-red-600" : "text-emerald-700" }, r.ta.exf.fEnd) },
      { key: "late", label: "Delay", right: true, render: (r) => (r.ta.late > 0 ? h("b", { className: "text-red-600" }, "+" + r.ta.late + " d") : h("span", { className: "text-emerald-700" }, "on time")) },
      { key: "now", label: "Now", render: (r) => { const t = r.ta.T.find((x) => !x.done); return t ? t.name : "Shipped"; } }] })),
    h("div", { className: "mt-3" }, h(Card, { title: cur.id + " · " + cur.s.garment + " — T&A and critical path", sub: "grey = planned · blue = actual / forecast · red = late · ▌= critical (no slack)", right: h(Chip, { tone: cur.ta.late > 0 ? "red" : "green" }, cur.ta.late > 0 ? cur.ta.late + " days late" : "on time") },
      h("div", { className: "overflow-x-auto" }, h("div", { style: { minWidth: 720 } },
        h("div", { className: "flex text-[10px] text-gray-500 pl-[170px] pr-[150px]" }, h("span", { className: "flex-1" }, d0), h("span", null, "ship " + cur.ship + " · " + dN)),
        cur.ta.T.map((t) => h("div", { key: t.id, className: "flex items-center border-t border-gray-100 py-1" },
          h("div", { className: "w-[170px] shrink-0 pr-2 text-[12px] " + (t.crit ? "border-l-4 border-red-500 pl-2" : "pl-3") }, h("b", null, t.name), h("div", { className: "text-[10.5px] text-gray-500" }, t.state + (t.crit ? " · critical" : " · slack " + t.slack + " d"))),
          h("div", { className: "relative flex-1 h-8" },
            h("div", { className: "absolute top-1 h-2.5 rounded bg-gray-300", style: { left: X(t.pStart) + "%", width: Math.max(0.8, X(t.pEnd) - X(t.pStart)) + "%" }, title: "planned " + t.pStart + " → " + t.pEnd }),
            h("div", { className: "absolute top-4 h-2.5 rounded " + (t.delay > 0 ? "bg-red-500" : "bg-blue-600"), style: { left: X(t.fStart) + "%", width: Math.max(0.8, X(t.fEnd) - X(t.fStart)) + "%" }, title: (t.done ? "actual " : "forecast ") + t.fStart + " → " + t.fEnd }),
            h("div", { className: "absolute top-0 bottom-0 w-px bg-orange-500", style: { left: X(addDays(0)) + "%" }, title: "today" }),
            h("div", { className: "absolute top-0 bottom-0 w-px bg-emerald-600", style: { left: X(cur.ship) + "%" }, title: "ship date" })),
          h("div", { className: "w-[150px] shrink-0 pl-2 text-[11px]" },
            h("div", { className: t.delay > 0 ? "text-red-600 font-semibold" : "text-gray-600" }, (t.done ? "done " : "due ") + t.fEnd + (t.delay > 0 ? " (+" + t.delay + "d)" : "")),
            h("input", { type: "date", value: (acts[cur.id] || {})[t.id] || "", onChange: (e) => setAct(t.id, e.target.value), title: "Actual finish date", className: "mt-0.5 w-full rounded border border-gray-300 px-1 py-0.5 text-[10.5px]" })))))),
      h("div", { className: "mt-2 text-[11.5px] text-gray-600" }, "Critical path: ", h("b", null, cur.ta.T.filter((t) => t.crit).map((t) => t.name).join(" → ")), Object.keys(acts[cur.id] || {}).length ? h("span", null, " · ", h("button", { className: "text-blue-600 underline", onClick: () => { setActs((a) => { const n = { ...a }; delete n[cur.id]; return n; }); toast("Actual dates cleared for " + cur.id); } }, "clear my dates")) : null))));
};
export const CpmV2 = () => {
  const [tab, setTab] = useLS("ce-v2-cpm-tab", "path");
  const tabs = h("div", { className: "inline-flex rounded-lg border border-gray-300 bg-white p-0.5" }, [["path", "Critical path (T&A)"], ["cost", "Cost per minute"]].map(([k, l]) =>
    h("button", { key: k, type: "button", onClick: () => setTab(k), className: "px-3 py-1 rounded-md text-[12px] font-semibold " + (tab === k ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-50") }, l)));
  return tab === "cost" ? h(CostPerMinute, { tabs }) : h(CriticalPath, { tabs });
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
    h(Head, { km: "ផលិតផលប្រចាំម៉ោង តាមខ្សែ", title: "Cut, Sew, Pack productivity", sub: "Today's output hour by hour against the full-line target (operators × 60 × 85% ÷ SMV).", right: h(Select, { value: li, onChange: setLi, options: w.lines.map((x, i) => ({ value: String(i), label: x.name + " · " + x.style })) }) }),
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
  const gap = (n) => n.now - std[Math.min(29, n.days - 1)];
  const slow = news.filter((n) => gap(n) < -5).sort((a, b) => gap(a) - gap(b));
  const byOp = Object.values(news.reduce((a, n) => { const k = n.op || "—"; a[k] = a[k] || { op: k, n: 0, g: 0 }; a[k].n++; a[k].g += gap(n); return a; }, {})).map((x) => ({ ...x, id: x.op, avg: x.g / x.n })).sort((a, b) => a.avg - b.avg);
  usePaPageContext({ page: "Learning Curve", summary: `${news.length} new operators; ${slow.length} behind the standard curve: ` + slow.map((n) => `${n.name} (${n.line} ${n.op}, day ${n.days}, ${Math.round(n.now)}% vs curve ${Math.round(std[Math.min(29, n.days - 1)])}%)`).join(", ") });
  return h(Shell, { km: "ខ្សែកោងការរៀន", title: "Learning Curve" },
    h(Head, { km: "ការរីកចម្រើនរបស់កម្មករថ្មី", title: "Learning Curve", sub: "New operators' daily efficiency since they joined, against the factory's standard curve (60% by day 8, 80% by day 22). Click a name to show or hide it." }),
    h(Kpis, { items: [["New operators", news.length, null, "last 30 days"], ["On or above curve", news.filter((n) => n.now >= std[Math.min(29, n.days - 1)]).length, "green"], ["Behind curve", news.filter((n) => n.now < std[Math.min(29, n.days - 1)] - 5).length, "red"], ["Avg days to 60%", fmt(news.filter((n) => n.hit).reduce((a, n) => a + n.hit, 0) / Math.max(1, news.filter((n) => n.hit).length), 1), "blue"]] }),
    h(Card, { title: "Efficiency by day since joining", sub: "dashed = standard curve" },
      h(Lines, { series: [{ name: "Standard", color: "#94a3b8", dash: true, pts: std }, ...news.filter((n) => pick.includes(n.id)).map((n) => ({ name: n.name, color: n.color, pts: [...n.pts, ...Array(30 - n.days).fill(null)] }))], xs, max: 100, unit: "%" })),
    h("div", { className: "mt-3 grid lg:grid-cols-2 gap-3" },
      h(Card, { title: "Slow-learner alerts", sub: "more than 5 points behind the standard curve" }, slow.length ? h("div", { className: "space-y-2" }, slow.map((n) => h("div", { key: n.id, className: "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px]" },
        h("div", { className: "flex justify-between" }, h("b", null, n.name + " · " + n.line + " " + n.st), h("b", { className: "text-red-600" }, fmt(gap(n), 0) + " pts")),
        h("div", { className: "text-gray-600" }, n.op + " · day " + n.days + " · " + fmt(n.now, 0) + "% today vs " + fmt(std[Math.min(29, n.days - 1)], 0) + "% on the curve"),
        h("div", { className: "text-[11.5px] text-red-700 mt-0.5" }, gap(n) < -12 ? "Action: retrain on the operation with a line leader, check the method on Operation Video." : "Action: pair with a buddy operator for 3 days and re-check.")))) : h("div", { className: "text-[12.5px] text-emerald-700" }, "Everyone is on or above the curve.")),
      h(Card, { title: "By operation", sub: "average points vs the curve", pad: false }, h(Table, { dense: true, rows: byOp, cols: [{ key: "op", label: "Operation", render: (x) => h("b", null, x.op) }, { key: "n", label: "New ops", right: true }, { key: "avg", label: "vs curve", right: true, render: (x) => h("b", { className: x.avg >= 0 ? "text-emerald-600" : x.avg > -5 ? "text-amber-600" : "text-red-600" }, (x.avg >= 0 ? "+" : "") + fmt(x.avg, 1)) }] }))),
    h("div", { className: "mt-3" }, h(Card, { title: "New operators", pad: false }, h(Table, { dense: true, rows: news, onRow: (n) => setPick((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id])), cols: [
      { key: "s", label: "", render: (n) => h("span", { className: "inline-block w-3 h-3 rounded-full border", style: { background: pick.includes(n.id) ? n.color : "transparent", borderColor: n.color } }) },
      { key: "name", label: "Operator", render: (n) => h("b", null, n.name) }, { key: "line", label: "Line", render: (n) => n.line + " " + n.st }, { key: "op", label: "Operation" }, { key: "joined", label: "Joined" }, { key: "days", label: "Days", right: true },
      { key: "hit", label: "Reached 60%", right: true, render: (n) => (n.hit ? "day " + n.hit : "—") }, { key: "now", label: "Today", right: true, render: (n) => h("b", { className: pctTone(n.now + 10) }, fmt(n.now, 0) + "%") },
      { key: "v", label: "vs curve", right: true, render: (n) => { const d = n.now - std[Math.min(29, n.days - 1)]; return h("span", { className: d >= 0 ? "text-emerald-600" : d > -5 ? "text-amber-600" : "text-red-600" }, (d >= 0 ? "+" : "") + fmt(d, 0)); } }] }))));
};

// ===================================================================================================
// DOWNTIMES — stoppage log + Pareto
const REASONS = [["Needle break", 6, 14], ["Thread break / re-thread", 3, 9], ["Waiting mechanic", 12, 35], ["Machine breakdown", 25, 80], ["No feeding (waiting cut panels)", 15, 45], ["Waiting for trims", 10, 40], ["Style changeover", 40, 120], ["Power cut", 10, 30], ["Quality hold", 10, 40]];
const MECH = ["Mech. Sokun", "Mech. Rithy", "Mech. Vannak", "Mech. Bora"];
const downtimes = (w) => Array.from({ length: 46 }, (_, i) => {
  const l = w.lines[Math.floor(rnd("dl" + i, 0, w.lines.length))], s = l.slots.filter((x) => x.machine)[Math.floor(rnd("ds" + i, 0, l.slots.filter((x) => x.machine).length))];
  const r = REASONS[Math.min(REASONS.length - 1, Math.floor(Math.pow(rnd("dr" + i, 0, 1), 1.6) * REASONS.length))], min = Math.round(rnd("dm" + i, r[1], r[2]));
  const day = Math.floor(rnd("dd" + i, 0, 7)), hh = 7 + Math.floor(rnd("dh" + i, 0, 9));
  return { id: "DT-" + String(2600 + i), date: daysAgo(day), start: String(hh === 12 ? 13 : hh).padStart(2, "0") + ":" + String(Math.floor(rnd("dmm" + i, 0, 59))).padStart(2, "0"), line: l.name, st: "S" + s.no, machine: s.machine, reason: r[0], min, mech: /No feeding|trims|Quality|Power/.test(r[0]) ? "—" : MECH[i % 4], lost: Math.round((min / l.smv) * 0.85) };
}).sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1));
export const DowntimesV2 = () => {
  const w = world(), seedRows = useMemo(() => downtimes(w), [w]);
  // visitor changes kept in this browser: added rows, edits by id, deleted ids
  const [chg, setChg] = useLS("ce-v2-downtimes", { added: [], edits: {}, deleted: [] });
  const all = useMemo(() => [...chg.added, ...seedRows].filter((d) => !chg.deleted.includes(d.id)).map((d) => ({ ...d, ...(chg.edits[d.id] || {}) }))
    .map((d) => { const l = w.lines.find((x) => x.name === d.line) || w.lines[0]; return { ...d, lost: Math.round((Number(d.min) / l.smv) * 0.85) }; })
    .sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1)), [chg, seedRows, w]);
  const [line, setLine] = useState("All lines"), [open, setOpen] = useState(null), [form, setForm] = useState(null), [del, setDel] = useState(null);
  const [toast, toastNode] = useToast();
  const rows = all.filter((d) => line === "All lines" || d.line === line);
  const by = Object.entries(rows.reduce((a, d) => ({ ...a, [d.reason]: (a[d.reason] || 0) + Number(d.min) }), {})).sort((a, b) => b[1] - a[1]);
  const tot = rows.reduce((a, d) => a + Number(d.min), 0);
  const byLine = w.lines.map((l) => ({ label: l.name, v: all.filter((d) => d.line === l.name).reduce((a, d) => a + Number(d.min), 0) }));
  usePaPageContext({ page: "Downtimes", summary: `${rows.length} stoppages, ${tot} minutes lost in 7 days; top reasons: ` + by.slice(0, 3).map(([k, v]) => `${k} ${v} min`).join(", ") + "; by line: " + byLine.map((b) => `${b.label} ${b.v} min`).join(", ") });
  const lineOf = (name) => w.lines.find((l) => l.name === name) || w.lines[0];
  const machinesOf = (name) => lineOf(name).slots.filter((s) => s.machine).map((s) => ({ value: s.machine + "|S" + s.no, label: "S" + s.no + " · " + s.machine }));
  const blank = () => { const l = w.lines[0], s = l.slots.find((x) => x.machine); return { id: null, date: daysAgo(0), start: "09:00", line: l.name, mst: s.machine + "|S" + s.no, reason: REASONS[0][0], min: 10, mech: MECH[0] }; };
  const save = () => {
    const [machine, st] = String(form.mst).split("|");
    const rec = { date: form.date, start: form.start, line: form.line, st, machine, reason: form.reason, min: Math.max(1, Number(form.min) || 1), mech: form.mech };
    if (form.id) { setChg((c) => (c.added.some((a) => a.id === form.id) ? { ...c, added: c.added.map((a) => (a.id === form.id ? { ...a, ...rec } : a)) } : { ...c, edits: { ...c.edits, [form.id]: rec } })); toast(form.id + " updated"); }
    else { const id = "DT-" + String(2700 + chg.added.length + 1); setChg((c) => ({ ...c, added: [{ id, ...rec }, ...c.added] })); toast(id + " logged · " + rec.min + " min on " + rec.line); }
    setForm(null); setOpen(null);
  };
  const edit = (d) => setForm({ id: d.id, date: d.date, start: d.start, line: d.line, mst: d.machine + "|" + d.st, reason: d.reason, min: d.min, mech: d.mech });
  return h(Shell, { km: "ពេលម៉ាស៊ីនឈប់", title: "Downtimes" },
    toastNode,
    h(Head, { km: "កំណត់ហេតុការឈប់ដំណើរការ", title: "Downtimes", sub: "Every stoppage of the last 7 days — which machine (YTM machine ID), why, how long, which mechanic, and the pieces lost (minutes ÷ the line's SMV at 85%). Log, edit or delete a stoppage.",
      right: h("span", { className: "flex gap-2" }, h(Select, { value: line, onChange: setLine, options: ["All lines", ...w.lines.map((l) => l.name)] }), h(Btn, { tone: "blue", onClick: () => setForm(blank()) }, "+ Log stoppage")) }),
    h(Kpis, { items: [["Stoppages", rows.length], ["Minutes lost", tot.toLocaleString(), "red"], ["Pieces lost", rows.reduce((a, d) => a + d.lost, 0).toLocaleString(), "amber"], ["Top reason", by[0] ? by[0][0] : "—", null, by[0] ? fmt((by[0][1] / Math.max(1, tot)) * 100, 0) + "% of minutes" : ""]] }),
    h("div", { className: "grid lg:grid-cols-3 gap-3" },
      h("div", { className: "lg:col-span-2" }, h(Card, { title: "Pareto — minutes by reason" }, h(Bars, { bars: by.map(([k, v], i) => ({ label: k.replace(" / re-thread", ""), v, tone: i < 2 ? "#ef4444" : i < 4 ? "#f59e0b" : "#94a3b8" })), unit: "m", height: 150 }))),
      h(Card, { title: "Minutes lost by line", sub: "last 7 days" }, h(Bars, { bars: byLine.map((b) => ({ ...b, tone: "#6366f1" })), unit: "m", height: 150 }))),
    h("div", { className: "mt-3" }, h(Card, { title: "Stoppage log", pad: false, right: h(Btn, { small: true, onClick: () => csv("downtimes.csv", [["ID", "Date", "Start", "Line", "Station", "Machine", "Reason", "Minutes", "Mechanic", "Pieces lost"], ...rows.map((d) => [d.id, d.date, d.start, d.line, d.st, d.machine, d.reason, d.min, d.mech, d.lost])]) }, "Export CSV") },
      h(Table, { dense: true, rows, onRow: setOpen, cols: [{ key: "id", label: "ID", render: (d) => h("b", { className: "text-blue-700" }, d.id) }, { key: "date", label: "Date", render: (d) => d.date + " " + d.start }, { key: "line", label: "Line", render: (d) => d.line + " " + d.st },
        { key: "machine", label: "Machine" }, { key: "reason", label: "Reason" }, { key: "min", label: "Min", right: true, render: (d) => h("b", { className: d.min >= 45 ? "text-red-600" : "" }, d.min) }, { key: "mech", label: "Mechanic" }, { key: "lost", label: "Pcs lost", right: true },
        { key: "act", label: "", render: (d) => h("span", { className: "flex gap-1 justify-end", onClick: (e) => e.stopPropagation() }, h(Btn, { small: true, onClick: () => edit(d) }, "Edit"), h(Btn, { small: true, tone: "red", onClick: () => setDel(d) }, "Delete")) }] }))),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.id + " · " + open.reason : "", width: 460 }, open && h("div", null, h(Table, { dense: true, rows: [["Date / start", open.date + " " + open.start], ["Line / station", open.line + " " + open.st], ["Machine (YTM)", open.machine], ["Reason", open.reason], ["Minutes", open.min], ["Mechanic", open.mech], ["Pieces lost", open.lost], ["Same machine, 7 days", all.filter((d) => d.machine === open.machine).length + " stoppage(s)"]].map(([k, v]) => ({ id: k, k, v })), cols: [{ key: "k", label: "Field", render: (r) => h("b", null, r.k) }, { key: "v", label: "Value" }] }),
      h("div", { className: "mt-3 flex justify-end gap-2" }, h(Btn, { tone: "red", onClick: () => setDel(open) }, "Delete"), h(Btn, { tone: "blue", onClick: () => edit(open) }, "Edit")))),
    h(Modal, { open: !!form, onClose: () => setForm(null), title: form && form.id ? "Edit stoppage · " + form.id : "Log a stoppage", width: 520 }, form && h("div", { className: "grid grid-cols-2 gap-2 text-[12.5px]" },
      h(Field, { label: "Date" }, h(Input, { type: "date", value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) })),
      h(Field, { label: "Start" }, h(Input, { type: "time", value: form.start, onChange: (e) => setForm({ ...form, start: e.target.value }) })),
      h(Field, { label: "Line" }, h(Select, { className: "w-full", value: form.line, onChange: (v) => { const m = machinesOf(v)[0]; setForm({ ...form, line: v, mst: m ? m.value : "" }); }, options: w.lines.map((l) => l.name) })),
      h(Field, { label: "Station · machine (YTM)" }, h(Select, { className: "w-full", value: form.mst, onChange: (v) => setForm({ ...form, mst: v }), options: machinesOf(form.line) })),
      h(Field, { label: "Reason" }, h(Select, { className: "w-full", value: form.reason, onChange: (v) => setForm({ ...form, reason: v }), options: REASONS.map((r) => r[0]) })),
      h(Field, { label: "Minutes lost" }, h(Input, { type: "number", min: 1, value: form.min, onChange: (e) => setForm({ ...form, min: e.target.value }) })),
      h(Field, { label: "Mechanic" }, h(Select, { className: "w-full", value: form.mech, onChange: (v) => setForm({ ...form, mech: v }), options: ["—", ...MECH] })),
      h("div", { className: "col-span-2 mt-2 flex justify-end gap-2" }, h(Btn, { onClick: () => setForm(null) }, "Cancel"), h(Btn, { tone: "blue", disabled: !form.mst || !form.date, onClick: save }, form.id ? "Save changes" : "Log stoppage")))),
    h(Modal, { open: !!del, onClose: () => setDel(null), title: del ? "Delete " + del.id + "?" : "", width: 400 }, del && h("div", { className: "text-[12.5px]" },
      h("p", null, del.reason + " · " + del.line + " " + del.st + " · " + del.min + " min on " + del.date + ". This removes it from the log in this browser."),
      h("div", { className: "mt-3 flex justify-end gap-2" }, h(Btn, { onClick: () => setDel(null) }, "Cancel"), h(Btn, { tone: "red", onClick: () => { setChg((c) => ({ ...c, deleted: [...c.deleted, del.id], added: c.added.filter((a) => a.id !== del.id) })); toast(del.id + " deleted"); setDel(null); setOpen(null); } }, "Delete")))));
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
  const w = world(), pool = freePool(w.mach);
  const [toast, toastNode] = useToast();
  const next = w.prod.styles.filter((s) => s.status !== "Approved" || !w.lines.some((l) => l.style === s.fsn));
  const [id, setId] = useState((next[0] || w.prod.styles[0]).fsn);
  const st = w.prod.styles.find((s) => s.fsn === id), ops = opsOf(st), nd = need(ops);
  const rows = Object.entries(nd).map(([k, n]) => ({ id: k, k, n, free: pool[k] || 0, buy: Math.max(0, n - (pool[k] || 0)), spare: Math.max(0, (pool[k] || 0) - n) }));
  // each sewing line: machines on the line now (YTM) vs what its running style needs
  const byLine = w.lines.map((l) => { const have = {}; l.slots.filter((x) => x.machine).forEach((x) => { have[x.mtype] = (have[x.mtype] || 0) + 1; }); const want = need(l.ops);
    const types = [...new Set([...Object.keys(have), ...Object.keys(want)])].sort();
    const diff = types.map((k) => ({ k, have: have[k] || 0, want: want[k] || 0, d: (have[k] || 0) - (want[k] || 0) }));
    return { id: l.name, l, diff, short: diff.filter((x) => x.d < 0).reduce((a, x) => a - x.d, 0), surplus: diff.filter((x) => x.d > 0).reduce((a, x) => a + x.d, 0) }; });
  usePaPageContext({ page: "Machine Requirement", summary: `${st.fsn} needs ` + rows.map((r) => `${r.k}×${r.n} (free ${r.free}, rent ${r.buy})`).join(", ") + "; lines: " + byLine.map((b) => `${b.id} short ${b.short}, surplus ${b.surplus}`).join("; ") });
  return h(Shell, { km: "តម្រូវការម៉ាស៊ីន", title: "Machine Requirement" },
    toastNode,
    h(Head, { km: "ម៉ាស៊ីនដែលម៉ូដត្រូវការ", title: "Machine Requirement", sub: "Machines the next style needs for a balanced line (one station per ~0.16 SMV), against active machines free in the store. The gap is what to move, rent or buy before the line changes over.",
      right: h(Select, { value: id, onChange: setId, options: w.prod.styles.map((s) => ({ value: s.fsn, label: s.fsn + " · " + s.garment + " · " + s.status })) }) }),
    h(Kpis, { items: [["Style SMV", fmt(ceTotalSmv(ops), 3), "blue"], ["Machines needed", rows.reduce((a, r) => a + r.n, 0)], ["Free in store", rows.reduce((a, r) => a + Math.min(r.n, r.free), 0), "green"], ["To rent / buy", rows.reduce((a, r) => a + r.buy, 0), "red"]] }),
    h(Card, { title: st.fsn + " · " + st.garment + " — machines by type", pad: false, right: h(Btn, { small: true, onClick: () => toast("Rental request for " + rows.reduce((a, r) => a + r.buy, 0) + " machine(s) noted in the demo.") }, "Request rental") },
      h(Table, { rows, cols: [{ key: "k", label: "Machine type", render: (r) => h("span", null, h("b", null, r.k), " · " + (MC_NAME[r.k] || "")) }, { key: "ops", label: "Operations", render: (r) => ops.filter((o) => o.mc === r.k).map((o) => o.code).join(", ") },
        { key: "n", label: "Needed", right: true, render: (r) => h("b", null, r.n) }, { key: "free", label: "Free in store", right: true }, { key: "buy", label: "Rent / buy", right: true, render: (r) => h("b", { className: r.buy ? "text-red-600" : "text-emerald-600" }, r.buy || "✓") }] })),
    h("div", { className: "mt-3" }, h(Card, { title: "By line — machines on the line (YTM) vs what the running style needs", sub: "green = surplus that can go back to the store · red = shortage", pad: false }, h(Table, { dense: true, rows: byLine, cols: [
      { key: "id", label: "Line", render: (b) => h("div", null, h("b", null, b.id), h("div", { className: "text-[11px] text-gray-500" }, b.l.style + " · " + b.l.opers + " ops")) },
      { key: "mix", label: "Have / need by type", render: (b) => h("div", { className: "flex flex-wrap gap-1" }, b.diff.map((x) => h("span", { key: x.k, className: "rounded border px-1.5 py-0.5 text-[11px] " + (x.d < 0 ? "border-red-200 bg-red-50 text-red-700" : x.d > 0 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600") }, x.k + " " + x.have + "/" + x.want))) },
      { key: "short", label: "Short", right: true, render: (b) => h("b", { className: b.short ? "text-red-600" : "text-gray-400" }, b.short) }, { key: "surplus", label: "Surplus", right: true, render: (b) => h("b", { className: b.surplus ? "text-emerald-600" : "text-gray-400" }, b.surplus) }] }))),
    h("div", { className: "mt-3" }, h(Card, { title: "All styles at a glance", pad: false }, h(Table, { dense: true, rows: w.prod.styles.map((s) => { const n = need(opsOf(s)); return { id: s.fsn, s, n, tot: Object.values(n).reduce((a, b) => a + b, 0), line: (w.lines.find((l) => l.style === s.fsn) || {}).name || "not on a line" }; }), onRow: (r) => setId(r.id),
      cols: [{ key: "id", label: "Style", render: (r) => h("b", { className: "text-blue-700" }, r.id) }, { key: "g", label: "Garment", render: (r) => r.s.garment }, { key: "st", label: "Status", render: (r) => r.s.status }, { key: "line", label: "Line" }, { key: "tot", label: "Machines", right: true },
        { key: "mix", label: "Mix", render: (r) => Object.entries(r.n).map(([k, v]) => k + "×" + v).join("  ") }] }))));
};

// LOADING PLAN — the orders on the 7 sewing lines as a Gantt: capacity = operators × 480 min × efficiency ÷ SMV,
// days = qty ÷ capacity, run one after another on each line. Drag a bar to another line (or click it) to re-plan.
const PLAN_DAYS = 28;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const LoadingPlan = ({ w, toast }) => {
  const lines = useMemo(() => [...w.lines.map((l) => ({ name: l.name, opers: l.opers, eff: l.eff })),
    ...[5, 6, 7].map((n) => ({ name: "LINE " + n, opers: Math.round(rnd("pl" + n, 26, 31)), eff: rnd("pe" + n, 74, 86) }))], [w]);
  // 4 deliveries per style over the next 4 weeks (bulk split by ship window)
  const orders = useMemo(() => w.prod.styles.flatMap((s, i) => [0, 1, 2, 3].map((k) => ({
    id: s.fsn + "-" + (k + 1), s, po: s.po + "-" + "ABCD"[k], qty: Math.round((s.qty * rnd(s.fsn + "q" + k, 0.8, 1.25)) / 100) * 100, smv: ceTotalSmv(opsOf(s)),
    ship: addDays(Math.round(rnd(s.fsn + "sh" + k, 6 + k * 6, 11 + k * 6))) }))), [w]);
  const defaults = useMemo(() => { const m = {}; let rr = 0; orders.forEach((o) => { const run = w.lines.find((l) => l.style === o.s.fsn); m[o.id] = run && o.id.endsWith("-1") ? run.name : lines[(4 + rr++) % lines.length].name; }); return m; }, [orders, lines, w]);
  const [moved, setMoved] = useLS("ce-v2-line-plan", {});
  const [drag, setDrag] = useState(null), [pick, setPick] = useState(null), [to, setTo] = useState("");
  const where = (o) => moved[o.id] || defaults[o.id];
  const plan = lines.map((l) => {
    let t = 0;
    const bars = orders.filter((o) => where(o) === l.name).sort((a, b) => (a.ship < b.ship ? -1 : 1)).map((o) => {
      const cap = Math.max(1, Math.floor((l.opers * MIN_DAY * l.eff) / 100 / o.smv)), days = Math.ceil(o.qty / cap), start = t; t += days;
      return { ...o, line: l.name, cap, days, start, end: addDays(start + days), late: addDays(start + days) > o.ship };
    });
    return { ...l, bars, used: t, load: (t / PLAN_DAYS) * 100 };
  });
  const move = (id, line) => { setMoved((m) => ({ ...m, [id]: line })); toast(id + " moved to " + line); };
  const all = plan.flatMap((p) => p.bars), late = all.filter((b) => b.late);
  const wk = Array.from({ length: PLAN_DAYS / 7 }, (_, i) => "W" + (i + 1) + " · " + addDays(i * 7).slice(5));
  usePaPageContext({ page: "Line Plan", summary: "Loading plan: " + plan.map((p) => `${p.name} ${fmt(p.load, 0)}% loaded (` + p.bars.map((b) => `${b.id} ${b.qty} pcs ${addDays(b.start)}→${b.end}${b.late ? " LATE vs ship " + b.ship : ""}`).join(", ") + ")").join("; ") });
  return h(Card, { title: "Loading plan — 7 sewing lines, next 4 weeks", sub: "drag a bar to another line to re-plan · red = finishes after the ship date",
      right: h("span", { className: "flex items-center gap-2 text-[11px]" }, h(Chip, { tone: late.length ? "red" : "green" }, late.length ? late.length + " late" : "all on time"), Object.keys(moved).length ? h(Btn, { small: true, onClick: () => { setMoved({}); toast("Plan reset"); } }, "Reset plan") : null) },
    h("div", { className: "overflow-x-auto" }, h("div", { style: { minWidth: 760 } },
      h("div", { className: "flex text-[10px] text-gray-500 pl-[150px]" }, wk.map((x) => h("div", { key: x, className: "flex-1 border-l border-gray-200 pl-1" }, x))),
      plan.map((p) => h("div", { key: p.name, className: "flex items-center border-t border-gray-100 " + (drag ? "hover:bg-blue-50" : ""), onDragOver: (e) => e.preventDefault(), onDrop: () => { if (drag && where(drag) !== p.name) move(drag.id, p.name); setDrag(null); } },
        h("div", { className: "w-[150px] shrink-0 py-2 pr-2 text-[12px]" }, h("b", null, p.name), h("div", { className: "text-[10.5px] text-gray-500" }, p.opers + " ops · " + fmt(p.eff, 0) + "% eff · ", h("b", { className: p.load > 100 ? "text-red-600" : p.load > 85 ? "text-amber-600" : "text-emerald-600" }, fmt(p.load, 0) + "% loaded"))),
        h("div", { className: "relative flex-1 h-9" },
          p.bars.map((b) => h("div", { key: b.id, draggable: true, onDragStart: () => setDrag(b), onDragEnd: () => setDrag(null), onClick: () => { setPick(b); setTo(b.line); }, title: b.id + " · " + b.qty.toLocaleString() + " pcs · " + b.days + " days · ship " + b.ship,
            className: "absolute top-1.5 h-6 rounded-md px-1.5 text-[10.5px] font-semibold text-white truncate cursor-grab shadow-sm " + (b.late ? "bg-red-500" : "bg-blue-600"),
            style: { left: Math.min(100, (b.start / PLAN_DAYS) * 100) + "%", width: Math.max(2, Math.min(100 - (b.start / PLAN_DAYS) * 100, (b.days / PLAN_DAYS) * 100)) + "%" } }, b.id + " · " + b.s.garment))))))),
    h("div", { className: "mt-2 text-[11px] text-gray-500" }, all.length + " orders · " + all.reduce((a, b) => a + b.qty, 0).toLocaleString() + " pcs · capacity per day = operators × " + MIN_DAY + " min × efficiency ÷ SMV"),
    h(Modal, { open: !!pick, onClose: () => setPick(null), title: pick ? pick.id + " · " + pick.s.garment : "", width: 480 }, pick && h("div", { className: "text-[12.5px]" },
      h(Table, { dense: true, rows: [["Buyer / PO", pick.s.buyer + " · " + pick.po], ["Quantity", pick.qty.toLocaleString() + " pcs"], ["SMV", fmt(pick.smv, 3) + " min"], ["Line / capacity", pick.line + " · " + pick.cap.toLocaleString() + " pcs / day"], ["Sewing", addDays(pick.start) + " → " + pick.end + " (" + pick.days + " days)"], ["Ship date", pick.ship], ["Status", pick.late ? "LATE — finishes after ship date" : "On time"]].map(([k, v]) => ({ id: k, k, v })), cols: [{ key: "k", label: "Field", render: (r) => h("b", null, r.k) }, { key: "v", label: "Value" }] }),
      h("div", { className: "mt-3 flex items-end gap-2" }, h(Field, { label: "Move to line" }, h(Select, { value: to, onChange: setTo, options: lines.map((l) => l.name) })), h(Btn, { tone: "blue", disabled: to === pick.line, onClick: () => { move(pick.id, to); setPick(null); } }, "Move")))));
};

export const LinePlanV2 = () => {
  const w = world();
  const [toast, toastNode] = useToast();
  const plan = w.lines.map((l, i) => {
    const queue = [...w.prod.styles.filter((s) => !w.lines.some((x) => x.style === s.fsn)), ...w.prod.styles.filter((s) => s.status === "Approved")].filter((s) => s.fsn !== l.style);
    const nextSt = queue[i % queue.length], nops = opsOf(nextSt);
    const nd = need(nops), have = l.slots.filter((s) => s.machine).reduce((a, s) => ({ ...a, [s.mtype]: (a[s.mtype] || 0) + 1 }), {});
    const moves = [...new Set([...Object.keys(nd), ...Object.keys(have)])].map((k) => ({ k, keep: Math.min(nd[k] || 0, have[k] || 0), add: Math.max(0, (nd[k] || 0) - (have[k] || 0)), out: Math.max(0, (have[k] || 0) - (nd[k] || 0)) }));
    const changes = moves.reduce((a, m) => a + m.add + m.out, 0), hrs = +(changes * 0.35 + 1.5).toFixed(1);
    const remain = Math.round(l.st.qty * [0.34, 0.62, 0.18, 0.81][i % 4]), days = Math.max(1, Math.ceil(remain / l.out));
    return { id: l.name, l, nextSt, moves, changes, hrs, remain, days, date: (() => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); })(), mech: MECH[i % MECH.length] };
  });
  const [open, setOpen] = useState(null);
  return h(Shell, { km: "ផែនការខ្សែផលិតកម្ម", title: "Line Plan" },
    toastNode,
    h(Head, { km: "ផែនការប្តូរម៉ូដ និងជាងម៉ាស៊ីន", title: "Line Plan", sub: "The loading plan of the 7 sewing lines (capacity, loading %, ship-date check), then when each line finishes its current style (remaining qty ÷ daily target), what it sews next, and which machines the mechanics must keep, bring in or take out." }),
    h(Kpis, { items: [["Changeovers planned", plan.length], ["Machine moves", plan.reduce((a, p) => a + p.changes, 0), "amber"], ["Mechanic hours", fmt(plan.reduce((a, p) => a + p.hrs, 0), 1), "blue"], ["Next changeover", plan.slice().sort((a, b) => (a.date < b.date ? -1 : 1))[0].date, "green"]] }),
    h(LoadingPlan, { w, toast }),
    h("div", { className: "mt-3" }), h(Card, { title: "Changeover schedule", pad: false }, h(Table, { rows: plan, onRow: setOpen, cols: [
      { key: "id", label: "Line", render: (p) => h("b", { className: "text-blue-700" }, p.id) }, { key: "now", label: "Now", render: (p) => p.l.style + " · " + p.l.garment }, { key: "rem", label: "Remaining", right: true, render: (p) => p.remain.toLocaleString() + " pcs" },
      { key: "date", label: "Changeover", render: (p) => h("b", null, p.date) }, { key: "next", label: "Next style", render: (p) => p.nextSt.fsn + " · " + p.nextSt.garment }, { key: "changes", label: "Moves", right: true },
      { key: "hrs", label: "Hours", right: true, render: (p) => fmt(p.hrs, 1) }, { key: "mech", label: "Mechanic" }] })),
    h(Modal, { open: !!open, onClose: () => setOpen(null), title: open ? open.id + " → " + open.nextSt.fsn + " on " + open.date : "", width: 560 }, open && h("div", null,
      h(Table, { dense: true, rows: open.moves.map((m) => ({ ...m, id: m.k })), cols: [{ key: "k", label: "Machine", render: (m) => h("span", null, h("b", null, m.k), " " + (MC_NAME[m.k] || "")) }, { key: "keep", label: "Keep", right: true }, { key: "add", label: "Bring in", right: true, render: (m) => h("b", { className: m.add ? "text-blue-600" : "text-gray-400" }, m.add) }, { key: "out", label: "Take out", right: true, render: (m) => h("b", { className: m.out ? "text-amber-600" : "text-gray-400" }, m.out) }] }),
      h("div", { className: "mt-3 flex items-center justify-between text-[12px] text-gray-600" }, h("span", null, open.mech + " · about " + fmt(open.hrs, 1) + " h, start after the last bundle of " + open.l.style), h(Btn, { tone: "blue", onClick: () => { toast("Changeover for " + open.id + " sent to " + open.mech + " (demo)."); setOpen(null); } }, "Assign mechanic")))));
};

// The CE PA (chatbot/CE-PA/ce-skills.js) reads the same demo world, so its answers match these screens.
export const ceV2Data = { world, costOf, centers, downtimes, skillsOf, need, freePool, opsOf, lsGet, DAYS, MIN_DAY, EFF_T };
