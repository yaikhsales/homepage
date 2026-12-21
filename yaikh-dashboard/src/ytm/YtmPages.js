// YTM pages — real working screens for the five YTM cards (they were screenshots before):
// System Setup · Machine Location (Machine Layout, Transfers) · Setup and Repair · Routine Maintenance ·
// Data (Analysis, Report). Each page: key figures, filters, a table, a detail window on row click and CSV
// export; phone-friendly (tables scroll sideways, filters wrap). Data from ytmData.js (training demo).
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Search } from "lucide-react";
import { usePaPageContext } from "../chatbot/page-context";
import { h, Shell, Card, Btn, Select, Table, Modal, useToast, KM } from "../ce/v2/kit";
import { ytmData, downloadCsv, LINES, MECHANICS, PM_RULES, PROBLEMS, PARTS, FACTORY } from "./ytmData";

const TONE = {
  Open: "bg-red-50 text-red-700", "In progress": "bg-blue-50 text-blue-700", "Waiting parts": "bg-amber-50 text-amber-700", Done: "bg-emerald-50 text-emerald-700",
  Planned: "bg-gray-100 text-gray-600", Requested: "bg-amber-50 text-amber-700", Moving: "bg-blue-50 text-blue-700",
  High: "bg-red-50 text-red-700", Medium: "bg-amber-50 text-amber-700", Low: "bg-gray-100 text-gray-600",
  Overdue: "bg-red-50 text-red-700", "Due this week": "bg-amber-50 text-amber-700", OK: "bg-emerald-50 text-emerald-700",
  Active: "bg-emerald-50 text-emerald-700", Inactive: "bg-gray-100 text-gray-500", Maintenance: "bg-amber-50 text-amber-700",
};
const Badge = ({ v }) => h("span", { className: "rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap " + (TONE[v] || "bg-gray-100 text-gray-600") }, v);
const Mono = ({ v }) => h("b", { className: "font-mono text-[12px] text-blue-700 whitespace-nowrap" }, v);
const OPEN = ["Open", "In progress", "Waiting parts"];

const VIEWS = {
  "system-setup": { km: "ការកំណត់ប្រព័ន្ធ", title: "System Setup" },
  "machine-layout": { km: "ប្លង់ម៉ាស៊ីន", title: "Machine Layout", parent: "Machine Location" },
  transfers: { km: "ការផ្ទេរម៉ាស៊ីន", title: "Transfers", parent: "Machine Location" },
  "setup-repair": { km: "ការរៀបចំ និងជួសជុល", title: "Setup and Repair" },
  "routine-maintenance": { km: "ការថែទាំប្រចាំ", title: "Routine Maintenance" },
  analysis: { km: "ការវិភាគ", title: "Analysis", parent: "Data" },
  report: { km: "របាយការណ៍", title: "Report", parent: "Data" },
};
export const YTM_VIEWS = Object.keys(VIEWS);

// ---- shared bits --------------------------------------------------------------------------------
const Figures = ({ items }) =>
  h("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-3" }, items.map(([l, v, c, s]) =>
    h("div", { key: l, className: "rounded-xl border border-gray-200 bg-white px-3 py-2" },
      h("div", { className: "text-[11px] text-gray-500" }, l), h("div", { className: "text-[20px] font-bold leading-tight " + (c || "text-gray-900") }, v),
      s && h("div", { className: "text-[10.5px] text-gray-400" }, s))));

const Filters = ({ q, setQ, selects, onCsv, extra }) =>
  h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
    h("div", { className: "flex items-center rounded-lg border border-gray-300 bg-white pl-2 pr-2 py-0.5 w-full sm:w-auto" },
      h(Search, { size: 14, className: "text-gray-400" }),
      h("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search…", className: "px-2 py-1 text-[13px] outline-none flex-1 sm:w-48" })),
    selects.map(([v, set, opts, label]) => h(Select, { key: label, value: v, onChange: set, options: [{ value: "", label }, ...opts.map((o) => ({ value: o, label: o }))] })),
    extra || null,
    h("span", { className: "ml-auto" }, h(Btn, { onClick: onCsv }, h(Download, { size: 13 }), "CSV")));

