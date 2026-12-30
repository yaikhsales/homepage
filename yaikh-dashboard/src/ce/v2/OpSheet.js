// CE v2 · the Operation List sheet of one style — laid out after the factory's real "Operation List › View Details" screen
// (Gamini, 2026-12-24 / 2026-12-30): INVOICE · SEWING · TOTAL boxes, learning curve day 1–6, plan line, then the numbered
// operations with department, machine code, grade, SAM, price and target. Used by Product Development (can be edited) and
// Operation Breakdown (read only). Rules read from the real figures: T Set Time = learning curve factor × GSD sewing SAM;
// target quantity = operators × minutes ÷ target SAM. Training demo: every figure is made up.
import { useState } from "react";
import { Building2, Pencil, Plus, BookOpen, Search, Trash2 } from "lucide-react";
import { h, Btn, Modal, fmt } from "./kit";
import { samOf, priceOf, CURVE, MIN_DAY, SecChip } from "./Present";
import { mcode, targetPcs } from "./machineStore";
import { opOf, useLib, nameIn } from "./opStore";
import { useLang, Pill, DeptPill, GradePill, PickFilter, SearchBox, Tool, useView, useNames, YmTable, OutBtns, Dash } from "./opKit";
import { Sketch } from "../sketches";

export const WORK_RATE = 0.00025; // USD the operator earns per standard second (demo)
const sum = (ops) => ops.reduce((a, o) => a + o.smv, 0);
export const isSewing = (o) => !["MAN", "HP", "IRON"].includes(o.mc);
/** Every figure of the real Operation List for one style, from its operations. Sewing = its share of the whole garment. */
export const sheetOf = (s, ops) => {
  const tot = sum(ops), sew = sum(ops.filter(isSewing)), k = tot ? sew / tot : 0, t = samOf(s, tot), p = priceOf(s, t), opers = s.opers || 28, factor = s.factor || 10;
  const part = (v) => ({ sew: v * k, tot: v });
  return { gsd: part(t.gsd), prod: part(t.prod), target: part(t.target), quote: part(t.quote), k, factor, tset: factor * sew, opers, qty: tot ? Math.floor((opers * MIN_DAY) / t.target) : 0, curve: s.curve || CURVE, price: p, pay: tot * 60 * WORK_RATE };
};

const Box = ({ label, tone, children, className = "" }) => h("fieldset", { className: "min-w-0 rounded-xl border bg-white px-3 pb-3 pt-1 " + { blue: "border-blue-200", green: "border-emerald-200", amber: "border-amber-200", violet: "border-violet-200" }[tone] + " " + className },
  h("legend", { className: "rounded-md border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide " + { blue: "border-blue-200 bg-blue-50 text-blue-700", green: "border-emerald-200 bg-emerald-50 text-emerald-700", amber: "border-amber-200 bg-amber-50 text-amber-800", violet: "border-violet-200 bg-violet-50 text-violet-700" }[tone] }, label), children);
const IN = "w-full min-w-0 rounded-md border border-blue-300 bg-white px-2 py-1 text-[12.5px] font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-blue-200";
/** One field: label, value, unit; an input while the sheet is being edited. */
const Row = ({ label, v, unit, tone = "text-gray-900", raw, edit, k, f, set, type = "number", step }) => h("div", { className: "grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-2 py-0.5" }, h("span", { className: "text-[12px] text-gray-600" }, label),
  edit && k ? h("span", { className: "flex items-center gap-1" }, h("input", { type, step, min: type === "number" ? 0 : undefined, "aria-label": label, value: f[k], onChange: (e) => set(k, e.target.value), className: IN }), unit && h("span", { className: "text-[10.5px] text-gray-400" }, unit))
    : h("span", { className: "flex items-baseline justify-between gap-1 rounded-md bg-gray-50 px-2 py-1" }, h("b", { "data-no-i18n": raw ? true : undefined, title: raw && v ? String(v) : undefined, className: "min-w-0 truncate text-[12.5px] tabular-nums " + tone }, v === "" || v == null ? "-" : v), unit && h("span", { className: "shrink-0 text-[10.5px] text-gray-400" }, unit)));

