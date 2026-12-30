// The repair board's own windows (Gamini 2026-12-30), all in the board's black look:
//   QuickReport  — Line Computer mode: tap a green machine → who works there, model, "Report Breakdown"
//   MachinePanel — tap a red / amber / purple machine → slide-over with mechanic, reassign, live timers, spare part
//   WmSoft       — the spare parts shop: Shop Queue (bag → handover QR) and Spare Parts & PO (3 sources, add part, PO)
// They sit inside the board's root, so they also work in full screen and follow the page's language. Rules: ytmShop.js.
import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { X, User, Wrench, Clock3, Timer, UserCog, PackageSearch, PackageCheck, PackagePlus, ShoppingCart, QrCode, Plus, Search, Undo2, CheckCircle2, AlertTriangle, ImageIcon, Play, Info, Truck, Hourglass } from "lucide-react";
import { useYtm, useTick, act, reportProblem, acceptRepair, probText } from "./ytmStore";
import { REPORTERS, IN_CHARGE, LINE_SETUP, workerOf } from "./ytmSeed";
import { problemsFor } from "./ytmRepair";
import { mmOf, runStock, newKey } from "./YtmMachineMgmt";
import { ItemPic } from "./ytmStockUi";
import { ERR, PEOPLE, itemOf, onHand, freeOf, need } from "./ytmStock";
import { SOURCES, WEB, modelOf, rackOf, partsForMachine, partState, reqState, stateText, queueOf, toDo, askPart, addPart, preparePart, unbagPart, handOver, bagQr, createPo, goodsIn, orderOf, assigned, busyWith, freeMechanic, reassign, subName } from "./ytmShop";
import { BASE, LangCtx } from "./ytmUi";

const two = (v) => String(v).padStart(2, "0");
const hms = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600); return (h ? h + ":" : "") + two(Math.floor(t / 60) % 60) + ":" + two(t % 60); };
const hhmm = (t) => (t ? new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—");
const seat = (station) => Number(String(station || "").slice(1)) || station || "—"; // R12 → 12
const useDay = () => { const lang = useContext(LangCtx); return (iso) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString({ km: "km-KH", zh: "zh-CN", vi: "vi-VN", tl: "fil-PH", ms: "ms-MY" }[lang] || "en-GB", { weekday: "short", day: "numeric", month: "short" }) : ""); };
export const TONE = { run: "#22C55E", red: "#EF4444", yel: "#FACC15", part: "#A78BFA" };
const TITLE = { run: "Machine Running", red: "Waiting Repair", yel: "Under Repair", part: "Waiting for Part" };
const LOOK = { prep: ["#38bdf8", Hourglass], bagged: ["#a78bfa", PackageCheck], picked: ["#22c55e", CheckCircle2], closed: ["#94a3b8", X], po: ["#fb923c", Truck], pr: ["#fbbf24", ShoppingCart], out: ["#ef4444", AlertTriangle], missing: ["#ef4444", PackageSearch] };

/** Where a part stands, as a badge; an order also shows its number and day. */
export function PartBadge({ x, long }) {
  const day = useDay(); const [c, I] = LOOK[x.k];
  return <span data-part-state={x.k} className="inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[12px] font-bold" style={{ color: c, borderColor: c + "99", background: c + "1f" }}><I size={13} className="shrink-0" /><span>{stateText(x)}</span>{long && x.k === "po" && <span className="font-mono text-[11px] font-semibold opacity-90" data-no-i18n>{x.po} · {day(x.eta)}</span>}{long && x.k === "pr" && <span className="font-mono text-[11px] opacity-90" data-no-i18n>{x.pr}</span>}</span>;
}
const BT = { red: "bg-red-600 border-red-600 text-white hover:bg-red-500", green: "bg-green-600 border-green-600 text-white hover:bg-green-500", blue: "bg-sky-600 border-sky-600 text-white hover:bg-sky-500", violet: "bg-violet-600 border-violet-600 text-white hover:bg-violet-500", amber: "bg-amber-400 border-amber-400 text-black hover:bg-amber-300", orange: "bg-orange-600 border-orange-600 text-white hover:bg-orange-500", ghost: "bg-transparent border-slate-600 text-slate-200 hover:bg-slate-800" };
const B = ({ tone = "ghost", className = "", children, ...p }) => <button type="button" {...p} className={"inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold leading-tight disabled:cursor-not-allowed disabled:opacity-40 " + BT[tone] + " " + className}>{children}</button>;
const inp = "w-full rounded-lg border border-slate-600 bg-[#0b1220] px-3 py-2 text-[13.5px] text-white outline-none focus:border-sky-400";
const box = "rounded-xl border border-[#334155] bg-[#0b1220] p-3";
const H = ({ I, children, right }) => <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-slate-400"><I size={14} /><span>{children}</span>{right && <span className="ml-auto normal-case tracking-normal">{right}</span>}</div>;
const Row = ({ l, children }) => <div className="flex items-baseline justify-between gap-3 border-b border-[#1e293b] py-1.5 text-[13px] last:border-0"><span className="shrink-0 text-slate-400">{l}</span><span className="min-w-0 text-right font-semibold text-slate-100">{children}</span></div>;
const Oops = ({ e }) => (e ? <div role="alert" className="flex items-start gap-1.5 rounded-lg border border-red-500/60 bg-red-950/60 px-3 py-2 text-[12.5px] text-red-200"><AlertTriangle size={14} className="mt-0.5 shrink-0" /><span>{ERR[e] || e}</span></div> : null);
/** Escape closes the top window only: a pop-up takes the key before the window under it. */
const useEsc = (fn, top) => { const f = useRef(fn); f.current = fn; useEffect(() => { const k = (e) => { if (e.key !== "Escape") return; if (top) e.stopImmediatePropagation(); f.current(); }; window.addEventListener("keydown", k, !!top); return () => window.removeEventListener("keydown", k, !!top); }, [top]); };