const match = (q, r, keys) => !q || keys.map((k) => r[k]).join(" ").toLowerCase().includes(q.toLowerCase());
const Field = ({ l, v }) => h("div", { className: "py-1.5 border-b border-gray-100 flex justify-between gap-3 text-[13px]" }, h("span", { className: "text-gray-500" }, l), h("span", { className: "font-medium text-right" }, v));
const Detail = ({ rows }) => h("div", null, rows.filter(Boolean).map(([l, v]) => h(Field, { key: l, l, v })));
const Foot = ({ n, what }) => h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Showing " + n + " " + what + " · Training demo — " + FACTORY + ".");

// machine detail (used by several pages): place, PM, its tickets
const MachineDetail = ({ id }) => {
  const d = ytmData(); const m = d.machines.find((x) => x.id === id); if (!m) return h("div", null, id);
  const tk = d.tickets.filter((t) => t.machine === id);
  return h("div", null,
    h(Detail, { rows: [["Machine", h(Mono, { v: m.id })], ["Name", m.name], ["Location", m.location], ["Status", h(Badge, { v: m.status })], ["Last PM", m.serviced], ["Next PM", m.pmNext + " (" + (m.pmLeft < 0 ? -m.pmLeft + " days late" : m.pmLeft + " days") + ")"], ["PM every", m.pmDays + " days"]] }),
    h("div", { className: "mt-3 text-[12px] font-semibold text-gray-700" }, "Repair history (" + tk.length + ")"),
    tk.length ? h("div", { className: "mt-1 space-y-1" }, tk.map((t) => h("div", { key: t.id, className: "flex flex-wrap items-center gap-2 text-[12px]" }, h(Mono, { v: t.id }), t.reported, " · ", t.problem, " · ", t.downtime + " min", h(Badge, { v: t.status }))))
      : h("div", { className: "text-[12px] text-gray-400 mt-1" }, "No repair tickets for this machine."));
};

