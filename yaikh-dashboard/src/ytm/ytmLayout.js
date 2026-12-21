// YTM demo — location layout: each building's blocks drawn as a floor plan. Bin-based blocks (warehouse blocks,
// rooms, spare areas, scrap) show their bins (A1, A2 …) with fill "7/10" and the machines in them; sewing lines
// show their machine count. The machine being looked for pulses, so a person can walk straight to it.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { useYtm, binFill } from "./ytmStore";
import { BUILDINGS, BUILDING, SUB, blocksOf, isBinBlock } from "./ytmSeed";
import { Modal, Sel, Btn, MachineScan, Mono } from "./ytmUi";

const fillTone = (n, cap) => (n >= cap ? "#ef4444" : n / cap >= 0.75 ? "#f59e0b" : "#10b981");

/** One building's floor plan. `highlight` = a machine no; `pickBlock` + `onPick(bin)` turns bins into buttons. */
export function LocationMap({ building, highlight, pickBlock, onPick, picked }) {
  const s = useYtm(); const hiRef = useRef(null);
  const hm = highlight && s.machines.find((m) => m.no === highlight);
  const blocks = blocksOf(building).filter((l) => !pickBlock || l === pickBlock);
  useEffect(() => { if (hiRef.current) hiRef.current.scrollIntoView({ block: "center", behavior: "smooth" }); }, [highlight, building]);
  const sewing = blocks.filter((l) => !isBinBlock(building, l)); const binBlocks = blocks.filter((l) => isBinBlock(building, l));
  return (
    <div className="space-y-4">
      {hm && <div className="flex flex-wrap items-center gap-2 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-[13px]"><MapPin size={16} className="text-orange-600" /><Mono v={hm.no} /><span>{SUB[hm.sub].en}</span><span className="font-bold text-orange-700">→ {BUILDING[hm.building].en} · {hm.line} · {hm.station}</span></div>}
      {binBlocks.map((l) => {
        const bins = s.bins.filter((x) => x.building === building && x.block === l);
        return <div key={l} className="rounded-2xl border-2 border-dashed border-[#9db7e6] bg-[#f6f9ff] p-3">
          <div className="flex items-center justify-between mb-2"><div className="font-bold text-[#1e3a6e]">{l}</div><div className="text-[12px] text-slate-500">{bins.reduce((a, b) => a + binFill(s, b), 0)} / {bins.reduce((a, b) => a + Number(b.cap), 0)}</div></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {bins.map((b) => {
              const ms = s.machines.filter((m) => m.building === b.building && m.line === b.block && m.station === b.bin); const n = ms.length; const cap = Number(b.cap) || 1;
              const hit = hm && hm.building === b.building && hm.line === b.block && hm.station === b.bin; const full = n >= cap; const sel = picked === b.bin;
              const body = <>
                <div className="flex items-center justify-between"><span className="text-[18px] font-extrabold text-[#243650]">{b.bin}</span><span className="text-[12px] font-bold" style={{ color: fillTone(n, cap) }}>{n}/{cap}</span></div>
                <div className="h-1.5 rounded bg-slate-200 my-1.5"><div className="h-1.5 rounded" style={{ width: Math.min(100, (n / cap) * 100) + "%", background: fillTone(n, cap) }} /></div>
                <div className="flex flex-wrap gap-1">{ms.map((m) => <span key={m.no} title={m.no + " · " + SUB[m.sub].en} className={"rounded px-1 py-0.5 text-[10.5px] font-mono " + (hm && m.no === hm.no ? "bg-orange-500 text-white font-bold" : m.state !== "Normal" ? "bg-red-100 text-red-700" : "bg-white border border-slate-200 text-slate-600")}>{m.sub}</span>)}</div>
              </>;
              const cls = "relative rounded-xl border-2 p-2 text-left transition " + (hit ? "border-orange-500 bg-orange-50 ring-4 ring-orange-300 animate-pulse" : sel ? "border-[#2469df] bg-blue-50 ring-2 ring-blue-300" : "border-[#dfe8f5] bg-white");
              return onPick ? <button key={b.id} type="button" disabled={full && !sel} onClick={() => onPick(b.bin)} className={cls + (full ? " opacity-50 cursor-not-allowed" : " hover:border-[#518efb]")} ref={hit ? hiRef : undefined}>{body}{full && <span className="absolute top-1 right-1 text-[10px] text-red-600 font-bold">FULL</span>}</button>
                : <div key={b.id} className={cls} ref={hit ? hiRef : undefined}>{body}</div>;
            })}
          </div>
        </div>;
      })}
      {sewing.length > 0 && <div className="rounded-2xl border-2 border-dashed border-[#9db7e6] bg-[#f6f9ff] p-3">
        <div className="font-bold text-[#1e3a6e] mb-2">Sewing lines</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">{sewing.map((l) => {
          const ms = s.machines.filter((m) => m.building === building && m.line === l); const hit = hm && hm.building === building && hm.line === l; const down = ms.filter((m) => m.state !== "Normal").length;
          return <div key={l} ref={hit ? hiRef : undefined} className={"rounded-xl border-2 p-2 " + (hit ? "border-orange-500 bg-orange-50 ring-4 ring-orange-300 animate-pulse" : "border-[#dfe8f5] bg-white")}>
            <div className="font-extrabold text-[#243650]">{l}</div><div className="text-[12px] text-slate-500">{`${ms.length} machines`}{down ? <span className="text-red-600 font-semibold"> · {down} down</span> : null}</div>
            {hit && <div className="mt-1 text-[12px] font-bold text-orange-700">Station {hm.station}</div>}</div>;
        })}</div>
      </div>}
      <div className="flex flex-wrap gap-3 text-[11.5px] text-slate-500"><span><b style={{ color: "#10b981" }}>■</b> space</span><span><b style={{ color: "#f59e0b" }}>■</b> 75 % +</span><span><b style={{ color: "#ef4444" }}>■</b> full</span><span><b className="text-orange-500">■</b> the machine you look for</span></div>
    </div>
  );
}

