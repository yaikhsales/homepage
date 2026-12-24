// CSR · AiOT — the shared pieces of the smart-device screens (Gamini 2026-12-23: "change name AiOT and detail
// how it works … put the real device, all the devices"): the device pictures, the white device-card wall, the
// filled A / B / C / total chart, the lazy per-device series (three calls at a time, kept for the visit) and the
// Excel export. Every figure still comes from the simulated factory's csr views; device ids are simulated.
import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { post, num } from "./csr";

const P = (process.env.PUBLIC_URL || "") + "/IMG/aiot/";
export const PIC = {
  meter: P + "meter.webp", monitor: P + "air-monitor.webp", switch: P + "switch.webp", water: P + "water-meter.webp",
  tap: P + "water-pipe-meter.webp", waste: P + "waste-bins.webp", boiler: P + "boiler.webp", chemical: P + "chemical-containers.webp",
  board: P + "board.svg", hub: P + "gateway.webp", probe: P + "water-analyser.webp", tank: P + "water-tank.webp", plant: P + "treatment-tank.webp", solar: P + "solar.svg", transformer: P + "transformer.svg", generator: P + "generator.svg",
};
// what each photo shows; the page translator covers aria-label, which a screen reader reads before alt
const ALT = { [PIC.hub]: "Photo of an industrial gateway with an antenna", [PIC.tap]: "Photo of a water meter and a valve on a pipe", [PIC.chemical]: "Photo of two chemical containers on pallets", [PIC.plant]: "Photo of an open settling tank at a water treatment plant", [PIC.probe]: "Photo of a water analyser with its probe in a beaker", [PIC.tank]: "Photo of a water storage tank", [PIC.waste]: "Photo of four bins for sorted waste" };
export const Pic = ({ src, className = "h-24", alt = ALT[src] || "" }) => <img src={src} alt={alt} aria-label={alt || undefined} loading="lazy" draggable={false} className={`${className} max-w-full object-contain select-none`} />;

// Free-licence photos (public/IMG/aiot/CREDITS.md holds the full record); the licences ask for this line on the pages that show them
const COMMONS = "https://commons.wikimedia.org/wiki/File:", CC = "https://creativecommons.org/licenses/";
const CREDITS = [
  ["Gateway", "MUC.png", "Sebastian 93", "CC BY-SA 3.0", "by-sa/3.0/"], ["Water meter", "15mm_Metal_Valve_and_15mm_A_Class,_Krishna_Water_Meter-IMG_1064.jpg", "Bijay Chaurasia", "CC BY-SA 4.0", "by-sa/4.0/"],
  ["Chemical containers", "Intermediate_bulk_containers.jpg", "Cjp24", "CC BY-SA 3.0", "by-sa/3.0/"], ["Treatment tank", "Tallulah_Water_Plant_clarifier_01.jpg", "Ktkvtsh", "CC BY 4.0", "by/4.0/"],
  ["Water analyser", "PH_Meter.jpg", "Datamax", "Public domain"], ["Water tank", "Water_Tank_Kerala_House.JPG", "Ranjithsiji", "CC BY-SA 3.0", "by-sa/3.0/"], ["Waste bins", "Trash_cans_in_row.jpg", "Creidieki", "CC BY-SA 3.0", "by-sa/3.0/"],
];
export const PhotoCredits = () => (
  <details className="mt-3 text-[11px] text-slate-400"><summary className="cursor-pointer">Photo credits</summary>
    <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">{CREDITS.map(([what, file, by, lic, path]) => <li key={file}><span>{what}</span>: <a className="underline" href={COMMONS + file} target="_blank" rel="noopener noreferrer">{by}</a>, {path ? <a className="underline" href={CC + path} target="_blank" rel="noopener noreferrer">{lic}</a> : <span>{lic}</span>}</li>)}</ul>
    <div className="mt-1">From Wikimedia Commons. We removed the background and brand marks, cropped and resized them. The photos show the type of device only.</div>
  </details>
);

export const PHASES = [["a", "Phase A", "#4f46e5"], ["b", "Phase B", "#0d9488"], ["c", "Phase C", "#f59e0b"], ["total", "Total", "#db2777"]];
export const phaseSeries = (s) => PHASES.filter(([k]) => Array.isArray((s || {})[k])).map(([k, label, color]) => ({ k, label, color, v: s[k] }));

