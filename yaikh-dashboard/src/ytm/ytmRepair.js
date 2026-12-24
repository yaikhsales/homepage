// YTM demo — repair tickets, shared by Scan Repair, Repair Histories, the Repair Ticket List report and the guided
// Repair Demo (Gamini 2026-12-24): the ticket window (accept → repair → complete → supervisor close) with its
// timeline, the durations (waiting, repair, closing, total; never negative, never a made-up time), and the repair
// report with filters, KPIs, charts and the full ticket table (Excel / CSV).
// Statuses stay the store's three — Waiting Repair, Repairing, Completed; "Closed" is a Completed ticket that the
// line leader or supervisor confirmed (closedAt). "Waiting Spare Part" keeps a ticket Repairing.
// No factory break-time rule exists in the YTM data, so durations are plain clock minutes.
import React, { useMemo, useState } from "react";
import { Play, CheckCircle2, ShieldCheck, Clock3, Wrench, AlertTriangle } from "lucide-react";
import { useYtm, useTick, mins, placeOf, acceptRepair, completeRepair, confirmRepair, probsOf, probText, solsOf, WAIT_PART, isoD } from "./ytmStore";
import { SUB, PROB, PROBLEMS, SOLUTIONS, CONDITIONS, BUILDINGS, BUILDING, MECHANICS, REPORTERS, TYPES, SUBTYPES } from "./ytmSeed";
import { Card, Badge, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, DataTable, useToast, fmtT, AreaMini, Bars } from "./ytmUi";

// ---------- durations (minutes; null = not reached yet) ----------
const span = (a, b) => (a && b && b >= a ? mins(b - a) : null);
export const waitMin = (r, now) => span(r.reportedAt, r.arrivedAt || (r.status === "Waiting Repair" ? now : null));
export const repairMin = (r, now) => span(r.arrivedAt, r.completedAt || (r.status === "Repairing" ? now : null));
export const closeMin = (r) => span(r.completedAt, r.closedAt);
export const totalMin = (r) => span(r.reportedAt, r.closedAt);
export const downMin = (r, now) => span(r.reportedAt, r.completedAt || (now && r.status !== "Completed" ? now : null));
const m2 = (v) => (v == null ? "—" : v + " min");

/** Status shown to people: the store's status, plus Closed (confirmed) and Waiting part. */
export const shownStatus = (r) => (r.status === "Completed" && r.closedAt ? "Closed" : r.status === "Repairing" && r.waitingPart ? "Waiting Spare Part" : r.status);
export const StatusChip = ({ r }) => { const v = shownStatus(r); const c = { "Waiting Repair": "bg-red-100 text-red-700", Repairing: "bg-amber-100 text-amber-800", "Waiting Spare Part": "bg-orange-100 text-orange-800", Completed: "bg-emerald-100 text-emerald-700", Closed: "bg-emerald-600 text-white" }[v] || "bg-slate-100 text-slate-700"; return <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + c}>{v}</span>; };