/** A dark pop-up. Cancel and the main button stand at the right end. */
function Pop({ title, onClose, children, foot, width = 420, name }) {
  useEsc(onClose, true);
  return <div className="fixed inset-0 z-[320] flex items-center justify-center overflow-y-auto bg-black/70 p-3" onClick={onClose}>
    <div role="dialog" aria-modal="true" data-pop={name} className="my-auto w-full rounded-2xl border border-[#334155] bg-[#0f172a] text-white shadow-2xl" style={{ maxWidth: width }} onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between gap-3 border-b border-[#334155] px-4 py-3"><div className="text-[15.5px] font-bold">{title}</div><button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-300 hover:bg-slate-800"><X size={18} /></button></div>
      <div className="max-h-[72vh] overflow-y-auto p-4">{children}</div>
      {foot && <div className="flex flex-wrap justify-end gap-2 border-t border-[#334155] px-4 py-3">{foot}</div>}
    </div>
  </div>;
}

// ---------- 1 · Line Computer: report a breakdown ----------
export function QuickReport({ m, onClose, onInfo, toast }) {
  const [prob, setProb] = useState(""); const w = workerOf(m.line, m.station); const lead = REPORTERS.find((x) => x.role === "Line Leader" && x.line === m.line); const mech = LINE_SETUP[m.line];
  const probs = problemsFor(m).slice().sort((a, b) => (a.code === "SM7") - (b.code === "SM7") || b.w - a.w);
  const send = () => { const r = reportProblem(m.no, prob, lead ? lead.name : undefined); if (r && r !== "open") toast("Breakdown reported. The line mechanic can see it now."); onClose(); };
  return <Pop name="report" width={470} title={<span className="inline-flex flex-wrap items-center gap-x-2"><span>{m.line}</span><span className="font-mono text-sky-300" data-no-i18n>#{seat(m.station)} · {m.no}</span></span>} onClose={onClose}
    foot={<><B onClick={onInfo} className="mr-auto"><Info size={14} /><span>Machine details</span></B><B onClick={onClose}>Cancel</B><B tone="red" disabled={!prob} onClick={send} data-report><AlertTriangle size={15} /><span>Report Breakdown</span></B></>}>
    <div className="mb-3 flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-900/60 text-emerald-300"><User size={22} /></span><div className="min-w-0"><div className="text-[12px] text-slate-400">Worker at this machine</div><div className="text-[17px] font-bold" data-no-i18n data-worker>{w ? w.name : "—"}</div></div><span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] font-bold" style={{ color: TONE.run }}><i className="h-2 w-2 rounded-full bg-green-500" /><span>Machine Running</span></span></div>
    <div className={box + " mb-3 !py-1.5"}><Row l="Machine">{subName(m.sub)}</Row><Row l="Model"><span data-no-i18n>{m.model}</span></Row>{mech && <Row l="Line mechanic"><span data-no-i18n>{mech.name}</span></Row>}</div>
    <div className="mb-1.5 text-[13px] font-semibold text-slate-200">What is wrong?</div>
    <div className="flex flex-wrap gap-1.5" data-probs>{probs.map((p) => <button key={p.code} type="button" aria-pressed={prob === p.code} onClick={() => setProb(p.code)} className={"min-h-[36px] rounded-full border px-3 py-1 text-[13px] font-semibold " + (prob === p.code ? "border-red-500 bg-red-600 text-white" : "border-slate-600 text-slate-200 hover:bg-slate-800")}>{p.en}</button>)}</div>
  </Pop>;
}

// ---------- 2 · slide-over: one broken machine ----------
export function MachinePanel({ ticket: id, kind, onClose, onShop, onForm, toast }) {
  const s = useYtm(); const mm = mmOf(s); const now = useTick(1000); const [ask, setAsk] = useState(null); const [err, setErr] = useState(""); const [add, setAdd] = useState(false); const [bag, setBag] = useState(null); useEsc(onClose);
  const r = s.repairs.find((x) => x.id === id); if (!r) return null; const m = s.machines.find((x) => x.no === r.machine) || {}; const done = r.status === "Completed"; const end = done ? r.completedAt : now;
  const setup = LINE_SETUP[r.line]; const me = assigned(r); const busy = me && r.status === "Waiting Repair" && busyWith(s, me.id, r.id); const free = freeMechanic(s, r); const moved = (r.moves || []).slice(-1)[0]; const w = workerOf(r.line, r.station);
  const reqs = mm.wh.reqs.filter((q) => q.ticket === r.id && q.status !== "Rejected"); const waits = reqs.some((q) => ["Requested", "Waiting Spare Part", "Prepared"].includes(q.status));
  const tone = done ? TONE.run : TONE[kind]; const fit = ask !== null ? partsForMachine(mm, m) : null;
  const run = (fn, a, msg) => { const x = runStock(fn, a); setErr(x.err || ""); if (!x.err) toast(msg); return x; };
  const send = () => { const x = run(askPart, { key: newKey(), ticket: r.id, item: ask, qty: 1 }, "Part request sent to the shop"); if (!x.err) setAsk(null); };
  return <>
    <div className="fixed inset-0 z-[270] bg-black/45" onClick={onClose} />
    <aside role="dialog" aria-label="Machine details" data-panel={r.machine} className="ytr-slide fixed inset-y-0 right-0 z-[280] flex w-full max-w-[430px] flex-col border-l border-[#334155] bg-[#0f172a] text-white shadow-2xl">
      <div className="border-b-4 px-4 pb-3 pt-3" style={{ borderColor: tone }}>
        <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-x-2"><span className="text-[20px] font-bold">{r.line}</span><span className="font-mono text-[18px] font-bold text-sky-300" data-no-i18n>#{seat(r.station)}</span><span className="font-mono text-[15px] font-bold" data-no-i18n>{r.machine}</span></div><div className="truncate text-[12.5px] text-slate-400"><span>{subName(r.sub)}</span> · <span data-no-i18n>{m.model}</span></div></div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1.5 text-slate-300 hover:bg-slate-800"><X size={20} /></button></div>
        <div className="mt-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[13px] font-bold" style={{ color: tone, borderColor: tone }} data-panel-state={done ? "run" : kind}><i className="h-2 w-2 rounded-full" style={{ background: tone }} /><span>{done ? TITLE.run : TITLE[kind]}</span></div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {[["Breakdown time", end - r.reportedAt, Clock3, tone, "down"], ["Response time", (r.arrivedAt || end) - r.reportedAt, Timer, r.arrivedAt ? "#e2e8f0" : TONE.red, "resp"]].map(([l, v, I, c, k]) => <div key={k} className={box + " !p-2.5"}><div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-400"><I size={14} /><span>{l}</span></div><div className="mt-1 font-mono text-[28px] font-bold leading-none tabular-nums" style={{ color: c }} data-no-i18n data-clock={k}>{hms(v)}</div><div className="mt-1 text-[11.5px] text-slate-400">{k === "down" ? <><span>since</span> <span data-no-i18n>{hhmm(r.reportedAt)}</span></> : r.arrivedAt ? <><span>mechanic came at</span> <span data-no-i18n>{hhmm(r.arrivedAt)}</span></> : <span>mechanic not there yet</span>}</div></div>)}
        </div>

        <div className={box}><H I={Wrench}>Assigned mechanic</H>
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-900/60 text-sky-300"><User size={20} /></span><div className="min-w-0 flex-1"><div className="text-[16px] font-bold" data-no-i18n data-mechanic>{me ? me.name : "—"}</div>
            {setup && <div className="text-[12px] text-slate-400"><span>Line setup:</span> <span>{r.line}</span> → <span data-no-i18n>{setup.name}</span></div>}</div>
            {!done && me && (r.status === "Repairing" ? <span className="text-[12px] font-bold" style={{ color: TONE.yel }}>On this machine</span> : busy ? <span className="text-right text-[12px] font-bold" style={{ color: TONE.red }} data-busy><span>Busy</span><span className="block font-mono text-[11px] font-semibold text-slate-400" data-no-i18n>{busy.machine}</span></span> : <span className="text-[12px] font-bold" style={{ color: TONE.run }}>Free</span>)}</div>
          {moved && <div className="mt-2 rounded-lg bg-slate-800/70 px-2.5 py-1.5 text-[12px] text-slate-300"><span>Reassigned by</span> <span data-no-i18n>{moved.by} · {moved.from} → {moved.to} · {hhmm(moved.at)}</span></div>}
          {!done && <div className={"mt-3 rounded-lg border p-2.5 " + (busy ? "border-amber-400/70 bg-amber-400/10" : "border-[#334155]")}>
            <div className="flex items-center gap-2 text-[12.5px]"><UserCog size={16} className="shrink-0 text-amber-300" /><span className="min-w-0"><b data-no-i18n>{IN_CHARGE.name}</b> <span className="text-slate-400">Mechanic-in-Charge</span></span></div>
            {busy && <div className="mt-1 text-[12.5px] text-amber-200">The line mechanic is on another machine. Send someone who is free.</div>}
            {free ? <B tone={busy ? "amber" : "ghost"} className="mt-2 w-full flex-wrap" data-reassign onClick={() => { act((x) => reassign(x, { id: r.id, to: free.m.id, by: IN_CHARGE.name })); toast("Reassigned to a free mechanic"); }}><span>Reassign to Available Mechanic</span><span data-no-i18n>—</span><span>{free.line}</span><span className="opacity-80" data-no-i18n>({free.m.name})</span></B> : <div className="mt-1 text-[12px] text-slate-400">No other line mechanic is free now.</div>}
          </div>}
        </div>

        <div className={box} data-parts><H I={PackageSearch} right={!done && r.status === "Repairing" && ask === null && <button type="button" onClick={() => { setErr(""); setAsk(""); }} className="text-[12.5px] font-bold text-sky-300 hover:underline" data-ask>Ask for a part</button>}>Spare part</H>
          {!reqs.length && ask === null && <div className="text-[12.5px] text-slate-400">{done ? "No part was needed." : r.status !== "Repairing" ? "The mechanic checks the machine first, then asks for a part here." : r.waitingPart ? "The mechanic waits for a part, but none is asked for yet." : "No part asked for."}</div>}
          <div className="space-y-2">{reqs.map((q) => { const x = reqState(mm, q); return <div key={q.id} data-req={q.id} className="rounded-lg border border-[#334155] p-2">
            <div className="flex items-center gap-2.5"><ItemPic code={q.item} size={44} /><div className="min-w-0 flex-1"><div className="text-[14px] font-bold leading-tight">{q.name}</div><div className="font-mono text-[11.5px] text-slate-400" data-no-i18n>{modelOf(mm, q.item)} · {q.id}</div></div></div>
            <div className="mt-2 flex flex-wrap items-center gap-2"><PartBadge x={x} long />
              <span className="ml-auto flex flex-wrap justify-end gap-1.5">{x.k === "bagged" && <B tone="violet" onClick={() => setBag(q.id)}><QrCode size={14} /><span>Pick up with QR</span></B>}
                {["out", "missing"].includes(x.k) && !done && <PoBtn run={run} code={q.item} qty={q.qty} ticket={r.id} />}</span></div>
          </div>; })}</div>
          {fit && <div className="mt-1 space-y-2">
            <select aria-label="Part" value={ask} onChange={(e) => { setErr(""); setAsk(e.target.value); }} className={inp}><option value="">Choose a part that fits this machine</option>
              <optgroup label="In our list">{fit.own.map((p) => <option key={p.code} value={p.code}>{p.name + " · " + Math.max(0, freeOf(mm, p.code)) + " in stock"}</option>)}</optgroup>
              {fit.web.length > 0 && <optgroup label="Web-Crawled Parts">{fit.web.map((p) => <option key={p.code} value={p.code}>{p.name + " · to order"}</option>)}</optgroup>}</select>
            <div className="flex flex-wrap items-center gap-2"><B onClick={() => setAdd(true)} className="mr-auto" data-addhere><Plus size={14} /><span>Add Missing Part</span></B><B onClick={() => { setAsk(null); setErr(""); }}>Cancel</B><B tone="blue" disabled={!ask} onClick={send} data-send>Send request</B></div>
          </div>}
          {err && <div className="mt-2"><Oops e={err} /></div>}
          {reqs.length > 0 && !done && <button type="button" onClick={() => onShop("queue")} className="mt-2 text-[12.5px] font-semibold text-sky-300 hover:underline" data-openqueue>Open in Shop Queue</button>}
        </div>

        <div className={box + " !py-1.5"}><Row l="Problem">{probText(r)}</Row><Row l="Worker at this machine"><span data-no-i18n>{w ? w.name : "—"}</span></Row><Row l="Reported by"><span data-no-i18n>{r.reporter}</span></Row><Row l="Repair ticket"><span className="font-mono" data-no-i18n>{r.id}</span></Row></div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#334155] p-3">
        <B onClick={onClose}>Close</B>
        {r.status === "Waiting Repair" && me && <B tone="amber" data-accept onClick={() => { acceptRepair(r.id, me.id); toast("Accepted — repair timer started"); }}><Play size={14} /><span>Accept & Start Repair</span></B>}
        {r.status === "Repairing" && <B tone={waits ? "ghost" : "green"} data-complete onClick={() => onForm(r.id)}><CheckCircle2 size={14} /><span>Complete repair</span></B>}
      </div>
    </aside>
    {add && <AddPart ticket={r.id} onClose={() => setAdd(false)} onDone={() => { setAdd(false); setAsk(null); toast("Part added and asked for. The shop can order it now."); }} />}
    {bag && <Handover id={bag} onClose={() => setBag(null)} toast={toast} />}
  </>;
}

const PoBtn = ({ run, code, qty = 1, ticket = "", className = "" }) => <B tone="orange" className={className} data-po={code} onClick={() => run(createPo, { key: newKey(), code, qty, ticket }, "Purchase order created. The repair ticket shows it now.")}><ShoppingCart size={14} /><span>Create Purchase Order (PO)</span></B>;

// ---------- 3 · handover QR ----------
function Handover({ id, onClose, toast }) {
  const s = useYtm(); const mm = mmOf(s); const [err, setErr] = useState(""); const key = useRef(newKey()); const q = mm.wh.reqs.find((x) => x.id === id); if (!q) return null; const done = q.status === "Issued"; const m = s.machines.find((x) => x.no === q.machine) || {};
  const go = () => { const r = runStock(handOver, { key: key.current, id, code: q.code }); if (r.err && !r.dup) { setErr(r.err); return; } setErr(""); toast("Picked up. Stock and the repair ticket are updated."); };
  return <Pop name="handover" title="Handover QR Code" onClose={onClose} width={400} foot={done ? <B tone="green" onClick={onClose} data-done>Done</B> : <><B onClick={onClose}>Close</B><B tone="green" onClick={go} data-scanned><PackageCheck size={15} /><span>Mechanic scanned — hand over</span></B></>}>
    <div className="text-center">
      {done ? <div className="mx-auto flex h-[216px] w-[216px] flex-col items-center justify-center rounded-xl border-2 border-green-500 bg-green-950/40 text-green-400" data-picked><CheckCircle2 size={72} /><b className="mt-2 text-[17px]">Picked up</b><span className="font-mono text-[13px]" data-no-i18n>{hhmm(q.doneAt)}</span></div>
        : <div className="mx-auto w-fit rounded-xl bg-white p-3" data-bagqr={bagQr(q)}><QRCodeSVG value={bagQr(q)} size={192} level="M" /></div>}
      {!done && <div className="mt-2 text-[13px] text-slate-300"><span>Bag code</span> <b className="font-mono text-[20px] tracking-[.2em] text-white" data-no-i18n>{q.code}</b></div>}
    </div>
    <div className={box + " mt-3 !py-1.5"}><Row l="Part">{q.name}</Row><Row l="Quantity"><span data-no-i18n>{q.qty}</span></Row><Row l="For"><span>{m.line}</span> <span className="font-mono" data-no-i18n>· {q.machine} (#{seat(m.station)})</span></Row><Row l="Mechanic"><span data-no-i18n>{q.by}</span></Row><Row l="From rack"><span className="font-mono" data-no-i18n>{q.from}</span></Row></div>
    {!done && <div className="mt-2 text-[12px] text-slate-400">The mechanic scans this code at the shop window. Stock goes down at that moment, not before.</div>}
    {err && <div className="mt-2"><Oops e={err} /></div>}
  </Pop>;
}

// ---------- 4 · + Add Missing Part ----------
/** A chosen photo is made small in this browser and kept with the visitor's demo data; it is not sent anywhere. */
const shrink = (file) => new Promise((ok, no) => { const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => { const k = Math.min(1, 320 / Math.max(i.width, i.height)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.78)); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("picture")); }; i.src = u; });
function AddPart({ ticket = "", onClose, onDone }) {
  const [f, setF] = useState({ name: "", model: "", note: "", photo: "" }); const [err, setErr] = useState(""); const key = useRef(newKey()); const file = useRef(null); const up = (k) => (e) => { const v = e.target.value; setErr(""); setF((x) => ({ ...x, [k]: v })); };
  const save = () => { const r = runStock(addPart, { key: key.current, ticket, ...f }); if (r.err) { setErr(r.err); return; } onDone(r.id); };
  const pick = async (e) => { const x = e.target.files && e.target.files[0]; if (!x) return; try { const photo = await shrink(x); setErr(""); setF((y) => ({ ...y, photo })); } catch (z) { setErr("This picture cannot be opened. Choose a JPG or PNG."); } };
  const lab = "mb-1 block text-[12.5px] font-semibold text-slate-300";
  return <Pop name="add" title="Add Missing Part" onClose={onClose} width={460} foot={<><B onClick={onClose}>Cancel</B><B tone="green" disabled={!f.name.trim()} onClick={save} data-save>{ticket ? "Save and ask for it" : "Save"}</B></>}>
    <div className="space-y-3">
      <div className="flex items-center gap-3"><button type="button" onClick={() => file.current.click()} className="flex h-[96px] w-[96px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-500 text-slate-400 hover:border-sky-400" aria-label="Add a photo">{f.photo ? <img src={f.photo} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={28} />}</button>
        <div className="min-w-0"><B onClick={() => file.current.click()}><ImageIcon size={14} /><span>{f.photo ? "Change photo" : "Add a photo"}</span></B><div className="mt-1.5 text-[12px] text-slate-400">Take a picture of the old part. It stays on this device.</div></div><input ref={file} type="file" accept="image/*" onChange={pick} className="hidden" /></div>
      <label className="block"><span className={lab}>Part name</span><input value={f.name} onChange={up("name")} maxLength={60} className={inp} data-f="name" /></label>
      <label className="block"><span className={lab}>Model number</span><input value={f.model} onChange={up("model")} maxLength={40} className={inp} data-f="model" /></label>
      <label className="block"><span className={lab}>Note for supplier</span><textarea value={f.note} onChange={up("note")} maxLength={200} rows={2} className={inp} data-f="note" /></label>
      {err && <Oops e={err} />}
    </div>
  </Pop>;
}

// ---------- 5 · WM Soft ----------
export const shopTodo = (s) => { mmOf(s); return toDo(queueOf(s)); };
export function WmSoft({ tab, setTab, onClose, onMachine, toast }) {
  const s = useYtm(); const mm = mmOf(s); const now = useTick(15000); const rows = queueOf(s); const n = toDo(rows); const [bag, setBag] = useState(null); const [err, setErr] = useState(""); useEsc(onClose);
  const run = (fn, a, msg) => { const x = runStock(fn, a); setErr(x.err || ""); if (!x.err) toast(msg); return x; };
  const tb = (k, l, c) => <button type="button" role="tab" data-tab={k} aria-selected={tab === k} onClick={() => { setErr(""); setTab(k); }} className={"inline-flex items-center gap-2 border-b-[3px] px-3 pb-2 pt-1.5 text-[14.5px] font-bold " + (tab === k ? "border-sky-400 text-white" : "border-transparent text-slate-400 hover:text-white")}><span>{l}</span>{c > 0 && <span className="min-w-[20px] rounded-full bg-red-600 px-1.5 text-center text-[12px] text-white" data-no-i18n>{c}</span>}</button>;
  return <div role="dialog" aria-label="WM Soft" data-wm={tab} className="fixed inset-0 z-[290] flex flex-col bg-[#05080f] text-white">
    <div className="border-b border-[#334155] px-3 pt-2.5 md:px-5">
      <div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-[13px] font-extrabold" data-no-i18n>WM</span><div className="min-w-0"><div className="text-[17px] font-bold leading-tight" data-no-i18n>WM Soft</div><div className="text-[12px] text-slate-400"><span>Spare Parts Shop</span> · <span>Shop controller</span> <span data-no-i18n>{PEOPLE.storekeeper}</span></div></div>
        <button type="button" onClick={onClose} aria-label="Close" className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-1.5 text-[13px] font-semibold text-slate-200 hover:bg-slate-800"><X size={16} /><span className="hidden sm:inline">Close</span></button></div>
      <div role="tablist" className="mt-1.5 flex gap-1">{tb("queue", "Shop Queue", n)}{tb("parts", "Spare Parts & PO", 0)}</div>
    </div>
    {err && <div className="px-3 pt-3 md:px-5"><Oops e={err} /></div>}
    <div className="flex-1 overflow-y-auto p-3 md:p-5">{tab === "queue" ? <Queue mm={mm} rows={rows} now={now} run={run} onBag={setBag} onMachine={onMachine} /> : <Catalogue mm={mm} rows={rows} run={run} toast={toast} />}</div>
    {bag && <Handover id={bag} onClose={() => setBag(null)} toast={toast} />}
  </div>;
}

const Stock = ({ mm, code }) => { const p = itemOf(mm, code); const q = onHand(mm, code); const bagged = q - freeOf(mm, code); const min = p ? p.min : 0; const c = q <= 0 ? TONE.red : q < min ? TONE.yel : TONE.run; const top = Math.max(p ? p.max : 0, q, 1);
  return <div data-stock={q}><div className="flex items-baseline gap-1.5"><b className="text-[20px] leading-none tabular-nums" style={{ color: c }} data-no-i18n>{q}</b><span className="text-[12px] text-slate-300">in stock</span>{min > 0 && <span className="text-[11.5px] text-slate-400"><span>Min</span> <span data-no-i18n>{min}</span></span>}</div><div className="mt-1 h-1.5 rounded-full bg-slate-800"><div className="h-full rounded-full" style={{ width: Math.min(100, (q / top) * 100) + "%", background: c }} /></div>{bagged > 0 && <div className="mt-1 text-[11.5px] text-violet-300"><span data-no-i18n>{bagged}</span> <span>bagged</span></div>}</div>; };

function Queue({ mm, rows, now, run, onBag, onMachine }) {
  const cols = [["To prepare", rows.filter((r) => r.x.k === "prep"), "#38bdf8", "Nothing to prepare."], ["Bagged — ready to pick up", rows.filter((r) => r.x.k === "bagged"), "#a78bfa", "No bag is waiting."], ["Out of stock and on order", rows.filter((r) => ["out", "missing", "po", "pr"].includes(r.x.k)), "#fb923c", "Nothing is missing."]];
  const gone = mm.wh.reqs.filter((q) => q.status === "Issued").slice(0, 6);
  return <>
    <div className="grid items-start gap-3 lg:grid-cols-3">{cols.map(([title, xs, c, none], i) => <section key={title} data-col={i} className="rounded-xl border border-[#334155] bg-black/40 p-2.5"><div className="mb-2 flex items-center gap-2 border-b-2 pb-1.5 text-[14px] font-bold" style={{ borderColor: c }}><span>{title}</span><span className="ml-auto rounded-full px-2 text-[12.5px]" style={{ background: c + "33", color: c }} data-no-i18n>{xs.length}</span></div>
      {!xs.length && <div className="py-6 text-center text-[13px] text-slate-400">{none}</div>}
      <div className="space-y-2.5">{xs.map(({ q, t, x }) => <article key={q.id} data-card={q.id} className={box}>
        <div className="flex flex-wrap items-baseline gap-x-1.5 text-[14.5px] font-bold"><button type="button" onClick={() => onMachine(q.machine)} className="text-sky-300 hover:underline"><span>{t.line}</span> <span className="font-mono" data-no-i18n>· {q.machine} (#{seat(t.station)})</span></button><span className="ml-auto text-[12px] font-semibold text-slate-400" data-no-i18n>{hhmm(q.at)}</span></div>
        <div className="mt-2 flex gap-3"><ItemPic code={q.item} size={84} /><div className="min-w-0 flex-1"><div className="text-[15px] font-bold leading-tight">{q.name}</div><div className="mt-0.5 text-[12.5px] text-slate-400"><span>requested by</span> <b className="text-slate-200" data-no-i18n>{q.by}</b></div>
          <div className="mt-1.5 grid grid-cols-2 gap-x-3 text-[12px]"><span className="text-slate-400">Model number</span><span className="text-slate-400">Rack location</span><b className="font-mono text-[12.5px]" data-no-i18n>{modelOf(mm, q.item)}</b><b className="font-mono text-[12.5px] text-amber-300" data-no-i18n>{rackOf(mm, q.item) || "—"}</b></div></div></div>
        <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-3"><Stock mm={mm} code={q.item} /><span className="text-right text-[12px] text-slate-400"><span>Machine down</span> <b className="font-mono text-red-400" data-no-i18n>{Math.floor((now - t.reportedAt) / 60000)}</b> <span>min</span></span></div>
        <div className="mt-2.5"><PartBadge x={x} long /></div>
        <div className="mt-2.5 flex flex-wrap justify-end gap-2">
          {x.k === "prep" && <B tone="green" data-prepare onClick={() => { const r = run(preparePart, { id: q.id }, "Bagged. The mechanic can pick it up."); if (!r.err) onBag(q.id); }}><PackageCheck size={15} /><span>Mark as Prepared (Bagged)</span></B>}
          {x.k === "bagged" && <><B data-unbag onClick={() => run(unbagPart, { id: q.id }, "Put back on the shelf")}><Undo2 size={14} /><span>Put back</span></B><B tone="violet" onClick={() => onBag(q.id)} data-showqr><QrCode size={15} /><span>Show handover QR</span></B></>}
          {["out", "missing"].includes(x.k) && <PoBtn run={run} code={q.item} qty={q.qty} ticket={q.ticket} />}
          {x.k === "po" && <B tone="green" data-goods onClick={() => run(goodsIn, { key: newKey(), code: q.item }, "Goods received into the rack. The part can be bagged now.")}><PackagePlus size={15} /><span>Goods arrived</span></B>}
          {x.k === "pr" && <Link to={BASE + "/purchase"} className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-600 px-3 text-[13px] font-semibold text-slate-200 hover:bg-slate-800">Open Purchase</Link>}
        </div>
      </article>)}</div></section>)}</div>
    {gone.length > 0 && <div className="mt-4" data-gone><div className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-slate-400">Picked up</div><div className="flex flex-wrap gap-2">{gone.map((q) => <span key={q.id} className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#1e293b] bg-[#0b1220] px-2.5 py-1.5 text-[12.5px]"><CheckCircle2 size={14} className="text-green-500" /><span>{q.name}</span><span className="font-mono text-slate-400" data-no-i18n>{q.machine} · {q.by} · {hhmm(q.doneAt)}</span></span>)}</div></div>}
    <div className="mt-4 text-[12px] text-slate-400">Demo data. Nothing is sent to a real shop or supplier.</div>
  </>;
}

const SRC_COLOR = { stock: "#22c55e", web: "#38bdf8", custom: "#f472b6" }; const SRC_NAME = Object.fromEntries(SOURCES);
function Catalogue({ mm, rows, run, toast }) {
  const [src, setSrc] = useState(""); const [q, setQ] = useState(""); const [add, setAdd] = useState(false); const day = useDay(); const k = q.trim().toLowerCase(); const C = SRC_COLOR;
  const all = [...mm.spares.map((p) => ({ code: p.code, name: p.name, source: p.source || "stock", note: p.note })), ...WEB.filter((w) => !itemOf(mm, w.code))];
  const want = (code) => rows.filter((r) => r.q.item === code); const rank = (p) => (want(p.code).length ? 0 : p.source === "custom" ? 1 : p.source === "stock" && onHand(mm, p.code) <= 0 ? 2 : 3);
  const list = all.filter((p) => (!src || p.source === src) && (!k || [p.code, p.name, modelOf(mm, p.code), rackOf(mm, p.code)].some((v) => String(v).toLowerCase().includes(k)))).map((p, i) => [p, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  return <>
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {[["", "All parts"], ...SOURCES].map(([v, l]) => <button key={v} type="button" data-src={v || "all"} aria-pressed={src === v} onClick={() => setSrc(v)} className="inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3 py-1 text-[13px] font-bold" style={src === v ? { background: C[v] || "#e2e8f0", borderColor: C[v] || "#e2e8f0", color: "#05080f" } : { borderColor: (C[v] || "#94a3b8") + "aa", color: C[v] || "#cbd5e1" }}><span>{l}</span><span className="opacity-75" data-no-i18n>{v ? all.filter((p) => p.source === v).length : all.length}</span></button>)}
      <label className="ml-auto flex min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-600 bg-[#0b1220] px-2.5 sm:max-w-[300px]"><Search size={15} className="text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search part, model or rack" className="w-full bg-transparent py-2 text-[13.5px] outline-none" /></label>
      <B tone="blue" onClick={() => setAdd(true)} data-add><Plus size={15} /><span>Add Missing Part</span></B>
    </div>
    {src === "web" && <div className="mb-3 text-[12.5px] text-slate-400">Sample list for the demo: names, models and prices are made up. A part joins our stock list when someone asks for it or orders it.</div>}
    {!list.length && <div className="py-10 text-center text-[13.5px] text-slate-400">{src === "custom" && !k ? "No custom part yet. Press “Add Missing Part”." : "Nothing found."}</div>}
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{list.map((p) => {
      const own = itemOf(mm, p.code); const ws = want(p.code); const o = orderOf(mm, p.code); const lack = ws.filter((r) => ["out", "missing"].includes(r.x.k)).reduce((a, r) => a + r.q.qty, 0) || 1;
      const none = !own || freeOf(mm, p.code) <= 0; const low = own && own.min > 0 && need(mm, p.code).low; const x = o ? partState(mm, p.code, onHand(mm, p.code) + 1) : { k: own && !own.source ? "out" : "missing" };
      return <article key={p.code} data-part={p.code} className={box + " flex flex-col"}>
        <div className="flex gap-3"><ItemPic code={p.code} pic={p.pic} size={72} /><div className="min-w-0 flex-1"><div className="text-[14.5px] font-bold leading-tight">{p.source === "custom" ? <span data-no-i18n>{p.name}</span> : p.name}</div><div className="mt-0.5 font-mono text-[12px] text-slate-400" data-no-i18n>{modelOf(mm, p.code)}</div><span className="mt-1.5 inline-block rounded px-1.5 py-0.5 text-[11px] font-bold" style={{ background: C[p.source] + "26", color: C[p.source] }}>{SRC_NAME[p.source]}</span></div></div>
        <div className="mt-2.5 grid grid-cols-2 items-start gap-3"><Stock mm={mm} code={p.code} /><div className="text-[12px]"><div className="text-slate-400">Rack location</div><b className="font-mono text-[13px] text-amber-300" data-no-i18n>{rackOf(mm, p.code) || "—"}</b></div></div>
        {p.note && <div className="mt-2 text-[12px] text-slate-400"><span>Note for supplier</span>: <span data-no-i18n>{p.note}</span></div>}
        {ws.map((r) => <div key={r.q.id} className="mt-2 rounded-lg border border-violet-500/50 bg-violet-500/10 px-2 py-1 text-[12px] text-violet-200"><span>Needed for</span>: <span>{r.t.line}</span> <span className="font-mono" data-no-i18n>· {r.q.machine} (#{seat(r.t.station)})</span></div>)}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2.5">{o || none ? <PartBadge x={x} /> : low ? <span className="text-[12px] font-bold" style={{ color: TONE.yel }}>Below minimum</span> : null}{o && <span className="font-mono text-[12px] text-slate-400" data-no-i18n>{o.po || o.id}{o.eta ? " · " + day(o.eta) : ""}</span>}
          {!o && (none || low) && <PoBtn run={run} code={p.code} qty={lack} ticket={ws[0] ? ws[0].q.ticket : ""} className="ml-auto" />}</div>
      </article>; })}</div>
    <div className="mt-4 text-[12px] text-slate-400">Demo data. Nothing is sent to a real shop or supplier.</div>
    {add && <AddPart onClose={() => setAdd(false)} onDone={() => { setAdd(false); setSrc("custom"); setQ(""); toast("Part added to the list."); }} />}
  </>;
}
