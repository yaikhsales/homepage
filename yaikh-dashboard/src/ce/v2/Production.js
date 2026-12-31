// CE v2 · Production — Product Development (styles → operation versions → approve), Operation Breakdown
// ("Production Operations", made from an approved version) and Line Balancing (takt, stations, load chart),
// following the CE Dashboard V2 screens. The three share one in-tab store, so approving a version in
// Product Development makes its breakdown, and the breakdown feeds Line Balancing — as in the real flow.
// Training demo: TEST FACTORY CO LTD, invented buyers and styles; nothing is stored.
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { usePaPageContext } from "../../chatbot/page-context";
import { h, Shell, Chip, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, OPERATORS, IE_TEAM, rnd, fmt, daysAgo, today } from "./kit";
import { ClipboardList, Copy, ExternalLink, Layers, PlusCircle, Shirt, Trash2, Building2, CircleDot } from "lucide-react";
import { StyleSheet, samOf } from "./Present";
import { opOf, useLib, studied } from "./opStore";
import { OpMaster } from "./OpMaster";
import { AiStudy, StudyForm, AI_CLIPS } from "./StdTime";
import { SheetHead, OpsTable, PickOps, sheetOf } from "./OpSheet";
import { useLang, Pill, PickFilter, SearchBox, Reset, RowMenu, Tool, useView, YmTable, YmHead, OutBtns} from "./opKit";
import { SampleFlow, StageSteps, TargetLine, FlowTabs, TABS, flowSummary, lineFacts } from "./Flow";
import { flowNow, useFlow } from "./flowStore";
import { garments, lineOpsOf, minutes as listMinutes } from "./garmentStore";
import { samSummary, released, quoted, at as stageAt } from "./samStore";
import { attachOf, needleOf } from "./opSpec";
import { put as putLayout, get as getLayout, lineFromPlan, sendPlan } from "./machineStore";

