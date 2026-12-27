// Y Shop, AI-native (Gamini 2026-12-27: scan the worker's QR, know who took it and what must come back; suppliers
// update one price list and the order goes straight into approval). Stock comes from y-shop-data.js. The workers,
// the clinic shelf and the supplier prices are sample data: everything here stays on this screen.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScanLine, Pill, Bandage, Scissors, Printer, Droplet, Shirt, Pin, Check, RotateCcw, ArrowRight, Truck, HeartPulse } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AgentHero, AgentFindings, AgentSheet, Facts } from "../components/AgentDesk";
import { lowStockProducts, healthyStockProducts } from "./y-shop-data";

const now = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(11, 16);
// back: what must come back before the next one is given
const EXTRA = [
  { id: "f1", shelf: "factory", name: "Sewing needles", Icon: Pin, tint: "bg-slate-600", inStock: 6, min: 20, max: 60, unit: "pack", back: "Old needle", market: true },
  { id: "f2", shelf: "factory", name: "Thread scissors", Icon: Scissors, tint: "bg-indigo-600", inStock: 34, min: 15, max: 50, unit: "pcs", back: "Old scissors" },
  { id: "f3", shelf: "factory", name: "Machine oil", Icon: Droplet, tint: "bg-amber-600", inStock: 18, min: 10, max: 40, unit: "bottle", back: "Empty bottle" },
  { id: "f4", shelf: "factory", name: "Printer toner", Icon: Printer, tint: "bg-slate-800", inStock: 7, min: 4, max: 12, unit: "pcs", back: "Empty toner" },
  { id: "f5", shelf: "factory", name: "Uniform", Icon: Shirt, tint: "bg-sky-600", inStock: 85, min: 40, max: 150, unit: "pcs" },
  { id: "c1", shelf: "clinic", name: "Masks", Icon: HeartPulse, tint: "bg-teal-600", inStock: 140, min: 200, max: 1000, unit: "pcs" },
  { id: "c2", shelf: "clinic", name: "Headache tablets", Icon: Pill, tint: "bg-rose-600", inStock: 220, min: 100, max: 400, unit: "pcs" },
  { id: "c3", shelf: "clinic", name: "Bandages", Icon: Bandage, tint: "bg-orange-600", inStock: 64, min: 50, max: 200, unit: "pcs" },
  { id: "c4", shelf: "clinic", name: "Stomach medicine", Icon: Pill, tint: "bg-emerald-600", inStock: 90, min: 40, max: 160, unit: "pcs" },
];
const WORKERS = [
  { no: "W-1042", name: "Sok Dara", job: "Mechanic", holds: ["f3"] },
  { no: "W-2210", name: "Chan Sreymom", job: "Sewing Operator", holds: ["f2"] },
  { no: "W-0317", name: "Heng Vichea", job: "Admin Officer", holds: [] },
];
const OFFERS = [
  { id: "a", name: "Needle supplier A", price: 4.2, days: 5 },
  { id: "b", name: "Needle supplier B", price: 3.6, days: 2, best: true },
  { id: "c", name: "Needle supplier C", price: 3.9, days: 1 },
];
const OFFICE = [...lowStockProducts, ...healthyStockProducts].map((p, i) => ({ ...p, id: `o${i}`, shelf: "office", low: i < lowStockProducts.length }));
const START = [...OFFICE, ...EXTRA.map((x) => ({ ...x, low: x.inStock < x.min }))];
const byId = (id) => EXTRA.find((x) => x.id === id);
const SHELVES = [["factory", "Factory"], ["clinic", "Clinic"], ["office", "Office"]];

const Face = ({ p, size = "w-16 h-16" }) => p.Icon
  ? <span className={`${size} ${p.tint} rounded-2xl flex items-center justify-center text-white shrink-0`}><p.Icon size={30} aria-hidden="true" /></span>
  : <img src={p.image} alt="" className={`${size} rounded-2xl object-cover ring-1 ring-slate-200 bg-white shrink-0`} />;

