// YTM — Needle Control · Spare Parts · Purchase (Gamini 2026-12-29, "YTM Foundation"). The registers, tables, filters
// and exports are the ones that were here; new beside them: the WH-01 bin layout with item cards, stock movements,
// the hold with two signatures, part requests, low stock → PR → approval → PO → GRN with roles, phone scanning, and
// the guided demo. All three read one stock book (ytmStock.js), so a needle issued here shows at once in Purchase.
import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Wrench, ShoppingCart, Plus, AlertTriangle, ArrowRight, Play, Smartphone, RotateCcw, ShieldCheck, PackagePlus, Info } from "lucide-react";
import { useYtm, slotsOf, ME, today0, isoD } from "./ytmStore";
import { SUBTYPES, REPORTERS, SUPPLIERS, BUILDINGS, blocksOf } from "./ytmSeed";
import { PRICE } from "./ytmSuggest";
import { Page, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, DataTable, useToast, MachineScan, BASE, fmtT } from "./ytmUi";
import { mmOf, runStock, resetStock, newKey } from "./YtmMachineMgmt";
import { REQ_OPEN, ERR, OLD, PEOPLE, ROLE_NAME, CLOSED, NEEDLE_PRICE, itemOf, bin, binsOf, onHand, isNeedle, need, shortages, left, needlesFor, partsFor, issueNeedle, issueAfterHold, signHold, requestPart, issuePart, dropRequest, raisePr, decidePr, resubmitPr, issuePo, cancelPo, trail } from "./ytmStock";
import { Pill, Tabs, Err, ItemPic, BinLayout, ScanPhone, prState } from "./ytmStockUi";
const StockDemo = lazy(() => import("./demo/StockDemo"));

const SEW = BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id));
const sum = (items) => items.reduce((a, i) => a + i.qty * i.price, 0);
const usd = (v) => "$" + v.toFixed(2);
const stockState = (p) => (p.qty < p.min ? "Low" : p.max && p.qty > p.max ? "Over" : "In stock");
const isToday = (t) => t >= today0();
const binOpts = (mm, item) => binsOf(mm, item).map((b) => ({ value: b.code, label: `${b.code} · ${b.qty}` }));
const firstBin = (mm, item) => { const bs = binsOf(mm, item); return (bs.find((b) => b.qty > 0) || bs[0] || {}).code || ""; };

/** Guided demo, phone scan, demo rules and reset: the same small bar on the three pages. */
function useStockBar(scene) {
  const [sp, setSp] = useSearchParams(); const [phone, setPhone] = useState(null); const [ask, setAsk] = useState(false); const [toast, toastNode] = useToast(); const demo = sp.get("demo") === "stock";
  const setDemo = (on) => { const n = new URLSearchParams(sp); if (on) n.set("demo", "stock"); else n.delete("demo"); setSp(n, { replace: !on }); };
  const openPhone = (op, o = {}) => setPhone({ op, k: newKey(), ...o });
  const btns = <><Btn tone="blue" onClick={() => setDemo(true)}><Play size={14} /> Guided demo</Btn><Btn tone="navy" onClick={() => openPhone(scene === "po" ? "Receive" : "Issue")}><Smartphone size={14} /> Phone scan</Btn></>;
  const foot = <div className="mt-4 flex flex-wrap items-start gap-2 text-[12px] text-slate-600"><details className="flex-1 min-w-[260px] rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"><summary className="cursor-pointer font-semibold text-amber-900"><Info size={13} className="mr-1 inline" /><span>Demo rules — the supervisor has not approved them yet</span></summary><ul className="mt-1 list-disc space-y-0.5 pl-5">
    <li>A missing needle piece is held until QA and the supervisor both sign.</li><li>A spare part is tied to a repair ticket and leaves stock when the storekeeper confirms.</li><li>Below minimum: the store asks (PR), the manager approves, Purchasing sends the PO.</li><li>Goods can arrive in several deliveries; each GRN adds only the accepted pieces.</li><li>The bin is scanned to receive and to issue; both bins are scanned for a transfer.</li></ul></details>
    <Btn onClick={() => setAsk(true)}><RotateCcw size={13} /> Reset these 3 pages</Btn></div>;
  const node = <>{demo && <Suspense fallback={null}><StockDemo start={scene} onClose={() => setDemo(false)} /></Suspense>}<ScanPhone open={phone} onClose={() => setPhone(null)} />
    <Modal open={ask} onClose={() => setAsk(false)} title="Reset these 3 pages?" width={440} foot={<><Btn onClick={() => setAsk(false)}>Cancel</Btn><Btn tone="red" onClick={() => { resetStock(); setAsk(false); toast("Needles, spare parts and purchase are back to the start"); }}>Reset</Btn></>}><div className="text-[13.5px]">Needle Control, Spare Parts and Purchase go back to the starting demo stock. Machines, repairs and maintenance stay as they are.</div></Modal>{toastNode}</>;
  return { btns, foot, node, openPhone };
}
const moveCols = [
  { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "op", label: "Movement", render: (r) => <Pill v={r.op} /> }, { key: "item", label: "Item", render: (r) => <Mono v={r.item} /> },
  { key: "qty", label: "Qty", right: true }, { key: "from", label: "From bin", value: (r) => r.from || "—" }, { key: "to", label: "To bin", value: (r) => r.to || "—" }, { key: "total", label: "Total before → after", value: (r) => `${r.total[0]} → ${r.total[1]}` },
  { key: "ref", label: "Document", render: (r) => <Mono v={r.ref} />, value: (r) => r.ref }, { key: "by", label: "By" }];
