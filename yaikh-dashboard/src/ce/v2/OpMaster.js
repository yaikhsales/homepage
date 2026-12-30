// CE v2 · Operation Master, step 1 of Operation Planning in Product Development — laid out after the factory's real "Operation Master"
// screen (Gamini, 2026-12-30): search, department / fabric / SAM filters, columns to choose, grades, bulk edit, Excel in
// and out, PDF. It edits the shared operation records (opStore), so the style lists, the machine layout names and the
// PA follow. Training demo: every code, name and time is made up; nothing is uploaded or stored.
import { useMemo, useState } from "react";
import { ClipboardList, Building2, Layers, FileUp, PlusCircle, TableProperties, Award, Pencil, Trash2, Copy, Film, Timer } from "lucide-react";
import { h, Btn, Input, Select, Modal, MACHINES, fmt } from "./kit";
import { mcode, targetPcs } from "./machineStore";
import { AREAS, FABRICS, TBD, GRADE_RULE, setGradeRule, gradeBySec, areaOf, newOp, nextCode, nameIn } from "./opStore";
import { useLang, Pill, AreaPill, DeptPill, FabricPill, GradePill, Dash, PickFilter, SearchBox, Reset, RowMenu, Tool, useView, useNames, YmTable, YmHead, OutBtns, toExcel } from "./opKit";

export const DEPTS = ["Sewing", "Cutting", "Finishing", "Embroidery", "Printing", "Quality Control", "Packing", "Washing"];
export const CATS = ["Joining", "Hemming", "Attaching", "Finishing", "Pressing", "Cutting", "Checking", "Packing", "Other"];
export const GTYPES = ["T-Shirt", "Polo Shirt", "Hoodie / Sweatshirt", "Pants / Trousers", "Shorts", "Jacket / Outerwear", "Dress"];
const ALLF = [...FABRICS, TBD];
const secs = (m) => (m ? Math.round(m * 600) / 10 : null);
const Sec = ({ v, tone }) => (v ? h("span", { className: "font-semibold tabular-nums " + tone }, fmt(v, 1), h("span", { className: "ml-1 text-[10.5px] font-normal text-gray-400" }, "sec")) : h(Dash));
const F = ({ label, req, children }) => h("label", { className: "block text-[12px]" }, h("span", { className: "mb-0.5 block font-semibold text-gray-700" }, h("span", null, label), req && h("span", { className: "text-red-500" }, " *")), children);
const Bar = ({ left, children }) => h("div", { className: "mt-4 flex items-center justify-between gap-2" }, h("span", { className: "text-[11.5px] text-gray-500" }, left), h("span", { className: "flex gap-2" }, children));
const mcOf = (name) => (MACHINES.find((m) => m.name === name || m.code === name) || {}).code;

