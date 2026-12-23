// YTM demo — the Machine request page's planning view (Gamini 2026-12-23, his approved drafts):
//   1 machine board by section (types only, no location) · 2 total in use + next / then requirement + gap ·
//   3 Decision board — the results of the YTM PA chat on the right (proposals, decisions, Accept / Change / Ask PA),
//     saved per factory with its history · 4 weekly machine adding plan (submitted once from the chat).
// Figures from ytmPlan.js (built on stockPlan, the same as the TV board, Stock column and YTM PA); the decisions
// from ytmDecide.js (the same engine the YTM PA uses).
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Check, Pencil, Send } from "lucide-react";
import { today0 } from "./ytmStore";
import { SUB } from "./ytmSeed";
import { PRICE } from "./ytmSuggest";
import { machinePlan, boardSections, planOf, shortName, typeCode } from "./ytmPlan";
import { pt, typeName } from "./ytmPlanI18n";
import { Card, LangCtx, BASE, KM } from "./ytmUi";
import { decide, acceptProposals, boardRows, hydratePlan, resetPlan } from "./ytmDecide";

export { resetPlan };
/** Open the YTM PA on the right and ask it something (shows in its chat like a typed question). */
export function askYtmPa(text) {
  const id = Date.now() + Math.random();
  try { window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "ytm-bot" } })); } catch (e) { /* noop */ }
  let n = 0;
  const tick = () => {
    if (window.__yaiPaAsked === id) return;
    window.dispatchEvent(new CustomEvent("yai:pa-ask", { detail: { botId: "ytm-bot", text, id } }));
    n += 1; if (n < 10 && window.__yaiPaAsked !== id) setTimeout(tick, 400);
  };
  setTimeout(tick, 300);
}

// ---------- 1 · machine board by section ----------
const NEON = { a: "#4ade80", b: "#fb923c", rep: "#f87171", wh: "#22d3ee", res: "#fde047" };
function Sections({ secs }) {
  const ref = useRef(null);
  return <div className="mb-3 rounded-xl border border-[#1f3b2a] bg-[#04070b] p-2">
    <div className="flex flex-wrap items-baseline gap-x-3 px-1 pb-1.5">
      <span className="text-[13px] font-bold tracking-wide text-sky-300">1 · Machine board by section</span>
      <span className="text-[11.5px] text-slate-400">machine types only, no location</span>
      <span className="ml-auto flex gap-3 text-[11.5px]"><span style={{ color: NEON.a }}>■ <span>in use</span></span><span style={{ color: NEON.b }}>■ <span>new need</span></span><span style={{ color: NEON.rep }}>■ <span>down</span></span><span style={{ color: NEON.wh }}>■ <span>stock</span></span><span style={{ color: NEON.res }}>■ <span>reserved</span></span></span>
    </div>
    <div ref={ref} className="grid gap-1.5 overflow-x-auto" style={{ gridTemplateColumns: `repeat(${secs.length}, minmax(176px, 1fr))` }}>
      {secs.map((x) => {
        const [ca, cb] = x.kind === "repair" ? [NEON.rep, NEON.b] : x.kind === "wh" ? [NEON.wh, NEON.res] : [NEON.a, NEON.b];
        return <div key={x.key} className="rounded-md border border-[#1f3b2a] bg-black/60 px-2 py-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5"><span className="text-[13.5px] font-bold text-sky-300 truncate">{x.title}</span>
            <span className="ml-auto font-mono text-[12px] tabular-nums" style={{ color: ca }}>{x.a}</span>{x.bsum > 0 && <span className="font-mono text-[12px] tabular-nums" style={{ color: cb }}>{x.kind === "wh" ? "→" : "+"}{x.bsum}</span>}</div>
          {x.kind === "line" && x.next && <div className="text-[10.5px] leading-tight text-lime-200 truncate" title={x.next}>{x.next.split(" ")[0]} · {x.start ? new Date(x.start).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }) : ""}</div>}
          {x.kind !== "line" && <div className="text-[10.5px] leading-tight text-slate-400">{x.kind === "wh" ? "free stock · reserved for requests" : "waiting repair + repairing"}</div>}
          <div className="mt-1 border-t border-[#1f3b2a] pt-0.5">
            {x.rows.map((r) => <div key={r.sub} className="flex items-center gap-1 text-[11.5px] leading-[17px]">
              <span className="truncate text-slate-200" title={(SUB[r.sub] || {}).en}>{shortName(r.sub)}</span>
              <span className="ml-auto font-mono tabular-nums" style={{ color: ca }}>{r.a}</span>
              <span className="w-7 text-right font-mono tabular-nums" style={{ color: r.b ? cb : "#334155" }}>{r.b ? (x.kind === "wh" ? "→" : "+") + r.b : "·"}</span>
            </div>)}
            {!x.rows.length && <div className="text-[11.5px] text-slate-500">—</div>}
          </div>
        </div>;
      })}
    </div>
  </div>;
}

