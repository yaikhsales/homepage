// CE v2 · IE Master Settings → Departments, Categories & Styles: the admin's place for the three lists the Operation Library's
// towers are made of (Gamini, 2026-12-30). Three columns in the towers' order: a department, its own categories, the styles; each
// with its Khmer, English and Chinese name, its place in the order and how many operations use it.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronUp, ChevronDown, Pencil, Plus, EyeOff, GalleryVertical } from "lucide-react";
import { h, Btn, Input, Modal } from "./kit";
import { useSetup } from "./setup";
import { useLib, changeSetup } from "./opStore";
import { DeptIcon, StyleIcon, LOOKS, SHAPES } from "./OpTowers";

const KM = { fontFamily: "'Noto Sans Khmer','Khmer Sangam MN',sans-serif" }; // not the helper-line font: that one is hidden in Khmer
const WORDS = {
  dept: { title: "Departments", add: "Add department", edit: "Edit department" }, cat: { title: "Categories", add: "Add category", edit: "Edit category" }, style: { title: "Styles", add: "Add style", edit: "Edit style" },
};
const swap = (l, i, j) => { const n = l.slice(); [n[i], n[j]] = [n[j], n[i]]; return n; };

const Row = ({ x, first, last, on, pic, code, n, onPick, onUp, onDown, onEdit }) => {
  const names = [h("span", { key: "e", className: "block truncate text-[13.5px] font-bold text-gray-900" }, x.name), h("span", { key: "o", className: "flex min-w-0 items-baseline gap-2 text-[12.5px] text-gray-600" }, x.km && h("span", { style: KM, className: "truncate leading-[1.7]" }, x.km), x.zh && h("span", { className: "shrink-0" }, x.zh))];
  const body = "flex min-w-0 flex-1 items-center gap-3 py-2 pl-3 text-left " + (x.active ? "" : "opacity-50");
  const inside = [pic, h("span", { key: "n", "data-no-i18n": true, className: "min-w-0 flex-1" }, names), code && h("span", { key: "c", "data-no-i18n": true, className: "rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-gray-700" }, code), !x.active && h("span", { key: "h", className: "inline-flex items-center gap-1 text-[11.5px] font-semibold text-gray-600" }, h(EyeOff, { size: 13 }), h("span", null, "Hidden")), h("span", { key: "q", "data-no-i18n": true, className: "w-8 shrink-0 text-right text-[12.5px] tabular-nums text-gray-500" }, n)];
  const mini = (I, label, act, off) => h("button", { type: "button", "aria-label": label, title: label, disabled: off, onClick: act, className: "flex h-8 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-25" }, h(I, { size: 16 }));
  return h("li", { "data-row": x.name, className: "flex min-h-[56px] items-stretch border-b border-gray-100 last:border-0 " + (on ? "bg-blue-50" : "") },
    onPick ? h("button", { type: "button", "aria-pressed": on, onClick: onPick, className: body + (on ? "" : " hover:bg-slate-50") }, inside) : h("div", { className: body }, inside),
    h("span", { className: "flex shrink-0 items-center pl-1 pr-2" }, mini(ChevronUp, "Move up", onUp, first), mini(ChevronDown, "Move down", onDown, last), mini(Pencil, "Edit", onEdit)));
};

const Column = ({ kind, of, list, onAdd, children }) => h("section", { "data-list": kind, className: "flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white" },
  h("div", { className: "flex items-center gap-2 border-b border-gray-200 px-3 py-2.5" }, h("h2", { className: "text-[15px] font-bold text-gray-900" }, WORDS[kind].title), of && h("span", { className: "truncate rounded-full bg-blue-50 px-2 py-0.5 text-[12px] font-semibold text-blue-800" }, of), h("span", { "data-no-i18n": true, className: "text-[12.5px] tabular-nums text-gray-500" }, list.length),
    h("button", { type: "button", onClick: onAdd, className: "ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1.5 text-[12px] font-semibold text-white hover:bg-orange-700" }, h(Plus, { size: 14 }), h("span", null, WORDS[kind].add))),
  list.length ? h("ul", null, children) : h("p", { className: "px-4 py-8 text-center text-[12.5px] text-gray-500" }, "Nothing here yet. Add the first one."));