const CE = "/dashboard/ce";
const BUYERS = ["ALPHA SPORT (demo)", "BLUE OAK WEAR (demo)", "CITY BASICS (demo)", "NORTH TRAIL (demo)"];
const GT = ["T-Shirt", "Polo Shirt", "Woven Shirt", "Blouse", "Jacket", "Trousers", "Shorts", "Dress", "Skirt", "Outerwear", "Underwear", "Swimwear", "Other"];
const FT = ["Knit", "Woven", "Denim", "Fleece", "Lace", "Mesh", "Terry", "Other"];
const byCode = (c) => ST_OPS.find((o) => o.code === c);
const OPSETS = {
  "T-Shirt": ["OP-0004", "OP-0001", "OP-0002", "OP-0003", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0009", "OP-0027", "OP-0028"],
  "Polo Shirt": ["OP-0011", "OP-0004", "OP-0001", "OP-0012", "OP-0010", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0013", "OP-0014", "OP-0027", "OP-0028"],
  Outerwear: ["OP-0015", "OP-0004", "OP-0001", "OP-0016", "OP-0017", "OP-0005", "OP-0006", "OP-0018", "OP-0008", "OP-0027", "OP-0028"],
  Trousers: ["OP-0021", "OP-0022", "OP-0023", "OP-0006", "OP-0019", "OP-0020", "OP-0008", "OP-0027", "OP-0028"],
  Swimwear: ["OP-0023", "OP-0024", "OP-0006", "OP-0019", "OP-0008", "OP-0025", "OP-0027", "OP-0028"],
  Jacket: ["OP-0015", "OP-0001", "OP-0005", "OP-0006", "OP-0018", "OP-0026", "OP-0008", "OP-0022", "OP-0027", "OP-0028"],
};
const section = (o) => (/label|make|pocket set|kangaroo/i.test(o.op) ? "Preparation" : /trim|pack|heat|bartack|hole|sew x/i.test(o.op) ? "Finishing" : "Assembly");
const opRow = (code, i, seed) => { const m = byCode(code) || opOf(code), o = { ...m, smv: m.smv || m.std }; return { seq: i + 1, code, op: o.op, part: o.part, machine: o.machine, mc: o.mc, smv: +(o.smv * rnd(seed + code, 0.94, 1.06)).toFixed(3), section: section(o) }; };

const seedStyles = () => [
  ["YAIAA59", 0, "BS-2601", "T-Shirt", "Knit", "100% Cotton", "180 GSM", "XS-XXL", 12000, 3, "Approved", 2],
  ["YAIBB37", 1, "BO-7714", "Polo Shirt", "Knit", "60/40 CVC pique", "220 GSM", "S-XXL", 8000, 4, "Approved", 2],
  ["YAICC22", 2, "CB-0412", "Outerwear", "Fleece", "80/20 CVC fleece", "320 GSM", "S-XL", 5000, 2, "Approved", 1],
  ["YAIDD20", 3, "NT-1188", "Trousers", "Knit", "100% Cotton terry", "280 GSM", "S-XXL", 6500, 2, "Sampling", 1],
  ["YAIAA80", 0, "BS-2655", "Swimwear", "Knit", "78/22 Nylon spandex", "210 GSM", "XS-XL", 9000, 5, "Approved", 2],
  ["YAIBB41", 1, "BO-7790", "Jacket", "Woven", "100% Polyester", "120 GSM", "S-XXL", 3000, 2, "Development", 1],
].map(([fsn, b, bsn, garment, fabric, comp, weight, sizes, qty, colors, status, nv], i) => {
  const set = OPSETS[garment];
  const versions = Array.from({ length: nv }, (_, v) => ({ v: v + 1, by: IE_TEAM[(i + v) % IE_TEAM.length], date: daysAgo(30 - i * 3 - v * 6),
    status: status === "Approved" && v === nv - 1 ? "Approved" : v < nv - 1 ? "Superseded" : "Draft",
    ops: (v === 0 && nv > 1 ? set.slice(0, -1) : set).map((c, k) => opRow(c, k, fsn + v)) }));
  return { id: fsn, fsn, inv: "TF27-" + (4201 + i * 7), prdDate: daysAgo(-(6 + i * 5)), planDate: daysAgo(-(4 + i * 5)), factor: [10, 10, 5, 10, 15, 10][i], buyer: BUYERS[b], bsn, po: "PO-2026-" + String(140 + i * 7).padStart(4, "0"), qty, colors, garment, fabric, comp, weight, sizes, status, versions,
    notes: ["Cover-stitch hems 2.5 cm, neck rib 1x1.", "3-button placket, flat-knit collar.", "Kangaroo pocket, lined hood, rib cuffs.", "Elastic waistband with drawcord, side pockets.", "Flatlock seams throughout, gusset.", "Zip front, sleeve tabs."][i], created: daysAgo(40 - i * 4) };
});

// one store for the three screens (lives while the tab is open)
let STORE = null;
const subs = new Set();
const getStore = () => { if (!STORE) { const styles = seedStyles(); STORE = { styles, breakdowns: styles.filter((s) => s.status === "Approved").map((s) => mkBreakdown(s, s.versions[s.versions.length - 1])) };
  Object.values(garments()).filter((g) => g.ok && g.meta && listMinutes(g.ok)).forEach((g) => { STORE = withGarment(STORE, g.meta, g); }); } return STORE; };
/** A garment confirmed in Garment Analysis becomes the approved operation version of its style; a new style joins the list. */
const withGarment = (x, meta, g) => { const has = x.styles.find((s) => s.fsn === meta.fsn), base = has || { buyer: BUYERS[0], bsn: meta.fsn, colors: 1, fabric: "Knit", comp: "", weight: "", sizes: "", factor: 10, inv: nextInv(x.styles), created: g.date, ...meta, id: meta.fsn, versions: [] };
  const ops = lineOpsOf(g.ok).map(({ it, r }, i) => ({ seq: i + 1, code: it.code, op: r.op, part: r.part || "", machine: r.machine || "Manual / Table", mc: r.mc || "MAN", smv: it.smv, section: section(r), attach: attachOf(r), needle: needleOf(r) })); if (!ops.length) return x;
  const nv = { v: Math.max(0, ...base.versions.map((v) => v.v)) + 1, by: g.by || IE_TEAM[0], date: g.date, status: "Approved", ops }, s = { ...base, status: "Approved", versions: [...base.versions.map((v) => (v.status === "Approved" ? { ...v, status: "Superseded" } : v)), nv] };
  return { ...x, styles: has ? x.styles.map((y) => (y.fsn === s.fsn ? s : y)) : [s, ...x.styles], breakdowns: [mkBreakdown(s, nv), ...x.breakdowns.filter((b) => b.style !== s.fsn)] }; };
export const takeGarment = (fsn) => { const g = garments()[fsn]; if (g && g.ok && g.meta) setStore((x) => withGarment(x, g.meta, g)); };
const setStore = (fn) => { STORE = fn(getStore()); subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const ceProd = () => getStore();
export { totalSmv as ceTotalSmv };
export const useProd = () => useStore();
const useStore = () => { const [, set] = useState(0); useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return getStore(); };
function mkBreakdown(s, ver) { return { id: "OB-" + s.fsn + "-V" + ver.v, style: s.fsn, buyer: s.buyer, bsn: s.bsn, garment: s.garment, qty: s.qty, version: ver.v, approvedBy: ver.by, date: ver.date, ops: ver.ops.map((o) => ({ ...o })) }; }
const totalSmv = (ops) => ops.reduce((a, o) => a + o.smv, 0);
const STATUS_TONE = { Approved: "green", Sampling: "amber", Development: "blue", Draft: "gray", Superseded: "gray" };

// ---- the orders of the SAM flow (samStore.js) as styles: one is made when the board needs it and joins the store when it is opened ----
const MADE = new Map(); let MODEL = null;
const madeStyle = (o) => { if (!MODEL) MODEL = seedStyles(); const m = MODEL.find((s) => s.garment === o.garment) || { ...MODEL[1], garment: o.garment }, no = o.fsn.slice(-2), away = 14 - stageAt(o.stage);
  return { ...m, id: o.fsn, fsn: o.fsn, inv: "", buyer: BUYERS[o.b], bsn: ["BS", "BO", "CB", "NT"][o.b] + "-27" + no, po: "PO-2026-" + String(300 + o.b * 100 + Number(no)).padStart(4, "0"), qty: o.qty, colors: 2 + (Number(no) % 4), prdDate: daysAgo(-(away * 6 + 5)), planDate: daysAgo(-(away * 6 + 3)), created: daysAgo(40 - away * 2),
    ops: (OPSETS[o.garment] || OPSETS["T-Shirt"]).map((c, k) => opRow(c, k, o.fsn + "s")), versions: [] }; };
const stateOf = (o) => (released(o.stage) ? "Approved" : quoted(o.stage) || o.stage === "sample" ? "Sampling" : "Development");
const withState = (s, state, i) => { const ops = s.ops || (s.versions[s.versions.length - 1] || { ops: [] }).ops, ok = state === "Approved", rest = { ...s }; delete rest.ops; if (!s.ops) return { ...s, status: state, versions: s.versions.map((v, k) => (k === s.versions.length - 1 ? { ...v, status: ok ? "Approved" : v.status } : v)) };
  return { ...rest, status: state, versions: ok ? [{ v: 1, by: IE_TEAM[i % 4], date: daysAgo(12), status: "Superseded", ops: ops.slice(0, -1) }, { v: 2, by: IE_TEAM[(i + 1) % 4], date: daysAgo(5), status: "Approved", ops }] : [{ v: 1, by: IE_TEAM[i % 4], date: daysAgo(3), status: "Draft", ops }] }; };
const styleOfOrder = (o) => { const has = getStore().styles.find((s) => s.fsn === o.fsn); if (has) return has; if (!MADE.has(o.fsn)) MADE.set(o.fsn, madeStyle(o)); return MADE.get(o.fsn); };
/** Opening an order puts its style in the four modules; a released SMV approves its operations. onlyKnown: just keep a style in step. */
const openOrder = (o, onlyKnown) => { const has = getStore().styles.find((s) => s.fsn === o.fsn), state = stateOf(o); if (!has && onlyKnown === true) return; if (has && (has.status === state || has.status === "Approved")) return;
  setStore((x) => { const s = has ? withState(has, state) : { ...withState(styleOfOrder(o), state, Number(o.fsn.slice(-2))), inv: nextInv(x.styles) }, ok = state === "Approved" && !x.breakdowns.some((b) => b.style === s.fsn);
    return { ...x, styles: has ? x.styles.map((y) => (y.fsn === s.fsn ? s : y)) : [...x.styles, s], breakdowns: ok ? [...x.breakdowns, mkBreakdown(s, s.versions[s.versions.length - 1])] : x.breakdowns }; }); };
const SAM = { styleOf: styleOfOrder, onOpen: openOrder, minutes: (s) => totalSmv(s.ops || (s.versions[s.versions.length - 1] || { ops: [] }).ops) };

// ===================================================================================================
// PRODUCT DEVELOPMENT
// Operation Master: step 1, where the Operation List takes its operations from (/product-development/operation-master)
const MasterPage = () => {
  usePaPageContext({ page: "Product Development", section: "Operation Master" });
  const [toast, toastNode] = useToast(), [rows, setRows] = useLib(), [box, setBox] = useState(null);
  const close = () => setBox(null);
  return h(Shell, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development", wide: true }, toastNode, h(FlowTabs, { now: "product-development/operation-master", tabs: TABS.pd }),
    h(OpMaster, { rows, setRows, toast, onStudy: (row) => setBox({ kind: "ai", row }), onTime: (row) => setBox({ kind: "time", row }), clips: (r) => !!AI_CLIPS[r.code] }),
    box && box.kind === "ai" && h(AiStudy, { row: box.row, onClose: close, onManual: () => setBox({ kind: "time", row: box.row }) }),
    box && box.kind === "time" && h(StudyForm, { row: box.row, onClose: close, onSave: (s) => { setRows((rs) => rs.map((r) => (r.id === box.row.id ? studied(r, s) : r))); close(); toast("Measurement saved — previous study archived (demo)"); } }));
};
// the first view of each module is one style's way through all four (Flow.js); the detailed screens are the other tabs
const FlowPage = ({ view, page }) => { const st = useStore(); useFlow(); usePaPageContext({ page, summary: flowSummary(st.styles) + (view === SampleFlow ? ". " + samSummary() : ""), ...(view === TargetLine ? { line: lineFacts(st.styles) } : {}) }); return h(view, { styles: st.styles, ...(view === SampleFlow ? { sam: SAM } : {}) }); };
export const ProductDevelopment = () => { const { id } = useParams(); return !id ? h(FlowPage, { view: SampleFlow, page: "Product Development" }) : id === "operation-master" ? h(MasterPage) : id === "operation-list" ? h(StyleList) : h(StyleDetail, { id }); };

const lastOps = (s) => (s.versions[s.versions.length - 1] || { ops: [] }).ops;
const min = (v, tone) => (v ? h("span", { className: "font-semibold tabular-nums " + tone }, fmt(v, 2), h("span", { className: "ml-1 text-[10.5px] font-normal text-gray-400" }, "min")) : h("span", { className: "text-gray-300" }, "-"));
const r2 = (v) => Math.round(v * 100) / 100;
const nextStyle = (styles) => { let n = 11; while (styles.some((s) => s.fsn === "YAIEE" + n)) n += 1; return "YAIEE" + n; };
const nextInv = (styles) => "TF27-" + (Math.max(4200, ...styles.map((s) => Number(String(s.inv || "").slice(5)) || 0)) + 7);
const addStyle = (s, ops = []) => setStore((x) => ({ ...x, styles: [{ ...s, id: s.fsn, inv: nextInv(x.styles), factor: s.factor || 10, status: "Development", created: today(), versions: [{ v: 1, by: IE_TEAM[0], date: today(), status: "Draft", ops }] }, ...x.styles] }));
/** The columns of the real Operation List, figures from each style's latest version. */
const listCols = (row, act) => { const S = (key, label, get, tone, off) => ({ key, label, off, num: true, sort: (r) => get(row(r)), xl: (r) => r2(get(row(r))) || "", render: (r) => min(get(row(r)), tone) });
  return [
    act, { key: "inv", label: "Invoice No.", raw: true, sort: (r) => r.inv, render: (r) => h(Pill, { raw: true, mono: true }, r.inv) }, { key: "buyer", label: "Buyer Brand", raw: true, sort: (r) => r.buyer },
    { key: "prdDate", label: "Production date", raw: true, sort: (r) => r.prdDate }, { key: "bsn", label: "Buyer style", raw: true, sort: (r) => r.bsn },
    { key: "fsn", label: "Style no.", raw: true, sort: (r) => r.fsn, render: (r) => h("b", { "data-no-i18n": true, className: "inline-flex items-center gap-1.5 text-gray-900" }, h(Shirt, { size: 13, className: "text-violet-500" }), r.fsn) }, { key: "garment", label: "Garment", sort: (r) => r.garment },
    { key: "factor", label: "Learning curve factor", num: true, sort: (r) => r.factor, render: (r) => h(Pill, { raw: true }, r.factor) }, { key: "qty", label: "Order Qty", num: true, sort: (r) => r.qty, render: (r) => h("span", null, h("b", null, r.qty.toLocaleString()), h("span", { className: "ml-1 text-[10.5px] text-gray-400" }, "pcs")) },
    S("gs", "GSD Sewing SAM", (m) => m.gsd.sew, "text-blue-700"), S("ps", "Production Sewing SAM", (m) => m.prod.sew, "text-emerald-700"), S("ts", "Target Sewing SAM", (m) => m.target.sew, "text-indigo-700"),
    { key: "tset", label: "T Set Time", num: true, sort: (r) => row(r).tset, xl: (r) => r2(row(r).tset), render: (r) => h("span", { className: "font-semibold text-orange-600" }, row(r).tset ? fmt(row(r).tset, 2) : "-") },
    S("gt", "GSD Total SAM", (m) => m.gsd.tot, "text-blue-700"), S("pt", "Production Total SAM", (m) => m.prod.tot, "text-emerald-700"), S("tt", "Target Total SAM", (m) => m.target.tot, "text-indigo-700", true), S("qs", "Quote Sewing SAM", (m) => m.quote.sew, "text-violet-700"), S("qt", "Quote Total SAM", (m) => m.quote.tot, "text-violet-700"),
    { key: "tq", label: "Target quantity", num: true, off: true, sort: (r) => row(r).qty, xl: (r) => row(r).qty, render: (r) => row(r).qty.toLocaleString() }, { key: "po", label: "PO", raw: true, off: true, sort: (r) => r.po }, { key: "colors", label: "Colorways", num: true, off: true, sort: (r) => r.colors }];
};

const StyleList = () => {
  usePaPageContext({ page: "Product Development" });
  const navigate = useNavigate(), lang = useLang();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const [q, setQ] = useState(""), [buyers, setBuyers] = useState([]), [sts, setSts] = useState([]), [add, setAdd] = useState(false), [del, setDel] = useState(null);
  const rows = st.styles.filter((s) => (!q || [s.inv, s.buyer, s.bsn, s.fsn, s.po, s.garment].join(" ").toLowerCase().includes(q.trim().toLowerCase())) && (!buyers.length || buyers.includes(s.buyer)) && (!sts.length || sts.includes(s.status)));
  // the style sheet of the picked style shows under the list (click a row to switch; double-click for the full sheet)
  const [selId, setSelId] = useState(null);
  const cur = rows.find((r) => r.id === selId) || rows[0];
  const open = (s) => navigate(CE + "/product-development/" + s.id), ob = (s) => st.breakdowns.find((b) => b.style === s.fsn);
  const figs = new Map(st.styles.map((s) => [s.id, sheetOf(s, lastOps(s))]));
  const copy = (s) => { const fsn = nextStyle(st.styles); addStyle({ ...s, fsn, po: "", bsn: s.bsn + " copy" }, lastOps(s).map((o) => ({ ...o }))); setSelId(fsn); toast("Style " + fsn + " added (demo)"); };
  const cols = [...listCols((r) => figs.get(r.id), { key: "act", label: "Action", fixed: true, noOut: true, render: (r) => h(RowMenu, { items: [["Open style sheet", () => open(r), null, ExternalLink], ["Copy", () => copy(r), null, Copy], ["Delete", () => (ob(r) && st.breakdowns.length < 2 ? toast("Keep at least one approved style") : setDel(r)), "red", Trash2]] }) }),
    { key: "v", label: "Operations", sort: (r) => lastOps(r).length, xl: (r) => lastOps(r).length, render: (r) => h("span", { "data-no-i18n": true }, "v" + r.versions[r.versions.length - 1].v + " · " + lastOps(r).length) },
    { key: "status", label: "Status", sort: (r) => r.status, render: (r) => h(Chip, { tone: STATUS_TONE[r.status] }, r.status) }];
  const [on, viewBtn] = useView("styles", cols);
  return h(Shell, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development" },
    toastNode, h(FlowTabs, { now: "product-development/operation-list", tabs: TABS.pd }),
    h(YmHead, { icon: Layers, title: "Operation List", sub: "Click a style to see its sheet below. Double-click to open its operations.", right: [h(OutBtns, { key: "o", name: "operation-list", title: "Operation List", cols: on, rows, lang, toast }), h(Tool, { key: "n", icon: PlusCircle, tone: "black", onClick: () => setAdd(true) }, "New Style")] }),
    h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h(SearchBox, { value: q, onChange: setQ, placeholder: "Filter by invoice, buyer, style…" }),
      h(PickFilter, { icon: Building2, label: "Buyer Brand", raw: true, options: [...new Set(st.styles.map((s) => s.buyer))], value: buyers, onChange: setBuyers, count: (b) => st.styles.filter((s) => s.buyer === b).length }),
      h(PickFilter, { icon: CircleDot, label: "Status", options: ["Development", "Sampling", "Approved"], value: sts, onChange: setSts, count: (b) => st.styles.filter((s) => s.status === b).length }),
      h(Reset, { on: !!(q || buyers.length || sts.length), onClick: () => { setQ(""); setBuyers([]); setSts([]); } }), h("span", { className: "ml-auto" }, viewBtn)),
    h(YmTable, { cols: on, rows, total: st.styles.length, onRow: (r) => setSelId(r.id), onOpen: open, picked: (r) => cur && r.id === cur.id, empty: "No style matches these filters." }),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "T Set Time = learning curve factor × GSD sewing SAM. Approving a style's operations creates its Operation Breakdown. Training demo — TEST FACTORY CO LTD; buyers and styles are invented."),
    cur && h("div", { className: "mt-4" },
      h("div", { className: "flex flex-wrap items-center gap-2 mb-2" },
        h("b", { className: "text-[15px] text-gray-900" }, "Style sheet · " + cur.fsn + " · " + cur.garment),
        h(Chip, { tone: STATUS_TONE[cur.status] }, cur.status),
        h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: () => window.print() }, "Print / PDF"), h(Btn, { tone: "blue", onClick: () => open(cur) }, "Open style · operations →"))),
      h(StyleSheet, { key: cur.id + (cur.opers || ""), s: cur, ops: lastOps(cur) })),
    add && h(StyleForm, { fsn: nextStyle(st.styles), taken: st.styles.map((s) => s.fsn), onClose: () => setAdd(false), onSave: (s) => { addStyle(s); setSelId(s.fsn); setAdd(false); toast("Style " + s.fsn + " added (demo)"); } }),
    h(Modal, { open: !!del, onClose: () => setDel(null), title: "Delete style" }, del && h("div", { className: "text-[13px]" }, h("p", null, h("b", { "data-no-i18n": true }, del.fsn + " · " + del.inv)), h("p", { className: "mt-1" }, "Its operation versions and its Operation Breakdown go with it. A line that already sews it keeps its Machine Layout."),
      h("div", { className: "mt-4 flex justify-end gap-2" }, h(Btn, { onClick: () => setDel(null) }, "Cancel"), h(Btn, { tone: "red", onClick: () => { setStore((x) => ({ ...x, styles: x.styles.filter((s) => s.id !== del.id), breakdowns: x.breakdowns.filter((b) => b.style !== del.fsn) })); setDel(null); toast("Deleted from the demo list"); } }, "Delete")))));
};