const Moves = ({ rows, name }) => <DataTable name={name} rows={rows} cols={moveCols} empty="No movement yet." />;

// ---------- 4 · Needle Control ----------
export function NeedleControl() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast(); const bar = useStockBar("needle");
  const [tab, setTab] = useState("register"); const [neu, setNeu] = useState(null); const [hold, setHold] = useState(null); const [err, setErr] = useState("");
  const today = mm.issues.filter((x) => isToday(x.at) && !(x.needs && !x.move)); // a held case has no new needle yet
  const quarantine = mm.issues.filter((x) => x.status === "Quarantine");
  const recon = useMemo(() => mm.needleStock.map((p) => { const mine = today.filter((x) => x.needle === p.name); const out = mine.length; const back = mine.filter((x) => x.old !== "None (first issue)").length; const got = mm.wh.moves.filter((m) => m.op === "Receive" && m.item === p.code && isToday(m.at)).reduce((a, m) => a + m.qty, 0); return { ...p, opening: p.qty + out - got, out, back, closing: p.qty, first: mine.filter((x) => x.kind === "New issue").length }; }), [mm.needleStock, mm.wh.moves, today]);
  const machine = neu && s.machines.find((m) => m.building === neu.building && m.line === neu.line && m.station === neu.station); const fits = machine ? needlesFor(mm, machine) : [];
  const upd = (o) => { setErr(""); setNeu((x) => { const y = { ...x, ...o }; if ("station" in o || "line" in o || "building" in o) { const m = s.machines.find((z) => z.building === y.building && z.line === y.line && z.station === y.station); const f = m ? needlesFor(mm, m) : []; y.item = f.some((p) => p.code === y.item) ? y.item : (f[0] || {}).code || ""; y.from = firstBin(mm, y.item); } if ("item" in o) y.from = firstBin(mm, o.item); return y; }); };
  const start = () => { setErr(""); const m = s.machines.find((x) => x.sub === "SGLS-1N" && x.building === "A" && x.usage === "In Used"); setNeu({ key: newKey(), building: m ? m.building : "A", line: m ? m.line : "Line 1", station: m ? m.station : "", operator: REPORTERS[1].name, item: "ND-DB11", from: firstBin(mm, "ND-DB11"), kind: "whole", scan: false }); };
  const save = () => {
    if (!machine) { setErr("noMachine"); return; }
    const r = runStock(issueNeedle, { key: neu.key, machine: machine.no, operator: neu.operator, item: neu.item, kind: neu.kind, from: neu.from });
    if (r.err) { setErr(r.err); return; } toast(r.hold ? "On hold — QA and the supervisor were told. No new needle yet." : "Needle issued and logged"); setNeu(null); if (r.hold) setHold(r.id);
  };
  const h = hold && mm.issues.find((x) => x.id === hold); const b = neu && neu.from && bin(mm, neu.from);
  return <Page crumbs={[["Needle Control"]]} title="Needle Control" km="ការគ្រប់គ្រងម្ជុល" right={<div className="flex flex-wrap gap-2">{bar.btns}<Btn tone="orange" onClick={start}><Plus size={14} /> Issue / exchange needle</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
      <Stat label="Issued today" value={today.length} tone="blue" /><Stat label="Broken today" value={mm.issues.filter((x) => isToday(x.at) && x.old.startsWith("Broken")).length} tone="amber" />
      <Stat label="On hold (piece missing)" value={quarantine.length} tone={quarantine.length ? "red" : "green"} /><Stat label="Needle types below minimum" value={mm.needleStock.filter((p) => p.qty < p.min).length} tone="orange" />
    </div>
    {quarantine.length > 0 && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800 flex flex-wrap items-center gap-2"><AlertTriangle size={16} /> <span><b>{quarantine.length}</b> <span>needle cases on hold: a piece is missing. Keep the bundle back and run the metal detector.</span></span><Btn className="ml-auto" onClick={() => setHold(quarantine[0].id)}>Open the hold</Btn></div>}
    <ShortBar mm={mm} cat="needle" />
    <Tabs at={tab} set={setTab} tabs={[["register", "Issue & exchange register", mm.issues.length], ["broken", "Broken needles", s.needles.length], ["stock", "Stock & daily reconciliation", mm.needleStock.length], ["bins", "Bin layout"], ["moves", "Stock movements", mm.wh.moves.filter((m) => isNeedle(m.item)).length]]} />
    {tab === "register" && <DataTable name="needle-register" rows={mm.issues} onRow={(r) => { if (r.status === "Quarantine" || r.needs) setHold(r.id); }} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "where", label: "Line / station", value: (r) => r.line + " " + r.station },
      { key: "operator", label: "Operator" }, { key: "needle", label: "Needle" }, { key: "kind", label: "Type" }, { key: "old", label: "Old needle returned" },
      { key: "status", label: "Status", value: (r) => (r.status === "Quarantine" ? "Hold" : r.status), render: (r) => <Pill v={r.status === "Quarantine" ? "Hold" : r.status} /> }, { key: "by", label: "Needle controller" },
      { key: "x", label: "", csv: () => "", render: (r) => (r.status === "Quarantine" ? <span className="text-red-700 text-[12px] font-semibold">Sign</span> : r.needs ? <span className="text-emerald-700 text-[12px] font-semibold">Give needle</span> : null) }]} />}
    {tab === "broken" && <DataTable name="broken-needles" rows={s.needles} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "machine", label: "Machine", render: (r) => <Mono v={r.machine} /> },
      { key: "where", label: "Line / station", value: (r) => r.line + " " + r.station }, { key: "pieces", label: "All pieces found?" }, { key: "mechanic", label: "Mechanic" }, { key: "qc", label: "QC" }]} />}
    {tab === "stock" && <DataTable name="needle-stock" rows={recon} search={false} cols={[
      { key: "code", label: "Code", render: (r) => <Mono v={r.code} /> }, { key: "name", label: "Needle" }, { key: "use", label: "Used for" },
      { key: "opening", label: "Opening", right: true }, { key: "out", label: "Issued today", right: true }, { key: "back", label: "Old returned", right: true },
      { key: "closing", label: "Closing stock", right: true }, { key: "min", label: "Min", right: true },
      { key: "st", label: "Stock", render: (r) => <Pill v={r.qty < r.min ? "Low" : "In stock"} /> }, { key: "ok", label: "Reconciled", value: (r) => (r.out === r.back + r.first ? "Yes" : "Check") }]} />}
    {tab === "bins" && <BinLayout first="N" onOp={bar.openPhone} />}
    {tab === "moves" && <Moves name="needle-movements" rows={mm.wh.moves.filter((m) => isNeedle(m.item))} />}
    {bar.foot}
    <Modal open={!!neu} onClose={() => setNeu(null)} title="Issue / exchange needle" foot={<><Btn onClick={() => setNeu(null)}>Cancel</Btn><Btn tone={neu && neu.kind === "missing" ? "red" : "orange"} onClick={save}>{neu && neu.kind === "missing" ? "Put on hold" : "Confirm issue"}</Btn></>}>
      {neu && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">{neu.scan ? <MachineScan filter={(m) => m.usage === "In Used" && m.type === "SG" && ["A", "B", "C"].includes(m.building)} onFound={(m) => upd({ building: m.building, line: m.line, station: m.station, scan: false })} cta="Find" /> : <Btn tone="navy" onClick={() => upd({ scan: true })}><Smartphone size={14} /> Scan the machine QR</Btn>}</div>
        <Field label="Building"><Sel value={neu.building} onChange={(v) => upd({ building: v, line: blocksOf(v)[0], station: "" })} options={SEW.map((x) => ({ value: x.id, label: x.en }))} /></Field>
        <Field label="Line"><Sel value={neu.line} onChange={(v) => upd({ line: v, station: "" })} options={blocksOf(neu.building).filter((l) => l.startsWith("Line"))} /></Field>
        <Field label="Station" req><Sel value={neu.station} onChange={(v) => upd({ station: v })} options={slotsOf(neu.building, neu.line)} placeholder="Pick station" /></Field>
        <Field label="Operator"><Sel value={neu.operator} onChange={(v) => upd({ operator: v })} options={REPORTERS.map((r) => r.name)} /></Field>
        {machine && <div className="sm:col-span-2 rounded-lg bg-[#f5f9ff] border border-[#cfe0fb] px-3 py-2 text-[12.5px]"><Mono v={machine.no} /> · <span>Needles that fit:</span> <b data-no-i18n>{fits.map((p) => p.name).join(" · ") || "—"}</b></div>}
        <Field label="Old needle returned"><Sel value={neu.kind} onChange={(v) => upd({ kind: v })} options={Object.entries(OLD).map(([value, label]) => ({ value, label }))} /></Field>
        <Field label="Needle"><Sel value={neu.item} onChange={(v) => upd({ item: v })} options={fits.map((p) => ({ value: p.code, label: `${p.name} · ${p.qty}` }))} placeholder="Pick needle" /></Field>
        {neu.kind !== "missing" && neu.item && <><Field label="From bin"><Sel value={neu.from} onChange={(v) => upd({ from: v })} options={binOpts(mm, neu.item)} /></Field>
          {b && <div className="self-end rounded-lg bg-slate-50 px-3 py-2 text-[13px]"><span data-no-i18n>{b.code}</span> <b className="tabular-nums">{b.qty} → {b.qty - 1}</b> · <span>Total in warehouse</span> <b className="tabular-nums">{onHand(mm, neu.item)} → {onHand(mm, neu.item) - 1}</b></div>}</>}
        {neu.kind === "missing" && <div className="sm:col-span-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[12.5px] px-3 py-2">A piece is missing: the bundle is held and goes through the metal detector. QA and the supervisor must both sign before a new needle is given.</div>}
        <div className="sm:col-span-2"><Err e={err} /></div>
      </div>}
    </Modal>
    <HoldWindow key={hold || "none"} r={h} onClose={() => setHold(null)} toast={toast} />{bar.node}{toastNode}
  </Page>;
}
/** The missing-piece case: two signatures, then the replacement needle. */
function HoldWindow({ r, onClose, toast }) {
  const s = useYtm(); const mm = mmOf(s); const [key] = useState(newKey); const [err, setErr] = useState(""); const item = r && (r.item || (mm.needleStock.find((p) => p.name === r.needle) || {}).code); const [from, setFrom] = useState(item ? firstBin(mm, item) : ""); if (!r) return null; const sg = r.sign || {}; const cleared = r.status !== "Quarantine";
  const sign = (role) => { const x = runStock(signHold, { id: r.id, role }); setErr(x.err || ""); if (!x.err && x.rec.status === "OK") toast("Both signed — the hold is open again"); };
  const give = () => { const x = runStock(issueAfterHold, { key, id: r.id, from }); if (x.err) { setErr(x.err); return; } toast("Needle issued and logged"); onClose(); };
  return <Modal open onClose={onClose} title={"Needle case " + r.id} width={520} foot={<><Btn onClick={onClose}>Close</Btn>{cleared && r.needs && <Btn tone="green" onClick={give}>Give the new needle</Btn>}</>}>
    <Kv rows={[["Status", <Pill key="p" v={cleared ? "OK" : "Hold"} />], ["Line / station", r.line + " " + r.station], ["Operator", r.operator], ["Needle", r.needle], ["Old needle returned", r.old]]} />
    <ol className="mt-3 space-y-2">{[["qa", "Metal detector passed, piece found"], ["supervisor", "Bundle may move on"]].map(([role, what]) => <li key={role} className={"flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] " + (sg[role] || cleared ? "border-emerald-200 bg-emerald-50" : "border-slate-200")}><ShieldCheck size={18} className={sg[role] || cleared ? "text-emerald-600" : "text-slate-300"} /><div><b>{ROLE_NAME[role]}</b><div className="text-[12px] text-slate-600">{what}</div>{sg[role] && <div className="text-[11.5px] text-slate-500"><span data-no-i18n>{sg[role].by}</span> · {fmtT(sg[role].at)}</div>}</div>{!sg[role] && !cleared && <Btn className="ml-auto" tone="green" onClick={() => sign(role)}>{role === "qa" ? "Sign as QA" : "Sign as supervisor"}</Btn>}</li>)}</ol>
    {!cleared && <div className="mt-2 text-[12.5px] text-slate-600">No new needle leaves the store while this case is on hold.</div>}
    {cleared && r.needs && <div className="mt-3"><Field label="From bin"><Sel value={from} onChange={setFrom} options={binOpts(mm, item)} /></Field></div>}<div className="mt-2"><Err e={err} /></div>
  </Modal>;
}
/** Low-stock line with one button that opens the PR for what is not covered yet. */
function ShortBar({ mm, cat }) {
  const [toast, toastNode] = useToast(); const low = shortages(mm, cat); const ask = low.filter((n) => n.suggest > 0); if (!low.length) return null;
  const raise = () => { const r = runStock(raisePr, { items: ask.map((n) => ({ code: n.code, qty: n.suggest })), reason: "Stock below minimum", source: "Low stock", required: isoD(today0() + 7 * 864e5), by: cat === "needle" ? PEOPLE.controller : PEOPLE.storekeeper }); toast(r.err ? ERR[r.err] : "Purchase request sent for approval — see Purchase"); };
  return <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900"><AlertTriangle size={15} /><b>Below minimum</b>{low.map((n) => <Link key={n.code} to={BASE + "/purchase?tab=short"} className="rounded-md border border-amber-300 bg-white px-2 py-0.5"><span data-no-i18n className="font-semibold">{isNeedle(n.code) ? n.name : n.code}</span> {n.qty} / {n.min}{n.cov > 0 && <> · <span>On order</span> {n.cov}</>}</Link>)}
    {ask.length > 0 ? <Btn tone="orange" className="ml-auto" onClick={raise}><ShoppingCart size={14} /> <span>Ask to buy</span> ({ask.length})</Btn> : <span className="ml-auto font-semibold text-emerald-700">All on order</span>}{toastNode}</div>;
}

