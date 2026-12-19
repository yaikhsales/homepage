// CE v2 · Machine — Machine Layout Explorer (line cards, Assign Line, Attendance) and Machine Inventory
// (machines, types, status), following the CE Dashboard V2 screens. Training demo: TEST FACTORY CO LTD,
// invented operators, machine codes and scans; one in-tab store so an assignment shows on every screen.
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search, Pencil, Trash2, RefreshCw, Clock } from "lucide-react";
import { usePaPageContext } from "../../chatbot/page-context";
import { h, Shell, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, rnd, today } from "./kit";

const CE = "/dashboard/ce";
const FAM = ["Chan", "Keo", "Lim", "Sok", "Heng", "Mao", "Touch", "Pich", "Ros", "Seng", "Chea", "Nhem", "Yim", "Ouk", "Prak", "Sam"];
const GIV = ["Sophea", "Dalin", "Rachana", "Pisey", "Bopha", "Sreynich", "Vanna", "Kanha", "Channa", "Leakhena", "Sokha", "Nary", "Thida", "Vibol", "Rotha", "Malis", "Sreymom", "Dara"];
const WORKERS = Array.from({ length: 140 }, (_, i) => ({ id: "TF" + String(10021 + i * 7), name: FAM[i % FAM.length] + " " + GIV[(i * 5 + Math.floor(i / FAM.length)) % GIV.length], line: i < 120 ? "0" + (1 + Math.floor(i / 30)) + " Line" : "Inline QC" }));
const TYPES = [["SNLS", "Single Needle Lockstitch"], ["DNLS", "Double Needle Lockstitch"], ["OL4", "4-Thread Overlock"], ["OL5", "5-Thread Safety Stitch"], ["FL", "Flatlock / Interlock"], ["CS", "Chain Stitch"], ["BT", "Bartack"], ["BH", "Button Hole"], ["BS", "Button Attach"], ["HP", "Heat Press"], ["IRON", "Steam Iron Table"], ["MAN", "Manual Table"]];
const typeName = (c) => (TYPES.find((t) => t[0] === c) || [c, c])[1];
const LINE_STYLES = [["YAIAA59", "T-Shirt", ["OP-0004", "OP-0001", "OP-0002", "OP-0003", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0009", "OP-0027", "OP-0028"]], ["YAIBB37", "Polo Shirt", ["OP-0011", "OP-0004", "OP-0001", "OP-0012", "OP-0010", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0013", "OP-0014", "OP-0027"]], ["YAICC22", "Outerwear", ["OP-0015", "OP-0004", "OP-0001", "OP-0016", "OP-0017", "OP-0005", "OP-0006", "OP-0018", "OP-0008", "OP-0027"]], ["YAIAA80", "Swimwear", ["OP-0023", "OP-0024", "OP-0006", "OP-0019", "OP-0008", "OP-0025", "OP-0027", "OP-0028"]]];