const StyleForm = ({ fsn, taken, onClose, onSave }) => {
  const [f, setF] = useState({ buyer: "", bsn: "", fsn, po: "", qty: "", colors: 1, garment: "", fabric: "", comp: "", weight: "", sizes: "", notes: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e && e.target ? e.target.value : e }));
  const L = (label, req, node) => h("label", { className: "block text-[12px]" }, h("div", { className: "mb-0.5 font-semibold text-gray-700" }, label, req && h("span", { className: "text-red-500" }, " *")), node);
  const sec = (t) => h("div", { className: "text-[10.5px] font-bold uppercase tracking-wide text-gray-500 border-b border-gray-100 pb-1 mt-1" }, t);
  return h(Modal, { open: true, onClose, title: "+ Add New Style", width: 520 },
    h("div", { className: "space-y-2.5" }, sec("Core info"),
      h("div", { className: "grid grid-cols-2 gap-3" }, L("Buyer Brand", true, h(Input, { value: f.buyer, onChange: set("buyer"), placeholder: "e.g. ALPHA SPORT" })), L("Buyer Style No.", true, h(Input, { value: f.bsn, onChange: set("bsn"), placeholder: "e.g. STY-001" })),
        L("Factory Style No.", false, h(Input, { value: f.fsn, onChange: set("fsn") })), L("Order / PO No.", false, h(Input, { value: f.po, onChange: set("po"), placeholder: "e.g. PO-88421" })),
        L("Order Quantity", true, h(Input, { type: "number", value: f.qty, onChange: set("qty"), placeholder: "Total pieces" })), L("No. of Colorways", false, h(Input, { type: "number", value: f.colors, onChange: set("colors") }))),
      sec("Garment details"),
      h("div", { className: "grid grid-cols-2 gap-3" }, L("Garment Type", false, h(Select, { value: f.garment, onChange: set("garment"), className: "w-full", options: [{ value: "", label: "Select" }, ...GT] })), L("Fabric Type", false, h(Select, { value: f.fabric, onChange: set("fabric"), className: "w-full", options: [{ value: "", label: "Select" }, ...FT] })),
        L("Fabric Composition", false, h(Input, { value: f.comp, onChange: set("comp"), placeholder: "e.g. 100% Cotton" })), L("Fabric Weight", false, h(Input, { value: f.weight, onChange: set("weight"), placeholder: "e.g. 180 GSM" }))),
      L("Size Range", false, h(Input, { value: f.sizes, onChange: set("sizes"), placeholder: "e.g. XS-XXL or S, M, L, XL" })),
      sec("Notes"), L("PD Details", false, h("textarea", { value: f.notes, onChange: set("notes"), rows: 2, placeholder: "Construction notes, stitch requirements…", className: "w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-[13px]" })),
      taken.includes(f.fsn.trim()) && h("p", { className: "text-[12px] text-red-600" }, "This style number is already used."),
      h("div", { className: "flex justify-end gap-2 pt-1" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { disabled: !f.buyer || !f.bsn || !f.qty || !f.fsn.trim() || taken.includes(f.fsn.trim()), onClick: () => onSave({ ...f, fsn: f.fsn.trim(), qty: Number(f.qty), colors: Number(f.colors) || 1, garment: f.garment || "Other", fabric: f.fabric || "Knit" }), className: "rounded-md bg-blue-600 px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-40" }, "Save Style"))));
};

