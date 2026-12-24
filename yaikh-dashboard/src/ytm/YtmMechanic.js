// YTM demo — Mechanic menu: transfers in/out, scan transfer, machine list & info, invoices, PM schedule and
// history, scan repair, repair history, machine report, analytics, broken needles, stock-in check, evaluation, sale.
import React, { useMemo, useState, Suspense, lazy } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Plus, Play } from "lucide-react";
import { useYtm, useTick, mins, nextPm, pmState, placeOf, moveMachine, upsert, act, reportProblem, probText, ME, today0, isoD, placeMachine, slotsOf } from "./ytmStore";
import { SUB, PROB, PROBLEMS, BUILDINGS, BUILDING, MECHANICS, TYPES, SUPPLIERS, FACTORIES, blocksOf } from "./ytmSeed";
import { ShowOnLayout } from "./ytmLayout";
import { Page, Tile, TileGrid, Card, Badge, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, DataTable, MachineScan, useToast, KM, fmtT } from "./ytmUi";
import { RepairWindow, MachineInfoModal } from "./YtmMain";
import { MaintenanceCalendar } from "./YtmPmCalendar";
import { CalendarDays, List } from "lucide-react";
import { TicketBoard, RepairReport, StatusChip, ProblemPicker } from "./ytmRepair";
// the guided demos load only when a visitor opens one
const RepairDemo = lazy(() => import("./demo/RepairDemo"));
const PmDemo = lazy(() => import("./demo/PmDemo"));
const DemoLoading = () => <div className="fixed inset-0 z-[500] bg-slate-900/70 flex items-center justify-center text-white text-[14px]">Loading the demo…</div>;
/** ?demo=repair / ?demo=pm opens a guided demo; closing it drops the parameter (Back closes it too). */
function useDemoParam(kind = "repair") {
  const [sp, setSp] = useSearchParams();
  return [sp.get("demo") === kind, (on) => { const n = new URLSearchParams(sp); if (on) n.set("demo", kind); else n.delete("demo"); setSp(n, { replace: !on }); }];
}

export const MECH_TILES = [
  ["/mechanic/machine-transfer-factory", "truckOut", "Machine Transfer Out", "ផ្លាស់ប្ដូរម៉ាស៊ីនទៅរោងចក្រ"], ["/mechanic/machine-receive-factory", "truckIn", "Machine Receive In", "ទទួលម៉ាស៊ីនពីរោងចក្រ"],
  ["/mechanic/scan-transfer", "scanMove", "Scan Transfer", "ផ្លាស់ប្ដូរទីតាំងម៉ាស៊ីនដោយប្រើស្កេន"], ["/mechanic/machines", "list", "Machines List", "តារាងឈ្មោះ និងព័ត៌មានរបស់ម៉ាស៊ីន"],
  ["/mechanic/machine-invoices", "invoice", "Machine Invoices", "វិក្កយបត្ររបស់ម៉ាស៊ីន"], ["/mechanic/machines/info", "info", "Machine Info", "ពិនិត្យមើលព័ត៌មានលំអិតរបស់ម៉ាស៊ីន"],
  ["/mechanic/maintenance", "calendar", "Schedule Maintenances", "កំណត់ត្រាត្រូវថែទាំម៉ាស៊ីន"], ["/mechanic/maintenance-histories", "history", "Maintenance Histories", "កំណត់ត្រាថែទាំម៉ាស៊ីន"],
  ["/mechanic/scan-repair", "qrPhone", "Scan Repair", "ស្កេន QR ដើម្បីជួសជុលម៉ាស៊ីន"], ["/mechanic/repair", "wrench", "Repair Histories", "កំណត់ត្រាជួសជុលម៉ាស៊ីន"],
  ["/mechanic/machine-report", "chart", "Machine Reports", "របាយការណ៍ប្រើប្រាស់របស់ម៉ាស៊ីន"], ["/mechanic/analytics", "pie", "Analytics", "របាយការណ៍វិភាគនៃទិន្នន័យ"],
  ["/mechanic/broken-sewing-needle-histories", "brokenNeedle", "Broken Sewing-Needle Histories", "កំណត់ត្រាចំនួនម្ជុលខូចរបស់ម៉ាស៊ីន"], ["/mechanic/machine-check-stock-in", "boxCheck", "Machine Check Stock In", "ពិនិត្យស្តុកម៉ាស៊ីនចូល"],
  ["/report/machine-repair-quantity", "ticket", "Machine Repair Quantity Reports", "របាយការណ៍ចំនួនជួលជុលម៉ាស៊ីន"], ["/report/mechanic-performance", "people", "Mechanic Performance", "របាយការណ៍លទ្ធផលការងារជាងជួសជុល"],
  ["/report/sewing-machine-payment-report", "rent", "Sewing Machine Transaction Report", "របាយការណ៍ម៉ាស៊ីនជួល"], ["/report/machine-problem-report", "wrench", "Machine Problem Report", "របាយការណ៍បញ្ហានៃម៉ាស៊ីន"],
  ["/report/machine-usage-report", "clock", "Machine Usage Report", "របាយការណ៍ប្រើប្រាស់ម៉ាស៊ីន"], ["/mechanic/move-machines", "line", "Move Machines", "ផ្លាស់ទីម៉ាស៊ីន"],
  ["/mechanic/mechanic-evaluation", "star", "Mechanic Evaluation", "វាយតម្លៃជាងជួសជុល"], ["/mechanic/machine-sale", "sale", "Machine Sale", "លក់ម៉ាស៊ីន"],
];
export const MechanicHub = () => <Page crumbs={[["Mechanic"]]} title="Mechanic" km="ជាងជួសជុល"><TileGrid>{MECH_TILES.map(([to, i, t, km]) => <Tile key={to} to={to} icon={i} title={t} km={km} />)}</TileGrid></Page>;

