// YTM demo — Machine layout as a live TV board (Gamini 2026-12-22, modelled on a factory TV screen):
// black background, neon text, big date + clock, the unit name, a stats block, then one panel per sewing
// line with its stations as two facing rows (machine | station pill | machine), every machine coloured by
// status. Two new statuses come from the style-changeover plans: orange = being taken off the line to the
// warehouse before a new style, cyan = coming into the line for the new style. Refreshes every 30 s.
import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Shuffle } from "lucide-react";
import { useYtm, useTick, reportProblem, moveMachine, slotsOf, ME } from "./ytmStore";
import { SUB, PROBLEMS, BUILDING, BUILDINGS, blocksOf, isBinBlock, STATIONS, st } from "./ytmSeed";
import { Btn, Field, Sel, Modal, Kv, useToast, fmtD } from "./ytmUi";
import { mmOf, actMM } from "./YtmMachineMgmt";
import { TvSwitch } from "./YtmMain";

const ST = {
  run: ["Running", "#4ade80"], red: ["Waiting repair", "#f87171"], yel: ["Under repair", "#fde047"], idle: ["Not in use", "#f9a8d4"],
  out: ["Prepare to warehouse (new style)", "#fb923c"], in: ["Incoming for new style", "#22d3ee"], empty: ["Empty", "#64748b"],
};
const short = (no, sub) => (sub || "").replace(/^(SG|CG|OT)/, "").replace(/-/g, "") + "-" + String(no).slice(-3);

/** Board status of one machine, from repair tickets, the changeover plans and the idle list. */
function statusOf(m, plan) {
  if (plan.out.has(m.no)) return "out";
  if (plan.inNo.has(m.no)) return "in";
  if (m.state === "Waiting Repair") return "red";
  if (m.state === "Repairing") return "yel";
  if (plan.idle.has(m.no) || m.usage !== "In Used") return "idle";
  return "run";
}
function planIndex(mm) {
  const live = mm.change.plans.filter((p) => p.status !== "Done");
  const out = new Set(live.flatMap((p) => p.out));
  const inNo = new Set(live.flatMap((p) => p.in.map((x) => x.no)));
  const inAt = {}; live.forEach((p) => p.in.forEach((x) => { inAt[p.building + "|" + p.line + "|" + x.station] = x.no; }));
  return { live, out, inNo, inAt, idle: new Set(mm.change.idle) };
}

function Clock() {
  const now = useTick(1000); const d = new Date(now);
  return <div className="leading-none"><div className="text-[22px] xl:text-[30px] font-light text-lime-400">{d.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}</div>
    <div className="text-[34px] xl:text-[46px] font-light text-lime-400 tabular-nums mt-1">{d.toLocaleTimeString("en-GB")}</div></div>;
}

function Cell({ m, k, onPick, align }) {
  if (!m) return <span className={"text-slate-600 " + (align === "r" ? "text-left" : "text-right")}>–</span>;
  const [, c] = ST[k];
  return <button title={m.no} onClick={() => onPick(m)} className={"font-mono font-bold truncate hover:underline " + (align === "r" ? "text-left" : "text-right") + (k === "red" ? " animate-pulse" : "")} style={{ color: c }}>{short(m.no, m.sub)}</button>;
}

