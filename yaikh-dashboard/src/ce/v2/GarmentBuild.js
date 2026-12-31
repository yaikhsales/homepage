// CE v2 · Garment Analysis: one garment built from the operations of the library (Gamini, 2026-12-31). Department, category, style and
// operation stand as in the Operation Library; an operation is dragged or pushed into the last column, the garment, which runs from
// cutting to packing. It is confirmed and saved, can be opened again to take operations out or put them back, and a double click
// on an operation opens its motion codes and versions.
import { useMemo, useState } from "react";
import { Search, Plus, Trash2, ChevronUp, ChevronDown, Undo2, Pencil, Check, Puzzle, GripVertical, X } from "lucide-react";
import { usePaPageContext } from "../../chatbot/page-context";
import { h, Shell, Btn, Input, Select, Modal, useToast, IE_TEAM, fmt } from "./kit";
import { useLib, opOf, versionsOf, mainOf, nameIn } from "./opStore";
import { useLang } from "./opKit";
import { DEPTS, STYLES, catsOf, firstDept, isShown, useSetup } from "./setup";
import { Towers, DeptIcon, StyleIcon, inOrder, forStyle, stylesOf, shortOp } from "./OpTowers";
import { FlowTabs, TABS } from "./Flow";
import { setFlow, useFlow } from "./flowStore";
import { Split } from "./Split";
import { OpPanel } from "./OpPanel";
import { useWidth, useRoom } from "./StdTime";
import { useGarments, garmentOf, isOpen, addOp, dropOp, moveOp, stepOp, useVersionIn as putVersion, canUndo, undo, confirmGarment, editGarment, cancelEdit, newStyle, ownStyles, lineOpsOf, minutes, recOf, isMainIn, styleFor } from "./garmentStore";

const raw = { "data-no-i18n": true };
const KM = { fontFamily: "'Noto Sans Khmer','Khmer Sangam MN',sans-serif" };
const clock = (min) => fmt(min, 2) + " min";
const F = ({ label, children }) => h("label", { className: "block text-[12px]" }, h("span", { className: "mb-0.5 block font-semibold text-gray-700" }, label), children);

const NewStyle = ({ styles, onClose, onSave }) => { const [f, setF] = useState(() => { let n = 11; while (styles.some((s) => s.fsn === "YAIGA" + n)) n += 1; return { fsn: "YAIGA" + n, garment: STYLES[0], qty: 1000, from: "" }; });
  const dup = styles.some((s) => s.fsn.toLowerCase() === f.fsn.trim().toLowerCase()), ok = f.fsn.trim() && !dup;
  return h(Modal, { open: true, onClose, title: "New style", width: 440 }, h("form", { className: "space-y-3", onSubmit: (e) => { e.preventDefault(); if (ok) onSave({ fsn: f.fsn.trim(), garment: f.garment, qty: Math.max(1, Number(f.qty) || 1) }, styles.find((s) => s.fsn === f.from)); } },
    h(F, { label: "Style number" }, h(Input, { value: f.fsn, maxLength: 20, autoFocus: true, onChange: (e) => setF({ ...f, fsn: e.target.value.toUpperCase() }) })), dup && h("p", { className: "text-[12px] text-red-600" }, "This style number is already used."),
    h("div", { className: "grid grid-cols-2 gap-3" }, h(F, { label: "Style" }, h(Select, { value: f.garment, onChange: (v) => setF({ ...f, garment: v }), className: "w-full", options: STYLES })), h(F, { label: "Pieces" }, h(Input, { type: "number", min: 1, value: f.qty, onChange: (e) => setF({ ...f, qty: e.target.value }) }))),
    h(F, { label: "Start from" }, h(Select, { value: f.from, onChange: (v) => setF({ ...f, from: v }), className: "w-full", options: [{ value: "", label: "An empty garment" }, ...styles.map((s) => ({ value: s.fsn, label: s.fsn + " · " + s.garment }))] })),
    h("div", { className: "flex justify-end gap-2" }, h(Btn, { onClick: onClose }, "Cancel"), h("button", { type: "submit", disabled: !ok, className: "rounded-md bg-blue-600 px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-40" }, "Create")))); };

