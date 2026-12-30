// CE v2 · Production — Product Development (styles → operation versions → approve), Operation Breakdown
// ("Production Operations", made from an approved version) and Line Balancing (takt, stations, load chart),
// following the CE Dashboard V2 screens. The three share one in-tab store, so approving a version in
// Product Development makes its breakdown, and the breakdown feeds Line Balancing — as in the real flow.
// Training demo: TEST FACTORY CO LTD, invented buyers and styles; nothing is stored.
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search } from "lucide-react";
import { usePaPageContext } from "../../chatbot/page-context";
import { h, Shell, Chip, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, OPERATORS, IE_TEAM, rnd, fmt, daysAgo, today } from "./kit";
import { StyleSheet, samOf, SecChip } from "./Present";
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
const opRow = (code, i, seed) => { const o = byCode(code); return { seq: i + 1, code, op: o.op, part: o.part, machine: o.machine, mc: o.mc, smv: +(o.smv * rnd(seed + code, 0.94, 1.06)).toFixed(3), section: section(o) }; };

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
  return { id: fsn, fsn, buyer: BUYERS[b], bsn, po: "PO-2026-" + String(140 + i * 7).padStart(4, "0"), qty, colors, garment, fabric, comp, weight, sizes, status, versions,
    notes: ["Cover-stitch hems 2.5 cm, neck rib 1x1.", "3-button placket, flat-knit collar.", "Kangaroo pocket, lined hood, rib cuffs.", "Elastic waistband with drawcord, side pockets.", "Flatlock seams throughout, gusset.", "Zip front, sleeve tabs."][i], created: daysAgo(40 - i * 4) };
});