// ---------- timeline ----------
export function Timeline({ r, now, compact }) {
  const steps = [
    ["Reported", r.reportedAt, r.reporter, "#ef4444"],
    ["Waiting Repair", r.reportedAt, "", "#ef4444"],
    ["Repairing", r.arrivedAt, r.mechanic, "#f59e0b"],
    ["Repaired", r.completedAt, r.completedBy, "#10b981"],
    ["Closed", r.closedAt, r.closedBy, "#047857"],
  ];
  const durs = [null, waitMin(r, now), repairMin(r, now), closeMin(r), null];
  if (compact) return <ol className="space-y-1">{steps.map(([k, t, who, col], i) => <li key={k} className="flex items-center gap-2 text-[12px]"><span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: t ? col : "#cbd5e1" }} /><b className={t ? "text-slate-800" : "text-slate-400"}>{k}</b><span className="text-slate-500 truncate">{t ? new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—"}{who ? " · " + who : ""}</span>{durs[i] != null && <span className="ml-auto rounded bg-slate-100 px-1.5 text-[10.5px] font-semibold tabular-nums">{durs[i]} min</span>}</li>)}</ol>;
  return (
    <div>
      <ol className={"grid gap-2 " + (compact ? "grid-cols-5" : "grid-cols-1 sm:grid-cols-5")}>
        {steps.map(([k, t, who, col], i) => { const done = !!t; const cur = !done && (i === 0 || !!steps[i - 1][1]); return (
          <li key={k} className={"relative rounded-lg border p-2 " + (done ? "border-slate-200 bg-white" : cur ? "border-dashed border-orange-300 bg-orange-50/40" : "border-dashed border-slate-200 bg-slate-50/60")}>
            <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: done ? col : "#cbd5e1" }} /><b className="text-[12px] text-slate-800">{k}</b></div>
            {!compact && <div className="mt-1 text-[11.5px] text-slate-600 leading-snug">{done ? fmtT(t) : cur ? "next" : "—"}{who ? <div className="text-slate-500 truncate">{who}</div> : null}</div>}
            {durs[i] != null && <div className="mt-1 inline-block rounded bg-slate-100 px-1.5 text-[10.5px] font-semibold text-slate-700 tabular-nums">{durs[i]} min{(i === 1 && r.status === "Waiting Repair") || (i === 2 && r.status === "Repairing") ? " · running" : ""}</div>}
          </li>); })}
      </ol>
      {!compact && <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
        {[["Waiting duration", waitMin(r, now), "Repair start − reported"], ["Repair duration", repairMin(r, now), "Repaired − repair start"], ["Closing duration", closeMin(r), "Closed − repaired"], [r.closedAt ? "Total elapsed" : "Downtime so far", r.closedAt ? totalMin(r) : downMin(r, now), r.closedAt ? "Closed − reported" : "Repaired (or now) − reported"]].map(([k, v, f]) =>
          <div key={k} className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1.5"><div className="text-[10.5px] uppercase font-semibold text-slate-500">{k}</div><div className="text-[15px] font-bold tabular-nums">{m2(v)}</div><div className="text-[10px] text-slate-400">{f}</div></div>)}
      </div>}
    </div>
  );
}

// ---------- ticket window ----------
const solOpts = SOLUTIONS.map((x) => ({ v: x, l: x.startsWith("Adjust") ? "Adjust / Re-set" : x === "Clean & oil" ? "Clean & Oil" : x === "Re-thread & tension set" ? "Re-thread & Tension Adjustment" : x }));
export function RepairForm({ m, f, setF, err, narrow }) {
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const tog = (v) => setF((x) => ({ ...x, solutions: x.solutions.includes(v) ? x.solutions.filter((y) => y !== v) : [...x.solutions, v] }));
  const wait = f.solutions.includes(WAIT_PART);
  return (
    <div className="space-y-3">
      <Field label="Solution (tick all that were done)" req><div className={"grid grid-cols-1 gap-1.5 " + (narrow ? "" : "sm:grid-cols-2")}>{solOpts.map((o) => <label key={o.v} className={"flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[13px] cursor-pointer " + (f.solutions.includes(o.v) ? "border-blue-400 bg-blue-50" : "border-slate-200 hover:bg-slate-50")}><input type="checkbox" className="w-4 h-4" checked={f.solutions.includes(o.v)} onChange={() => tog(o.v)} />{o.l}</label>)}</div></Field>
      {wait && <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[12.5px] text-orange-800 flex gap-2"><AlertTriangle size={16} className="shrink-0 mt-0.5" />Waiting spare part: the ticket stays Repairing and the machine stays down until the part is fitted. Complete it again then.</div>}
      {!wait && <div className={"grid grid-cols-2 gap-2 " + (narrow ? "" : "sm:grid-cols-4")}>
        <Field label="Machine efficiency %" req><Input type="number" min="1" max="100" value={f.eff} onChange={(e) => set("eff")(e.target.value)} /></Field>
        <Field label="Machine condition" req><Sel value={f.mc} onChange={set("mc")} options={CONDITIONS} /></Field>
        <Field label="Oil condition" req><Sel value={f.oil} onChange={set("oil")} options={m && SUB[m.sub].oil ? CONDITIONS : ["N/A"]} /></Field>
        <Field label="Motor condition" req><Sel value={f.motor} onChange={set("motor")} options={CONDITIONS} /></Field>
      </div>}
      <Field label="Repair remark"><Input value={f.remark} onChange={(e) => set("remark")(e.target.value)} placeholder={wait ? "Which part, ordered when" : "Optional"} /></Field>
      {err && <div className="text-[12.5px] font-semibold text-red-600">{err}</div>}
    </div>
  );
}
export const newRepairForm = (m) => ({ solutions: [], mc: "Good", oil: m && SUB[m.sub].oil ? "Good" : "N/A", motor: "Good", eff: 98, remark: "" });
export const checkRepairForm = (f) => (!f.solutions.length ? "Tick at least one solution." : f.solutions.includes(WAIT_PART) ? "" : !(Number(f.eff) >= 1 && Number(f.eff) <= 100) ? "Machine efficiency must be 1–100 %." : !f.mc || !f.oil || !f.motor ? "Choose the machine, oil and motor condition." : "");

/** at: the clock to count with (the guided demo's own time); without it, now. */
export function RepairWindow({ repair, onClose, at = 0 }) {
  const s = useYtm(); const tick = useTick(); const now = at || tick; const [toast, toastNode] = useToast();
  const r = repair && s.repairs.find((x) => x.id === repair.id);
  const m = r && s.machines.find((x) => x.no === r.machine);
  const mechs = MECHANICS.filter((x) => !m || x.building === m.building || x.building === "All" || x.building === "D");
  const [mech, setMech] = useState(""); const [sup, setSup] = useState(""); const [f, setF] = useState(() => newRepairForm(m)); const [err, setErr] = useState("");
  if (!r) return null;
  const complete = () => { const e = checkRepairForm(f); setErr(e); if (e) return; const res = completeRepair(r.id, f); toast(res === "waiting-part" ? "Saved — waiting spare part, ticket stays open" : "Repair completed — machine back to Normal"); };
  const foot = r.status === "Waiting Repair" ? <><Btn onClick={onClose}>Close</Btn><Btn tone="orange" disabled={!mech} onClick={() => { acceptRepair(r.id, mech); toast("Accepted — repair timer started"); }}><Play size={14} /> Accept & Start Repair</Btn></>
    : r.status === "Repairing" ? <><Btn onClick={onClose}>Close</Btn><Btn tone="green" onClick={complete}><CheckCircle2 size={14} /> {f.solutions.includes(WAIT_PART) ? "Save — waiting part" : "Complete repair"}</Btn></>
      : !r.closedAt ? <><Btn onClick={onClose}>Close</Btn><Btn tone="navy" disabled={!sup} onClick={() => { confirmRepair(r.id, sup); toast("Confirmed — ticket closed"); }}><ShieldCheck size={14} /> Confirm & close ticket</Btn></> : <Btn onClick={onClose}>Close</Btn>;
  return (
    <Modal open onClose={onClose} title={"Repair ticket " + r.id} width={760} foot={foot}>
      <div className="flex flex-wrap items-center gap-2 mb-3"><StatusChip r={r} />{r.demo && <span className="rounded bg-violet-100 text-violet-700 px-1.5 text-[11px] font-bold">DEMO</span>}<span className="text-[12.5px] text-slate-500">{r.ttype || "Breakdown"}</span></div>
      <Timeline r={r} now={now} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 mt-3">
        <Kv rows={[["Machine", <Mono v={r.machine} />], ["Name", m ? SUB[m.sub].en : r.sub], ["Type / subtype", m ? m.type + " · " + m.sub : r.sub], ["Brand / model", m ? m.brand + " · " + m.model : "—"], ["Serial / asset", m ? m.serial + " · " + (m.asset || "—") : "—"]]} />
        <Kv rows={[["Reported location", (BUILDING[r.building] || {}).en + " · " + r.line + " " + r.station], ["Current location", placeOf(m)], ["Problems", probText(r)], ["Reported by", r.reporter], r.remark && ["Remark", r.remark], solsOf(r).length && ["Solutions", solsOf(r).join(", ")], r.status === "Completed" && ["Conditions", `M/C ${r.mc} · Oil ${r.oil} · Motor ${r.motor} · Eff. ${r.eff}%`]]} />
      </div>
      {r.status === "Waiting Repair" && <div className="mt-4"><Field label="Mechanic who takes the job" req><Sel value={mech} onChange={setMech} placeholder="-- Choose mechanic --" options={mechs.map((x) => ({ value: x.id, label: `${x.id} ${x.name} — ${x.role}` }))} /></Field></div>}
      {r.status === "Repairing" && <div className="mt-4"><RepairForm m={m} f={f} setF={setF} err={err} /></div>}
      {r.status === "Completed" && !r.closedAt && <div className="mt-4"><Field label="Confirmed by (line leader / supervisor)"><Sel value={sup} onChange={setSup} placeholder="-- Choose --" options={[MECHANICS[0].name, ...REPORTERS.slice(0, 8).map((x) => x.name)]} /></Field><div className="text-[11.5px] text-slate-500 mt-1">Optional: the machine is already back to Normal. Confirming closes the ticket.</div></div>}
      {toastNode}
    </Modal>
  );
}

// ---------- repair report: filters · KPIs · charts · ticket table ----------
const DAY = 864e5;
const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export function useRepairRows(s) {
  return useMemo(() => { const by = new Map(s.machines.map((m) => [m.no, m])); return s.repairs.slice().reverse().map((r) => ({ ...r, m: by.get(r.machine) || {} })); }, [s]);
}
export const ticketCols = (now) => [
  { key: "id", label: "Ticket No", render: (r) => <span className="inline-flex items-center gap-1"><Mono v={r.id} />{r.demo && <span className="rounded bg-violet-100 text-violet-700 px-1 text-[10px] font-bold">DEMO</span>}</span>, value: (r) => r.id },
  { key: "b", label: "Building", value: (r) => (BUILDING[r.building] || {}).en },
  { key: "line", label: "Area / Line" },
  { key: "rl", label: "Reported Location", value: (r) => r.line + " " + r.station },
  { key: "cl", label: "Current Location", value: (r) => (r.m.line ? r.m.line + " " + r.m.station : "") },
  { key: "machine", label: "Machine No" },
  { key: "type", label: "Machine Type", value: (r) => r.m.type || (SUB[r.sub] || {}).type },
  { key: "sub", label: "Machine Subtype", value: (r) => r.sub + " · " + ((SUB[r.sub] || {}).en || "") },
  { key: "brand", label: "Brand", value: (r) => r.m.brand },
  { key: "model", label: "Model No", value: (r) => r.m.model },
  { key: "serial", label: "Serial No", value: (r) => r.m.serial },
  { key: "pd", label: "Date of Purchase", value: (r) => r.m.payDate || r.m.entry || "" },
  { key: "asset", label: "Asset No", value: (r) => r.m.asset },
  { key: "last", label: "Last Repair", value: (r) => r.prevRepair || "" },
  { key: "reporter", label: "Reported By" },
  { key: "rt", label: "Reported Time", value: (r) => fmtT(r.reportedAt) },
  { key: "wd", label: "Waiting Duration (Min)", right: true, value: (r) => waitMin(r, now) ?? "" },
  { key: "mechanic", label: "Repaired By" },
  { key: "st", label: "Repair Start Time", value: (r) => (r.arrivedAt ? fmtT(r.arrivedAt) : "") },
  { key: "rd", label: "Repair Duration (Min)", right: true, value: (r) => repairMin(r, now) ?? "" },
  { key: "closedBy", label: "Closed By", value: (r) => r.closedBy || "" },
  { key: "ct", label: "Closed Time", value: (r) => (r.closedAt ? fmtT(r.closedAt) : "") },
  { key: "status", label: "Ticket Status", render: (r) => <StatusChip r={r} />, value: (r) => shownStatus(r) },
  { key: "tot", label: "Total Elapsed Time (Min)", right: true, value: (r) => totalMin(r) ?? "" },
  { key: "ttype", label: "Ticket Type", value: (r) => r.ttype || "Breakdown" },
  { key: "p", label: "Problems", value: (r) => probText(r) },
  { key: "sol", label: "Solutions", value: (r) => solsOf(r).join(", ") },
  { key: "remark", label: "Remark" },
];

export function RepairReport({ name = "repair-tickets", toolbar = null, highlight = "", initialHidden = ["model", "serial", "pd", "asset", "last", "closedBy", "ct", "remark", "ttype", "cl"] }) {
  const s = useYtm(); const now = useTick(30000); const all = useRepairRows(s);
  const [f, setF] = useState({ q: "", type: "", sub: "", b: "", line: "", from: "", to: "", p: "", mech: "", st: "" });
  const [rep, setRep] = useState(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v && v.target ? v.target.value : v, ...(k === "b" ? { line: "" } : k === "type" ? { sub: "" } : {}) }));
  // last repair before each ticket (same machine)
  const withLast = useMemo(() => { const last = {}; const asc = all.slice().reverse(); asc.forEach((r) => { r.prevRepair = last[r.machine] ? fmtT(last[r.machine]) : ""; if (r.completedAt) last[r.machine] = r.completedAt; }); return all; }, [all]);
  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase(); const from = f.from ? new Date(f.from + "T00:00:00").getTime() : 0; const to = f.to ? new Date(f.to + "T00:00:00").getTime() + DAY : Infinity;
    return withLast.filter((r) => (!q || r.id.toLowerCase().includes(q) || r.machine.toLowerCase().includes(q)) && (!f.type || (r.m.type || (SUB[r.sub] || {}).type) === f.type) && (!f.sub || r.sub === f.sub) && (!f.b || r.building === f.b) && (!f.line || r.line === f.line)
      && r.reportedAt >= from && r.reportedAt < to && (!f.p || probsOf(r).includes(f.p)) && (!f.mech || r.mechanic === f.mech) && (!f.st || shownStatus(r) === f.st || (f.st === "Completed" && r.status === "Completed")));
  }, [withLast, f]);
  // KPIs and charts follow the filters
  const k = useMemo(() => {
    const w = rows.filter((r) => r.status === "Waiting Repair").length, rp = rows.filter((r) => r.status === "Repairing").length, c = rows.filter((r) => r.status === "Completed");
    const resp = rows.map((r) => (r.arrivedAt ? waitMin(r) : null)).filter((x) => x != null); const rd = c.map((r) => repairMin(r)).filter((x) => x != null);
    const down = rows.reduce((a, r) => a + (downMin(r, now) || 0), 0);
    const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
    const days = 14, end = day0(now) + DAY; const trend = Array.from({ length: days }, (_, i) => { const d0 = end - (days - i) * DAY; return { k: new Date(d0).getDate() + "", v: rows.filter((r) => r.reportedAt >= d0 && r.reportedAt < d0 + DAY).length }; });
    const cnt = (fn) => { const o = {}; rows.forEach((r) => [].concat(fn(r)).forEach((x) => { if (x) o[x] = (o[x] || 0) + 1; })); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const probs = cnt((r) => probsOf(r).map((c) => (PROB[c] || {}).en || c)).slice(0, 8).map(([k2, v]) => ({ k: k2, v }));
    const byB = cnt((r) => (BUILDING[r.building] || {}).en).map(([k2, v]) => ({ k: k2, v }));
    const byL = cnt((r) => r.line).slice(0, 8).map(([k2, v]) => ({ k: k2, v }));
    const mp = {}; rows.forEach((r) => { if (!r.mechanic) return; const x = mp[r.mechanic] || (mp[r.mechanic] = { n: 0, resp: [], rep: [] }); x.n++; if (r.arrivedAt) x.resp.push(waitMin(r)); if (r.completedAt) x.rep.push(repairMin(r)); });
    const mech = Object.entries(mp).map(([n, x]) => ({ n, jobs: x.n, resp: avg(x.resp), rep: avg(x.rep) })).sort((a, b) => b.jobs - a.jobs).slice(0, 8);
    return { total: rows.length, w, rp, c: c.length, resp: avg(resp), rd: avg(rd), down, trend, probs, byB, byL, mech };
  }, [rows, now]);
  const lines = f.b ? (BUILDING[f.b] || {}).lines || [] : [];
  const subs = SUBTYPES.filter((x) => !f.type || x.type === f.type);
  const mechNames = [...new Set(all.map((r) => r.mechanic).filter(Boolean))].sort();
  const hl = highlight ? rows.filter((r) => r.id === highlight) : [];
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2 mb-3">
        <Stat label="Total repair tickets" value={k.total} /><Stat label="Waiting repair" value={k.w} tone="red" /><Stat label="Currently repairing" value={k.rp} tone="amber" /><Stat label="Completed tickets" value={k.c} tone="green" />
        <Stat label="Avg mechanic response" value={m2(k.resp)} tone="blue" /><Stat label="Avg repair duration" value={m2(k.rd)} tone="orange" /><Stat label="Total machine downtime" value={k.down >= 600 ? Math.round(k.down / 60) + " h" : k.down + " min"} tone="red" />
      </div>
      <Card title="Filters" className="mb-3">
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-2">
          <Field label="Ticket No / Machine No"><Input value={f.q} onChange={set("q")} placeholder="RT-… or TF-…" /></Field>
          <Field label="Machine type"><Sel value={f.type} onChange={set("type")} placeholder="All types" options={TYPES.map((t) => ({ value: t.code, label: t.en }))} /></Field>
          <Field label="Machine name / subtype"><Sel value={f.sub} onChange={set("sub")} placeholder="All subtypes" options={subs.map((x) => ({ value: x.code, label: x.code + " · " + x.en }))} /></Field>
          <Field label="Building"><Sel value={f.b} onChange={set("b")} placeholder="All buildings" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /></Field>
          <Field label="Line"><Sel value={f.line} onChange={set("line")} placeholder="All lines" options={lines} /></Field>
          <Field label="Date from"><Input type="date" value={f.from} onChange={set("from")} /></Field>
          <Field label="Date to"><Input type="date" value={f.to} onChange={set("to")} /></Field>
          <Field label="Problem"><Sel value={f.p} onChange={set("p")} placeholder="All problems" options={PROBLEMS.map((x) => ({ value: x.code, label: x.code + " · " + x.en }))} /></Field>
          <Field label="Mechanic"><Sel value={f.mech} onChange={set("mech")} placeholder="All mechanics" options={mechNames} /></Field>
          <Field label="Ticket status"><Sel value={f.st} onChange={set("st")} placeholder="All status" options={["Waiting Repair", "Repairing", "Waiting Spare Part", "Completed", "Closed"]} /></Field>
        </div>
        <div className="mt-2 flex justify-end"><Btn onClick={() => setF({ q: "", type: "", sub: "", b: "", line: "", from: "", to: "", p: "", mech: "", st: "" })}>Clear filters</Btn></div>
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-3 mb-3">
        <Card title="Repair trend · 14 days"><AreaMini data={k.trend} color="#ef4444" /></Card>
        <Card title="Most common problems">{k.probs.length ? <Bars data={k.probs} color="#f97316" /> : <div className="text-[12px] text-slate-400">No tickets.</div>}</Card>
        <Card title="By building · by line"><Bars data={k.byB} color="#2469df" /><div className="h-3" /><Bars data={k.byL} color="#60a5fa" /></Card>
        <Card title="Mechanic performance"><table className="w-full text-[12px]"><thead><tr className="text-slate-500 text-left"><th className="py-1">Mechanic</th><th className="text-right">Jobs</th><th className="text-right">Resp.</th><th className="text-right">Repair</th></tr></thead><tbody>{k.mech.map((x) => <tr key={x.n} className="border-t border-slate-100"><td className="py-1 truncate max-w-[120px]">{x.n}</td><td className="text-right tabular-nums">{x.jobs}</td><td className="text-right tabular-nums">{m2(x.resp)}</td><td className="text-right tabular-nums">{m2(x.rep)}</td></tr>)}</tbody></table></Card>
      </div>
      {hl.length > 0 && <div className="mb-2 rounded-lg border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-[13px] flex flex-wrap items-center gap-3 animate-pulse"><CheckCircle2 size={16} className="text-emerald-600" /><b>New ticket {hl[0].id}</b><span>{hl[0].machine} · reported by {hl[0].reporter} · mechanic {hl[0].mechanic || "—"} · waiting {m2(waitMin(hl[0], now))} · repair {m2(repairMin(hl[0], now))} · downtime {m2(downMin(hl[0], now))}</span><Btn className="ml-auto !py-0.5" onClick={() => setRep(hl[0])}>Open</Btn></div>}
      <div className="[&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-[#2469df] [&_.overflow-x-auto]:max-h-[70vh] [&_.overflow-x-auto]:overflow-y-auto">
        <DataTable name={name} rows={rows} cols={ticketCols(now)} onRow={setRep} initialHidden={initialHidden} toolbar={toolbar} pageSize={25} search={false} rowClass={(r) => (highlight && r.id === highlight ? "!bg-emerald-100 ring-2 ring-inset ring-emerald-400" : "")} />
      </div>
      <RepairWindow repair={rep} onClose={() => setRep(null)} />
    </div>
  );
}

