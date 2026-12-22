// YTM demo — Dashboard (9 tiles + live broken-machine / maintenance / oil-leak tables) and the floor screens:
// Line Layouts, Building Layouts (TV), Building repair board (TV), Machine Layout, Move Machine to Building,
// Scan Maintenance, Assign Machines to Temporary Line, Machine Stock Take, Scan Machine Oil Leak Problem.
import React, { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Repeat, CheckCircle2, Play, Wrench } from "lucide-react";
import { useYtm, useTick, mins, nextPm, pmState, placeOf, placeEn, acceptRepair, completeRepair, completePm, moveMachine, assignTemp, setTempStatus, removeTemp, startStockTake, scanStock, finishStockTake, reportOil, fixOil, reportProblem, ME, today0, slotsOf } from "./ytmStore";
import { SUB, PROB, PROBLEMS, BUILDINGS, BUILDING, MECHANICS, REPORTERS, TYPES, STATIONS, st, SOLUTIONS, CONDITIONS, lineBuilding, blocksOf, isBinBlock } from "./ytmSeed";
import { LocationMap, BinCount, ShowOnLayout, FloorPlan } from "./ytmLayout";
import { Page, Tile, TileGrid, Card, Badge, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, Empty, DataTable, MachineScan, useToast, KM, fmtT, fmtD } from "./ytmUi";

const subKm = (m) => <div className="leading-tight"><div className="font-semibold">{m.sub}</div><div className="text-[11px] text-slate-500" style={KM}>{SUB[m.sub].km}</div></div>;
const timerCell = (r, now) => {
  const waitM = mins((r.arrivedAt || now) - r.reportedAt); const repM = r.arrivedAt ? mins(now - r.arrivedAt) : 0;
  return <span className="inline-flex items-center gap-2"><Badge v={r.status} /><span className="tabular-nums text-slate-700">({r.status === "Repairing" ? repM : waitM} min)</span><span className="font-mono text-[11.5px] text-slate-500">{r.status === "Repairing" ? r.mechanicId : r.reporterId || "TF0001"}</span></span>;
};

// ---------- repair window (accept → complete) — used by the dashboard, TV board and Scan Repair ----------
export function RepairWindow({ repair, onClose }) {
  const s = useYtm(); const now = useTick(); const [toast, toastNode] = useToast();
  const r = repair && s.repairs.find((x) => x.id === repair.id);
  const m = r && s.machines.find((x) => x.no === r.machine);
  const mechs = MECHANICS.filter((x) => !m || x.building === m.building || x.building === "All" || x.building === "D");
  const [mech, setMech] = useState(""); const [f, setF] = useState({ solution: SOLUTIONS[0], mc: "Good", oil: "Good", motor: "Good", eff: 98, remark: "" });
  if (!r) return null;
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal open onClose={onClose} title={"Repair ticket " + r.id} width={640}
      foot={r.status === "Waiting Repair" ? <><Btn onClick={onClose}>Close</Btn><Btn tone="orange" disabled={!mech} onClick={() => { acceptRepair(r.id, mech); toast("Mechanic arrived — repair timer started"); }}><Play size={14} /> Accept & start repair</Btn></>
        : r.status === "Repairing" ? <><Btn onClick={onClose}>Close</Btn><Btn tone="green" onClick={() => { completeRepair(r.id, f); toast("Repair completed — machine back to Normal"); setTimeout(onClose, 700); }}><CheckCircle2 size={14} /> Complete repair</Btn></> : <Btn onClick={onClose}>Close</Btn>}>
      <Kv rows={[["Machine", <Mono v={r.machine} />], ["Subtype", m ? SUB[m.sub].en : r.sub], ["Location", placeOf(m)], ["Problem", PROB[r.problem]?.name], ["Reported by", r.reporter + " · " + fmtT(r.reportedAt)], ["Status", <Badge v={r.status} />],
        ["Waiting repair time", mins((r.arrivedAt || (r.status === "Completed" ? r.completedAt : now)) - r.reportedAt) + " min"], r.arrivedAt && ["Repair time", mins((r.completedAt || now) - r.arrivedAt) + " min"], r.mechanic && ["Mechanic", r.mechanic + " (" + r.mechanicId + ")"],
        r.status === "Completed" && ["Downtime", mins(r.completedAt - r.reportedAt) + " min"], r.status === "Completed" && ["Solution", r.solution], r.status === "Completed" && ["Conditions", `M/C ${r.mc} · Oil ${r.oil} · Motor ${r.motor} · Efficiency ${r.eff}%`]]} />
      {r.status === "Waiting Repair" && <div className="mt-4"><Field label="Mechanic who takes the job" req><Sel value={mech} onChange={setMech} placeholder="-- Choose mechanic --" options={mechs.map((x) => ({ value: x.id, label: `${x.id} ${x.name} — ${x.role}` }))} /></Field></div>}
      {r.status === "Repairing" && <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Solution" req><Sel value={f.solution} onChange={set("solution")} options={SOLUTIONS} /></Field>
        <Field label="Machine efficiency %"><Input type="number" min="50" max="100" value={f.eff} onChange={(e) => set("eff")(e.target.value)} /></Field>
        <Field label="M/C condition"><Sel value={f.mc} onChange={set("mc")} options={CONDITIONS} /></Field>
        <Field label="Oil condition"><Sel value={f.oil} onChange={set("oil")} options={m && SUB[m.sub].oil ? CONDITIONS : ["N/A"]} /></Field>
        <Field label="Motor condition"><Sel value={f.motor} onChange={set("motor")} options={CONDITIONS} /></Field>
        <Field label="Remark"><Input value={f.remark} onChange={(e) => set("remark")(e.target.value)} placeholder="Optional" /></Field>
      </div>}
      {toastNode}
    </Modal>
  );
}