// ---------- 4 · Spare Parts ----------
export function SpareParts() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast(); const bar = useStockBar("parts");
  const [tab, setTab] = useState("stock"); const [f, setF] = useState(null); const [err, setErr] = useState("");
  const open = s.repairs.filter((r) => r.status !== "Completed"); const low = mm.spares.filter((p) => p.qty < p.min); const reqs = mm.wh.reqs; const waiting = reqs.filter((r) => REQ_OPEN.includes(r.status));
  const machOf = (id) => { const r = s.repairs.find((x) => x.id === id); return r && s.machines.find((m) => m.no === r.machine); }; const parts = f ? partsFor(mm, machOf(f.ticket)) : [];
  const begin = (ask, o = {}) => { setErr(""); const t = o.ticket || (open.find((r) => { const m = machOf(r.id); return m && m.sub.startsWith("SGLS"); }) || open[0] || {}).id || ""; const ps = partsFor(mm, machOf(t)); const code = o.code || (ps.find((p) => p.code === "SP-005") || ps[0] || {}).code || ""; setF({ key: newKey(), ask, ticket: t, code, qty: o.qty || 1, from: firstBin(mm, code), req: o.req || "" }); };
  const upd = (o) => { setErr(""); setF((x) => { const y = { ...x, ...o }; if (o.ticket !== undefined) { const ps = partsFor(mm, machOf(o.ticket)); if (!ps.some((p) => p.code === y.code)) y.code = (ps[0] || {}).code || ""; } y.from = o.from || (y.code === x.code ? x.from : firstBin(mm, y.code)); return y; }); };
  const go = () => {
    const q = Number(f.qty); const r = f.ask ? runStock(requestPart, { key: f.key, ticket: f.ticket, item: f.code, qty: q }) : runStock(issuePart, { key: f.key, ticket: f.ticket, item: f.code, qty: q, from: f.from, req: f.req || undefined });
    if (r.err) { setErr(r.err); return; } toast(f.ask ? (r.out ? "Not enough stock — the ticket now waits for the part" : "Request sent to the storekeeper") : `${q} × ${itemOf(mm, f.code).name} issued to ${f.ticket}`); setF(null); if (f.ask) setTab("reqs");
  };
  const p = f && f.code && itemOf(mm, f.code); const b = f && f.from && bin(mm, f.from); const q = f ? Number(f.qty) || 0 : 0; const tot = p ? onHand(mm, f.code) : 0;
  return <Page crumbs={[["Spare Parts"]]} title="Spare Parts" km="គ្រឿងបន្លាស់" right={<div className="flex flex-wrap gap-2">{bar.btns}<Btn tone="orange" onClick={() => begin(true)}><Plus size={14} /> Ask for a part</Btn><Btn tone="navy" onClick={() => begin(false)}><Wrench size={14} /> Issue to repair</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
      <Stat label="Part types" value={mm.spares.length} /><Stat label="Below minimum" value={low.length} tone={low.length ? "red" : "green"} />
      <Stat label="Issued today" value={mm.spareOut.filter((x) => isToday(x.at)).length} tone="blue" /><Stat label="Stock value" value={usd(mm.spares.reduce((a, x) => a + x.qty * x.price, 0))} tone="green" />
    </div>
    <ShortBar mm={mm} cat="spare" />
    <Tabs at={tab} set={setTab} tabs={[["stock", "Inventory", mm.spares.length], ["low", "Low-stock alerts", low.length], ["out", "Issued to repairs", mm.spareOut.length], ["reqs", "Part requests", waiting.length], ["bins", "Bin layout"], ["moves", "Stock movements", mm.wh.moves.filter((m) => !isNeedle(m.item)).length]]} />
    {["stock", "low"].includes(tab) && <DataTable name="spare-parts" rows={tab === "low" ? low : mm.spares} cols={[
      { key: "code", label: "Code", render: (r) => <Mono v={r.code} /> }, { key: "name", label: "Part" }, { key: "fits", label: "Fits" }, { key: "bin", label: "Bin" },
      { key: "qty", label: "On hand", right: true }, { key: "min", label: "Min", right: true }, { key: "max", label: "Max", right: true }, { key: "unit", label: "Unit" },
      { key: "price", label: "Unit price", value: (r) => usd(r.price) }, { key: "st", label: "Stock", render: (r) => <Pill v={stockState(r)} />, value: (r) => stockState(r) }]} />}
    {tab === "out" && <DataTable name="spare-issues" rows={mm.spareOut} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "name", label: "Part" }, { key: "qty", label: "Qty", right: true },
      { key: "ticket", label: "Repair ticket", render: (r) => <Mono v={r.ticket} /> }, { key: "machine", label: "Machine" }, { key: "by", label: "Mechanic" }]} />}
    {tab === "reqs" && <DataTable name="part-requests" rows={reqs} empty="No part request yet. Press “Ask for a part”." cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "ticket", label: "Repair ticket", render: (r) => <Mono v={r.ticket} /> }, { key: "name", label: "Part" }, { key: "qty", label: "Qty", right: true },
      { key: "have", label: "On hand", right: true, value: (r) => onHand(mm, r.item) }, { key: "by", label: "Mechanic" }, { key: "status", label: "Status", render: (r) => <Pill v={r.status} /> },
      { key: "x", label: "", csv: () => "", render: (r) => (["Requested", "Waiting Spare Part"].includes(r.status) ? <span className="inline-flex gap-1.5">{onHand(mm, r.item) >= r.qty && <Btn tone="green" onClick={(e) => { e.stopPropagation(); begin(false, { ticket: r.ticket, code: r.item, qty: r.qty, req: r.id }); }}>Issue</Btn>}<Btn onClick={(e) => { e.stopPropagation(); runStock(dropRequest, { id: r.id }); }}>Reject</Btn></span> : null) }]} />}
    {tab === "bins" && <BinLayout first="S" onOp={bar.openPhone} />}
    {tab === "moves" && <Moves name="part-movements" rows={mm.wh.moves.filter((m) => !isNeedle(m.item))} />}
    {bar.foot}
    <Modal open={!!f} onClose={() => setF(null)} title={f && f.ask ? "Ask for a spare part" : "Issue spare part to a repair"} foot={<><Btn onClick={() => setF(null)}>Cancel</Btn><Btn tone={f && f.ask ? "orange" : "green"} onClick={go}>{f && f.ask ? "Send request" : "Confirm issue"}</Btn></>}>
      {f && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="Repair ticket" req><Sel value={f.ticket} onChange={(v) => upd({ ticket: v })} options={open.map((r) => ({ value: r.id, label: `${r.id} · ${r.machine}` }))} placeholder="Pick ticket" /></Field></div>
        <div className="sm:col-span-2"><Field label="Parts that fit this machine"><Sel value={f.code} onChange={(v) => upd({ code: v })} options={parts.map((x) => ({ value: x.code, label: `${x.code} · ${x.name} · ${x.qty}` }))} /></Field></div>
        <Field label="Qty"><Input type="number" min="1" value={f.qty} onChange={(e) => upd({ qty: e.target.value })} /></Field>
        {!f.ask && <Field label="From bin"><Sel value={f.from} onChange={(v) => upd({ from: v })} options={binOpts(mm, f.code)} /></Field>}
        {p && <div className="sm:col-span-2 flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[13px]"><ItemPic code={f.code} size={44} /><div><b>{p.name}</b><div><span>Bin</span> <span data-no-i18n className="font-mono">{p.bin}</span> · <span>Total in warehouse</span> <b className="tabular-nums">{tot}{!f.ask && q > 0 && ` → ${tot - q}`}</b></div>{!f.ask && b && q > 0 && <div><span data-no-i18n className="font-mono">{b.code}</span> <b className="tabular-nums">{b.qty} → {b.qty - q}</b></div>}</div></div>}
        {f.ask && p && q > tot && <div className="sm:col-span-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">Not enough stock: the repair ticket will show “Waiting Spare Part” until the goods arrive.</div>}
        <div className="sm:col-span-2"><Err e={err} /></div>
      </div>}
    </Modal>{bar.node}{toastNode}
  </Page>;
}