function LinePanel({ b, line, ms, plan, onPick, byNo }) {
  const at = (n) => { const code = st(n); const m = ms.find((x) => x.station === code); if (m) return [m, statusOf(m, plan)]; const inc = plan.inAt[b + "|" + line + "|" + code]; const im = inc && byNo[inc]; return im ? [im, "in"] : [null, "empty"]; };
  const rows = Array.from({ length: STATIONS / 2 }, (_, i) => [STATIONS / 2 - i, STATIONS / 2 + 1 + i]);
  return (
    <div className="rounded-lg border border-[#1f3b2a] bg-black/60 px-1.5 pt-1.5 pb-1 flex flex-col min-w-0">
      <div className="flex-1 flex flex-col justify-between">
        {rows.map(([l, r]) => { const [lm, lk] = at(l); const [rm, rk] = at(r); return (
          <div key={l} className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 text-[11.5px] xl:text-[13.5px] leading-[1.3] rounded hover:bg-white/5">
            <Cell m={lm} k={lk} onPick={onPick} align="l" />
            <span className="rounded-full bg-[#14532d]/70 border border-[#22c55e]/40 text-[#bbf7d0] font-mono text-[10.5px] xl:text-[12px] px-1.5 tabular-nums">{String(l).padStart(2, "0")} {String(r).padStart(2, "0")}</span>
            <Cell m={rm} k={rk} onPick={onPick} align="r" />
          </div>); })}
      </div>
      <div className="mt-1 text-center text-[14px] xl:text-[16px] font-bold text-sky-300 tracking-wide">{line}</div>
    </div>
  );
}
function BinPanel({ line, ms, plan, onPick }) {
  return (
    <div className="rounded-lg border border-[#1f3b2a] bg-black/60 px-2 pt-1.5 pb-1 flex flex-col min-w-0">
      <div className="flex-1 grid grid-cols-2 gap-x-2 content-start">
        {ms.map((m) => <div key={m.no} className="flex items-center gap-1 text-[10.5px] leading-[1.4] min-w-0"><span className="rounded bg-[#14532d]/70 text-[#bbf7d0] font-mono text-[9.5px] px-1">{m.station}</span><Cell m={m} k={statusOf(m, plan)} onPick={onPick} align="r" /></div>)}
      </div>
      <div className="mt-1 text-center text-[12.5px] font-bold text-sky-300">{line}</div>
    </div>
  );
}