/* ───────────── one device's series, fetched only when its row is on screen ───────────── */
const kept = new Map(); const queue = []; let busy = 0;
const pump = () => { while (busy < 3 && queue.length) { const j = queue.shift(); busy += 1; post(j.body).then(j.ok, j.no).finally(() => { busy -= 1; pump(); }); } };
export const getSeries = (body) => {
  const k = JSON.stringify(body);
  if (!kept.has(k)) { const p = new Promise((ok, no) => { queue.push({ body, ok, no }); pump(); }); kept.set(k, p); p.catch(() => kept.delete(k)); }
  return kept.get(k);
};
export const LazySeries = ({ body, minHeight = 150, children }) => {
  const ref = useRef(null);
  const key = JSON.stringify(body);
  const [seen, setSeen] = useState(false), [d, setD] = useState(null), [bad, setBad] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setSeen(true); }, { rootMargin: "250px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  useEffect(() => {
    if (!seen) return undefined;
    let live = true; setBad(false); setD(null);
    getSeries(JSON.parse(key)).then((r) => live && setD(r), () => live && setBad(true));
    return () => { live = false; };
  }, [seen, key, n]);
  return <div ref={ref} className="min-w-0" style={{ minHeight }}>{d ? children(d) : bad
    ? <div className="p-3 text-sm text-slate-500">This device did not answer. <button onClick={() => setN(n + 1)} className="rounded border border-slate-300 px-2 py-0.5 text-xs font-bold text-slate-700">Retry</button></div>
    : <div className="p-3 text-sm text-slate-400">Loading…</div>}</div>;
};

/* ───────────── the filled line chart (light panel), drawn at the real width so phones keep readable labels ───────────── */
const useWidth = () => {
  const ref = useRef(null); const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    setW(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
};
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); const f = v / p; return (f <= 1 ? 1 : f <= 1.5 ? 1.5 : f <= 2 ? 2 : f <= 3 ? 3 : f <= 5 ? 5 : f <= 7.5 ? 7.5 : 10) * p; };
let uid = 0;
export const AreaChart = ({ t = [], series = [], unit = "", height = 170, limit, zero = true, dd = 1 }) => {
  const [ref, W] = useWidth();
  const [at, setAt] = useState(null);
  const id = useRef(`ag${(uid += 1)}`).current;
  const vals = series.flatMap((s) => (s.v || []).filter((x) => typeof x === "number"));
  const L = 46, R = 8, T = 8, B = 18, H = height;
  const top = vals.length ? Math.max(...vals, limit === undefined ? -Infinity : limit) : 1;
  const low = zero || !vals.length ? 0 : Math.min(...vals);
  // off zero: three round steps that hold every reading and the limit
  let gap = nice((top - low) / 3 || 1), lo = zero ? 0 : Math.floor(low / gap) * gap;
  while (!zero && lo + 3 * gap < top) { gap = nice(gap * 1.01); lo = Math.floor(low / gap) * gap; }
  const hi = zero ? nice(top) : lo + 3 * gap;
  const X = (i) => L + (i / Math.max(1, t.length - 1)) * (W - L - R), Y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const runs = (v) => { const out = []; let cur = []; (v || []).forEach((y, i) => { if (typeof y === "number") cur.push([X(i), Y(y)]); else if (cur.length) { out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
  const line = (p) => p.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)},${y.toFixed(1)}`; const [a, b] = p[i - 1]; const m = (a + x) / 2; return `C${m.toFixed(1)},${b.toFixed(1)} ${m.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`; }).join(" ");
  const step = Math.max(1, Math.ceil(t.length / Math.max(2, Math.floor((W - L) / 58))));
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left - L) / Math.max(1, W - L - R)) * (t.length - 1)); setAt(i >= 0 && i < t.length ? i : null); };
  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {W > 0 && (vals.length ? (
        <svg width={W} height={H} onMouseMove={move} onMouseLeave={() => setAt(null)} className="block">
          <defs>{series.map((s, i) => <linearGradient key={i} id={`${id}-${i}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity="0.32" /><stop offset="1" stopColor={s.color} stopOpacity="0.03" /></linearGradient>)}</defs>
          {[0, 1 / 3, 2 / 3, 1].map((f) => { const v = lo + (hi - lo) * f; return <g key={f}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#e2e8f0" strokeDasharray="3 3" /><text x={L - 5} y={Y(v) + 3} textAnchor="end" fontSize={10} fill="#64748b">{num(v, hi - lo < 5 ? 2 : hi - lo < 30 ? 1 : 0)}</text></g>; })}
          {[...series].reverse().map((s) => { const i = series.indexOf(s); return runs(s.v).map((p, k) => p.length === 1 ? <circle key={`${s.k}-${k}`} cx={p[0][0]} cy={p[0][1]} r={3.5} fill={s.color} /> : <g key={`${s.k}-${k}`}><path d={`${line(p)} L${p[p.length - 1][0].toFixed(1)},${H - B} L${p[0][0].toFixed(1)},${H - B} Z`} fill={`url(#${id}-${i})`} /><path d={line(p)} fill="none" stroke={s.color} strokeWidth={1.8} /></g>); })}
          {limit !== undefined && <line x1={L} x2={W - R} y1={Y(limit)} y2={Y(limit)} stroke="#e11d48" strokeDasharray="5 3" />}
          {t.map((x, i) => i % step === 0 && <text key={i} x={X(i)} y={H - 4} textAnchor={i === t.length - 1 ? "end" : "middle"} fontSize={10} fill="#64748b">{x}</text>)}
          {at !== null && <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} stroke="#94a3b8" />}
        </svg>
      ) : <div className="p-3 text-sm text-slate-500">No data</div>)}
      {at !== null && <div className="pointer-events-none absolute top-1 z-10 rounded-lg bg-slate-900/90 px-2 py-1 text-[11px] leading-4 text-white" style={X(at) > W / 2 ? { right: W - X(at) + 8 } : { left: X(at) + 8 }}><b>{t[at]}</b>{series.map((s) => <div key={s.k} className="flex items-center gap-1.5 whitespace-nowrap"><i className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} /><span>{s.label}</span><b className="tabular-nums">{num((s.v || [])[at], dd)} {unit}</b></div>)}</div>}
    </div>
  );
};
export const Dots = ({ series }) => <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600">{series.map((s) => <span key={s.k} className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} /><span>{s.label}</span></span>)}</div>;