// ---- System Setup ---------------------------------------------------------------------------------
const SystemSetup = () => {
  const d = ytmData();
  const [tab, setTab] = useState("types"); const [q, setQ] = useState(""); const [sel, setSel] = useState(null);
  const types = Object.entries(PM_RULES).map(([code, [days, check]]) => ({ id: code, code, days, check, count: d.machines.filter((m) => m.type === code).length }));
  const tabs = {
    types: { label: "Machine types & PM", rows: types, cols: [{ key: "code", label: "Type", render: (r) => h(Mono, { v: r.code }) }, { key: "count", label: "Machines", right: true }, { key: "days", label: "PM every (days)", right: true }, { key: "check", label: "PM checklist" }] },
    mechanics: { label: "Mechanics", rows: MECHANICS.map((m) => ({ ...m, open: d.tickets.filter((t) => t.mechanic === m.name && OPEN.includes(t.status)).length })), cols: [{ key: "id", label: "ID", render: (r) => h(Mono, { v: r.id }) }, { key: "name", label: "Name" }, { key: "shift", label: "Shift" }, { key: "skill", label: "Skills" }, { key: "open", label: "Open jobs", right: true }] },
    problems: { label: "Problem codes", rows: PROBLEMS.map(([code, name]) => ({ id: code, code, name, count: d.tickets.filter((t) => t.problemCode === code).length })), cols: [{ key: "code", label: "Code", render: (r) => h(Mono, { v: r.code }) }, { key: "name", label: "Problem" }, { key: "count", label: "Tickets", right: true }] },
    parts: { label: "Spare parts", rows: PARTS.map((p) => ({ ...p, id: p.code, used: d.tickets.filter((t) => t.partCode === p.code).length })), cols: [{ key: "code", label: "Code", render: (r) => h(Mono, { v: r.code }) }, { key: "name", label: "Part" }, { key: "km", label: "Khmer", render: (r) => h("span", { style: KM }, r.km) }, { key: "price", label: "Price $", right: true, render: (r) => r.price.toFixed(2) }, { key: "used", label: "Used", right: true }] },
  };
  const t = tabs[tab]; const rows = t.rows.filter((r) => match(q, r, Object.keys(r)));
  usePaPageContext({ page: "YTM System Setup", section: t.label });
  return h("div", null,
    h(Figures, { items: [["Machine types", types.length], ["Mechanics", MECHANICS.length], ["Problem codes", PROBLEMS.length], ["Spare parts", PARTS.length]] }),
    h("div", { className: "flex flex-wrap gap-1 mb-3" }, Object.entries(tabs).map(([k, v]) => h("button", { key: k, onClick: () => { setTab(k); setQ(""); }, className: "rounded-full px-3 py-1 text-[12px] font-semibold border " + (tab === k ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-300") }, v.label))),
    h(Filters, { q, setQ, selects: [], onCsv: () => downloadCsv("ytm-" + tab, rows, t.cols) }),
    h(Card, { pad: false }, h(Table, { dense: true, rows, cols: t.cols, onRow: setSel })),
    h(Foot, { n: rows.length, what: "records" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: t.label + " · " + (sel && (sel.code || sel.id)), width: 460 }, sel && h(Detail, { rows: t.cols.map((c) => [c.label, c.render ? c.render(sel) : String(sel[c.key])]) })));
};

// ---- Machine Layout -------------------------------------------------------------------------------
const MachineLayout = () => {
  const d = ytmData();
  const [line, setLine] = useState(""); const [q, setQ] = useState(""); const [sel, setSel] = useState(null);
  const openBy = useMemo(() => Object.fromEntries(d.tickets.filter((t) => OPEN.includes(t.status)).map((t) => [t.machine, t])), [d]);
  const state = (m) => (openBy[m.id] ? "Repair" : m.pmState === "Overdue" ? "PM late" : m.status === "Active" ? "Running" : m.status);
  const COL = { Repair: "bg-red-500", "PM late": "bg-amber-400", Running: "bg-emerald-500", Maintenance: "bg-gray-400", Inactive: "bg-gray-300" };
  const places = [...LINES, "Maintenance bay", "Machine store"].filter((p) => !line || p === line);
  const ms = d.machines.filter((m) => match(q, m, ["id", "name", "type", "location"]));
  const cnt = (s) => d.machines.filter((m) => state(m) === s).length;
  usePaPageContext({ page: "YTM Machine Layout", group: line || "All lines", summary: `${cnt("Running")} running, ${cnt("Repair")} in repair, ${cnt("PM late")} PM late` });
  const cols = [{ key: "id", label: "Machine" }, { key: "type", label: "Type" }, { key: "location", label: "Location" }, { key: "st", label: "State", csv: state }, { key: "pmNext", label: "Next PM" }];
  return h("div", null,
    h(Figures, { items: [["Machines", d.machines.length], ["Running", cnt("Running"), "text-emerald-600"], ["In repair", cnt("Repair"), "text-red-600"], ["PM late", cnt("PM late"), "text-amber-600"]] }),
    h(Filters, { q, setQ, selects: [[line, setLine, [...LINES, "Maintenance bay", "Machine store"], "All places"]], onCsv: () => downloadCsv("ytm-machine-layout", ms.filter((m) => !line || m.line === line), cols) }),
    h("div", { className: "flex flex-wrap gap-3 mb-3 text-[11.5px] text-gray-600" }, Object.entries(COL).map(([k, c]) => h("span", { key: k, className: "inline-flex items-center gap-1" }, h("span", { className: "w-3 h-3 rounded " + c }), k))),
    h("div", { className: "space-y-3" }, places.map((p) => {
      const here = ms.filter((m) => m.line === p);
      return h(Card, { key: p, title: p, sub: here.length + " machines" },
        here.length ? h("div", { className: "grid gap-1.5", style: { gridTemplateColumns: "repeat(auto-fill, minmax(78px, 1fr))" } }, here.map((m) => {
          const s = state(m);
          return h("button", { key: m.id, onClick: () => setSel(m.id), title: m.id + " · " + s, className: "rounded-md text-white text-left px-1.5 py-1 leading-tight hover:ring-2 hover:ring-blue-300 " + COL[s] },
            h("div", { className: "text-[10px] opacity-90" }, (m.location.split(" · ")[1] || "")), h("div", { className: "text-[11px] font-bold font-mono" }, m.id.replace("TF-", "")));
        })) : h("div", { className: "text-[12px] text-gray-400" }, "No machines match."));
    })),
    h(Foot, { n: ms.length, what: "machines" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: "Machine " + sel, width: 480 }, sel && h(MachineDetail, { id: sel })));
};

// ---- Transfers ------------------------------------------------------------------------------------
const Transfers = () => {
  const d = ytmData(); const [toast, toastNode] = useToast();
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [to, setTo] = useState(""); const [sel, setSel] = useState(null);
  const rows = d.transfers.filter((r) => match(q, r, ["id", "machine", "from", "to", "reason", "by"]) && (!st || r.status === st) && (!to || r.to === to));
  usePaPageContext({ page: "YTM Transfers", summary: d.transfers.filter((t) => t.status !== "Done").length + " transfers not finished" });
  const cols = [{ key: "id", label: "Transfer", render: (r) => h(Mono, { v: r.id }) }, { key: "date", label: "Date" }, { key: "machine", label: "Machine" }, { key: "from", label: "From" }, { key: "to", label: "To" }, { key: "reason", label: "Reason" }, { key: "by", label: "By" }, { key: "status", label: "Status", render: (r) => h(Badge, { v: r.status }) }];
  const places = [...LINES, "Maintenance bay", "Machine store"];
  return h("div", null, toastNode,
    h(Figures, { items: [["Transfers (recent)", d.transfers.length], ["Requested", d.transfers.filter((t) => t.status === "Requested").length, "text-amber-600"], ["Moving", d.transfers.filter((t) => t.status === "Moving").length, "text-blue-600"], ["Done", d.transfers.filter((t) => t.status === "Done").length, "text-emerald-600"]] }),
    h(Filters, { q, setQ, selects: [[st, setSt, ["Requested", "Moving", "Done"], "All status"], [to, setTo, places, "Any destination"]], onCsv: () => downloadCsv("ytm-transfers", rows, cols), extra: h(Btn, { tone: "blue", onClick: () => toast("New transfer form — demo only, nothing is saved") }, "+ New transfer") }),
    h(Card, { pad: false }, h(Table, { dense: true, rows, cols, onRow: setSel })),
    h(Foot, { n: rows.length, what: "transfers" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: "Transfer " + (sel && sel.id), width: 480 }, sel && h("div", null,
      h(Detail, { rows: [["Date", sel.date], ["From → To", sel.from + " → " + sel.to], ["Reason", sel.reason], ["Moved by", sel.by], ["Status", h(Badge, { v: sel.status })]] }),
      h("div", { className: "mt-3" }, h(MachineDetail, { id: sel.machine })))));
};

// ---- Setup and Repair -----------------------------------------------------------------------------
const SetupRepair = () => {
  const d = ytmData(); const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("repair");
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [ln, setLn] = useState(""), [pr, setPr] = useState(""); const [sel, setSel] = useState(null);
  const tk = d.tickets.filter((r) => match(q, r, ["id", "machine", "problem", "mechanic", "part", "order"]) && (!st || r.status === st) && (!ln || r.line === ln) && (!pr || r.priority === pr));
  const su = d.setups.filter((r) => match(q, r, ["id", "line", "order", "mechanic"]) && (!st || r.status === st) && (!ln || r.line === ln));
  const open = d.tickets.filter((t) => OPEN.includes(t.status));
  usePaPageContext({ page: "YTM Setup and Repair", section: tab === "repair" ? "Repair tickets" : "Style set-ups", summary: open.length + " repair tickets open: " + open.map((t) => t.id + " " + t.machine + " " + t.problem).join("; ") });
  const tcols = [{ key: "id", label: "Ticket", render: (r) => h(Mono, { v: r.id }) }, { key: "reported", label: "Reported" }, { key: "machine", label: "Machine" }, { key: "line", label: "Line" }, { key: "problem", label: "Problem" }, { key: "priority", label: "Priority", render: (r) => h(Badge, { v: r.priority }) }, { key: "mechanic", label: "Mechanic" }, { key: "downtime", label: "Down (min)", right: true }, { key: "part", label: "Part used" }, { key: "status", label: "Status", render: (r) => h(Badge, { v: r.status }) }];
  const scols = [{ key: "id", label: "Set-up", render: (r) => h(Mono, { v: r.id }) }, { key: "date", label: "Date" }, { key: "line", label: "Line" }, { key: "order", label: "Order" }, { key: "machines", label: "Machines", right: true }, { key: "minutes", label: "Minutes", right: true }, { key: "mechanic", label: "Lead" }, { key: "status", label: "Status", render: (r) => h(Badge, { v: r.status }) }];
  const isR = tab === "repair";
  return h("div", null, toastNode,
    h(Figures, { items: [["Open tickets", open.length, "text-red-600", open.filter((t) => t.status === "Waiting parts").length + " waiting parts"], ["Done tickets", d.tickets.filter((t) => t.status === "Done").length, "text-emerald-600"], ["Downtime, open", open.reduce((a, t) => a + t.downtime, 0) + " min", "text-amber-600"], ["Set-ups planned", d.setups.filter((s) => s.status !== "Done").length]] }),
    h("div", { className: "flex flex-wrap gap-1 mb-3" }, [["repair", "Repair tickets"], ["setup", "Style set-ups"]].map(([k, l]) => h("button", { key: k, onClick: () => { setTab(k); setSt(""); }, className: "rounded-full px-3 py-1 text-[12px] font-semibold border " + (tab === k ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-300") }, l))),
    h(Filters, {
      q, setQ, onCsv: () => (isR ? downloadCsv("ytm-repair-tickets", tk, tcols) : downloadCsv("ytm-setups", su, scols)),
      selects: isR ? [[st, setSt, ["Open", "In progress", "Waiting parts", "Done"], "All status"], [ln, setLn, LINES, "All lines"], [pr, setPr, ["High", "Medium", "Low"], "Any priority"]] : [[st, setSt, ["Planned", "In progress", "Done"], "All status"], [ln, setLn, LINES, "All lines"]],
      extra: h(Btn, { tone: "blue", onClick: () => toast((isR ? "New repair ticket" : "New set-up") + " — demo only, nothing is saved") }, isR ? "+ New ticket" : "+ New set-up"),
    }),
    h(Card, { pad: false }, isR ? h(Table, { dense: true, rows: tk, cols: tcols, onRow: setSel }) : h(Table, { dense: true, rows: su, cols: scols, onRow: setSel })),
    h(Foot, { n: isR ? tk.length : su.length, what: isR ? "tickets" : "set-ups" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: sel && sel.id, width: 500 }, sel && (sel.problem
      ? h("div", null, h(Detail, { rows: [["Reported", sel.reported], ["Problem", sel.problem + " (" + sel.problemCode + ")"], ["Priority", h(Badge, { v: sel.priority })], ["Order on the line", sel.order], ["Mechanic", sel.mechanic], ["Downtime", sel.downtime + " min"], ["Part used", sel.part + (sel.cost ? " · $" + sel.cost.toFixed(2) : "")], ["Status", h(Badge, { v: sel.status })], ["Note", sel.note]] }),
        h("div", { className: "mt-3" }, h(MachineDetail, { id: sel.machine })))
      : h(Detail, { rows: [["Date", sel.date], ["Line", sel.line], ["Order", sel.order], ["Machines set up", sel.machines], ["Time", sel.minutes + " min"], ["Lead mechanic", sel.mechanic], ["Status", h(Badge, { v: sel.status })]] }))));
};

// ---- Routine Maintenance --------------------------------------------------------------------------
const Routine = () => {
  const d = ytmData(); const [toast, toastNode] = useToast();
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [ln, setLn] = useState(""), [ty, setTy] = useState(""); const [sel, setSel] = useState(null);
  const rows = d.machines.filter((m) => match(q, m, ["id", "name", "type", "location"]) && (!st || m.pmState === st) && (!ln || m.line === ln) && (!ty || m.type === ty)).sort((a, b) => a.pmLeft - b.pmLeft);
  const late = d.machines.filter((m) => m.pmState === "Overdue");
  usePaPageContext({ page: "YTM Routine Maintenance", summary: late.length + " machines PM overdue; " + d.machines.filter((m) => m.pmState === "Due this week").length + " due this week" });
  const cols = [{ key: "id", label: "Machine", render: (r) => h(Mono, { v: r.id }) }, { key: "type", label: "Type" }, { key: "location", label: "Location" }, { key: "serviced", label: "Last PM" }, { key: "pmDays", label: "Every (days)", right: true }, { key: "pmNext", label: "Next PM" }, { key: "pmLeft", label: "Days left", right: true, render: (r) => h("span", { className: r.pmLeft < 0 ? "text-red-600 font-semibold" : "" }, r.pmLeft) }, { key: "pmState", label: "PM", render: (r) => h(Badge, { v: r.pmState }) }];
  return h("div", null, toastNode,
    h(Figures, { items: [["Machines on PM", d.machines.length], ["Overdue", late.length, "text-red-600"], ["Due this week", d.machines.filter((m) => m.pmState === "Due this week").length, "text-amber-600"], ["PM done (30 days)", d.pmDone.length, "text-emerald-600"]] }),
    h(Filters, { q, setQ, onCsv: () => downloadCsv("ytm-pm-schedule", rows, cols), selects: [[st, setSt, ["Overdue", "Due this week", "OK"], "Any PM state"], [ln, setLn, [...LINES, "Maintenance bay", "Machine store"], "All places"], [ty, setTy, Object.keys(PM_RULES), "All types"]] }),
    h(Card, { pad: false }, h(Table, { dense: true, rows, cols, onRow: setSel })),
    h(Foot, { n: rows.length, what: "machines" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: "PM · " + (sel && sel.id), width: 480 }, sel && h("div", null,
      h("div", { className: "rounded-lg bg-gray-50 border border-gray-200 p-2.5 text-[12.5px] mb-2" }, h("b", null, "Checklist: "), (PM_RULES[sel.type] || [0, "—"])[1]),
      h(MachineDetail, { id: sel.id }),
      h("div", { className: "mt-3 flex justify-end" }, h(Btn, { tone: "green", onClick: () => { toast("PM marked done — demo only, nothing is saved"); setSel(null); } }, "Mark PM done")))));
};

// ---- Analysis -------------------------------------------------------------------------------------
const Bars = ({ data, unit }) => {
  const max = Math.max(1, ...data.map((x) => x[1]));
  return h("div", { className: "space-y-1.5" }, data.map(([k, v]) => h("div", { key: k, className: "flex items-center gap-2 text-[12px]" },
    h("div", { className: "w-32 shrink-0 truncate text-gray-600" }, k),
    h("div", { className: "flex-1 h-4 rounded bg-gray-100 overflow-hidden" }, h("div", { className: "h-full rounded bg-blue-500", style: { width: (v / max) * 100 + "%" } })),
    h("div", { className: "w-16 text-right tabular-nums font-semibold" }, v + (unit || "")))));
};
const Analysis = () => {
  const d = ytmData();
  const [ln, setLn] = useState(""), [days, setDays] = useState("30"); const [sel, setSel] = useState(null);
  const from = new Date(Date.now() - Number(days) * 864e5).toISOString().slice(0, 10);
  const tk = d.tickets.filter((t) => t.reported >= from && (!ln || t.line === ln));
  const sum = (arr) => arr.reduce((a, t) => a + t.downtime, 0);
  const by = (key) => Object.entries(tk.reduce((a, t) => ({ ...a, [t[key]]: (a[t[key]] || 0) + t.downtime }), {})).sort((a, b) => b[1] - a[1]);
  const done = tk.filter((t) => t.status === "Done");
  const mttr = done.length ? Math.round(sum(done) / done.length) : 0;
  const top = Object.entries(tk.reduce((a, t) => ({ ...a, [t.machine]: (a[t.machine] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => ({ id, n, down: sum(tk.filter((t) => t.machine === id)) }));
  usePaPageContext({ page: "YTM Analysis", period: "last " + days + " days", group: ln || "All lines", summary: `${tk.length} tickets, ${sum(tk)} min downtime, MTTR ${mttr} min` });
  const cols = [{ key: "id", label: "Machine", render: (r) => h(Mono, { v: r.id }) }, { key: "n", label: "Tickets", right: true }, { key: "down", label: "Downtime (min)", right: true }];
  return h("div", null,
    h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
      h(Select, { value: days, onChange: setDays, options: [{ value: "7", label: "Last 7 days" }, { value: "14", label: "Last 14 days" }, { value: "30", label: "Last 30 days" }] }),
      h(Select, { value: ln, onChange: setLn, options: [{ value: "", label: "All lines" }, ...LINES] }),
      h("span", { className: "ml-auto" }, h(Btn, { onClick: () => downloadCsv("ytm-analysis-top-machines", top, cols) }, h(Download, { size: 13 }), "CSV"))),
    h(Figures, { items: [["Repair tickets", tk.length], ["Downtime", sum(tk) + " min", "text-red-600", (sum(tk) / 60).toFixed(1) + " hours"], ["MTTR", mttr + " min", "", "mean time to repair"], ["Parts cost", "$" + tk.reduce((a, t) => a + t.cost, 0).toFixed(2)]] }),
    h("div", { className: "grid gap-3 mb-3", style: { gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))" } },
      h(Card, { title: "Downtime by line", sub: "minutes" }, h(Bars, { data: by("line"), unit: "" })),
      h(Card, { title: "Downtime by problem", sub: "minutes" }, h(Bars, { data: by("problem") }))),
    h(Card, { pad: false, title: "Machines with most repairs", sub: "click a row for the machine" }, h(Table, { dense: true, rows: top, cols, onRow: (r) => setSel(r.id) })),
    h(Foot, { n: tk.length, what: "tickets analysed" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: "Machine " + sel, width: 480 }, sel && h(MachineDetail, { id: sel })));
};

// ---- Report ---------------------------------------------------------------------------------------
const Report = () => {
  const d = ytmData();
  const [kind, setKind] = useState("downtime"); const [ln, setLn] = useState(""); const [q, setQ] = useState(""); const [sel, setSel] = useState(null);
  const tk = d.tickets.filter((t) => (!ln || t.line === ln));
  const daily = Object.values(tk.reduce((a, t) => { const k = t.reported; a[k] = a[k] || { id: k, date: k, tickets: 0, downtime: 0, parts: 0, list: [] }; a[k].tickets++; a[k].downtime += t.downtime; a[k].parts += t.cost; a[k].list.push(t); return a; }, {})).sort((a, b) => (a.date < b.date ? 1 : -1));
  const mech = MECHANICS.map((m) => { const x = tk.filter((t) => t.mechanic === m.name); return { id: m.id, name: m.name, tickets: x.length, done: x.filter((t) => t.status === "Done").length, downtime: x.reduce((a, t) => a + t.downtime, 0), list: x }; });
  const parts = PARTS.map((p) => { const x = tk.filter((t) => t.partCode === p.code); return { id: p.code, code: p.code, name: p.name, qty: x.length, cost: x.length * p.price, list: x }; }).filter((p) => p.qty);
  const R = {
    downtime: { label: "Daily downtime", rows: daily, cols: [{ key: "date", label: "Date" }, { key: "tickets", label: "Tickets", right: true }, { key: "downtime", label: "Downtime (min)", right: true }, { key: "parts", label: "Parts $", right: true, render: (r) => r.parts.toFixed(2), csv: (r) => r.parts.toFixed(2) }] },
    mechanic: { label: "Mechanic workload", rows: mech, cols: [{ key: "name", label: "Mechanic" }, { key: "tickets", label: "Tickets", right: true }, { key: "done", label: "Done", right: true }, { key: "downtime", label: "Downtime (min)", right: true }] },
    parts: { label: "Spare parts used", rows: parts, cols: [{ key: "code", label: "Code", render: (r) => h(Mono, { v: r.code }) }, { key: "name", label: "Part" }, { key: "qty", label: "Qty", right: true }, { key: "cost", label: "Cost $", right: true, render: (r) => r.cost.toFixed(2), csv: (r) => r.cost.toFixed(2) }] },
  };
  const r = R[kind]; const rows = r.rows.filter((x) => match(q, x, Object.keys(x).filter((k) => k !== "list")));
  usePaPageContext({ page: "YTM Report", section: r.label, group: ln || "All lines" });
  return h("div", null,
    h(Figures, { items: [["Tickets", tk.length], ["Downtime", tk.reduce((a, t) => a + t.downtime, 0) + " min", "text-red-600"], ["Parts used", tk.filter((t) => t.partCode).length], ["Parts cost", "$" + tk.reduce((a, t) => a + t.cost, 0).toFixed(2)]] }),
    h("div", { className: "flex flex-wrap gap-1 mb-3" }, Object.entries(R).map(([k, v]) => h("button", { key: k, onClick: () => setKind(k), className: "rounded-full px-3 py-1 text-[12px] font-semibold border " + (kind === k ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-300") }, v.label))),
    h(Filters, { q, setQ, selects: [[ln, setLn, LINES, "All lines"]], onCsv: () => downloadCsv("ytm-report-" + kind, rows, r.cols) }),
    h(Card, { pad: false }, h(Table, { dense: true, rows, cols: r.cols, onRow: setSel })),
    h(Foot, { n: rows.length, what: "rows" }),
    h(Modal, { open: !!sel, onClose: () => setSel(null), title: r.label + " · " + (sel && (sel.date || sel.name)), width: 520 }, sel && h("div", { className: "space-y-1" },
      sel.list.map((t) => h("div", { key: t.id, className: "flex flex-wrap items-center gap-2 text-[12px] border-b border-gray-100 py-1" }, h(Mono, { v: t.id }), t.reported, " · ", t.machine, " · ", t.problem, " · ", t.downtime + " min", h(Badge, { v: t.status }))))));
};

const PAGES = { "system-setup": SystemSetup, "machine-layout": MachineLayout, transfers: Transfers, "setup-repair": SetupRepair, "routine-maintenance": Routine, analysis: Analysis, report: Report };

export default function YtmPage() {
  const { view } = useParams(); const navigate = useNavigate();
  const v = VIEWS[view]; const P = PAGES[view];
  if (!v) return h(Shell, { title: "YTM" }, h("div", { className: "text-[13px] text-gray-600" }, "This YTM page does not exist. ", h(Btn, { tone: "ghost", onClick: () => navigate("/dashboard/ytm") }, "Open YTM")));
  return h(Shell, { km: v.km, title: (v.parent ? v.parent + " · " : "YTM · ") + v.title, wide: true },
    h("div", { className: "flex flex-wrap items-center gap-2 mb-3" },
      h(Btn, { onClick: () => navigate("/dashboard/ytm") }, h(ArrowLeft, { size: 13 }), "YTM"),
      h("div", { className: "flex flex-wrap gap-1" }, Object.entries(VIEWS).map(([k, x]) => h("button", { key: k, onClick: () => navigate("/dashboard/ytm/" + k), className: "rounded-md px-2 py-1 text-[11.5px] font-medium " + (k === view ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-white") }, x.title)))),
    h(P));
}
