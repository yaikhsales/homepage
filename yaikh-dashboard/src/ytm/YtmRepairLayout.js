// YTM — Live Machine Repair Layout (Gamini 2026-12-24): the only view of the Repair page (/mechanic/repair).
// Same look as the Building Layout line board (black TV, machine | station pill | machine per sewing line) but for
// repairs only: green running, red waiting repair, yellow under repair, purple waiting for a part (2026-12-30). No changeover or warehouse
// marks here. Everything comes from the shared YTM store, so a report, an accept or a completion anywhere — the guided
// Repair Demo included — recolours the machine and moves the counters at once. The old dashboard part (RepairReport:
// KPIs, filters, charts, ticket table, Excel/CSV) is untouched and still the Repair Ticket List report.
// Taps: a green machine opens the Line Computer pop-up (report a breakdown) or, with that mode off, the machine's details;
// any other colour opens the slide-over. The WM Soft shop windows (YtmWmSoft.js) open from the two top buttons.
// While the guided Repair Demo runs, a tap opens the windows the demo was made with.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Maximize2, Minimize2, PlayCircle, Monitor, PackageSearch, ShoppingCart } from "lucide-react";
import { useYtm, useTick, probText } from "./ytmStore";
import { SUB, BUILDINGS, BUILDING, STATIONS, st } from "./ytmSeed";
import { RepairWindow } from "./ytmRepair";
import { MachineInfoModal } from "./YtmMain";
import { useToast } from "./ytmUi";
import { waitingTickets } from "./ytmShop";
import { TONE, QuickReport, MachinePanel, WmSoft, shopTodo } from "./YtmWmSoft";

const RepairDemo = lazy(() => import("./demo/RepairDemo"));
const COLOR = TONE; const { run: GREEN, red: RED, yel: YELLOW, part: PURPLE } = TONE;
/** waits: the machines whose mechanic waits for a spare part. */
const statusOf = (m, waits) => (m.state === "Waiting Repair" ? "red" : m.state === "Repairing" ? (waits.has(m.no) ? "part" : "yel") : "run");
const short = (m) => (m.sub || "").replace(/^(SG|CG|OT)/, "").replace(/-/g, "") + "-" + String(m.no).slice(-3);
const UNITS = [["ALL", "All Lines"], ["A", "Building A"], ["B", "Building B"], ["C", "Building C"], ["D", "Cutting & finishing"]];
const LINES = BUILDINGS.filter((b) => ["A", "B", "C", "D"].includes(b.id)).flatMap((b) => b.lines.map((l) => ({ b: b.id, l })));
const HALF = STATIONS / 2;
const two = (v) => String(v).padStart(2, "0");
/** Running time of an open ticket: waiting counts from the report, repairing from the start of the repair. */
const timer = (r, now) => { const ms = Math.max(0, now - (r.status === "Repairing" ? r.arrivedAt : r.reportedAt)); const h = Math.floor(ms / 3600000); return (h ? h + ":" : "") + two(Math.floor(ms / 60000) % 60) + ":" + two(Math.floor(ms / 1000) % 60); };

function Clock() {
  const d = new Date(useTick(1000));
  return <div className="leading-none" data-no-i18n><div className="text-[13px] xl:text-[16px] text-lime-400">{d.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}</div>
    <div className="text-[26px] xl:text-[34px] font-light text-lime-400 tabular-nums mt-0.5">{d.toLocaleTimeString("en-GB")}</div></div>;
}

/** One machine number, in its status colour. The wider the line panel, the more of the machine is written out. */
function Cell({ m, w, side, focus, waits, onPick }) {
  if (!m) return <span className="text-slate-600">–</span>;
  const k = statusOf(m, waits); const hot = focus === m.no;
  return <button type="button" data-no-i18n data-machine={m.no} data-status={k} title={m.no + " · " + (SUB[m.sub] || {}).en} onClick={() => onPick(m)}
    className={"min-w-0 truncate rounded px-0.5 font-mono font-bold hover:underline " + (hot ? "ring-2 ring-white bg-white/15 " : "") + (k === "red" ? "ytr-pulse " : "")} style={{ color: COLOR[k], textAlign: side === "l" ? "right" : "left" }}>
    {w >= 330 ? m.no : short(m)}{w >= 640 && <span className="ml-2 font-sans font-normal text-[.8em] text-slate-400">{(SUB[m.sub] || {}).en}</span>}</button>;
}

