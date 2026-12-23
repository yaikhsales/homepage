// CSR · AiOT (was "ESG" until 2026-12-23, Gamini: "change name AiOT and detail it work … put the real device") —
// one tile for the five environment modules. How it works strip on top, then one card per area with the picture
// of its device and its two key figures (from the same simulated-factory views the detail screens use); the tabs
// below open each area: its figures line plus the sub-pages as device tiles, and the chemical inventory + audit
// history inline. The route stays /dashboard/esg; old routes (submenu/energy|air|waste|water|chemical, /water,
// /chemical) redirect here with the tab open, so deep links, the CSR PA and Big Brain still land on the right area.
import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Zap, Wind, Droplets, Trash2, FlaskConical, Gauge, Sun, Activity, Power, Flame, Thermometer, ToggleRight, Recycle, Radio, LineChart as ChartIcon, BellRing, MessageCircle, Cpu } from "lucide-react";
import { useView, num, Summary, Tabs, Screen } from "./csr";
import { PIC, Pic, Wall } from "./aiot";
import { ENERGY_CARDS, AIR_CARDS, WASTE_CARDS } from "../data/csrCards";
import { Inventory, History } from "./Chemical";

const AREAS = [
  { k: "energy", label: "Energy", Icon: Zap, pic: PIC.meter, tone: "from-amber-400 to-orange-500", view: "energy-source", figs: ["Month to date kWh", "Solar share"] },
  { k: "air", label: "Air", Icon: Wind, pic: PIC.monitor, tone: "from-sky-400 to-cyan-500", view: "air-sensors", figs: ["Online", "Zones over a limit"] },
  { k: "water", label: "Water", Icon: Droplets, pic: PIC.tap, tone: "from-blue-500 to-indigo-500", view: "water-meters", figs: ["Intake m³ (in)", "Discharge m³"] },
  { k: "waste", label: "Waste", Icon: Trash2, pic: PIC.waste, tone: "from-emerald-400 to-green-600", view: "waste-daily", figs: ["Total kg", "Average kg a day"] },
  { k: "chemical", label: "Chemical", Icon: FlaskConical, pic: PIC.flasks, tone: "from-fuchsia-500 to-purple-600", view: "chemical", figs: ["Chemicals", "Eco-passport missing"] },
];
const ICON = { GaugeCircle: Gauge, Sun, Activity, Power, Trash2, Flame, Thermometer, ToggleRight, Wind };
const PICS = { "Temperature Humidity Sensor": PIC.monitor, "Switch (Fan & Pump)": PIC.switch, "Air Quality Detector": PIC.monitor, Waste: PIC.waste, Boiler: PIC.boiler };
const tile = (c, pic) => ({ title: c.title === "Waste" ? "Waste by day" : c.title, Icon: ICON[c.icon] || Zap, action: c.action, pic: PICS[c.title] || pic });
const CARDS = {
  energy: ENERGY_CARDS.map((c) => tile(c, PIC.meter)),
  air: AIR_CARDS.map((c) => tile(c, PIC.monitor)),
  water: [
    { title: "Water", Icon: Droplets, action: "/dashboard/water/overview", pic: PIC.water },
    { title: "Wastewater", Icon: Recycle, action: "/dashboard/water/wastewater", pic: PIC.plant },
    { title: "Water quality sensors", Icon: Radio, action: "/dashboard/water/quality", pic: PIC.probe },
  ],
  waste: WASTE_CARDS.map((c) => tile(c, PIC.waste)),
};
const STEPS = [
  [Cpu, "Devices on site", "Energy meters, air sensors, switches and water meters sit in each area. Staff log waste and chemicals."],
  [Radio, "Readings", "Each device sends its readings through the day, with the time it was last seen."],
  [ChartIcon, "Dashboard", "Readings become totals, hourly charts and one card per device."],
  [BellRing, "Alerts", "A device that stops sending turns grey. A reading over its limit turns red."],
  [MessageCircle, "PA", "Ask the CSR PA for any figure in your own language. It reads the same data."],
];
const fig = (summary, label) => (summary || []).find((x) => x.label === label);