// ---------- Dashboard ----------
export const DASH_TILES = [
  ["/line-layout", "needle", "Line Layouts", "ប្លង់ក្រុមដេរ"], ["/mechanic/machine-to-building", "buildingMove", "Move Machine to Building", "ផ្លាស់ទីម៉ាស៊ីនទៅអគារដោយប្រើស្កេន"],
  ["/mechanic/scan-maintenance", "qrPhone", "Scan Maintenance", "ត្រួតពិនិត្យម៉ាស៊ីនដោយប្រើ QR"], ["/building-layout-machine", "floorMap", "Building Layouts", "ប្លង់ផែនទីអគារ"],
  ["/machine-temporary-in-line", "sewingTeal", "Assign Machines to Temporary Line", "ចាត់ចែងម៉ាស៊ីនទៅ Line ដេរ បណ្ដោះអាសន្ន"], ["/machine-stock-take", "sewingDesk", "Machine Stock Take", "រាប់ស្តុកម៉ាស៊ីន"],
  ["/reporter/scan-machine-oil-leak-problem", "oilScan", "Scan Machine Oil Leak Problem", "ស្កេនម៉ាស៊ីនបញ្ហាហូរប្រេង"], ["/pc-transfers", "laptopUser", "PC & Laptop Transfer", "ផ្ទេរ និងចាត់ចែងកុំព្យូទ័រ"],
  ["/pre-production-plans", "gearWrench", "Assisted Automation Methods", "ឧបករណ៍ជំនួយ"], ["/tpm-management", "shield", "TPM Management", "ការគ្រប់គ្រង TPM"],
];
export function Dashboard() {
  const s = useYtm(); const now = useTick(); const nav = useNavigate();
  const [rep, setRep] = useState(null); const [oilRow, setOilRow] = useState(null); const [toast, toastNode] = useToast();
  const open = s.repairs.filter((r) => r.status !== "Completed").sort((a, b) => a.reportedAt - b.reportedAt);
  const t0 = today0();
  const todayPm = s.machines.filter((m) => pmState(m) === "Today");
  const oilOpen = s.oil.filter((o) => o.status !== "Completed");
  const mOf = (no) => s.machines.find((m) => m.no === no);
  return (
    <div className="px-3 md:px-6 pb-16 pt-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3 md:p-4 shadow-sm">
        <TileGrid>{DASH_TILES.map(([to, icon, t, km]) => <Tile key={to} to={to} icon={icon} title={t} km={km} />)}</TileGrid>
      </div>
      <div className="grid grid-cols-1 2xl:grid-cols-3 gap-4 mt-4">
        <Card title="Current Broken Machine" className="2xl:col-span-2" pad={false} right={<span className="text-[12px] text-slate-500">{`${open.length} machines down · tap a row to act`}</span>}>
          <div className="overflow-x-auto"><table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase text-slate-500 bg-slate-50">{["Machine No", "Subtype", "Reported By", "Status", "Location"].map((h) => <th key={h} className="px-4 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody>{open.length === 0 ? <tr><td colSpan={5}><Empty>No broken machines right now. 🎉</Empty></td></tr> : open.map((r) => { const m = mOf(r.machine); return (
              <tr key={r.id} onClick={() => setRep(r)} className="border-t border-slate-100 hover:bg-orange-50 cursor-pointer">
                <td className="px-4 py-2 font-mono font-semibold whitespace-nowrap">{r.machine}</td><td className="px-4 py-2">{m && subKm(m)}</td><td className="px-4 py-2 whitespace-nowrap">{r.reporter}</td>
                <td className="px-4 py-2 whitespace-nowrap">{timerCell(r, now)}</td><td className="px-4 py-2 whitespace-nowrap">{placeOf(m)}</td></tr>); })}</tbody></table></div>
        </Card>
        <Card title={"Maintenance for " + new Date(t0).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" })} pad={false}>
          <div className="overflow-x-auto"><table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase text-slate-500 bg-slate-50">{["No", "Machine No", "Serial No", "Location"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody>{todayPm.length === 0 ? <tr><td colSpan={4}><Empty /></td></tr> : todayPm.map((m, i) => <tr key={m.no} onClick={() => nav("/dashboard/ytm/mechanic/scan-maintenance?m=" + m.no)} className="border-t border-slate-100 hover:bg-orange-50 cursor-pointer"><td className="px-3 py-2">{i + 1}</td><td className="px-3 py-2 font-mono font-semibold whitespace-nowrap">{m.no}</td><td className="px-3 py-2 font-mono">{m.serial}</td><td className="px-3 py-2 whitespace-nowrap">{m.line} {m.station}</td></tr>)}</tbody></table></div>
        </Card>
      </div>
      <Card title="Machine Oil Leak Reports" className="mt-4" pad={false}>
        <div className="overflow-x-auto"><table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase text-slate-500 bg-slate-50">{["Machine No", "Subtype", "Problem", "Reported By", "Location", ""].map((h) => <th key={h} className="px-4 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>{oilOpen.length === 0 ? <tr><td colSpan={6}><Empty>No active oil leak reports.</Empty></td></tr> : oilOpen.map((o) => { const m = mOf(o.machine); return <tr key={o.id} className="border-t border-slate-100"><td className="px-4 py-2 font-mono font-semibold">{o.machine}</td><td className="px-4 py-2">{m && subKm(m)}</td><td className="px-4 py-2">{o.problem} <span className="text-slate-400">({mins(now - o.reportedAt)} min)</span></td><td className="px-4 py-2">{o.reporter}</td><td className="px-4 py-2 whitespace-nowrap">{placeOf(m)}</td><td className="px-4 py-2"><Btn tone="green" onClick={() => setOilRow(o)}><Wrench size={13} /> Fix</Btn></td></tr>; })}</tbody></table></div>
      </Card>
      <RepairWindow repair={rep} onClose={() => setRep(null)} />
      <OilFix row={oilRow} onClose={() => setOilRow(null)} onDone={() => toast("Oil leak fixed — removed from the dashboard")} />
      {toastNode}
    </div>
  );
}
function OilFix({ row, onClose, onDone }) {
  const [mech, setMech] = useState(MECHANICS[4].name);
  if (!row) return null;
  return <Modal open onClose={onClose} title={"Oil leak " + row.id} width={480} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn tone="green" onClick={() => { fixOil(row.id, mech); onDone(); onClose(); }}>Mark fixed</Btn></>}>
    <Kv rows={[["Machine", <Mono v={row.machine} />], ["Problem", row.problem], ["Reported by", row.reporter + " · " + fmtT(row.reportedAt)], ["Location", row.line + " " + row.station]]} />
    <div className="mt-3"><Field label="Mechanic"><Sel value={mech} onChange={setMech} options={MECHANICS.map((m) => m.name)} /></Field></div>
  </Modal>;
}