function LineBox({ b, line, ms, open, w, longest, stretch, focus, waits, now, onPick }) {
  const by = useMemo(() => new Map(ms.map((m) => [m.station, m])), [ms]);
  // letters as big as the longest number on this board allows, so no machine number is cut off
  const side = (w - 14 - 12 - 8) / 2; const fs = Math.max(8.5, Math.min(w >= 640 ? 14 : 15, (side - 5) / ((longest + 3) * 0.6)));
  const cell = (m, side) => <Cell m={m} w={w} side={side} focus={focus} waits={waits} onPick={onPick} />;
  const down = ms.map((m) => open.get(m.no)).filter(Boolean).sort((x, y) => x.reportedAt - y.reportedAt);
  const row = "flex-1 min-h-[20px] max-h-[34px] flex items-center min-w-0 ";
  const rows = Array.from({ length: HALF }, (_, i) => [st(HALF - i), st(HALF + 1 + i)]);
  return (
    <section data-line={line} className={"rounded-lg border border-[#334155] bg-black/60 px-1.5 pt-1.5 pb-1 flex flex-col min-w-0 " + (stretch ? "min-h-0" : "")}>
      {b === "D" ? <div className="flex-1 grid gap-x-2 content-start" style={{ gridTemplateColumns: w >= 230 ? "1fr 1fr" : "1fr", fontSize: fs }}>
        {ms.map((m) => <div key={m.no} className="flex items-center gap-1 min-w-0 min-h-[24px]"><span className="rounded bg-[#14532d]/70 text-[#bbf7d0] font-mono text-[.8em] px-1" data-no-i18n>{m.station}</span><Cell m={m} w={0} side="r" focus={focus} waits={waits} onPick={onPick} /></div>)}
      </div>
        : <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-1" style={{ fontSize: fs }}>
          <div className="flex flex-col min-w-0">{rows.map(([l]) => <div key={l} className={row + "justify-end"}>{cell(by.get(l), "l")}</div>)}</div>
          <div className="flex flex-col px-1.5 rounded-full border border-[#22c55e]/50 bg-[#052e16]/70 font-mono text-[.9em] text-[#bbf7d0] tabular-nums" data-no-i18n>{rows.map(([l, r]) => <div key={l} className={row + "gap-1.5"}><span>{l.slice(1)}</span><span>{r.slice(1)}</span></div>)}</div>
          <div className="flex flex-col min-w-0">{rows.map(([, r]) => <div key={r} className={row + "justify-start"}>{cell(by.get(r), "r")}</div>)}</div>
        </div>}
      <div className="mt-1 pt-1 border-t border-[#334155] text-center text-[14px] xl:text-[16px] font-bold text-sky-300 leading-tight">{line}</div>
      {/* the line's broken machines with their running timer */}
      <div className="min-h-[18px]" data-no-i18n>{down.map((r) => <button key={r.id} type="button" onClick={() => onPick({ no: r.machine })} title={probText(r)} className="flex w-full items-center justify-center gap-1.5 font-mono text-[11.5px] xl:text-[12.5px] font-bold leading-[18px] tabular-nums hover:underline" style={{ color: r.status !== "Repairing" ? RED : waits.has(r.machine) ? PURPLE : YELLOW }}><span className="truncate">{short({ no: r.machine, sub: r.sub })}</span><span data-timer={r.machine}>{timer(r, now(r))}</span></button>)}</div>
    </section>
  );
}

