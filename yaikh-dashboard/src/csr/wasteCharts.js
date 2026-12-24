// CSR · Waste — the white chart cards of "Waste by day" (Gamini 2026-12-24, after the factory's own "All Waste
// Categories" screen): a horizontal bar per waste type with a linear / logarithmic scale and a row size, a pie with
// each type's share, and the kg per day columns. A type keeps its colour in every chart and under every filter.
import React, { useState } from "react";
import { BarChart3, PieChart, CalendarDays } from "lucide-react";
import { num } from "./csr";

// slot order checked for colour-blind readers in the order the bars stand; names and figures are always written out too
const HUE = [[/fabric/i, "#257de0"], [/carton|paper/i, "#f47230"], [/canteen|food/i, "#00b894"], [/plastic/i, "#f2a600"], [/sludge/i, "#ee7fac"], [/thread|dust/i, "#008a17"], [/hazard/i, "#6a4ce2"]];
export const hueOf = (name) => (HUE.find(([re]) => re.test(name)) || [0, "#64748b"])[1];
const DIRECT = "#257de0", GENERAL = "#f2a600";
const pct = (v, t) => { const p = t ? (v / t) * 100 : 0; return p > 0 && p < 0.1 ? "<0.1%" : p.toFixed(1) + "%"; };

const Card = ({ icon: Icon, title, right, children, className = "" }) => (
  <section className={`flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-sm md:p-4 ${className}`}>
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-purple-100 text-purple-700"><Icon size={18} /></span><h3 className="text-[15px] font-bold">{title}</h3>{right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}</div>
    {children}
  </section>
);
const Toggle = ({ label, value, onChange, options }) => (
  <div role="group" aria-label={label} className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11.5px] font-semibold"><span className="px-1.5 text-slate-500">{label}</span>
    {options.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`rounded-md px-2 py-0.5 ${value === k ? "bg-white text-purple-700 shadow-sm" : "text-slate-700 hover:bg-white/60"}`}>{l}</button>)}</div>
);
const Tip = ({ children, style }) => <div role="status" className="pointer-events-none absolute z-20 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11.5px] leading-snug text-white shadow-lg" style={style}>{children}</div>;
/** Round steps from 0 to just above the highest value. */
const steps = (hi, n = 5) => { const raw = Math.max(1, hi) / n, p = 10 ** Math.floor(Math.log10(raw)); const s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw); const out = [0]; while (out[out.length - 1] < hi) out.push(+(out[out.length - 1] + s).toFixed(6)); return out; };
const shortNum = (v) => (v >= 1000 ? num(v / 1000, 1) + "k" : num(v));

