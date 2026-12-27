// CSR · Waste › electronic waste (Gamini 2026-12-27: "fabric waste, chemicals and electronic waste are recorded too").
// Sample data: weighed like the other waste, kept in a locked store until a licensed collector takes it.
import React from "react";
import { Printer, Battery, Lightbulb, Monitor, Cable, Truck } from "lucide-react";

const ITEMS = [
  { name: "Old computers", kg: 46, Icon: Monitor, tint: "bg-sky-600" }, { name: "Batteries", kg: 31, Icon: Battery, tint: "bg-rose-600", danger: true },
  { name: "Empty toner", kg: 18, Icon: Printer, tint: "bg-slate-700" }, { name: "Cables and parts", kg: 14, Icon: Cable, tint: "bg-amber-600" },
  { name: "Lamps", kg: 9, Icon: Lightbulb, tint: "bg-orange-600", danger: true },
];
const total = ITEMS.reduce((a, x) => a + x.kg, 0), LIMIT = 150, top = Math.max(...ITEMS.map((x) => x.kg));

export default function Ewaste() {
  return (
    <section className="mt-3 rounded-2xl bg-white p-4 text-slate-900 shadow-sm" aria-label="Electronic waste">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-4">
        <h2 className="text-[18px] font-black">Electronic waste</h2><span className="text-[13px] text-slate-500">Sample data</span>
        <div className="ml-auto flex items-center gap-3"><Truck size={22} className="text-emerald-700" aria-hidden="true" /><span className="text-[14px] font-semibold text-slate-700">The licensed collector comes when the store is full.</span>
          <span className="relative w-36 h-3 rounded-full bg-slate-200 overflow-hidden" aria-hidden="true"><span className="absolute inset-y-0 left-0 bg-emerald-600" style={{ width: `${(total / LIMIT) * 100}%` }} /></span><b className="tabular-nums">{total} / {LIMIT} kg</b></div>
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {ITEMS.map((x) => (
          <div key={x.name} className="rounded-xl bg-slate-50 ring-1 ring-slate-200 p-3.5">
            <div className="flex items-center gap-3"><span className={`w-12 h-12 rounded-xl ${x.tint} text-white flex items-center justify-center shrink-0`}><x.Icon size={24} aria-hidden="true" /></span><div className="text-[24px] font-black tabular-nums leading-none">{x.kg}<span className="text-[13px] font-semibold text-slate-500"> kg</span></div></div>
            <div className="mt-2.5 text-[14px] font-bold">{x.name}</div>
            <div className="mt-2 h-2 rounded-full bg-slate-200"><span className={`block h-2 rounded-full ${x.danger ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${(x.kg / top) * 100}%` }} /></div>
            <div className={`mt-1.5 text-[12.5px] font-semibold ${x.danger ? "text-rose-700" : "text-slate-500"}`}>{x.danger ? "Dangerous, keep apart" : "Can be recycled"}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
