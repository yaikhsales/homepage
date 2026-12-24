// CSR · AiOT › Water › Wastewater — two lab tests side by side against the limit (Gamini 2026-12-24: the before / after
// table with a line per parameter). Samples, limits and checks: waterFacts.js. Nothing is measured or made up here.
import React, { useState } from "react";
import { Panel } from "./csr";
import { compareLab, compareCounts, LAB, PARAMS, SOURCES, KH, ZDHC, limitText, show } from "./waterFacts";

const LIMITS = { kh: KH, zdhc: ZDHC };
const RESULT = {
  nowFailing: ["Now failing", "bad"], worse: ["Worse", "bad"], same: ["About the same", "none"], better: ["Better", "good"], nowPassing: ["Now passing", "good"],
  noLimit: ["No limit", "none"], one: ["Only in one test", "none"], untested: ["Not tested", "none"],
};
const INK = { bad: "text-rose-300", good: "text-emerald-300", none: "text-slate-400" };
const LINE = { bad: "#fb5b66", good: "#34d399", none: "#94a3b8" };

const Pill = ({ n, label, cls }) => <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${cls}`}><b className="tabular-nums">{n}</b><span>{label}</span></span>;
const Test = ({ k, v, fail }) => (
  <div className="flex flex-row items-center gap-2 md:flex-col md:items-end md:gap-1">
    <b className={`text-[15px] font-black tabular-nums ${fail ? "text-rose-300" : "text-white"}`}>{show(k, v)}</b>
    {fail !== null && <span className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase leading-none ${fail ? "bg-rose-500/20 text-rose-200" : "bg-emerald-500/20 text-emerald-300"}`}>{fail ? "Fail" : "Pass"}</span>}
  </div>
);