export const OpMaster = ({ rows, setRows, toast, onStudy, onTime, clips }) => {
  const lang = useLang();
  const [q, setQ] = useState(""), [dep, setDep] = useState([]), [fab, setFab] = useState([]), [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [box, setBox] = useState(null); // { kind, row }
  const [nameCols, nameBtn] = useNames(lang);
  const shown = useMemo(() => { const k = q.trim().toLowerCase(); return rows.filter((r) => { const s = secs(r.smv);
    return (!k || [r.code, r.area, r.op, r.km, r.zh, r.stdCode, r.machine].join(" ").toLowerCase().includes(k)) && (!dep.length || dep.includes(r.dept)) && (!fab.length || fab.includes(r.fabric)) && (from === "" || (s != null && s >= Number(from))) && (to === "" || (s != null && s <= Number(to))); }); }, [rows, q, dep, fab, from, to]);
  const picked = rows.filter((r) => r.sel), all = shown.length > 0 && shown.every((r) => r.sel);
  const patch = (ids, fn) => setRows((rs) => rs.map((r) => (ids.has(r.id) ? { ...r, ...fn(r) } : r)));
  const cols = [
    { key: "sel", fixed: true, noOut: true, head: h("input", { type: "checkbox", "aria-label": "Tick all", checked: all, onChange: () => { const ids = new Set(shown.map((r) => r.id)); patch(ids, () => ({ sel: !all })); } }), render: (r) => h("input", { type: "checkbox", "aria-label": r.code, checked: !!r.sel, onChange: () => patch(new Set([r.id]), (x) => ({ sel: !x.sel })) }) },
    { key: "sl", label: "SL No.", fixed: true, num: true, xl: (r, i) => i + 1, render: (r, i) => h("span", { className: "text-gray-500" }, i + 1) },
    { key: "act", label: "Action", fixed: true, noOut: true, render: (r) => h(RowMenu, { items: [["Edit", () => setBox({ kind: "form", row: r }), null, Pencil], ["AI Study", () => onStudy(r), null, Film], ["Manual time study", () => onTime(r), null, Timer], ["Copy", () => setBox({ kind: "form", from: r }), null, Copy], ["Delete", () => setBox({ kind: "del", list: [r] }), "red", Trash2]] }) },
    { key: "code", label: "Operation Code", raw: true, sort: (r) => r.code, render: (r) => h(Pill, { tone: "blue", raw: true, mono: true, onClick: () => setBox({ kind: "form", row: r }) }, r.code) },
    { key: "clip", label: "Video", noOut: true, render: (r) => (clips(r) ? h("button", { type: "button", onClick: () => onStudy(r), title: "AI Study", className: "inline-flex text-violet-600 hover:text-violet-800" }, h(Film, { size: 16 })) : h(Dash)) },
    { key: "area", label: "Area", sort: (r) => r.area, render: (r) => h(AreaPill, { a: r.area }) },
    { key: "stdCode", label: "Standard Code", raw: true, sort: (r) => r.stdCode, render: (r) => (r.stdCode ? h(Pill, { raw: true }, r.stdCode) : h(Dash)) },
    ...nameCols.map((c) => ({ ...c, raw: true })),
    { key: "dept", label: "Department Type", sort: (r) => r.dept, render: (r) => h(DeptPill, { d: r.dept }) },
    { key: "grade", label: "Operation Grade", raw: true, sort: (r) => r.grade, render: (r) => h(GradePill, { g: r.grade }) },
    { key: "fabric", label: "Fabric Type", sort: (r) => r.fabric, render: (r) => h(FabricPill, { f: r.fabric }) },
    { key: "mc", label: "Machine Code", raw: true, sort: (r) => mcode(r.mc), xl: (r) => mcode(r.mc), render: (r) => (r.mc ? h("span", { title: r.machine }, h(Pill, { raw: true, mono: true }, mcode(r.mc))) : h(Dash)) },
    { key: "gsd", label: "GSD SAM", num: true, sort: (r) => secs(r.std), xl: (r) => secs(r.std), render: (r) => h(Sec, { v: secs(r.std), tone: "text-blue-700" }) },
    { key: "prod", label: "Production SAM", num: true, sort: (r) => secs(r.smv), xl: (r) => secs(r.smv), render: (r) => (r.smv ? h(Sec, { v: secs(r.smv), tone: "text-emerald-700" }) : h("span", { className: "text-[11.5px] text-orange-600" }, "Not timed yet")) },
    { key: "tg", label: "Operation Target", num: true, sort: (r) => targetPcs(secs(r.smv || r.std)), xl: (r) => targetPcs(secs(r.smv || r.std)) || "", render: (r) => { const t = targetPcs(secs(r.smv || r.std)); return t ? h("span", null, h("b", null, t), h("span", { className: "ml-1 text-[10.5px] text-gray-400" }, "pcs/h")) : h(Dash); } },
    { key: "garment", label: "Garment", off: true, sort: (r) => r.garment }, { key: "part", label: "Part", off: true, sort: (r) => r.part }, { key: "cat", label: "Category", off: true, sort: (r) => r.cat }, { key: "date", label: "Study Date", off: true, sort: (r) => r.date },
  ];
  const [on, viewBtn] = useView("master", cols);
  const need = (kind) => () => (picked.length ? setBox({ kind }) : toast("Tick the operations first"));
  const save = (o, row) => { setRows((rs) => (row ? rs.map((r) => (r.id === row.id ? { ...r, ...o, id: r.id } : r)) : [newOp(o), ...rs])); setBox(null); toast(row ? "Operation updated (demo)" : "Operation " + o.code + " added (demo)"); };
  return h("div", null,
    h(YmHead, { icon: ClipboardList, title: "Operation Master", sub: "Manage your operation master records", right: [
      h(OutBtns, { key: "o", name: "operation-master", title: "Operation Master", cols: on, rows: shown, lang, toast }),
      h(Tool, { key: "b", icon: TableProperties, onClick: need("bulk") }, picked.length ? "Bulk Edit (" + picked.length + ")" : "Bulk Edit"), h(Tool, { key: "g", icon: Award, onClick: () => setBox({ kind: "grade" }) }, "Operation Grade"),
      h(Tool, { key: "i", icon: FileUp, tone: "black", onClick: () => setBox({ kind: "import" }) }, "Import Excel"), h(Tool, { key: "n", icon: PlusCircle, tone: "black", onClick: () => setBox({ kind: "form" }) }, "Add New Operation")] }),
    h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h(SearchBox, { value: q, onChange: setQ, placeholder: "Filter by code, area, or name…" }),
      h(PickFilter, { icon: Building2, label: "Department Type", options: DEPTS.filter((d) => rows.some((r) => r.dept === d)), value: dep, onChange: setDep, count: (d) => rows.filter((r) => r.dept === d).length }),
      h(PickFilter, { icon: Layers, label: "Fabric Type", options: ALLF.filter((d) => rows.some((r) => r.fabric === d)), value: fab, onChange: setFab, count: (d) => rows.filter((r) => r.fabric === d).length }),
      h("span", { className: "inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gray-800" }, h("span", null, "Production SAM (sec)"), h("input", { type: "number", min: 0, value: from, onChange: (e) => setFrom(e.target.value), placeholder: "From", className: "w-16 rounded-lg border border-gray-200 bg-white px-2 py-1.5 font-normal outline-none" }), "-", h("input", { type: "number", min: 0, value: to, onChange: (e) => setTo(e.target.value), placeholder: "To", className: "w-16 rounded-lg border border-gray-200 bg-white px-2 py-1.5 font-normal outline-none" })),
      h(Reset, { on: !!(q || dep.length || fab.length || from || to), onClick: () => { setQ(""); setDep([]); setFab([]); setFrom(""); setTo(""); } }),
      h("span", { className: "ml-auto flex gap-2" }, nameBtn, viewBtn)),
    h(YmTable, { cols: on, rows: shown, total: rows.length, empty: "No operation matches these filters.", picked: (r) => r.sel }),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "GSD SAM = the time IE gives. Production SAM = measured on the worker. Operation Target = 3600 ÷ (SAM × 1.38). Training demo — TEST FACTORY CO LTD, made-up operations."),
    box && box.kind === "form" && h(OpForm, { row: box.row, from: box.from, rows, lang, onClose: () => setBox(null), onSave: save }),
    box && box.kind === "bulk" && h(BulkEdit, { list: picked, onClose: () => setBox(null), onDelete: () => setBox({ kind: "del", list: picked }), onSave: (p) => { patch(new Set(picked.map((r) => r.id)), () => ({ ...p, sel: false })); setBox(null); toast("Operations updated: " + picked.length); } }),
    box && box.kind === "grade" && h(GradeBox, { rows, picked, onClose: () => setBox(null), onSave: (rule, only) => { setGradeRule(rule); const ids = new Set((only ? picked : rows.filter((r) => r.area === "Sewing" || r.area === "Printing" || r.grade)).map((r) => r.id)); patch(ids, (r) => ({ grade: gradeBySec((r.smv || r.std || 0) * 60, rule) })); setBox(null); toast("Grades set: " + ids.size); } }),
    box && box.kind === "import" && h(ImportBox, { rows, lang, onClose: () => setBox(null), onSave: (list) => { const by = new Map(list.map((o) => [o.code, o])); setRows((rs) => { const have = new Set(rs.map((r) => r.code)); return [...list.filter((o) => !have.has(o.code)).map((o) => newOp(o)), ...rs.map((r) => (by.has(r.code) ? { ...r, ...by.get(r.code) } : r))]; }); setBox(null); toast("Operations imported: " + list.length); } }),
    h(Modal, { open: !!box && box.kind === "del", onClose: () => setBox(null), title: "Delete operation" }, box && box.kind === "del" && h("div", { className: "text-[13px]" }, h("p", null, "Delete from the Operation Master? The studies go with it. Styles that already use it keep their own copy."),
      h("ul", { "data-no-i18n": true, className: "mt-2 max-h-40 overflow-auto text-[12.5px] text-gray-700" }, box.list.map((r) => h("li", { key: r.id }, h("b", { className: "font-mono" }, r.code), " " + nameIn(r, lang)))),
      h(Bar, null, h(Btn, { onClick: () => setBox(null) }, "Cancel"), h(Btn, { tone: "red", onClick: () => { const ids = new Set(box.list.map((r) => r.id)); setRows((rs) => rs.filter((r) => !ids.has(r.id))); setBox(null); toast("Deleted from the demo list"); } }, "Delete")))));
};