const HowItWorks = () => (
  <section className="mb-4 rounded-2xl border border-slate-700 bg-slate-800/50 p-3">
    <div className="mb-2 text-[13px] font-black text-white">How it works</div>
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

const AreaCard = ({ a, on, onPick }) => {
  const { d, loading } = useView({ view: a.view });
  return (
    <button onClick={onPick} aria-pressed={on} className={`flex flex-col rounded-2xl bg-white p-3 text-slate-900 shadow-sm border-2 transition ${on ? "border-sky-400 ring-2 ring-sky-300/50" : "border-transparent hover:border-sky-200"}`}>
      <span className="flex h-24 w-full items-center justify-center md:h-28"><Pic src={a.pic} className="h-full" /></span>
      <span className="mt-2 mb-1.5 w-full text-center font-black text-[15px]">{a.label}</span>
      {a.figs.map((l) => { const x = fig(d.summary, l); return (
        <span key={l} className="flex w-full items-baseline justify-between gap-2 text-left text-[12px]"><span className="text-slate-500">{l}</span><b className="tabular-nums text-slate-900">{loading ? "…" : x ? num(x.value) : "—"}</b></span>
      ); })}
    </button>
  );
};

const AreaBody = ({ a }) => {
  const navigate = useNavigate();
  const { d } = useView({ view: a.view });
  if (a.k === "chemical") return <ChemicalBody />;
  return (
    <>
      <div className="mb-3"><Summary items={d.summary} info={d.subtitle} /></div>
      <Wall>
        <div className={`grid gap-3 grid-cols-2 ${(CARDS[a.k] || []).length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {(CARDS[a.k] || []).map((c) => (
            <button key={c.title} onClick={() => navigate(c.action)} className="group relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition">
              <span className={`absolute left-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${a.tone} text-white`}><c.Icon size={15} /></span>
              <span className="flex h-24 w-full items-center justify-center md:h-32"><Pic src={c.pic} className="h-full" /></span>
              <span className="mt-2 text-center text-[13px] font-bold leading-tight group-hover:text-sky-700 md:text-[14px]">{c.title}</span>
            </button>
          ))}
        </div>
      </Wall>
    </>
  );
};

const ChemicalBody = () => {
  const [tab, setTab] = React.useState("inventory");
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-3"><Tabs tabs={[["inventory", "Inventory"], ["history", "Audit history — add stock / issues"]]} value={tab} onChange={setTab} /></div>
      {tab === "inventory" ? <Inventory /> : <History />}
    </>
  );
};

const Esg = ({ onBack }) => {
  const [sp, setSp] = useSearchParams();
  const tab = AREAS.some((a) => a.k === sp.get("tab")) ? sp.get("tab") : "energy";
  const pick = (k) => setSp({ tab: k }, { replace: true });
  const area = AREAS.find((a) => a.k === tab);
  return (
    <Screen onBack={onBack} heading="AiOT" sub="Smart devices for energy, air, water, waste and chemicals in one place. Figures come from the simulated factory's meters, sensors and stores.">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 mb-3">
        <span className="text-2xl font-black text-white tracking-tight">AiOT</span>
        <span className="text-[12px] text-slate-400">Smart devices for energy, air, water, waste and chemicals</span>
      </div>
      <HowItWorks />
      <div className="grid gap-3 mb-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {AREAS.map((a) => <AreaCard key={a.k} a={a} on={a.k === tab} onPick={() => pick(a.k)} />)}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mb-3 border-b border-slate-700 pb-2">
        {AREAS.map((a) => (
          <button key={a.k} onClick={() => pick(a.k)} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${a.k === tab ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
            <a.Icon size={14} />{a.label}
          </button>
        ))}
      </div>
      <AreaBody key={area.k} a={area} />
    </Screen>
  );
};

export default Esg;