// one store for the three screens (lives while the tab is open)
let STORE = null;
const subs = new Set();
const getStore = () => { if (!STORE) { const styles = seedStyles(); STORE = { styles, breakdowns: styles.filter((s) => s.status === "Approved").map((s) => mkBreakdown(s, s.versions[s.versions.length - 1])) }; } return STORE; };
const setStore = (fn) => { STORE = fn(getStore()); subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const ceProd = () => getStore();
export { totalSmv as ceTotalSmv };
const useStore = () => { const [, set] = useState(0); useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return getStore(); };
function mkBreakdown(s, ver) { return { id: "OB-" + s.fsn + "-V" + ver.v, style: s.fsn, buyer: s.buyer, bsn: s.bsn, garment: s.garment, qty: s.qty, version: ver.v, approvedBy: ver.by, date: ver.date, ops: ver.ops.map((o) => ({ ...o })) }; }
const totalSmv = (ops) => ops.reduce((a, o) => a + o.smv, 0);
const STATUS_TONE = { Approved: "green", Sampling: "amber", Development: "blue", Draft: "gray", Superseded: "gray" };

// ===================================================================================================
// PRODUCT DEVELOPMENT
export const ProductDevelopment = () => { const { id } = useParams(); return id ? h(StyleDetail, { id }) : h(StyleList); };

const StyleList = () => {
  usePaPageContext({ page: "Product Development" });
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const [q, setQ] = useState(""), [qq, setQq] = useState("");
  const [add, setAdd] = useState(false);
  const rows = st.styles.filter((s) => !qq || (s.buyer + s.bsn + s.fsn + s.po).toLowerCase().includes(qq.toLowerCase()));
  // the style sheet of the picked style shows under the list (click a row to switch; Open for the full style)
  const [selId, setSelId] = useState(null);
  const cur = rows.find((r) => r.id === selId) || rows[0];
  const curOps = cur ? cur.versions[cur.versions.length - 1].ops : [];
  return h(Shell, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development" },
    toastNode,
    h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
      h("div", { className: "flex items-center rounded-lg border border-gray-300 bg-white pl-2 pr-1 py-0.5 w-full sm:w-auto" }, h(Search, { size: 14, className: "text-gray-400" }),
        h("input", { value: q, onChange: (e) => setQ(e.target.value), onKeyDown: (e) => e.key === "Enter" && setQq(q), placeholder: "Search buyer, style, PO number", className: "px-2 py-1 text-[13px] outline-none flex-1 sm:w-56" }),
        h("button", { onClick: () => setQq(q), className: "rounded-md bg-blue-600 px-2.5 py-1 text-[12px] font-semibold text-white" }, "Search")),
      h("span", { className: "ml-auto" }, h("button", { onClick: () => setAdd(true), className: "rounded-lg bg-blue-600 px-3 py-2 text-[12.5px] font-semibold text-white" }, "+ New Style"))),
    h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, [["Styles", st.styles.length], ["In development", st.styles.filter((s) => s.status === "Development").length], ["Sampling", st.styles.filter((s) => s.status === "Sampling").length], ["Approved → breakdown", st.styles.filter((s) => s.status === "Approved").length]].map(([l, v]) =>
      h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("div", { className: "text-[10.5px] font-semibold uppercase text-gray-500" }, l), h("div", { className: "text-[20px] font-bold" }, v)))),
    h(Card, { pad: false }, h(Table, { rows, onRow: (r) => setSelId(r.id), cols: [
      { key: "fsn", label: "Factory Style", render: (r) => h("b", { className: cur && r.id === cur.id ? "rounded bg-blue-600 px-1.5 py-0.5 text-white" : "text-blue-700" }, (cur && r.id === cur.id ? "▶ " : "") + r.fsn) }, { key: "buyer", label: "Buyer / Style No.", render: (r) => h("div", null, r.buyer, h("div", { className: "text-[11px] text-gray-500" }, r.bsn)) },
      { key: "po", label: "PO" }, { key: "garment", label: "Garment", render: (r) => h("div", null, r.garment, h("div", { className: "text-[11px] text-gray-500" }, r.fabric + " · " + r.weight)) },
      { key: "qty", label: "Qty", right: true, render: (r) => r.qty.toLocaleString() }, { key: "colors", label: "Colorways", right: true },
      { key: "v", label: "Op versions", render: (r) => { const last = r.versions[r.versions.length - 1]; return h("span", { className: "text-[12px]" }, "v" + last.v + " · " + last.ops.length + " ops"); } },
      { key: "gsd", label: "GSD SAM", right: true, render: (r) => { const t = totalSmv(r.versions[r.versions.length - 1].ops); return t ? h("b", { className: "text-blue-700" }, fmt(t, 2)) : "—"; } },
      { key: "tg", label: "Target SAM", right: true, render: (r) => { const t = totalSmv(r.versions[r.versions.length - 1].ops); return t ? fmt(samOf(r, t).target, 2) : "—"; } },
      { key: "qu", label: "Quote SAM", right: true, render: (r) => { const t = totalSmv(r.versions[r.versions.length - 1].ops); return t ? fmt(samOf(r, t).quote, 2) : "—"; } },
      { key: "status", label: "Status", render: (r) => h(Chip, { tone: STATUS_TONE[r.status] }, r.status) },
    ] })),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; buyers and styles are invented. Approving an operation version creates its Operation Breakdown."),
    cur && h("div", { className: "mt-4" },
      h("div", { className: "flex flex-wrap items-center gap-2 mb-2" },
        h("b", { className: "text-[15px] text-gray-900" }, "Style sheet · " + cur.fsn + " · " + cur.garment),
        h(Chip, { tone: STATUS_TONE[cur.status] }, cur.status),
        h("span", { className: "text-[11.5px] text-gray-500" }, "Click a style above to switch"),
        h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: () => window.print() }, "Print / PDF"),
          h(Btn, { tone: "blue", onClick: () => navigate(CE + "/product-development/" + cur.id) }, "Open style · operations →"))),
      h(StyleSheet, { s: cur, ops: curOps })),
    add && h(StyleForm, { onClose: () => setAdd(false), onSave: (s) => { setStore((x) => ({ ...x, styles: [{ ...s, id: s.fsn, status: "Development", created: today(), versions: [{ v: 1, by: IE_TEAM[0], date: today(), status: "Draft", ops: [] }] }, ...x.styles] })); setAdd(false); toast("Style " + s.fsn + " added (demo)"); } }));
};