/** Mechanic workspace: the open tickets by status, with the live waiting / repair timer. */
export function TicketBoard({ onPick }) {
  const s = useYtm(); const now = useTick(); const [tab, setTab] = useState("Waiting Repair");
  const t0 = day0(now);
  const lists = { "Waiting Repair": s.repairs.filter((r) => r.status === "Waiting Repair"), Repairing: s.repairs.filter((r) => r.status === "Repairing"), Completed: s.repairs.filter((r) => r.status === "Completed" && r.completedAt >= t0) };
  const rows = lists[tab].slice().sort((a, b) => (tab === "Completed" ? b.completedAt - a.completedAt : a.reportedAt - b.reportedAt));
  const tone = { "Waiting Repair": "bg-red-600", Repairing: "bg-amber-500", Completed: "bg-emerald-600" };
  return (
    <Card title="Mechanic workspace" pad={false}>
      <div className="flex flex-wrap gap-2 px-4 pt-3">{Object.keys(lists).map((k) => <button key={k} onClick={() => setTab(k)} className={"rounded-lg px-3 py-1.5 text-[13px] font-semibold border " + (tab === k ? tone[k] + " text-white border-transparent" : "bg-white border-slate-300 text-slate-700")}>{k === "Completed" ? "Completed today" : k} <span className={"ml-1 rounded-full px-1.5 text-[11px] " + (tab === k ? "bg-white/25" : "bg-slate-100")}>{lists[k].length}</span></button>)}</div>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
        {rows.map((r) => { const w = r.status === "Waiting Repair" ? waitMin(r, now) : r.status === "Repairing" ? repairMin(r, now) : downMin(r); return (
          <button key={r.id} onClick={() => onPick(r)} className={"text-left rounded-xl border-l-4 border border-slate-200 bg-white p-3 hover:shadow-md transition " + (r.status === "Waiting Repair" ? "border-l-red-500" : r.status === "Repairing" ? "border-l-amber-500" : "border-l-emerald-500")}>
            <div className="flex items-center gap-2"><Mono v={r.machine} /><StatusChip r={r} />{r.demo && <span className="rounded bg-violet-100 text-violet-700 px-1 text-[10px] font-bold">DEMO</span>}<span className={"ml-auto font-bold tabular-nums text-[14px] " + (r.status === "Waiting Repair" && w >= 15 ? "text-red-600" : "text-slate-800")}><Clock3 size={13} className="inline -mt-0.5" /> {w ?? 0} min</span></div>
            <div className="mt-1 text-[13px] font-semibold text-slate-800">{probText(r)}</div>
            <div className="mt-0.5 text-[12px] text-slate-500">{(BUILDING[r.building] || {}).en} · {r.line} · {r.station} · reported by {r.reporter} · {fmtT(r.reportedAt)}</div>
            {r.mechanic && <div className="mt-0.5 text-[12px] text-slate-600"><Wrench size={12} className="inline -mt-0.5" /> {r.mechanic}</div>}
          </button>); })}
        {!rows.length && <div className="col-span-full py-8 text-center text-slate-400 text-[13px]">{tab === "Completed" ? "No repair completed yet today." : "No tickets here — every machine is running."}</div>}
      </div>
    </Card>
  );
}
export { isoD };