export function MachineBoard() {
  const s = useYtm(); const mm = mmOf(s); useTick(30000); // auto-refresh every 30 s
  const [unit, setUnit] = useState("ALL"); const [pick, setPick] = useState(null); const [co, setCo] = useState(false);
  const [prob, setProb] = useState(""); const [mv, setMv] = useState(null); const [full, setFull] = useState(false);
  const [toast, toastNode] = useToast(); const ref = useRef(null);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const plan = planIndex(mm);
  const byNo = Object.fromEntries(s.machines.map((m) => [m.no, m]));
  const sewing = BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id) && (unit === "ALL" || unit === b.id));
  const lines = sewing.flatMap((b) => b.lines.map((l) => [b.id, l]));
  const bins = unit === "ALL" || unit === "D" ? blocksOf("D").filter((l) => s.machines.some((m) => m.building === "D" && m.line === l)).map((l) => ["D", l]) : [];
  const shown = s.machines.filter((m) => [...lines, ...bins].some(([b, l]) => m.building === b && m.line === l));
  const incoming = plan.live.filter((p) => unit === "ALL" || p.building === unit).flatMap((p) => p.in.map((x) => byNo[x.no])).filter(Boolean);
  const all = [...shown, ...incoming.filter((m) => !shown.includes(m))];
  const n = (k) => all.filter((m) => statusOf(m, plan) === k).length; const tot = all.length || 1;
  const pc = (v) => `${v} (${Math.round((v / tot) * 100)}%)`;
  const title = unit === "ALL" ? "Building A · B · C" : unit === "D" ? (BUILDING.D || {}).en : (BUILDING[unit] || {}).en;
  const toggleFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (ref.current && ref.current.requestFullscreen) ref.current.requestFullscreen(); };
  const pk = pick ? byNo[pick] : null; const pkk = pk ? statusOf(pk, plan) : null;
  const pkPlan = pk ? plan.live.find((p) => p.out.includes(pk.no) || p.in.some((x) => x.no === pk.no)) : null;
  const doRepair = () => { const r = reportProblem(pk.no, prob, ME.name); toast(r === "open" ? "This machine already has an open repair ticket" : "Waiting Repair — ticket sent to the mechanics"); setPick(null); setProb(""); };
  const doMove = () => { if (!mv.line || (!isBinBlock(mv.building, mv.line) && !mv.station)) { toast("Pick the station"); return; } moveMachine(pk.no, mv.building, mv.line, mv.station, "Moved from the line board"); toast(pk.no + " moved"); setMv(null); setPick(null); };
  const setIdle = (on) => { actMM((x) => { x.change.idle = on ? [...new Set([...x.change.idle, pk.no])] : x.change.idle.filter((y) => y !== pk.no); }); setPick(null); };
  const markOut = () => { actMM((x) => { const p = x.change.plans.find((y) => y.status !== "Done" && y.building === pk.building && y.line === pk.line) || x.change.plans.find((y) => y.status !== "Done"); if (p && !p.out.includes(pk.no)) p.out.push(pk.no); }); toast("Marked: prepare to move to the warehouse"); setPick(null); };
  const complete = (id) => {
    const p = mm.change.plans.find((x) => x.id === id); if (!p) return;
    p.out.forEach((no) => moveMachine(no, "WH", "Machine Warehouse A", "", "Style changeover " + p.id));
    p.in.forEach((x) => moveMachine(x.no, p.building, p.line, x.station, "Style changeover " + p.id));
    actMM((x) => { const q = x.change.plans.find((y) => y.id === id); q.status = "Done"; });
    toast(`${p.line}: ${p.out.length} machines to the warehouse, ${p.in.length} placed for ${p.style}`);
  };

  return (
    <div ref={ref} className={"bg-black text-white flex flex-col " + (full ? "h-screen p-3 overflow-auto" : "rounded-2xl mx-2 md:mx-4 my-2 border border-[#1f2937] p-3 md:p-4 min-h-[calc(100vh-120px)]")}>
      {!full && <TvSwitch at="/machine-board" />}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-start gap-3">
        <Clock />
        <div className="text-center">
          <div className="text-[26px] xl:text-[34px] font-bold text-lime-300 tracking-wide">{title}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">{[["ALL", "All lines"], ["A", "Building A"], ["B", "Building B"], ["C", "Building C"], ["D", "Cutting & finishing"]].map(([k, l]) =>
            <button key={k} onClick={() => setUnit(k)} className={"rounded-full px-3 py-1 text-[12px] font-semibold border " + (unit === k ? "bg-lime-400 text-black border-lime-400" : "border-[#365314] text-lime-300 hover:bg-[#1a2e05]")}>{l}</button>)}
            <button onClick={() => setCo((v) => !v)} className="rounded-full px-3 py-1 text-[12px] font-semibold border border-cyan-500 text-cyan-300 hover:bg-cyan-950 inline-flex items-center gap-1"><Shuffle size={13} /> Style changeover {plan.live.length ? `(${plan.live.length})` : ""}</button>
            <button onClick={toggleFull} className="rounded-full px-3 py-1 text-[12px] font-semibold border border-slate-500 text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1">{full ? <Minimize2 size={13} /> : <Maximize2 size={13} />} {full ? "Exit full screen" : "Full screen"}</button>
          </div>
        </div>
        <div className="justify-self-end grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-[13px] xl:text-[15px] tabular-nums">
          <span className="text-lime-400">Total machines</span><span>{all.length} Units (100%)</span>
          <span style={{ color: ST.idle[1] }}>Not in use</span><span>{pc(n("idle"))}</span>
          <span style={{ color: ST.red[1] }}>Waiting repair</span><span>{pc(n("red"))}</span>
          <span style={{ color: ST.yel[1] }}>Under repair</span><span>{pc(n("yel"))}</span>
          <span style={{ color: ST.out[1] }}>Prepare to warehouse</span><span>{pc(n("out"))}</span>
          <span style={{ color: ST.in[1] }}>Incoming for new style</span><span>{pc(n("in"))}</span>
        </div>
      </div>
      <div className="my-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-[#1f2937] bg-[#0a0a0a] px-3 py-1.5 text-[12px]">
        {["run", "red", "yel", "idle", "out", "in"].map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: ST[k][1] }} /><span style={{ color: ST[k][1] }}>{ST[k][0]}</span></span>)}
        <span className="ml-auto text-slate-500">Auto-refresh 30 s · tap a machine</span>
      </div>
      {co && <div className="mb-2 grid grid-cols-1 md:grid-cols-2 gap-2">{mm.change.plans.map((p) => (
        <div key={p.id} className="rounded-lg border border-cyan-800 bg-[#03161c] px-3 py-2 text-[12.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-bold text-cyan-300">{p.id} · {p.style}</span><span className={p.status === "Done" ? "text-lime-400" : "text-slate-300"}>{p.status === "Done" ? "Done" : "Starts " + fmtD(p.date)}</span></div>
          <div className="text-slate-300 mt-0.5">{(BUILDING[p.building] || {}).en} · {p.line}: <span style={{ color: ST.out[1] }}>{p.out.length} to warehouse</span> · <span style={{ color: ST.in[1] }}>{p.in.length} incoming</span></div>
          {p.status !== "Done" && <button onClick={() => complete(p.id)} className="mt-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white px-2.5 py-1 text-[12px] font-semibold">Complete changeover</button>}
        </div>))}</div>}
      {lines.length > 0 && <div className="flex-1 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, lines.length)}, minmax(0, 1fr))` }}>
        {lines.map(([b, l]) => <LinePanel key={b + l} b={b} line={l} ms={s.machines.filter((m) => m.building === b && m.line === l)} plan={plan} onPick={(m) => setPick(m.no)} byNo={byNo} />)}
      </div>}
      {bins.length > 0 && <div className="mt-1.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${bins.length}, minmax(0, 1fr))` }}>
        {bins.map(([b, l]) => <BinPanel key={b + l} line={l} ms={s.machines.filter((m) => m.building === b && m.line === l)} plan={plan} onPick={(m) => setPick(m.no)} />)}
      </div>}
      <Modal open={!!pk && !mv} onClose={() => setPick(null)} title={pk ? pk.no : ""} width={500}>
        {pk && <>
          <div className="mb-2"><span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] font-bold text-black" style={{ background: ST[pkk][1] }}>{ST[pkk][0]}</span></div>
          <Kv rows={[["Machine type", (SUB[pk.sub] || {}).en], ["Brand / model", pk.brand + " " + pk.model], ["Serial", pk.serial], ["Location", pkk === "in" && pkPlan ? `Now: ${pk.line} ${pk.station} → ${pkPlan.line} ${(pkPlan.in.find((x) => x.no === pk.no) || {}).station}` : `${(BUILDING[pk.building] || {}).en} · ${pk.line} ${pk.station}`],
            pkPlan ? ["Style changeover", `${pkPlan.id} · ${pkPlan.style} · ${fmtD(pkPlan.date)}`] : null]} />
          {SUB[pk.sub] && SUB[pk.sub].powered && !["red", "yel"].includes(pkk) && <div className="mt-3 flex gap-2 items-end"><div className="flex-1"><Field label="Report repair"><Sel value={prob} onChange={setProb} placeholder="Pick the problem" options={PROBLEMS.map((p) => ({ value: p.code, label: p.en }))} /></Field></div><Btn tone="red" disabled={!prob} onClick={doRepair}>Report repair</Btn></div>}
          <div className="mt-3 flex flex-wrap gap-2 justify-end">
            {pkk === "run" && <Btn onClick={() => setIdle(true)}>Mark not in use</Btn>}
            {pkk === "idle" && plan.idle.has(pk.no) && <Btn onClick={() => setIdle(false)}>Back to running</Btn>}
            {["run", "idle"].includes(pkk) && <Btn tone="orange" onClick={markOut}>Prepare to warehouse</Btn>}
            <Btn tone="navy" onClick={() => setMv({ building: pk.building, line: pk.line, station: "" })}>Move</Btn>
          </div>
        </>}
      </Modal>
      <Modal open={!!mv} onClose={() => setMv(null)} title={pk ? "Move " + pk.no : ""} width={480} foot={<><Btn onClick={() => setMv(null)}>Cancel</Btn><Btn tone="navy" onClick={doMove}>Move</Btn></>}>
        {mv && <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Building"><Sel value={mv.building} onChange={(v) => setMv({ building: v, line: blocksOf(v)[0], station: "" })} options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} /></Field>
          <Field label="Line / block"><Sel value={mv.line} onChange={(v) => setMv({ ...mv, line: v, station: "" })} options={blocksOf(mv.building)} /></Field>
          <Field label={isBinBlock(mv.building, mv.line) ? "Bin" : "Station"}><Sel value={mv.station} onChange={(v) => setMv({ ...mv, station: v })} options={slotsOf(mv.building, mv.line)} placeholder={isBinBlock(mv.building, mv.line) ? "First bin with room" : "Pick station"} /></Field>
        </div>}
      </Modal>
      {toastNode}
    </div>
  );
}
