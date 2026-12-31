// CE · Machine Layout — one line's layout sheet on one screen, after the factory's real "Machine LayOut" form
// (Gamini 2026-12-30): the same header, buttons, station rows and per-operation figures, arranged for today's
// screens — sheet or floor plan in the middle, the operations' output beside it. Function buttons left,
// Undo / Cancel / Save at the right end. Changes stay in the tab (training demo, TEST FACTORY CO LTD).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus2, Pencil, Scissors, ClipboardPaste, Trash2, Undo2, ListPlus, UserPlus, Copy, ArrowDown01, Wand2, Printer, FileDown, Film, Search, Eraser, Users, LayoutGrid, Table2 } from "lucide-react";
import { usePaPageContext } from "../../chatbot/page-context";
import { PlanSteps } from "./opKit";
import { ceProd } from "./Production";
import { useTranslation } from "../../translate/TranslationContext";
import { Sketch } from "../sketches";
import { h, Shell, Btn, Input, Select, Modal, useToast, useWidth, fmt, today, FACTORY, IE_TEAM } from "./kit";
import { WORKERS, put, useStore, wName, lineAttendance, readSheet, autoArrange, newLine, applyPlan, sentPlan, mcode, targetPcs, skillPct, gradeOf, opName, dayTarget } from "./machineStore";

const CE = "/dashboard/ce";
const GRADE = { A: ["#047857", "#ecfdf5"], B: ["#1d4ed8", "#eff6ff"], C: ["#b45309", "#fffbeb"], D: ["#b91c1c", "#fef2f2"] };
const Grade = ({ g }) => (g ? h("span", { "data-no-i18n": true, className: "inline-block min-w-[20px] rounded px-1 text-center text-[11px] font-bold", style: { color: GRADE[g][0], background: GRADE[g][1] } }, g) : null);
const pctCls = (p) => (p == null ? "text-gray-300" : p >= 100 ? "text-blue-700 font-bold" : p < 50 ? "text-red-600 font-semibold" : "text-gray-800");
const sec = (v) => fmt(v, 2);

export const LayoutTabs = ({ at }) => {
  const navigate = useNavigate();
  return h("div", { className: "flex rounded-lg bg-gray-200/70 p-0.5" }, [["sheet", "Layout sheet", "/machine-layout"], ["lines", "All lines", "/machine-layout/all/lines"]].map(([k, l, p]) =>
    h("button", { key: k, onClick: () => navigate(CE + p), className: "rounded-md px-3 py-1.5 text-[12.5px] font-semibold " + (at === k ? "bg-white text-gray-900 shadow-sm" : "text-gray-600") }, l)));
};

