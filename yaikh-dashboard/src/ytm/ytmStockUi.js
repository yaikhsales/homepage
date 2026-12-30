// YTM stock screens shared by Needle Control, Spare Parts and Purchase (Gamini 2026-12-29): the WH-01 bin layout,
// the 18 QR labels, the bin scanner and the phone form for Receive / Issue / Transfer. Rules are in ytmStock.js.
// The camera opens only on a tap and stops on a result, on close and when the page is hidden; a picture is read on
// this device and never uploaded. A scan only fills a field — nothing is posted before "Confirm".
import React, { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Search, X, QrCode, Camera, ImageIcon, Download, Printer, PackagePlus, PackageMinus, ArrowLeftRight, CheckCircle2, AlertTriangle, ScanLine } from "lucide-react";
import { useYtm } from "./ytmStore";
import { Btn, Field, Input, Sel, Modal, Mono, KM, fmtT } from "./ytmUi";
import { WH, RACKS, ITEM, ERR, OLD, STATE_LABEL, ROLE_NAME, bin, binsOf, onHand, itemOf, isNeedle, need, coverage, left, binState, binMatches, binText, movesOf, binQr, readBin, needlesFor, fitsMachine, receive, issuePart, issueNeedle, transfer, catalogue, machineName } from "./ytmStock";
import { mmOf, runStock, newKey } from "./YtmMachineMgmt";