const StyleDetail = ({ id }) => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const s = st.styles.find((x) => x.id === id) || st.styles[0];
  usePaPageContext({ page: "Product Development", section: s.id });
  const [vi, setVi] = useState(s.versions.length - 1);
  const [box, setBox] = useState(null);
  const ver = s.versions[Math.min(vi, s.versions.length - 1)];
  const editable = ver.status === "Draft";
  const upd = (fn) => setStore((x) => ({ ...x, styles: x.styles.map((y) => (y.id === s.id ? fn(y) : y)) }));
  const setOps = (ops) => upd((y) => ({ ...y, versions: y.versions.map((v) => (v.v === ver.v ? { ...v, ops: ops.map((o, i) => ({ ...o, seq: i + 1 })) } : v)) }));
  const approve = () => { const nv = { ...ver, status: "Approved", by: IE_TEAM[0], date: today() };
    setStore((x) => ({ styles: x.styles.map((y) => (y.id === s.id ? { ...y, status: "Approved", versions: y.versions.map((v) => (v.v === ver.v ? nv : v.status === "Approved" ? { ...v, status: "Superseded" } : v)) } : y)), breakdowns: [mkBreakdown(s, nv), ...x.breakdowns.filter((b) => b.style !== s.fsn)] }));
    toast("Version " + ver.v + " approved — Operation Breakdown created"); };
  const newVer = () => { upd((y) => ({ ...y, versions: [...y.versions, { v: y.versions.length + 1, by: IE_TEAM[0], date: today(), status: "Draft", ops: ver.ops.map((o) => ({ ...o })) }] })); setVi(s.versions.length); };
  // Reference: take the operations of another style into this one (into its draft, or into a new version)
  const reference = (from) => { const ops = lastOps(from).map((o, i) => ({ ...o, seq: i + 1 }));
    if (editable) setOps(ops); else { upd((y) => ({ ...y, versions: [...y.versions, { v: y.versions.length + 1, by: IE_TEAM[0], date: today(), status: "Draft", ops }] })); setVi(s.versions.length); }
    setBox(null); toast("Operations taken from " + from.fsn); };
  return h(Shell, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development" },
    toastNode, h(FlowTabs, { now: "product-development/operation-list", tabs: TABS.pd }),
    h("div", { className: "text-[11.5px] text-gray-500" }, h("a", { onClick: () => navigate(CE + "/product-development/operation-list"), className: "cursor-pointer hover:underline" }, "Operation List"), h("span", { "data-no-i18n": true }, " › " + s.inv)),
    h("div", { className: "mb-3 mt-1 flex flex-wrap items-center gap-2" }, h("h1", { className: "text-[20px] font-extrabold" }, h("span", { "data-no-i18n": true }, s.fsn), " · ", h("span", null, s.garment)), h(Chip, { tone: STATUS_TONE[s.status] }, s.status), h("span", { className: "text-[12px] text-gray-500" }, [s.fabric, s.comp, s.weight, s.sizes].filter(Boolean).join(" · "))),
    h(SheetHead, { key: s.id, s, ops: ver.ops, onSave: (p) => { upd((y) => ({ ...y, ...p })); setStore((x) => ({ ...x, breakdowns: x.breakdowns.map((y) => (y.style === s.fsn ? { ...y, buyer: p.buyer, bsn: p.bsn, qty: p.qty } : y)) })); toast("Style sheet saved (demo)"); }, onNew: () => setBox("new"), onRef: () => setBox("ref") }),
    h("div", { className: "mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("b", { className: "text-[13px]" }, "Operation versions"),
      s.versions.map((v, i) => h("button", { key: v.v, onClick: () => setVi(i), className: "rounded-md border px-2 py-1 text-[11.5px] font-semibold " + (v === ver ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200") }, "v" + v.v + " · " + v.status)), h(Btn, { small: true, onClick: newVer }, "+ New version"), h("span", { "data-no-i18n": true, className: "text-[11.5px] text-gray-500" }, ver.by + " · " + ver.date),
      h("span", { className: "ml-auto flex flex-wrap items-center gap-2" }, editable ? [h(Btn, { key: "a", onClick: () => setBox("ops") }, "+ Add from Operation Master"), h(Btn, { key: "v", tone: "green", disabled: !ver.ops.length, onClick: approve }, "✓ Approve version " + ver.v)] : h("span", { className: "text-[12px] text-gray-500" }, ver.status === "Approved" ? "Approved. Make a new version to change it." : "Superseded by a later version."))),
    h(OpsTable, { s, ops: ver.ops, toast, file: "operation-list-" + s.inv, title: "Operation List", onRemove: editable ? (seq) => setOps(ver.ops.filter((o) => o.seq !== seq)) : null }),
    s.notes && h("p", { className: "mt-2 text-[12px] text-gray-600" }, h("b", null, "PD Details"), " · " + s.notes),
    h("div", { className: "mt-4" }, h(StyleSheet, { key: s.id + (s.opers || ""), s, ops: ver.ops })),
    box === "ops" && h(PickOps, { used: ver.ops.map((o) => o.code), onClose: () => setBox(null), onAdd: (codes) => { setOps([...ver.ops, ...codes.map((c, i) => opRow(c, ver.ops.length + i, s.fsn))]); setBox(null); toast("Operations added: " + codes.length); } }),
    box === "new" && h(StyleForm, { fsn: nextStyle(st.styles), taken: st.styles.map((x) => x.fsn), onClose: () => setBox(null), onSave: (n) => { addStyle(n); setBox(null); setVi(0); navigate(CE + "/product-development/" + n.fsn); } }),
    h(Modal, { open: box === "ref", onClose: () => setBox(null), title: "Operation List Reference", width: 620 }, h("p", { className: "mb-2 text-[12.5px] text-gray-600" }, editable ? "Pick a style: its operations replace the ones in this draft." : "Pick a style: its operations go into a new draft version of this style."),
      h("div", { className: "max-h-[50vh] divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200" }, st.styles.filter((x) => x.id !== s.id && lastOps(x).length).map((x) => { const m = sheetOf(x, lastOps(x)); return h("button", { key: x.id, type: "button", onClick: () => reference(x), className: "flex w-full flex-wrap items-center gap-2.5 px-3 py-2 text-left text-[12.5px] hover:bg-blue-50" }, h(Pill, { raw: true, mono: true }, x.inv), h("b", { "data-no-i18n": true }, x.fsn), h("span", { className: "flex-1 text-gray-600" }, x.garment), h("span", null, lastOps(x).length + " operations"), min(m.gsd.tot, "text-blue-700")); })),
      h("div", { className: "mt-4 flex justify-end" }, h(Btn, { onClick: () => setBox(null) }, "Cancel"))));
};

// ===================================================================================================
// OPERATION BREAKDOWN — "Production Operations"
export const OperationBreakdownV2 = () => { const { id } = useParams(); return !id ? h(FlowPage, { view: StageSteps, page: "Operation Breakdown" }) : id === "list" ? h(BreakdownList) : h(BreakdownDetail, { id }); };

const styleOf = (st, b) => st.styles.find((s) => s.fsn === b.style) || { fsn: b.style, buyer: b.buyer, bsn: b.bsn, garment: b.garment, qty: b.qty };
const BreakdownList = () => {
  usePaPageContext({ page: "Operation Breakdown" });
  const navigate = useNavigate(), lang = useLang();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const [q, setQ] = useState(""), [gar, setGar] = useState([]);
  const all = st.breakdowns.map((b) => { const s = styleOf(st, b); return { ...b, inv: s.inv, m: sheetOf(s, b.ops) }; });
  const rows = all.filter((b) => (!q || [b.id, b.inv, b.style, b.buyer, b.bsn, b.garment].join(" ").toLowerCase().includes(q.trim().toLowerCase())) && (!gar.length || gar.includes(b.garment)));
  const open = (b) => navigate(CE + "/operation-breakdown/" + b.id), S = (key, label, get, tone) => ({ key, label, num: true, sort: (r) => get(r.m), xl: (r) => r2(get(r.m)), render: (r) => min(get(r.m), tone) });
  const cols = [{ key: "act", label: "Action", fixed: true, noOut: true, render: (r) => h(RowMenu, { items: [["Open", () => open(r), null, ExternalLink]] }) },
    { key: "inv", label: "Invoice No.", raw: true, sort: (r) => r.inv, render: (r) => h(Pill, { raw: true, mono: true }, r.inv) }, { key: "style", label: "Style no.", raw: true, sort: (r) => r.style, render: (r) => h("button", { type: "button", "data-no-i18n": true, onClick: () => open(r), className: "font-bold text-blue-700 hover:underline" }, r.style) }, { key: "buyer", label: "Buyer Brand", raw: true, sort: (r) => r.buyer }, { key: "bsn", label: "Buyer style", raw: true, sort: (r) => r.bsn }, { key: "garment", label: "Garment", sort: (r) => r.garment },
    { key: "qty", label: "Order Qty", num: true, sort: (r) => r.qty, render: (r) => h("span", null, h("b", null, r.qty.toLocaleString()), h("span", { className: "ml-1 text-[10.5px] text-gray-400" }, "pcs")) }, { key: "version", label: "Version", sort: (r) => r.version, xl: (r) => "v" + r.version, render: (r) => h(Chip, { tone: "green" }, "v" + r.version + " approved") },
    { key: "n", label: "Operations", num: true, sort: (r) => r.ops.length, xl: (r) => r.ops.length, render: (r) => r.ops.length }, { key: "mcs", label: "Machine types", num: true, sort: (r) => new Set(r.ops.map((o) => o.mc)).size, xl: (r) => new Set(r.ops.map((o) => o.mc)).size, render: (r) => new Set(r.ops.map((o) => o.mc)).size },
    S("gs", "GSD Sewing SAM", (m) => m.gsd.sew, "text-blue-700"), S("gt", "GSD Total SAM", (m) => m.gsd.tot, "text-blue-700"), S("pt", "Production Total SAM", (m) => m.prod.tot, "text-emerald-700"), S("tt", "Target Total SAM", (m) => m.target.tot, "text-indigo-700"),
    { key: "approvedBy", label: "Approved by", raw: true, sort: (r) => r.approvedBy }, { key: "date", label: "Date", raw: true, sort: (r) => r.date }];
  const [on, viewBtn] = useView("breakdowns", cols);
  return h(Shell, { km: "ប្រតិបត្តិការផលិតកម្ម", title: "Production Operations" }, toastNode, h(FlowTabs, { now: "operation-breakdown/list", tabs: TABS.ob }),
    h(YmHead, { icon: ClipboardList, title: "Operation Breakdown", sub: "The approved operations of each style.", right: h(OutBtns, { name: "operation-breakdown", title: "Operation Breakdown", cols: on, rows, lang, toast }) }),
    h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h(SearchBox, { value: q, onChange: setQ, placeholder: "Filter by invoice, buyer, style…" }), h(PickFilter, { icon: Shirt, label: "Garment", options: [...new Set(all.map((b) => b.garment))], value: gar, onChange: setGar, count: (g) => all.filter((b) => b.garment === g).length }), h(Reset, { on: !!(q || gar.length), onClick: () => { setQ(""); setGar([]); } }), h("span", { className: "ml-auto" }, viewBtn)),
    h(YmTable, { cols: on, rows, total: all.length, onOpen: open, empty: "No style matches these filters." }),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "A breakdown is made automatically when a Product Development operation version is approved."));
};

const BreakdownDetail = ({ id }) => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const b = st.breakdowns.find((x) => x.id === id) || st.breakdowns[0];
  usePaPageContext({ page: "Operation Breakdown", section: b.id });
  const s = styleOf(st, b);
  const bars = (title, list, color) => h(Card, { title }, list.map(([m, v]) => h("div", { key: m, className: "mb-2 text-[12px]" }, h("div", { className: "flex justify-between gap-2" }, h("span", { className: "truncate" }, m), h("b", null, fmt(v, 2) + " min")), h("div", { className: "h-2 rounded bg-gray-100" }, h("div", { className: "h-full rounded " + color, style: { width: (v / Math.max(...list.map((x) => x[1]))) * 100 + "%" } })))));
  const by = (k) => Object.entries(b.ops.reduce((a, o) => ({ ...a, [o[k]]: (a[o[k]] || 0) + o.smv }), {})).sort((x, y) => y[1] - x[1]);
  return h(Shell, { km: "ការបំបែកប្រតិបត្តិការ", title: "Operation Breakdown" }, toastNode, h(FlowTabs, { now: "operation-breakdown/list", tabs: TABS.ob }),
    h("div", { className: "text-[11.5px] text-gray-500" }, h("a", { onClick: () => navigate(CE + "/operation-breakdown/list"), className: "cursor-pointer hover:underline" }, "Operation Breakdown"), h("span", { "data-no-i18n": true }, " › " + b.id)),
    h("div", { className: "mb-3 mt-1 flex flex-wrap items-center gap-2" }, h("h1", { className: "text-[20px] font-extrabold" }, h("span", { "data-no-i18n": true }, b.style), " · ", h("span", null, b.garment)), h(Chip, { tone: "green" }, "v" + b.version + " approved"), h("span", { "data-no-i18n": true, className: "text-[12px] text-gray-500" }, b.approvedBy + " · " + b.date)),
    h(SheetHead, { key: b.id, s, ops: b.ops }),
    h(OpsTable, { s, ops: b.ops, toast, file: "operation-breakdown-" + b.style, title: "Operation Breakdown" }),
    h("div", { className: "mt-3 grid gap-3 md:grid-cols-2" }, bars("SMV by section", by("section"), "bg-pink-500"), bars("SMV by machine", by("machine"), "bg-emerald-500")));
};

// ===================================================================================================
// LINE BALANCING
export const balance = (ops, takt) => {
  const st = []; let cur = null;
  ops.forEach((o) => {
    if (o.smv > takt * 1.25) { const n = Math.max(1, Math.round(o.smv / takt)); for (let i = 0; i < n; i++) st.push({ ops: [o.code + (n > 1 ? " (" + (i + 1) + "/" + n + ")" : "")], names: [o.op], seqs: [o.seq], mc: o.machine, load: o.smv / n }); cur = null; return; }
    if (cur && cur.mc === o.machine && cur.load + o.smv <= takt * 1.12) { cur.ops.push(o.code); cur.names.push(o.op); cur.seqs.push(o.seq); cur.load += o.smv; return; }
    cur = { ops: [o.code], names: [o.op], seqs: [o.seq], mc: o.machine, load: o.smv }; st.push(cur);
  });
  return st.map((s, i) => ({ ...s, n: i + 1, worker: OPERATORS[i % OPERATORS.length] + (i >= OPERATORS.length ? " B" : "") }));
};

/** What the line can really make: its slowest station sets the pace. With fewer people than stations, the people's own
 *  minutes can be the smaller limit (short = true). full = pieces an hour at 100 %. */
export const lineTarget = (stations, mins, eff, operators) => {
  const slow = stations.reduce((a, s) => (s.load > a.load ? s : a), stations[0]), total = stations.reduce((a, s) => a + s.load, 0);
  const people = operators / total, station = 1 / slow.load, rate = Math.min(people, station); // pieces a minute at 100 %
  return { slow, short: people < station, full: 60 * rate, hour: 60 * rate * (eff / 100), day: Math.floor(mins * rate * (eff / 100) + 1e-6) };
};

// "Send to Machine Layout": onto the line that sews this style (opens there unsaved), or onto a new line
export const SendPlan = ({ b, stations: given, onClose }) => {
  const navigate = useNavigate(), [people, setPeople] = useState(28), stations = given || balance(b.ops, totalSmv(b.ops) / Math.max(1, people)); // from a garment: shared out over the people of the line
  const lines = getLayout().lines.filter((l) => l.sheet), same = lines.filter((l) => l.style === b.style);
  const plan = { from: given ? "" : "Plan from Garment Analysis", style: b.style, garment: b.garment, bsn: b.bsn, by: b.approvedBy, qty: b.qty, ieSam: samOf(styleOf(getStore(), b), totalSmv(b.ops)).target, ops: b.ops, stations: stations.map((s) => ({ seqs: s.seqs })) };
  const open = (id, p) => { sendPlan(id, p); navigate(CE + "/machine-layout/" + id + "/sheet"); };
  const fresh = () => { const id = Math.max(...lines.map((l) => l.id)) + 1; putLayout((x) => ({ ...x, lines: [...x.lines, lineFromPlan(plan, id)] })); open(id, { ...plan, made: true }); };
  const pick = (key, onClick, title, sub) => h("button", { key, onClick, className: "block w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-left hover:border-blue-400 hover:bg-blue-50" }, h("div", { className: "text-[13px] font-bold text-gray-900" }, title), h("div", { className: "text-[12px] text-gray-600" }, sub));
  return h(Modal, { open: true, onClose, title: "Send to Machine Layout", width: 480 },
    h("p", { className: "mb-3 text-[12.5px] text-gray-600" }, h("b", { "data-no-i18n": true }, b.style), " · ", h("span", null, b.garment), " · ", h("span", null, stations.length + " stations")),
    !given && h("label", { className: "mb-3 flex items-center gap-2 text-[12.5px] font-semibold text-gray-700" }, h("span", null, "People on the line"), h(Input, { type: "number", min: 5, max: 80, value: people, "aria-label": "People on the line", onChange: (e) => setPeople(Math.min(80, Number(e.target.value) || 0)), className: "!w-20" }), h("span", { className: "font-normal text-gray-500" }, "Only the operations of the sewing line go to the layout.")),
    h("div", { className: "space-y-2" }, same.map((l) => pick(l.id, () => open(l.id, plan), [h("span", { key: 1 }, l.name), h("span", { key: 2, "data-no-i18n": true }, " · " + l.sheet.invoice)], "This line has this style. Its machines and workers stay where they fit; nothing changes until you press Save there.")),
      pick("new", fresh, "New line", "Makes a new layout sheet with this plan. Machines and workers are chosen next.")),
    h("div", { className: "mt-4 flex justify-end" }, h(Btn, { onClick: onClose }, "Cancel")));
};

export const LineBalancing = () => { const { id } = useParams(); return id ? h(DayBalance, { id }) : h(FlowPage, { view: TargetLine, page: "Line Balancing" }); };
const DayBalance = ({ id }) => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const b = st.breakdowns.find((x) => x.id === id) || st.breakdowns.find((x) => x.style === flowNow().style) || st.breakdowns[0];
  const [ops, setOps] = useState(28), [mins, setMins] = useState(480), [eff, setEff] = useState(85), [send, setSend] = useState(false);
  usePaPageContext({ page: "Line Balancing", section: b ? b.id : "", operators: ops, minutes: mins, eff });
  if (!b) return h(Shell, { title: "Line Balancing" }, h("div", { className: "text-[13px]" }, "Approve a Product Development version first."));
  const t = totalSmv(b.ops);
  const even = Math.floor((ops * mins * (eff / 100)) / t); // only if every station had the same work
  const taktSmv = t / ops; // SMV each operator station should carry
  const stations = balance(b.ops, taktSmv);
  const goal = lineTarget(stations, mins, eff, ops), maxLoad = goal.slow.load;
  const bal = (t / (stations.length * maxLoad)) * 100;
  const W = 640, H = 200, P = 34, bw = (W - P - 10) / stations.length;
  // try every crew size near the current one; keep the best balance efficiency (ties → fewer operators)
  const autoBalance = () => {
    let best = null;
    for (let n = Math.max(8, ops - 8); n <= ops + 8; n++) { const sts = balance(b.ops, t / n), mx = Math.max(...sts.map((x) => x.load)), e = (t / (sts.length * mx)) * 100; if (!best || e > best.e + 0.05) best = { n, e, out: lineTarget(sts, mins, eff, n).day }; }
    setOps(best.n); toast("Auto balance: " + best.n + " operators → balance " + best.e.toFixed(1) + "% · " + best.out.toLocaleString() + " pcs/day (was " + bal.toFixed(1) + "%)");
  };
  const y = (v) => H - 22 - (v / (Math.max(maxLoad, taktSmv) * 1.15)) * (H - 34);
  return h(Shell, { km: "តុល្យភាពខ្សែផលិតកម្ម", title: "Line Balancing", wide: true },
    toastNode, h(FlowTabs, { now: "line-balancing/day", tabs: TABS.lb }), send && h(SendPlan, { b, stations, onClose: () => setSend(false) }),
    h("div", { className: "max-w-none mx-auto" },
      h("div", { className: "flex flex-wrap items-end gap-3 mb-3" },
        h("label", { className: "text-[12px]" }, h("div", { className: "font-semibold text-gray-600" }, "Operation breakdown"), h(Select, { value: b.id, onChange: (v) => navigate(CE + "/line-balancing/" + v), options: st.breakdowns.map((x) => ({ value: x.id, label: x.style + " · " + x.garment + " (v" + x.version + ")" })) })),
        [["Operators", ops, setOps], ["Working minutes / day", mins, setMins], ["Target efficiency %", eff, setEff]].map(([l, v, set]) => h("label", { key: l, className: "text-[12px] w-36" }, h("div", { className: "font-semibold text-gray-600" }, l), h(Input, { type: "number", value: v, onChange: (e) => set(Math.max(1, Number(e.target.value) || 1)) }))),
        h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: autoBalance }, "⚡ Auto balance"), h(Btn, { tone: "blue", onClick: () => setSend(true) }, "Send to Machine Layout →"))),
      h("div", { className: "grid grid-cols-2 md:grid-cols-6 gap-2 mb-3" }, [["Total SMV", fmt(t, 3)], ["Target / day", goal.day.toLocaleString() + " pcs", goal.short ? ["Too few operators for the stations"] : ["Slowest station", ": S" + goal.slow.n], goal.short], ["Target / hour", fmt(goal.hour, 0) + " pcs", [fmt(goal.full, 0) + " pcs / hour at 100%"]], ["Takt SMV / station", fmt(taktSmv, 3)], ["Stations", stations.length, [ops + " operators"], stations.length > ops], ["Balance efficiency", fmt(bal, 1) + "%", [even.toLocaleString() + " pcs / day if every station were equal"]]].map(([l, v, sub, warn]) =>
        h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("div", { className: "text-[10px] font-semibold uppercase text-gray-500" }, l), h("div", { className: "text-[18px] font-bold " + (l === "Balance efficiency" ? (bal >= 85 ? "text-emerald-600" : "text-amber-600") : "") }, v), sub && h("div", { className: "text-[10.5px] leading-tight " + (warn ? "font-semibold text-red-600" : "text-gray-500") }, h("span", null, sub[0]), sub[1])))),
      h(Card, { title: "Station load vs takt", sub: "Each bar is one operator station; the red line is takt. Bars above the line are bottlenecks.", className: "mb-3" },
        h("div", { className: "overflow-x-auto" }, h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full min-w-[520px]" },
          stations.map((s, i) => { const over = s.load > taktSmv * 1.02; return h("g", { key: i }, h("rect", { x: P + i * bw + 2, y: y(s.load), width: bw - 4, height: H - 22 - y(s.load), rx: 2, fill: over ? "#f59e0b" : "#10b981" }, h("title", null, "S" + s.n + " " + s.worker + " · " + s.ops.join(", ") + " · " + fmt(s.load, 3))), h("text", { x: P + i * bw + bw / 2, y: H - 8, fontSize: 8, textAnchor: "middle", fill: "#6b7280" }, s.n)); }),
          h("line", { x1: P, x2: W - 10, y1: y(taktSmv), y2: y(taktSmv), stroke: "#ef4444", strokeDasharray: "5 3", strokeWidth: 1.5 }), h("text", { x: W - 12, y: y(taktSmv) - 4, fontSize: 9, textAnchor: "end", fill: "#ef4444" }, "takt " + fmt(taktSmv, 3)),
          h("text", { x: 4, y: 14, fontSize: 9, fill: "#6b7280" }, "SMV")))),
      h(Card, { pad: false }, h(Table, { dense: true, rows: stations, cols: [
        { key: "n", label: "Station" }, { key: "worker", label: "Operator" }, { key: "ops", label: "Operations", render: (r) => h("div", null, h("span", { className: "font-mono text-[11px] text-blue-700" }, r.ops.join(" + ")), h("div", { className: "text-[11px] text-gray-500" }, [...new Set(r.names)].join(", "))) },
        { key: "mc", label: "Machine" }, { key: "load", label: "Load SMV", right: true, render: (r) => fmt(r.load, 3) },
        { key: "pct", label: "% of takt", right: true, render: (r) => { const p = (r.load / taktSmv) * 100; return h("span", { className: "font-semibold " + (p > 102 ? "text-amber-600" : p < 70 ? "text-sky-600" : "text-emerald-600") }, fmt(p, 0) + "%"); } },
        { key: "out", label: "Pcs/h", right: true, render: (r) => fmt(60 / r.load * (eff / 100), 0) },
      ] })),
      h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Target/day = minutes × efficiency ÷ the slowest station's SMV. Takt = total SMV ÷ operators. Balance efficiency = total SMV ÷ (stations × heaviest station). Training demo data.")));
};