const seed = () => {
  const machines = []; const counter = {};
  const mk = (mc, loc, status = "Active") => { counter[mc] = (counter[mc] || 0) + 1; const m = { id: "TF-" + mc + "-" + String(counter[mc]).padStart(3, "0"), name: typeName(mc) + " · demo model " + (["A", "B", "C"][counter[mc] % 3]), type: mc, location: loc, status, serviced: today() }; machines.push(m); return m; };
  const lines = LINE_STYLES.map(([style, garment, ops], li) => {
    const n = li === 1 ? 32 : 30; const half = n / 2;
    const os = ops.map((c) => ST_OPS.find((x) => x.code === c)); const tot = os.reduce((x, o) => x + o.smv, 0); const want = n - (li === 3 ? 6 : 2);
    const seq = []; os.forEach((o) => { const k = Math.max(1, Math.round((o.smv / tot) * want)); for (let i = 0; i < k; i++) seq.push(o); });
    const used = seq.slice(0, n - (li === 3 ? 6 : 2));
    const slots = Array.from({ length: n }, (_, i) => { const o = used[i]; if (!o) return { no: i + 1, machine: null, worker: null, op: null };
      const m = mk(o.mc, "Line " + (li + 1) + " · S" + (i + 1)); return { no: i + 1, machine: m.id, mtype: o.mc, op: o.code + " " + o.op, worker: WORKERS[li * 30 + (i % 30)].id }; });
    return { id: li, name: "LINE " + (li + 1), style, garment, half, slots };
  });
  [["SNLS", 9], ["OL4", 6], ["FL", 3], ["DNLS", 4], ["OL5", 2], ["CS", 2], ["BT", 2], ["BH", 1], ["BS", 1], ["IRON", 4]].forEach(([mc, k]) => { for (let i = 0; i < k; i++) mk(mc, i % 3 === 0 ? "Maintenance bay" : "Machine store", i % 3 === 0 ? "Maintenance" : i % 5 === 4 ? "Inactive" : "Active"); });
  machines.forEach((m, i) => { m.serviced = new Date(Date.now() - rnd(m.id, 2, 120) * 864e5).toISOString().slice(0, 10); m.brand = ["Brand A", "Brand B", "Brand C"][i % 3]; });
  return { lines, machines, types: TYPES.map(([c, n]) => ({ code: c, name: n })) };
};
let STORE = null;
const subs = new Set();
const get = () => (STORE = STORE || seed());
const put = (fn) => { STORE = fn(get()); subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const ceMachine = () => get();
export const ceWorkerName = (id) => (WORKERS.find((w) => w.id === id) || {}).name;
/** A line's gate scans for a day: rows = slots with scan {t, late}; log newest first. Same figures the Attendance page shows. */
export const lineAttendance = (line, date) => {
  const scan = (s) => (s.worker && rnd(s.worker + date, 0, 1) > 0.08 ? { t: "07:" + String(Math.floor(rnd(s.worker + date + "t", 12, 59))).padStart(2, "0"), late: rnd(s.worker + date + "l", 0, 1) > 0.9 } : null);
  const rows = line.slots.map((s) => { const sc = scan(s); return { ...s, scan: sc && sc.late ? { ...sc, t: "08:0" + Math.floor(rnd(s.worker, 1, 9)) } : sc }; });
  const log = rows.filter((r) => r.scan).map((r) => ({ ...r, t: r.scan.t })).sort((a, b) => (a.t < b.t ? 1 : -1));
  const staffed = rows.filter((r) => r.worker).length, present = log.length;
  return { rows, log, staffed, present, absent: staffed - present, late: log.filter((r) => r.scan.late).length };
};
const useStore = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return get(); };
const wName = (id) => (WORKERS.find((w) => w.id === id) || {}).name;

// ===================================================================================================
// MACHINE LAYOUT EXPLORER
export const MachineLayoutV2 = () => {
  const { line, view } = useParams();
  if (line != null && view === "assign-line") return h(AssignLine, { li: Number(line) });
  if (line != null && view === "attendance") return h(Attendance, { li: Number(line) });
  return h(LayoutExplorer);
};