const Tool = ({ icon, label, onClick, on, disabled, tone }) => h("button", { type: "button", onClick, disabled, className: "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap disabled:opacity-40 " + (on ? "border-amber-500 bg-amber-50 text-amber-800" : tone === "red" ? "border-gray-200 bg-white text-red-600 hover:bg-red-50" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50") }, h(icon, { size: 14 }), h("span", null, label));
const Sep = () => h("span", { className: "hidden md:block w-px self-stretch bg-gray-200 mx-0.5" });

export const LayoutSheet = ({ li }) => {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const st = useStore();
  const [toast, toastNode] = useToast();
  const newest = useMemo(() => [...st.lines].filter((l) => l.sheet).sort((a, b) => (a.sheet.date < b.sheet.date ? 1 : a.sheet.date > b.sheet.date ? -1 : b.id - a.id))[0], [st.lines]);
  const saved = (li != null && st.lines.find((l) => l.id === li)) || newest;
  const [draft, setDraft] = useState(null), [hist, setHist] = useState([]);
  const line = draft && draft.id === saved.id ? draft : saved;
  const editing = line === draft;
  const [sel, setSel] = useState(null), [cut, setCut] = useState(null), [box, setBox] = useState(null), [q, setQ] = useState("");
  const [view, setView] = useState("sheet"), [focus, setFocus] = useState(null), [plan, setPlan] = useState(null);
  useEffect(() => { setDraft(null); setHist([]); setSel(null); setCut(null); setFocus(null);
    const p = sentPlan(saved.id); setPlan(p); if (p && !p.made) { setHist([saved]); setDraft(applyPlan(saved, p)); } }, [saved.id]); // eslint-disable-line react-hooks/exhaustive-deps
  usePaPageContext({ page: "Machine Layout", section: line.name });

  const R = useMemo(() => readSheet(line), [line]);
  const att = useMemo(() => lineAttendance(line, today()), [line]);
  const absent = useMemo(() => new Set(line.planned ? [] : att.rows.filter((r) => r.worker && !r.scan).map((r) => r.no)), [att, line.planned]);
  const row = R.rows.find((r) => r.key === sel) || null;
  const slotNo = row ? row.no : sel && /^s\d+$/.test(sel) ? Number(sel.slice(1)) : null;

  const change = (fn) => { setHist((x) => [...x.slice(-30), line]); setDraft(fn(line)); };
  const slotsOf = (fn) => change((l) => ({ ...l, slots: l.slots.map(fn) }));
  const head = (k, v) => change((l) => ({ ...l, sheet: { ...l.sheet, [k]: v }, ...(k === "style" ? { style: v } : {}) }));
  const undo = () => { if (!hist.length) return; const prev = hist[hist.length - 1]; setHist(hist.slice(0, -1)); setDraft(prev === saved ? { ...prev } : prev); };
  const cancel = () => { setDraft(null); setHist([]); setCut(null); setPlan(null); };
  const save = () => { put((x) => ({ ...x, lines: x.lines.map((l) => (l.id === line.id ? { ...line } : l)) })); setDraft(null); setHist([]); setCut(null); setPlan(null); toast("Layout saved (demo)"); };
  const guard = (fn) => () => (editing && hist.length ? toast("Save or cancel your changes first") : fn());

  const dropTask = (s, n) => { const tasks = s.tasks.filter((x) => x !== n); return tasks.length ? { ...s, tasks } : { ...s, tasks: [], op: null, worker: null }; };
  const cutRow = () => { if (!row) return; setCut(row.op); slotsOf((s) => (s.no === row.no ? dropTask(s, row.op.no) : s)); setSel(null); };
  const paste = () => { if (!cut || slotNo == null) return; const o = cut; slotsOf((s) => (s.no === slotNo && !(s.tasks || []).includes(o.no) ? { ...s, tasks: [...(s.tasks || []), o.no], mtype: s.mtype || o.mc, op: s.op || o.code + " " + o.en } : s)); setCut(null); };
  const delRow = () => { if (!row) return; slotsOf((s) => (s.no === row.no ? dropTask(s, row.op.no) : s)); setSel(null); };
  const addTarget = (o) => { const free = line.slots.find((s) => !(s.tasks || []).length); const t = { tasks: [o.no], op: o.code + " " + o.en, mtype: o.mc };
    change((l) => ({ ...l, slots: free ? l.slots.map((s) => (s.no === free.no ? { ...s, ...t, machine: s.mtype === o.mc ? s.machine : null } : s)) : [...l.slots, { no: l.slots.length + 1, machine: null, worker: null, ...t }], half: free ? l.half : Math.ceil((l.slots.length + 1) / 2) }));
    toast("Station " + (free ? free.no : line.slots.length + 1) + " added"); };
  const setWorker = (w) => { const no = slotNo; slotsOf((s) => (s.no === no ? { ...s, worker: w } : w && s.worker === w ? { ...s, worker: (line.slots.find((x) => x.no === no) || {}).worker || null } : s)); setBox(null); };
  const refresh = () => { const at = (s) => (s.tasks && s.tasks.length ? Math.min(...s.tasks.map((n) => line.catalog.findIndex((o) => o.no === n))) : 999); change((l) => ({ ...l, slots: [...l.slots].map((s, i) => [s, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([s], i) => ({ ...s, no: i + 1 })) })); setSel(null); toast("Stations sorted in operation order"); };
  const arrange = () => { const taken = new Set(st.lines.filter((l) => l.id !== line.id).flatMap((l) => l.slots.map((s) => s.worker)).filter(Boolean)); const pool = WORKERS.filter((w) => !taken.has(w.id)).map((w) => w.id);
    const next = autoArrange(line, pool); if (next === line) { toast("These people are already in the best places"); return; } change(() => next); toast("Workers arranged: " + fmt(R.real, 0) + " → " + fmt(readSheet(next).real, 0) + " pcs/hour"); };
  const clear = () => { slotsOf((s) => ({ ...s, tasks: [], op: null, worker: null })); setBox(null); setSel(null); };
  const create = (from, header) => { const id = Math.max(...st.lines.map((l) => l.id)) + 1; put((x) => ({ ...x, lines: [...x.lines, newLine(from, id, header)] })); setBox(null); navigate(CE + "/machine-layout/" + id + "/sheet"); };
  const found = q.trim() ? st.lines.filter((l) => l.sheet && (l.name + l.sheet.invoice + l.sheet.style + l.sheet.buyerStyle).toLowerCase().includes(q.trim().toLowerCase())) : [];
  const goLine = (id) => guard(() => { setQ(""); navigate(CE + "/machine-layout/" + id + "/sheet"); })();
  const sh = line.sheet;
  const root = useRef(null); const w = useWidth(root); // the real width (the PA panel may be open beside it)
  const cols = (n) => ({ display: "grid", gridTemplateColumns: "repeat(" + n + ", minmax(0,1fr))" });

  // ---- header fields -------------------------------------------------------------------------------
  const F = (label, k, type, extra) => h("label", { key: label, className: "block min-w-0" }, h("span", { className: "block text-[10.5px] font-semibold text-gray-500 leading-tight" }, label),
    editing && k ? (type === "pre" ? h(Select, { value: sh[k], onChange: (v) => head(k, v), options: IE_TEAM, className: "w-full" }) : h(Input, { type: type || "text", value: sh[k], onChange: (e) => head(k, type === "number" ? Number(e.target.value) : e.target.value), className: "!py-1 !px-2" }))
      : h("span", { "data-no-i18n": true, className: "block truncate text-[13px] font-semibold text-gray-900" }, (extra ? extra(sh[k]) : sh[k]) || "—"));

  const need = R.sam / 60;
  // order quantity: the Operation List's, when this style is there; else the sheet's own
  const listed = ceProd().styles.find((s) => s.fsn === sh.style), qty = (listed ? listed.qty : sh.qty) || 0, perDay = dayTarget(R.stations, sh.ieSam);
  const kpis = [["Stations", R.stations + " / " + line.slots.length, "", ""], ["SAM of all operations", fmt(need, 2) + " min", need > sh.ieSam ? "text-red-600" : "text-emerald-700", ["Target", ": " + fmt(sh.ieSam, 2) + " min"]],
    ["Line balance", fmt(R.balance, 1) + "%", R.balance >= 70 ? "text-emerald-700" : R.balance >= 55 ? "text-amber-700" : "text-red-600", ""],
    ["Estimated output", fmt(R.out, 0), "text-blue-700", ["pcs / hour", ""]], ["With these workers", fmt(R.real, 0), "text-gray-900", ["pcs / hour", ""]],
    ["Days for this order", R.real >= 1 ? fmt(qty / (R.real * 8), 1) : "—", "text-gray-900", ["8 hours a day", ""]]];

  return h(Shell, { km: "ប្លង់ម៉ាស៊ីន", title: "Machine Layout", wide: true }, toastNode, h(PlanSteps, { now: 3, guard }), h("div", { ref: root },
    // line picker
    h("div", { className: "flex flex-wrap items-center gap-2 mb-3" }, h(LayoutTabs, { at: "sheet" }),
      h("div", { className: "flex gap-1.5 overflow-x-auto max-w-full" }, st.lines.filter((l) => l.sheet).map((l) => h("button", { key: l.id, onClick: () => l.id !== line.id && goLine(l.id), className: "rounded-lg border px-2.5 py-1 text-left leading-tight whitespace-nowrap " + (l.id === line.id ? "border-amber-600 bg-amber-600 text-white" : "border-gray-200 bg-white text-gray-700") }, h("span", { className: "block text-[12px] font-bold" }, l.name), h("span", { "data-no-i18n": true, className: "block text-[10.5px] opacity-80" }, l.style)))),
      h("div", { className: "relative ml-auto w-full sm:w-60" }, h(Search, { size: 14, className: "absolute left-2 top-2.5 text-gray-400" }), h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search invoice or style…", className: "!pl-7" }),
        q.trim() && h("div", { className: "absolute z-20 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg" }, found.length ? found.map((l) => h("button", { key: l.id, onClick: () => goLine(l.id), className: "block w-full px-3 py-2 text-left text-[12.5px] hover:bg-amber-50" }, h("b", { "data-no-i18n": true }, l.sheet.invoice), " · ", l.name, " · ", h("span", { "data-no-i18n": true }, l.sheet.style))) : h("div", { className: "px-3 py-2 text-[12.5px] text-gray-500" }, "No layout found")))),
    // toolbar: functions left, Undo / Cancel / Save right
    h("div", { className: "mb-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-2 " + (editing ? "sticky top-2 z-10 shadow-md" : "") },
      h(Tool, { icon: FilePlus2, label: "New", onClick: guard(() => setBox("new")) }), h(Tool, { icon: Pencil, label: "Edit", on: editing, onClick: () => !editing && setDraft({ ...line }) }), h(Tool, { icon: Copy, label: "Copy", onClick: guard(() => setBox("copy")) }), h(Sep),
      h(Tool, { icon: ListPlus, label: "Add operation", onClick: () => setBox("target") }), h(Tool, { icon: UserPlus, label: "Worker", disabled: slotNo == null, onClick: () => setBox("worker") }),
      cut ? h(Tool, { icon: ClipboardPaste, label: "Paste row", on: true, disabled: slotNo == null, onClick: paste }) : h(Tool, { icon: Scissors, label: "Cut row", disabled: !row, onClick: cutRow }), h(Tool, { icon: Trash2, label: "Delete row", tone: "red", disabled: !row, onClick: delRow }), h(Sep),
      h(Tool, { icon: ArrowDown01, label: "Sort stations", onClick: refresh }), h(Tool, { icon: Wand2, label: "Auto-arrange workers", disabled: !R.rows.length, onClick: arrange }), h(Sep),
      h(Tool, { icon: Printer, label: "Print / PDF", onClick: () => setBox("report") }), h(Tool, { icon: Film, label: "Video", onClick: guard(() => navigate(CE + "/operation-video")) }), h(Tool, { icon: Users, label: "Attendance", onClick: guard(() => navigate(CE + "/machine-layout/" + line.id + "/attendance")) }),
      editing && h("span", { className: "ml-auto flex items-center gap-1.5" }, h(Btn, { onClick: undo, disabled: !hist.length }, h(Undo2, { size: 13 }), " Undo"), h(Btn, { onClick: cancel }, "Cancel"), h(Btn, { tone: "green", onClick: save }, "Save"))),
    cut && h("div", { className: "mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900" }, h("b", { "data-no-i18n": true }, cut.no + " · " + opName(cut, language)), " ", h("span", null, "is cut. Tap the station that takes it, then Paste row.")),
    plan && h("div", { className: "mb-3 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-[12.5px] text-blue-900" }, h("b", null, plan.from || "Plan from Line Balancing"), " · ", h("span", null, R.stations + " stations"),
      R.rows.some((r) => r.seq === 1 && !r.machine) && [" · ", h("span", { key: "m" }, "Machines to choose: " + R.rows.filter((r) => r.seq === 1 && !r.machine).length)], R.rows.some((r) => r.seq === 1 && !r.worker) && [" · ", h("span", { key: "w" }, "Workers to choose: " + R.rows.filter((r) => r.seq === 1 && !r.worker).length)],
      h("div", null, plan.made ? "This is a new line. Choose machines in All lines → Assign Line; Auto-arrange workers finds the people." : "Press Save to keep this plan, or Cancel to go back to the old one.")),
    // header: fields + garment
    h("div", { className: "mb-3 rounded-xl border border-gray-200 bg-white p-3" },
      h("div", { className: "grid items-center gap-3", style: { gridTemplateColumns: w >= 1000 ? "minmax(0,1fr) 230px" : w >= 600 ? "minmax(0,1fr) 180px" : "minmax(0,1fr)" } },
        h("div", { className: "gap-x-4 gap-y-2", style: cols(w >= 1000 ? 5 : w >= 760 ? 4 : w >= 600 ? 3 : 2) }, F("Invoice", "invoice"), F("Style no.", "style"), F("Buyer style", "buyerStyle"), F("Last style", "lastStyle"), F("Prepared by", "preBy", "pre"),
          F("Date", "date", "date"), F("Production date", "prdDate", "date"), F("Order quantity", listed ? null : "qty", "number", () => qty.toLocaleString()), F("IE target SAM (min)", "ieSam", "number", (v) => fmt(v, 2)), F("Target per day", null, null, () => (perDay ? perDay.toLocaleString() : "")), F("Remark", "remark")),
        h("div", { className: "mx-auto", style: { width: w >= 1000 ? 224 : 176 } }, h("div", { "data-no-i18n": true }, h(Sketch, { text: line.garment, size: w >= 1000 ? 224 : 176, card: false, label: false, className: "text-slate-900" })), h("div", { className: "grid grid-cols-2 text-center text-[10.5px] text-gray-500" }, h("span", null, "Front view"), h("span", null, "Back view")))),
      h("div", { className: "mt-3 gap-2", style: cols(w >= 760 ? 6 : w >= 520 ? 3 : 2) }, kpis.map(([l, v, tone, sub]) => h("div", { key: l, className: "rounded-lg bg-slate-50 px-2.5 py-1.5" }, h("div", { className: "text-[10.5px] font-semibold text-gray-500 leading-tight" }, l), h("div", { className: "text-[19px] font-extrabold tabular-nums leading-tight " + tone }, v), sub && h("div", { className: "text-[10.5px] text-gray-500" }, h("span", null, sub[0]), sub[1]))))),
    // sheet / floor plan + operations
    h("div", { className: "grid items-start gap-3", style: { gridTemplateColumns: w >= 1120 ? "minmax(0,1fr) 330px" : "minmax(0,1fr)" } },
      h("section", { className: "ce-card-top min-w-0 rounded-xl border border-gray-200 bg-white" },
        h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2" }, h("div", { className: "flex rounded-lg bg-gray-100 p-0.5" }, [["sheet", "Sheet", Table2], ["floor", "Floor plan", LayoutGrid]].map(([k, l, I]) => h("button", { key: k, onClick: () => setView(k), className: "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12.5px] font-semibold " + (view === k ? "bg-white text-gray-900 shadow-sm" : "text-gray-600") }, h(I, { size: 13 }), h("span", null, l)))),
          focus != null && h("button", { onClick: () => setFocus(null), className: "rounded-full border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11.5px] font-semibold text-amber-800" }, h("span", { "data-no-i18n": true }, "#" + focus), " ", h("span", null, "show all")),
          h("span", { className: "ml-auto flex flex-wrap gap-2.5 text-[11px] text-gray-600" }, [["A", "100%+"], ["B", "70–99%"], ["C", "50–69%"], ["D", "< 50%"]].map(([g, t]) => h("span", { key: g, className: "inline-flex items-center gap-1" }, h(Grade, { g }), t)))),
        view === "sheet" ? h(Sheet, { R, sel, setSel, focus, language, absent, editing, openWorker: () => setBox("worker"), line, cards: w < 700 }) : h(Floor, { line, R, sel, setSel, focus, language, absent })),
      h(OpsPanel, { R, language, focus, setFocus, wide: w >= 700 && w < 1120, onClear: () => setBox("clear") })),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; operators and machine codes are invented.")),
    // boxes
    h(Modal, { open: box === "target", onClose: () => setBox(null), title: "Add operation", width: 620 }, h("p", { className: "mb-2 text-[12.5px] text-gray-600" }, "Each tap adds one more station for the operation."),
      h("div", { className: "max-h-[60vh] divide-y divide-gray-100 overflow-y-auto" }, line.catalog.map((o) => { const b = R.ops.find((x) => x.op.no === o.no); return h("div", { key: o.no, className: "flex items-center gap-3 py-1.5 text-[12.5px]" }, h("b", { className: "w-6 text-right text-gray-500" }, o.no), h("div", { className: "min-w-0 flex-1" }, h("div", { "data-no-i18n": true, className: "truncate font-semibold" }, opName(o, language)), h("div", { "data-no-i18n": true, className: "text-[11px] text-gray-500" }, o.code + " · " + mcode(o.mc) + " · " + sec(o.sam) + " s")), h("span", { className: "text-[11.5px] text-gray-600" }, (b ? b.n : 0) + " stations"), h(Btn, { small: true, tone: "green", onClick: () => addTarget(o) }, "+ Station")); }))),
    h(Modal, { open: box === "worker" && slotNo != null, onClose: () => setBox(null), title: "Worker for station " + slotNo, width: 520 }, box === "worker" && slotNo != null && h(WorkerPick, { st, line, no: slotNo, language, onPick: setWorker })),
    h(Modal, { open: box === "clear", onClose: () => setBox(null), title: "Clear all stations", width: 420 }, h("p", { className: "text-[13px] text-gray-700" }, "This empties every station's operation and worker on this sheet. Nothing is kept until you press Save."), h("div", { className: "mt-4 flex justify-end gap-2" }, h(Btn, { onClick: () => setBox(null) }, "Cancel"), h(Btn, { tone: "red", onClick: clear }, "Clear"))),
    (box === "new" || box === "copy") && h(Modal, { open: true, onClose: () => setBox(null), title: box === "new" ? "New layout" : "Copy layout", width: 460 }, h(NewForm, { lines: st.lines.filter((l) => l.sheet && l.catalog.length), from: line, copy: box === "copy", onCancel: () => setBox(null), onCreate: create })),
    box === "report" && h(Report, { line, R, language, qty, perDay, onClose: () => setBox(null), toast }));
};

// ---- the sheet: the form's own columns ----------------------------------------------------------------
const Sheet = ({ R, sel, setSel, focus, language, absent, editing, openWorker, line, cards }) => {
  const rows = R.rows.filter((r) => focus == null || r.op.no === focus);
  const empty = line.slots.filter((s) => !(s.tasks || []).length);
  const slow = new Set(R.slow.map((b) => b.op.no));
  const TH = (l, right, cls) => h("th", { className: "sticky top-0 z-[1] px-1.5 py-1.5 text-[11px] font-semibold leading-tight " + (right ? "text-right " : "text-left ") + (cls || "") }, l);
  const who = (r) => (r.worker ? wName(r.worker) : null);
  return h("div", null,
    !cards && h("div", { className: "max-h-[620px] overflow-auto" }, h("table", { className: "w-full text-[12px]" },
      h("thead", null, h("tr", null, TH("Station"), TH("Step", true), TH("Op no.", true), TH("Operation", false, "min-w-[165px]"), TH("Machine"), TH("Time (s)", true), TH("Target pcs/h", true), TH("Worker"), TH("Bonus %", true), TH("Grade"), TH("10 pieces (s)", true))),
      h("tbody", null, rows.map((r) => h("tr", { key: r.key, onClick: () => setSel(sel === r.key ? null : r.key), onDoubleClick: () => { setSel(r.key); openWorker(); }, className: "cursor-pointer border-t border-gray-100 " + (sel === r.key ? "bg-amber-100" : slow.has(r.op.no) ? "bg-red-50/60 hover:bg-red-50" : "hover:bg-amber-50/50") },
        h("td", { className: "px-1.5 py-1 whitespace-nowrap" }, r.seq === 1 ? h("span", { className: "inline-flex items-center gap-1.5" }, h("b", { className: "tabular-nums" }, r.no), h("span", { className: "text-[11px] text-gray-500" }, r.op.off ? "Off line" : "In line")) : h("span", { className: "pl-1 text-[11px] text-gray-500" }, "same person")),
        h("td", { className: "px-1.5 py-1 text-right text-gray-500" }, r.seq), h("td", { className: "px-1.5 py-1 text-right font-semibold" }, r.op.no),
        h("td", { "data-no-i18n": true, className: "px-1.5 py-1" }, h("div", { className: "font-semibold text-gray-900" }, opName(r.op, language)), h("div", { className: "text-[10.5px] text-gray-500" }, r.op.code)),
        h("td", { className: "px-1.5 py-1 whitespace-nowrap" }, h("div", { "data-no-i18n": true }, mcode(r.mc)), h("div", { "data-no-i18n": true, className: "text-[10.5px] text-gray-500" }, r.machine || "—"), r.op.fit && h("div", { "data-fit": true, className: "text-[11px] text-gray-700" }, r.op.fit.map((x, i) => h("span", { key: x }, i ? " · " : "", h("span", null, x))))),
        h("td", { className: "px-1.5 py-1 text-right tabular-nums" }, sec(r.op.sam)), h("td", { className: "px-1.5 py-1 text-right tabular-nums" }, r.target),
        h("td", { className: "px-1.5 py-1 whitespace-nowrap" }, r.worker ? h("div", { "data-no-i18n": true }, h("div", { className: "font-semibold" }, who(r)), h("div", { className: "text-[10.5px] text-gray-500" }, r.worker)) : h("button", { onClick: (e) => { e.stopPropagation(); setSel(r.key); openWorker(); }, className: "rounded border border-dashed border-gray-300 px-2 py-0.5 text-[11.5px] text-gray-500" }, "Pick a worker"), absent.has(r.no) && r.seq === 1 && h("span", { className: "rounded bg-red-100 px-1 text-[10.5px] font-semibold text-red-700" }, "Absent today")),
        h("td", { className: "px-1.5 py-1 text-right tabular-nums " + pctCls(r.pct) }, r.pct == null ? "—" : fmt(r.pct, 2) + "%"), h("td", { className: "px-1.5 py-1" }, h(Grade, { g: r.grade })), h("td", { className: "px-1.5 py-1 text-right tabular-nums text-gray-600" }, fmt(r.op.sam * 10, 2)))),
      focus == null && empty.map((s) => h("tr", { key: "s" + s.no, onClick: () => setSel("s" + s.no), className: "cursor-pointer border-t border-gray-100 " + (sel === "s" + s.no ? "bg-amber-100" : "") }, h("td", { className: "px-1.5 py-1.5 font-bold" }, s.no), h("td", { colSpan: 10, className: "px-1.5 py-1.5 text-gray-400" }, "Empty station"))),
      !rows.length && !empty.length && h("tr", null, h("td", { colSpan: 11, className: "py-8 text-center text-gray-400" }, "No stations yet"))),
      rows.length > 0 && h("tfoot", null, h("tr", { className: "sticky bottom-0 bg-slate-100 font-bold" }, h("td", { colSpan: 5, className: "px-1.5 py-1.5" }, "Total"), h("td", { className: "px-1.5 py-1.5 text-right tabular-nums" }, sec(rows.reduce((a, r) => a + r.op.sam, 0))), h("td", { colSpan: 4 }), h("td", { className: "px-1.5 py-1.5 text-right tabular-nums" }, fmt(rows.reduce((a, r) => a + r.op.sam * 10, 0), 2)))))),
    // phone: one card per row
    cards && h("div", { className: "divide-y divide-gray-100" }, rows.map((r) => h("div", { key: r.key, onClick: () => setSel(sel === r.key ? null : r.key), className: "flex gap-2.5 px-3 py-2 " + (sel === r.key ? "bg-amber-100" : slow.has(r.op.no) ? "bg-red-50/60" : "") },
      h("div", { className: "w-8 shrink-0 text-center" }, h("div", { className: "text-[16px] font-extrabold leading-tight" }, r.seq === 1 ? r.no : "+"), h("div", { className: "text-[10px] text-gray-500" }, "#" + r.op.no)),
      h("div", { className: "min-w-0 flex-1" }, h("div", { "data-no-i18n": true, className: "text-[13px] font-semibold text-gray-900" }, opName(r.op, language)), h("div", { "data-no-i18n": true, className: "text-[11px] text-gray-500" }, mcode(r.mc) + " · " + sec(r.op.sam) + " s · " + r.target + " pcs/h"), h("div", { "data-no-i18n": true, className: "text-[12px] text-gray-700" }, r.worker ? who(r) + " · " + r.worker : "—"), absent.has(r.no) && h("span", { className: "rounded bg-red-100 px-1 text-[10.5px] font-semibold text-red-700" }, "Absent today")),
      h("div", { className: "shrink-0 text-right" }, h("div", { className: "text-[12px] tabular-nums " + pctCls(r.pct) }, r.pct == null ? "—" : fmt(r.pct, 0) + "%"), h(Grade, { g: r.grade }))))),
    h("div", { className: "border-t border-gray-100 px-3 py-1.5 text-[11px] text-gray-500" }, editing ? "Tap a row, then use the buttons above. Double-click a row to change its worker." : "Red rows are the slowest operation: they set the line's output."));
};

// ---- the floor plan: both sides of the line, in walking order ---------------------------------------------
const Floor = ({ line, R, sel, setSel, focus, language, absent }) => {
  const box = useRef(null); const w = useWidth(box); const most = Math.max(2, Math.floor((w - 16) / 118)); const per = Math.max(2, Math.ceil(line.half / Math.ceil(line.half / most))); // even rows
  const at = new Map(); R.rows.forEach((r) => at.set(r.no, [...(at.get(r.no) || []), r]));
  const slow = new Set(R.slow.map((b) => b.op.no));
  const tile = (s) => { if (!s) return h("div", { key: "x" }); const rs = at.get(s.no) || []; const r = rs[0]; const g = rs.length ? rs.map((x) => x.grade).sort().reverse()[0] : ""; const key = r ? r.key : "s" + s.no; const on = rs.some((x) => x.key === sel) || sel === "s" + s.no; const dim = focus != null && !rs.some((x) => x.op.no === focus); const hot = rs.some((x) => slow.has(x.op.no));
    return h("button", { key: s.no, onClick: () => setSel(on ? null : key), className: "relative min-w-0 rounded-lg border bg-white px-1.5 pb-1.5 pt-1 text-left " + (on ? "ring-2 ring-amber-500 " : "") + (hot ? "border-red-500 " : "border-gray-200 ") + (dim ? "opacity-30" : ""), style: { borderTopWidth: 4, borderTopColor: g ? GRADE[g][0] : "#d1d5db" } },
      h("div", { className: "flex items-center justify-between" }, h("b", { className: "text-[13px]" }, s.no), h("span", { className: "flex items-center gap-1" }, absent.has(s.no) && h("span", { className: "rounded bg-red-100 px-1 text-[9.5px] font-semibold text-red-700" }, "Absent"), h(Grade, { g }))),
      r ? h("div", { "data-no-i18n": true }, h("div", { className: "text-[11px] font-semibold leading-snug text-gray-900 min-h-[34px] " + (rs.length > 1 ? "" : "line-clamp-2") }, rs.length > 1 ? rs.map((x) => h("div", { key: x.key, className: "truncate" }, x.op.no + " " + opName(x.op, language))) : r.op.no + " " + opName(r.op, language)), h("div", { className: "truncate text-[10.5px] text-gray-500" }, mcode(r.mc)), h("div", { className: "truncate text-[11px] text-gray-800" }, r.worker ? wName(r.worker) : "—")) : h("div", { className: "py-3 text-[11px] text-gray-400" }, "Empty station")); };
  const outer = line.slots.slice(0, line.half), inner = line.slots.slice(line.half); const blocks = []; for (let i = 0; i < line.half; i += per) blocks.push([outer.slice(i, i + per), inner.slice(i, i + per)]);
  const grid = { display: "grid", gridTemplateColumns: "repeat(" + per + ", minmax(0,1fr))", gap: 6 };
  return h("div", { ref: box, className: "space-y-4 p-2" }, blocks.map(([a, b], i) => h("div", { key: i }, h("div", { style: grid }, a.map(tile)), h("div", { className: "my-1.5 flex h-6 items-center justify-between rounded bg-slate-200 px-3 text-[10.5px] font-semibold text-slate-600" }, h("span", null, "Outer side above, inner side below"), h("span", { "aria-hidden": true }, "→ → →")), h("div", { style: grid }, b.map(tile)))),
    h("div", { className: "text-[11px] text-gray-500" }, "Red border: the slowest operation. The colour on top is the worker's grade."));
};

// ---- operations: how many pieces an hour each one lets through ------------------------------------------
const OpsPanel = ({ R, language, focus, setFocus, onClear, wide }) => {
  const max = Math.max(1, ...R.ops.map((b) => b.cap)); const slow = new Set(R.slow.map((b) => b.op.no));
  return h("section", { className: "ce-card-top rounded-xl border border-gray-200 bg-white" },
    h("div", { className: "flex items-start justify-between gap-2 px-3 py-2" }, h("div", null, h("div", { className: "text-[14px] font-semibold" }, "Operations"), h("div", { className: "text-[11px] text-gray-500" }, "Pieces an hour each one lets through")), h("button", { onClick: onClear, className: "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] font-semibold text-gray-500 hover:text-red-600" }, h(Eraser, { size: 13 }), h("span", null, "Clear all"))),
    R.slow.length > 0 && h("div", { className: "mx-3 mb-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[12px] text-red-800" }, h("b", null, "Slowest"), ": ", h("span", { "data-no-i18n": true }, R.slow.map((b) => b.op.no + " " + opName(b.op, language)).join(" + "))),
    R.missing.length > 0 && h("div", { className: "mx-3 mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-900" }, h("b", null, "No station yet"), ": ", h("span", { "data-no-i18n": true }, R.missing.map((o) => o.no + " " + opName(o, language)).join(", "))),
    h("div", { className: wide ? "grid grid-cols-2 pb-1 lg:grid-cols-3" : "max-h-[560px] overflow-y-auto pb-1" }, R.ops.map((b) => h("button", { key: b.op.no, onClick: () => setFocus(focus === b.op.no ? null : b.op.no), className: "block w-full px-3 py-1.5 text-left " + (focus === b.op.no ? "bg-amber-100" : "hover:bg-amber-50/60") },
      h("div", { className: "flex items-baseline gap-2 text-[12px]" }, h("b", { className: "w-5 shrink-0 text-right text-gray-500" }, b.op.no), h("span", { "data-no-i18n": true, className: "min-w-0 flex-1 truncate font-semibold text-gray-800" }, opName(b.op, language)), h("b", { className: "tabular-nums " + (slow.has(b.op.no) ? "text-red-700" : "") }, fmt(b.cap, 0))),
      h("div", { className: "ml-7 mt-0.5 h-1.5 rounded-full bg-gray-100" }, h("div", { className: "h-1.5 rounded-full", style: { width: (b.cap / max) * 100 + "%", background: slow.has(b.op.no) ? "#dc2626" : "#94a3b8" } })),
      h("div", { className: "ml-7 mt-0.5 flex justify-between text-[10.5px] text-gray-500" }, h("span", null, b.n + (b.n === 1 ? " station" : " stations")), h("span", { "data-no-i18n": true, className: "tabular-nums" }, sec(b.op.sam) + " s"))))));
};

const WorkerPick = ({ st, line, no, language, onPick }) => {
  const [q, setQ] = useState(""), [all, setAll] = useState(false);
  const slot = line.slots.find((s) => s.no === no); const ops = (slot.tasks || []).map((n) => line.catalog.find((o) => o.no === n)).filter(Boolean);
  const where = new Map(); st.lines.forEach((l) => l.id !== line.id && l.slots.forEach((s) => s.worker && where.set(s.worker, l.name))); line.slots.forEach((s) => s.worker && where.set(s.worker, "#" + s.no));
  const list = WORKERS.filter((w) => all || !where.has(w.id) || String(where.get(w.id)).startsWith("#")).map((w) => ({ ...w, p: ops.length ? Math.min(...ops.map((o) => skillPct(w.id, o.code))) : null, at: where.get(w.id) })).filter((w) => !q || (w.id + w.name).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.p || 0) - (a.p || 0));
  return h("div", null, ops.length > 0 && h("div", { "data-no-i18n": true, className: "mb-2 text-[13px] font-semibold" }, ops.map((o) => o.no + " " + opName(o, language)).join(" + ")),
    h("div", { className: "flex items-center gap-2" }, h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search…" }), h("label", { className: "flex items-center gap-1.5 whitespace-nowrap text-[12px]" }, h("input", { type: "checkbox", checked: all, onChange: (e) => setAll(e.target.checked) }), h("span", null, "Other lines too"))),
    h("div", { className: "mt-2 max-h-[52vh] divide-y divide-gray-100 overflow-y-auto" }, list.slice(0, 80).map((w) => { const other = w.at && !w.at.startsWith("#"); return h("button", { key: w.id, disabled: other, onClick: () => onPick(w.id), className: "flex w-full items-center gap-2 px-1 py-1.5 text-left text-[12.5px] enabled:hover:bg-amber-50 disabled:opacity-50" }, h("span", { "data-no-i18n": true, className: "min-w-0 flex-1" }, h("b", { className: "block truncate" }, w.name), h("span", { className: "text-[11px] text-gray-500" }, w.id)), h("span", { className: "text-[11.5px] text-gray-500" }, w.at ? (other ? w.at : h("span", null, h("span", null, "Station"), " " + w.at.slice(1))) : h("span", { className: "text-emerald-700" }, "Free")), h("span", { className: "w-14 text-right tabular-nums " + pctCls(w.p) }, w.p == null ? "—" : fmt(w.p, 0) + "%"), h("span", { className: "w-6" }, h(Grade, { g: gradeOf(w.p) }))); })),
    h("div", { className: "mt-3 flex items-center justify-between gap-2" }, h("span", { className: "text-[11px] text-gray-500" }, "Best for this operation first. A worker of this line changes places."), slot.worker && h(Btn, { onClick: () => onPick(null) }, "Leave empty")));
};

const NewForm = ({ lines, from, copy, onCancel, onCreate }) => {
  const [src, setSrc] = useState(String(from.id)); const base = lines.find((l) => String(l.id) === src) || from;
  const [f, setF] = useState({ style: copy ? from.style + "-2" : "", buyerStyle: "", prdDate: today(), qty: from.sheet.qty });
  const L = (l, n) => h("label", { className: "block" }, h("span", { className: "mb-0.5 block text-[12px] font-semibold text-gray-700" }, l), n);
  return h("div", { className: "space-y-3" }, h("p", { className: "text-[12.5px] text-gray-600" }, "Makes a new line with the same operations and stations. Machines and workers are chosen next."),
    !copy && L("Start from", h(Select, { value: src, onChange: setSrc, className: "w-full", options: lines.map((l) => ({ value: String(l.id), label: l.name + " · " + l.style + " · " + l.garment })) })),
    L("Style no.", h(Input, { value: f.style, onChange: (e) => setF({ ...f, style: e.target.value.toUpperCase() }) })), L("Buyer style", h(Input, { value: f.buyerStyle, onChange: (e) => setF({ ...f, buyerStyle: e.target.value }) })),
    h("div", { className: "grid grid-cols-2 gap-3" }, L("Production date", h(Input, { type: "date", value: f.prdDate, onChange: (e) => setF({ ...f, prdDate: e.target.value }) })), L("Order quantity", h(Input, { type: "number", min: 1, value: f.qty, onChange: (e) => setF({ ...f, qty: Number(e.target.value) }) }))),
    h("div", { className: "flex justify-end gap-2" }, h(Btn, { onClick: onCancel }, "Cancel"), h(Btn, { tone: "green", disabled: !f.style.trim(), onClick: () => onCreate(base, { ...f, style: f.style.trim() }) }, "Create")));
};

// ---- the printed report, in the languages ticked (as the form's 中文 / English boxes, plus Khmer) --------------
const RW = { title: ["Machine Layout", "ប្លង់ម៉ាស៊ីន", "机器排位表"], st: ["Station", "ស្ថានីយ", "站位"], no: ["No.", "លេខ", "工序号"], op: ["Operation", "ប្រតិបត្តិការ", "工序名称"], mc: ["Machine", "ម៉ាស៊ីន", "衣车"], t: ["Time (s)", "ពេល (វិ.)", "时间(秒)"], tg: ["Target/h", "គោលដៅ/ម៉ោង", "目标/时"], w: ["Worker", "កម្មករ", "员工"], p: ["Bonus %", "ប្រាក់រង្វាន់ %", "奖金%"], g: ["Grade", "ថ្នាក់", "等级"],
  inv: ["Invoice", "វិក្កយបត្រ", "发票号"], sty: ["Style no.", "លេខម៉ូដ", "款号"], buy: ["Buyer style", "ម៉ូដអតិថិជន", "客款号"], ln: ["Line", "ខ្សែ", "组别"], pd: ["Production date", "ថ្ងៃផលិត", "上线期"], qty: ["Order quantity", "បរិមាណបញ្ជាទិញ", "订单数量"], pcs: ["Target per day", "គោលដៅក្នុងមួយថ្ងៃ", "日目标件数"], sam: ["Target SAM", "SAM គោលដៅ", "目标时间"], by: ["Prepared by", "រៀបចំដោយ", "编制人"], bal: ["Line balance", "តុល្យភាពខ្សែ", "平衡率"], out: ["Estimated output/h", "ផលិតផលប៉ាន់ស្មាន/ម៉ោង", "预估产量/时"] };
const Report = ({ line, R, language, qty, perDay, onClose, toast }) => {
  const [on, setOn] = useState({ en: !["km", "zh"].includes(language), km: language === "km", zh: language === "zh" }); const [busy, setBusy] = useState(false); const ref = useRef(null);
  const ls = ["en", "km", "zh"].filter((k) => on[k]); const ix = { en: 0, km: 1, zh: 2 }; const W = (k) => ls.map((l) => RW[k][ix[l]]).join(" / "); const s = line.sheet;
  const td = { border: "1px solid #cbd5e1", padding: "2px 5px 7px", verticalAlign: "top" }, th = { ...td, background: "#f1f5f9", fontWeight: 700, textAlign: "left" }, num = { ...td, textAlign: "right" };
  const name = "machine-layout-" + s.invoice;
  const print = () => { const w = window.open("", "_blank"); if (!w) { toast("Allow pop-ups to print"); return; }
    const font = [...document.styleSheets].flatMap((x) => { try { return [...x.cssRules]; } catch (e) { return []; } }).filter((r) => r.type === 5 && /Battambang/.test(r.cssText)).map((r) => r.cssText).join("");
    w.document.write("<!doctype html><title>" + name + "</title><base href='" + window.location.origin + "/'><style>" + font + "@page{size:A4 landscape;margin:9mm}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}thead{display:table-header-group}</style>" + ref.current.outerHTML); w.document.close();
    const go = () => { w.focus(); w.print(); }; (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 250)); };
  const pdf = async () => { setBusy(true); try { const [{ jsPDF }, { default: shot }] = await Promise.all([import("jspdf"), import("html2canvas")]); const el = ref.current; const c = await shot(el, { scale: 2, backgroundColor: "#ffffff", width: el.scrollWidth, windowWidth: 1400 });
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" }); const M = 8, w = 297 - 2 * M, ph = 210 - 2 * M, k = c.width / w; const box = el.getBoundingClientRect(), z = c.height / box.height; const stops = [...el.querySelectorAll("tr")].map((t) => (t.getBoundingClientRect().bottom - box.top) * z);
    let y = 0, n = 0; while (y < c.height - 2) { const lim = y + ph * k; const end = lim >= c.height ? c.height : Math.max(...stops.filter((x) => x <= lim && x > y), 0) || lim; const p = document.createElement("canvas"); p.width = c.width; p.height = Math.round(end - y); const g = p.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, p.width, p.height); g.drawImage(c, 0, -Math.round(y)); if (n++) doc.addPage(); doc.addImage(p.toDataURL("image/jpeg", 0.92), "JPEG", M, M, w, p.height / k); y = end; }
    doc.save(name + ".pdf"); } catch (e) { toast("The PDF could not be made. Try Print instead."); } setBusy(false); };
  const kv = (k, v) => h("td", { style: { padding: "2px 14px 2px 0", fontSize: 11 } }, h("span", { style: { color: "#64748b" } }, W(k) + ": "), h("b", null, v));
  return h(Modal, { open: true, onClose, title: "Print / PDF", width: 1120 },
    h("div", { className: "mb-3 flex flex-wrap items-center gap-3 text-[13px]" }, h("span", { className: "font-semibold" }, "Languages on the report"), [["en", "English"], ["km", "ខ្មែរ"], ["zh", "中文"]].map(([k, l]) => h("label", { key: k, className: "inline-flex items-center gap-1.5" }, h("input", { type: "checkbox", checked: on[k], onChange: () => { const n = { ...on, [k]: !on[k] }; if (n.en || n.km || n.zh) setOn(n); } }), h("span", { "data-no-i18n": true }, l))),
      h("span", { className: "ml-auto flex gap-2" }, h(Btn, { onClick: print }, h(Printer, { size: 13 }), " Print"), h(Btn, { tone: "green", disabled: busy, onClick: pdf }, h(FileDown, { size: 13 }), h("span", null, busy ? "Working…" : "Export PDF")))),
    h("div", { className: "max-h-[66vh] overflow-auto rounded-md border border-gray-200" }, h("div", { ref, "data-no-i18n": true, style: { background: "#fff", color: "#0f172a", padding: 14, minWidth: 1000, fontFamily: "'Khmer OS Battambang', Inter, 'Microsoft YaHei', 'PingFang SC', sans-serif" } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 } }, h("div", null, h("div", { style: { fontSize: 17, fontWeight: 800 } }, FACTORY + " — " + W("title")),
        h("table", { style: { marginTop: 6 } }, h("tbody", null, h("tr", null, kv("inv", s.invoice), kv("sty", s.style), kv("buy", s.buyerStyle || "—"), kv("ln", line.name)), h("tr", null, kv("pd", s.prdDate), kv("qty", qty.toLocaleString()), kv("pcs", perDay ? perDay.toLocaleString() : "—"), kv("sam", fmt(s.ieSam, 2) + " min"), kv("by", s.preBy)), h("tr", null, kv("st", R.stations), kv("bal", fmt(R.balance, 1) + "%"), kv("out", fmt(R.out, 0)), h("td")))), s.remark && h("div", { style: { fontSize: 11 } }, s.remark)),
        h(Sketch, { text: line.garment, size: 200, card: false })),
      h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 10.5, marginTop: 8 } }, h("thead", null, h("tr", null, ["st", "no", "op", "mc", "t", "tg", "w", "p", "g"].map((k) => h("th", { key: k, style: { ...th, width: { op: "30%", w: "17%", mc: "14%" }[k] } }, W(k))))),
        h("tbody", null, R.rows.map((r) => h("tr", { key: r.key }, h("td", { style: td }, r.seq === 1 ? r.no : "↳"), h("td", { style: num }, r.op.no), h("td", { style: td }, ls.map((l) => h("div", { key: l }, opName(r.op, l), l === ls[0] && h("span", { style: { color: "#64748b" } }, " · " + r.op.code)))), h("td", { style: td }, mcode(r.mc) + (r.machine ? " · " + r.machine : "") + (r.op.fit ? " · " + r.op.fit.join(" · ") : "")), h("td", { style: num }, sec(r.op.sam)), h("td", { style: num }, targetPcs(r.op.sam)), h("td", { style: td }, r.worker ? r.worker + " · " + wName(r.worker) : ""), h("td", { style: num }, r.pct == null ? "" : fmt(r.pct, 2) + "%"), h("td", { style: { ...td, textAlign: "center" } }, r.grade))))))));
};