// ---------- TPM Management — Total Productive Maintenance view over the same machines and repairs ----------
const TPM_PILLARS = [
  ["Autonomous Maintenance", "Operators clean, oil and check their own machines every day.", "/reporter/scan-machine-oil-leak-problem"],
  ["Planned Maintenance", "Preventive maintenance on schedule, by QR scan at the machine.", "/mechanic/scan-maintenance"],
  ["Focused Improvement", "Attack the top breakdown causes below, one at a time.", "/dashboard-analytics"],
  ["Quality Maintenance", "Keep machine conditions that make zero defects.", "/line-layout"],
  ["Early Equipment Management", "Set up new styles and machines right the first time.", "/pre-production-plans"],
  ["Training & Education", "Mechanic and operator skills to run and fix the machines.", "/machine-stock-take"],
  ["Safety, Health & Environment", "Zero accidents; oil leaks fixed fast.", "/reporter/scan-machine-oil-leak-problem"],
  ["Office TPM", "Support teams and IT equipment run without losses.", "/pc-transfers"],
];
export function TpmManagement() {
  const s = useYtm(); const now = useTick();
  const k = useMemo(() => {
    const live = s.machines.filter((m) => SUB[m.sub]?.powered && m.usage !== "Scrap");
    const done = s.repairs.filter((r) => r.status === "Completed" && r.arrivedAt && r.completedAt);
    const down = s.repairs.filter((r) => r.status !== "Completed");
    const mttr = done.length ? Math.round(done.reduce((a, r) => a + (r.completedAt - r.arrivedAt), 0) / done.length / 60000) : 0;
    const downMin = done.reduce((a, r) => a + (r.completedAt - r.reportedAt), 0) / 60000;
    const days = 30, shiftMin = 8 * 60 * 26;
    const planned = live.length * shiftMin;
    const avail = planned ? Math.max(0, 100 - (downMin / planned) * 100) : 100;
    const mtbf = done.length ? Math.round((planned / 60) / done.length) : 0;
    const pm = { Late: 0, Today: 0, "This Week": 0, "This Month": 0, Later: 0 };
    live.forEach((m) => { const st = pmState(m); if (pm[st] !== undefined) pm[st] += 1; });
    const due = live.length - pm.Later;
    const compliance = live.length ? Math.round(((live.length - pm.Late) / live.length) * 100) : 100;
    const byProb = {};
    done.concat(down).forEach((r) => { const n = PROB[r.problem]?.name || r.problem || "Other"; const b = byProb[n] || (byProb[n] = { n, count: 0, min: 0 }); b.count += 1; b.min += ((r.completedAt || now) - r.reportedAt) / 60000; });
    const top = Object.values(byProb).sort((a, b) => b.min - a.min).slice(0, 6);
    return { live: live.length, down: down.length, mttr, mtbf, avail, pm, due, compliance, top, days };
  }, [s, now]);
  return (
    <Page crumbs={[["TPM Management"]]} title="TPM Management" km="ការគ្រប់គ្រង TPM">
      <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3">
        <Stat label="Machines in TPM" value={k.live} sub="powered, in use" />
        <Stat label="Availability" value={k.avail.toFixed(1) + "%"} sub="after breakdown downtime" tone={k.avail >= 98 ? "green" : k.avail >= 95 ? "amber" : "red"} />
        <Stat label="MTTR" value={k.mttr + " min"} sub="mean time to repair" tone="blue" />
        <Stat label="MTBF" value={k.mtbf + " h"} sub="mean time between failures" tone="blue" />
        <Stat label="PM compliance" value={k.compliance + "%"} sub={k.pm.Late + " machines late"} tone={k.compliance >= 95 ? "green" : "amber"} />
        <Stat label="Machines down now" value={k.down} sub="waiting or repairing" tone={k.down ? "red" : "green"} />
      </div>
      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4 mt-4">
        <Card title="Preventive maintenance plan" pad={false}>
          <table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase text-slate-500 bg-slate-50"><th className="px-4 py-2">When</th><th className="px-4 py-2">Machines</th></tr></thead>
            <tbody>{["Late", "Today", "This Week", "This Month", "Later"].map((w) => <tr key={w} className="border-t border-slate-100"><td className="px-4 py-2 font-semibold">{w}</td><td className={"px-4 py-2 tabular-nums " + (w === "Late" && k.pm.Late ? "text-red-600 font-bold" : "")}>{k.pm[w]}</td></tr>)}</tbody></table>
        </Card>
        <Card title="Top breakdown causes (by downtime)" pad={false}>
          <table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase text-slate-500 bg-slate-50"><th className="px-4 py-2">Problem</th><th className="px-4 py-2">Breakdowns</th><th className="px-4 py-2">Downtime</th></tr></thead>
            <tbody>{k.top.length === 0 ? <tr><td colSpan={3}><Empty /></td></tr> : k.top.map((t) => <tr key={t.n} className="border-t border-slate-100"><td className="px-4 py-2">{t.n}</td><td className="px-4 py-2 tabular-nums">{t.count}</td><td className="px-4 py-2 tabular-nums">{Math.round(t.min)} min</td></tr>)}</tbody></table>
        </Card>
      </div>
      <Card title="The 8 TPM pillars" className="mt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-3">{TPM_PILLARS.map(([t, d, to], i) => (
          <Link key={t} to={"/dashboard/ytm" + to} className="block rounded-xl border border-slate-200 p-3 hover:border-[#518efb] hover:bg-blue-50/40 transition">
            <div className="text-[11px] font-bold text-orange-600">Pillar {i + 1}</div>
            <div className="font-semibold text-slate-900">{t}</div>
            <div className="text-[12px] text-slate-500 leading-snug mt-0.5">{d}</div>
          </Link>))}</div>
      </Card>
      <div className="text-[11px] text-slate-400 mt-3">Simulated factory data — machines, repairs and maintenance are demo records.</div>
    </Page>
  );
}

// ---------- Line Layouts (table of every station) ----------
export function LineLayout() {
  const s = useYtm(); const [b, setB] = useState(""); const [line, setLine] = useState(""); const [mv, setMv] = useState(null);
  const lines = b ? blocksOf(b) : [];
  const rows = useMemo(() => {
    const out = [];
    BUILDINGS.filter((x) => (!b || x.id === b) && x.id !== "SC").forEach((bd) => blocksOf(bd.id).filter((l) => !line || l === line).forEach((l) => {
      const ms = s.machines.filter((m) => m.building === bd.id && m.line === l);
      if (isBinBlock(bd.id, l)) {
        // a bin holds several machines: one row per machine, an empty bin still shows once
        s.bins.filter((x) => x.building === bd.id && x.block === l).forEach((bin) => { const inBin = ms.filter((m) => m.station === bin.bin); (inBin.length ? inBin : [null]).forEach((m, k) => out.push({ id: bd.id + l + bin.bin + k, building: bd.name, bid: bd.id, line: l, loc: bin.bin + " (" + inBin.length + "/" + bin.cap + ")", bin: bin.bin, machine: m ? m.no : "-", m })); });
        return;
      }
      Array.from({ length: STATIONS }, (_, i) => st(i + 1)).forEach((loc) => { const m = ms.find((x) => x.station === loc); out.push({ id: bd.id + l + loc, building: bd.name, bid: bd.id, line: l, loc, machine: m ? m.no : "-", m }); });
    }));
    return out;
  }, [s, b, line]);
  const total = rows.filter((r) => r.m).length;
  return (
    <Page crumbs={[["Line Layout"]]} title="Line Layouts" km="ប្លង់ក្រុមដេរ">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3"><Sel value={b} onChange={(v) => { setB(v); setLine(""); }} placeholder="All building" options={BUILDINGS.filter((x) => x.id !== "SC").map((x) => ({ value: x.id, label: x.name }))} /><Sel value={line} onChange={setLine} placeholder="All Line" options={lines} /></div>
      <div className="mb-3 text-[13px]">Total Machine: <span className="rounded-full bg-blue-100 text-blue-700 font-bold px-3 py-0.5">{total}</span></div>
      <DataTable name="line-layout" rows={rows} cols={[{ key: "building", label: "Building" }, { key: "line", label: "Line" }, { key: "loc", label: "Location" },
        { key: "machine", label: "Machine", render: (r) => r.m ? <span><Mono v={r.machine} /> <span className="text-slate-500">{r.m.sub}</span> {r.m.state !== "Normal" && <Badge v={r.m.state} />}</span> : "-" },
        { key: "act", label: "Actions", csv: () => "", render: (r) => <Btn className="!px-2 !py-1" onClick={(e) => { e.stopPropagation(); setMv(r); }}><Repeat size={13} /> Transfer</Btn> }]} pageSize={50} />
      <TransferModal slot={mv} onClose={() => setMv(null)} />
    </Page>
  );
}
function TransferModal({ slot, onClose }) {
  const s = useYtm(); const [no, setNo] = useState(""); const [toast, toastNode] = useToast();
  if (!slot) return null;
  const m = slot.m;
  const wh = s.machines.filter((x) => x.building === "WH");
  return <Modal open onClose={onClose} title={`Transfer — ${slot.line} ${slot.loc}`} width={560} foot={<><Btn onClick={onClose}>Cancel</Btn>
    {m && <Btn onClick={() => { moveMachine(m.no, "WH", "Machine Warehouse A", "", "Return to warehouse"); toast("Machine sent back to the warehouse"); setTimeout(onClose, 600); }}>Send to warehouse</Btn>}
    <Btn tone="orange" disabled={!no} onClick={() => { moveMachine(no, slot.bid, slot.line, slot.bin || slot.loc, "Line set-up"); toast(no + " placed at " + slot.line + " " + slot.loc); setTimeout(onClose, 600); }}>Place machine here</Btn></>}>
    <Kv rows={[["Building", slot.building], ["Line / location", slot.line + " " + slot.loc], ["Machine now", m ? m.no + " · " + SUB[m.sub].en : "— empty —"]]} />
    <div className="mt-3"><Field label="Machine to place here (from the warehouse)"><Sel value={no} onChange={setNo} placeholder="-- Choose machine --" options={wh.map((x) => ({ value: x.no, label: `${x.no} · ${SUB[x.sub].en}` }))} /></Field></div>{toastNode}
  </Modal>;
}