const LayoutExplorer = () => {
  usePaPageContext({ page: "Machine Layout" });
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const [ren, setRen] = useState(null);
  const cell = (s, right) => h("td", { className: "px-1.5 py-1 " + (right ? "text-right" : "") }, s.machine ? h("div", { className: "leading-tight" }, h("div", { className: "text-[10.5px] font-semibold text-gray-800 truncate" }, (right ? "" : "") + s.mtype + " · " + s.machine.slice(-3)), h("div", { className: "text-[10px] text-gray-500 truncate" }, wName(s.worker) || "—")) : h("span", { className: "text-gray-300 text-[11px]" }, "-"));
  return h(Shell, { km: "ប្លង់ម៉ាស៊ីន", title: "Machine Layout Explorer", wide: true },
    toastNode,
    h("div", { className: "max-w-[1400px] mx-auto" },
      h("div", { className: "flex flex-wrap items-center gap-3 mb-3" },
        h("div", { className: "text-[12.5px] text-gray-600" }, st.lines.length + " lines · " + st.lines.reduce((a, l) => a + l.slots.filter((s) => s.machine).length, 0) + " machines placed · " + st.lines.reduce((a, l) => a + l.slots.filter((s) => s.worker).length, 0) + " operators"),
        h("span", { className: "ml-auto" }, h(Btn, { tone: "green", onClick: () => { put((x) => ({ ...x, lines: [...x.lines, { id: x.lines.length, name: "LINE " + (x.lines.length + 1), style: "", garment: "", half: 15, slots: Array.from({ length: 30 }, (_, i) => ({ no: i + 1, machine: null, worker: null })) }] })); toast("Line added (demo)"); } }, "+ Add Line"))),
      h("div", { className: "grid gap-3 md:grid-cols-2 xl:grid-cols-3" }, st.lines.map((l) => h("div", { key: l.id, className: "rounded-xl border border-gray-200 bg-white p-3" },
        h("div", { className: "flex flex-wrap items-center gap-1.5 mb-2" }, h("b", { className: "text-[13px]" }, l.name), h("button", { onClick: () => setRen(l), className: "text-gray-400 hover:text-gray-700" }, h(Pencil, { size: 12 })),
          l.style && h("span", { className: "text-[10.5px] text-gray-500" }, l.style + " · " + l.garment),
          h("span", { className: "ml-auto flex gap-1" }, h("button", { onClick: () => navigate(CE + "/machine-layout/" + l.id + "/attendance"), className: "rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white" }, "👥 Attendance"), h("button", { onClick: () => navigate(CE + "/machine-layout/" + l.id + "/assign-line"), className: "rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white" }, "👤 Assign Line"))),
        h("table", { className: "w-full table-fixed text-[11px]" }, h("thead", null, h("tr", { className: "text-[9.5px] uppercase text-gray-400" }, h("th", { className: "text-left px-1.5 w-[40%]" }, "Left"), h("th", { className: "w-[10%]" }, "#"), h("th", { className: "w-[10%]" }, "#"), h("th", { className: "text-right px-1.5 w-[40%]" }, "Right"))),
          h("tbody", null, Array.from({ length: l.half }, (_, i) => { const a = l.slots[i], b = l.slots[i + l.half]; return h("tr", { key: i, className: "border-t border-gray-50" }, cell(a), h("td", { className: "text-center" }, h("span", { className: "rounded bg-blue-50 px-1 text-[10px] font-bold text-blue-700" }, a.no)), h("td", { className: "text-center" }, h("span", { className: "rounded bg-blue-50 px-1 text-[10px] font-bold text-blue-700" }, b.no)), cell(b, true)); })))))),
      h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Training demo — TEST FACTORY CO LTD; operators and machine codes are invented.")),
    ren && h(Modal, { open: true, onClose: () => setRen(null), title: "Rename line", width: 380 }, h(RenameForm, { l: ren, onSave: (name) => { put((x) => ({ ...x, lines: x.lines.map((y) => (y.id === ren.id ? { ...y, name } : y)) })); setRen(null); } })));
};
const RenameForm = ({ l, onSave }) => { const [v, setV] = useState(l.name); return h("div", { className: "space-y-3" }, h(Input, { value: v, onChange: (e) => setV(e.target.value) }), h("div", { className: "flex justify-end" }, h(Btn, { tone: "blue", onClick: () => onSave(v) }, "Save"))); };

const AssignLine = ({ li }) => {
  usePaPageContext({ page: "Assign Line", section: "LINE " + (li + 1) });
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const st = useStore();
  const line = st.lines[li] || st.lines[0];
  const [slots, setSlots] = useState(() => line.slots.map((s) => ({ ...s })));
  const [wl, setWl] = useState("0" + (li + 1) + " Line");
  const [q, setQ] = useState("");
  const [pickFor, setPickFor] = useState(null);
  const [drag, setDrag] = useState(null);
  const [selW, setSelW] = useState(null);
  const free = st.machines.filter((m) => m.status === "Active" && (!/^Line/.test(m.location) || slots.some((s) => s.machine === m.id)));
  const list = WORKERS.filter((w) => (wl === "all" || w.line === wl) && (!q || (w.id + w.name).toLowerCase().includes(q.toLowerCase())));
  const dropW = (no, wid) => { if (!wid) return; setSlots((ss) => ss.map((s) => (s.no === no ? (s.machine ? { ...s, worker: wid } : s) : s.worker === wid ? { ...s, worker: null } : s))); };
  const cell = (s, side) => {
    const mc = h("td", { className: "px-2 py-1 " + (side === "R" ? "text-right" : "") }, h("button", { onClick: () => setPickFor(s.no), className: "text-[11px] " + (s.machine ? "font-semibold text-gray-800" : "text-gray-400 italic") }, s.machine ? s.machine + " · " + s.mtype : "+ Pick machine"));
    const wk = h("td", { onDragOver: (e) => e.preventDefault(), onDrop: () => dropW(s.no, drag), onClick: () => selW && dropW(s.no, selW), className: "px-2 py-1 " + (side === "R" ? "text-right" : "") },
      s.worker ? h("span", { className: "inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700" }, wName(s.worker), h("button", { onClick: (e) => { e.stopPropagation(); setSlots((ss) => ss.map((x) => (x.no === s.no ? { ...x, worker: null } : x))); }, className: "text-indigo-300" }, "×"))
        : h("span", { className: "text-[10.5px] italic " + (s.machine ? "text-gray-400" : "text-gray-200") }, "drop here"));
    return side === "L" ? [wk, mc] : [mc, wk];
  };
  return h(Shell, { km: "ចាត់តាំងខ្សែ", title: "Assign Line — " + line.name.replace("LINE", "Line"), wide: true },
    toastNode,
    h("div", { className: "max-w-[1400px] mx-auto" },
      h("div", { className: "rounded-xl border border-gray-200 bg-white px-3 py-2 mb-3 flex flex-wrap items-center gap-2 text-[12.5px]" }, h("span", null, "ⓘ ", h("b", null, "Step 1:"), " Click a machine cell to assign a machine. ", h("b", null, "Step 2:"), " Drag a worker onto a row that has a machine (on a phone: tap the worker, then tap the row)."),
        h("span", { className: "ml-auto flex gap-2" }, h(Btn, { tone: "dark", onClick: () => navigate(CE + "/machine-layout") }, "Cancel"), h(Btn, { tone: "blue", onClick: () => { put((x) => ({ ...x, lines: x.lines.map((y) => (y.id === line.id ? { ...y, slots } : y)) })); toast("Line assignment confirmed (demo)"); setTimeout(() => navigate(CE + "/machine-layout"), 700); } }, "✓ Confirm"))),
      h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]" },
        h(Card, { title: line.name + (line.style ? " · " + line.style + " " + line.garment : ""), pad: false },
          h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full text-[11.5px]" }, h("thead", null, h("tr", { className: "bg-gray-50 text-[10px] uppercase text-gray-500" }, ["Worker", "Outer", "#", "#", "Inner", "Worker"].map((c, i) => h("th", { key: i, className: "px-2 py-1.5 " + (i > 3 ? "text-right" : "text-left") }, c)))),
            h("tbody", null, Array.from({ length: line.half }, (_, i) => { const a = slots[i], b = slots[i + line.half]; return h("tr", { key: i, className: "border-t border-gray-100" }, ...cell(a, "L"), h("td", { className: "text-center w-8" }, a.no), h("td", { className: "text-center w-8" }, b.no), ...cell(b, "R")); }))))),
        h(Card, { title: "Workers", right: h("span", { className: "text-[11px] text-gray-500" }, list.length) },
          h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search…" }),
          h(Select, { value: wl, onChange: setWl, className: "w-full mt-2", options: [{ value: "all", label: "All Lines" }, ...["01 Line", "02 Line", "03 Line", "04 Line", "Inline QC"]] }),
          h("div", { className: "mt-2 max-h-[560px] overflow-y-auto space-y-1" }, list.map((w) => { const on = slots.some((s) => s.worker === w.id);
            return h("div", { key: w.id, draggable: true, onDragStart: () => setDrag(w.id), onClick: () => setSelW(selW === w.id ? null : w.id), className: "flex items-center gap-2 rounded-lg border px-2 py-1.5 cursor-grab " + (selW === w.id ? "border-indigo-400 bg-indigo-50" : "border-gray-100") },
              h("span", { className: "w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center", style: { background: ["#ef4444", "#10b981", "#ec4899", "#8b5cf6", "#f59e0b", "#06b6d4"][w.id.charCodeAt(6) % 6] } }, w.name.split(" ").map((x) => x[0]).join("")),
              h("div", { className: "min-w-0 flex-1" }, h("div", { className: "text-[12px] font-semibold truncate" }, w.name), h("div", { className: "text-[10.5px] text-gray-500" }, w.id)),
              h("span", { className: "rounded px-1 text-[10px] " + (on ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500") }, on ? "placed" : w.line)); }))))),
    h(Modal, { open: pickFor != null, onClose: () => setPickFor(null), title: "Pick machine for station " + pickFor, width: 460 },
      h("div", { className: "max-h-[60vh] overflow-y-auto space-y-1" }, h("button", { onClick: () => { setSlots((ss) => ss.map((s) => (s.no === pickFor ? { ...s, machine: null, mtype: null, worker: null } : s))); setPickFor(null); }, className: "w-full text-left rounded-md border border-red-100 px-2 py-1.5 text-[12px] text-red-600" }, "— Clear station"),
        free.map((m) => h("button", { key: m.id, onClick: () => { setSlots((ss) => ss.map((s) => (s.no === pickFor ? { ...s, machine: m.id, mtype: m.type } : s.machine === m.id ? { ...s, machine: null, mtype: null } : s))); setPickFor(null); }, className: "w-full text-left rounded-md border border-gray-100 px-2 py-1.5 text-[12px] hover:bg-blue-50" }, h("b", null, m.id), " · " + typeName(m.type), h("span", { className: "text-gray-400" }, " · " + m.location))))));
};

const Attendance = ({ li }) => {
  const [toast, toastNode] = useToast();
  const st = useStore();
  const line = st.lines[li] || st.lines[0];
  const [date, setDate] = useState(today());
  const isToday = date === today();
  const { rows, log, present, staffed } = lineAttendance(line, date);
  usePaPageContext({ page: "Attendance", section: line.name, date });
  const station = (s, right) => h("td", { className: "px-2 py-1.5 " + (right ? "text-right" : "") }, s.machine ? h("span", { className: "rounded border px-1.5 py-0.5 text-[10.5px] whitespace-nowrap " + (s.scan ? "border-emerald-200 bg-emerald-50 text-emerald-700" : s.worker ? "border-red-200 bg-red-50 text-red-600" : "border-gray-200 text-gray-400") }, s.mtype + " · " + s.machine.slice(-3)) : h("span", { className: "text-gray-300 text-[11px]" }, "— open —"));
  const worker = (s, right) => h("td", { className: "px-2 py-1.5 text-[11px] " + (right ? "text-right" : "") }, s.worker ? h("span", { className: s.scan ? "text-gray-800" : "text-gray-400 line-through" }, wName(s.worker)) : "");
  return h(Shell, { km: "វត្តមាន", title: "Attendance — " + line.name.replace("LINE", "Line"), wide: true },
    toastNode,
    h("div", { className: "max-w-[1300px] mx-auto" },
      h("div", { className: "rounded-xl border border-gray-200 bg-white px-4 py-3 mb-3 flex flex-wrap items-center gap-3" }, h("div", null, h("b", { className: "text-[15px]" }, "Real-time Dashboard"), h("div", { className: "text-[12px] text-gray-500" }, "Monitor station occupancy and operator scan history.")),
        h("span", { className: "ml-auto flex gap-2" }, h("input", { type: "date", value: date, max: today(), onChange: (e) => setDate(e.target.value), className: "rounded-md border border-gray-300 px-2 py-1.5 text-[12.5px]" }), h(Btn, { tone: "blue", onClick: () => toast("Records synced from the line scanners (demo)") }, h(RefreshCw, { size: 13 }), " Sync Records"))),
      h("div", { className: "grid grid-cols-3 gap-2 mb-3" }, [["Present", present + " / " + staffed, "text-emerald-600"], ["Absent", staffed - present, "text-red-600"], ["Late (after 07:30)", log.filter((r) => r.scan.late).length, "text-amber-600"]].map(([l, v, c]) => h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("div", { className: "text-[10.5px] font-semibold uppercase text-gray-500" }, l), h("div", { className: "text-[19px] font-bold " + c }, v)))),
      h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]" },
        h(Card, { title: "Station layout map", right: h("span", { className: "text-[11px] text-blue-600" }, "● LIVE STATIONS"), pad: false },
          h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full" }, h("thead", null, h("tr", { className: "bg-gray-50 text-[10px] uppercase text-gray-500" }, ["Worker", "Outer station", "#", "#", "Inner station", "Worker"].map((c, i) => h("th", { key: i, className: "px-2 py-1.5 " + (i > 3 ? "text-right" : "text-left") }, c)))),
            h("tbody", null, Array.from({ length: line.half }, (_, i) => { const a = rows[i], b = rows[i + line.half]; return h("tr", { key: i, className: "border-t border-gray-100" }, worker(a), station(a), h("td", { className: "text-center text-[11px] text-gray-500" }, a.no), h("td", { className: "text-center text-[11px] text-gray-500" }, b.no), station(b, true), worker(b, true)); }))))),
        h(Card, { title: "Attendance log", sub: log.length + " total entries " + (isToday ? "today" : "on " + date), right: h(Clock, { size: 15, className: "text-gray-400" }) },
          h("div", { className: "max-h-[560px] overflow-y-auto divide-y divide-gray-50" }, log.map((r) => h("div", { key: r.no, className: "flex items-center gap-2 py-1.5 text-[12px]" }, h("span", { className: "font-mono text-gray-500 w-11" }, r.t), h("span", { className: "flex-1 truncate font-semibold" }, wName(r.worker)), h("span", { className: "text-[10.5px] text-gray-500" }, "S" + r.no), r.scan.late && h("span", { className: "rounded bg-amber-50 px-1 text-[10px] text-amber-700" }, "late"))))))));
};

// ===================================================================================================
// MACHINE INVENTORY
const ST_TONE = { Active: "bg-emerald-50 text-emerald-700", Inactive: "bg-gray-100 text-gray-500", Maintenance: "bg-amber-50 text-amber-700" };
export const MachineInventory = () => {
  usePaPageContext({ page: "Machine Inventory" });
  const [toast, toastNode] = useToast();
  const st = useStore();
  const [q, setQ] = useState(""), [qq, setQq] = useState("");
  const [form, setForm] = useState(null);
  const [typesOpen, setTypesOpen] = useState(false);
  const rows = st.machines.filter((m) => !qq || (m.id + m.name + typeName(m.type) + m.location).toLowerCase().includes(qq.toLowerCase()));
  const cnt = (s) => st.machines.filter((m) => m.status === s).length;
  return h(Shell, { km: "បញ្ជីម៉ាស៊ីន", title: "Machine Inventory" },
    toastNode,
    h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
      h("div", { className: "flex items-center rounded-lg border border-gray-300 bg-white pl-2 pr-1 py-0.5 w-full sm:w-auto" }, h(Search, { size: 14, className: "text-gray-400" }),
        h("input", { value: q, onChange: (e) => setQ(e.target.value), onKeyDown: (e) => e.key === "Enter" && setQq(q), placeholder: "Search machine code, name, type…", className: "px-2 py-1 text-[13px] outline-none flex-1 sm:w-56" }),
        h("button", { onClick: () => setQq(q), className: "rounded-md bg-blue-600 px-2.5 py-1 text-[12px] font-semibold text-white" }, "Search")),
      h("span", { className: "ml-auto flex gap-2" }, h("button", { onClick: () => setTypesOpen(true), className: "rounded-lg bg-amber-500 px-3 py-2 text-[12.5px] font-semibold text-white" }, "⚙ Machine Types"), h("button", { onClick: () => setForm({ id: "", name: "", type: "", status: "Active", location: "Machine store" }), className: "rounded-lg bg-blue-600 px-3 py-2 text-[12.5px] font-semibold text-white" }, "+ Add Machine"))),
    h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, [["Machines", st.machines.length, ""], ["Active", cnt("Active"), "text-emerald-600"], ["Maintenance", cnt("Maintenance"), "text-amber-600"], ["Inactive", cnt("Inactive"), "text-gray-500"]].map(([l, v, c]) => h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" }, h("div", { className: "text-[10.5px] font-semibold uppercase text-gray-500" }, l), h("div", { className: "text-[20px] font-bold " + c }, v)))),
    h(Card, { pad: false }, h(Table, { dense: true, rows, cols: [
      { key: "id", label: "Machine Code", render: (r) => h("b", { className: "font-mono text-[12px] text-blue-700 whitespace-nowrap" }, r.id) }, { key: "name", label: "Name" },
      { key: "type", label: "Type", render: (r) => typeName(r.type) }, { key: "location", label: "Location" },
      { key: "status", label: "Status", render: (r) => h("span", { className: "rounded px-1.5 py-0.5 text-[11px] font-semibold " + ST_TONE[r.status] }, r.status) },
      { key: "serviced", label: "Last service" },
      { key: "a", label: "Action", render: (r) => h("div", { className: "flex gap-1" }, h("button", { onClick: () => setForm({ ...r, edit: true }), className: "p-1 text-gray-500" }, h(Pencil, { size: 13 })), h("button", { onClick: () => { put((x) => ({ ...x, machines: x.machines.filter((m) => m.id !== r.id) })); toast("Removed from the demo list"); }, className: "p-1 text-gray-400 hover:text-red-600" }, h(Trash2, { size: 13 }))) },
    ] })),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Showing " + rows.length + " machines · Training demo — TEST FACTORY CO LTD."),
    form && h(Modal, { open: true, onClose: () => setForm(null), title: form.edit ? "Edit Machine" : "Add New Machine", width: 440 }, h(MachineForm, { m: form, types: st.types, onCancel: () => setForm(null), onSave: (m) => { put((x) => ({ ...x, machines: form.edit ? x.machines.map((y) => (y.id === form.id ? { ...y, ...m } : y)) : [{ ...m, serviced: today(), brand: "Brand A" }, ...x.machines] })); setForm(null); toast(form.edit ? "Machine updated (demo)" : "Machine " + m.id + " created (demo)"); } })),
    h(Modal, { open: typesOpen, onClose: () => setTypesOpen(false), title: "Manage Machine Types", width: 440 }, h(TypesBox, { types: st.types, count: (c) => st.machines.filter((m) => m.type === c).length })));
};

const MachineForm = ({ m, types, onSave, onCancel }) => {
  const [f, setF] = useState(m);
  const L = (l, req, n) => h("label", { className: "block text-[12px]" }, h("div", { className: "mb-0.5 font-semibold text-gray-700" }, l, req && h("span", { className: "text-red-500" }, " *")), n);
  return h("div", { className: "space-y-3" },
    L("Machine Code", true, h(Input, { value: f.id, disabled: !!m.edit, onChange: (e) => setF({ ...f, id: e.target.value.toUpperCase() }), placeholder: "e.g. TF-SNLS-050" })),
    L("Machine Name", false, h(Input, { value: f.name, onChange: (e) => setF({ ...f, name: e.target.value }) })),
    L("Machine Type", false, h(Select, { value: f.type, onChange: (v) => setF({ ...f, type: v }), className: "w-full", options: [{ value: "", label: "-- None --" }, ...types.map((t) => ({ value: t.code, label: t.name }))] })),
    L("Location", false, h(Input, { value: f.location, onChange: (e) => setF({ ...f, location: e.target.value }) })),
    L("Status", false, h(Select, { value: f.status, onChange: (v) => setF({ ...f, status: v }), className: "w-full", options: ["Active", "Inactive", "Maintenance"] })),
    h("div", { className: "flex justify-end gap-2" }, h(Btn, { onClick: onCancel }, "Cancel"), h(Btn, { tone: "blue", disabled: !f.id, onClick: () => onSave(f) }, m.edit ? "Save" : "Create")));
};

const TypesBox = ({ types, count }) => {
  const [q, setQ] = useState(""), [n, setN] = useState("");
  const list = types.filter((t) => !q || t.name.toLowerCase().includes(q.toLowerCase()));
  return h("div", null, h("div", { className: "text-[12px] text-gray-500 mb-2" }, "Add or remove machine types used for classification."),
    h("div", { className: "flex gap-2 mb-2" }, h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search types…" })),
    h("div", { className: "max-h-[50vh] overflow-y-auto divide-y divide-gray-100 rounded-md border border-gray-100" }, list.map((t) => h("div", { key: t.code, className: "flex justify-between px-2 py-1.5 text-[12.5px]" }, h("span", null, h("b", { className: "font-mono text-[11px] text-gray-500 mr-2" }, t.code), t.name), h("span", { className: "text-gray-500" }, count(t.code) + " machines")))),
    h("div", { className: "flex gap-2 mt-3" }, h(Input, { value: n, onChange: (e) => setN(e.target.value), placeholder: "New type name" }), h(Btn, { tone: "dark", disabled: !n, onClick: () => { types.push({ code: n.slice(0, 4).toUpperCase(), name: n }); setN(""); } }, "+ Add Type")),
    h("div", { className: "mt-2 text-[11px] text-gray-500" }, types.length + " total types"));
};