const F = ({ label, req, children }) => h("label", { className: "block text-[12px]" }, h("span", { className: "mb-0.5 block font-semibold text-gray-700" }, h("span", null, label), req && h("span", { className: "text-red-600" }, " *")), children);
const Editor = ({ kind, x, list, codes, used, onClose, onSave, onDelete }) => {
  const [f, setF] = useState(x || { name: "", km: "", zh: "", active: true, ...(kind === "dept" ? { code: "", look: "factory" } : kind === "style" ? { look: "T-Shirt" } : {}) });
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const name = f.name.trim(), code = (f.code || "").toUpperCase(), key = name.toLowerCase();
  const twin = !!name && (list.some((y) => (!x || y.id !== x.id) && y.name.toLowerCase() === key) || (kind === "cat" && key === "other")), codeTwin = kind === "dept" && !!code && codes.some((c) => c === code && !(x && x.code === c));
  const ok = name && !twin && (kind !== "dept" || (/^[A-Z]{2,4}$/.test(code) && !codeTwin));
  const red = (t) => h("span", { className: "mt-0.5 block text-[11.5px] text-red-600" }, t);
  const pics = kind === "dept" ? LOOKS.map((k) => [k, h(DeptIcon, { look: k, size: 34 })]) : kind === "style" ? SHAPES.map((k) => [k, h(StyleIcon, { shape: k, size: 34 })]) : [];
  return h(Modal, { open: true, onClose, title: x ? WORDS[kind].edit : WORDS[kind].add, width: 500 }, h("form", { className: "space-y-3", onSubmit: (e) => { e.preventDefault(); if (ok) onSave({ ...f, name, km: f.km.trim(), zh: f.zh.trim(), ...(kind === "dept" && { code }) }); } },
    h("div", { className: "grid gap-3 " + (kind === "dept" ? "grid-cols-[1fr_110px]" : "") }, h(F, { label: "English Name", req: true }, h(Input, { autoFocus: true, value: f.name, maxLength: 40, onChange: set("name") }), twin && red("This name is already in the list.")),
      kind === "dept" && h(F, { label: "Code letters", req: true }, h(Input, { value: code, maxLength: 4, onChange: (e) => setF((v) => ({ ...v, code: e.target.value.replace(/[^a-z]/gi, "").toUpperCase() })), className: "font-mono font-bold" }), codeTwin && red("These letters are already used."))),
    kind === "dept" && code.length > 1 && h("p", { className: "text-[12px] text-gray-600" }, h("span", null, "New operations get codes like"), " ", h("b", { "data-no-i18n": true, className: "font-mono" }, code + "-0001")),
    h("div", { className: "grid gap-3 sm:grid-cols-2" }, h(F, { label: "Khmer Name" }, h(Input, { value: f.km, maxLength: 60, onChange: set("km"), style: KM })), h(F, { label: "Chinese Name" }, h(Input, { value: f.zh, maxLength: 40, onChange: set("zh") }))),
    pics.length > 0 && h("div", { role: "group", "aria-label": "Picture" }, h("span", { className: "mb-1 block text-[12px] font-semibold text-gray-700" }, "Picture"), h("div", { className: "flex flex-wrap gap-1.5" }, pics.map(([k, pic]) => h("button", { key: k, type: "button", "aria-label": k, "aria-pressed": f.look === k, onClick: () => setF((v) => ({ ...v, look: k })), className: "rounded-xl border-2 p-1 " + (f.look === k ? "border-blue-600 bg-blue-50" : "border-transparent hover:bg-gray-100") }, pic)))),
    h("label", { className: "flex items-center gap-2 text-[12.5px]" }, h("input", { type: "checkbox", checked: f.active, onChange: () => setF((v) => ({ ...v, active: !v.active })) }), h("span", null, "Show in the Operation Library")),
    x && used > 0 && h("p", { className: "text-[12px] text-gray-600" }, "Used by " + used + " operations, so it cannot be deleted. Untick the box above to hide it."),
    h("div", { className: "flex items-center gap-2 pt-1" }, x && h("button", { type: "button", disabled: used > 0, onClick: onDelete, className: "mr-auto rounded-md px-2 py-1.5 text-[12px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40" }, "Delete"),
      h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { type: "submit", disabled: !ok, className: "rounded-md bg-orange-600 px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-orange-700 disabled:opacity-40" }, "Save")))));
};