const Steps = ({ at }) => (
  <ol className="mt-5 grid grid-cols-4 gap-2">
    {["Supplier price", "Purchase request", "Manager", "Accounting"].map((s, i) => (
      <li key={s} className="text-center"><span className={`mx-auto w-9 h-9 rounded-full flex items-center justify-center text-[14px] font-black ${i < at ? "bg-emerald-600 text-white" : i === at ? "bg-orange-600 text-white" : "bg-slate-200 text-slate-600"}`}>{i < at ? <Check size={18} aria-hidden="true" /> : i + 1}</span><span className="block mt-1.5 text-[13px] font-semibold text-slate-700">{s}</span></li>
    ))}
  </ol>
);

export default function ShopDesk() {
  const navigate = useNavigate();
  const [stock, setStock] = useState(START), [shelf, setShelf] = useState("factory");
  const [holds, setHolds] = useState(() => Object.fromEntries(WORKERS.map((w) => [w.no, w.holds])));
  const [scan, setScan] = useState(false), [w, setW] = useState(null), [given, setGiven] = useState([]);
  const [market, setMarket] = useState(false), [offer, setOffer] = useState(null), [sent, setSent] = useState(false);
  const [open, setOpen] = useState(null);

  const low = stock.filter((x) => x.low);
  const out = WORKERS.flatMap((x) => holds[x.no].map((id) => ({ w: x, p: byId(id) })));
  const clinic = stock.filter((x) => x.shelf === "clinic");
  const openMarket = () => { setOpen(null); setOffer(null); setSent(false); setMarket(true); };
  const openWorker = (x) => { setGiven([]); setW(x); setScan(true); };
  const bring = (id) => setHolds((h) => ({ ...h, [w.no]: h[w.no].filter((x) => x !== id) }));
  const give = (p) => {
    setStock((s) => s.map((x) => (x.id === p.id ? { ...x, inStock: x.inStock - 1, low: x.inStock - 1 < x.min } : x)));
    if (p.back) setHolds((h) => ({ ...h, [w.no]: [...h[w.no], p.id] }));
    setGiven((g) => [...g, { ...p, at: now() }]);
  };
  const rec = (p) => ({ id: p.id, label: p.name, value: p.inStock });
  const item = open && stock.find((x) => x.id === open);

  return (
    <div className="space-y-5 mb-6">
      <AgentHero agent="Admin agent" checked={stock.length} checkedLabel="items checked." need={low.length + out.length} needLabel="need you."
        stats={[{ value: low.length, label: "Below minimum" }, { value: out.length, label: "Must come back" }]}
        action={<button onClick={() => { setW(null); setScan(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-700 hover:bg-orange-600 px-4 py-3 text-[14px] font-bold"><ScanLine size={18} aria-hidden="true" /><span>Scan a worker</span></button>} />
      <AgentFindings bot="admin-bot" onOpen={(id) => (String(id).startsWith("W-") ? openWorker(WORKERS.find((x) => x.no === id)) : setOpen(id))} findings={[
        { key: "low", tone: "red", title: "Buy these now", value: low.length, why: "Below the minimum. Suppliers keep their prices up to date here, so you can order at once.", records: [...low].sort((a, b) => (b.market ? 1 : 0) - (a.market ? 1 : 0)).map(rec), action: "Compare suppliers", run: openMarket },
        out.length > 0 && { key: "back", tone: "amber", title: "Must come back", value: out.length, why: "The next one is given only when the old one, or the empty one, comes back.", records: out.map((x) => ({ id: x.w.no, label: x.w.name, value: "" })), action: "Remind them", ask: `Write a short, polite reminder to ${out.map((x) => `${x.w.name} (${x.p.back.toLowerCase()})`).join(" and ")} to bring it back to the Y Shop.` },
        { key: "clinic", tone: "blue", title: "Medicine and masks", value: clinic.length, why: "The nurse gives them with the same scan, so nobody writes in a book.", records: clinic.map(rec), action: "Open the clinic shelf", run: () => setShelf("clinic") },
      ]} />

      <section className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center gap-3 mb-4"><h2 className="text-[17px] font-black text-slate-900">The shelf now</h2>
          <div className="ml-auto flex gap-2">{SHELVES.map(([k, l]) => <button key={k} onClick={() => setShelf(k)} aria-pressed={shelf === k} className={`rounded-lg px-3 py-1.5 text-[13.5px] font-bold ${shelf === k ? "bg-orange-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{l}</button>)}</div>
        </div>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {stock.filter((x) => x.shelf === shelf).map((p) => (
            <button key={p.id} onClick={() => setOpen(p.id)} className="text-left rounded-xl bg-slate-50 ring-1 ring-slate-200 hover:ring-slate-400 p-3.5">
              <div className="flex items-center gap-3"><Face p={p} size="w-14 h-14" /><div className="min-w-0"><div className="text-[24px] leading-none font-black text-slate-900 tabular-nums">{p.inStock}</div><div className="text-[12.5px] text-slate-500">{p.unit}</div></div></div>
              <div className="mt-2.5 text-[14px] font-bold text-slate-800 truncate">{p.name}</div>
              <div className="relative mt-2 h-2 rounded-full bg-slate-200"><span className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ${p.low ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${Math.max(4, Math.min(100, (p.inStock / p.max) * 100))}%` }} /><span className="absolute -inset-y-1 w-0.5 bg-slate-500" style={{ left: `${Math.min(100, (p.min / p.max) * 100)}%` }} aria-hidden="true" /></div>
            </button>
          ))}
        </div>
      </section>

      {item && <AgentSheet title={item.name} sub={item.low ? "Below minimum" : "Enough in stock"} value={item.inStock} onClose={() => setOpen(null)}>
        <div className="mt-4 flex gap-6 items-start"><Face p={item} size="w-24 h-24" /><Facts rows={[["Minimum", item.min], ["Maximum", item.max], ["Unit", item.unit], ["Must come back", item.back]]} /></div>
        {item.low && <button onClick={openMarket} className="mt-6 w-full rounded-xl bg-orange-700 hover:bg-orange-600 text-white font-bold text-[15px] py-3">Compare suppliers</button>}
      </AgentSheet>}

      {scan && <AgentSheet title={w ? w.name : "Scan a worker"} sub={w ? <><span>{w.job}</span> <span>{w.no}</span></> : "Point the phone at the QR code on the worker's card."} value="" onClose={() => setScan(false)}>
        {!w ? <>
          <div className="mt-5 grid grid-cols-3 gap-3">{WORKERS.map((x) => <button key={x.no} onClick={() => openWorker(x)} className="rounded-xl ring-1 ring-slate-300 hover:ring-orange-500 p-4 text-center"><span className="inline-block bg-white p-2 rounded-lg"><QRCodeSVG value={x.no} size={96} level="M" /></span><div className="mt-2 text-[14px] font-bold text-slate-800">{x.name}</div><div className="text-[12.5px] text-slate-500">{x.job}</div></button>)}</div>
          <p className="mt-4 text-[13px] text-slate-500">Sample workers. Tap a code to scan it.</p>
        </> : <>
          {holds[w.no].length > 0 && <div className="mt-5 rounded-xl bg-amber-50 ring-1 ring-amber-200 p-4"><div className="text-[14px] font-black text-amber-900">Must come back</div>
            {holds[w.no].map((id, i) => <div key={id + i} className="mt-2 flex items-center gap-3"><Face p={byId(id)} size="w-10 h-10" /><span className="text-[14.5px] font-bold text-amber-900 flex-1">{byId(id).back}</span><button onClick={() => bring(id)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[13.5px] font-bold px-3 py-2"><RotateCcw size={15} aria-hidden="true" /><span>It is back</span></button></div>)}</div>}
          <div className="mt-5 text-[14px] font-black text-slate-800">Give an item</div>
          <div className="mt-2 grid grid-cols-3 gap-2.5">{stock.filter((x) => x.Icon).map((p) => { const wait = holds[w.no].includes(p.id); return (
            <button key={p.id} disabled={wait} onClick={() => give(p)} className={`rounded-xl ring-1 p-2.5 flex items-center gap-2.5 text-left ${wait ? "ring-slate-200 opacity-50 cursor-not-allowed" : "ring-slate-300 hover:ring-orange-500"}`}><Face p={p} size="w-10 h-10" /><span className="min-w-0"><span className="block text-[13.5px] font-bold text-slate-800 leading-tight">{p.name}</span>{p.back && <span className="block text-[12px] text-slate-500 leading-tight">{p.back}</span>}</span></button>); })}</div>
          {given.length > 0 && <ul className="mt-4 rounded-xl bg-emerald-50 ring-1 ring-emerald-200 p-3 space-y-1.5" aria-live="polite">{given.map((g, i) => <li key={i} className="flex items-center gap-2 text-[14px] text-emerald-900"><Check size={16} aria-hidden="true" /><b>{g.name}</b><span>given at</span><span className="tabular-nums font-bold">{g.at}</span></li>)}</ul>}
        </>}
      </AgentSheet>}

      {market && <AgentSheet title="Factory Supply Market" sub="Sewing needles, 50 packs" value="" onClose={() => setMarket(false)}>
        {!sent ? <>
          <div className="mt-5 space-y-2.5">{OFFERS.map((o) => (
            <button key={o.id} onClick={() => setOffer(o)} aria-pressed={offer?.id === o.id} className={`w-full rounded-xl p-4 flex items-center gap-4 text-left ring-2 ${offer?.id === o.id ? "ring-orange-500 bg-orange-50" : "ring-slate-200 hover:ring-slate-400"}`}>
              <span className="w-12 h-12 rounded-xl bg-slate-700 text-white flex items-center justify-center shrink-0"><Truck size={24} aria-hidden="true" /></span>
              <span className="flex-1 min-w-0"><span className="block text-[15px] font-black text-slate-900">{o.name}</span><span className="block text-[13px] text-slate-500"><span>Days to arrive</span> <b className="tabular-nums">{o.days}</b></span></span>
              {o.best && <span className="rounded-full bg-emerald-600 text-white text-[12.5px] font-bold px-3 py-1">Lowest price</span>}
              <span className="text-right"><span className="block text-[22px] font-black text-slate-900 tabular-nums">${o.price.toFixed(2)}</span><span className="block text-[12.5px] text-slate-500 tabular-nums">${(o.price * 50).toFixed(0)}</span></span>
            </button>))}</div>
          <button disabled={!offer} onClick={() => setSent(true)} className="mt-5 w-full rounded-xl bg-orange-700 hover:bg-orange-600 disabled:bg-slate-300 disabled:text-slate-600 text-white font-bold text-[15px] py-3">Send for approval</button>
        </> : <>
          <div className="mt-5 rounded-xl bg-emerald-50 ring-1 ring-emerald-200 p-4 flex items-center gap-4"><span className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"><Check size={26} aria-hidden="true" /></span><div className="flex-1"><div className="text-[16px] font-black text-emerald-900">Waiting for the manager</div><div className="text-[14px] text-emerald-900">{offer.name}</div></div><div className="text-[24px] font-black text-emerald-900 tabular-nums">${(offer.price * 50).toFixed(0)}</div></div>
          <Steps at={2} />
          <button onClick={() => navigate("/dashboard/show-list-request")} className="mt-6 w-full rounded-xl bg-orange-700 hover:bg-orange-600 text-white font-bold text-[15px] py-3 inline-flex items-center justify-center gap-2"><span>See all purchase requests</span><ArrowRight size={17} aria-hidden="true" /></button>
        </>}
        <p className="mt-4 text-[13px] text-slate-500">Sample suppliers and prices. Nothing is sent from this demo.</p>
      </AgentSheet>}
    </div>
  );
}