const mcCols = [
  { key: "no", label: "Machine No", render: (m) => <Mono v={m.no} /> }, { key: "name", label: "Machine Name", value: (m) => SUB[m.sub].en }, { key: "model", label: "Model No" },
  { key: "type", label: "Type" }, { key: "sub", label: "Subtype" }, { key: "state", label: "Status", render: (m) => <Badge v={m.state} /> }, { key: "brand", label: "Brand" },
  { key: "motor", label: "Motor Type" }, { key: "owned", label: "Owned Type", render: (m) => <Badge v={m.owned} /> }, { key: "asset", label: "Asset No" }, { key: "payDate", label: "Payment Date" },
  { key: "serial", label: "Serial No" }, { key: "active", label: "Machine Status", render: (m) => <Badge v={m.active} /> }, { key: "next", label: "Next Maintenance", value: (m) => (SUB[m.sub].powered ? isoD(nextPm(m)) : "—") },
  { key: "building", label: "Building", value: (m) => BUILDING[m.building].en }, { key: "loc", label: "Location", value: (m) => m.line + " " + m.station },
  { key: "map", label: "Layout", csv: () => "", render: (m) => <ShowOnLayout no={m.no} /> },
];

// ---------- Machines List ----------
export function MachinesList() {
  const s = useYtm(); const [type, setType] = useState(""); const [b, setB] = useState(""); const [state, setState] = useState(""); const [sel, setSel] = useState(null);
  const rows = s.machines.filter((m) => (!type || m.type === type) && (!b || m.building === b) && (!state || m.state === state || m.usage === state || m.active === state));
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machines List"]]} title="Machines List" km="តារាងឈ្មោះ និងព័ត៌មានរបស់ម៉ាស៊ីន">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-3"><Stat label="Total machines" value={s.machines.length} /><Stat label="In used" value={s.machines.filter((m) => m.usage === "In Used").length} tone="blue" /><Stat label="Remain (warehouse)" value={s.machines.filter((m) => m.usage === "Remain").length} /><Stat label="Broken now" value={s.machines.filter((m) => m.state !== "Normal").length} tone="red" /></div>
    <DataTable name="machines-list" rows={rows} cols={mcCols} onRow={setSel} initialHidden={["motor", "asset", "payDate"]}
      filters={<><Sel className="!w-44" value={type} onChange={setType} placeholder="All types" options={TYPES.map((t) => ({ value: t.code, label: t.en }))} /><Sel className="!w-44" value={b} onChange={setB} placeholder="All buildings" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /><Sel className="!w-40" value={state} onChange={setState} placeholder="All status" options={["Normal", "Waiting Repair", "Repairing", "In Used", "Remain", "Inactive"]} /></>} />
    <MachineInfoModal m={sel} onClose={() => setSel(null)} />
  </Page>;
}

// ---------- Machine Info (lookup) ----------
export function MachineInfo() {
  const s = useYtm(); const [sp] = useSearchParams(); const [m, setM] = useState(() => s.machines.find((x) => x.no === sp.get("m")) || null);
  const mm = m && s.machines.find((x) => x.no === m.no);
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Info"]]} title="Machine Info" km="ពិនិត្យមើលព័ត៌មានលំអិតរបស់ម៉ាស៊ីន">
    <Card title="Scan or type a machine number"><MachineScan onFound={setM} /></Card>
    {mm && <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
      <Card title="Machine" right={<ShowOnLayout no={mm.no} />}><div className="flex justify-center mb-3"><div className="p-2 bg-white border rounded-lg text-center"><QRCodeSVG value={mm.no} size={120} /><div className="font-mono text-[11px] mt-1">{mm.no}</div></div></div>
        <Kv rows={[["Name", SUB[mm.sub].en], ["ខ្មែរ / 中文", <span style={KM}>{SUB[mm.sub].km} · {SUB[mm.sub].zh}</span>], ["Brand / model", mm.brand + " · " + mm.model], ["Serial No", mm.serial], ["Motor", mm.motor], ["Owned", mm.owned + (mm.owned === "Rent" ? " · $" + mm.rate + "/day" : "")], ["Supplier", mm.supplier], ["Asset No", mm.asset], ["Entry date", mm.entry], ["Location", placeOf(mm)], ["Status", <Badge v={mm.state} />], ["Machine status", <Badge v={mm.active} />]]} /></Card>
      <Card title="Repair history" className="lg:col-span-2"><DataTable name={"repairs-" + mm.no} pageSize={8} rows={s.repairs.filter((r) => r.machine === mm.no).slice().reverse()} cols={[{ key: "id", label: "Ticket" }, { key: "t", label: "Reported", value: (r) => fmtT(r.reportedAt) }, { key: "p", label: "Problem", value: (r) => PROB[r.problem]?.en }, { key: "mechanic", label: "Mechanic" }, { key: "d", label: "Downtime (min)", right: true, value: (r) => (r.completedAt ? mins(r.completedAt - r.reportedAt) : "open") }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} /> }]} />
        <div className="mt-4 text-[12px] font-bold uppercase text-slate-600">Maintenance history</div>
        <DataTable name={"pm-" + mm.no} pageSize={5} search={false} rows={s.maint.filter((x) => x.machine === mm.no)} cols={[{ key: "d", label: "Maintenance Date", value: (x) => fmtT(x.date) }, { key: "scheduled", label: "Scheduled" }, { key: "mechanic", label: "Mechanic" }, { key: "mc", label: "M/C" }, { key: "oil", label: "Oil" }, { key: "motor", label: "Motor" }, { key: "eff", label: "Eff. %", right: true }]} /></Card></div>}
  </Page>;
}