/** The fifth column: the garment's operations by department. */
const Garment = ({ s, g, height, open, drag, setDrag, onOpen, onDrop, sel, setSel, foot }) => {
  const lang = useLang(), [over, setOver] = useState(null), depts = [...new Set(g.list.map((it) => recOf(it).dept))], total = minutes(g.list), hot = !!drag && open;
  let n = 0;
  const drop = (before) => (e) => { e.preventDefault(); e.stopPropagation(); setOver(null); const t = e.dataTransfer.getData("text/plain"); if (t.startsWith("op:")) onDrop(t.slice(3), before); };
  const allow = (k) => (e) => { if (!hot) return; e.preventDefault(); e.stopPropagation(); if (over !== k) setOver(k); };
  const small = (I, label, on, off, cls = "hover:text-gray-900") => h("button", { type: "button", "aria-label": label, title: label, disabled: off, onClick: (e) => { e.stopPropagation(); on(); }, onDoubleClick: (e) => e.stopPropagation(), className: "flex h-7 w-6 items-center justify-center rounded text-gray-400 hover:bg-gray-100 disabled:opacity-25 " + cls }, h(I, { size: 14 }));
  return h("section", { "data-garment": s.fsn, onDragOver: allow("end"), onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }, onDrop: drop(null), className: "flex min-w-0 flex-col rounded-2xl border-2 bg-white shadow-sm " + (hot ? "border-blue-500" : open ? "border-blue-200" : "border-emerald-300"), style: height ? { height } : undefined },
    h("div", { className: "flex items-center gap-2 border-b border-gray-100 px-3 py-2.5" }, h(StyleIcon, { g: styleFor(s.garment), size: 30, color: "#1d4ed8" }), h("div", { className: "min-w-0 flex-1" }, h("h3", { className: "truncate text-[14px] font-extrabold leading-tight text-gray-900" }, h("span", raw, s.fsn), " ", h("span", { className: "font-semibold text-gray-600" }, s.garment)),
        h("div", { className: "text-[12px] text-gray-500" }, h("b", { ...raw, className: "text-gray-900" }, g.list.length), " ", h("span", null, "operations"), h("span", raw, " · "), h("b", { ...raw, "data-total": true, className: "tabular-nums text-gray-900" }, clock(total)))),
      h("span", { "data-state": g.ok ? (open ? "edit" : "ok") : "draft", className: "shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold " + (open ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800") }, g.ok ? (open ? "Editing" : "Confirmed") : "Draft")),
    h("div", { className: "min-h-0 flex-1 overflow-y-auto", style: { scrollBehavior: "auto", minHeight: 180 } },
      !g.list.length ? h("div", { className: "flex h-full min-h-[180px] items-center justify-center px-8 text-center text-[13px] text-gray-500" }, "Drag operations here, or press + beside an operation.") :
      depts.map((d) => { const mine = g.list.filter((it) => recOf(it).dept === d);
        return h("div", { key: d, "data-group": d }, h("div", { className: "sticky top-0 z-10 flex items-center gap-2 border-b border-gray-100 bg-slate-50 px-3 py-1.5" }, h(DeptIcon, { d, size: 22 }), h("b", { className: "text-[12.5px] text-gray-900" }, d), h("span", { ...raw, className: "text-[12px] text-gray-500" }, mine.length), h("span", { ...raw, className: "ml-auto text-[12px] font-semibold tabular-nums text-gray-700" }, clock(minutes(mine)))),
          mine.map((it, i) => { const r = recOf(it), on = sel === it.code; n += 1;
            return h("div", { key: it.code, "data-in": it.code, tabIndex: 0, role: "button", "aria-label": nameIn(r, lang), draggable: open, onDragStart: (e) => { e.dataTransfer.effectAllowed = "copyMove"; e.dataTransfer.setData("text/plain", "op:" + it.code); setDrag(it.code); }, onDragEnd: () => { setDrag(null); setOver(null); }, onDragOver: allow(it.code), onDrop: drop(it.code),
              onClick: () => setSel(it.code), onDoubleClick: () => onOpen(it), onKeyDown: (e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter") { e.preventDefault(); onOpen(it); } else if (open && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); dropOp(s, it.code); } },
              className: "group flex cursor-pointer items-center gap-2 border-b border-t-2 border-b-gray-100 py-1.5 pl-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 " + (hot && over === it.code && drag !== it.code ? "border-t-blue-600 " : "border-t-transparent ") + (on ? "bg-blue-50" : "hover:bg-slate-50") + (drag === it.code ? " opacity-40" : "") },
              open ? h(GripVertical, { size: 14, "aria-hidden": true, className: "shrink-0 cursor-grab text-gray-300 group-hover:text-gray-500" }) : null, h("span", { ...raw, className: "w-5 shrink-0 text-right text-[11.5px] tabular-nums text-gray-400" }, n),
              h("div", { ...raw, className: "min-w-0 flex-1", title: [r.km, r.op, r.zh].filter(Boolean).join("  ·  ") }, h("div", { style: KM, className: "truncate text-[13px] font-bold leading-[1.55] text-gray-900" }, r.km || shortOp(r)), h("div", { className: "truncate text-[12px] leading-snug text-gray-600" }, shortOp(r))),
              h("div", { className: "shrink-0 text-right" }, h("div", { ...raw, className: "text-[13.5px] font-bold tabular-nums text-gray-900" }, it.smv ? fmt(it.smv * 60, 1) + " s" : "–"), versionsOf(r).length > 1 && h("span", { ...raw, "data-ver": it.v, className: "rounded px-1 text-[11px] font-bold " + (isMainIn(it) ? "bg-gray-100 text-gray-600" : "bg-blue-600 text-white") }, "V" + it.v)),
              h("div", { className: "flex shrink-0 items-center" }, small(Puzzle, "Motion codes", () => onOpen(it), false, "hover:text-violet-700"), open && h("span", { className: "flex flex-col" }, h("button", { type: "button", "aria-label": "Move up", disabled: !i, onClick: (e) => { e.stopPropagation(); stepOp(s, it.code, -1); }, className: "text-gray-400 hover:text-gray-900 disabled:opacity-25" }, h(ChevronUp, { size: 14 })), h("button", { type: "button", "aria-label": "Move down", disabled: i === mine.length - 1, onClick: (e) => { e.stopPropagation(); stepOp(s, it.code, 1); }, className: "text-gray-400 hover:text-gray-900 disabled:opacity-25" }, h(ChevronDown, { size: 14 }))), open && small(Trash2, "Take out", () => dropOp(s, it.code), false, "hover:text-red-600"))); })); })),
    foot);
};

let LAST = { dept: "Cutting", cat: "", style: null, op: "" };
export const GarmentBuild = ({ styles, taken }) => {
  useGarments(); useSetup(); const x = useFlow(), [toast, toastNode] = useToast(), [rows] = useLib(), [space, width] = useWidth(), beside = width >= 1180, size = width < 640 ? "phone" : width < 900 ? "mid" : "full";
  const [under, room] = useRoom(width), tall = Math.max(440, room - 132), [q, setQ] = useState(""), [at, setAt] = useState(LAST), go = (p) => setAt((y) => (LAST = { ...y, ...p }));
  const all = [...ownStyles(styles), ...styles], s = all.find((y) => y.fsn === x.style) || all[0], g = garmentOf(s), open = isOpen(g);
  const [drag, setDrag] = useState(null), [sel, setSel] = useState(""), [box, setBox] = useState(null), [by, setBy] = useState(IE_TEAM[0]);
  const has = useMemo(() => new Set(g.list.map((it) => it.code)), [g.list]);
  // the library stands on the garment's own style until the user turns it
  const dept = DEPTS.includes(at.dept) ? at.dept : at.dept ? firstDept() : "", styleNow = at.style === null ? styleFor(s.garment) : at.style, style = styleNow && !stylesOf(rows).includes(styleNow) ? "" : styleNow;
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = useMemo(() => inOrder((words.length ? rows.filter((r) => { const t = [r.code, r.op, r.km, r.zh, r.garment, r.machine, r.part, r.cat, r.dept].join(" ").toLowerCase(); return words.every((w) => t.includes(w)); }) : rows).filter(isShown)), [rows, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const listed = useMemo(() => stylesOf(rows), [rows]);
  const cats = useMemo(() => { const used = [...new Set(found.filter((r) => !dept || r.dept === dept).map((r) => r.cat))], own = dept ? catsOf(dept).filter((c) => c !== "Other") : []; return [...own, ...used.filter((c) => !own.includes(c))]; }, [found, dept]), cat = cats.includes(at.cat) ? at.cat : "";
  const shown = found.filter((r) => (!dept || r.dept === dept) && (!cat || r.cat === cat) && forStyle(r, style)), one = shown.find((r) => r.id === at.op) || shown[0];
  const search = (v) => { if (v.trim() && !q.trim()) go({ dept: "", cat: "", style: "" }); setQ(v); };
  const push = (r, before) => { if (!open) return; if (addOp(s, r, before)) setSel(r.code); };
  const dropped = (code, before) => { if (!open) return; if (has.has(code)) moveOp(s, code, before); else { const r = opOf(code); if (r) push(r, before); } setDrag(null); };
  const line = lineOpsOf(g.list).length, total = minutes(g.list);
  usePaPageContext({ page: "Garment Analysis", section: s.fsn, summary: `${s.fsn} ${s.garment}: ${g.list.length} operations, ${fmt(total, 2)} min, ${g.ok ? (open ? "open for editing" : "confirmed by " + g.by + " on " + g.date) : "draft"}. ` + DEPTS.map((d) => { const m = g.list.filter((it) => recOf(it).dept === d); return m.length ? d + " " + m.length + " (" + fmt(minutes(m), 2) + " min)" : ""; }).filter(Boolean).join(", ") + "." });
  const pick = { has: (c) => has.has(c), add: (r) => push(r), take: (c) => dropOp(s, c), open: (r) => setBox({ kind: "motions", code: r.code, r }), locked: !open, drag: setDrag };
  const confirm = () => { confirmGarment(s, by); taken(s.fsn); toast("Confirmed and saved. The cost and the line now use this list."); };
  const foot = h("div", { className: "border-t border-gray-100 px-3 py-2.5" }, open ? h("div", { className: "flex flex-wrap items-center gap-2" },
      h(Btn, { onClick: () => undo(s), disabled: !canUndo(s.fsn) }, h(Undo2, { size: 13 }), h("span", null, "Undo")), g.ok && h(Btn, { onClick: () => cancelEdit(s) }, h(X, { size: 13 }), h("span", null, "Cancel")),
      h("span", { className: "ml-auto flex items-center gap-2" }, h(Select, { value: by, onChange: setBy, options: IE_TEAM, className: "max-w-[130px]" }), h("button", { type: "button", "data-confirm": true, disabled: !line, onClick: confirm, className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-40" }, h(Check, { size: 15 }), h("span", null, "Confirm and save"))),
      !line && h("p", { className: "w-full text-right text-[12px] text-gray-500" }, "Add at least one sewing operation to confirm."))
    : h("div", { className: "flex items-center gap-2" }, h("span", { className: "min-w-0 text-[12px] leading-snug text-gray-600" }, h("span", null, "Confirmed by"), h("b", { ...raw, className: "text-gray-900" }, " " + g.by + " "), h("span", { ...raw, className: "whitespace-nowrap" }, g.date)), h("button", { type: "button", "data-edit": true, onClick: () => editGarment(s), className: "ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-gray-800 hover:bg-gray-50" }, h(Pencil, { size: 14 }), h("span", null, "Edit"))));
  // an operation dragged out of the garment and dropped on the library goes back
  const back = !!drag && open && has.has(drag);
  const towers = (w) => h("div", { onDragOver: back ? (e) => e.preventDefault() : undefined, onDrop: back ? (e) => { e.preventDefault(); dropOp(s, drag); setDrag(null); } : undefined, className: "rounded-2xl " + (back ? "ring-2 ring-red-300" : "") },
    h(Towers, { pick, rows: found, cats, styles: listed, dept, cat, style, op: one ? one.id : "", size, roomy: w >= 1180, height: beside ? tall : size === "phone" ? 330 : 380, setDept: (d) => go({ dept: d, cat: "" }), setCat: (c) => go({ cat: c }), setStyle: (v) => go({ style: v }), setOp: (id) => go({ op: id }) }));
  const garment = () => h(Garment, { s, g, open, drag, setDrag, sel, setSel, foot, height: beside ? tall + 38 : undefined, onDrop: dropped, onOpen: (it) => setBox({ kind: "motions", code: it.code, r: recOf(it), it }) });
  return h(Shell, { km: "ការវិភាគសម្លៀកបំពាក់", title: "Garment Analysis", wide: true }, toastNode, h(FlowTabs, { now: "garment-analysis", tabs: TABS.ga }),
    h("div", { ref: space },
      h("div", { className: "mb-3 flex flex-wrap items-center gap-2" },
        h("label", { className: "flex items-center gap-2 text-[12.5px] font-semibold text-gray-600" }, h("span", null, "Garment"), h("select", { "data-pick-garment": true, value: s.fsn, onChange: (e) => { setFlow({ style: e.target.value, open: true }); go({ style: null }); setSel(""); }, className: "rounded-lg border border-gray-300 bg-white px-2 py-2 text-[13px] font-semibold text-gray-900" }, all.map((y) => h("option", { key: y.fsn, value: y.fsn }, y.fsn + " · " + y.garment)))),
        h("button", { type: "button", onClick: () => setBox({ kind: "new" }), className: "inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[12.5px] font-semibold text-gray-800 hover:bg-gray-50" }, h(Plus, { size: 14 }), h("span", null, "New style")),
        h("div", { className: "flex w-full items-center rounded-lg border border-gray-300 bg-white pl-3 pr-1 sm:w-72" }, h(Search, { size: 15, className: "text-gray-400" }), h("input", { value: q, onChange: (e) => search(e.target.value), "aria-label": "Search", placeholder: "Search code, name, machine or style…", className: "min-w-0 flex-1 bg-transparent px-2 py-2 text-[13px] outline-none" }), q && h("button", { type: "button", onClick: () => { setQ(""); go({ style: null, dept: "Cutting" }); }, "aria-label": "Clear", className: "px-2 text-[16px] leading-none text-gray-400 hover:text-gray-700" }, "×")),
        h("p", { className: "text-[12.5px] text-gray-600" }, open ? "Drag an operation into the garment or press +. Double click opens its motion codes." : "This garment is confirmed. Click Edit to change its operations.")),
      h("div", { ref: under }),
      beside ? h(Split, { id: "garment", width, def: Math.round(Math.max(360, Math.min(560, width * 0.32))), minL: 790, minR: 340, left: towers, right: garment }) : h("div", { className: "grid gap-3" }, towers(width), garment()),
      h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; garments are kept in this browser only.")),
    box && box.kind === "new" && h(NewStyle, { styles: all, onClose: () => setBox(null), onSave: (m, from) => { newStyle(m, from); setFlow({ style: m.fsn, open: true }); go({ style: null }); setBox(null); toast("Style " + m.fsn + " created"); } }),
    box && box.kind === "motions" && (() => { const it = g.list.find((y) => y.code === box.code); const wide = Math.min(1180, width); return h(Modal, { open: true, onClose: () => setBox(null), title: "Motion codes and versions", width: 1180 }, h("div", { className: "-m-4 overflow-hidden rounded-b-xl" }, h(OpPanel, { key: box.code, r: box.r, w: wide, height: beside ? Math.max(480, Math.min(720, window.innerHeight - 90)) : undefined, use: { fsn: s.fsn, v: it ? it.v : mainOf(box.r), locked: !open || !it, away: !it, onUse: (v) => it && putVersion(s, it.code, v) } }))); })());
};
