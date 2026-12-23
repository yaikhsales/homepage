// CSR · Sustainability/ESG › AiOT — how it works, then one list of all connected devices (picture, name, area, type,
// Online / Disconnected, last reading) with a filter by type and by status. A row opens the device's own page.
// Rows and counts: devices.js, from the same views as the device pages.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cpu, Radio, LineChart as ChartIcon, BellRing, MessageCircle, ChevronRight } from "lucide-react";
import { PIC, Pic, Wall, Badge } from "./aiot";
import { TYPES } from "./devices";

const STEPS = [
  [Cpu, "Devices on site", "Energy meters, air sensors, switches and water meters sit in each area. Staff log waste and chemicals."],
  [Radio, "Readings", "Each device sends its readings through the day, with the time it was last seen."],
  [ChartIcon, "Dashboard", "Readings become totals, hourly charts and one card per device."],
  [BellRing, "Alerts", "A device that stops sending turns grey. A reading over its limit turns red."],
  [MessageCircle, "PA", "Ask the CSR PA for any figure in your own language. It reads the same data."],
];
const HowItWorks = () => (
  <section className="mb-4 rounded-2xl border border-slate-700 bg-slate-800/50 p-3">
    <div className="mb-2 text-[13px] font-black text-white">How AiOT works</div>
    <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {STEPS.map(([Icon, t, text], i) => (
        <li key={t} className="flex gap-2.5 rounded-xl bg-slate-900/60 p-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300"><Icon size={17} /></span>
          <span className="min-w-0"><span className="block text-[13px] font-bold text-white">{i + 1}. <span>{t}</span></span><span className="block text-[12px] leading-snug text-slate-300">{text}</span></span>
        </li>
      ))}
    </ol>
  </section>
);

const Pill = ({ on, onClick, label, count }) => <button onClick={onClick} aria-pressed={on} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${on ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`}><span>{label}</span> <span className="tabular-nums">{count}</span></button>;
const COLS = "md:grid-cols-[3.5rem,minmax(0,1.5fr),minmax(0,1.2fr),8.5rem,minmax(0,1.4fr),1.25rem]";

const Row = ({ d, onClick }) => (
  <button onClick={onClick} className={`grid w-full grid-cols-[3.5rem,minmax(0,1fr),auto] items-center gap-x-3 gap-y-1 border-b border-slate-200 px-2 py-2 text-left hover:bg-sky-50 ${COLS} ${d.online ? "" : "bg-slate-200"}`}>
    <span className="row-span-2 flex h-12 w-14 items-center justify-center rounded-lg bg-white p-0.5 md:row-span-1"><Pic src={PIC[TYPES[d.type][1]]} className={`h-full ${d.online ? "" : "opacity-60 grayscale"}`} /></span>
    <span className="min-w-0"><span className="block text-[13px] font-bold leading-tight first-letter:uppercase">{d.name}</span><span className="block text-[11px] text-slate-500">{d.place && <><span>{d.place}</span> · </>}<span>{d.id}</span></span></span>
    <span className="hidden text-[12px] text-slate-600 md:block">{TYPES[d.type][0]}</span>
    <span>{d.online ? <Badge tone="green">Online</Badge> : <Badge tone="grey">Disconnected</Badge>}</span>
    <span className="col-span-2 col-start-2 text-[12px] md:col-span-1 md:col-start-auto"><b className="tabular-nums">{d.last.map((x, i) => <React.Fragment key={x}>{i > 0 && " · "}<span>{x}</span></React.Fragment>)}</b> <span className="text-[11px] text-slate-500">{d.at}</span></span>
    <ChevronRight size={16} className="hidden text-slate-400 md:block" />
  </button>
);

const DeviceList = ({ list, missing, note, loading }) => {
  const navigate = useNavigate();
  const [type, setType] = useState(""), [state, setState] = useState("");
  const inType = list.filter((d) => !type || d.type === type), inState = list.filter((d) => !state || (state === "on") === d.online);
  const rows = inType.filter((d) => inState.includes(d));
  // a kind of device that is still loading, or could not be read, is never shown as 0
  const nOf = (n, known = true) => (loading && (!known || !type) ? "…" : !known && missing ? "—" : n);
  const seen = (k) => list.some((d) => d.type === k);
  return (
    <>
      <HowItWorks />
      <Wall>
        <div className="mb-2 flex flex-wrap items-center gap-2"><span className="mr-2 text-[15px] font-black">Connected devices</span>
          <Pill on={!state} onClick={() => setState("")} label="All" count={nOf(inType.length, !type || seen(type))} /><Pill on={state === "on"} onClick={() => setState("on")} label="Online" count={nOf(inType.filter((d) => d.online).length, !type || seen(type))} /><Pill on={state === "off"} onClick={() => setState("off")} label="Disconnected" count={nOf(inType.filter((d) => !d.online).length, !type || seen(type))} /></div>
        <div className="mb-3 flex flex-wrap gap-1.5"><Pill on={!type} onClick={() => setType("")} label="All types" count={loading ? "…" : inState.length} />
          {Object.entries(TYPES).map(([k, [label]]) => <Pill key={k} on={type === k} onClick={() => setType(type === k ? "" : k)} label={label} count={seen(k) ? inState.filter((d) => d.type === k).length : nOf(0, false)} />)}</div>
        {note && <div className="mb-2 text-xs text-amber-700">{note}</div>}
        {missing && !loading && <div className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Some devices could not be read just now, so they are not counted.</div>}
        <div className={`hidden gap-x-3 border-b-2 border-slate-300 px-2 pb-1.5 text-[11px] font-bold text-slate-500 md:grid ${COLS}`}><span /><span>Device</span><span>Type</span><span>Status</span><span>Last reading</span><span /></div>
        <div className="md:max-h-[38rem] md:overflow-y-auto">{rows.map((d) => <Row key={d.id} d={d} onClick={() => navigate(d.to)} />)}</div>
        {!rows.length && <div className="p-3 text-sm text-slate-500">{loading ? "Loading…" : "No devices match."}</div>}
      </Wall>
      <div className="mt-2 text-xs text-slate-400">Switch boards are read by the energy meters, so they are not counted as devices. All readings are simulated.</div>
    </>
  );
};
export default DeviceList;