/** Add / edit one operation. `from` = copy of another one under a new code. */
export const OpForm = ({ row, from, rows, onClose, onSave }) => {
  const b = row || from || {};
  const [f, setF] = useState({ code: row ? row.code : nextCode(rows), op: b.op || "", zh: b.zh || "", km: b.km || "", stdCode: row ? b.stdCode || "" : "", dept: b.dept || "Sewing", cat: b.cat || "", garment: b.garment || "", part: b.part || "", fabric: b.fabric || TBD, grade: b.grade || "", machine: b.machine || "", freq: b.freq || 1, std: b.std ? secs(b.std) : "", method: b.method || "" });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v && v.target ? v.target.value : v }));
  const sel = (k, opts, none = "Select") => h(Select, { value: f[k], onChange: set(k), className: "w-full", options: [{ value: "", label: none }, ...opts, ...(f[k] && !opts.includes(f[k]) ? [f[k]] : [])] });
  const code = f.code.trim().toUpperCase(), twin = rows.some((r) => r.code === code && r !== row);
  const done = () => { const std = Number(f.std) > 0 ? Math.round((Number(f.std) / 60) * 10000) / 10000 : null; const same = b.std && Number(f.std) === secs(b.std);
    onSave({ ...f, code, op: f.op.trim(), mc: f.machine ? mcOf(f.machine) || (f.machine === b.machine ? b.mc : "") || "" : "", area: areaOf(f.dept), freq: Number(f.freq) || 1, std: same ? b.std : std }, row); };
  return h(Modal, { open: true, onClose, title: row ? "Edit operation" : "Add New Operation", width: 640 },
    h("div", { className: "space-y-3" },
      h("div", { className: "grid gap-3 sm:grid-cols-2" }, h(F, { label: "Operation Code", req: true }, h(Input, { value: f.code, onChange: set("code"), className: "font-mono font-bold" }), twin && h("span", { className: "text-[11.5px] text-red-600" }, "This code is already used.")), h(F, { label: "Standard Code" }, h(Input, { value: f.stdCode, onChange: set("stdCode") }))),
      h("div", { className: "grid gap-3 sm:grid-cols-3" }, h(F, { label: "English Name", req: true }, h(Input, { value: f.op, onChange: set("op"), placeholder: "e.g. Attach Collar" })), h(F, { label: "Khmer Name" }, h(Input, { value: f.km, onChange: set("km") })), h(F, { label: "Chinese Name" }, h(Input, { value: f.zh, onChange: set("zh") }))),
      h("div", { className: "grid gap-3 sm:grid-cols-3" }, h(F, { label: "Department Type" }, h(Select, { value: f.dept, onChange: set("dept"), className: "w-full", options: DEPTS })), h(F, { label: "Fabric Type" }, h(Select, { value: f.fabric, onChange: set("fabric"), className: "w-full", options: ALLF })), h(F, { label: "Category" }, sel("cat", CATS))),
      h("div", { className: "grid gap-3 sm:grid-cols-3" }, h(F, { label: "Machine" }, sel("machine", MACHINES.map((m) => m.name))), h(F, { label: "Garment Type" }, sel("garment", GTYPES)), h(F, { label: "Part" }, h(Input, { value: f.part, onChange: set("part") }))),
      h("div", { className: "grid gap-3 sm:grid-cols-3" }, h(F, { label: "GSD SAM (sec)" }, h(Input, { type: "number", step: "0.1", min: 0, value: f.std, onChange: set("std"), className: "font-mono" })), h(F, { label: "Operation Grade" }, sel("grade", ["A", "B", "C", "D"], "-")), h(F, { label: "Frequency / Garment" }, h(Input, { type: "number", min: 1, value: f.freq, onChange: set("freq") }))),
      h(F, { label: "Method Description" }, h("textarea", { value: f.method, onChange: set("method"), rows: 2, placeholder: "Describe the exact method / conditions…", className: "w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-[13px]" })),
      h(Bar, null, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "blue", disabled: !code || !f.op.trim() || twin, onClick: done }, "Save"))));
};