const StyleForm = ({ onClose, onSave }) => {
  const [f, setF] = useState({ buyer: "", bsn: "", fsn: "YAIEE" + Math.floor(10 + Math.random() * 89), po: "", qty: "", colors: 1, garment: "", fabric: "", comp: "", weight: "", sizes: "", notes: "" });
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
      h("div", { className: "grid grid-cols-2 gap-2 pt-1" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { disabled: !f.buyer || !f.bsn || !f.qty, onClick: () => onSave({ ...f, qty: Number(f.qty), colors: Number(f.colors) || 1, garment: f.garment || "Other", fabric: f.fabric || "Knit" }), className: "rounded-md bg-blue-600 py-2 text-[13px] font-semibold text-white disabled:opacity-40" }, "Save Style"))));
};

const StyleDetail = ({ id }) => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const s = st.styles.find((x) => x.id === id) || st.styles[0];
  usePaPageContext({ page: "Product Development", section: s.id });
  const [vi, setVi] = useState(s.versions.length - 1);
  const [pick, setPick] = useState("");
  const ver = s.versions[Math.min(vi, s.versions.length - 1)];
  const editable = ver.status === "Draft";
  const upd = (fn) => setStore((x) => ({ ...x, styles: x.styles.map((y) => (y.id === s.id ? fn(y) : y)) }));
  const setOps = (ops) => upd((y) => ({ ...y, versions: y.versions.map((v) => (v.v === ver.v ? { ...v, ops: ops.map((o, i) => ({ ...o, seq: i + 1 })) } : v)) }));
  const approve = () => { const nv = { ...ver, status: "Approved", by: IE_TEAM[0], date: today() };
    setStore((x) => ({ styles: x.styles.map((y) => (y.id === s.id ? { ...y, status: "Approved", versions: y.versions.map((v) => (v.v === ver.v ? nv : v.status === "Approved" ? { ...v, status: "Superseded" } : v)) } : y)), breakdowns: [mkBreakdown(s, nv), ...x.breakdowns.filter((b) => b.style !== s.fsn)] }));
    toast("Version " + ver.v + " approved — Operation Breakdown created"); };
  const newVer = () => { upd((y) => ({ ...y, versions: [...y.versions, { v: y.versions.length + 1, by: IE_TEAM[0], date: today(), status: "Draft", ops: ver.ops.map((o) => ({ ...o })) }] })); setVi(s.versions.length); };
  const info = [["Buyer Brand", s.buyer], ["Buyer Style No.", s.bsn], ["Factory Style No.", s.fsn], ["Order / PO No.", s.po], ["Order Quantity", s.qty.toLocaleString() + " pcs"], ["Colorways", s.colors], ["Garment Type", s.garment], ["Fabric", s.fabric + " · " + s.comp], ["Fabric Weight", s.weight], ["Size Range", s.sizes]];
  const tot = totalSmv(ver.ops);
  return h(Shell, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development" },
    toastNode,
    h("div", { className: "flex flex-wrap items-start justify-between gap-2 mb-3" },
      h("div", null, h("div", { className: "text-[11px] text-gray-500" }, h("a", { onClick: () => navigate(CE + "/product-development"), className: "cursor-pointer hover:underline" }, "Product Development"), " / " + s.fsn),
        h("h1", { className: "text-[22px] font-extrabold" }, s.fsn + " · " + s.garment), h("div", { className: "flex gap-2 mt-1" }, h(Chip, { tone: STATUS_TONE[s.status] }, s.status), h("span", { className: "text-[12px] text-gray-500" }, s.buyer + " · " + s.bsn))),
      h("div", { className: "flex flex-wrap gap-2" }, h(Btn, { onClick: () => window.print() }, "Print / PDF"),
        s.status === "Approved" && h(Btn, { tone: "green", onClick: () => navigate(CE + "/operation-breakdown/" + (st.breakdowns.find((b) => b.style === s.fsn) || {}).id) }, "Open Operation Breakdown →"))),
    h(StyleSheet, { s, ops: ver.ops }),
    h("div", { className: "grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]" },
      h(Card, { title: "Style info" }, h("dl", { className: "text-[12.5px] space-y-1.5" }, info.map(([l, v]) => h("div", { key: l, className: "flex justify-between gap-2 border-b border-gray-50 pb-1" }, h("dt", { className: "text-gray-500" }, l), h("dd", { className: "font-semibold text-right" }, v)))),
        h("div", { className: "mt-3 rounded-lg bg-gray-50 p-2 text-[12px]" }, h("div", { className: "font-semibold text-gray-600 mb-0.5" }, "PD Details"), s.notes || "—")),
      h(Card, { title: "Operation versions", sub: "Build the operation list from the Standard Time Library; approve a version to create the breakdown.",
        right: h("div", { className: "flex flex-wrap gap-1.5" }, s.versions.map((v, i) => h("button", { key: v.v, onClick: () => setVi(i), className: "rounded-md border px-2 py-1 text-[11.5px] font-semibold " + (i === vi ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200") }, "v" + v.v + " · " + v.status)), h(Btn, { small: true, onClick: newVer }, "+ New version")) },
        h("div", { className: "flex flex-wrap items-center gap-3 mb-2 text-[12px]" }, h("span", null, "By ", h("b", null, ver.by), " · " + ver.date), h("span", null, ver.ops.length + " operations"), h("span", null, "Total SMV ", h("b", { className: "text-emerald-700" }, fmt(tot, 3) + " min")),
          h("span", null, "Target @100% ", h("b", null, tot ? Math.round(60 / tot) + " pcs/h per operator" : "—"))),
        h(Table, { dense: true, rows: ver.ops, empty: "No operations yet — add them from the Standard Time Library below.", cols: [
          { key: "seq", label: "#" }, { key: "code", label: "Op Code", render: (r) => h("span", { className: "font-mono text-[11.5px] font-bold text-blue-700" }, r.code) }, { key: "op", label: "Operation", render: (r) => r.op + " - " + r.part },
          { key: "section", label: "Section", render: (r) => h(SecChip, { s: r.section }) }, { key: "machine", label: "Machine" }, { key: "smv", label: "SMV", right: true, render: (r) => fmt(r.smv, 3) },
          { key: "sec", label: "GSD sec", right: true, render: (r) => fmt(r.smv * 60, 1) }, { key: "pph", label: "Pcs/h", right: true, render: (r) => fmt(60 / r.smv, 0) },
          { key: "x", label: "", render: (r) => (editable ? h("button", { onClick: () => setOps(ver.ops.filter((o) => o !== r)), className: "text-red-500 text-[12px]" }, "Remove") : null) },
        ] }),
        editable ? h("div", { className: "mt-3 flex flex-wrap items-center gap-2" },
          h(Select, { value: pick, onChange: setPick, options: [{ value: "", label: "+ Add operation from Standard Time Library…" }, ...ST_OPS.map((o) => ({ value: o.code, label: o.code + " · " + o.op + " (" + o.smv + ")" }))] }),
          h(Btn, { disabled: !pick, onClick: () => { setOps([...ver.ops, opRow(pick, ver.ops.length, s.fsn)]); setPick(""); } }, "Add"),
          h("span", { className: "ml-auto" }, h(Btn, { tone: "green", disabled: !ver.ops.length, onClick: approve }, "✓ Approve version " + ver.v)))
          : h("div", { className: "mt-3 text-[12px] text-gray-500" }, ver.status === "Approved" ? "✓ Approved — this version is the style's Operation Breakdown. Make a new version to change it." : "Superseded by a later version."))));
};

// ===================================================================================================
// OPERATION BREAKDOWN — "Production Operations"
export const OperationBreakdownV2 = () => { const { id } = useParams(); return id ? h(BreakdownDetail, { id }) : h(BreakdownList); };

const BreakdownList = () => {
  usePaPageContext({ page: "Operation Breakdown" });
  const navigate = useNavigate();
  const st = useStore();
  const [q, setQ] = useState("");
  const rows = st.breakdowns.filter((b) => !q || (b.style + b.buyer + b.garment).toLowerCase().includes(q.toLowerCase()));
  return h(Shell, { km: "ប្រតិបត្តិការផលិតកម្ម", title: "Production Operations" },
    h("div", { className: "mb-3 max-w-sm flex items-center rounded-lg border border-gray-300 bg-white pl-2 pr-1 py-0.5" }, h(Search, { size: 14, className: "text-gray-400" }), h("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search breakdowns…", className: "px-2 py-1 text-[13px] outline-none flex-1" }), h("span", { className: "rounded-md bg-blue-600 px-2.5 py-1 text-[12px] font-semibold text-white" }, "Search")),
    h("div", { className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" }, rows.map((b) => { const t = totalSmv(b.ops); return h("button", { key: b.id, onClick: () => navigate(CE + "/operation-breakdown/" + b.id), className: "text-left rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md" },
      h("div", { className: "flex justify-between items-center" }, h("b", { className: "text-blue-700" }, b.style), h(Chip, { tone: "green" }, "v" + b.version + " approved")),
      h("div", { className: "text-[12.5px] text-gray-600 mt-0.5" }, b.buyer + " · " + b.bsn), h("div", { className: "text-[12px] text-gray-500" }, b.garment + " · " + b.qty.toLocaleString() + " pcs"),
      h("div", { className: "mt-3 grid grid-cols-3 gap-2 text-center" }, [["Ops", b.ops.length], ["Total SMV", fmt(t, 2)], ["Machines", new Set(b.ops.map((o) => o.mc)).size]].map(([l, v]) => h("div", { key: l, className: "rounded-lg bg-gray-50 py-1.5" }, h("div", { className: "text-[10px] text-gray-500 uppercase font-semibold" }, l), h("b", null, v)))),
      h("div", { className: "mt-2 text-[11px] text-gray-400" }, h("span", null, "Approved by"), " " + b.approvedBy + " · " + b.date)); })),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "A breakdown is made automatically when a Product Development operation version is approved."));
};

const BreakdownDetail = ({ id }) => {
  const navigate = useNavigate();
  const st = useStore();
  const b = st.breakdowns.find((x) => x.id === id) || st.breakdowns[0];
  usePaPageContext({ page: "Operation Breakdown", section: b.id });
  const t = totalSmv(b.ops);
  const secs = ["Preparation", "Assembly", "Finishing"].map((s) => ({ s, ops: b.ops.filter((o) => o.section === s) }));
  const mcs = Object.entries(b.ops.reduce((a, o) => ({ ...a, [o.machine]: (a[o.machine] || 0) + o.smv }), {})).sort((x, y) => y[1] - x[1]);
  return h(Shell, { km: "ការបំបែកប្រតិបត្តិការ", title: "Operation Breakdown" },
    h("div", { className: "text-[11px] text-gray-500" }, h("a", { onClick: () => navigate(CE + "/operation-breakdown"), className: "cursor-pointer hover:underline" }, "Production Operations"), " / " + b.id),
    h("div", { className: "flex flex-wrap items-start justify-between gap-2 mb-3" }, h("div", null, h("h1", { className: "text-[22px] font-extrabold" }, b.style + " — " + b.garment), h("div", { className: "text-[12.5px] text-gray-600" }, b.buyer + " · " + b.bsn + " · v" + b.version + " approved by " + b.approvedBy + " · " + b.date)),
      h("div", { className: "flex gap-2" }, h(Btn, { onClick: () => navigate(CE + "/product-development/" + b.style) }, "Product Development"), h(Btn, { tone: "blue", onClick: () => navigate(CE + "/line-balancing/" + b.id) }, "⚖ Line Balancing →"))),
    h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, [["Operations", b.ops.length], ["Total SMV", fmt(t, 3) + " min"], ["Pcs / hour @100% (1 op)", fmt(60 / t, 1)], ["Order qty", b.qty.toLocaleString()]].map(([l, v]) =>
      h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("div", { className: "text-[10.5px] font-semibold uppercase text-gray-500" }, l), h("div", { className: "text-[19px] font-bold" }, v)))),
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]" },
      h(Card, { pad: false }, secs.map(({ s, ops }) => ops.length > 0 && h("div", { key: s }, h("div", { className: "px-3 py-1.5 bg-gray-50 text-[11px] font-bold uppercase text-gray-600 flex justify-between" }, s, h("span", null, fmt(totalSmv(ops), 3) + " min")),
        h(Table, { dense: true, rows: ops, cols: [{ key: "seq", label: "#" }, { key: "code", label: "Op Code", render: (r) => h("span", { className: "font-mono text-[11.5px] font-bold text-blue-700" }, r.code) }, { key: "op", label: "Operation", render: (r) => r.op + " - " + r.part }, { key: "machine", label: "Machine" }, { key: "smv", label: "SMV", right: true, render: (r) => fmt(r.smv, 3) }, { key: "p", label: "Pcs/h", right: true, render: (r) => fmt(60 / r.smv, 0) }] })))),
      h(Card, { title: "SMV by machine" }, mcs.map(([m, v]) => h("div", { key: m, className: "mb-2 text-[12px]" }, h("div", { className: "flex justify-between" }, h("span", { className: "truncate" }, m), h("b", null, fmt(v, 2))), h("div", { className: "h-2 rounded bg-gray-100" }, h("div", { className: "h-full rounded bg-emerald-500", style: { width: (v / mcs[0][1]) * 100 + "%" } })))))));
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
const SendPlan = ({ b, stations, onClose }) => {
  const navigate = useNavigate();
  const lines = getLayout().lines.filter((l) => l.sheet), same = lines.filter((l) => l.style === b.style);
  const plan = { style: b.style, garment: b.garment, bsn: b.bsn, by: b.approvedBy, qty: b.qty, ieSam: samOf({ fsn: b.style }, totalSmv(b.ops)).target, ops: b.ops, stations: stations.map((s) => ({ seqs: s.seqs })) };
  const open = (id, p) => { sendPlan(id, p); navigate(CE + "/machine-layout/" + id + "/sheet"); };
  const fresh = () => { const id = Math.max(...lines.map((l) => l.id)) + 1; putLayout((x) => ({ ...x, lines: [...x.lines, lineFromPlan(plan, id)] })); open(id, { ...plan, made: true }); };
  const pick = (key, onClick, title, sub) => h("button", { key, onClick, className: "block w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-left hover:border-blue-400 hover:bg-blue-50" }, h("div", { className: "text-[13px] font-bold text-gray-900" }, title), h("div", { className: "text-[12px] text-gray-600" }, sub));
  return h(Modal, { open: true, onClose, title: "Send to Machine Layout", width: 480 },
    h("p", { className: "mb-3 text-[12.5px] text-gray-600" }, h("b", { "data-no-i18n": true }, b.style), " · ", h("span", null, b.garment), " · ", h("span", null, stations.length + " stations")),
    h("div", { className: "space-y-2" }, same.map((l) => pick(l.id, () => open(l.id, plan), [h("span", { key: 1 }, l.name), h("span", { key: 2, "data-no-i18n": true }, " · " + l.sheet.invoice)], "This line has this style. Its machines and workers stay where they fit; nothing changes until you press Save there.")),
      pick("new", fresh, "New line", "Makes a new layout sheet with this plan. Machines and workers are chosen next.")),
    h("div", { className: "mt-4 flex justify-end" }, h(Btn, { onClick: onClose }, "Cancel")));
};

export const LineBalancing = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const b = st.breakdowns.find((x) => x.id === id) || st.breakdowns[0];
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
    toastNode, send && h(SendPlan, { b, stations, onClose: () => setSend(false) }),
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
