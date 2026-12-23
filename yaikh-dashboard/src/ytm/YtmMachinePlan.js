// YTM demo — the Machine request page's planning view (Gamini 2026-12-23, his approved draft):
//   1 machine board by section (types only, no location) · 2 total in use + next / then requirement + gap ·
//   3 decide with the YTM PA (chat; the decision saves into the plan) · 4 weekly machine adding plan → PRs.
// Figures from ytmPlan.js (built on stockPlan, the same as the TV board, Stock column and YTM PA).
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Send, ShoppingCart, Undo2 } from "lucide-react";
import { today0, ME } from "./ytmStore";
import { SUB, SUPPLIERS, dayKey } from "./ytmSeed";
import { PRICE } from "./ytmSuggest";
import { machinePlan, boardSections, planOf, shortName, typeCode, runCost, payback } from "./ytmPlan";
import { pt, typeName, parseDecision, typeIn } from "./ytmPlanI18n";
import { Card, LangCtx, BASE, KM } from "./ytmUi";
import { actMM } from "./YtmMachineMgmt";

const stamp = (pre) => pre + "-" + dayKey().replace(/-/g, "").slice(2) + "-" + String(Math.floor(Math.random() * 9000) + 1000);
const OPEN = ["Requested", "Mechanic Assigned"];

// ---------- actions (demo, reversible) ----------
export function decide(sub, d) {
  actMM((x) => { const pl = planOf(x); pl.dec[sub] = { internal: d.internal || 0, borrow: d.borrow || 0, rent: d.rent || 0, buy: d.buy || 0, at: Date.now() }; });
}
function say(msgs) { actMM((x) => { const pl = planOf(x); pl.chat = [...(pl.chat || []), ...msgs].slice(-60); }); }
/** Take back what the plan raised: its PRs, the requests they marked "on order" and the machines it borrowed. */
function revert(x, sub) {
  const pl = planOf(x);
  const drop = new Set(x.prs.filter((p) => p.fromPlan && (!sub || p.sub === sub)).map((p) => p.id));
  x.mreqs.forEach((r) => {
    if (!r.src || !OPEN.includes(r.status)) return;
    if (r.src.pr && drop.has(r.src.pr)) delete r.src;
    else if (r.src.kind === "borrow" && r.src.fromPlan && (!sub || r.sub === sub)) { r.machine = r.src.prev || ""; r.unsourced = !!r.src.prevUnsourced; delete r.src; }
  });
  Object.keys(pl.ord2).forEach((k) => { if (drop.has(pl.ord2[k].pr)) delete pl.ord2[k]; });
  x.prs = x.prs.filter((p) => !drop.has(p.id));
}
export function undoLast() {
  let sub = null;
  actMM((x) => { const pl = planOf(x); const last = Object.entries(pl.dec).sort((a, b) => b[1].at - a[1].at)[0]; if (!last) return; sub = last[0]; revert(x, sub); delete pl.dec[sub]; });
  return sub;
}
export function resetPlan() { actMM((x) => { revert(x, null); x.plan = { v: 1, dec: {}, ord2: {}, chat: [], seq: 0 }; }); }
/** Raise the machine purchase requests: one PR per machine type, mode (buy / rent) and wave; borrow the idle machines. */
export function generatePRs(plan) {
  const groups = {};
  plan.toRaise.forEach((u) => { const k = u.sub + "|" + u.mode + "|" + u.wave; (groups[k] = groups[k] || []).push(u); });
  const ids = [];
  actMM((x) => {
    const pl = planOf(x);
    Object.values(groups).forEach((us) => {
      const { sub, mode, wave } = us[0]; const id = stamp("PR"); ids.push(id); const nm = (SUB[sub] || {}).en || sub;
      x.prs.unshift({ id, at: Date.now(), kind: mode === "buy" ? "Machine — Buy" : "Machine — Rent", supplier: mode === "buy" ? SUPPLIERS[0].name : SUPPLIERS[3].name,
        items: [{ code: (mode === "buy" ? "M-BUY-" : "M-RENT-") + sub, name: nm + (mode === "buy" ? " (buy)" : " (rent, per month)"), qty: us.length, price: mode === "buy" ? PRICE.buy : PRICE.rentMonth }],
        status: "PR Raised", po: "", by: ME.name, mr: us.filter((u) => u.wave === 1).map((u) => u.id), fromPlan: true, sub, wave, note: "Machine adding plan · " + (wave === 1 ? "next style" : "following style") });
      us.forEach((u) => {
        if (u.wave === 1) { const q = x.mreqs.find((r) => r.id === u.id); if (q) q.src = { kind: mode, pr: id }; }
        else pl.ord2[u.id] = { mode, pr: id };
      });
    });
    plan.toBorrow.forEach((u) => { const q = x.mreqs.find((r) => r.id === u.id); if (!q || !u.a || !u.a.no) return; q.src = { kind: "borrow", from: u.a.from, prev: q.machine, prevUnsourced: !!q.unsourced, fromPlan: true }; q.machine = u.a.no; q.unsourced = false; });
  });
  return ids;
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

// ---------- 3 · decide with the YTM PA ----------
// a stored message: { from: "pa" | "me", k: [key, vars][] } (re-rendered in the current language) or { text }
function render(m, lang) {
  if (m.text) return m.text;
  return (m.k || []).map(([key, v]) => {
    const vv = { ...v }; if (v.sub) vv.type = typeName(lang, v.sub); if (v.thenN) vv.then = pt(lang, "then", { n: v.thenN, d: v.thenD });
    if (v.subs) vv.list = v.subs.slice(0, 5).map((s) => typeName(lang, s) + (v.gaps ? ` ${v.gaps[s]}` : "")).join(", ") + (v.subs.length > 5 ? ` +${v.subs.length - 5}` : "");
    return pt(lang, key, vv);
  }).join("\n");
}
const explainK = (r, plan) => {
  const v = { sub: r.sub, next: r.next, d1: plan.d1Of(r.sub), thenN: r.then, thenD: plan.d2Of(r.sub), total: r.total, wh: r.wh, ch: r.change, idle: r.idle, gap: r.gap, rm: PRICE.rentMonth, run: runCost(), buy: PRICE.buy, pb: payback(), i: r.yai.internal, b: r.yai.borrow, r: r.yai.rent, y: r.yai.buy };
  if (!r.gap) return [["covered", { sub: r.sub, i: r.internal, b: r.idle }]];
  return [["ex1", v], ["ex2", v], ["ex3", v], ["ex4", v], ["ex5", v]];
};
const mdLite = (t) => String(t).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((p, i) => {
  const b = p.match(/^\*\*([^*]+)\*\*$/); if (b) return <b key={i}>{b[1]}</b>;
  const a = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/); if (a) { const to = a[2].replace(/^\/experience\/dashboard/, ""); return to.startsWith("/") ? <Link key={i} to={to} className="text-[#2469df] underline">{a[1]}</Link> : <a key={i} href={a[2]} className="text-[#2469df] underline">{a[1]}</a>; }
  return <React.Fragment key={i}>{p}</React.Fragment>;
});