const BulkEdit = ({ list, onClose, onSave, onDelete }) => {
  const [f, setF] = useState({ dept: "", fabric: "", grade: "", machine: "" }); const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const one = (label, k, opts) => h(F, { label }, h(Select, { value: f[k], onChange: set(k), className: "w-full", options: [{ value: "", label: "No change" }, ...opts] }));
  const p = { ...(f.dept && { dept: f.dept, area: areaOf(f.dept) }), ...(f.fabric && { fabric: f.fabric }), ...(f.grade && { grade: f.grade }), ...(f.machine && { machine: f.machine, mc: mcOf(f.machine) }) };
  return h(Modal, { open: true, onClose, title: "Bulk Edit", width: 520 }, h("p", { className: "mb-3 text-[12.5px] text-gray-600" }, "Operations ticked: " + list.length),
    h("div", { className: "grid gap-3 sm:grid-cols-2" }, one("Department Type", "dept", DEPTS), one("Fabric Type", "fabric", ALLF), one("Operation Grade", "grade", ["A", "B", "C", "D"]), one("Machine", "machine", MACHINES.map((m) => m.name))),
    h(Bar, { left: h("button", { type: "button", onClick: onDelete, className: "font-semibold text-red-600 hover:underline" }, "Delete all ticked") }, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "blue", disabled: !Object.keys(p).length, onClick: () => onSave(p) }, "Save")));
};