let PICK = "Sewing"; // the department last looked at (its id)
export const LibSetup = ({ toast }) => {
  const navigate = useNavigate(), v = useSetup(), [rows] = useLib();
  const [pick, setPick] = useState(PICK), [box, setBox] = useState(null); // box = { kind, x }
  const d = v.depts.find((y) => y.id === pick) || v.depts[0], choose = (id) => setPick((PICK = id));
  const lists = { dept: v.depts, cat: d.cats, style: v.styles };
  const put = (kind, list, ren) => changeSetup(kind === "dept" ? { ...v, depts: list } : kind === "style" ? { ...v, styles: list } : { ...v, depts: v.depts.map((y) => (y.id === d.id ? { ...y, cats: list } : y)) }, ren);
  const uses = (kind, x) => rows.filter((r) => (kind === "dept" ? r.dept === x.name : kind === "cat" ? r.dept === d.name && r.cat === x.name : r.garment === x.name)).length;
  const save = (o) => { const { kind, x } = box, list = lists[kind];
    if (x) put(kind, list.map((y) => (y.id === x.id ? { ...y, ...o } : y)), x.name === o.name ? {} : { [kind]: kind === "cat" ? [d.name, x.name, o.name] : [x.name, o.name] });
    else { const id = list.some((y) => y.id === o.name) ? o.name + " " + Date.now() : o.name; put(kind, [...list, { ...o, id, ...(kind === "dept" && { cats: [] }) }]); if (kind === "dept") choose(id); }
    setBox(null); toast("Saved in this browser (training demo)"); };
  const drop = () => { const { kind, x } = box; if (kind === "dept" && v.depts.length < 2) { toast("Keep at least one department."); return; } put(kind, lists[kind].filter((y) => y.id !== x.id)); setBox(null); toast("Deleted from the list"); };
  const col = (kind, pic) => { const list = lists[kind]; return h(Column, { kind, of: kind === "cat" ? d.name : null, list, onAdd: () => setBox({ kind }) }, list.map((x, i) => h(Row, { key: x.id, x, first: !i, last: i === list.length - 1, pic: pic && pic(x), code: x.code, n: uses(kind, x), on: kind === "dept" && x.id === d.id, onPick: kind === "dept" ? () => choose(x.id) : null, onUp: () => put(kind, swap(list, i, i - 1)), onDown: () => put(kind, swap(list, i, i + 1)), onEdit: () => setBox({ kind, x }) }))); };
  return h("div", null,
    h("div", { className: "mb-3 flex flex-wrap items-center gap-x-4 gap-y-2" }, h("p", { className: "min-w-0 flex-1 basis-[320px] text-[13px] text-gray-700" }, "Admin sets these lists first. The Operation Library and the Operation Master then offer only what is here, in this order. The number is how many operations use it."),
      h("button", { type: "button", onClick: () => navigate("/dashboard/ce/standard-time-library"), className: "inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-gray-800 hover:bg-gray-50" }, h(GalleryVertical, { size: 15 }), h("span", null, "Open Operation Library"))),
    h("div", { className: "grid items-start gap-3", style: { gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))" } }, col("dept", (x) => h(DeptIcon, { key: "p", look: x.look, size: 34 })), col("cat"), col("style", (x) => h(StyleIcon, { key: "p", shape: x.look, size: 32 }))),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; these lists are kept in this browser only."),
    box && h(Editor, { kind: box.kind, x: box.x, list: lists[box.kind], codes: v.depts.map((y) => y.code), used: box.x ? uses(box.kind, box.x) : 0, onClose: () => setBox(null), onSave: save, onDelete: drop }));
};
