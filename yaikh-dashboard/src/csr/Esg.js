// CSR · Sustainability/ESG (Gamini 2026-12-23: "change name Sustainability/ESG and put name AiOT in card with icon") —
// one tile for the environment modules. One card per area with its picture and two key figures, and first the AiOT card:
// the connected devices of energy, air and water, how they work and one list of them (DeviceList.js). The tabs below
// open each area: its figures line plus the sub-pages as tiles, and the chemical inventory + audit history inline.
// Every view is read once here and shared by the cards, the tabs and the device list, so the counts agree. The route
// stays /dashboard/esg; old routes (submenu/energy|air|waste|water|chemical, /water, /chemical) land on their tab.
import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Zap, Wind, Droplets, Trash2, FlaskConical, Gauge, Sun, Activity, Power, Flame, Thermometer, ToggleRight, Recycle, Radio, Cpu } from "lucide-react";
import { useView, num, Summary, Tabs, Screen } from "./csr";
import { PIC, Pic, Wall, PhotoCredits } from "./aiot";
import { ENERGY_CARDS, AIR_CARDS, WASTE_CARDS } from "../data/csrCards";
import { Inventory, History } from "./Chemical";
import { useChemicals } from "./chemicalFacts";
import { devicesOf, DEVICE_VIEWS } from "./devices";
import DeviceList from "./DeviceList";
import Ewaste from "./Ewaste";

const AREAS = [
  { k: "aiot", label: "AiOT", Icon: Cpu, pic: PIC.hub, figs: ["Online", "Disconnected"] },
  { k: "energy", label: "Energy", Icon: Zap, pic: PIC.meter, tone: "from-amber-400 to-orange-500", view: "energy-source", figs: ["Month to date kWh", "Solar share"] },
  { k: "air", label: "Air", Icon: Wind, pic: PIC.monitor, tone: "from-sky-400 to-cyan-500", view: "air-sensors", figs: ["Online", "Zones over a limit"] },
  { k: "water", label: "Water", Icon: Droplets, pic: PIC.tap, tone: "from-blue-500 to-indigo-500", view: "water-meters", figs: ["Intake m³ (in)", "Discharge m³"] },
  { k: "waste", label: "Waste", Icon: Trash2, pic: PIC.waste, tone: "from-emerald-400 to-green-600", view: "waste-daily", figs: ["Total kg", "Average kg a day"] },
  { k: "chemical", label: "Chemical", Icon: FlaskConical, pic: PIC.chemical, tone: "from-fuchsia-500 to-purple-600", view: "chemical", figs: ["Expired", "Expiring in 30 days"] },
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
const fig = (summary, label) => (summary || []).find((x) => x.label === label);

const AreaCard = ({ a, d, loading, on, onPick }) => {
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

const AreaBody = ({ a, d }) => {
  const navigate = useNavigate();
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
      {a.k === "waste" && <Ewaste />}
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

// every view of the page, once each
const useViews = () => ({
  "energy-meters": useView({ view: "energy-meters" }), "energy-source": useView({ view: "energy-source" }),
  "air-sensors": useView({ view: "air-sensors" }), "air-switches": useView({ view: "air-switches" }),
  "water-meters": useView({ view: "water-meters" }), "water-quality": useView({ view: "water-quality" }), "water-tanks": useView({ view: "water-tanks" }),
  "waste-daily": useView({ view: "waste-daily" }), chemical: useChemicals(),
});

const Esg = ({ onBack }) => {
  const [sp, setSp] = useSearchParams();
  const tab = AREAS.some((a) => a.k === sp.get("tab")) ? sp.get("tab") : "aiot";
  const pick = (k) => setSp({ tab: k }, { replace: true });
  const area = AREAS.find((a) => a.k === tab);
  const V = useViews();
  const got = Object.fromEntries(DEVICE_VIEWS.map((k) => [k, V[k].d])), missing = DEVICE_VIEWS.some((k) => !V[k].d.rows);
  const waiting = DEVICE_VIEWS.some((k) => V[k].loading && !V[k].d.rows), list = devicesOf(got);
  const on = list.filter((x) => x.online).length;
  // a part of the devices is not the answer: the card shows its counts only when every view was read
  const devices = { summary: missing ? [] : [{ label: "Online", value: on }, { label: "Disconnected", value: list.length - on }] };
  return (
    <Screen onBack={onBack} heading="Sustainability/ESG" sub="Energy, air, water, waste and chemicals in one place. Figures come from the simulated factory's meters, sensors and stores.">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 mb-3">
        <span className="text-2xl font-black text-white tracking-tight">Sustainability/ESG</span>
        <span className="text-[12px] text-slate-400">Energy, air, water, waste and chemicals in one place</span>
      </div>
      <div className="grid gap-3 mb-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {AREAS.map((a) => <AreaCard key={a.k} a={a} d={a.view ? V[a.view].d : devices} loading={a.view ? V[a.view].loading && !V[a.view].d.rows : waiting} on={a.k === tab} onPick={() => pick(a.k)} />)}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mb-3 border-b border-slate-700 pb-2">
        {AREAS.map((a) => (
          <button key={a.k} onClick={() => pick(a.k)} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${a.k === tab ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
            <a.Icon size={14} />{a.label}
          </button>
        ))}
      </div>
      {tab === "aiot" ? <DeviceList list={list} missing={missing} loading={waiting} note={DEVICE_VIEWS.map((k) => V[k].d.rows && V[k].error).find(Boolean)} /> : <AreaBody key={area.k} a={area} d={V[area.view].d} />}
      <PhotoCredits />
    </Screen>
  );
};

export default Esg;