// ---------- Schedule Maintenances ----------
export function MaintenanceSchedule() {
  const s = useYtm(); const [tab, setTab] = useState("Late"); const [b, setB] = useState(""); const [line, setLine] = useState("");
  const [view, setView] = useState(() => (new URLSearchParams(window.location.search).get("view") === "list" ? "list" : "cal"));
  const [demo, setDemo] = useDemoParam("pm"); const [lastDemo, setLastDemo] = useState(null);
  const base = s.machines.filter((m) => SUB[m.sub].powered && m.usage !== "Scrap" && (!b || m.building === b) && (!line || m.line === line));
  const cnt = (k) => base.filter((m) => (k === "This Month" ? ["Today", "This Week", "This Month"].includes(pmState(m)) : k === "This Week" ? ["Today", "This Week"].includes(pmState(m)) : pmState(m) === k)).length;
  const rows = base.filter((m) => (tab === "This Month" ? ["Today", "This Week", "This Month"].includes(pmState(m)) : tab === "This Week" ? ["Today", "This Week"].includes(pmState(m)) : pmState(m) === tab)).sort((x, y) => nextPm(x) - nextPm(y));
  const tabs = [["Late", "Not Yet Complete"], ["Today", "Today"], ["This Week", "This Week"], ["This Month", "This Month"]];
  const sw = <div className="inline-flex rounded-lg border border-[#41536d] bg-[#162337] p-0.5">{[["cal", CalendarDays, "Calendar"], ["list", List, "List"]].map(([k, Ico, l]) => <button key={k} onClick={() => setView(k)} className={"inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold " + (view === k ? "bg-[#f58b40] text-white" : "text-[#c6d4e8] hover:text-white")}><Ico size={15} />{l}</button>)}</div>;
  const demoDone = lastDemo && s.maint.find((x) => x.id === lastDemo);
  const demoPanel = <>{demo && <Suspense fallback={<DemoLoading />}><PmDemo onClose={(id) => { setDemo(false); if (typeof id === "string") setLastDemo(id); }} /></Suspense>}
    {demoDone && <div className="mb-3 rounded-lg border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-[13px] flex flex-wrap items-center gap-3"><b className="text-emerald-800">PM Demo saved</b><span><Mono v={demoDone.machine} /> done {fmtT(demoDone.date)} by {demoDone.mechanic} — today's cell shows it Done; next PM {isoD(nextPm(s.machines.find((m) => m.no === demoDone.machine) || {}))}</span><Link className="ml-auto text-blue-700 font-semibold" to={"/dashboard/ytm/mechanic/maintenance-histories?hl=" + demoDone.id}>Open Maintenance Histories →</Link><button className="text-slate-500" onClick={() => setLastDemo(null)}>✕</button></div>}</>;
  if (view === "cal") return <Page crumbs={[["Mechanic", "/mechanic"], ["Schedule Maintenances"]]} title="Schedule Maintenances" km="កំណត់ត្រាត្រូវថែទាំម៉ាស៊ីន" right={<div className="flex flex-wrap items-center gap-2"><Btn tone="navy" onClick={() => setDemo(true)}><Play size={14} /> PM Demo</Btn>{sw}</div>}>
    {demoPanel}
    <div className="flex flex-wrap gap-2 mb-3">{tabs.map(([k, l]) => <button key={k} onClick={() => { setTab(k); setView("list"); }} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold border bg-white border-slate-300 hover:border-[#2469df]">{l} <span className={"ml-1 rounded-full px-1.5 text-[11px] " + (k === "Late" ? "bg-red-500 text-white" : "bg-slate-200 text-slate-700")}>{cnt(k)}</span></button>)}</div>
    <MaintenanceCalendar s={s} base={base} />
  </Page>;
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Schedule Maintenances"]]} title="Schedule Maintenances" km="កំណត់ត្រាត្រូវថែទាំម៉ាស៊ីន" right={<div className="flex flex-wrap items-center gap-2"><Btn tone="navy" onClick={() => setDemo(true)}><Play size={14} /> PM Demo</Btn>{sw}</div>}>
    {demoPanel}
    <div className="flex flex-wrap gap-2 mb-3">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"rounded-lg px-3 py-1.5 text-[13px] font-semibold border " + (tab === k ? "bg-[#2469df] text-white border-[#2469df]" : "bg-white border-slate-300")}>{l} <span className={"ml-1 rounded-full px-1.5 text-[11px] " + (k === "Late" ? "bg-red-500 text-white" : "bg-slate-200 text-slate-700")}>{cnt(k)}</span></button>)}</div>
    <DataTable name={"pm-schedule-" + tab} rows={rows} filters={<><Sel className="!w-44" value={b} onChange={(v) => { setB(v); setLine(""); }} placeholder="All buildings" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /><Sel className="!w-36" value={line} onChange={setLine} placeholder="All lines" options={b ? BUILDING[b].lines : []} /></>}
      cols={[{ key: "no", label: "Machine No", render: (m) => <Mono v={m.no} /> }, { key: "brand", label: "Brand" }, { key: "model", label: "Model No" }, { key: "type", label: "Type" }, { key: "sub", label: "Subtype" }, { key: "payDate", label: "Payment Date" }, { key: "owned", label: "Owned Type" }, { key: "serial", label: "Serial No" }, { key: "f", label: "Maintenance Freq.", value: (m) => m.pmDays + " days" }, { key: "checklist", label: "Checklist No" }, { key: "sch", label: "Schedule", value: (m) => isoD(nextPm(m)) }, { key: "st", label: "Status", render: (m) => <Badge v={pmState(m)} />, value: (m) => pmState(m) }, { key: "loc", label: "Location", value: (m) => m.line + " " + m.station },
        { key: "go", label: "", csv: () => "", render: (m) => <Link className="text-orange-600 font-semibold text-[12px] whitespace-nowrap" to={"/dashboard/ytm/mechanic/scan-maintenance?m=" + m.no}>Do PM →</Link> }]} />
  </Page>;
}
export function MaintenanceHistories() {
  const s = useYtm(); const hl = new URLSearchParams(window.location.search).get("hl") || "";
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Maintenance Histories"]]} title="Maintenance Histories" km="កំណត់ត្រាថែទាំម៉ាស៊ីន">
    {hl && s.maint.some((x) => x.id === hl) && <div className="mb-2 rounded-lg border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-[13px]"><b>New record {hl}</b> — highlighted at the top of the table.</div>}
    <DataTable name="maintenance-histories" rows={s.maint} rowClass={(x) => (x.id === hl ? "!bg-emerald-100 ring-2 ring-inset ring-emerald-400" : "")} cols={[{ key: "d", label: "Maintenance Date", value: (x) => fmtT(x.date) }, { key: "machine", label: "Machine No", render: (x) => <Mono v={x.machine} /> }, { key: "brand", label: "Brand", value: (x) => (s.machines.find((m) => m.no === x.machine) || {}).brand }, { key: "sub", label: "Subtype" }, { key: "mechanic", label: "Mechanic" }, { key: "scheduled", label: "Scheduled Date" }, { key: "checklist", label: "Checklist No" }, { key: "mc", label: "M/C Condition", render: (x) => <Badge v={x.mc} /> }, { key: "oil", label: "Oil Condition" }, { key: "motor", label: "Motor Condition" }, { key: "eff", label: "M/C Efficiency %", right: true }, { key: "remark", label: "Remark" }, { key: "loc", label: "Location", value: (x) => x.line + " " + x.station }]} />
  </Page>;
}

// ---------- Scan Repair ----------
export function ScanRepair() {
  const s = useYtm(); const [m, setM] = useState(null); const [rep, setRep] = useState(null); const [probs, setProbs] = useState([]); const [toast, toastNode] = useToast(); const [demo, setDemo] = useDemoParam();
  const open = m && s.repairs.find((r) => r.machine === m.no && r.status !== "Completed");
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Scan Repair"]]} title="Scan Repair" km="ស្កេន QR ដើម្បីជួសជុលម៉ាស៊ីន" right={<Btn tone="navy" onClick={() => setDemo(true)}><Play size={14} /> Repair Demo</Btn>}>
    <Card title="Scan the broken machine"><MachineScan filter={(x) => SUB[x.sub].powered} onFound={(x) => { setM(x); setProbs([]); }} />
      {m && <div className="mt-3">{open ? <div className="flex flex-wrap items-center gap-3 text-[13.5px]"><Mono v={m.no} /><StatusChip r={open} /><span>{probText(open)}</span><Btn tone={open.status === "Waiting Repair" ? "orange" : "green"} onClick={() => setRep(open)}>{open.status === "Waiting Repair" ? "Accept & Start Repair" : "Complete repair"}</Btn></div>
        : <div><div className="text-[13px] mb-2"><Mono v={m.no} /> · no open ticket — report it here</div><ProblemPicker m={m} value={probs} onChange={setProbs} /><Btn tone="red" className="mt-2" disabled={!probs.length} onClick={() => { const r = reportProblem(m.no, probs, ME.name); if (r === "open") toast("This machine already has an open ticket"); else { toast("Saved — Waiting Repair"); setProbs([]); } }}>Report</Btn></div>}</div>}
    </Card>
    <div className="mt-4"><TicketBoard onPick={setRep} /></div>
    <RepairWindow repair={rep} onClose={() => setRep(null)} />{toastNode}
    {demo && <Suspense fallback={<DemoLoading />}><RepairDemo onClose={() => setDemo(false)} /></Suspense>}
  </Page>;
}
export const repairCols = (s) => [
  { key: "id", label: "Ticket No", render: (r) => <Mono v={r.id} /> }, { key: "machine", label: "Machine No" }, { key: "brand", label: "Brand", value: (r) => (s.machines.find((m) => m.no === r.machine) || {}).brand }, { key: "type", label: "Type", value: (r) => SUB[r.sub].type }, { key: "sub", label: "Subtype" },
  { key: "reporter", label: "Reported By" }, { key: "mechanic", label: "Mechanic" }, { key: "completedBy", label: "Completed By" },
  { key: "w", label: "Waiting Repair Time", right: true, value: (r) => (r.arrivedAt ? mins(r.arrivedAt - r.reportedAt) + " m" : "—") }, { key: "rt", label: "Repair Time", right: true, value: (r) => (r.completedAt ? mins(r.completedAt - r.arrivedAt) + " m" : "—") }, { key: "dt", label: "Downtime", right: true, value: (r) => (r.completedAt ? mins(r.completedAt - r.reportedAt) + " m" : "—") },
  { key: "mc", label: "Machine Condition" }, { key: "oil", label: "Oil Condition" }, { key: "motor", label: "Motor Condition" }, { key: "eff", label: "Machine Efficiency", right: true },
  { key: "p", label: "Problems", value: (r) => probText(r) }, { key: "solution", label: "Solutions" }, { key: "remark", label: "Remark" }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} />, value: (r) => r.status }, { key: "loc", label: "Location", value: (r) => r.line + " " + r.station }, { key: "at", label: "Reported Time", value: (r) => fmtT(r.reportedAt) },
];
export function RepairHistories() {
  const [demo, setDemo] = useDemoParam();
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Repair Histories"]]} title="Repair Histories" km="កំណត់ត្រាជួសជុលម៉ាស៊ីន" right={<Btn tone="navy" onClick={() => setDemo(true)}><Play size={14} /> Repair Demo</Btn>}>
    <RepairReport name="repair-histories" highlight={new URLSearchParams(window.location.search).get("hl") || ""} />
    {demo && <Suspense fallback={<DemoLoading />}><RepairDemo onClose={() => setDemo(false)} /></Suspense>}
  </Page>;
}