// ---------- 5 · Purchase ----------
const PFLOW = ["PR Raised", "Approved", "PO Issued", "Received"]; const ROLES = ["storekeeper", "manager", "buyer"];
export function Purchase() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast(); const bar = useStockBar("po"); const loc = useLocation(); const q0 = new URLSearchParams(loc.search);
  const [tab, setTab] = useState(q0.get("tab") === "short" ? "short" : "open"); const [sel, setSel] = useState(null); const [neu, setNeu] = useState(null); const [err, setErr] = useState("");
  const rows = tab === "open" ? mm.prs.filter((p) => !CLOSED.includes(p.status)) : tab === "all" ? mm.prs : mm.prs.filter((p) => p.status === tab);
  const cur = sel ? mm.prs.find((p) => p.id === sel) : null; const low = shortages(mm);
  const mtypes = SUBTYPES.filter((x) => x.type === "SG");
  const catalog = [...mm.spares.map((p) => ({ code: p.code, name: p.name, price: p.price, kind: "Spare part" })), ...mm.needleStock.map((p) => ({ code: p.code, name: p.name, price: NEEDLE_PRICE, kind: "Needle" })),
    ...mtypes.map((x) => ({ code: "M-BUY-" + x.code, name: x.en + " (buy)", price: PRICE.buy, kind: "Machine — Buy" })),
    ...mtypes.map((x) => ({ code: "M-RENT-" + x.code, name: x.en + " (rent, per month)", price: PRICE.rentMonth, kind: "Machine — Rent" }))];
  const begin = (o = {}) => { setErr(""); setNeu({ key: newKey(), code: (low.find((n) => n.suggest > 0) || catalog[0]).code, qty: 0, reason: "", required: isoD(today0() + 7 * 864e5), ticket: "", ...o }); };
  // opened from the TV board's AI suggestion: ?new=buy|rent&sub=SGOT-4N6T&qty=2 → the new PR form, prefilled
  useEffect(() => {
    const q = new URLSearchParams(loc.search); const mode = q.get("new"); const sub = q.get("sub"); if (q.get("tab") === "short") setTab("short");
    if (!mode || !sub) return;
    const code = (mode === "rent" ? "M-RENT-" : "M-BUY-") + sub;
    if (catalog.some((c) => c.code === code)) begin({ code, qty: Number(q.get("qty")) || 1, supplier: SUPPLIERS[0].name });
  }, [loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const stock = neu && itemOf(mm, neu.code) ? need(mm, neu.code) : null; const nq = neu ? Number(neu.qty) || (stock ? stock.suggest || stock.room : 1) : 0;
  const save = () => {
    const it = catalog.find((c) => c.code === neu.code); const r = runStock(raisePr, { key: neu.key, items: [{ code: it.code, name: it.name, qty: nq, price: it.price }], kind: it.kind, supplier: neu.supplier || "", reason: neu.reason, required: neu.required, ticket: neu.ticket, source: stock && stock.low ? "Low stock" : "Request", by: stock ? PEOPLE.storekeeper : ME.name });
    if (r.err) { setErr(r.err); return; } toast("Purchase request sent for approval"); setNeu(null); setSel(r.id);
  };
  const cnt = (k) => mm.prs.filter((p) => p.status === k).length;
  return <Page crumbs={[["Purchase"]]} title="Purchase" km="ការទិញ" right={<div className="flex flex-wrap gap-2">{bar.btns}<Link to={BASE + "/requests"}><Btn>Machine buy / rent requests</Btn></Link><Btn tone="orange" onClick={() => begin()}><Plus size={14} /> New PR</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">{PFLOW.map((k, i) => <Stat key={k} label={(i + 1) + ". " + k} value={cnt(k)} tone={["amber", "blue", "slate", "green"][i]} />)}</div>
    <Tabs at={tab} set={setTab} tabs={[["open", "Open", mm.prs.filter((p) => !CLOSED.includes(p.status)).length], ["short", "Low stock", low.length], ...PFLOW.map((k) => [k, k, cnt(k)]), ["grn", "Goods received (GRN)", mm.wh.grns.length], ["all", "All", mm.prs.length]]} />
    {tab === "short" ? <DataTable name="low-stock" rows={low} search={false} empty="Nothing is below minimum." cols={[
      { key: "code", label: "Code", render: (r) => <Mono v={r.code} /> }, { key: "name", label: "Item" }, { key: "qty", label: "On hand", right: true }, { key: "min", label: "Min", right: true }, { key: "max", label: "Max", right: true }, { key: "cov", label: "On order", right: true }, { key: "suggest", label: "Suggest to buy", right: true },
      { key: "x", label: "", csv: () => "", render: (r) => (r.suggest > 0 ? <Btn tone="orange" onClick={() => begin({ code: r.code, qty: r.suggest, reason: "Stock below minimum" })}>Ask to buy</Btn> : <span className="text-emerald-700 text-[12px] font-semibold">On order</span>) }]} />
      : tab === "grn" ? <DataTable name="goods-received" rows={mm.wh.grns} empty="No goods received yet. Press “Phone scan”." cols={[
        { key: "id", label: "GRN No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "po", label: "PO No", render: (r) => <Mono v={r.po} /> }, { key: "name", label: "Item" }, { key: "delivered", label: "Delivered", right: true }, { key: "accepted", label: "Accepted", right: true }, { key: "rejected", label: "Rejected", right: true }, { key: "to", label: "To bin", value: (r) => r.to || "—" }, { key: "left", label: "Still to come", right: true }, { key: "by", label: "Received by" }]} />
        : <DataTable name="purchase-requests" rows={rows} onRow={(p) => setSel(p.id)} cols={[
          { key: "id", label: "PR No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Date", value: (r) => fmtT(r.at) }, { key: "kind", label: "Kind" },
          { key: "items", label: "Items", value: (r) => r.items.map((i) => `${i.qty} × ${i.name}`).join(", "), render: (r) => r.items.map((i, k) => <span key={k}>{k ? ", " : ""}{i.qty} × <span>{i.name}</span></span>) }, { key: "supplier", label: "Supplier", value: (r) => r.supplier || "—" },
          { key: "amt", label: "Amount", value: (r) => (sum(r.items) ? usd(sum(r.items)) : "—") }, { key: "po", label: "PO No", value: (r) => r.po || "—" }, { key: "by", label: "Raised by" },
          { key: "status", label: "Status", value: prState, render: (r) => <Pill v={prState(r)} /> }]} />}
    {bar.foot}
    {cur && <PrWindow key={cur.id + cur.status} p={cur} onClose={() => setSel(null)} toast={toast} onReceive={(i) => { setSel(null); bar.openPhone("Receive", { po: cur.po, item: i.code }); }} />}
    <Modal open={!!neu} onClose={() => setNeu(null)} title="New purchase request" foot={<><Btn onClick={() => setNeu(null)}>Cancel</Btn><Btn tone="orange" onClick={save}>Send for approval</Btn></>}>
      {neu && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="Item"><Sel value={neu.code} onChange={(v) => { setErr(""); setNeu({ ...neu, code: v, qty: 0 }); }} options={catalog.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }))} /></Field></div>
        {stock && <div className="sm:col-span-2 grid grid-cols-5 gap-1 text-center text-[11px] text-slate-500">{[["On hand", stock.qty], ["Min", stock.min], ["Max", stock.max], ["On order", stock.cov], ["Suggest", stock.suggest]].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 py-1"><b className="block text-[16px] text-slate-900 tabular-nums">{v}</b><span>{k}</span></div>)}</div>}
        <Field label="Qty"><Input type="number" min="1" value={neu.qty || nq || ""} onChange={(e) => { setErr(""); setNeu({ ...neu, qty: Number(e.target.value) }); }} /></Field>
        <Field label="Needed by"><Input type="date" value={neu.required} onChange={(e) => setNeu({ ...neu, required: e.target.value })} /></Field>
        <Field label="Reason"><Input value={neu.reason} onChange={(e) => setNeu({ ...neu, reason: e.target.value })} placeholder="Stock below minimum" /></Field>
        <Field label="Repair ticket (if any)"><Sel value={neu.ticket} onChange={(v) => setNeu({ ...neu, ticket: v })} placeholder="—" options={s.repairs.filter((r) => r.status !== "Completed").map((r) => ({ value: r.id, label: `${r.id} · ${r.machine}` }))} /></Field>
        <div className="sm:col-span-2"><Err e={err} /></div>
      </div>}
    </Modal>{bar.node}{toastNode}
  </Page>;
}
/** One purchase request from shortage to stock, with the step each role may do. */
function PrWindow({ p, onClose, onReceive, toast }) {
  const mm = mmOf(useYtm()); const wants = { "PR Raised": "manager", Approved: "buyer", "PO Issued": "storekeeper", Returned: "storekeeper" }[p.status]; const [role, setRole] = useState(wants || "storekeeper"); const [err, setErr] = useState(""); const [note, setNote] = useState("");
  const [f, setF] = useState({ supplier: p.supplier || SUPPLIERS[0].name, prices: p.items.map((i) => i.price), eta: p.eta || isoD(today0() + 5 * 864e5), qtys: p.items.map((i) => i.qty) }); const at = PFLOW.indexOf(p.status); const tr = trail(mm, p);
  const run = (fn, a, msg) => { const r = runStock(fn, { id: p.id, role, ...a }); if (r.err) { setErr(r.err); return; } setErr(""); toast(msg); };
  const act = p.status === "PR Raised" ? <><Btn tone="red" onClick={() => run(decidePr, { action: "reject", note }, "PR rejected")}>Reject</Btn><Btn onClick={() => run(decidePr, { action: "return", note }, "Sent back for a change")}>Send back</Btn><Btn tone="green" onClick={() => run(decidePr, { action: "approve", note }, "PR approved — the buyer can order now")}>Approve</Btn></>
    : p.status === "Returned" ? <Btn tone="orange" onClick={() => run(resubmitPr, { qtys: f.qtys.map(Number) }, "Sent for approval again")}>Send again</Btn>
      : p.status === "Approved" ? <Btn tone="green" onClick={() => run(issuePo, f, "PO issued. Stock does not change until the goods arrive.")}>Issue PO</Btn>
        : p.status === "PO Issued" ? <Btn tone="red" onClick={() => run(cancelPo, {}, "The rest of the PO is cancelled")}>Cancel the rest</Btn> : null;
  return <Modal open onClose={onClose} title={"Purchase request " + p.id} width={680} foot={<><Btn onClick={onClose}>Close</Btn>{act}</>}>
    <div className="flex items-center gap-1 mb-3 flex-wrap">{PFLOW.map((k, i) => <React.Fragment key={k}><span className={"rounded-full px-2.5 py-1 text-[12px] font-semibold " + (at >= i ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500")}>{i + 1}. {k}</span>{i < 3 && <ArrowRight size={13} className="text-slate-400" />}</React.Fragment>)}{at < 0 && <Pill v={p.status} />}</div>
    {act && <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12.5px]"><span className="text-slate-500">You are acting as</span>{ROLES.map((r) => <button key={r} onClick={() => { setRole(r); setErr(""); }} aria-pressed={role === r} className={"rounded-full border px-2.5 py-1 font-semibold " + (role === r ? "border-[#2469df] bg-[#2469df] text-white" : "border-slate-300 bg-white text-slate-600")}>{ROLE_NAME[r]}</button>)}</div>}
    <div className="mb-2"><Err e={err} /></div>
    <Kv rows={[["Kind", p.kind], ["Raised by", p.by + " · " + fmtT(p.at)], p.reason && ["Reason", p.reason], p.required && ["Needed by", p.required], p.ticket && ["Repair ticket", <Mono key="t" v={p.ticket} />], ["Supplier", p.supplier || "—"], ["PO No", p.po || "—"], p.eta && ["Expected", p.eta], ["Amount", sum(p.items) ? usd(sum(p.items)) : "—"]]} />
    {p.status === "Approved" && <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#cfe0fb] bg-[#f5f9ff] p-3 sm:grid-cols-2"><Field label="Supplier"><Sel value={f.supplier} onChange={(v) => setF({ ...f, supplier: v })} options={SUPPLIERS.map((x) => x.name)} /></Field><Field label="Delivery date"><Input type="date" value={f.eta} onChange={(e) => setF({ ...f, eta: e.target.value })} /></Field></div>}
    {p.status === "PR Raised" && <div className="mt-3"><Field label="Note from the manager"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>}{p.note && <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px]"><b>Note from the manager</b> · <span data-no-i18n>{p.note}</span></div>}
    <div className="overflow-x-auto"><table className="w-full mt-3 text-[13px]"><thead><tr className="text-left text-slate-500 border-b"><th className="py-1">Item</th><th className="text-right">Ordered</th><th className="text-right">Accepted</th><th className="text-right">Rejected</th><th className="text-right">Still to come</th><th className="text-right">Price</th><th /></tr></thead>
      <tbody>{p.items.map((i, k) => <tr key={i.code} className="border-b border-slate-100"><td className="py-1.5 pr-2"><span data-no-i18n>{i.code} · </span><span>{i.name}</span></td><td className="text-right">{p.status === "Returned" ? <Input type="number" min="1" className="!w-20 !px-2 !py-1 text-right" value={f.qtys[k]} onChange={(e) => setF({ ...f, qtys: f.qtys.map((x, j) => (j === k ? e.target.value : x)) })} /> : i.qty}</td><td className="text-right">{i.acc || 0}</td><td className="text-right">{i.rej || 0}</td><td className="text-right font-bold">{["PO Issued", "Received"].includes(p.status) ? left(i) : "—"}</td>
        <td className="text-right">{p.status === "Approved" ? <Input type="number" min="0" step="0.01" className="!w-24 !px-2 !py-1 text-right" value={f.prices[k]} onChange={(e) => setF({ ...f, prices: f.prices.map((x, j) => (j === k ? e.target.value : x)) })} /> : usd(i.price)}</td><td className="pl-2 text-right">{p.status === "PO Issued" && left(i) > 0 && itemOf(mm, i.code) && <Btn tone="green" onClick={() => onReceive(i)}><PackagePlus size={13} /> Receive</Btn>}</td></tr>)}</tbody></table></div>
    {p.status === "PO Issued" && <div className="text-[12px] text-slate-500 mt-2">Stock goes up only by the accepted pieces of each GRN.</div>}
    <div className="mt-3 text-[11px] font-bold uppercase text-slate-500">Paper trail</div><ol className="mt-1 space-y-1 border-l-2 border-slate-200 pl-3">{tr.map((x, i) => <li key={i} className="flex flex-wrap items-center gap-x-2 text-[12.5px]"><Mono v={x.doc} />{x.k === "short" ? <><span>Below minimum</span> <b data-no-i18n>{x.text}</b></> : <span>{x.what}</span>}{x.k === "grn" && <><b className="text-emerald-700" data-no-i18n>{x.note}</b>{x.to && <span className="font-mono text-[12px]" data-no-i18n>{x.to}</span>}{x.move && <Mono v={x.move} />}</>}<span className="ml-auto text-[11.5px] text-slate-500"><span data-no-i18n>{x.by}</span> {fmtT(x.at)}</span></li>)}</ol>
  </Modal>;
}