// ---------- 2 · requirement table ----------
const STATUS = { short: "bg-red-100 text-red-800", decide: "bg-amber-100 text-amber-900", planned: "bg-indigo-100 text-indigo-800", covered: "bg-emerald-100 text-emerald-800" };
const statusText = (r) => (r.status === "short" ? `Short ${r.statusN}` : r.status === "decide" ? `Decide ${r.statusN}` : r.status === "planned" ? "Planned" : "Covered");
function Requirement({ plan, focus, onPick }) {
  const [all, setAll] = useState(false);
  const rows = plan.rows.filter((r) => all || r.total > 0);
  const th = "px-2 py-1.5 font-semibold text-right";
  return <Card pad={false} className="min-w-0">
    <div className="flex flex-wrap items-baseline gap-x-2 px-3 py-2 border-b border-slate-100"><span className="font-bold text-[14px] text-slate-800">2 · Total in use and next requirement</span><span className="text-[12px] text-slate-500">by style changeover date · click a row to decide it with the PA</span></div>
    <div className="max-h-[392px] overflow-y-auto">
      <table className="w-full text-[12.5px]">
        <thead className="sticky top-0 bg-slate-50 z-10"><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
          <th className="px-3 py-1.5 font-semibold">Machine type</th><th className={th}>In use</th>
          <th className={th}><span>Next need</span><div className="font-mono normal-case text-[10.5px] text-slate-400">{plan.d1}</div></th>
          <th className={th}><span>Then</span><div className="font-mono normal-case text-[10.5px] text-slate-400">{plan.d2}</div></th>
          <th className={th}>Inside factory</th><th className={th}>Gap</th><th className="px-3 py-1.5 font-semibold">Status</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.sub} onClick={() => onPick(r.sub)} className={"border-t border-slate-100 cursor-pointer hover:bg-sky-50 " + (focus === r.sub ? "bg-sky-50" : "")}>
          <td className="px-3 py-1"><span className="font-mono font-semibold text-slate-800">{typeCode(r.sub)}</span> <span className="text-slate-600">{shortName(r.sub)}</span></td>
          <td className="px-2 py-1 text-right tabular-nums">{r.inUse}</td>
          <td className="px-2 py-1 text-right tabular-nums font-semibold">{r.next ? "+" + r.next : "—"}</td>
          <td className="px-2 py-1 text-right tabular-nums font-semibold">{r.then ? "+" + r.then : "—"}</td>
          <td className="px-2 py-1 text-right tabular-nums text-emerald-700" title={`warehouse ${r.wh} · changeover ${r.change} · idle on other lines ${r.idle}`}>{r.internal + r.idle}</td>
          <td className={"px-2 py-1 text-right tabular-nums font-bold " + (r.gap ? "text-red-600" : "text-slate-400")}>{r.gap}</td>
          <td className="px-3 py-1">{r.status !== "none" && <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + STATUS[r.status]}>{statusText(r)}</span>}{r.ordered > 0 && <span className="ml-1 text-[11px] text-blue-700"><span>on order</span> {r.ordered}</span>}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <button onClick={() => setAll(!all)} className="w-full border-t border-slate-100 px-3 py-1 text-left text-[12px] font-semibold text-[#2469df] hover:bg-slate-50">{all ? "Show machine types with a need only" : "Show all machine types"}</button>
  </Card>;
}