export const PILL = {
  OK: "bg-emerald-100 text-emerald-700", Hold: "bg-red-100 text-red-700", Low: "bg-red-100 text-red-700", "In stock": "bg-emerald-100 text-emerald-700", Over: "bg-sky-100 text-sky-700", "Out of stock": "bg-red-600 text-white", "Empty bin": "bg-slate-100 text-slate-500",
  "PR Raised": "bg-amber-100 text-amber-800", Approved: "bg-blue-100 text-blue-700", "PO Issued": "bg-violet-100 text-violet-700", "Partly received": "bg-violet-100 text-violet-700", Received: "bg-emerald-100 text-emerald-700", Rejected: "bg-slate-200 text-slate-600", Returned: "bg-orange-100 text-orange-800", Cancelled: "bg-slate-200 text-slate-600",
  Requested: "bg-amber-100 text-amber-800", Prepared: "bg-violet-100 text-violet-700", Issued: "bg-emerald-100 text-emerald-700", "Waiting Spare Part": "bg-red-100 text-red-700", Issue: "bg-orange-100 text-orange-800", Receive: "bg-emerald-100 text-emerald-700", Transfer: "bg-blue-100 text-blue-700",
};
export const Pill = ({ v }) => <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + (PILL[v] || "bg-slate-100 text-slate-700")}>{v}</span>;
export const Tabs = ({ tabs, at, set }) => <div className="flex flex-wrap gap-1.5 mb-3">{tabs.map(([k, label, n]) => <button key={k} onClick={() => set(k)} className={"rounded-full px-3.5 py-1.5 text-[13px] font-semibold border " + (at === k ? "bg-[#2469df] border-[#2469df] text-white" : "bg-white border-slate-300 text-slate-700 hover:border-[#2469df]")}>{label}{n !== undefined && <span className={"ml-1.5 rounded-full px-1.5 text-[11px] " + (at === k ? "bg-white/25" : "bg-slate-100")}>{n}</span>}</button>)}</div>;
export const useMm = () => mmOf(useYtm());
export const Err = ({ e }) => (e ? <div role="alert" className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-800"><AlertTriangle size={14} className="mt-0.5 shrink-0" /><span>{ERR[e] || e}</span></div> : null);

/** Line drawings of the items (no photo of the parts in the demo yet). */
const PIC = {
  needle: <><path d="M20 4h8v14l-2 2v18l-2 6-2-6V20l-2-2z" fill="#cbd5e1" /><path d="M24 33v5" stroke="#fff" strokeWidth="1.6" /></>,
  hook: <><circle cx="24" cy="24" r="16" fill="#cbd5e1" /><circle cx="24" cy="24" r="8" fill="#fff" /><path d="M24 8a16 16 0 0 1 15 10l-7 3" fill="#94a3b8" /></>,
  bobbin: <><rect x="11" y="11" width="26" height="26" rx="7" fill="#cbd5e1" /><circle cx="24" cy="24" r="9" fill="#f8fafc" /><circle cx="24" cy="24" r="3" fill="#94a3b8" /></>,
  foot: <><path d="M20 5h8v20h-8z" fill="#cbd5e1" /><path d="M10 27h26l4 9h-9l-3-5-3 5H10z" fill="#94a3b8" /></>,
  plate: <><rect x="6" y="13" width="36" height="22" rx="4" fill="#cbd5e1" /><circle cx="24" cy="24" r="2" fill="#334155" /><path d="M14 19h7M14 24h5M14 29h7M27 19h7M29 24h5M27 29h7" stroke="#64748b" strokeWidth="2" /><circle cx="10" cy="17" r="1.5" fill="#fff" /><circle cx="38" cy="31" r="1.5" fill="#fff" /></>,
  feed: <><path d="M7 30h34v7H7z" fill="#94a3b8" /><path d="M9 30l3-7 3 7 3-7 3 7 3-7 3 7 3-7 3 7 3-7 3 7z" fill="#cbd5e1" /></>,
  knife: <><path d="M12 38 31 7l7 5-17 28z" fill="#cbd5e1" /><path d="m12 38 19-31 2 1.5-16 32z" fill="#94a3b8" /></>,
  spring: <path d="M12 12c20-6 24 4 4 6s-6 10 10 6 14 8-4 8-6 8 14 5" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />,
  box: <><rect x="8" y="10" width="32" height="28" rx="3" fill="#cbd5e1" /><rect x="13" y="15" width="14" height="9" fill="#60a5fa" /><circle cx="34" cy="19" r="2.5" fill="#22c55e" /></>,
  looper: <><path d="M9 39h13l3-9c1-6 6-11 14-13l3-5c-12-1-22 5-24 15l-2 5H9z" fill="#94a3b8" /><path d="M12 36h9l3-8c2-7 7-11 14-13" fill="none" stroke="#e2e8f0" strokeWidth="2" /><circle cx="15" cy="36" r="1.8" fill="#fff" /></>,
  oil: <><path d="M17 16h14l3 6v18H14V22z" fill="#fbbf24" /><path d="M20 7h8v9h-8z" fill="#94a3b8" /></>,
};
export const ItemPic = ({ code, size = 40, pic }) => ((ITEM[code] || {}).photo ? <img src={ITEM[code].photo} alt="" width={size} height={size} className="shrink-0 rounded-lg object-cover" style={{ width: size, height: size }} /> : <svg viewBox="0 0 48 48" width={size} height={size} className="shrink-0" aria-hidden="true"><rect width="48" height="48" rx="9" fill="#eef3fb" /><g stroke="#475569" strokeWidth=".8">{PIC[(ITEM[code] || {}).pic || pic] || PIC.box}</g></svg>);

const LOOK = { normal: ["#ecfdf5", "#10b981", "#047857"], low: ["#fffbeb", "#f59e0b", "#b45309"], out: ["#fef2f2", "#ef4444", "#b91c1c"], empty: ["#f8fafc", "#cbd5e1", "#64748b"] };
const RACK_KM = { N: "ម្ជុល", S: "គ្រឿងបន្លាស់" };

/** One rack from the front: shelf 03 on top, 01 at the bottom, bins 01–03 from the left. */
export function Rack({ mm, rack, sel, onPick, dim = () => false, flash = [], compact = false }) {
  const title = RACKS.find((r) => r[0] === rack)[1]; const it = sel && (bin(mm, sel) || {}).item;
  return <div className="rounded-xl border border-slate-300 bg-[#e2e8f0] p-2 min-w-0">
    <div className="flex items-baseline gap-2 px-1 pb-1.5"><b className="text-[13px] text-[#1e3a6e]">{rack}</b><span className="text-[12.5px] font-bold text-[#1e3a6e]">{title}</span><span className="text-[11.5px] text-slate-500" style={KM} data-no-i18n>{RACK_KM[rack]}</span></div>
    {["03", "02", "01"].map((lv) => <div key={lv} className="flex items-stretch gap-1 border-b-[5px] border-slate-400 pt-1.5 pb-1 last:border-slate-500">
      <span className="flex w-5 shrink-0 items-center justify-center text-[11px] font-bold text-slate-500" title="Shelf">{lv}</span>
      {["01", "02", "03"].map((sl) => { const b = bin(mm, `${rack}-${lv}-${sl}`); const st = binState(mm, b); const [bg, bd, tx] = LOOK[st]; const on = sel === b.code; const same = it && b.item === it && !on; const p = b.item && itemOf(mm, b.item);
        return <button key={sl} type="button" data-bin={b.code} data-state={st} disabled={!onPick} onClick={() => onPick && onPick(b.code)} aria-pressed={on} title={`${b.code} · ${p ? p.name : ""}`}
          className={"relative flex-1 min-w-0 rounded-lg border-2 px-1.5 py-1 text-left transition disabled:cursor-default " + (on ? "ring-[3px] ring-[#2469df] " : same ? "ring-2 ring-[#93b8f5] " : "") + (flash.includes(b.code) ? "animate-pulse " : "")} style={{ background: bg, borderColor: bd, borderStyle: st === "empty" ? "dashed" : "solid", opacity: dim(b) ? 0.22 : 1 }}>
          <span className="block text-[10px] font-mono text-slate-500 leading-tight" data-no-i18n>{b.code}</span>
          <span className="block truncate text-[11.5px] font-bold text-slate-800 leading-tight" data-no-i18n>{b.item ? (isNeedle(b.item) ? p.name : b.item) : "—"}</span>
          {!compact && b.item && !isNeedle(b.item) && <span className="hidden sm:block truncate text-[10.5px] text-slate-500 leading-tight">{p.name}</span>}
          <span className="flex flex-wrap items-baseline justify-between gap-x-1 leading-tight">{b.item ? <b className="text-[15px] tabular-nums" style={{ color: tx }} data-qty={b.qty}>{b.qty}</b> : <span />}<span className="text-[10px] font-bold" style={{ color: tx }}>{STATE_LABEL[st]}</span></span>
        </button>; })}
    </div>)}
  </div>;
}

/** The optional "Bin layout" view: both racks, search, bin details, item cards. first = the page's own rack. */
export function BinLayout({ first = "N", onOp, start = "" }) {
  const mm = useMm(); const [q, setQ] = useState(""); const [sel, setSel] = useState(start || (first === "N" ? "N-02-01" : "S-02-01")); const [labels, setLabels] = useState(false); const [scan, setScan] = useState(false); const [err, setErr] = useState("");
  const wh = mm.wh.bins.filter((b) => b.wh === WH); const hits = wh.filter((b) => binMatches(mm, b, q)); const hit = new Set(hits.map((b) => b.code));
  const find = (v) => { setQ(v); const h = wh.filter((b) => binMatches(mm, b, v)); if (v && h.length && !h.some((b) => b.code === sel)) setSel(h[0].code); };
  const racks = first === "S" ? ["S", "N"] : ["N", "S"]; const cat = first === "S" ? "spare" : "needle";
  const onScan = (t) => { const r = readBin(mm, t); if (r.err) { setErr(r.err); return; } setErr(""); setQ(""); setSel(r.code); setScan(false); };
  return <div>
    <div className="flex flex-wrap items-center gap-2 mb-2">
      <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5"><Search size={15} className="text-slate-400" /><input value={q} onChange={(e) => find(e.target.value)} placeholder="Search item, size, name or bin…" className="w-full bg-transparent py-2 text-[13.5px] outline-none" />{q && <button onClick={() => setQ("")} aria-label="Clear search"><X size={15} className="text-slate-400" /></button>}</div>
      <Btn tone="navy" onClick={() => { setErr(""); setScan(true); }}><ScanLine size={15} /> Scan a bin</Btn><Btn onClick={() => setLabels(true)}><QrCode size={15} /> QR labels</Btn>
    </div>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2 text-[12px] text-slate-600">{Object.entries(STATE_LABEL).map(([k, l]) => <span key={k} className="inline-flex items-center gap-1"><i className="inline-block h-3 w-3 rounded border-2" style={{ background: LOOK[k][0], borderColor: LOOK[k][1], borderStyle: k === "empty" ? "dashed" : "solid" }} /><span>{l}</span></span>)}
      <span className="ml-auto text-slate-500">{q ? (hits.length ? <><b className="text-slate-800">{hits.length}</b> <span>bins found</span></> : <span className="text-red-700">Nothing found. Clear the search to see every bin.</span>) : <span>Seen from the front · shelf 01 is the lowest · bin 01 is on the left</span>}</span></div>
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2 xl:grid-cols-[1fr_1fr_330px]">
      {racks.map((r) => <Rack key={r} mm={mm} rack={r} sel={sel} onPick={setSel} dim={(b) => !!q && !hit.has(b.code)} />)}
      <BinInfo mm={mm} code={sel} onPick={(c) => { setQ(""); setSel(c); }} onOp={onOp} />
    </div>
    <ItemCards mm={mm} cat={cat} onPick={(code) => { const b = binsOf(mm, code)[0]; if (b && b.wh === WH) { setQ(""); setSel(b.code); } }} />
    <QrLabels open={labels} onClose={() => setLabels(false)} />
    <Modal open={scan} onClose={() => setScan(false)} title="Scan a bin" width={460}><Scanner onText={onScan} /><div className="mt-2"><Err e={err} /></div></Modal>
  </div>;
}
function BinInfo({ mm, code, onPick, onOp }) {
  const b = bin(mm, code); if (!b) return null; const st = binState(mm, b); const p = b.item && itemOf(mm, b.item); const { r, l, s } = binText(b.code); const n = p && need(mm, b.item); const x = ITEM[b.item] || {};
  const mv = movesOf(mm, { bin: code }).slice(0, 5); const docs = p ? mm.prs.filter((d) => !["Received", "Rejected", "Cancelled"].includes(d.status) && d.items.some((i) => i.code === b.item)) : [];
  return <div className="rounded-xl border border-slate-200 bg-white p-3 text-[13px] lg:col-span-2 xl:col-span-1" data-binfo={code}>
    <div className="text-[11.5px] text-slate-500"><span data-no-i18n>{WH}</span> › <span>Rack</span> {r} › <span>Shelf</span> {l} › <span>Bin</span> {s}</div>
    <div className="mt-1 flex items-center gap-2">{p ? <ItemPic code={b.item} size={44} /> : null}<div className="min-w-0"><div className="font-mono text-[15px] font-bold text-[#1e3a6e]" data-no-i18n>{b.code}</div>{p ? <><div className="font-semibold text-slate-800 leading-tight"><span data-no-i18n>{b.item} · </span><span>{p.name}</span></div><div className="text-[12px] text-slate-500 leading-tight" style={KM} data-no-i18n>{x.km}</div></> : <div className="text-slate-500">No item has this bin yet.</div>}</div><span className="ml-auto self-start"><Pill v={STATE_LABEL[st]} /></span></div>
    {p && <><div className="mt-2 grid grid-cols-3 gap-1.5 text-center">{[["In this bin", b.qty], ["Total in warehouse", n.qty], ["On order", n.cov]].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 px-1 py-1.5"><div className="text-[17px] font-extrabold tabular-nums text-slate-900">{v}</div><div className="text-[10.5px] text-slate-500 leading-tight">{k}</div></div>)}</div>
      <div className="mt-1.5 text-[12px] text-slate-600"><span>Min</span> <b>{p.min}</b> · <span>Max</span> <b>{p.max}</b>{n.low && <> · <span>Suggest to buy</span> <b className="text-orange-700">{n.suggest}</b></>}</div>
      {binsOf(mm, b.item).length > 1 && <div className="mt-2"><div className="text-[11px] font-bold uppercase text-slate-500">Same item in</div><div className="mt-1 flex flex-wrap gap-1">{binsOf(mm, b.item).map((o) => <button key={o.code} disabled={o.code === code} onClick={() => onPick(o.code)} className="rounded-md border border-slate-300 px-2 py-0.5 text-[12px] font-semibold disabled:bg-slate-100 disabled:text-slate-400" data-no-i18n>{o.code} · {o.qty}</button>)}</div></div>}</>}
    <div className="mt-2 flex flex-wrap gap-1.5">{onOp && <><Btn tone="green" onClick={() => onOp("Receive", { to: code })}><PackagePlus size={14} /> Receive</Btn>{p && <><Btn tone="orange" onClick={() => onOp("Issue", { from: code })}><PackageMinus size={14} /> Issue</Btn><Btn tone="navy" onClick={() => onOp("Transfer", { from: code })}><ArrowLeftRight size={14} /> Transfer</Btn></>}</>}</div>
    {docs.length > 0 && <div className="mt-2"><div className="text-[11px] font-bold uppercase text-slate-500">Open documents</div>{docs.map((d) => { const i = d.items.find((y) => y.code === b.item); return <div key={d.id} className="flex items-center gap-2 py-0.5 text-[12px]"><Mono v={d.po || d.id} /><Pill v={prState(d)} /><span className="ml-auto tabular-nums">{left(i)} <span>to come</span></span></div>; })}</div>}
    <div className="mt-2"><div className="text-[11px] font-bold uppercase text-slate-500">Latest movements</div>{mv.length ? mv.map((m) => <MoveLine key={m.id} m={m} at={code} />) : <div className="text-[12px] text-slate-400">No movement yet.</div>}</div>
  </div>;
}
export const MoveLine = ({ m, at }) => <div className="flex flex-wrap items-center gap-x-1.5 border-b border-slate-100 py-1 text-[12px]"><Pill v={m.op} />{m.bal[at] && <span className="tabular-nums font-semibold">{m.bal[at][0]} → {m.bal[at][1]}</span>}<Mono v={m.ref} /><span className="ml-auto text-[11px] text-slate-500">{fmtT(m.at)}</span></div>;
export const prState = (p) => (p.status === "PO Issued" && p.items.some((i) => i.acc) ? "Partly received" : p.status);

/** Card view of the items (the tables stay as they are). */
export function ItemCards({ mm, cat, onPick }) {
  return <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">{catalogue(mm, cat).map((p) => { const n = need(mm, p.code); const st = !n.qty ? "out" : n.low ? "low" : "normal"; const w = Math.min(100, (n.qty / p.max) * 100);
    return <button key={p.code} type="button" data-card={p.code} onClick={() => onPick && onPick(p.code)} className="rounded-xl border border-slate-200 bg-white p-2 text-left hover:border-[#518efb]"><div className="flex items-center gap-2"><ItemPic code={p.code} size={34} /><div className="min-w-0"><div className="font-mono text-[11px] text-slate-500" data-no-i18n>{p.code}</div><div className="truncate text-[12.5px] font-bold text-slate-800">{p.name}</div></div></div>
      <div className="mt-1.5 flex items-baseline justify-between"><b className="text-[18px] tabular-nums text-slate-900">{n.qty}</b><Pill v={STATE_LABEL[st]} /></div>
      <div className="relative mt-1 h-1.5 rounded bg-slate-100"><i className="absolute inset-y-0 left-0 rounded" style={{ width: w + "%", background: LOOK[st][1] }} /><i className="absolute -inset-y-0.5 w-0.5 bg-slate-700" style={{ left: (p.min / p.max) * 100 + "%" }} /></div>
      <div className="mt-1 text-[11px] text-slate-500"><span>Min</span> {p.min} · <span>Max</span> {p.max}{n.cov > 0 && <> · <span>On order</span> {n.cov}</>}</div></button>; })}</div>;
}