export function RepairLayout() {
  const s = useYtm(); const tick = useTick(1000); const [sp, setSp] = useSearchParams();
  const demo = sp.get("demo") === "repair";
  const setDemo = (on) => { const n = new URLSearchParams(sp); if (on) n.set("demo", "repair"); else n.delete("demo"); n.delete("hl"); setSp(n, { replace: !on }); };
  const [unit, setUnit] = useState("ALL"); const [line, setLine] = useState(""); const [pick, setPick] = useState(null); const [live, setLive] = useState(null); // live = the demo's machine, ticket and clock
  const [full, setFull] = useState(false); const root = useRef(null); const area = useRef(null); const [box, setBox] = useState(1200);

  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  useEffect(() => { const el = area.current; if (!el || !window.ResizeObserver) return undefined; const o = new ResizeObserver(() => setBox(el.clientWidth)); o.observe(el); setBox(el.clientWidth); return () => o.disconnect(); }, []);
  const toggleFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (root.current && root.current.requestFullscreen) root.current.requestFullscreen(); };

  // which machine to point at: the demo's one, or the ticket a link asks for (?hl=RT-…)
  const hl = sp.get("hl"); const hlTicket = hl && s.repairs.find((r) => r.id === hl);
  const focus = demo ? live && live.no : hlTicket ? hlTicket.machine : null;
  const before = useRef(null);
  useEffect(() => { // the demo shows its own building, then the visitor's choice comes back
    const m = focus && s.machines.find((x) => x.no === focus);
    if (m) { if (demo && !before.current) before.current = [unit, line]; setUnit(m.building); setLine(window.innerWidth < 1024 && m.building !== "D" ? m.line : ""); }
    if (!demo && before.current) { setUnit(before.current[0]); setLine(before.current[1]); before.current = null; }
  }, [focus, demo]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = LINES.filter((x) => (unit === "ALL" ? x.b !== "D" : x.b === unit) && (!line || x.l === line));
  const byLine = useMemo(() => { const o = new Map(); s.machines.forEach((m) => { const k = m.building + "|" + m.line; if (!o.has(k)) o.set(k, []); o.get(k).push(m); }); return o; }, [s]);
  const open = useMemo(() => new Map(s.repairs.filter((r) => r.status !== "Completed").map((r) => [r.machine, r])), [s]);
  const all = lines.flatMap(({ b, l }) => byLine.get(b + "|" + l) || []);
  const todo = shopTodo(s); const wt = waitingTickets(s); const waits = new Set([...open.values()].filter((r) => wt.has(r.id)).map((r) => r.machine)); // shopTodo first: it opens the stock book
  const n = { run: 0, red: 0, yel: 0, part: 0 }; all.forEach((m) => { n[statusOf(m, waits)] += 1; });
  const pc = (v) => (all.length ? ((v / all.length) * 100).toFixed(1) : "0.0") + "%";
  const now = (r) => (demo && live && r.id === live.ticket ? live.now : tick); // the demo ticket runs on the demo clock

  // as many lines side by side as stay readable; when they all fit in one row the board fills the screen height
  const GAP = 6; const each = (box - GAP * (lines.length - 1)) / Math.max(1, lines.length); const one = each >= 168;
  const cols = one ? lines.length : Math.max(1, Math.floor((box + GAP) / 246)); const w = (box - GAP * (cols - 1)) / cols;

  const longest = lines.some((x) => x.b !== "D") ? Math.max(8, ...all.map((m) => (w >= 330 ? m.no : short(m)).length)) : 8;

  // window: the open ticket of the machine (accept, complete, confirm), else the machine's details + report a problem
  const [tid, setTid] = useState(null); const openId = pick && open.get(pick) ? open.get(pick).id : null;
  useEffect(() => { if (openId) setTid(openId); }, [openId]);
  const [view, setView] = useState(""); // "form" = the repair form, "info" = the machine's details, on top of the usual window
  const close = () => { setPick(null); setTid(null); setView(""); };
  const [toast, toastNode] = useToast(); const shop = ["queue", "parts"].includes(sp.get("shop")) ? sp.get("shop") : "";
  const setShop = (k) => { const q = new URLSearchParams(sp); if (k) q.set("shop", k); else q.delete("shop"); setSp(q, { replace: true }); };
  const [lineMode, setLineMode] = useState(() => { try { return localStorage.getItem("ytm-line-computer") !== "0"; } catch (e) { return true; } });
  const flipMode = () => setLineMode((v) => { try { localStorage.setItem("ytm-line-computer", v ? "0" : "1"); } catch (e) { /* private window */ } return !v; });
  const ticket = pick && s.repairs.find((r) => r.id === (openId || tid) && r.machine === pick); const pm = pick && s.machines.find((x) => x.no === pick);
  const quick = pm && !ticket && !demo && lineMode && !view && !!(SUB[pm.sub] || {}).powered; const slide = ticket && !demo && view !== "form";
  const title = line ? line : unit === "ALL" ? "Building A · B · C" : (BUILDING[unit] || {}).en;
  const pill = "rounded-full px-2.5 py-0.5 text-[12px] font-semibold border ";
  const pickLines = LINES.filter((x) => (unit === "ALL" ? x.b !== "D" : x.b === unit));

  return (
    <div ref={root} className={"bg-black text-white flex flex-col p-2 md:p-3 " + (full ? "h-screen w-screen overflow-y-auto" : "rounded-xl mx-1.5 md:mx-2 mt-1.5 border border-[#334155] " + (one ? "lg:h-[calc(100vh-136px)] lg:min-h-[600px]" : "")) + (demo ? " lg:!w-auto lg:mr-[404px] pb-[60vh] lg:pb-3" : "")}>
      <style>{"@keyframes ytr-p{50%{opacity:.6}}.ytr-pulse{animation:ytr-p 1.6s ease-in-out infinite}@keyframes ytr-s{from{transform:translateX(40px);opacity:0}}.ytr-slide{animation:ytr-s .2s ease-out}@media (prefers-reduced-motion:reduce){.ytr-slide,.ytr-pulse{animation:none}}"}</style>
      <div className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-start gap-x-3 gap-y-2">
        <Clock />
        <div className="order-3 lg:order-none col-span-2 lg:col-span-1 text-center">
          <div className="text-[22px] xl:text-[26px] font-bold text-lime-300 tracking-wide leading-tight">{title}</div>
          <div className="mt-1 flex flex-wrap justify-center items-center gap-1.5">
            {UNITS.map(([k, l]) => <button key={k} type="button" onClick={() => { setUnit(k); setLine(""); }} className={pill + (unit === k ? "bg-lime-400 text-black border-lime-400" : "border-[#4d7c0f] text-lime-300 hover:bg-[#1a2e05]")}>{l}</button>)}
            <select aria-label="Line" value={line} onChange={(e) => setLine(e.target.value)} className={pill + "bg-black border-sky-700 text-sky-300"}><option value="">All lines</option>{pickLines.map((x) => <option key={x.l} value={x.l}>{x.l}</option>)}</select>
          </div>
        </div>
        <div className="order-4 lg:order-none col-span-2 lg:col-span-1 justify-self-end flex flex-wrap justify-end gap-1.5">
          <button type="button" data-shop="queue" disabled={demo} onClick={() => setShop("queue")} className="relative rounded-full px-3 py-1 text-[12.5px] font-semibold border border-sky-500 text-sky-200 hover:bg-sky-950 inline-flex items-center gap-1.5"><PackageSearch size={15} /><span>WM Soft: Shop Queue</span>{todo > 0 && <b data-no-i18n data-badge className="ytr-pulse min-w-[20px] rounded-full bg-red-600 px-1.5 text-center text-[12px] leading-[20px] text-white">{todo}</b>}</button>
          <button type="button" data-shop="parts" disabled={demo} onClick={() => setShop("parts")} className="rounded-full px-3 py-1 text-[12.5px] font-semibold border border-sky-500 text-sky-200 hover:bg-sky-950 inline-flex items-center gap-1.5"><ShoppingCart size={14} /><span>Spare Parts & PO</span></button>
          <button type="button" role="switch" aria-checked={lineMode} data-linemode onClick={flipMode} title="On: a tap on a running machine reports a breakdown" className={"rounded-full px-3 py-1 text-[12.5px] font-semibold border inline-flex items-center gap-1.5 " + (lineMode ? "border-lime-400 bg-lime-400 text-black" : "border-slate-500 text-slate-200 hover:bg-slate-800")}><Monitor size={14} /><span>Line Computer</span></button>
          {typeof document !== "undefined" && document.fullscreenEnabled && <button type="button" onClick={toggleFull} className="rounded-full px-3 py-1 text-[12.5px] font-semibold border border-slate-500 text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5">{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}<span className="hidden sm:inline">{full ? "Exit full screen" : "Full screen"}</span></button>}
          <button type="button" onClick={() => setDemo(true)} disabled={demo} className="rounded-full px-3 py-1 text-[12.5px] font-semibold border border-slate-400 text-white hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"><PlayCircle size={15} /><span>Repair Demo</span></button>
        </div>
      </div>
      <div className="mt-2 mb-2 pb-2 border-b border-[#334155] grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-1">
        {[["Total Machines", all.length, "#ffffff", "total"], ["Machine Running", n.run, GREEN, "run"], ["Waiting Repair", n.red, RED, "red"], ["Under Repair", n.yel, YELLOW, "yel"], ["Waiting for Part", n.part, PURPLE, "part"]].map(([l, v, c, k]) =>
          <div key={k} data-kpi={k} className="min-w-0"><div className="text-[12.5px] xl:text-[14px] font-semibold truncate" style={{ color: c }}>{l}</div><div className="flex items-baseline gap-2 tabular-nums" data-no-i18n><b className="text-[24px] xl:text-[30px] leading-none" style={{ color: c }}>{v}</b><span className="text-[13px] xl:text-[15px] text-slate-300">{k === "total" ? pc(all.length) : pc(v)}</span></div></div>)}
      </div>
      <div ref={area} className={"grid min-w-0 " + (one ? "flex-1 min-h-0" : "")} style={{ gap: GAP, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {lines.map(({ b, l }) => <LineBox key={b + l} b={b} line={l} ms={byLine.get(b + "|" + l) || []} open={open} w={w} longest={longest} stretch={one} focus={focus} waits={waits} now={now} onPick={(m) => { setTid(null); setView(""); setPick(m.no); }} />)}
      </div>
      <div className="mt-1.5 flex flex-wrap justify-center gap-x-4 text-[12.5px] font-semibold">{[["Machine Running", GREEN], ["Waiting Repair", RED], ["Under Repair", YELLOW], ["Waiting for Part", PURPLE]].map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5" style={{ color: c }}><i className="h-2 w-2 rounded-full" style={{ background: c }} /><span>{l}</span></span>)}</div>
      {quick && <QuickReport key={pick} m={pm} onClose={close} onInfo={() => setView("info")} toast={toast} />}
      {slide && <MachinePanel key={ticket.id} ticket={ticket.id} kind={statusOf(pm, waits)} onClose={close} onShop={(k) => { close(); setShop(k); }} onForm={() => setView("form")} toast={toast} />}
      {shop && !demo && <WmSoft tab={shop} setTab={setShop} onClose={() => setShop("")} onMachine={(no) => { setShop(""); setTid(null); setView(""); setPick(no); }} toast={toast} />}
      <div className="text-slate-800">
        {quick || slide ? null : ticket ? <RepairWindow key={ticket.id} repair={ticket} at={demo && live && live.ticket === ticket.id ? live.now : 0} onClose={() => (demo ? close() : setView(""))} /> : pick ? <MachineInfoModal m={pm} onClose={close} /> : null}
      </div>
      {toastNode}
      {demo && <Suspense fallback={null}><RepairDemo dock onLive={setLive} onClose={() => { setDemo(false); setLive(null); }} /></Suspense>}
    </div>
  );
}