function PlanChat({ plan, chat, focus, setFocus, lang }) {
  const [q, setQ] = useState(""); const [busy, setBusy] = useState(false); const box = useRef(null);
  const gaps = plan.rows.filter((r) => r.gap > 0 && r.status !== "planned");
  const subs = plan.rows.filter((r) => r.total > 0).map((r) => r.sub);
  const fr = plan.rows.find((r) => r.sub === focus) || gaps[0] || null;
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [chat.length, focus, busy]);
  const head = gaps.length ? [["hello", { n: gaps.length, subs: gaps.map((r) => r.sub), gaps: Object.fromEntries(gaps.map((r) => [r.sub, r.statusN])) }]] : [["allCovered", {}]];
  const intro = [{ from: "pa", k: head }, ...(fr && !chat.length ? [{ from: "pa", k: explainK(fr, plan) }] : [])];
  const pick = (sub) => { setFocus(sub); const r = plan.rows.find((x) => x.sub === sub); if (r) say([{ from: "pa", k: explainK(r, plan) }]); };
  const apply = (r, d, me) => {
    const avail = r.internal; const avB = r.idle; const out = [];
    let i = d.internal === "all" ? avail : d.internal; let b = d.borrow === "all" ? avB : d.borrow;
    if (i === null || i === undefined) i = d.rent !== null || d.buy !== null || d.accept ? avail : 0;
    if (b === null || b === undefined) b = d.rent !== null || d.buy !== null || d.accept ? avB : 0;
    if (i > avail) { out.push(["capInt", { n: avail }]); i = avail; }
    if (b > avB) b = avB;
    const restAfter = Math.max(0, r.total - i - b);
    let rent = d.rent === "all" ? restAfter : d.rent || 0; let buy = d.buy === "all" ? restAfter : d.buy || 0;
    if (rent + buy > restAfter) { out.push(["capAll", { sub: r.sub, n: r.total }]); if (rent > restAfter) { rent = restAfter; buy = 0; } else buy = restAfter - rent; }
    decide(r.sub, { internal: i, borrow: b, rent, buy });
    const left = restAfter - rent - buy;
    out.push(["saved", { sub: r.sub, i, b, r: rent, y: buy }]); if (left > 0) out.push(["left", { sub: r.sub, n: left }]);
    say([...(me ? [{ from: "me", text: me }] : []), { from: "pa", k: out }]);
    const nextGap = gaps.find((x) => x.sub !== r.sub);
    if (!left && nextGap) setTimeout(() => pick(nextGap.sub), 250);
    else if (!left && !nextGap) setTimeout(() => say([{ from: "pa", k: [["allDone", {}]] }]), 250);
  };
  const send = async (text) => {
    const raw = String(text || "").trim(); if (!raw) return; setQ("");
    const d = parseDecision(raw); const named = typeIn(raw, subs); const r = plan.rows.find((x) => x.sub === (named || (fr && fr.sub)));
    if (d.undo) { const sub = undoLast(); say([{ from: "me", text: raw }, { from: "pa", k: [sub ? ["undone", { sub }] : ["noUndo", {}]] }]); return; }
    if (d.reset) { resetPlan(); say([{ from: "me", text: raw }, { from: "pa", k: [["reset", {}]] }]); return; }
    if (d.generate) { const ids = generatePRs(plan); say([{ from: "me", text: raw }, { from: "pa", k: [ids.length ? ["generated", { list: ids.join(", ") }] : ["noGen", {}]] }]); return; }
    if (d.next && !d.any) { const n = gaps.find((x) => x.sub !== (fr && fr.sub)) || gaps[0]; say([{ from: "me", text: raw }]); if (n) pick(n.sub); return; }
    if (d.any || d.accept) {
      if (!r) { say([{ from: "me", text: raw }, { from: "pa", k: [["askType", { subs: gaps.map((x) => x.sub) }]] }]); return; }
      if (named && named !== focus) setFocus(named);
      apply(r, d.accept && !d.any ? { ...r.yai, accept: true } : d, raw); return;
    }
    if (named && r) { say([{ from: "me", text: raw }]); setFocus(named); say([{ from: "pa", k: explainK(r, plan) }]); return; }
    // anything else: the YTM PA answers it (skills first; the M4 wording only when every figure matches)
    say([{ from: "me", text: raw }]); setBusy(true);
    try {
      const { ytmPaAnswer } = await import("../chatbot/YTM-PA/ytm-skills");
      const a = await ytmPaAnswer(raw, [], lang);
      say([a && a.text ? { from: "pa", text: a.text } : { from: "pa", k: [["noNums", { i: fr ? fr.yai.internal : 0, gap: fr ? fr.gap : 0 }]] }]);
    } catch (e) { say([{ from: "pa", k: [["noNums", { i: fr ? fr.yai.internal : 0, gap: fr ? fr.gap : 0 }]] }]); } finally { setBusy(false); }
  };
  const chip = "rounded-full border px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ";
  const all = [...intro, ...chat];
  return <Card pad={false} className="min-w-0 flex flex-col">
    <div className="flex flex-wrap items-baseline gap-x-2 px-3 py-2 border-b border-slate-100"><span className="font-bold text-[14px] text-slate-800">3 · Decide with YTM PA</span><span className="text-[12px] text-slate-500">the decision saves into the plan</span></div>
    <div ref={box} data-no-i18n className="h-[300px] overflow-y-auto px-3 py-2 space-y-1.5 bg-slate-50/60" style={lang === "km" ? KM : undefined}>
      {all.map((m, i) => <div key={i} className={"max-w-[88%] rounded-xl px-3 py-1.5 text-[12.5px] leading-[1.55] whitespace-pre-line " + (m.from === "me" ? "ml-auto bg-[#2469df] text-white" : "bg-white border border-slate-200 text-slate-800")}>{m.from === "me" ? m.text : mdLite(render(m, lang))}</div>)}
      {busy && <div className="text-[12px] text-slate-500">{pt(lang, "thinking")}</div>}
    </div>
    <div data-no-i18n className="flex flex-wrap gap-1.5 px-3 pt-2" style={lang === "km" ? KM : undefined}>
      {fr && fr.gap > 0 && <>
        <button onClick={() => send(pt(lang, "accept"))} className={chip + "border-fuchsia-300 text-fuchsia-800 hover:bg-fuchsia-50"}>{pt(lang, "accept")} · {fr.yai.internal}+{fr.yai.borrow}+{fr.yai.rent}+{fr.yai.buy}</button>
        <button onClick={() => apply(fr, { internal: "all", borrow: "all", rent: "all", buy: null }, pt(lang, "rentAll", { n: fr.gap }))} className={chip + "border-cyan-300 text-cyan-800 hover:bg-cyan-50"}>{pt(lang, "rentAll", { n: fr.gap })}</button>
        <button onClick={() => apply(fr, { internal: "all", borrow: "all", rent: null, buy: "all" }, pt(lang, "buyAll", { n: fr.gap }))} className={chip + "border-amber-300 text-amber-900 hover:bg-amber-50"}>{pt(lang, "buyAll", { n: fr.gap })}</button>
      </>}
      {gaps.filter((r) => !fr || r.sub !== fr.sub).slice(0, 4).map((r) => <button key={r.sub} onClick={() => pick(r.sub)} className={chip + "border-slate-300 text-slate-700 hover:bg-slate-50"}>{typeCode(r.sub)} · {r.statusN}</button>)}
      {Object.keys(plan.pl.dec || {}).length > 0 && <button onClick={() => send("undo")} className={chip + "border-slate-300 text-slate-600 hover:bg-slate-50"}><Undo2 size={12} className="inline -mt-0.5" /> {pt(lang, "undo")}</button>}
    </div>
    <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-2 p-3">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pt(lang, "ph")} data-no-i18n className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-sky-200" style={lang === "km" ? KM : undefined} />
      <button type="submit" data-no-i18n className="rounded-lg bg-[#2469df] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#1d57bd]"><Send size={13} className="inline -mt-0.5" /> {pt(lang, "send")}</button>
    </form>
  </Card>;
}