const GradeBox = ({ rows, picked, onClose, onSave }) => {
  const [r, setR] = useState({ ...GRADE_RULE }), [only, setOnly] = useState(false);
  const pool = only ? picked : rows.filter((x) => x.area === "Sewing" || x.area === "Printing" || x.grade), n = (g) => pool.filter((x) => gradeBySec((x.smv || x.std || 0) * 60, r) === g).length;
  const ok = r.A > r.B && r.B > r.C && r.C > 0;
  const what = { A: "Most work, most skilled operator", B: "Skilled operator", C: "Normal operator", D: "Lightest work, new operator" };
  return h(Modal, { open: true, onClose, title: "Operation Grade", width: 520 }, h("p", { className: "mb-3 text-[12.5px] text-gray-600" }, "The grade follows the time of one piece. Change the limits, or set one operation by hand in Edit."),
    h("div", { className: "divide-y divide-gray-100 rounded-lg border border-gray-200" }, ["A", "B", "C", "D"].map((g) => h("div", { key: g, className: "flex items-center gap-3 px-3 py-2 text-[12.5px]" }, h(GradePill, { g }), h("span", { className: "min-w-0 flex-1 text-gray-700" }, what[g]),
      g === "D" ? h("span", { className: "text-gray-500" }, "Under " + r.C + " sec") : h("span", { className: "inline-flex items-center gap-1.5 text-gray-500" }, h("span", null, "From"), h("input", { type: "number", min: 1, "aria-label": "Grade " + g, value: r[g], onChange: (e) => setR({ ...r, [g]: Number(e.target.value) }), className: "w-16 rounded-md border border-gray-300 px-2 py-1 text-right text-gray-900" }), h("span", null, "sec")), h("b", { className: "w-8 text-right tabular-nums" }, n(g))))),
    picked.length > 0 && h("label", { className: "mt-3 flex items-center gap-2 text-[12.5px]" }, h("input", { type: "checkbox", checked: only, onChange: () => setOnly(!only) }), h("span", null, "Only the ticked operations")),
    !ok && h("p", { className: "mt-2 text-[12px] text-red-600" }, "A must be higher than B, and B higher than C."),
    h(Bar, null, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "blue", disabled: !ok, onClick: () => onSave(r, only) }, "Save")));
};