/** Pop-up: the floor plan of the machine's building (or a given building) with the machine highlighted. */
export function LayoutModal({ open, onClose, building, machine }) {
  const s = useYtm(); const m = machine && s.machines.find((x) => x.no === machine);
  const b = (m && m.building) || building || "WH";
  if (!open) return null;
  return <Modal open onClose={onClose} width={1000} title={`Layout — ${BUILDING[b].en}`}><LocationMap building={b} highlight={m ? m.no : null} /></Modal>;
}

/** Page: Building floor plan with a "find machine" box. */
export function FloorPlan() {
  const [b, setB] = useState("WH"); const [hl, setHl] = useState(null);
  return <div className="space-y-3">
    <div className="grid grid-cols-1 md:grid-cols-[240px,1fr] gap-3 items-start">
      <Sel value={b} onChange={(v) => { setB(v); setHl(null); }} options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} />
      <MachineScan cta="Find" onFound={(m) => { setB(m.building); setHl(m.no); }} />
    </div>
    <LocationMap building={b} highlight={hl} />
  </div>;
}

/** Stock take by bin: expected vs counted per bin of the session's area. */
export function BinCount({ session, onPickBin, bin }) {
  const s = useYtm();
  const rows = useMemo(() => {
    const by = {};
    session.expected.forEach((no) => { const m = s.machines.find((x) => x.no === no); const k = m ? m.line + " · " + m.station : "?"; const r = by[k] || (by[k] = { k, bin: m ? m.station : "", exp: 0, got: 0 }); r.exp++; if (session.scanned.includes(no)) r.got++; });
    return Object.values(by).sort((a, b) => a.k.localeCompare(b.k));
  }, [s, session]);
  if (!rows.length || !isBinBlock(session.building, s.machines.find((m) => m.no === session.expected[0])?.line || "")) return null;
  return <div className="mb-3"><div className="text-[12px] font-bold uppercase text-slate-600 mb-1">Count by bin</div><div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">{rows.map((r) => <button key={r.k} onClick={() => onPickBin(bin === r.k ? "" : r.k)} className={"rounded-lg border-2 px-2 py-1.5 text-left " + (bin === r.k ? "border-[#2469df] bg-blue-50" : r.got === r.exp ? "border-emerald-300 bg-emerald-50" : "border-[#dfe8f5] bg-white")}><div className="text-[11px] text-slate-500 truncate">{r.k}</div><div className="font-extrabold text-[#243650]">{r.got}/{r.exp}</div></button>)}</div></div>;
}

export function ShowOnLayout({ no, className = "" }) {
  const [o, setO] = useState(false);
  return <><Btn className={"!px-2 !py-0.5 " + className} tone="blue" onClick={(e) => { e.stopPropagation(); setO(true); }}><MapPin size={13} /> Show on layout</Btn><LayoutModal open={o} onClose={() => setO(false)} machine={no} /></>;
}