// ---------- the scanner ----------
/** Camera on demand, a picture from the phone, a keyboard scanner or typing, or a simulated scan. Gives the raw text. */
export function Scanner({ onText, simulate, label = "Type or scan the bin code", simLabel = "Pick a bin to simulate the scan" }) {
  const mm = useMm(); const [cam, setCam] = useState(false); const [msg, setMsg] = useState(""); const [v, setV] = useState(""); const video = useRef(null); const stream = useRef(null); const file = useRef(null); const alive = useRef(true);
  const stop = () => { (stream.current ? stream.current.getTracks() : []).forEach((t) => t.stop()); stream.current = null; if (alive.current) setCam(false); };
  useEffect(() => { alive.current = true; const h = () => { if (document.hidden) stop(); }; document.addEventListener("visibilitychange", h); return () => { alive.current = false; document.removeEventListener("visibilitychange", h); stop(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const decode = async (src, w, h) => { const k = Math.min(1, 1000 / Math.max(w, h)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height); const mod = await import("./vendor/jsQR"); const r = (mod.default || mod)(d.data, d.width, d.height); return r && r.data; };
  const start = async () => {
    setMsg(""); if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setMsg("This phone or browser has no camera for scanning. Type the code or pick a bin."); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } }); if (!alive.current) { s.getTracks().forEach((t) => t.stop()); return; } stream.current = s; setCam(true);
      setTimeout(async () => { const el = video.current; if (!el || stream.current !== s) return; el.srcObject = s; try { await el.play(); } catch (e) { /* closed */ }
        const loop = async () => { if (stream.current !== s) return; if (el.videoWidth) { const t = await decode(el, el.videoWidth, el.videoHeight).catch(() => null); if (stream.current !== s) return; if (t) { stop(); onText(t); return; } } setTimeout(loop, 180); }; loop(); }, 60);
    } catch (e) { setMsg("The camera was not allowed. Type the code or pick a bin."); }
  };
  const pic = async (f) => { setMsg(""); if (!f) return; if (!/^image\/(png|jpeg)$/.test(f.type)) { setMsg("Use a PNG or JPG picture."); return; } const url = URL.createObjectURL(f); try { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); const t = await decode(im, im.naturalWidth, im.naturalHeight); if (t) onText(t); else setMsg("No QR code found in this picture."); } catch (e) { setMsg("No QR code found in this picture."); } finally { URL.revokeObjectURL(url); if (file.current) file.current.value = ""; } };
  const go = () => { if (v.trim()) { onText(v); setV(""); } }; const opts = simulate || mm.wh.bins.filter((b) => b.wh === WH).map((b) => ({ value: binQr(b.code), label: `${b.code} · ${b.item ? (isNeedle(b.item) ? itemOf(mm, b.item).name : b.item) : "—"} · ${b.qty}` }));
  return <div className="space-y-2">
    {cam && <div className="relative overflow-hidden rounded-xl bg-black"><video ref={video} className="aspect-[4/3] w-full object-cover" muted playsInline /><div className="pointer-events-none absolute inset-[18%] rounded-xl border-2 border-cyan-300" /><button onClick={stop} className="absolute right-2 top-2 rounded-lg bg-white/90 px-2.5 py-1 text-[12.5px] font-semibold text-slate-800">Stop camera</button></div>}
    <div className="grid grid-cols-2 gap-2"><Btn tone="navy" className="!py-2.5" onClick={cam ? stop : start}><Camera size={16} /> {cam ? "Stop camera" : "Open camera"}</Btn><Btn className="!py-2.5" onClick={() => file.current && file.current.click()}><ImageIcon size={16} /> QR picture</Btn></div>
    <input ref={file} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => pic(e.target.files[0])} />
    <div className="flex gap-2"><Input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }} placeholder={label} autoCapitalize="characters" autoComplete="off" /><Btn onClick={go}>OK</Btn></div>
    <Sel value="" onChange={(x) => x && onText(x)} placeholder={simLabel} options={opts} />
    {msg && <div className="text-[12.5px] text-red-700">{msg}</div>}
  </div>;
}