// ---- Import Excel: read in the browser, checked before anything changes -------------------------------------
const HEAD = { code: ["Operation Code", /^operation\s*code$|^op\s*code$|^code$|工序编?号|លេខកូដ/i], op: ["English Name", /english|^operation(\s*name)?$|英文/i], zh: ["Chinese Name", /chinese|中文/i], km: ["Khmer Name", /khmer|ខ្មែរ|柬/i], stdCode: ["Standard Code", /standard\s*code/i], dept: ["Department Type", /department/i], fabric: ["Fabric Type", /fabric/i], grade: ["Operation Grade", /grade/i], mc: ["Machine Code", /machine/i], std: ["GSD SAM", /gsd/i] };
const mcFrom = (v) => { const t = String(v || "").trim(); const m = MACHINES.find((x) => x.code === t || x.name === t || mcode(x.code) === t); return m ? { mc: m.code, machine: m.name } : null; };
const SAMPLE = [["OP-0041", "Attach side stripe", "拼侧条", "ភ្ជាប់ឆ្នូតចំហៀង", "", "Sewing", FABRICS[2], "B", mcode("OL4"), 31.5], ["OP-0042", "Tack hood facing", "固定帽贴", "ដេរភ្ជាប់ផ្ទៃមួក", "", "Sewing", FABRICS[3], "C", mcode("SNLS"), 22.4], ["OP-0008", "Bottom hem", "下摆卷边", "បត់ជាយខាងក្រោម", "TFSTD-022", "Sewing", FABRICS[0], "C", mcode("FL"), 23.0]];
const parse = (aoa) => {
  const keys = (aoa[0] || []).map((c) => (Object.entries(HEAD).find(([, [, r]]) => r.test(String(c || "").trim())) || [])[0]);
  if (!keys.includes("code")) return null;
  return aoa.slice(1).filter((r) => r.some((c) => String(c == null ? "" : c).trim())).map((r, i) => {
    const g = {}; keys.forEach((k, j) => { if (k && g[k] == null) g[k] = r[j] == null ? "" : String(r[j]).trim(); });
    const o = { code: (g.code || "").toUpperCase() }, bad = [];
    if (!o.code) bad.push("No code");
    ["op", "zh", "km", "stdCode"].forEach((k) => { if (g[k]) o[k] = g[k]; });
    if (g.dept) { const d = DEPTS.find((x) => x.toLowerCase() === g.dept.toLowerCase()) || (/^qc/i.test(g.dept) ? "Quality Control" : null); if (d) { o.dept = d; o.area = areaOf(d); } else bad.push("Unknown department"); }
    if (g.fabric) { const f = ALLF.find((x) => x.toLowerCase() === g.fabric.toLowerCase()); if (f) o.fabric = f; else bad.push("Unknown fabric"); }
    if (g.grade) { if (/^[ABCD]$/i.test(g.grade)) o.grade = g.grade.toUpperCase(); else bad.push("Unknown grade"); }
    if (g.mc) { const m = mcFrom(g.mc); if (m) Object.assign(o, m); else bad.push("Unknown machine"); }
    if (g.std) { const s = Number(g.std); if (s > 0) o.std = Math.round((s / 60) * 10000) / 10000; else bad.push("SAM is not a number"); }
    return { line: i + 2, o, bad };
  });
};
const ImportBox = ({ rows, onClose, onSave }) => {
  const [list, setList] = useState(null), [err, setErr] = useState(""), [name, setName] = useState("");
  const have = new Set(rows.map((r) => r.code));
  const take = (aoa, n) => { const p = parse(aoa); setName(n); if (!p) { setList(null); setErr("No “Operation Code” column was found in the first row."); return; }
    const seen = new Set(); p.forEach((x) => { if (x.o.code && seen.has(x.o.code)) x.bad.push("Same code twice"); seen.add(x.o.code); if (!have.has(x.o.code) && !x.o.op) x.bad.push("No English name"); }); setErr(p.length ? "" : "The sheet has no rows."); setList(p); };
  const read = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const X = await import("xlsx"); const wb = X.read(await f.arrayBuffer()); take(X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true }), f.name); } catch (x) { setList(null); setErr("This file could not be read. Use .xlsx, .xls or .csv."); } };
  const heads = Object.values(HEAD).map(([l]) => l), good = (list || []).filter((x) => !x.bad.length);
  const blank = () => toExcel("operation-master-template", heads.map((l, i) => ({ key: i, label: l, raw: true, xl: (r) => r[i] })), SAMPLE, "en");
  return h(Modal, { open: true, onClose, title: "Import Excel", width: 720 },
    h("p", { className: "text-[12.5px] text-gray-600" }, "First row = the column names. A code that exists is updated; a new code is added. The file is read on this computer only."),
    h("div", { className: "mt-3 flex flex-wrap items-center gap-2" }, h("label", { className: "cursor-pointer rounded-md bg-[#0b0f19] px-3 py-1.5 text-[12px] font-semibold text-white" }, h("span", null, "Choose file"), h("input", { type: "file", accept: ".xlsx,.xls,.csv", onChange: read, className: "hidden" })), h(Btn, { onClick: () => take([heads, ...SAMPLE], "sample") }, "Try a sample"), h(Btn, { onClick: blank }, "Get the template"), name && h("span", { "data-no-i18n": true, className: "text-[12px] text-gray-500" }, name)),
    err && h("p", { className: "mt-3 text-[12.5px] text-red-600" }, err),
    list && list.length > 0 && h("div", { className: "mt-3 max-h-[44vh] overflow-auto rounded-lg border border-gray-200" }, h("table", { className: "w-full text-left text-[12px]" }, h("thead", null, h("tr", null, ["Row", "Operation Code", "English Name", "Result"].map((l) => h("th", { key: l, className: "px-3 py-2" }, l)))),
      h("tbody", null, list.map((x) => h("tr", { key: x.line, className: "border-t border-gray-100" }, h("td", { className: "px-3 py-1.5 text-gray-500" }, x.line), h("td", { "data-no-i18n": true, className: "px-3 py-1.5 font-mono font-bold" }, x.o.code || "-"), h("td", { "data-no-i18n": true, className: "px-3 py-1.5" }, x.o.op || (rows.find((r) => r.code === x.o.code) || {}).op || "-"),
        h("td", { className: "px-3 py-1.5 font-semibold " + (x.bad.length ? "text-red-600" : have.has(x.o.code) ? "text-blue-700" : "text-emerald-700") }, x.bad.length ? x.bad.map((b, i) => h("span", { key: b }, (i ? " · " : "") + b)) : have.has(x.o.code) ? "Update" : "New")))))),
    h(Bar, { left: list && list.length > good.length ? "Rows with a problem are left out: " + (list.length - good.length) : null }, h(Btn, { onClick: onClose }, "Cancel"), h(Btn, { tone: "blue", disabled: !good.length, onClick: () => onSave(good.map((x) => x.o)) }, "Import " + good.length)));
};
export { AREAS };