// "Bldg A — Sewing hall A" → ["Sewing hall A", "Bldg A"]
export const place = (z) => { const [a, ...b] = String(z || "").split(" — "); return b.length ? [b.join(" — "), a] : [a, ""]; };

/* ───────────── the white wall and its device cards ───────────── */
export const Wall = ({ children, className = "" }) => <div className={`rounded-2xl border-2 border-dashed border-slate-300 bg-white p-3 text-slate-900 md:p-4 ${className}`}>{children}</div>;
export const Grid = ({ children, min = 180 }) => <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(calc(50% - 0.4rem), ${min}px), 1fr))` }}>{children}</div>;
export const Badge = ({ tone = "green", children }) => { const c = { green: ["bg-emerald-100 text-emerald-800", "bg-emerald-500"], grey: ["bg-white text-slate-600", "bg-slate-500"], red: ["bg-rose-100 text-rose-800", "bg-rose-500"], sky: ["bg-sky-100 text-sky-800", "bg-sky-500"], amber: ["bg-amber-100 text-amber-900", "bg-amber-500"] }[tone]; return <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${c[0]}`}><i className={`inline-block h-1.5 w-1.5 rounded-full ${c[1]}`} /><span>{children}</span></span>; };
export const DeviceCard = ({ pic, name, place, id, badge, off, on, alert, figs = [], onClick }) => {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className={`flex min-w-0 flex-col items-center rounded-xl border p-3 text-center transition ${off ? "border-slate-200 bg-slate-200" : "bg-white"} ${on ? "border-sky-500 ring-2 ring-sky-200" : alert ? "border-rose-300" : "border-slate-200"} ${onClick ? "hover:-translate-y-0.5 hover:shadow-md" : ""}`}>
      <span className="flex h-24 w-full items-center justify-center rounded-lg bg-white p-1"><Pic src={pic} className={`h-full ${off ? "opacity-60 grayscale" : ""}`} /></span>
      <span className="mt-2 text-[13px] font-bold leading-tight text-slate-900 first-letter:uppercase">{name}</span>
      {place && <span className="text-[11px] leading-tight text-slate-600">{place}</span>}
      {id && <span className="text-[11px] italic text-slate-500">{id}</span>}
      {badge && <span className="mt-1.5">{badge}</span>}
      {figs.length > 0 && <span className="mt-2 flex w-full flex-wrap justify-center gap-x-3 gap-y-0.5 border-t border-slate-200 pt-1.5 text-[12px]">{figs.map(([l, v, red]) => <span key={l} className="whitespace-nowrap"><span className="text-slate-500">{l}</span> <b className={`tabular-nums ${red ? "text-rose-600" : "text-slate-900"}`}>{v}</b></span>)}</span>}
    </Tag>
  );
};
export const Modal = ({ title, sub, onClose, children }) => {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[9000] flex items-start justify-center overflow-y-auto bg-black/60 p-3 pt-16 md:pt-20" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-4xl rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3"><div className="min-w-0"><div className="text-lg font-black leading-tight">{title}</div><div className="text-xs text-slate-500">{sub}</div></div><button onClick={onClose} aria-label="Close" className="rounded-full border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  );
};

/* ───────────── Excel file from rows of objects ───────────── */
export const saveExcel = async (name, sheets) => {
  const X_ = await import("xlsx");
  const wb = X_.utils.book_new();
  sheets.forEach(([sheet, rows]) => X_.utils.book_append_sheet(wb, X_.utils.json_to_sheet(rows), sheet));
  X_.writeFile(wb, `${name}.xlsx`);
};