// ---------- QR labels ----------
function labelPng(canvas, code) { const c = document.createElement("canvas"); c.width = 640; c.height = 780; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 780); g.imageSmoothingEnabled = false; g.drawImage(canvas, 20, 20, 600, 600); g.fillStyle = "#000"; g.textAlign = "center"; g.font = "700 74px Arial"; g.fillText(code, 320, 695); g.font = "400 34px Arial"; g.fillText("YTM · " + WH, 320, 750); return c.toDataURL("image/png"); }
export function QrLabels({ open, onClose }) {
  const mm = useMm(); const box = useRef(null); const codes = mm.wh.bins.filter((b) => b.wh === WH).map((b) => b.code);
  const png = (code) => labelPng(box.current.querySelector(`[data-qr="${code}"] canvas`), code);
  const save = (code) => { const a = document.createElement("a"); a.href = png(code); a.download = `${WH}-${code}.png`; document.body.appendChild(a); a.click(); a.remove(); };
  const print = () => { const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0"; document.body.appendChild(f); const d = f.contentDocument; d.open(); d.write(`<title>${WH} QR</title><style>@page{size:A4;margin:10mm}body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}img{width:100%;border:1px dashed #999;break-inside:avoid}</style>${codes.map((c) => `<img src="${png(c)}">`).join("")}`); d.close(); setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 400); };
  return <Modal open={open} onClose={onClose} title="QR labels · WH-01" width={860} foot={<><Btn onClick={onClose}>Close</Btn><Btn tone="navy" onClick={print}><Printer size={14} /> Print all 18</Btn></>}>
    <div className="mb-2 text-[12.5px] text-slate-600">Tap a label to download it as a PNG. The code holds only the bin address, never the item or the quantity.</div>
    <div ref={box} className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">{codes.map((c) => <button key={c} data-qr={c} onClick={() => save(c)} title="Download" className="rounded-lg border border-slate-200 bg-white p-1.5 text-center hover:border-[#2469df]"><QRCodeCanvas value={binQr(c)} size={592} level="M" marginSize={4} style={{ width: "100%", height: "auto" }} /><div className="font-mono text-[13px] font-bold text-slate-900" data-no-i18n>{c}</div><div className="flex items-center justify-center gap-1 text-[11px] text-slate-500"><Download size={11} /><span data-no-i18n>{WH}</span></div></button>)}</div>
  </Modal>;
}

// ---------- Receive / Issue / Transfer on the phone ----------
const OPS = [["Receive", PackagePlus, "#059669"], ["Issue", PackageMinus, "#ea580c"], ["Transfer", ArrowLeftRight, "#2469df"]];
const BinPick = ({ mm, title, code, onScan, onClear, hint }) => { const [open, setOpen] = useState(!code); const [err, setErr] = useState(""); const b = code && bin(mm, code); useEffect(() => { setOpen(!code); }, [code]);
  return <div className="rounded-xl border border-slate-200 bg-white p-2.5"><div className="flex items-center gap-2"><ScanLine size={15} className="text-[#2469df]" /><b className="text-[13px]">{title}</b>{b && !open && <><span className="ml-auto font-mono text-[14px] font-bold text-[#1e3a6e]" data-no-i18n>{code}</span><button className="text-[12px] font-semibold text-[#2469df]" onClick={() => { onClear(); setOpen(true); }}>Rescan</button></>}</div>
    {b && !open && <div className="mt-1 text-[12px] text-slate-600">{b.item ? <><span data-no-i18n>{b.item} · </span><span>{itemOf(mm, b.item).name}</span> · <b>{b.qty}</b></> : <span>Empty bin</span>}</div>}
    {open && <div className="mt-2">{hint && <div className="mb-1.5 text-[12px] text-slate-500">{hint}</div>}<Scanner onText={(t) => { const r = readBin(mm, t); if (r.err) { setErr(r.err); return; } setErr(""); onScan(r.code); }} /><div className="mt-1.5"><Err e={err} /></div></div>}</div>; };

/** open: null or { op, from, to, po, item, ticket, req }. One screen, one hand: document → bin → quantity → confirm. */
export function ScanPhone({ open, onClose }) {
  if (!open) return null; return <PhoneForm key={open.k || "x"} init={open} onClose={onClose} />;
}
function PhoneForm({ init, onClose }) {
  const s = useYtm(); const mm = mmOf(s); const [op, setOp] = useState(init.op || "Receive"); const [f, setF] = useState(() => blank(init)); const [key, setKey] = useState(newKey); const [err, setErr] = useState(""); const [done, setDone] = useState(null);
  function blank(i = {}) { return { from: i.from || "", to: i.to || "", po: i.po ? `${i.po}|${i.item}` : "", scanned: "", got: "", rej: "0", reason: "", qty: "1", ticket: i.ticket || "", req: i.req || "", machine: "", kind: "whole" }; }
  const set = (o) => { setErr(""); setF((x) => ({ ...x, ...o })); }; const pickOp = (k) => { setOp(k); setErr(""); setDone(null); setKey(newKey()); setF(blank(k === "Receive" ? { to: f.to || f.from } : { from: f.from || f.to })); };
  useEffect(() => { const h = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", h); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { window.removeEventListener("keydown", h); document.body.style.overflow = o; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = useMemo(() => mm.prs.filter((p) => p.status === "PO Issued").flatMap((p) => p.items.filter((i) => left(i) > 0 && itemOf(mm, i.code)).map((i) => ({ p, i, value: `${p.po}|${i.code}` }))), [mm, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = lines.find((l) => l.value === f.po); const a = f.from && bin(mm, f.from); const b = f.to && bin(mm, f.to);
  const item = op === "Receive" ? line && line.i.code : a && a.item; const p = item && itemOf(mm, item); const unit = (p && p.unit) || "pc"; const needle = item && isNeedle(item);
  const got = Number(f.got || (line ? left(line.i) : 0)); const rej = Number(f.rej || 0); const acc = got - rej; const qty = op === "Receive" ? acc : needle && op === "Issue" ? 1 : Number(f.qty);
  const tickets = op === "Issue" && item && !needle ? s.repairs.filter((r) => r.status !== "Completed" && fitsMachine(item, s.machines.find((m) => m.no === r.machine))) : [];
  const machs = op === "Issue" && needle ? s.machines.filter((m) => m.usage === "In Used" && fitsMachine(item, m)).slice(0, 60) : [];
  const ok = Number.isInteger(qty) && qty > 0; const t0 = item ? onHand(mm, item) : 0; const t1 = op === "Receive" ? t0 + (ok ? qty : 0) : op === "Issue" ? t0 - (ok ? qty : 0) : t0;
  const confirm = () => {
    const r = op === "Receive" ? (!line ? { err: "noPo" } : runStock(receive, { key, po: line.p.po, item, scanned: f.scanned || "?", delivered: got, accepted: acc, rejected: rej, reason: f.reason, to: f.to }))
      : op === "Transfer" ? runStock(transfer, { key, from: f.from, to: f.to, qty })
        : !a ? { err: "noBin" } : needle ? (f.kind === "missing" ? { err: "hold" } : runStock(issueNeedle, { key, machine: f.machine, operator: "Chea Sreypov", item, kind: f.kind, from: f.from })) : runStock(issuePart, { key, ticket: f.ticket, item, qty, from: f.from, req: f.req || undefined });
    if (r.err) { setErr(r.err); return; } setErr(""); setDone(r);
  };
  const box = "rounded-xl border border-slate-200 bg-white p-2.5"; const Row = ({ l, x, y, strong }) => <div className="flex justify-between gap-2 py-0.5 text-[12.5px]"><span className="text-slate-600">{l}</span><span className={"tabular-nums " + (strong ? "font-extrabold text-slate-900" : "font-semibold")}>{x} → {y}</span></div>;
  const tone = OPS.find((o) => o[0] === op)[2];
  return <div className="fixed inset-0 z-[320] flex items-stretch justify-center bg-black/50 sm:items-center sm:p-3" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label="YTM Mobile" data-phone className="flex w-full flex-col bg-[#f3f6fb] sm:h-[min(820px,94vh)] sm:max-w-[400px] sm:overflow-hidden sm:rounded-[30px] sm:border-[9px] sm:border-slate-900" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-2 px-3 py-2.5 text-white" style={{ background: tone }}><b className="text-[15px]">YTM Mobile</b><span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">{ROLE_NAME[needle && op === "Issue" ? "controller" : "storekeeper"]}</span><span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">DEMO</span><button onClick={onClose} className="ml-auto p-1" aria-label="Close"><X size={20} /></button></div>
      <div className="grid grid-cols-3 gap-1.5 p-2.5">{OPS.map(([k, I, c]) => <button key={k} onClick={() => pickOp(k)} aria-pressed={op === k} className={"flex flex-col items-center gap-0.5 rounded-xl border-2 py-2 text-[13px] font-bold " + (op === k ? "text-white" : "border-slate-200 bg-white text-slate-700")} style={op === k ? { background: c, borderColor: c } : null}><I size={18} />{k}</button>)}</div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 pb-2.5 text-slate-800">
        {done ? <DonePhone r={done} op={op} unit={unit} onMore={() => { setDone(null); setKey(newKey()); setF(blank()); }} onClose={onClose} /> : <>
          {op === "Receive" && <div className={box}><Field label="Purchase order"><Sel value={f.po} onChange={(v) => set({ po: v, got: "", scanned: "" })} placeholder={lines.length ? "Scan or pick the PO" : "No PO is waiting for goods"} options={lines.map((l) => ({ value: l.value, label: `${l.p.po} · ${l.i.code} · ${left(l.i)}` }))} /></Field>
            {line && <><div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px] text-slate-500">{[["Ordered", line.i.qty], ["Accepted before", line.i.acc || 0], ["Still to come", left(line.i)]].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 py-1"><b className="block text-[16px] text-slate-900 tabular-nums">{v}</b><span>{k}</span></div>)}</div>
              <div className="mt-2"><Field label="Item code on the box"><div className="flex gap-1.5"><Input value={f.scanned} onChange={(e) => set({ scanned: e.target.value })} placeholder={item} autoComplete="off" /><Btn tone="navy" onClick={() => set({ scanned: item })}><ScanLine size={14} /> Scan</Btn></div></Field></div></>}</div>}
          {op !== "Receive" && <BinPick mm={mm} title="From bin" code={f.from} onScan={(c) => set({ from: c, ticket: init.ticket || "", machine: "" })} onClear={() => set({ from: "" })} />}
          {op === "Issue" && a && a.item && (needle ? <div className={box + " space-y-2"}><Field label="Machine" req><Sel value={f.machine} onChange={(v) => set({ machine: v })} placeholder="Scan or pick the machine" options={machs.map((m) => ({ value: m.no, label: `${m.no} · ${m.line} ${m.station}` }))} /></Field><Field label="Old needle returned"><Sel value={f.kind} onChange={(v) => set({ kind: v })} options={Object.entries(OLD).map(([value, label]) => ({ value, label }))} /></Field>{f.kind === "missing" && <div className="rounded-lg bg-red-50 p-2 text-[12px] text-red-800">A piece is missing: no needle goes out. Open the hold on the Needle Control page.</div>}</div>
            : <div className={box}><Field label="Repair ticket" req><Sel value={f.ticket} onChange={(v) => set({ ticket: v })} placeholder={tickets.length ? "Pick ticket" : "No open repair needs this part"} options={tickets.map((r) => ({ value: r.id, label: `${r.id} · ${r.machine}` }))} /></Field></div>)}
          {op !== "Issue" && <BinPick mm={mm} title="To bin" code={f.to} onScan={(c) => set({ to: c })} onClear={() => set({ to: "" })} hint={op === "Transfer" ? "The same item, or an empty bin in the same rack." : "A bin with this item, or an empty bin in the right rack."} />}
          {op === "Receive" && line && <div className={box}><div className="grid grid-cols-2 gap-2"><Field label="Delivered now"><Input type="number" inputMode="numeric" min="1" value={f.got} placeholder={String(left(line.i))} onChange={(e) => set({ got: e.target.value })} /></Field><Field label="Rejected"><Input type="number" inputMode="numeric" min="0" value={f.rej} onChange={(e) => set({ rej: e.target.value })} /></Field></div>
            {rej > 0 && <div className="mt-2"><Field label="Why rejected" req><Input value={f.reason} onChange={(e) => set({ reason: e.target.value })} placeholder="Bent, rusty, wrong size…" /></Field></div>}<div className="mt-2 text-[13px]"><span>Accepted into stock</span> <b className="text-emerald-700 tabular-nums">{acc}</b></div></div>}
          {op !== "Receive" && item && !needle || op === "Transfer" && item ? <div className={box}><Field label="Quantity"><div className="flex items-center gap-2"><Btn className="!px-4 !py-2 !text-[16px]" onClick={() => set({ qty: String(Math.max(1, Number(f.qty) - 1)) })} aria-label="Less">−</Btn><Input type="number" inputMode="numeric" min="1" value={f.qty} onChange={(e) => set({ qty: e.target.value })} className="text-center !text-[17px] font-bold" /><Btn className="!px-4 !py-2 !text-[16px]" onClick={() => set({ qty: String((Number(f.qty) || 0) + 1) })} aria-label="More">+</Btn></div></Field></div> : null}
          {item && ok && (a || b) && <div className={box + " !border-[#93b8f5] !bg-[#f5f9ff]"} data-preview><div className="mb-1 flex items-center gap-2"><ItemPic code={item} size={32} /><div className="min-w-0 text-[12.5px]"><b data-no-i18n>{item}</b><div className="truncate">{p.name}</div></div></div>
            {a && a.item === item && op !== "Receive" && <Row l={f.from} x={a.qty} y={a.qty - qty} />}{b && op !== "Issue" && <Row l={f.to} x={b.qty} y={b.qty + qty} />}<Row l="Total in warehouse" x={t0} y={t1} strong />{op === "Receive" && line && <Row l="PO still to come" x={left(line.i)} y={left(line.i) - acc} />}</div>}
          <Err e={err} />
        </>}
      </div>
      {!done && <div className="border-t border-slate-200 bg-white p-2.5 pl-[74px] sm:pl-2.5">{/* room for the round Yai button on a phone */}<button onClick={confirm} className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[16px] font-bold text-white" style={{ background: tone }}><CheckCircle2 size={18} /> <span>{op === "Receive" ? "Confirm receipt" : op === "Issue" ? "Confirm issue" : "Confirm transfer"}</span></button></div>}
    </div>
  </div>;
}
const DonePhone = ({ r, op, onMore, onClose }) => <div className="rounded-xl border border-emerald-200 bg-white p-4 text-center" data-done><CheckCircle2 size={40} className="mx-auto text-emerald-600" /><div className="mt-1 text-[16px] font-bold">Posted</div><div className="mt-1 flex justify-center gap-2"><Mono v={r.id} />{r.move && <Mono v={r.move.id} />}</div>
  {r.move && <div className="mx-auto mt-3 max-w-[260px]">{Object.entries(r.move.bal).map(([c, [x, y]]) => <div key={c} className="flex justify-between py-0.5 text-[13px]"><span className="font-mono" data-no-i18n>{c}</span><b className="tabular-nums">{x} → {y}</b></div>)}<div className="flex justify-between border-t border-slate-200 py-1 text-[13px]"><span>Total in warehouse</span><b className="tabular-nums">{r.move.total[0]} → {r.move.total[1]}</b></div></div>}
  {op === "Receive" && <div className="text-[12.5px] text-slate-600"><span>PO still to come</span> <b>{r.left}</b></div>}<div className="mt-3 flex justify-center gap-2"><Btn onClick={onMore}>Next scan</Btn><Btn tone="navy" onClick={onClose}>Close</Btn></div></div>;
export { machineName, needlesFor, coverage };