/** rows: [{ name, kg }] biggest first. */
export const WasteBars = ({ rows, from, to, picked, onPick, empty }) => {
  const [scale, setScale] = useState("log"); const [size, setSize] = useState("auto"); const [hot, setHot] = useState("");
  const total = rows.reduce((a, r) => a + r.kg, 0); const hi = Math.max(1, ...rows.map((r) => r.kg)); const log = scale === "log";
  const top = log ? Math.max(1, Math.ceil(Math.log10(hi))) : steps(hi).slice(-1)[0];
  const at = (v) => (log ? (v <= 1 ? 0 : (Math.log10(v) / top) * 100) : (v / top) * 100);
  const ticks = log ? Array.from({ length: top + 1 }, (_, i) => 10 ** i) : steps(hi);
  const minor = log ? ticks.slice(0, -1).flatMap((t) => [2, 3, 4, 5, 6, 7, 8, 9].map((k) => k * t)) : [];
  const h = { auto: "flex-1 min-h-[32px] max-h-[56px]", compact: "h-[26px]", medium: "h-[40px]", tall: "h-[56px]" }[size];
  const cols = "grid grid-cols-[minmax(92px,30%)_1fr] sm:grid-cols-[minmax(130px,210px)_1fr] gap-x-2";
  return (
    <Card icon={BarChart3} title="All waste categories" right={<>
      <Toggle label="Scale" value={scale} onChange={setScale} options={[["linear", "Linear"], ["log", "Logarithmic"]]} />
      <Toggle label="Size" value={size} onChange={setSize} options={[["auto", "Auto"], ["compact", "Compact"], ["medium", "Medium"], ["tall", "Tall"]]} />
      {from && <span className="text-[11.5px] text-slate-500 tabular-nums" data-no-i18n>{from} → {to}</span>}</>}>
      {!rows.length ? <div className="p-2 text-sm text-slate-500">{empty}</div> : <>
        <div className="relative flex flex-1 flex-col">
          <div aria-hidden className={`pointer-events-none absolute inset-0 ${cols}`}><span /><div className="relative mr-[62px] border-l border-slate-300">{minor.map((t) => <i key={t} className="absolute inset-y-0 w-px bg-slate-100" style={{ left: at(t) + "%" }} />)}{ticks.slice(1).map((t) => <i key={t} className="absolute inset-y-0 w-px bg-slate-200" style={{ left: at(t) + "%" }} />)}</div></div>
          {rows.map((r) => { const dim = picked && picked !== r.name; return (
            <button key={r.name} type="button" aria-pressed={picked === r.name} onClick={() => onPick(r.name)} onMouseEnter={() => setHot(r.name)} onMouseLeave={() => setHot("")} onFocus={() => setHot(r.name)} onBlur={() => setHot("")} className={`relative w-full items-center border-b border-slate-100 text-left transition-opacity ${cols} ${h} ${dim ? "opacity-35" : ""}`}>
              <span className="text-right text-[12px] leading-tight text-slate-700 first-letter:uppercase line-clamp-2">{r.name}</span>
              <span className="relative mr-[62px] block h-[68%]"><span className="absolute inset-y-0 left-0 rounded-r-[4px] transition-[width] duration-300" style={{ width: `max(2px, ${at(r.kg)}%)`, background: hueOf(r.name), opacity: hot && hot !== r.name ? 0.7 : 1 }} />
                <b className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-1.5 text-[12px] tabular-nums text-slate-900" data-no-i18n style={{ left: at(r.kg) + "%" }}>{num(r.kg)}</b>
                {hot === r.name && <Tip style={{ left: `min(${at(r.kg) / 2}%, 55%)`, bottom: "100%" }}><span className="font-bold first-letter:uppercase">{r.name}</span><span data-no-i18n> · {num(r.kg)} kg · {pct(r.kg, total)}</span></Tip>}</span>
            </button>); })}
        </div>
        <div className={`mt-1 ${cols}`}><span /><div className="relative mr-[62px] h-4 text-[11px] tabular-nums text-slate-500" data-no-i18n>{ticks.map((t) => <span key={t} className="absolute -translate-x-1/2" style={{ left: at(t) + "%" }}>{shortNum(t)}</span>)}</div></div>
        <div className="mt-1 text-center text-[12px] font-medium text-slate-600">{log ? "Quantity (kg), logarithmic scale" : "Quantity (kg)"}</div>
      </>}
    </Card>
  );
};

export const WastePie = ({ rows, picked, onPick, empty }) => {
  const [hot, setHot] = useState(""); const total = rows.reduce((a, r) => a + r.kg, 0); const R = 96;
  const pt = (f) => { const a = f * 2 * Math.PI - Math.PI / 2; return `${(100 + R * Math.cos(a)).toFixed(2)},${(100 + R * Math.sin(a)).toFixed(2)}`; };
  let run = 0; const parts = total ? rows.filter((r) => r.kg > 0).map((r) => { const a = run; run += r.kg / total; return { ...r, a, b: run }; }) : [];
  const now = hot || picked;
  return (
    <Card icon={PieChart} title="Share of all waste" right={<span className="text-[12px] text-slate-500"><span>Total</span> <b className="tabular-nums text-slate-900" data-no-i18n>{num(total)} kg</b></span>}>
      {!parts.length ? <div className="p-2 text-sm text-slate-500">{empty}</div> : <>
        <svg viewBox="0 0 200 200" className="mx-auto h-48 w-48" role="img" aria-label="Share of all waste">
          {parts.map((r) => <path key={r.name} d={r.b - r.a > 0.9999 ? `M100,${100 - R}A${R},${R} 0 1 1 99.99,${100 - R}Z` : `M100,100L${pt(r.a)}A${R},${R} 0 ${r.b - r.a > 0.5 ? 1 : 0} 1 ${pt(r.b)}Z`} fill={hueOf(r.name)} stroke="#fff" strokeWidth={r.b - r.a < 0.004 ? 0.4 : 1.6} strokeLinejoin="round" opacity={now && now !== r.name ? 0.35 : 1} className="cursor-pointer transition-opacity" onMouseEnter={() => setHot(r.name)} onMouseLeave={() => setHot("")} onClick={() => onPick(r.name)}><title>{`${r.name} · ${num(r.kg)} kg · ${pct(r.kg, total)}`}</title></path>)}
          {parts.filter((r) => r.b - r.a >= 0.25 && /^#(257de0|008a17|6a4ce2)$/.test(hueOf(r.name))).map((r) => { const m = ((r.a + r.b) / 2) * 2 * Math.PI - Math.PI / 2; const c = r.b - r.a > 0.9999 ? 0 : 52; return <text key={r.name} x={100 + c * Math.cos(m)} y={104 + c * Math.sin(m)} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" pointerEvents="none" data-no-i18n>{pct(r.kg, total)}</text>; })}
        </svg>
        <table className="mt-3 w-full text-[12px]"><thead className="text-left text-[11px] text-slate-500"><tr><th className="pb-1 font-medium">Type</th><th className="pb-1 font-medium">Main category</th><th className="pb-1 text-right font-medium">kg</th><th className="pb-1 text-right font-medium">Share</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.name} onClick={() => onPick(r.name)} onMouseEnter={() => setHot(r.name)} onMouseLeave={() => setHot("")} className={`cursor-pointer border-t border-slate-100 ${now === r.name ? "bg-slate-100" : ""}`}>
            <td className="py-1 pr-1"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: hueOf(r.name) }} /><span className="leading-tight first-letter:uppercase">{r.name}</span></span></td>
            <td className="py-1 text-slate-600">{r.direct ? "Direct" : "General"}</td><td className="py-1 text-right font-bold tabular-nums" data-no-i18n>{num(r.kg)}</td><td className="py-1 pl-2 text-right tabular-nums text-slate-600" data-no-i18n>{pct(r.kg, total)}</td></tr>)}</tbody></table>
      </>}
    </Card>
  );
};

