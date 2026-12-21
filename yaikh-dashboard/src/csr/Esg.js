// CSR · ESG — one tile for the five environment modules (Gamini 2026-12-21: "combine water, air, energy,
// chemical … to one function, ESG"). The overview strip carries one card per area (its two key figures from
// the same simulated-factory views the detail screens use); the tabs below open each area: its figures line
// plus the sub-pages that used to sit behind its own tile (Energy meters / solar / switch boards / sources,
// Air sensors / switches / quality, Water in / out / by area, Waste daily / boiler), and the chemical
// inventory + audit history inline. Old routes (submenu/energy|air|waste|water|chemical, /water, /chemical)
// redirect here with the tab open, so deep links, the CSR PA and Big Brain still land on the right area.
import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Zap, Wind, Droplets, Trash2, FlaskConical, Gauge, Sun, Activity, Power, Flame, Thermometer, ToggleRight, ArrowDownToLine, ArrowUpFromLine, MapPin, ChevronRight } from "lucide-react";
import { useView, num, Summary, Tabs, Screen } from "./csr";
import { ENERGY_CARDS, AIR_CARDS, WASTE_CARDS } from "../data/csrCards";
import { Inventory, History } from "./Chemical";

const AREAS = [
  { k: "energy", label: "Energy", Icon: Zap, tone: "from-amber-400 to-orange-500", view: "energy-source", figs: ["Month to date kWh", "Solar share"] },
  { k: "air", label: "Air", Icon: Wind, tone: "from-sky-400 to-cyan-500", view: "air-sensors", figs: ["Online", "Zones over a limit"] },
  { k: "water", label: "Water", Icon: Droplets, tone: "from-blue-500 to-indigo-500", view: "water-meters", figs: ["Intake m³ (in)", "Discharge m³"] },
  { k: "waste", label: "Waste", Icon: Trash2, tone: "from-emerald-400 to-green-600", view: "waste-daily", figs: ["Total kg", "Average kg a day"] },
  { k: "chemical", label: "Chemical", Icon: FlaskConical, tone: "from-fuchsia-500 to-purple-600", view: "chemical", figs: ["Chemicals", "Eco-passport missing"] },
];
const ICON = { GaugeCircle: Gauge, Sun, Activity, Power, Trash2, Flame, Thermometer, ToggleRight, Wind };
const WATER_CARDS = [
  { title: "Water In", Icon: ArrowDownToLine, action: "/dashboard/water/in" },
  { title: "Water Out", Icon: ArrowUpFromLine, action: "/dashboard/water/out" },
  { title: "Water by area", Icon: MapPin, action: "/dashboard/esg/water-areas" },
];
const CARDS = {
  energy: ENERGY_CARDS.map((c) => ({ title: c.title, Icon: ICON[c.icon] || Zap, action: c.action })),
  air: AIR_CARDS.map((c) => ({ title: c.title, Icon: ICON[c.icon] || Wind, action: c.action })),
  water: WATER_CARDS,
  waste: WASTE_CARDS.map((c) => ({ title: c.title === "Waste" ? "Waste by day" : c.title, Icon: ICON[c.icon] || Trash2, action: c.action })),
};
const fig = (summary, label) => (summary || []).find((x) => x.label === label);

const AreaCard = ({ a, on, onPick }) => {
  const { d, loading } = useView({ view: a.view });
  return (
    <button onClick={onPick} className={`text-left rounded-2xl bg-white text-slate-900 p-3 shadow-sm border-2 transition ${on ? "border-sky-400 ring-2 ring-sky-300/50" : "border-transparent hover:border-sky-200"}`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${a.tone} text-white`}><a.Icon size={17} /></span>
        <span className="font-black text-[15px]">{a.label}</span>
      </div>
      {a.figs.map((l) => { const x = fig(d.summary, l); return (
        <div key={l} className="flex items-baseline justify-between gap-2 text-[12px]"><span className="text-slate-500 truncate">{l}</span><b className="tabular-nums text-slate-900">{loading ? "…" : x ? num(x.value) : "—"}</b></div>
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
      <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
        {(CARDS[a.k] || []).map((c) => (
          <button key={c.title} onClick={() => navigate(c.action)} className="group flex items-center gap-3 rounded-2xl bg-white text-slate-900 p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition text-left">
            <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${a.tone} text-white`}><c.Icon size={22} /></span>
            <span className="font-bold text-[14px] leading-tight flex-1">{c.title}</span>
            <ChevronRight size={16} className="text-slate-400 group-hover:text-sky-500" />
          </button>
        ))}
      </div>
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
    <Screen onBack={onBack} heading="ESG" sub="Environment · Social · Governance — energy, air, water, waste and chemicals in one place. Figures come from the simulated factory's meters, sensors and stores.">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 mb-3">
        <span className="text-2xl font-black text-white tracking-tight">ESG</span>
        <span className="text-[12px] text-slate-400">Environment · Social · Governance — Energy · Air · Water · Waste · Chemical</span>
      </div>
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