// ---------- Building Layouts (TV board: clock, totals, each line's stations) ----------
function Clock() { const now = useTick(1000); const d = new Date(now); return <div><div className="text-[34px] md:text-[54px] font-light text-lime-400 leading-none">{d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" })}</div><div className="text-[34px] md:text-[54px] font-light text-lime-400 leading-tight">{d.toLocaleTimeString("en-US")}</div></div>; }
export const TvSwitch = ({ at, className = "mb-3" }) => <div className={"flex flex-wrap gap-2 " + className}>{[["/machine-board", "Line board (live)"], ["/building-layout-machine", "Repair board"], ["/building-layout", "Stations board"], ["/building-floor-plan", "Floor plan (bins)"], ["/machine-layout", "Machine Layout"]].map(([to, l]) => <Link key={to} to={"/dashboard/ytm" + to} className={"rounded-full px-3 py-1 text-[12.5px] font-semibold border " + (at === to ? "bg-orange-500 border-orange-500 text-white" : "border-slate-600 text-slate-300 hover:text-white")}>{l}</Link>)}</div>;
export function BuildingLayout() {
  const s = useYtm(); const [sp, setSp] = useSearchParams(); const b = sp.get("b") || "A"; const bd = BUILDING[b];
  const ms = s.machines.filter((m) => m.building === b); const tot = ms.length || 1;
  const cnt = (f) => ms.filter(f).length; const pc = (n) => ` ${n} Units (${Math.round((n / tot) * 100)}%)`;
  return (
    <div className="bg-[#0b1324] text-white rounded-2xl min-h-[calc(100vh-120px)] mx-2 md:mx-4 my-3 border border-[#31425b] p-4 md:p-6">
      <TvSwitch at="/building-layout" />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="text-[22px] md:text-[30px] text-lime-400 font-semibold" style={KM}>{bd.name}</div><Clock /></div>
        <Sel className="!w-64 !bg-[#162337] !text-white !border-[#41536d]" value={b} onChange={(v) => setSp({ b: v })} options={BUILDINGS.map((x) => ({ value: x.id, label: x.name + " · " + x.en }))} /></div>
      <div className="grid grid-cols-2 max-w-md gap-x-6 text-[15px] md:text-[18px] my-3">
        <span className="text-lime-400">Total Machine:</span><span>{`${ms.length} Units`}</span><span className="text-pink-300">Not In Used:</span><span>{pc(cnt((m) => m.usage !== "In Used"))}</span>
        <span className="text-red-500">Waiting Repair:</span><span>{pc(cnt((m) => m.state === "Waiting Repair"))}</span><span className="text-yellow-300">Under Repair:</span><span>{pc(cnt((m) => m.state === "Repairing"))}</span></div>
      <div className="flex gap-3 overflow-x-auto pb-3">{blocksOf(b).map((l) => {
        const lm = ms.filter((m) => m.line === l); const bin = isBinBlock(b, l);
        const slots = bin ? lm.map((m) => m.no) : Array.from({ length: STATIONS }, (_, i) => st(i + 1));
        return <div key={l} className="min-w-[210px] rounded-lg bg-slate-800/80 border border-slate-700 p-3"><div className="text-center text-sky-300 font-semibold mb-2">{l}</div>
          {slots.map((loc) => { const m = bin ? lm.find((x) => x.no === loc) : lm.find((x) => x.station === loc); if (bin) loc = m.station; const c = !m ? "text-slate-400" : m.state === "Waiting Repair" ? "text-red-400 font-bold" : m.state === "Repairing" ? "text-yellow-300 font-bold" : "text-white"; return <div key={m ? m.no : loc} className={"text-[12.5px] font-mono " + c}>{loc.replace(/^R/, "")}: {m ? m.sub : "-"}</div>; })}</div>; })}</div>
    </div>
  );
}
// ---------- Building repair board (TV): waiting repair (red) and under repair (yellow) cards ----------
export function BuildingLayoutMachine() {
  const s = useYtm(); const now = useTick(); const [rep, setRep] = useState(null);
  const open = s.repairs.filter((r) => r.status !== "Completed");
  const used = s.machines.filter((m) => m.usage === "In Used").length;
  const Cardx = ({ r, tone }) => { const m = s.machines.find((x) => x.no === r.machine); return <button onClick={() => setRep(r)} className={"text-left rounded-xl p-4 w-full md:w-[320px] " + (tone === "red" ? "bg-red-600" : "bg-yellow-400 text-slate-900")}>
    <div className="text-[18px] font-bold">{r.sub}</div><div className="text-[12px] opacity-90" style={KM}>{SUB[r.sub].km} {SUB[r.sub].zh} {r.machine}</div>
    <div className="text-center text-[20px] font-semibold mt-2">({mins(now - (r.status === "Repairing" ? r.arrivedAt : r.reportedAt))} min) {r.status === "Repairing" ? r.mechanicId : r.reporterId}</div><div className="text-center text-[20px] font-bold">{m ? m.line + " " + m.station : ""}</div></button>; };
  return (
    <div className="bg-[#0b1324] text-white rounded-2xl min-h-[calc(100vh-120px)] mx-2 md:mx-4 my-3 border border-[#31425b] p-4 md:p-6">
      <TvSwitch at="/building-layout-machine" />
      <Clock />
      <div className="grid grid-cols-2 max-w-md gap-x-6 text-[16px] md:text-[20px] my-3"><span className="text-lime-400">Total Machine:</span><span className="text-lime-400">{used} Units</span><span className="text-red-500">Waiting Repair:</span><span className="text-red-500">{open.filter((r) => r.status === "Waiting Repair").length} Units</span><span className="text-yellow-300">Under Repair:</span><span className="text-yellow-300">{open.filter((r) => r.status === "Repairing").length} Units</span></div>
      <div className="text-[26px] md:text-[34px] text-red-500 font-semibold mt-4 mb-2">Waiting Repair</div>
      <div className="flex flex-wrap gap-3">{open.filter((r) => r.status === "Waiting Repair").map((r) => <Cardx key={r.id} r={r} tone="red" />)}{!open.some((r) => r.status === "Waiting Repair") && <div className="text-slate-400">None</div>}</div>
      <div className="text-[26px] md:text-[34px] text-yellow-300 font-semibold mt-6 mb-2">Under Repair</div>
      <div className="flex flex-wrap gap-3">{open.filter((r) => r.status === "Repairing").map((r) => <Cardx key={r.id} r={r} tone="yellow" />)}{!open.some((r) => r.status === "Repairing") && <div className="text-slate-400">None</div>}</div>
      <RepairWindow repair={rep} onClose={() => setRep(null)} />
    </div>
  );
}

// ---------- Machine Layout (pick building + line → the conveyor U with each station) ----------
export function MachineLayout() {
  const s = useYtm(); const now = useTick(5000); const [b, setB] = useState(""); const [line, setLine] = useState(""); const [sel, setSel] = useState(null);
  const lm = s.machines.filter((m) => m.building === b && m.line === line);
  const at = (n) => lm.find((m) => m.station === st(n));
  const open = s.repairs.filter((r) => r.status !== "Completed");
  const label = (m) => { if (!m) return "-"; const r = open.find((x) => x.machine === m.no); return r ? <span className="text-red-600 font-bold">{(mins(now - r.reportedAt) / 60).toFixed(2)}H</span> : m.sub; };
  const half = STATIONS / 2;
  return (
    <Page crumbs={[["Building Layouts", "/building-layout-machine"], ["Machine Layout"]]} title="Machine Layout" km="ប្លង់រៀបចំម៉ាស៊ីន" right={<div className="flex gap-2"><Link to="/dashboard/ytm/building-layout-machine"><Btn>Repair board</Btn></Link><Link to="/dashboard/ytm/building-layout"><Btn>Stations board</Btn></Link></div>}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4"><Sel value={b} onChange={(v) => { setB(v); setLine(""); }} placeholder="Pick a Building" options={BUILDINGS.filter((x) => !["SC"].includes(x.id)).map((x) => ({ value: x.id, label: x.name }))} /><Sel value={line} onChange={setLine} placeholder="Pick a Sewing Line" options={b ? BUILDING[b].lines : []} /></div>
      {!line ? <Card><div className="py-10 text-center"><div className="text-[40px]">⚠️</div><div className="text-slate-600">Please select a sewing line first to see its layout.</div></div></Card> :
        <div className="grid grid-cols-1 lg:grid-cols-[auto,1fr] gap-4">
          <Card title={line + " — conveyor"}>
            {["A", "B", "C"].includes(b) ? <div className="flex justify-center"><div className="grid grid-cols-[110px,auto,110px] gap-x-2 text-[12.5px]">
              {Array.from({ length: half }, (_, i) => { const L = half + 1 + i, Rr = half - i; return <React.Fragment key={i}>
                <button onClick={() => at(L) && setSel(at(L))} className="text-right truncate py-0.5 hover:text-orange-600">{label(at(L))}</button>
                <div className={"flex gap-3 px-2 border-x-2 border-emerald-400 " + (i === 0 ? "border-t-2 rounded-t-xl pt-1" : "") + (i === half - 1 ? " border-b-2 rounded-b-xl pb-1" : "")}><span className="w-6 text-center tabular-nums">{String(L).padStart(2, "0")}</span><span className="w-6 text-center tabular-nums">{String(Rr).padStart(2, "0")}</span></div>
                <button onClick={() => at(Rr) && setSel(at(Rr))} className="text-left truncate py-0.5 hover:text-orange-600">{label(at(Rr))}</button></React.Fragment>; })}
            </div></div> : <div className="grid grid-cols-2 gap-2">{lm.map((m) => <button key={m.no} onClick={() => setSel(m)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-left text-[12.5px] hover:border-orange-300">{m.station}: {label(m)}</button>)}</div>}
          </Card>
          <Card title={line} pad={false}>
            <div className="overflow-x-auto"><table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase bg-slate-50 text-slate-500">{["Station No", "Machine No", "Machine", "Brand", "Status", "Next PM"].map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{[...lm].sort((x, y) => x.station.localeCompare(y.station)).map((m) => <tr key={m.no} onClick={() => setSel(m)} className="border-t border-slate-100 hover:bg-orange-50 cursor-pointer"><td className="px-3 py-1.5">{m.station}</td><td className="px-3 py-1.5"><Mono v={m.no} /></td><td className="px-3 py-1.5">{SUB[m.sub].en}</td><td className="px-3 py-1.5">{m.brand}</td><td className="px-3 py-1.5"><Badge v={m.state} /></td><td className="px-3 py-1.5"><Badge v={pmState(m)} /></td></tr>)}</tbody></table></div>
          </Card>
        </div>}
      <MachineInfoModal m={sel} onClose={() => setSel(null)} />
    </Page>
  );
}
export function MachineInfoModal({ m, onClose }) {
  const s = useYtm(); const nav = useNavigate(); const [prob, setProb] = useState(""); const [toast, toastNode] = useToast();
  if (!m) return null;
  const hist = s.repairs.filter((r) => r.machine === m.no).slice(-6).reverse();
  const open = s.repairs.find((r) => r.machine === m.no && r.status !== "Completed");
  return <Modal open onClose={onClose} title={m.no} width={640} foot={<><ShowOnLayout no={m.no} className="!py-1.5 !px-3" /><Btn onClick={() => nav("/dashboard/ytm/mechanic/machines/info?m=" + m.no)}>Full machine info</Btn><Btn onClick={onClose}>Close</Btn></>}>
    <Kv rows={[["Machine", SUB[m.sub].en], ["ខ្មែរ", <span style={KM}>{SUB[m.sub].km}</span>], ["Brand / model", m.brand + " · " + m.model], ["Serial No", m.serial], ["Location", placeOf(m)], ["Status", <Badge v={m.state} />], ["Owned", m.owned + (m.owned === "Rent" ? ` · $${m.rate}/day` : "")], ["Last PM / next PM", m.lastPm + " → " + nextPm(m).toISOString().slice(0, 10)]]} />
    {!open && SUB[m.sub].powered && <div className="mt-3 flex flex-wrap gap-2 items-end"><div className="flex-1 min-w-[220px]"><Field label="Report a problem on this machine"><Sel value={prob} onChange={setProb} placeholder="-- Choose problem --" options={PROBLEMS.filter((p) => (!p.oil || SUB[m.sub].oil) && (m.type === "SG" ? !p.cut : !p.sew && (!p.cut || m.type === "CG"))).map((p) => ({ value: p.code, label: p.name }))} /></Field></div><Btn tone="red" disabled={!prob} onClick={() => { reportProblem(m.no, prob, ME.name); toast("Reported — the machine shows Waiting Repair on the dashboard"); setProb(""); }}>Report</Btn></div>}
    <div className="mt-4 text-[12px] font-bold text-slate-600 uppercase">Recent repairs</div>
    {hist.length ? hist.map((r) => <div key={r.id} className="flex flex-wrap gap-2 text-[12.5px] py-1 border-b border-slate-100"><Mono v={r.id} /><span>{fmtT(r.reportedAt)}</span><span>{PROB[r.problem]?.en}</span><Badge v={r.status} />{r.completedAt && <span>{mins(r.completedAt - r.reportedAt)} min down</span>}</div>) : <div className="text-[12.5px] text-slate-400">No repairs.</div>}
    {toastNode}
  </Modal>;
}

// ---------- Move Machine to Building ----------
export function MachineToBuilding() {
  const s = useYtm(); const [type, setType] = useState("SG"); const [b, setB] = useState(""); const [view, setView] = useState(null); const [scan, setScan] = useState(null);
  const [to, setTo] = useState({ b: "", line: "", stn: "" }); const [toast, toastNode] = useToast();
  const ms = s.machines.filter((m) => !type || m.type === type);
  const target = slotsOf(to.b, to.line); const binPick = to.b && to.line && isBinBlock(to.b, to.line);
  return (
    <Page crumbs={[["Mechanic", "/mechanic"], ["Machine To Building"]]} title="Move Machine to Building" km="ផ្លាស់ទីម៉ាស៊ីនទៅអគារដោយប្រើស្កេន" right={<span className="rounded-lg bg-emerald-100 text-emerald-800 font-bold px-3 py-1 text-[13px]">Total {type || "all"}: {ms.length} units</span>}>
      <Card title="Scan a machine to move it">
        <MachineScan onFound={(m) => { setScan(m); setTo({ b: "", line: "", stn: "" }); }} cta="Search" />
        {scan && <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4"><Kv rows={[["Machine", <Mono v={scan.no} />], ["Name", SUB[scan.sub].en], ["Now at", placeOf(scan)], ["Status", <Badge v={scan.state} />]]} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 content-start"><Field label="To building" req><Sel value={to.b} onChange={(v) => setTo({ b: v, line: "", stn: "" })} placeholder="Choose" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /></Field>
            <Field label="Line / block" req><Sel value={to.line} onChange={(v) => setTo((x) => ({ ...x, line: v, stn: "" }))} placeholder="Choose" options={to.b ? blocksOf(to.b) : []} /></Field>
            <Field label={binPick ? "Bin" : "Location"} req><Sel value={to.stn} onChange={(v) => setTo((x) => ({ ...x, stn: v }))} placeholder="Choose" options={target} /></Field>
            {binPick && <div className="sm:col-span-3"><div className="text-[12px] text-slate-500 mb-1">Tap a bin on the layout:</div><LocationMap building={to.b} pickBlock={to.line} picked={to.stn} onPick={(v) => setTo((x) => ({ ...x, stn: v }))} /></div>}
            <div className="sm:col-span-3"><Btn tone="orange" disabled={!to.stn} onClick={() => { moveMachine(scan.no, to.b, to.line, to.stn, "Scan transfer"); toast(scan.no + " moved to " + BUILDING[to.b].en + " " + to.line + " " + to.stn); setScan(null); }}>Transfer</Btn></div></div></div>}
      </Card>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 my-4"><Sel value={b} onChange={setB} placeholder="Choose Building" options={BUILDINGS.map((x) => ({ value: x.id, label: x.name }))} /><Sel value={type} onChange={setType} placeholder="All types" options={TYPES.map((t) => ({ value: t.code, label: `${t.km} ${t.zh} ${t.en} (${t.code})` }))} /></div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">{BUILDINGS.filter((x) => !b || x.id === b).map((x) => <div key={x.id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center gap-4 shadow-sm">
        <svg viewBox="0 0 48 48" width="52" height="52"><rect x="6" y="10" width="22" height="34" fill="#5eead4" stroke="#0f766e" strokeWidth="2" /><rect x="28" y="20" width="14" height="24" fill="#99f6e4" stroke="#0f766e" strokeWidth="2" /><path d="M11 16h4M19 16h4M11 23h4M19 23h4M11 30h4M19 30h4M32 26h6M32 33h6" stroke="#0f766e" strokeWidth="2" /></svg>
        <div className="flex-1"><div className="font-semibold" style={KM}>{x.name}</div><div className="text-[13px]">Total Machine: <b className="text-emerald-600">{ms.filter((m) => m.building === x.id).length}</b></div></div><Btn tone="blue" onClick={() => setView(x)}>View</Btn></div>)}</div>
      <BuildingView view={view} rows={view ? ms.filter((m) => m.building === view.id) : []} onClose={() => setView(null)} />
      {toastNode}
    </Page>
  );
}

// the building pop-up: its floor plan on top (bins and lines), the machine table below with "Show on layout"
function BuildingView({ view, rows, onClose }) {
  const [hl, setHl] = useState(null); const top = React.useRef(null);
  if (!view) return null;
  return <Modal open onClose={() => { setHl(null); onClose(); }} title={view.en + " — layout & machines"} width={1000}>
    <div ref={top}><LocationMap building={view.id} highlight={hl} /></div>
    <div className="mt-4"><DataTable name={"building-" + view.id} rows={rows} cols={[{ key: "no", label: "Machine No", render: (m) => <Mono v={m.no} /> }, { key: "sub", label: "Subtype" }, { key: "en", label: "Name", value: (m) => SUB[m.sub].en }, { key: "line", label: "Line / block" }, { key: "station", label: "Location" }, { key: "state", label: "Status", render: (m) => <Badge v={m.state} /> },
      { key: "map", label: "Layout", csv: () => "", render: (m) => <Btn className="!px-2 !py-0.5" tone="blue" onClick={() => { setHl(m.no); top.current && top.current.scrollIntoView({ behavior: "smooth" }); }}>Show on layout</Btn> }]} /></div>
  </Modal>;
}

// ---------- Scan Maintenance ----------
export function ScanMaintenance() {
  const s = useYtm(); const [sp] = useSearchParams(); const [m, setM] = useState(() => s.machines.find((x) => x.no === sp.get("m")) || null);
  const [done, setDone] = useState({}); const [f, setF] = useState({ mechanicId: MECHANICS[4].id, mc: "Good", oil: "Good", motor: "Good", eff: 98, remark: "" }); const [photo, setPhoto] = useState(""); const [toast, toastNode] = useToast();
  const cl = m && s.checklists.find((c) => c.no === m.checklist);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const allTicked = cl && cl.steps.every((_, i) => done[i]);
  return (
    <Page crumbs={[["Mechanic", "/mechanic"], ["Scan Maintenance"]]} title="Scan Maintenance" km="ត្រួតពិនិត្យម៉ាស៊ីនដោយប្រើ QR">
      <Card title="Scan the machine QR"><MachineScan onFound={(x) => { setM(x); setDone({}); }} filter={(x) => SUB[x.sub].powered && x.usage !== "Scrap"} /></Card>
      {m && <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <Card title="Machine"><Kv rows={[["Machine No", <Mono v={m.no} />], ["Name", SUB[m.sub].en], ["Brand / model", m.brand + " · " + m.model], ["Serial No", m.serial], ["Location", placeOf(m)], ["Maintenance freq.", "Every " + m.pmDays + " days"], ["Last PM", m.lastPm], ["Scheduled", nextPm(m).toISOString().slice(0, 10)], ["PM status", <Badge v={pmState(m)} />], ["Checklist No", m.checklist]]} /></Card>
        <Card title={"Checklist — " + (cl ? cl.name : m.checklist)}>
          {cl && cl.steps.map((x, i) => <label key={i} className="flex items-center gap-2 py-1.5 text-[13.5px] border-b border-slate-100"><input type="checkbox" className="w-4 h-4" checked={!!done[i]} onChange={() => setDone((d) => ({ ...d, [i]: !d[i] }))} />{i + 1}. {x}</label>)}
          <div className="grid grid-cols-2 gap-2 mt-3"><Field label="Mechanic"><Sel value={f.mechanicId} onChange={set("mechanicId")} options={MECHANICS.map((x) => ({ value: x.id, label: x.id + " " + x.name }))} /></Field><Field label="M/C efficiency %"><Input type="number" value={f.eff} onChange={(e) => set("eff")(e.target.value)} /></Field>
            <Field label="M/C condition"><Sel value={f.mc} onChange={set("mc")} options={CONDITIONS} /></Field><Field label="Oil condition"><Sel value={f.oil} onChange={set("oil")} options={SUB[m.sub].oil ? CONDITIONS : ["N/A"]} /></Field>
            <Field label="Motor condition"><Sel value={f.motor} onChange={set("motor")} options={CONDITIONS} /></Field><Field label="Remark"><Input value={f.remark} onChange={(e) => set("remark")(e.target.value)} /></Field></div>
          <label className="mt-3 block rounded-lg border-2 border-dashed border-slate-300 p-4 text-center text-[12.5px] text-slate-500 cursor-pointer hover:border-orange-300">{photo ? "📷 " + photo : "Click to upload PNG, JPG, or JPEG (MAX. 5MB) — stays on this device"}<input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0]?.name || "")} /></label>
          <Btn tone="green" className="mt-3 w-full" disabled={!allTicked} onClick={() => { completePm(m.no, f); toast("Maintenance saved — next PM in " + m.pmDays + " days"); setM(null); }}><CheckCircle2 size={15} /> {allTicked ? "Complete" : "Tick every step to complete"}</Btn>
        </Card></div>}
      {toastNode}
    </Page>
  );
}

// ---------- Assign Machines to Temporary Line ----------
export function TempLine() {
  const s = useYtm(); const [m, setM] = useState(null); const [line, setLine] = useState(""); const [toast, toastNode] = useToast();
  const allLines = BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).flatMap((b) => b.lines);
  return (
    <Page crumbs={[["Assign Machines to Temporary Line"]]} title="Assign Machines to Temporary Line" km="ចាត់ចែងម៉ាស៊ីនទៅ Line ដេរ បណ្ដោះអាសន្ន">
      <Card title="Scan a warehouse machine"><MachineScan filter={(x) => x.building === "WH"} onFound={setM} />
        {m && <div className="mt-3 flex flex-wrap items-end gap-2"><div className="text-[13px] mr-4"><Mono v={m.no} /> · {SUB[m.sub].en}</div><div className="w-56"><Field label="Target line" req><Sel value={line} onChange={setLine} placeholder="Line" options={allLines} /></Field></div><Btn tone="orange" disabled={!line} onClick={() => { assignTemp(m.no, line); toast(m.no + " assigned to " + line + " (temporary)"); setM(null); setLine(""); }}>Assign</Btn></div>}</Card>
      <div className="mt-4"><DataTable name="temporary-line" rows={s.temps} cols={[{ key: "n", label: "No", value: (r) => s.temps.indexOf(r) + 1 }, { key: "sub", label: "Subtype" }, { key: "name", label: "Machine Name", value: (r) => SUB[r.sub].en }, { key: "machine", label: "Machine No", render: (r) => <Mono v={r.machine} /> }, { key: "remain", label: "Remain", right: true }, { key: "building", label: "Target Building", value: (r) => (BUILDING[r.building] || {}).en }, { key: "line", label: "Target Line" }, { key: "by", label: "Handled By" }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} /> },
        { key: "opt", label: "Option", csv: () => "", render: (r) => <span className="flex gap-1">{r.status === "Pending" && <Btn className="!px-2 !py-0.5" tone="blue" onClick={() => setTempStatus(r.id, "Assigned")}>Assign</Btn>}{r.status === "Assigned" && <Btn className="!px-2 !py-0.5" onClick={() => setTempStatus(r.id, "Returned")}>Return</Btn>}<Btn className="!px-2 !py-0.5" tone="red" onClick={() => removeTemp(r.id)}>Delete</Btn></span> }]} /></div>
      {toastNode}
    </Page>
  );
}

// ---------- Machine Stock Take ----------
export function StockTake() {
  const s = useYtm(); const [f, setF] = useState({ date: new Date(today0() + 12 * 3600000).toISOString().slice(0, 10), building: "", line: "", type: "" }); const [cur, setCur] = useState(null); const [msg, setMsg] = useState(""); const [binF, setBinF] = useState("");
  const live = cur && s.stockTakes.find((x) => x.id === cur);
  return (
    <Page crumbs={[["Machine Stock Take"]]} title="Machine Stock Take" km="រាប់ស្តុកម៉ាស៊ីន">
      {!live ? <Card title="Session details"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Building" req><Sel value={f.building} onChange={(v) => setF({ ...f, building: v, line: "" })} placeholder="-- Select Building --" options={BUILDINGS.map((b) => ({ value: b.id, label: b.name }))} /></Field>
        <Field label="Line"><Sel value={f.line} onChange={(v) => setF({ ...f, line: v })} placeholder="-- Select Line --" options={f.building ? blocksOf(f.building) : []} /></Field>
        <Field label="Machine Type"><Sel value={f.type} onChange={(v) => setF({ ...f, type: v })} placeholder="-- Select Machine Type --" options={TYPES.map((t) => ({ value: t.code, label: t.en + " (" + t.code + ")" }))} /></Field></div>
        <Btn tone="blue" className="mt-4 w-full" disabled={!f.building} onClick={() => { const x = startStockTake(f); setCur(x.id); setMsg(""); }}>▶ Start Session</Btn></Card>
        : <Card title={`Counting — ${BUILDING[live.building].en}${live.line ? " · " + live.line : ""}${live.type ? " · " + live.type : ""}`} right={<Btn tone="green" onClick={() => { finishStockTake(live.id); setCur(null); }}>Finish session</Btn>}>
          <div className="grid grid-cols-3 gap-2 mb-3"><Stat label="Expected" value={live.expected.length} /><Stat label="Scanned" value={live.scanned.length} tone="green" /><Stat label="Missing" value={live.expected.length - live.scanned.length} tone="red" /></div>
          <MachineScan cta="Count" filter={(m) => live.expected.includes(m.no)} onFound={(m) => { const r = scanStock(live.id, m.no); setMsg(r === "ok" ? "✓ " + m.no + " counted" : r === "again" ? m.no + " was already counted" : m.no + " does not belong to this area"); }} />
          {msg && <div className="mt-2 text-[13px] font-semibold text-emerald-700">{msg}</div>}
          <div className="mt-3"><BinCount session={live} bin={binF} onPickBin={setBinF} /></div>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5 max-h-72 overflow-y-auto">{live.expected.filter((no) => { if (!binF) return true; const m = s.machines.find((x) => x.no === no); return m && m.line + " · " + m.station === binF; }).map((no) => <button key={no} onClick={() => scanStock(live.id, no)} className={"rounded-md border px-2 py-1 font-mono text-[11.5px] " + (live.scanned.includes(no) ? "bg-emerald-100 border-emerald-300 text-emerald-800" : "bg-white border-slate-200")}>{live.scanned.includes(no) ? "✓ " : ""}{no}</button>)}</div>
        </Card>}
      <div className="mt-4"><DataTable name="stock-take-sessions" rows={s.stockTakes} cols={[{ key: "id", label: "Session", render: (r) => <Mono v={r.id} /> }, { key: "date", label: "Date" }, { key: "building", label: "Building", value: (r) => BUILDING[r.building].en }, { key: "line", label: "Line" }, { key: "type", label: "Type" }, { key: "by", label: "By" }, { key: "exp", label: "Expected", right: true, value: (r) => r.expected.length }, { key: "sc", label: "Scanned", right: true, value: (r) => r.scanned.length }, { key: "mi", label: "Missing", right: true, value: (r) => r.expected.length - r.scanned.length }, { key: "status", label: "Status", render: (r) => <Badge v={r.status} /> }]} onRow={(r) => r.status !== "Completed" && setCur(r.id)} /></div>
    </Page>
  );
}

// ---------- Reporter: Scan Machine Oil Leak Problem ----------
export function OilLeak() {
  const s = useYtm(); const [b, setB] = useState(""); const [line, setLine] = useState(""); const [m, setM] = useState(null); const [prob, setProb] = useState("Oil drip on fabric"); const [who, setWho] = useState(REPORTERS[0].name); const [toast, toastNode] = useToast();
  const rows = s.machines.filter((x) => x.type === "SG" && x.usage === "In Used" && (!b || x.building === b) && (!line || x.line === line)).map((x) => ({ ...x, id: x.no }));
  return (
    <Page crumbs={[["Reporter", "/reporter"], ["Scan Machine Oil Leak Problem"]]} title="Scan Machine Oil Leak Problem" km="ស្កេនម៉ាស៊ីនបញ្ហាហូរប្រេង">
      <Card title="Scan the machine with the leak"><MachineScan filter={(x) => SUB[x.sub].oil && x.usage === "In Used"} onFound={setM} />
        {m && <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end"><div className="text-[13px]"><Mono v={m.no} /><div className="text-slate-500">{SUB[m.sub].en} · {m.line} {m.station}</div></div>
          <Field label="Problem"><Sel value={prob} onChange={setProb} options={["Oil drip on fabric", "Oil leak under the bed", "Oil seal worn", "Oil tank over-filled"]} /></Field>
          <Field label="Reported by"><Sel value={who} onChange={setWho} options={REPORTERS.map((r) => r.name)} /></Field>
          <Btn tone="red" className="sm:col-span-3" onClick={() => { reportOil(m.no, prob, who); toast("Oil leak reported — it is now on the dashboard"); setM(null); }}>Report oil leak</Btn></div>}</Card>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 my-4"><Sel value={b} onChange={(v) => { setB(v); setLine(""); }} placeholder="All building" options={BUILDINGS.filter((x) => ["A", "B", "C", "D"].includes(x.id)).map((x) => ({ value: x.id, label: x.name }))} /><Sel value={line} onChange={setLine} placeholder="All Line" options={b ? BUILDING[b].lines : []} /></div>
      <DataTable name="oil-leak-scan" rows={rows} pageSize={50} cols={[{ key: "b", label: "Building", value: (r) => BUILDING[r.building].name }, { key: "line", label: "Line" }, { key: "station", label: "Location" }, { key: "no", label: "Machine", render: (r) => <span><Mono v={r.no} /> {r.sub}</span> },
        { key: "a", label: "Actions", csv: () => "", render: (r) => SUB[r.sub].oil ? <Btn className="!px-2 !py-0.5" tone="red" onClick={() => setM(r)}>Report leak</Btn> : <span className="text-slate-400 text-[11.5px]">no oil head</span> }]} />
      {toastNode}
    </Page>
  );
}
export function ReporterHub() {
  return <Page crumbs={[["Reporter"]]} title="Reporter" km="អ្នករាយការណ៍"><TileGrid><Tile to="/reporter/scan-machine-oil-leak-problem" icon="oilScan" title="Scan Machine Oil Leak Problem" km="ស្កេនម៉ាស៊ីនបញ្ហាហូរប្រេង" /><Tile to="/reporter/report-problem" icon="wrench" title="Report Broken Machine" km="រាយការណ៍ម៉ាស៊ីនខូច" /></TileGrid></Page>;
}
export function ReportProblem() {
  const [m, setM] = useState(null); const [prob, setProb] = useState(""); const [who, setWho] = useState(REPORTERS[1].name); const [toast, toastNode] = useToast(); const nav = useNavigate();
  return <Page crumbs={[["Reporter", "/reporter"], ["Report Broken Machine"]]} title="Report Broken Machine" km="រាយការណ៍ម៉ាស៊ីនខូច">
    <Card title="Scan the machine QR"><MachineScan filter={(x) => SUB[x.sub].powered && x.usage === "In Used"} onFound={setM} />
      {m && <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end"><div className="text-[13px]"><Mono v={m.no} /><div className="text-slate-500">{SUB[m.sub].en} · {m.line} {m.station}</div></div>
        <Field label="Problem" req><Sel value={prob} onChange={setProb} placeholder="-- Choose --" options={PROBLEMS.filter((p) => (!p.oil || SUB[m.sub].oil) && (m.type === "SG" ? !p.cut : !p.sew && (!p.cut || m.type === "CG"))).map((p) => ({ value: p.code, label: p.name }))} /></Field>
        <Field label="Reported by"><Sel value={who} onChange={setWho} options={REPORTERS.map((r) => r.name)} /></Field>
        <Btn tone="red" className="sm:col-span-3" disabled={!prob} onClick={() => { const r = reportProblem(m.no, prob, who); if (r === "open") toast("This machine already has an open ticket"); else { toast("Reported — Waiting Repair"); setTimeout(() => nav("/dashboard/ytm"), 900); } }}>Report</Btn></div>}</Card>{toastNode}
  </Page>;
}
export const fmtDay = fmtD;
export const placeText = placeEn;
export const lb = lineBuilding;

// ---------- Building floor plan (blocks & bins) ----------
export function BuildingFloorPlan() {
  return <Page crumbs={[["Building Layouts", "/building-layout-machine"], ["Floor plan"]]} title="Building Floor Plan" km="ប្លង់ទីតាំងម៉ាស៊ីនក្នុងអគារ" right={<div className="flex gap-2"><Link to="/dashboard/ytm/building-layout-machine"><Btn>Repair board</Btn></Link><Link to="/dashboard/ytm/building-layout"><Btn>Stations board</Btn></Link><Link to="/dashboard/ytm/machine-layout"><Btn>Machine Layout</Btn></Link></div>}><FloorPlan /></Page>;
}