/** `onSave(patch)` makes the header editable; `buttons` = more function buttons on the left. */
export const SheetHead = ({ s, ops, onSave, onNew, onRef, buttons }) => {
  const [f, setF] = useState(null), base = sheetOf(s, ops), n = (v) => Number(v) || 0;
  // what the typed values mean for the style; the sheet shows their result while typing, Save keeps them
  const patch = () => ({ prdDate: f.prdDate, buyer: f.buyer.trim() || s.buyer, bsn: f.bsn.trim() || s.bsn, qty: Math.max(1, Math.round(n(f.qty))), opers: Math.max(1, Math.round(n(f.opers))), factor: n(f.factor) || 10, wash: n(f.wash), planDate: f.planDate, planSam: f.planSam, remark: f.remark, curve: f.curve.map((x) => Math.max(0, Math.min(100, n(x)))), ...(f.target !== fmt(base.target.sew, 2) && n(f.target) > 0 && base.k ? { tSam: n(f.target) / base.k } : {}) });
  const m = f ? sheetOf({ ...s, ...patch() }, ops) : base; const edit = !!f, set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const start = () => setF({ prdDate: s.prdDate || "", buyer: s.buyer, bsn: s.bsn, qty: s.qty, target: fmt(m.target.sew, 2), opers: m.opers, factor: m.factor, wash: m.price.wash ? fmt(m.price.wash, 2) : "0", planDate: s.planDate || "", planSam: s.planSam || "", remark: s.remark || "", curve: [...m.curve] });
  const save = () => { onSave(patch()); setF(null); };
  const P = { edit, f, set }, curve = edit ? f.curve : m.curve;
  return h("div", { className: "mb-3 grid gap-2" },
    h("div", { className: "grid gap-2", style: { gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 268px), 1fr))" } },
      h(Box, { label: "Invoice", tone: "blue" }, h(Row, { label: "Invoice No.", v: s.inv, raw: true, tone: "text-blue-700" }), h(Row, { label: "Style no.", v: s.fsn, raw: true }), h(Row, { label: "Production date", v: s.prdDate, raw: true, k: "prdDate", type: "date", ...P }), h(Row, { label: "Buyer Brand", v: s.buyer, raw: true, k: "buyer", type: "text", ...P }), h(Row, { label: "Buyer style", v: s.bsn, raw: true, k: "bsn", type: "text", ...P }), h(Row, { label: "Order Qty", v: s.qty.toLocaleString(), unit: "pcs", k: "qty", ...P })),
      h(Box, { label: "Sewing", tone: "green" }, h(Row, { label: "GSD SAM", v: fmt(m.gsd.sew, 2), unit: "min", tone: "text-blue-700" }), h(Row, { label: "Production SAM", v: fmt(m.prod.sew, 2), unit: "min", tone: "text-emerald-700" }), h(Row, { label: "Target SAM", v: fmt(m.target.sew, 2), unit: "min", tone: "text-red-600", k: "target", step: "0.01", ...P }), h(Row, { label: "Quote SAM", v: fmt(m.quote.sew, 2), unit: "min", tone: "text-violet-700" }), h(Row, { label: "Operators", v: m.opers, k: "opers", ...P }), h(Row, { label: "Target quantity", v: m.qty.toLocaleString(), unit: "pcs / day", tone: "text-emerald-700" })),
      h(Box, { label: "Total", tone: "amber" }, h(Row, { label: "GSD Total SAM", v: fmt(m.gsd.tot, 2), unit: "min", tone: "text-blue-700" }), h(Row, { label: "Production Total SAM", v: fmt(m.prod.tot, 2), unit: "min", tone: "text-emerald-700" }), h(Row, { label: "Quote Total SAM", v: fmt(m.quote.tot, 2), unit: "min", tone: "text-violet-700" }), h(Row, { label: "QU total price", v: fmt(m.price.qu, 4), unit: "$", tone: "text-emerald-700" }), h(Row, { label: "Expense price", v: fmt(m.price.expense, 4), unit: "$", tone: "text-orange-700" }), h(Row, { label: "Target price / sec", v: fmt(m.price.sec, 6), unit: "$" }))),
    h("div", { className: "flex flex-wrap gap-2" },
      h(Box, { label: "Learning curve", tone: "violet", className: "flex-[3_1_420px] max-sm:basis-full" }, h("div", { className: "grid grid-cols-4 gap-1.5 text-center sm:grid-cols-7" },
        h("div", null, h("div", { className: "mb-1 text-[11px] font-semibold text-violet-700" }, "Factor"), edit ? h("input", { type: "number", min: 1, "aria-label": "Learning curve factor", value: f.factor, onChange: (e) => set("factor", e.target.value), className: IN + " text-center" }) : h("div", { className: "rounded-md bg-amber-50 py-1 text-[12.5px] font-bold text-amber-800" }, m.factor)),
        curve.map((c, i) => h("div", { key: i }, h("div", { className: "mb-1 text-[11px] text-gray-500" }, "Day " + (i + 1)), edit ? h("input", { type: "number", min: 0, max: 100, "aria-label": "Day " + (i + 1), value: c, onChange: (e) => set("curve", f.curve.map((x, j) => (j === i ? e.target.value : x))), className: IN + " text-center" }) : h("div", { className: "rounded-md bg-gray-50 py-1 text-[12.5px] font-bold text-red-600" }, c + "%"),
          h("div", { className: "mt-1 text-[11px] tabular-nums text-gray-500" }, Math.round((m.qty * (Number(c) || 0)) / 100).toLocaleString() + " pcs"), h("div", { className: "mt-1.5 hidden h-12 items-end justify-center sm:flex", "aria-hidden": true }, h("div", { className: "w-3/5 rounded-t bg-violet-300", style: { height: Math.max(2, Number(c) || 0) + "%" } })))))),
      h(Box, { label: "Plan", tone: "blue", className: "flex-[2_1_260px] max-sm:basis-full" }, h("div", { className: "grid gap-x-3 min-[1700px]:grid-cols-2" }, h(Row, { label: "Plan date", v: s.planDate, raw: true, k: "planDate", type: "date", ...P }), h(Row, { label: "Plan SAM", v: s.planSam, unit: "min", k: "planSam", step: "0.01", ...P }), h(Row, { label: "Wash price", v: m.price.wash ? fmt(m.price.wash, 2) : "", unit: "$", k: "wash", step: "0.01", ...P }), h(Row, { label: "T Set Time", v: fmt(m.tset, 2), tone: "text-orange-700" })),
        h(Row, { label: "Remark", v: s.remark, raw: true, k: "remark", type: "text", ...P })),
      h("div", { className: "flex flex-[1_1_150px] items-center justify-center rounded-xl border border-gray-200 bg-white p-2" }, h(Sketch, { text: s.garment, size: 140, card: false, label: false }))),
    h("div", { className: "flex flex-wrap items-center gap-2" }, onSave && !edit && h(Tool, { icon: Pencil, tone: "orange", onClick: start }, "Edit"), !edit && onNew && h(Tool, { icon: Plus, onClick: onNew }, "New"), !edit && onRef && h(Tool, { icon: BookOpen, onClick: onRef }, "Reference"), !edit && buttons,
      edit && h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: () => setF(null) }, "Cancel"), h(Btn, { tone: "blue", onClick: save }, "Save"))));
};