// ---------- 4 · weekly machine adding plan ----------
function Weekly({ plan, onGenerate }) {
  const C = [["internal", "Internal", "bg-sky-100 text-sky-900"], ["borrow", "Borrow", "bg-violet-100 text-violet-800"], ["rent", "Rent", "bg-amber-100 text-amber-900"], ["buy", "Buy", "bg-red-100 text-red-800"]];
  const n = plan.toRaise.length; const prs = plan.prs;
  return <Card pad={false} className="mb-3">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 border-b border-slate-100">
      <span className="font-bold text-[14px] text-slate-800">4 · Weekly machine adding plan</span><span className="text-[12px] text-slate-500">from the decisions · types covered inside the factory are added automatically</span>
      <span className="ml-auto flex items-center gap-2">
        {prs.length > 0 && <span className="text-[12px] text-slate-600"><span>Raised</span> {prs.map((p) => <Link key={p.id} to={BASE + "/purchase"} className="font-mono text-blue-700 hover:underline mr-1">{p.id}</Link>)}</span>}
        <button onClick={onGenerate} className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold " + (n ? "bg-[#f58b40] text-white hover:bg-[#e07a30]" : "bg-slate-100 text-slate-500")}><ShoppingCart size={14} /> <span>Generate purchase request</span>{n > 0 && <span className="rounded-full bg-white/25 px-1.5 text-[11px]">{n}</span>}</button>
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
  const chat = (planOf(mm).chat || []);
  const onPick = (sub) => { setFocus(sub); const r = plan.rows.find((x) => x.sub === sub); if (r) say([{ from: "pa", k: explainK(r, plan) }]); };
  const onGenerate = () => {
    const ids = generatePRs(plan);
    say([{ from: "pa", k: [ids.length ? ["generated", { list: ids.join(", ") }] : ["noGen", {}]] }]);
    toast(ids.length ? `${ids.length} purchase requests raised · see Purchase` : "Decide rent or buy first");
  };
  return <>
    <Sections secs={secs} />
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-3 mb-3 items-start">
      <Requirement plan={plan} focus={focus || (plan.rows.find((r) => r.gap > 0 && r.status !== "planned") || {}).sub} onPick={onPick} />
      <PlanChat plan={plan} chat={chat} focus={focus} setFocus={setFocus} lang={lang} />
    </div>
    <Weekly plan={plan} onGenerate={onGenerate} />
  </>;
}
export { OPEN as PLAN_OPEN };