// ---------- transfers ----------
function FactoryForm({ kind, onDone }) {
  const [list, setList] = useState([]); const [f, setF] = useState({ type: kind === "out" ? "Return To Owner" : "", to: "", b: "WH", truck: "", invoice: "", date: isoD(today0() + 12 * 3600000), ret: "", remark: "", cond: "Good" }); const [toast, toastNode] = useToast();
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e && e.target ? e.target.value : e }));
  const ok = list.length && f.invoice && (kind === "out" ? f.to && f.type : f.to);
  const save = () => act((st) => {
    list.forEach((no, i) => {
      const m = st.machines.find((x) => x.no === no);
      if (kind === "out") { st.factoryOut.unshift({ id: "TO-" + Date.now() + i, machine: no, sub: m.sub, owned: m.owned, kind: f.type, to: f.to, truck: f.truck, invoice: f.invoice, date: f.date, returnDate: f.ret, remark: f.remark }); placeMachine(st, m, "SC", "Scrap", ""); m.state = "Normal"; }
      else { st.factoryIn.unshift({ id: "RI-" + Date.now() + i, machine: no, sub: m.sub, owned: m.owned, from: f.to, building: f.b, condition: f.cond, truck: f.truck, invoice: f.invoice, date: f.date, remark: f.remark }); placeMachine(st, m, f.b, ["A", "B", "C"].includes(f.b) ? "Spare Area" : BUILDING[f.b].lines[0], ""); }
    });
  });
  return <Card title={kind === "out" ? "Transfer machines out" : "Receive machines in"}>
    <MachineScan cta="Add" filter={(m) => (kind === "out" ? m.usage !== "Scrap" : m.usage === "Scrap" || m.building === "WH")} onFound={(m) => setList((x) => (x.includes(m.no) ? x : [...x, m.no]))} />
    <div className="flex flex-wrap gap-1.5 my-3">{list.map((no) => <span key={no} className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[12px]">{no} <button onClick={() => setList((x) => x.filter((y) => y !== no))} className="text-red-600 ml-1">×</button></span>)}{!list.length && <span className="text-[12.5px] text-slate-400">No machines added yet.</span>}</div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {kind === "out" ? <Field label="Transfer Out Type" req><Sel value={f.type} onChange={set("type")} options={["Return To Owner", "Warehouse", "Lend to factory", "Send for service"]} /></Field> : <Field label="To Building"><Sel value={f.b} onChange={set("b")} options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /></Field>}
      <Field label={kind === "out" ? "To Factory" : "From Factory"} req><Sel value={f.to} onChange={set("to")} placeholder="Choose factory" options={FACTORIES} /></Field>
      {kind === "in" && <Field label="Building Accepts Condition"><Sel value={f.cond} onChange={set("cond")} options={["Good", "Need service", "Damaged"]} /></Field>}
      <Field label="Truck No"><Input value={f.truck} onChange={set("truck")} placeholder="e.g. 3A-1234" /></Field><Field label="Invoice No" req><Input value={f.invoice} onChange={set("invoice")} placeholder="Invoice No" /></Field>
      <Field label={kind === "out" ? "To Date" : "Return Date"} req><Input type="date" value={f.date} onChange={set("date")} /></Field>{kind === "out" && <Field label="Return Date"><Input type="date" value={f.ret} onChange={set("ret")} /></Field>}
      <Field label="Remark"><Input value={f.remark} onChange={set("remark")} /></Field></div>
    <div className="mt-3 flex flex-wrap gap-2"><Btn tone="orange" disabled={!ok} onClick={() => { save(); toast(list.length + " machine(s) saved"); setList([]); onDone && onDone(); }}>Save</Btn><Btn disabled={!list.length} onClick={() => window.print()}><Printer size={14} /> Print Invoice</Btn></div>{toastNode}
  </Card>;
}
export function TransferOut() {
  const s = useYtm();
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Transfer Out"]]} title="Machine Transfer Out" km="ផ្លាស់ប្ដូរម៉ាស៊ីនទៅរោងចក្រ"><FactoryForm kind="out" />
    <div className="mt-4"><DataTable name="transfer-out" rows={s.factoryOut} cols={[{ key: "n", label: "No", value: (r) => s.factoryOut.indexOf(r) + 1 }, { key: "owned", label: "Owned Type", render: (r) => <Badge v={r.owned} /> }, { key: "returnDate", label: "Return Date" }, { key: "machine", label: "Machine No", render: (r) => <Mono v={r.machine} /> }, { key: "model", label: "Model No", value: (r) => (s.machines.find((m) => m.no === r.machine) || {}).model }, { key: "type", label: "Type", value: (r) => SUB[r.sub].type }, { key: "sub", label: "Subtype" }, { key: "kind", label: "Out Type" }, { key: "to", label: "To Factory" }, { key: "invoice", label: "Invoice No" }, { key: "date", label: "Lend or Return Date" }]} /></div></Page>;
}
export function ReceiveIn() {
  const s = useYtm();
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Receive In"]]} title="Machine Receive In" km="ទទួលម៉ាស៊ីនពីរោងចក្រ"><FactoryForm kind="in" />
    <div className="mt-4"><DataTable name="receive-in" rows={s.factoryIn} cols={[{ key: "n", label: "No", value: (r) => s.factoryIn.indexOf(r) + 1 }, { key: "owned", label: "Owned Type", render: (r) => <Badge v={r.owned} /> }, { key: "machine", label: "Machine No", render: (r) => <Mono v={r.machine} /> }, { key: "type", label: "Type", value: (r) => SUB[r.sub].type }, { key: "sub", label: "Subtype" }, { key: "from", label: "From Factory" }, { key: "condition", label: "Condition", render: (r) => <Badge v={r.condition === "Good" ? "Good" : "Fair"} /> }, { key: "invoice", label: "Invoice No" }, { key: "date", label: "To Date" }]} /></div></Page>;
}
export function ScanTransfer() {
  const [m, setM] = useState(null); const [to, setTo] = useState({ b: "", line: "", stn: "" }); const [toast, toastNode] = useToast();
  const slots = slotsOf(to.b, to.line);
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Scan Transfer"]]} title="Scan Transfer" km="ផ្លាស់ប្ដូរទីតាំងម៉ាស៊ីនដោយប្រើស្កេន">
    <Card title="Scan the machine, then choose where it goes"><MachineScan onFound={(x) => { setM(x); setTo({ b: "", line: "", stn: "" }); }} />
      {m && <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mt-3 items-end"><div className="text-[13px]"><Mono v={m.no} /><div className="text-slate-500">now {placeOf(m)}</div></div>
        <Field label="Building"><Sel value={to.b} onChange={(v) => setTo({ b: v, line: "", stn: "" })} placeholder="Choose" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /></Field>
        <Field label="Line / block"><Sel value={to.line} onChange={(v) => setTo((x) => ({ ...x, line: v, stn: "" }))} placeholder="Choose" options={to.b ? blocksOf(to.b) : []} /></Field>
        <Field label="Location"><Sel value={to.stn} onChange={(v) => setTo((x) => ({ ...x, stn: v }))} placeholder="Choose" options={slots} /></Field>
        <Btn tone="orange" className="md:col-span-4" disabled={!to.stn} onClick={() => { moveMachine(m.no, to.b, to.line, to.stn, "Scan transfer"); toast("Transfer saved"); setM(null); }}>Transfer</Btn></div>}</Card>
    <div className="mt-4"><MovesTable /></div>{toastNode}
  </Page>;
}
export function MovesTable() { const s = useYtm(); return <DataTable name="machine-moves" rows={s.moves} cols={[{ key: "at", label: "Date", value: (r) => fmtT(r.at) }, { key: "machine", label: "Machine No", render: (r) => <Mono v={r.machine} /> }, { key: "sub", label: "Subtype" }, { key: "from", label: "From" }, { key: "to", label: "To" }, { key: "reason", label: "Reason" }, { key: "by", label: "By" }]} />; }
export const MoveMachines = () => <Page crumbs={[["Mechanic", "/mechanic"], ["Move Machines"]]} title="Move Machines" km="ផ្លាស់ទីម៉ាស៊ីន"><MovesTable /></Page>;

// ---------- invoices ----------
export function Invoices() {
  const s = useYtm(); const [open, setOpen] = useState(false); const [sel, setSel] = useState(null); const [f, setF] = useState({ invoice: "", supplier: SUPPLIERS[0].name, date: isoD(today0() + 12 * 3600000), machines: "", amount: "" });
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Invoices"]]} title="Machine Invoices" km="វិក្កយបត្ររបស់ម៉ាស៊ីន">
    <DataTable name="machine-invoices" rows={s.invoices} onRow={setSel} toolbar={<Btn tone="orange" onClick={() => setOpen(true)}><Plus size={14} /> Create Invoice</Btn>} cols={[{ key: "n", label: "No", value: (r) => s.invoices.indexOf(r) + 1 }, { key: "invoice", label: "Invoice No" }, { key: "supplier", label: "Supplier" }, { key: "date", label: "Invoice Date" }, { key: "amount", label: "Total Amount", right: true, value: (r) => "$" + r.amount.toLocaleString() }, { key: "m", label: "Machines", right: true, value: (r) => r.machines.length }, { key: "receipts", label: "Receipts", right: true }]} />
    <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? "Invoice " + sel.invoice : ""}>{sel && <><Kv rows={[["Supplier", sel.supplier], ["Date", sel.date], ["Amount", "$" + sel.amount.toLocaleString()], ["Receipts", sel.receipts]]} /><div className="mt-3 flex flex-wrap gap-1.5">{sel.machines.map((no) => <span key={no} className="rounded bg-slate-100 px-2 py-1 font-mono text-[12px]">{no}</span>)}</div></>}</Modal>
    <Modal open={open} onClose={() => setOpen(false)} title="Create Invoice" foot={<><Btn onClick={() => setOpen(false)}>Cancel</Btn><Btn tone="orange" disabled={!f.invoice} onClick={() => { upsert("invoices", { id: "MI-" + Date.now(), invoice: f.invoice, supplier: f.supplier, date: f.date, machines: f.machines.split(/[\s,]+/).filter(Boolean), amount: Number(f.amount) || 0, receipts: 1 }); setOpen(false); }}>Save</Btn></>}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><Field label="Invoice No" req><Input value={f.invoice} onChange={(e) => setF({ ...f, invoice: e.target.value })} /></Field><Field label="Supplier"><Sel value={f.supplier} onChange={(v) => setF({ ...f, supplier: v })} options={SUPPLIERS.map((x) => x.name)} /></Field><Field label="Invoice Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Total Amount ($)"><Input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field><div className="sm:col-span-2"><Field label="Machine numbers (comma separated)"><Input value={f.machines} onChange={(e) => setF({ ...f, machines: e.target.value })} placeholder="TF-SGLS-1N-00001, …" /></Field></div></div>
    </Modal>
  </Page>;
}