/** The numbered operations of one style. `onRemove(op)` shows a remove button (draft versions). */
export const OpsTable = ({ s, ops, toast, onRemove, file, title, left }) => {
  useLib(); const lang = useLang(); const m = sheetOf(s, ops), rp = m.gsd.tot ? m.prod.tot / m.gsd.tot : 1;
  const [q, setQ] = useState(""), [dep, setDep] = useState([]);
  const full = ops.map((o) => { const r = opOf(o.code) || {}; return { ...o, id: o.seq + "-" + o.code, rec: { op: o.op, km: "", zh: "", ...r }, dept: r.dept || "Sewing", grade: r.grade || "", fabric: r.fabric || "", gsd: o.smv * 60, prod: o.smv * 60 * rp }; });
  const rows = full.filter((r) => (!q || [r.code, r.rec.op, r.rec.km, r.rec.zh, r.machine].join(" ").toLowerCase().includes(q.trim().toLowerCase())) && (!dep.length || dep.includes(r.dept)));
  const [nameCols, nameBtn] = useNames(lang, (r) => r.rec);
  const sec = (key, label, tone) => ({ key, label, num: true, sort: (r) => r[key], xl: (r) => Math.round(r[key] * 100) / 100, render: (r) => h("span", { className: "font-semibold " + tone }, fmt(r[key], 2), h("span", { className: "ml-1 text-[10.5px] font-normal text-gray-400" }, "sec")) });
  const cols = [
    { key: "seq", label: "No.", num: true, sort: (r) => r.seq }, { key: "code", label: "Operation Code", raw: true, sort: (r) => r.code, render: (r) => h(Pill, { raw: true, mono: true }, r.code) }, ...nameCols.map((c) => ({ ...c, raw: true })),
    { key: "dept", label: "Department", sort: (r) => r.dept, render: (r) => h(DeptPill, { d: r.dept }) }, { key: "section", label: "Stage", sort: (r) => r.section, render: (r) => h(SecChip, { s: r.section }) },
    { key: "mc", label: "Machine Code", raw: true, sort: (r) => mcode(r.mc), xl: (r) => mcode(r.mc), render: (r) => h("span", { title: r.machine }, h(Pill, { tone: r.mc === "MAN" ? "orange" : "gray", raw: true, mono: true }, mcode(r.mc) || "-")) },
    { key: "grade", label: "Grade", raw: true, sort: (r) => r.grade, render: (r) => h(GradePill, { g: r.grade }) },
    sec("gsd", "GSD SAM", "text-blue-700"), sec("prod", "Production SAM", "text-emerald-700"),
    { key: "tg", label: "Operation Target", num: true, sort: (r) => targetPcs(r.gsd), xl: (r) => targetPcs(r.gsd), render: (r) => h("span", null, h("b", null, targetPcs(r.gsd)), h("span", { className: "ml-1 text-[10.5px] text-gray-400" }, "pcs/h")) },
    { key: "pay", label: "Operation Price", num: true, sort: (r) => r.gsd, xl: (r) => Math.round(r.gsd * WORK_RATE * 1e5) / 1e5, render: (r) => h("b", { className: "text-emerald-700" }, "$" + fmt(r.gsd * WORK_RATE, 5)) },
    { key: "part", label: "Part", off: true, sort: (r) => r.part }, { key: "fabric", label: "Fabric Type", off: true, sort: (r) => r.fabric },
    ...(onRemove ? [{ key: "x", label: "Action", noOut: true, fixed: true, render: (r) => h("button", { type: "button", onClick: () => onRemove(r.seq), title: "Remove", className: "text-red-500 hover:text-red-700" }, h(Trash2, { size: 15 })) }] : []),
  ];
  const [on, viewBtn] = useView("ops", cols);
  const g = rows.reduce((a, r) => a + r.gsd, 0), p = rows.reduce((a, r) => a + r.prod, 0);
  const foot = { [nameCols[0].key]: h("span", null, h("span", null, "Total"), " · " + rows.length), gsd: h("span", { className: "text-blue-700" }, fmt(g, 2) + " sec", h("span", { "data-no-i18n": true, className: "ml-1 font-normal text-gray-500" }, "(" + fmt(g / 60, 2) + " min)")), prod: h("span", { className: "text-emerald-700" }, fmt(p, 2) + " sec", h("span", { "data-no-i18n": true, className: "ml-1 font-normal text-gray-500" }, "(" + fmt(p / 60, 2) + " min)")), pay: h("span", { className: "text-emerald-700" }, "$" + fmt(g * WORK_RATE, 4)) };
  const out = { [nameCols[0].key]: "Total · " + rows.length, gsd: fmt(g, 2), prod: fmt(p, 2), pay: fmt(g * WORK_RATE, 4) };
  return h("div", null,
    h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h(SearchBox, { value: q, onChange: setQ, placeholder: "Filter by code or name…" }), h(PickFilter, { icon: Building2, label: "Department", options: [...new Set(full.map((r) => r.dept))], value: dep, onChange: setDep, count: (d) => full.filter((r) => r.dept === d).length }), left,
      h("span", { className: "ml-auto flex flex-wrap gap-2" }, h(OutBtns, { name: file, title, sub: [s.inv, s.fsn, s.buyer, s.qty.toLocaleString() + " pcs"].filter(Boolean).join(" · "), cols: on, rows, lang, foot: out, toast, print: true }), nameBtn, viewBtn)),
    h(YmTable, { cols: on, rows, total: full.length, foot, empty: ops.length ? "No operation matches these filters." : "No operations yet. Add them from the Operation Master." }),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Target quantity = operators × 480 minutes ÷ target SAM, with no waiting. Line Balancing gives what the line can really make. Operation Price = what the operator earns for one piece (demo rate)."));
};