// ---------- 3 · decision board ----------
const ST_TONE = { decided: "bg-emerald-100 text-emerald-800", prop: "bg-amber-100 text-amber-900", open: "bg-red-100 text-red-800" };
const hm = (t) => { const d = new Date(t); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function histText(lang, h) {
  return (h.k || []).map(([key, v = {}]) => {
    const vv = { ...v };
    if (v.sub) vv.type = typeName(lang, v.sub);
    if (v.subs) vv.list = v.subs.map((x) => typeCode(x)).join(", ");
    if (key === "hSubmitted") vv.ids = [v.pr, v.rr].filter(Boolean).join(", ") || "—";
    return pt(lang, key, vv);
  }).join(" · ");
}
function Editor({ row, lang, onDone }) {
  const v0 = row.v || row.r.yai;
  const [v, setV] = useState({ internal: v0.internal || 0, borrow: v0.borrow || 0, rent: v0.rent || 0, buy: v0.buy || 0 });
  const sum = v.internal + v.borrow + v.rent + v.buy; const ok = sum === row.need;
  const K = [["internal", "bInternal"], ["borrow", "bBorrow"], ["rent", "bRent"], ["buy", "bBuy"]];
  return <tr className="bg-sky-50/70"><td colSpan={8} className="px-3 py-2">
    <div className="flex flex-wrap items-end gap-3" data-no-i18n style={lang === "km" ? KM : undefined}>
      <span className="text-[12.5px] font-semibold text-slate-700">{typeName(lang, row.sub)}</span>
      {K.map(([k, l]) => <label key={k} className="text-[11.5px] text-slate-600">{pt(lang, l)}
        <input type="number" min={0} max={row.need} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Math.min(999, Number(e.target.value) || 0)) })} className="ml-1 w-14 rounded border border-slate-300 px-1.5 py-0.5 text-right tabular-nums text-[12.5px]" /></label>)}
      <span className={"text-[12px] " + (ok ? "text-emerald-700" : "text-red-600")}>{pt(lang, "eSum", { n: row.need, m: sum })}</span>
      <span className="ml-auto flex gap-1.5">
        <button onClick={() => onDone(null)} className="rounded-md border border-slate-300 px-2.5 py-1 text-[12px] font-semibold text-slate-600 hover:bg-white">{pt(lang, "eCancel")}</button>
        <button disabled={!ok} onClick={() => onDone(v)} className="rounded-md bg-[#2469df] px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-40">{pt(lang, "eSave")}</button>
      </span>
    </div>
  </td></tr>;
}
function DecisionBoard({ plan, pl, lang, toast }) {
  const rows = boardRows(plan, pl); const [edit, setEdit] = useState(null); const locked = !!pl.sub;
  const c = (k) => rows.filter((r) => r.state === k).length;
  const hist = [...(pl.hist || [])].reverse().slice(0, 7);
  const th = "px-2 py-1.5 font-semibold text-right";
  const num = (x, k) => (x.v ? <span className={"tabular-nums " + (x.v[k] ? "font-semibold text-slate-800" : "text-slate-300")}>{x.v[k]}</span> : <span className="text-slate-300">—</span>);
  const btn = "rounded-md border px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap ";
  return <Card pad={false} className="min-w-0 flex flex-col">
    <div className="flex flex-wrap items-baseline gap-x-2 px-3 py-2 border-b border-slate-100" data-no-i18n style={lang === "km" ? KM : undefined}>
      <span className="font-bold text-[14px] text-slate-800">{pt(lang, "bTitle")}</span><span className="text-[12px] text-slate-500">{pt(lang, "bSub")}</span>
      {locked && <span className="ml-auto rounded-md bg-blue-100 px-2 py-0.5 text-[11.5px] font-semibold text-blue-800">{pt(lang, "locked")}</span>}
    </div>
    <div className="max-h-[300px] overflow-y-auto" data-no-i18n style={lang === "km" ? KM : undefined}>
      {!rows.length ? <div className="px-3 py-6 text-center text-[12.5px] text-slate-500">{pt(lang, "bEmpty")}</div> :
      <table className="w-full text-[12.5px]">
        <thead className="sticky top-0 bg-slate-50 z-10"><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
          <th className="px-3 py-1.5 font-semibold">{pt(lang, "bType")}</th><th className={th}>{pt(lang, "bNeed")}</th><th className={th}>{pt(lang, "bInternal")}</th><th className={th}>{pt(lang, "bBorrow")}</th><th className={th}>{pt(lang, "bRent")}</th><th className={th}>{pt(lang, "bBuy")}</th><th className="px-2 py-1.5 font-semibold">{pt(lang, "bStatus")}</th><th className="px-2 py-1.5" /></tr></thead>
        <tbody>{rows.map((x) => <React.Fragment key={x.sub}>
          <tr className="border-t border-slate-100">
            <td className="px-3 py-1"><span className="font-mono font-semibold text-slate-800">{typeCode(x.sub)}</span> <span className="text-slate-600">{lang === "en" ? shortName(x.sub) : ((SUB[x.sub] || {})[lang] || shortName(x.sub))}</span></td>
            <td className="px-2 py-1 text-right tabular-nums font-semibold">{x.need}{x.gap > 0 && <div className="text-[10.5px] font-normal text-red-600">{pt(lang, "gapN", { n: x.gap })}</div>}</td>
            <td className="px-2 py-1 text-right">{num(x, "internal")}</td><td className="px-2 py-1 text-right">{num(x, "borrow")}</td><td className="px-2 py-1 text-right">{num(x, "rent")}</td><td className="px-2 py-1 text-right">{num(x, "buy")}</td>
            <td className="px-2 py-1"><span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + ST_TONE[x.state]}>{x.state === "decided" ? pt(lang, "sDecided") : x.state === "prop" ? pt(lang, "sProp") : pt(lang, "sOpen", { n: x.open })}</span>
              {x.state === "decided" && <div className="text-[10.5px] text-slate-400">{x.by === "pa" ? pt(lang, "whoPa") : pt(lang, "whoYou")} · {x.via === "board" ? pt(lang, "viaBoard") : pt(lang, "viaChat")}</div>}</td>
            <td className="px-2 py-1 text-right whitespace-nowrap">{!locked && <span className="inline-flex gap-1">
              {x.state === "prop" && <button onClick={() => { acceptProposals([x.sub], "you", "board"); toast(pt(lang, "hAccepted", { list: typeCode(x.sub) })); }} className={btn + "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}><Check size={11} className="inline -mt-0.5" /> {pt(lang, "aAccept")}</button>}
              {x.state !== "open" && <button onClick={() => setEdit(edit === x.sub ? null : x.sub)} className={btn + "border-slate-300 text-slate-700 hover:bg-slate-50"}><Pencil size={11} className="inline -mt-0.5" /> {pt(lang, "aChange")}</button>}
              {x.state === "open" && <button onClick={() => askYtmPa(pt(lang, "askAbout", { code: typeCode(x.sub) }))} className={btn + "border-sky-300 text-sky-800 hover:bg-sky-50"}><MessageCircle size={11} className="inline -mt-0.5" /> {pt(lang, "aAsk")}</button>}
            </span>}</td>
          </tr>
          {edit === x.sub && <Editor row={x} lang={lang} onDone={(v) => { setEdit(null); if (v) { decide(x.sub, v, "you", "board"); toast(pt(lang, "hDecided", { type: typeCode(x.sub), i: v.internal, b: v.borrow, r: v.rent, y: v.buy })); } }} />}
        </React.Fragment>)}</tbody>
      </table>}
    </div>
    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-3 py-1.5 text-[12px]" data-no-i18n style={lang === "km" ? KM : undefined}>
      <span className="text-slate-500">{pt(lang, "bFoot", { d: c("decided"), p: c("prop"), o: c("open") })}</span>
      <span className="ml-auto flex gap-1.5">
        {!locked && c("open") > 0 && <button onClick={() => askYtmPa(pt(lang, "askAbout", { code: rows.filter((r) => r.state === "open").map((r) => typeCode(r.sub)).join(", ") }))} className={btn + "border-sky-300 text-sky-800 hover:bg-sky-50"}><MessageCircle size={11} className="inline -mt-0.5" /> {pt(lang, "aAsk")}</button>}
        {!locked && c("prop") > 0 && <button onClick={() => { const d = acceptProposals(null, "you", "board"); toast(pt(lang, "hAccepted", { list: d.map(typeCode).join(", ") })); }} className={btn + "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}><Check size={11} className="inline -mt-0.5" /> {pt(lang, "aAll")}</button>}
      </span>
    </div>
    <div className="border-t border-slate-100 px-3 py-1.5" data-no-i18n style={lang === "km" ? KM : undefined}>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{pt(lang, "hHead")}</div>
      {!hist.length ? <div className="text-[12px] text-slate-400 py-1">{pt(lang, "hNone")}</div> :
        <div className="max-h-[118px] overflow-y-auto">{hist.map((h, i) => <div key={h.at + "-" + i} className="flex gap-2 text-[12px] leading-[19px]">
          <span className="font-mono text-slate-500 whitespace-nowrap">{hm(h.at)}</span>
          <span className={"whitespace-nowrap font-semibold " + (h.who === "pa" ? "text-teal-700" : "text-slate-700")}>{h.who === "pa" ? pt(lang, "whoPa") : pt(lang, "whoYou")}</span>
          <span className="text-slate-700 min-w-0">{histText(lang, h)}</span>
          <span className="ml-auto whitespace-nowrap text-slate-400">{h.via === "board" ? pt(lang, "viaBoard") : pt(lang, "viaChat")}</span>
        </div>)}</div>}
    </div>
  </Card>;
}

// ---------- 4 · weekly machine adding plan ----------
function Weekly({ plan, lang }) {
  const C = [["internal", "Internal", "bg-sky-100 text-sky-900"], ["borrow", "Borrow", "bg-violet-100 text-violet-800"], ["rent", "Rent", "bg-amber-100 text-amber-900"], ["buy", "Buy", "bg-red-100 text-red-800"]];
  const n = plan.toRaise.length;
  return <Card pad={false} className="mb-3">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 border-b border-slate-100">
      <span className="font-bold text-[14px] text-slate-800">4 · Weekly machine adding plan</span><span className="text-[12px] text-slate-500">from the decisions · types covered inside the factory are added automatically</span>
      <span className="ml-auto flex items-center gap-2">
        {plan.pl.sub ? <span data-no-i18n style={lang === "km" ? KM : undefined} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 px-3 py-1.5 text-[13px] font-semibold text-blue-800"><Check size={14} /> {pt(lang, "subBadge", { id: "" }).replace(/ · $/, "")} · {[plan.pl.sub.pr, plan.pl.sub.rr].filter(Boolean).map((id) => <Link key={id} to={BASE + "/purchase"} className="font-mono underline">{id}</Link>).reduce((a, x, i) => (i ? [...a, ", ", x] : [x]), [])}</span>
          : <button onClick={() => askYtmPa(pt(lang, "subOpen"))} data-no-i18n style={lang === "km" ? KM : undefined} className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold " + (n || plan.undecided ? "bg-[#f58b40] text-white hover:bg-[#e07a30]" : "bg-slate-100 text-slate-500")}><Send size={14} /> <span>{pt(lang, "subOpen")}</span>{n > 0 && <span className="rounded-full bg-white/25 px-1.5 text-[11px]">{n}</span>}</button>}
      </span>
    </div>
    <table className="w-full text-[12.5px]">
      <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50"><th className="px-3 py-1.5 font-semibold">Week</th>{C.map(([k, l]) => <th key={k} className="px-3 py-1.5 font-semibold text-right">{l}</th>)}<th className="px-3 py-1.5 font-semibold text-right">Total</th><th className="px-3 py-1.5 font-semibold">Cost</th></tr></thead>
      <tbody>{plan.weeks.map((w) => <tr key={w.key} className="border-t border-slate-100">
        <td className="px-3 py-1 font-mono">{w.label}</td>
        {C.map(([k, , tone]) => <td key={k} className="px-3 py-1 text-right">{w[k] ? <span className={"inline-block min-w-[28px] rounded-md px-1.5 text-center font-semibold tabular-nums " + tone}>{w[k]}</span> : <span className="text-slate-300">0</span>}</td>)}
        <td className="px-3 py-1 text-right font-bold tabular-nums">{w.total}</td>
        <td className="px-3 py-1 text-[12px] text-slate-600 tabular-nums">{w.buy || w.rent ? `$${(w.buy * PRICE.buy).toLocaleString("en-US")} + $${(w.rent * PRICE.rentMonth).toLocaleString("en-US")}/mo` : "—"}</td>
      </tr>)}
        <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold"><td className="px-3 py-1.5">Total</td>{C.map(([k]) => <td key={k} className="px-3 py-1.5 text-right tabular-nums">{plan.tot[k]}</td>)}<td className="px-3 py-1.5 text-right tabular-nums">{plan.tot.total}</td>
          <td className="px-3 py-1.5 text-[12px] tabular-nums">{plan.tot.buy || plan.tot.rent ? `$${(plan.tot.buy * PRICE.buy).toLocaleString("en-US")} + $${(plan.tot.rent * PRICE.rentMonth).toLocaleString("en-US")}/mo` : "—"}</td></tr>
      </tbody>
    </table>
    {plan.undecided > 0 && <div className="px-3 py-1.5 border-t border-slate-100 text-[12px] text-amber-800"><span>Still to decide</span> <b>{plan.undecided}</b> <span>machines — decide them in the chat to fill the plan</span></div>}
  </Card>;
}

export function MachinePlanView({ s, mm, toast }) {
  const lang = useContext(LangCtx); const t0 = today0();
  const plan = useMemo(() => {
    const p = machinePlan(s, mm, t0); const pl = planOf(mm);
    const by1 = {}; const by2 = {}; p.units.forEach((u) => { const m = u.wave === 1 ? by1 : by2; (m[u.sub] = m[u.sub] || []).push(u.date); });
    const sp = (xs) => { if (!xs || !xs.length) return ""; const f = (t) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }); const a = Math.min(...xs); const b = Math.max(...xs); return a === b ? f(a) : f(a) + "–" + f(b); };
    return { ...p, pl, d1Of: (sub) => sp(by1[sub]), d2Of: (sub) => sp(by2[sub]), prs: mm.prs.filter((x) => x.fromPlan), undecided: p.rows.reduce((a, r) => a + (r.status === "short" || r.status === "decide" ? r.statusN : 0), 0) };
  }, [s, mm, t0]);
  const secs = useMemo(() => boardSections(s, mm, t0), [s, mm, t0]);
  const [focus, setFocus] = useState(null);
  useEffect(() => { hydratePlan(); }, []);
  // a row in section 2 → the YTM PA on the right explains it and puts its proposal on the board
  const onPick = (sub) => { setFocus(sub); askYtmPa(pt(lang, "askAbout", { code: typeCode(sub) })); };
  return <>
    <Sections secs={secs} />
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-3 mb-3 items-start">
      <Requirement plan={plan} focus={focus || (plan.rows.find((r) => r.gap > 0 && r.status !== "planned") || {}).sub} onPick={onPick} />
      <DecisionBoard plan={plan} pl={plan.pl} lang={lang} toast={toast} />
    </div>
    <Weekly plan={plan} lang={lang} />
  </>;
}
export const PLAN_OPEN = ["Requested", "Mechanic Assigned"];