/** days: [{ date, direct, general }] — production waste with general waste on top, one column a day. */
export const WasteDays = ({ days, tracked, empty }) => {
  const [hot, setHot] = useState(-1); const hi = Math.max(1, ...days.map((x) => x.direct + x.general)); const ticks = steps(hi, 4); const top = ticks[ticks.length - 1];
  const every = Math.max(1, Math.ceil(days.length / 24)); const x = days[hot];
  return (
    <Card icon={CalendarDays} title="Waste per day (kg)" right={<div className="flex flex-wrap items-center gap-x-3 text-[12px] text-slate-600">{[["Direct production", DIRECT], ["General", GENERAL]].map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} /><span>{l}</span></span>)}<span className="text-slate-500">{tracked}</span></div>}>
      {!days.length ? <div className="p-2 text-sm text-slate-500">{empty}</div> : <div className="flex gap-2">
        <div className="relative h-52 w-9 shrink-0 text-right text-[11px] tabular-nums text-slate-500" data-no-i18n>{ticks.map((t) => <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: (t / top) * 100 + "%" }}>{shortNum(t)}</span>)}</div>
        <div className="min-w-0 flex-1" onMouseLeave={() => setHot(-1)}>
          <div className="relative h-52 border-b border-slate-300">
            {ticks.slice(1).map((t) => <i key={t} className="absolute inset-x-0 h-px bg-slate-100" style={{ bottom: (t / top) * 100 + "%" }} />)}
            <div className="absolute inset-0 flex">{days.map((r, i) => <div key={r.date} onMouseEnter={() => setHot(i)} onClick={() => setHot(i)} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end ${hot === i ? "bg-slate-100" : ""}`} style={{ padding: days.length > 45 ? "0 .5px" : "0 2px" }}>
              {r.general > 0 && <span className="w-full max-w-[44px] rounded-t-[4px]" style={{ height: (r.general / top) * 100 + "%", background: GENERAL, marginBottom: r.direct > 0 ? 2 : 0 }} />}
              {r.direct > 0 && <span className={`w-full max-w-[44px] ${r.general > 0 ? "" : "rounded-t-[4px]"}`} style={{ height: (r.direct / top) * 100 + "%", background: DIRECT }} />}</div>)}</div>
            {x && <Tip style={{ top: 0, ...(hot > days.length / 2 ? { right: `${((days.length - hot) / days.length) * 100}%` } : { left: `${((hot + 1) / days.length) * 100}%` }) }}><b data-no-i18n>{x.date}</b><div><span>Direct production</span> <b data-no-i18n>{num(x.direct)} kg</b></div><div><span>General</span> <b data-no-i18n>{num(x.general)} kg</b></div><div><span>Total</span> <b data-no-i18n>{num(x.direct + x.general)} kg</b></div></Tip>}
          </div>
          <div className="mt-1 flex text-[10.5px] tabular-nums text-slate-500" data-no-i18n>{days.map((r, i) => <span key={r.date} className="relative h-4 min-w-0 flex-1">{i % every === 0 && <span className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${(i / every) % 3 ? "hidden md:inline" : ""}`}>{r.date.slice(5)}</span>}</span>)}</div>
        </div>
      </div>}
    </Card>
  );
};