/** Tick operations of the Operation Master to put them on a style. */
export const PickOps = ({ used, onClose, onAdd }) => {
  const [rows] = useLib(), lang = useLang(); const [q, setQ] = useState(""), [on, setOn] = useState([]);
  const list = rows.filter((r) => (r.smv || r.std) && [r.code, r.op, r.km, r.zh, r.machine, r.garment].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  return h(Modal, { open: true, onClose, title: "Add from Operation Master", width: 680 }, h("div", { className: "flex items-center gap-2 rounded-lg border border-gray-300 px-2" }, h(Search, { size: 14, className: "text-gray-400" }), h("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Filter by code or name…", className: "flex-1 py-2 text-[13px] outline-none" })),
    h("div", { className: "mt-2 max-h-[50vh] divide-y divide-gray-100 overflow-y-auto" }, list.map((r) => { const i = on.indexOf(r.code);
      return h("label", { key: r.id, className: "flex cursor-pointer items-center gap-2.5 px-1 py-1.5 text-[12.5px] hover:bg-gray-50" }, h("input", { type: "checkbox", checked: i >= 0, onChange: () => setOn(i >= 0 ? on.filter((c) => c !== r.code) : [...on, r.code]) }), h(Pill, { tone: "blue", raw: true, mono: true }, r.code), h("span", { "data-no-i18n": true, className: "min-w-0 flex-1 truncate font-semibold" }, nameIn(r, lang)),
        used.includes(r.code) && h("span", { className: "text-[11px] text-gray-400" }, "Already in the list"), r.grade ? h(GradePill, { g: r.grade }) : null, h("span", { "data-no-i18n": true, className: "hidden w-24 text-right font-mono text-[11px] text-gray-500 sm:block" }, mcode(r.mc)), h("span", { className: "w-16 text-right tabular-nums" }, fmt((r.smv || r.std) * 60, 1) + " s")); })),
    h("div", { className: "mt-4 flex items-center justify-between" }, h("span", { className: "text-[12px] text-gray-500" }, "They are added in the order you tick them."), h("span", { className: "flex gap-2" }, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "blue", disabled: !on.length, onClick: () => onAdd(on) }, "Add " + on.length))));
};
export { Dash };