/** One line per parameter, each on its own scale from 0: the limit as a white tick, the earlier test as a ring, the later one as a dot. */
function Track({ r }) {
  const { from, to, range } = r, vals = [from, to, range && range[0], range && range[1]].filter((x) => typeof x === "number");
  const max = Math.max(...vals, 0) * 1.1 || 1, at = (v) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  const both = typeof from === "number" && typeof to === "number", tone = (RESULT[r.result] || [])[1];
  return (
    <div className="relative h-7 w-full" aria-hidden="true">
      <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-600/60" />
      {range && <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-emerald-500/30" style={{ left: at(range[0] || 0), width: `calc(${at(range[1])} - ${at(range[0] || 0)})` }} />}
      {both && <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ left: at(Math.min(from, to)), width: `calc(${at(Math.max(from, to))} - ${at(Math.min(from, to))})`, background: LINE[tone] }} />}
      {range && range.map((x, i) => typeof x === "number" && <span key={i} className="absolute top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-white" style={{ left: at(x) }} />)}
      {typeof from === "number" && <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-300 bg-slate-700" style={{ left: at(from) }} />}
      {typeof to === "number" && <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white" style={{ left: at(to), background: r.toFail === null ? "#94a3b8" : r.toFail ? "#e11d48" : "#16a34a" }} />}
    </div>
  );
}

const GRID = "md:grid md:grid-cols-[minmax(130px,1.5fr)_70px_90px_90px_minmax(150px,1.6fr)_90px_minmax(110px,1fr)] md:items-center md:gap-x-4";
const small = "text-[11px] text-slate-400 md:hidden";

export default function LabCompare({ samples }) {
  const list = samples || [];
  const [pick, setPick] = useState({ from: "", to: "" });
  const [law, setLaw] = useState("kh");
  if (list.length < 2) return null;
  const order = [...list].sort((a, b) => a.date.localeCompare(b.date)); // oldest first
  const find = (id) => order.find((s) => s.sample === id);
  let from = find(pick.from) || order[0], to = find(pick.to) || order[order.length - 1];
  if (from.date > to.date) [from, to] = [to, from]; // whichever way they are picked, earlier is on the left
  const rows = compareLab(from, to, law), n = compareCounts(rows), L = LIMITS[law];
  const sel = (label, value, key, other) => (
    <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-slate-300 sm:flex-none"><span className="whitespace-nowrap">{label}</span>
      <select value={value.sample} onChange={(e) => setPick({ from: from.sample, to: to.sample, [key]: e.target.value })} className="min-w-0 flex-1 rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-xs font-bold text-white">
        {[...order].reverse().map((s) => <option key={s.sample} value={s.sample} disabled={s.sample === other.sample}>{s.date} · {s.sample}</option>)}
      </select></label>
  );
  return (
    <Panel title="Compare two lab tests" className="mb-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {sel("Earlier test", from, "from", to)}{sel("Later test", to, "to", from)}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 md:ml-auto"><span>Limits from</span>
          <span className="inline-flex overflow-hidden rounded-md border border-slate-600">{["kh", "zdhc"].map((k) => <button key={k} type="button" aria-pressed={law === k} onClick={() => setLaw(k)} className={`px-2.5 py-1.5 font-bold ${law === k ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300 hover:text-white"}`}>{SOURCES[k].short}</button>)}</span></div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Pill n={n.better} label="better" cls="border-emerald-500/40 bg-emerald-500/20 text-emerald-300" />
        <Pill n={n.worse} label="worse" cls="border-rose-400/40 bg-rose-500/20 text-rose-200" />
        <Pill n={n.same} label="about the same" cls="border-slate-500/50 bg-slate-500/20 text-slate-200" />
        {n.nowFailing > 0 && <Pill n={n.nowFailing} label="now failing" cls="border-rose-600 bg-rose-600 text-white" />}
        {n.nowPassing > 0 && <Pill n={n.nowPassing} label="now passing" cls="border-emerald-600 bg-emerald-600 text-white" />}
      </div>
      <div className="overflow-x-auto rounded-lg bg-slate-900/40"><div className="md:min-w-[840px]">
        <div className={`hidden rounded-t-lg bg-slate-700/40 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-300 ${GRID}`}>
          <span>Parameter</span><span className="text-right">Limit</span><span className="text-right tabular-nums">{from.date}</span><span className="text-right tabular-nums">{to.date}</span><span>Earlier → later vs limit</span><span className="text-right">Difference</span><span>Result</span>
        </div>
        {rows.map((r) => { const [label, tone] = RESULT[r.result]; return (
          <div key={r.k} data-row={r.k} data-result={r.result} className={`grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-700/60 px-3 py-2.5 ${GRID}`}>
            <div><b className="text-[14px] text-white">{PARAMS[r.k][0]}</b>{PARAMS[r.k][1] && <div className="text-[11px] text-slate-400">{PARAMS[r.k][1]}</div>}</div>
            <div className="text-right text-xs tabular-nums text-slate-200"><span className={small}><span>Limit</span> </span>{L[r.k] ? limitText(L[r.k], law === "kh") : "—"}</div>
            <div className="md:text-right"><div className={small}>{from.date}</div><Test k={r.k} v={r.from} fail={r.fromFail} /></div>
            <div className="md:text-right"><div className={small}>{to.date}</div><Test k={r.k} v={r.to} fail={r.toFail} /></div>
            <div className="col-span-2 md:col-span-1"><Track r={r} /></div>
            <div className={`text-xs font-bold tabular-nums md:text-right ${INK[tone]}`}>{r.pct === null ? "—" : <>{r.pct > 0 ? "▲" : r.pct < 0 ? "▼" : ""} {Math.abs(r.pct).toFixed(1)} %</>}</div>
            <div className={`text-right text-xs font-bold md:text-left ${INK[tone]}`}>{label}</div>
          </div>); })}
      </div></div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-2 border-slate-300 bg-slate-700" /><span>Earlier test</span></span>
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-rose-600" /><i className="h-2.5 w-2.5 rounded-full bg-green-600" /><span>Later test (fail / pass)</span></span>
        <span className="inline-flex items-center gap-1.5"><i className="h-3.5 w-0.5 bg-white" /><span>Limit</span></span>
        <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-4 rounded" style={{ background: LINE.bad }} /><span>worse</span></span>
        <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-4 rounded" style={{ background: LINE.good }} /><span>better</span></span>
        <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-4 rounded bg-emerald-500/30" /><span>Allowed range</span></span>
        <span className="text-slate-400">Each row has its own scale.</span>
      </div>
      <p className="mt-1 text-xs text-slate-400">Better or worse is judged against the limit: lower for a maximum, nearer the middle for a range. Changes within 2% count as about the same.</p>
    </Panel>
  );
}