// ---------- Machine Reports (per subtype summary) ----------
export function MachineReport() {
  const s = useYtm(); const [q, setQ] = useState("");
  const rows = useMemo(() => Object.values(s.machines.reduce((acc, m) => { const k = m.sub; const r = acc[k] || (acc[k] = { id: k, code: k, name: SUB[k].en, buy: 0, rent: 0, lendIn: 0, lendOut: 0, active: 0, inUsed: 0, remain: 0, pending: 0, total: 0, inactive: 0 }); r.total++; r[m.owned === "Buy" ? "buy" : m.owned === "Rent" ? "rent" : "lendIn"]++; if (m.active === "Active") r.active++; else r.inactive++; if (m.usage === "In Used") r.inUsed++; if (m.usage === "Remain") r.remain++; return acc; }, {})).map((r) => ({ ...r, pending: s.requests.filter((x) => x.status === "Pending").flatMap((x) => x.items).filter((i) => i.sub === r.code).reduce((a, i) => a + i.qty, 0) })).filter((r) => !q || (r.code + r.name).toLowerCase().includes(q.toLowerCase())), [s, q]);
  const tot = rows.reduce((a, r) => { ["buy", "rent", "lendIn", "active", "inUsed", "remain", "total"].forEach((k) => { a[k] = (a[k] || 0) + r[k]; }); return a; }, {});
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Reports"]]} title="Machine Reports" km="របាយការណ៍ប្រើប្រាស់របស់ម៉ាស៊ីន" right={<Btn onClick={() => window.print()}><Printer size={14} /> Pdf</Btn>}>
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 mb-3"><Stat label="Total" value={tot.total || 0} /><Stat label="Active" value={tot.active || 0} tone="green" /><Stat label="In Used" value={tot.inUsed || 0} tone="blue" /><Stat label="Remain" value={tot.remain || 0} /><Stat label="Buy / Rent" value={(tot.buy || 0) + " / " + (tot.rent || 0)} /><Stat label="Lend" value={tot.lendIn || 0} /></div>
    <DataTable name="machine-report" rows={rows} search={false} filters={<Input className="!w-56" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search type..." />} cols={[{ key: "code", label: "Machine Code" }, { key: "name", label: "Machine Name" }, { key: "buy", label: "Total Buy", right: true }, { key: "rent", label: "Total Rent", right: true }, { key: "lendIn", label: "Total Lend In", right: true }, { key: "lendOut", label: "Total Lend Out", right: true }, { key: "active", label: "Total Active", right: true }, { key: "inUsed", label: "In Used", right: true }, { key: "remain", label: "Remain", right: true }, { key: "pending", label: "Pending Requests", right: true }, { key: "total", label: "Total", right: true }, { key: "inactive", label: "Inactive", right: true }]} />
  </Page>;
}

// ---------- Analytics (mechanic ranking) ----------
export function mechStats(s, from = 0) {
  return MECHANICS.filter((m) => m.role !== "Mechanic Supervisor").map((m) => {
    const rs = s.repairs.filter((r) => r.mechanicId === m.id && r.completedAt && r.reportedAt >= from);
    const rep = rs.reduce((a, r) => a + mins(r.completedAt - r.arrivedAt), 0); const wait = rs.reduce((a, r) => a + mins(r.arrivedAt - r.reportedAt), 0);
    return { id: m.id, name: m.name, job: m.role, lines: m.lines.slice(0, 3).join(" "), count: rs.length, wait, rep, per: rs.length ? +(rep / rs.length).toFixed(2) : 0 };
  });
}
export function Analytics() {
  const s = useYtm(); const rows = mechStats(s).sort((a, b) => b.count - a.count); const tot = rows.reduce((a, r) => a + r.count, 0) || 1;
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Analytics"]]} title="Analytics" km="របាយការណ៍វិភាគនៃទិន្នន័យ">
    <DataTable name="mechanic-analytics" rows={rows.map((r) => ({ ...r, pct: ((r.count / tot) * 100).toFixed(2) + "%" }))} cols={[{ key: "pic", label: "Picture", csv: () => "", render: (r) => <span className="inline-flex w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-sky-500 text-white text-[11px] font-bold items-center justify-center">{r.name.split(" ").map((x) => x[0]).join("")}</span> }, { key: "id", label: "Employee ID" }, { key: "name", label: "Name" }, { key: "job", label: "Job Title" }, { key: "count", label: "Repair Count", right: true }, { key: "wait", label: "Waiting Repair (min)", right: true }, { key: "rep", label: "Total Repair Time (min)", right: true }, { key: "pct", label: "Percentage", right: true }]} />
  </Page>;
}

// ---------- broken needles, stock-in check, evaluation, sale ----------
export function BrokenNeedles() {
  const s = useYtm();
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Broken Sewing-Needle Histories"]]} title="Broken Sewing-Needle Histories" km="កំណត់ត្រាចំនួនម្ជុលខូចរបស់ម៉ាស៊ីន">
    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3"><Stat label="Broken needles (log)" value={s.needles.length} /><Stat label="All pieces found" value={s.needles.filter((n) => n.pieces === "All pieces found").length} tone="green" /><Stat label="Piece missing — held" value={s.needles.filter((n) => n.pieces !== "All pieces found").length} tone="red" /></div>
    <DataTable name="broken-needles" rows={s.needles} cols={[{ key: "at", label: "Date", value: (r) => fmtT(r.at) }, { key: "machine", label: "Machine No", render: (r) => <Mono v={r.machine} /> }, { key: "loc", label: "Location", value: (r) => r.line + " " + r.station }, { key: "pieces", label: "Needle pieces" }, { key: "reporter", label: "Reported By" }, { key: "mechanic", label: "Mechanic" }, { key: "qc", label: "QC checked" }]} />
  </Page>;
}
export function CheckStockIn() {
  const s = useYtm(); const [checked, setChecked] = useState({});
  const rows = s.machines.filter((m) => m.owned !== "Buy");
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Check Stock In"]]} title="Machine Check Stock In" km="ពិនិត្យស្តុកម៉ាស៊ីនចូល">
    <Card title="Scan rented / lent machines to tick them"><MachineScan cta="Check" filter={(m) => m.owned !== "Buy"} onFound={(m) => setChecked((c) => ({ ...c, [m.no]: true }))} /></Card>
    <div className="mt-4"><DataTable name="check-stock-in" rows={rows} cols={[{ key: "n", label: "No", value: (m) => rows.indexOf(m) + 1 }, { key: "no", label: "Machine No", render: (m) => <Mono v={m.no} /> }, { key: "model", label: "Model No" }, { key: "type", label: "Type" }, { key: "sub", label: "Subtype" }, { key: "serial", label: "Serial No" }, { key: "owned", label: "Owned Type", render: (m) => <Badge v={m.owned} /> }, { key: "active", label: "Machine Status", render: (m) => <Badge v={m.active} /> }, { key: "entry", label: "Lend or Return Date" }, { key: "opt", label: "Option", csv: (m) => (checked[m.no] ? "Checked" : ""), render: (m) => <button onClick={() => setChecked((c) => ({ ...c, [m.no]: !c[m.no] }))} className={"rounded-md px-2 py-0.5 text-[12px] font-semibold " + (checked[m.no] ? "bg-emerald-100 text-emerald-700" : "bg-slate-100")}>{checked[m.no] ? "✓ Checked" : "Check"}</button> }]} /></div>
  </Page>;
}
export function Evaluation() {
  const s = useYtm(); const [sel, setSel] = useState(null); const [score, setScore] = useState(80);
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Mechanic Evaluation"]]} title="Mechanic Evaluation" km="វាយតម្លៃជាងជួសជុល">
    <DataTable name="mechanic-evaluation" rows={s.evals} onRow={(r) => { setSel(r); setScore(r.score); }} cols={[{ key: "n", label: "No", value: (r) => s.evals.indexOf(r) + 1 }, { key: "mechanicId", label: "Employee ID" }, { key: "mechanic", label: "Mechanic" }, { key: "line", label: "Line" }, { key: "period", label: "Period" }, { key: "progress", label: "Progress", render: (r) => <div className="w-24 h-2 bg-slate-100 rounded"><div className="h-2 rounded bg-teal-500" style={{ width: r.progress + "%" }} /></div>, value: (r) => r.progress + "%" }, { key: "score", label: "Score", right: true }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} /> }]} />
    <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? "Evaluate " + sel.mechanic : ""} foot={<><Btn onClick={() => setSel(null)}>Cancel</Btn><Btn tone="orange" onClick={() => { upsert("evals", { id: sel.id, score: Number(score), status: "Submitted", progress: 100 }); setSel(null); }}>Submit</Btn></>}>
      {sel && <><Kv rows={[["Repairs this period", mechStats(s, today0() - 30 * 864e5).find((x) => x.id === sel.mechanicId)?.count ?? 0], ["Avg repair time (min)", mechStats(s, today0() - 30 * 864e5).find((x) => x.id === sel.mechanicId)?.per ?? 0]]} /><div className="mt-3"><Field label={"Score: " + score}><input type="range" min="40" max="100" value={score} onChange={(e) => setScore(e.target.value)} className="w-full" /></Field></div></>}
    </Modal>
  </Page>;
}
export function MachineSale() {
  const s = useYtm(); const [list, setList] = useState([]); const [f, setF] = useState({ invoice: "", buyer: SUPPLIERS[0].name, date: isoD(today0() + 12 * 3600000), unit: "50", status: "Unpaid", note: "" }); const [tab, setTab] = useState("new"); const [toast, toastNode] = useToast();
  return <Page crumbs={[["Mechanic", "/mechanic"], ["Machine Sale"]]} title="Machine Sale" km="លក់ម៉ាស៊ីន">
    <div className="flex gap-2 mb-3">{[["new", "Process Machine Sale"], ["hist", "Sales Records & History"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"rounded-lg px-3 py-1.5 text-[13px] font-semibold border " + (tab === k ? "bg-[#2469df] text-white border-[#2469df]" : "bg-white border-slate-300")}>{l}</button>)}</div>
    {tab === "new" ? <Card title="Process Machine Sale"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <Field label="Invoice No" req><Input value={f.invoice} onChange={(e) => setF({ ...f, invoice: e.target.value })} /></Field><Field label="Buyer / Supplier" req><Sel value={f.buyer} onChange={(v) => setF({ ...f, buyer: v })} options={SUPPLIERS.map((x) => x.name)} /></Field>
      <Field label="Sale Date" req><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Default Unit Price ($)"><Input type="number" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></Field>
      <Field label="Payment Status" req><Sel value={f.status} onChange={(v) => setF({ ...f, status: v })} options={["Unpaid", "Paid", "Partial"]} /></Field><Field label="Sale Note / Remarks"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Optional sale contract, invoice description" /></Field></div>
      <div className="mt-3"><MachineScan cta="Apply" label="Machine No / Asset No..." filter={(m) => m.usage === "Scrap" || m.building === "WH"} onFound={(m) => setList((x) => (x.includes(m.no) ? x : [...x, m.no]))} /></div>
      <div className="flex flex-wrap gap-1.5 my-3">{list.map((no) => <span key={no} className="rounded bg-slate-100 px-2 py-1 font-mono text-[12px]">{no} <button className="text-red-600" onClick={() => setList((x) => x.filter((y) => y !== no))}>×</button></span>)}</div>
      <div className="flex gap-2"><Btn tone="orange" disabled={!f.invoice || !list.length} onClick={() => { act((st) => { st.sales.unshift({ id: "MS-" + Date.now(), invoice: f.invoice, buyer: f.buyer, date: f.date, machines: list, unit: Number(f.unit), status: f.status, note: f.note }); list.forEach((no) => { const m = st.machines.find((x) => x.no === no); placeMachine(st, m, "SC", "Scrap", ""); }); }); toast("Sale saved — " + list.length + " machine(s)"); setList([]); setTab("hist"); }}>Save sale</Btn><Btn onClick={() => window.print()}><Printer size={14} /> Sales Invoice / Print</Btn></div></Card>
      : <DataTable name="machine-sales" rows={s.sales} cols={[{ key: "invoice", label: "Invoice No" }, { key: "buyer", label: "Buyer" }, { key: "date", label: "Sale Date" }, { key: "m", label: "Machines", value: (r) => r.machines.join(", ") }, { key: "unit", label: "Unit Price", right: true, value: (r) => "$" + r.unit }, { key: "tot", label: "Total", right: true, value: (r) => "$" + r.unit * r.machines.length }, { key: "status", label: "Payment", render: (r) => <Badge v={r.status} /> }, { key: "note", label: "Note" }]} />}
    {toastNode}
  </Page>;
}