// ---------- report form pieces ----------
const GROUPS = [["Sewing & stitch", ["SM1", "SM2", "SM3", "SM4", "SM5", "SM6", "SM8"]], ["Electrical & motor", ["EL1", "EL2", "EL3"]], ["Air & belt", ["EL4", "EL5"]], ["Cutting", ["CT1"]], ["Other", ["SM7"]]];
/** The problems that fit this machine (sewing ones for sewing machines, oil only with an oil head, blade only for cutters). */
export const problemsFor = (m) => PROBLEMS.filter((p) => !m || ((!p.oil || SUB[m.sub].oil) && (m.type === "SG" ? !p.cut : !p.sew && (!p.cut || m.type === "CG"))));
/** Searchable, grouped multi-select of machine problems. */
export function ProblemPicker({ m, value, onChange, narrow }) {
  const [q, setQ] = useState(""); const ok = new Set(problemsFor(m).map((p) => p.code)); const k = q.trim().toLowerCase();
  const tog = (c) => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c]);
  return (
    <div className="rounded-lg border border-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-100 px-2 py-1.5"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search problems…" className="flex-1 text-[13px] outline-none bg-transparent px-1 py-1" />{value.length > 0 && <span className="rounded-full bg-red-600 text-white text-[11px] font-bold px-2">{value.length}</span>}</div>
      <div className="max-h-72 overflow-y-auto p-2 space-y-2">
        {GROUPS.map(([g, codes]) => { const ps = codes.map((c) => PROB[c]).filter((p) => p && ok.has(p.code) && (!k || (p.name + " " + p.en + " " + p.code).toLowerCase().includes(k))); if (!ps.length) return null; return (
          <div key={g}><div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 mb-1">{g}</div>
            <div className={"grid grid-cols-1 gap-1 " + (narrow ? "" : "sm:grid-cols-2")}>{ps.map((p) => <label key={p.code} className={"flex items-start gap-2 rounded-md border px-2 py-1.5 text-[12.5px] cursor-pointer " + (value.includes(p.code) ? "border-red-300 bg-red-50" : "border-slate-200 hover:bg-slate-50")}><input type="checkbox" className="w-4 h-4 mt-0.5" checked={value.includes(p.code)} onChange={() => tog(p.code)} /><span><b>{p.code}</b> {p.en}<span className="block text-[11px] text-slate-500" data-no-i18n>{p.name.replace(/^[A-Z]+\d+-?/, "")}</span></span></label>)}</div></div>); })}
      </div>
    </div>
  );
}
/** The scanned machine's details, as the reporter sees them. */
export function MachineFacts({ m, reporter, cols = "sm:grid-cols-3" }) {
  const rows = [["Machine No", <Mono v={m.no} />], ["Machine model", m.model], ["Brand", m.brand], ["Machine type", (TYPES.find((t) => t.code === m.type) || {}).en || m.type], ["Machine subtype", m.sub + " · " + SUB[m.sub].en], ["Serial No", m.serial], ["Asset No", m.asset || "—"], ["Building", (BUILDING[m.building] || {}).en], ["Line", m.line], ["Current location", m.line + " · " + m.station], ["Machine status", <Badge v={m.state || "Normal"} />], reporter && ["Reported by", reporter]].filter(Boolean);
  return <div className={"grid grid-cols-2 " + cols + " gap-x-4 gap-y-1.5"}>{rows.map(([k2, v]) => <div key={k2} className="min-w-0"><div className="text-[10.5px] uppercase font-semibold text-slate-500">{k2}</div><div className="text-[13px] font-medium text-slate-800 truncate">{v}</div></div>)}</div>;
}
