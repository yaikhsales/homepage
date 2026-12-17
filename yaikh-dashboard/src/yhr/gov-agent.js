// YHR government-portal agents — LACMS · FWCMS · NSSF (Gamini 2026-12-16).
// Fixed commands like the IEWS White/Green agents: log in, fill forms, check status,
// download. On the demo every run is SIMULATED (/api/gov-agents) — the real agent
// drives a Chrome where the user signed in themselves; no password is ever stored.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ExternalLink, Play, X, Sparkles, CalendarClock, AlertTriangle, CheckCircle2, XCircle, Loader2, Info, ChevronDown, ChevronRight, Bot, ListChecks,
} from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";
const LIVE = new Set(["queued", "login", "filling", "submitted"]);
const STATUS = {
  queued: { label: "Queued", c: "bg-slate-100 text-slate-600" },
  login: { label: "Waiting for login", c: "bg-amber-100 text-amber-700" },
  filling: { label: "Filling", c: "bg-indigo-100 text-indigo-700" },
  submitted: { label: "Submitted", c: "bg-sky-100 text-sky-700" },
  done: { label: "Done", c: "bg-emerald-100 text-emerald-700" },
  failed: { label: "Failed", c: "bg-rose-100 text-rose-700" },
};
const ACCENT = { lacms: "from-sky-600 to-sky-700", fwcms: "from-pink-600 to-pink-700", nssf: "from-teal-600 to-teal-700" };
const fmtDate = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
const usd = (n) => `$${(Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function nssfLine(rates, wageUsd) {
  const khr = Math.min(rates.wageMaxKhr, Math.max(rates.wageMinKhr, (wageUsd || 0) * rates.khrPerUsd));
  const base = khr / rates.khrPerUsd;
  const er = rates.schemes.reduce((s, x) => s + base * x.employer, 0);
  const ee = rates.schemes.reduce((s, x) => s + base * x.employee, 0);
  return { base, er, ee };
}

function Chip({ status }) {
  const s = STATUS[status] || STATUS.queued;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${s.c}`}>
      {LIVE.has(status) && <Loader2 size={10} className="animate-spin" />}
      {status === "done" && <CheckCircle2 size={10} />}
      {status === "failed" && <XCircle size={10} />}
      {s.label}
    </span>
  );
}

export default function GovAgent({ onBack }) {
  const navigate = useNavigate();
  const { portal = "nssf" } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [runCmd, setRunCmd] = useState(null);
  const [openJob, setOpenJob] = useState(null);

  const load = useCallback(() => fetch(`/api/gov-agents?portal=${encodeURIComponent(portal)}`).then((r) => r.json()).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setErr(""); setData(d);
  }).catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the agent.")), [portal]);
  useEffect(() => { setData(null); load(); }, [load]);

  const jobs = data?.jobs || [];
  const live = jobs.some((j) => LIVE.has(j.status));
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [live, load]);

  const handleBack = () => (onBack ? onBack() : navigate("/dashboard/yhr"));
  const P = data?.portal;
  const cmds = useMemo(() => data?.commands || [], [data]);
  const cmdName = useMemo(() => Object.fromEntries(cmds.map((c) => [c.key, c.en])), [cmds]);
  const nssfTotals = useMemo(() => {
    if (!data?.rates) return null;
    const people = cmds.find((c) => c.key === "monthly_declaration")?.items || [];
    return people.reduce((t, p) => { const l = nssfLine(data.rates, p.wage_usd); return { n: t.n + 1, er: t.er + l.er, ee: t.ee + l.ee }; }, { n: 0, er: 0, ee: 0 });
  }, [data, cmds]);

  const askAgent = () => {
    const pend = cmds.filter((c) => c.pending && c.pending.length).map((c) => `${c.en}: ${c.pending.length} waiting`);
    const failed = jobs.filter((j) => j.status === "failed").slice(0, 3).map((j) => `${cmdName[j.command]} (${j.no}) failed: ${j.result?.error || ""}`);
    const text = [
      `I'm looking at the ${P?.name} agent for ${COMPANY} (${P?.full}).`,
      pend.length ? `Waiting: ${pend.join("; ")}.` : "Nothing is waiting to be declared.",
      (data?.dues || []).length ? `Due: ${data.dues.map((d) => `${d.label} (${d.date})`).join("; ")}.` : "",
      failed.length ? `Recent failures: ${failed.join(" | ")}` : "",
      "What should HR do first on this portal, and what documents should we prepare?",
    ].filter(Boolean).join("\n");
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 max-md:px-3 py-3 border-b border-slate-100 flex items-center justify-between gap-3 bg-white shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ACCENT[portal] || ACCENT.nssf} text-white flex items-center justify-center shrink-0`}><Bot size={20} /></div>
          <div className="min-w-0">
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">{P ? `${P.name} Agent` : "Agent"}</h2>
            <div className="text-xs text-slate-400 truncate">{P ? `${P.km} · ${P.full} · ${P.owner}` : COMPANY}</div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-end gap-2 min-w-0 max-md:flex-wrap max-md:gap-y-1">
          {/* the top bar hides the page's back/title block, so the agent's name sits here too */}
          {P && <div className="mr-auto min-w-0 flex items-baseline gap-2 max-md:basis-full"><span className="whitespace-nowrap text-base font-black text-slate-800 uppercase tracking-tight">{P.name} Agent</span><span className="text-xs text-slate-400 truncate">{P.km} · {P.full}</span></div>}
          {portal === "nssf" && <button onClick={() => navigate("/dashboard/nssf")} className="flex items-center gap-1 whitespace-nowrap max-md:min-h-[40px] text-xs font-bold text-teal-700 border border-teal-200 rounded-lg hover:bg-teal-50 px-2 py-1.5">NSSF Management</button>}
          {P && <a href={P.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 whitespace-nowrap max-md:min-h-[40px] text-xs font-bold text-slate-500 hover:text-indigo-700 px-2 py-1.5"><ExternalLink size={13} /> Open the government site</a>}
          <button onClick={askAgent} disabled={!data} className="flex items-center gap-1.5 whitespace-nowrap max-md:min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask the agent</button>
        </div>
      </div>

      <div className="px-6 lg:px-8 max-md:px-3 py-1.5 bg-amber-50 border-b border-amber-100 text-[11px] text-amber-800 flex items-center gap-2 shrink-0">
        <Info size={13} /> Demo: simulated runs — the real agent drives the portal in your own signed-in Chrome. Nothing is sent to the government, and no password is ever asked for or stored.
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {data && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
            <div className="xl:col-span-2 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {cmds.map((c) => {
                  const n = c.pending ? c.pending.length : c.items.length;
                  return (
                    <div key={c.key} className="rounded-xl border border-slate-200 bg-white p-2.5 flex flex-col gap-1">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-black text-slate-800 leading-tight">{c.en}</div>
                          <div className="text-[10px] text-slate-400 truncate">{c.km} · {c.zh}</div>
                        </div>
                        {c.confirm && <span className="text-[9px] font-bold uppercase rounded bg-amber-100 text-amber-700 px-1.5 py-0.5 shrink-0">to confirm</span>}
                      </div>
                      <div className="text-[11px] text-slate-600 leading-snug">{c.what}</div>
                      <div className="flex items-center gap-2 mt-auto pt-1">
                        {c.items.length > 0 && <span className={`text-[10px] font-bold rounded px-1.5 py-0.5 ${c.pending && n ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{c.pending ? `${n} waiting` : `${n} record${n === 1 ? "" : "s"}`}</span>}
                        {c.lastRun && <Chip status={c.lastRun.status} />}
                        <button onClick={() => setRunCmd(c)} className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Play size={12} /> Run</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2"><ListChecks size={15} className="text-slate-500" /><span className="text-sm font-black">Runs</span><span className="text-[11px] text-slate-400">{jobs.length}</span>{live && <span className="text-[11px] text-indigo-600 flex items-center gap-1"><Loader2 size={11} className="animate-spin" /> running…</span>}</div>
                <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
                  {jobs.length === 0 && <div className="p-4 text-center text-xs text-slate-400">No runs yet.</div>}
                  {jobs.map((j) => (
                    <div key={j.no}>
                      <button onClick={() => setOpenJob(openJob === j.no ? null : j.no)} className="w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-xs">
                        {openJob === j.no ? <ChevronDown size={13} className="text-slate-400" /> : <ChevronRight size={13} className="text-slate-400" />}
                        <span className="font-mono text-[10px] text-slate-400 w-[92px] shrink-0">{j.no}</span>
                        <span className="font-bold text-slate-700 truncate flex-1">{cmdName[j.command] || j.command}</span>
                        <span className="text-slate-400 w-[64px] shrink-0">{j.items.length ? `${j.items.length} rec.` : ""}</span>
                        <span className="w-[120px] shrink-0"><Chip status={j.status} /></span>
                        <span className="text-slate-400 w-[96px] shrink-0 text-right">{fmtDate(j.createdAt)}</span>
                      </button>
                      {openJob === j.no && (
                        <div className="px-9 pb-2 text-[11px] space-y-1">
                          {(j.log || []).map((l, i) => <div key={i} className="text-slate-600"><span className="text-slate-400 mr-2">{fmtDate(l.at)}</span>{l.step}</div>)}
                          {j.result?.receipt && <div className="text-emerald-700 font-bold">Receipt {j.result.receipt}</div>}
                          {j.result?.note && <div className="text-slate-600">{j.result.note}</div>}
                          {j.result?.error && <div className="text-rose-700 font-bold flex gap-1"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{j.result.error}</div>}
                          {j.items.length > 0 && <div className="text-slate-500">Records: {j.items.slice(0, 8).map((i) => i.name_en || i.employee_no).join(", ")}{j.items.length > 8 ? ` +${j.items.length - 8} more` : ""}</div>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-sm font-black mb-2 flex items-center gap-1.5"><CalendarClock size={15} className="text-slate-500" /> Status board</div>
                <div className="space-y-1.5">
                  {(data.dues || []).map((d, i) => (
                    <div key={i} className={`rounded-lg border p-2 ${d.level === "overdue" ? "border-rose-200 bg-rose-50" : d.level === "due" ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                      <div className="flex items-center gap-2 text-xs font-black text-slate-800">{d.label}<span className="ml-auto text-[10px] font-bold text-slate-500">{d.date}</span></div>
                      {d.note && <div className="text-[11px] text-slate-600">{d.note}</div>}
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-[11px] text-slate-500">Last runs: {cmds.filter((c) => c.lastRun).map((c) => `${c.en} — ${STATUS[c.lastRun.status]?.label || c.lastRun.status}`).join(" · ") || "none yet"}</div>
              </div>

              {data.rates && nssfTotals && (
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-sm font-black mb-1">NSSF contributions this month</div>
                  <table className="w-full text-[11px]">
                    <thead><tr className="text-slate-400"><th className="text-left font-bold">Scheme</th><th className="text-right font-bold">Employer</th><th className="text-right font-bold">Employee</th></tr></thead>
                    <tbody>
                      {data.rates.schemes.map((s) => (
                        <tr key={s.key} className="border-t border-slate-100"><td className="py-0.5">{s.en}{s.confirm && <span className="ml-1 text-[9px] text-amber-700">(confirm)</span>}</td><td className="text-right">{(s.employer * 100).toFixed(1)}%</td><td className="text-right">{(s.employee * 100).toFixed(1)}%</td></tr>
                      ))}
                      <tr className="border-t border-slate-200 font-black"><td className="py-0.5">{nssfTotals.n} insured</td><td className="text-right">{usd(nssfTotals.er)}</td><td className="text-right">{usd(nssfTotals.ee)}</td></tr>
                    </tbody>
                  </table>
                  <div className="text-[10px] text-slate-500 mt-1">Wage counted between KHR {data.rates.wageMinKhr.toLocaleString()} and {data.rates.wageMaxKhr.toLocaleString()} at {data.rates.khrPerUsd} ៛/$. {data.rates.note}</div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-sm font-black mb-1">Rules the agent follows</div>
                <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">{(P?.rules || []).map((r, i) => <li key={i}>{r}</li>)}</ul>
                <div className="text-[10px] font-bold uppercase text-slate-400 mt-2">Sources · checked {data.today}</div>
                <ul className="text-[11px] space-y-0.5">{(P?.sources || []).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-indigo-700 hover:underline">{s.label}</a></li>)}</ul>
                <div className="text-[10px] text-slate-400 mt-1">Training figures — confirm with HR, the ministry or NSSF before filing. Commands marked "to confirm" are our best reading of the portal.</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {runCmd && <RunDialog cmd={runCmd} portal={portal} rates={data?.rates} onClose={() => setRunCmd(null)} onDone={() => { setRunCmd(null); load(); }} />}
    </div>
  );
}

function RunDialog({ cmd, portal, rates, onClose, onDone }) {
  const pend = new Set(cmd.pending || cmd.items.map((i) => i.employee_no));
  const [pick, setPick] = useState(() => new Set(cmd.items.filter((i) => pend.has(i.employee_no)).map((i) => i.employee_no)));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const toggle = (no) => setPick((s) => { const n = new Set(s); if (n.has(no)) n.delete(no); else n.add(no); return n; });
  const needsItems = cmd.items.length > 0 && cmd.key !== "self_declaration";
  const run = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/gov-agents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ portal, command: cmd.key, employee_nos: needsItems ? [...pick] : undefined }) });
      const d = await r.json();
      if (!d.ok) { setMsg(d.error || "Could not start the run."); setBusy(false); return; }
      onDone();
    } catch (e) { setMsg("Network problem — try again."); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[86vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-base font-black">{cmd.en}</div>
            <div className="text-[11px] text-slate-500">{cmd.what}</div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2">
          {cmd.items.length === 0 && <div className="text-sm text-slate-500 py-4">This command sends no staff records — the agent opens the portal and does the step.</div>}
          {cmd.key === "self_declaration" && <div className="text-sm text-slate-600 py-2">The agent fills the declaration with today's headcount from YHR.</div>}
          {needsItems && (
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white"><tr className="text-[10px] uppercase text-slate-400 border-b border-slate-100">
                <th className="py-1 w-6"><input type="checkbox" checked={pick.size === cmd.items.length} onChange={(e) => setPick(e.target.checked ? new Set(cmd.items.map((i) => i.employee_no)) : new Set())} /></th>
                <th className="text-left">Employee</th><th className="text-left">Department / line</th><th className="text-left">Position</th><th className="text-left">{cmd.items[0]?.wage_usd != null ? "Wage" : "Date"}</th>
                {rates && cmd.key === "monthly_declaration" && <><th className="text-right">Employer</th><th className="text-right">Employee</th></>}
                {cmd.pending && <th className="text-left">State</th>}
              </tr></thead>
              <tbody>
                {cmd.items.map((i) => {
                  const l = rates && cmd.key === "monthly_declaration" ? nssfLine(rates, i.wage_usd) : null;
                  return (
                    <tr key={i.employee_no} className="border-b border-slate-50">
                      <td className="py-1"><input type="checkbox" checked={pick.has(i.employee_no)} onChange={() => toggle(i.employee_no)} /></td>
                      <td><div className="font-bold">{i.name_en || i.employee_no}</div><div className="text-[10px] text-slate-400">{i.employee_no}{i.nationality && i.nationality !== "KH" ? ` · ${i.nationality}` : ""}</div></td>
                      <td>{i.section || "—"}{i.line ? ` · ${i.line}` : ""}</td>
                      <td>{i.position || "—"}</td>
                      <td>{i.wage_usd != null ? usd(i.wage_usd) : i.date || "—"}</td>
                      {l && <><td className="text-right">{usd(l.er)}</td><td className="text-right">{usd(l.ee)}</td></>}
                      {cmd.pending && <td>{pend.has(i.employee_no) ? <span className="text-rose-700 font-bold">waiting</span> : <span className="text-emerald-700">sent</span>}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-3">
          <span className="text-[11px] text-amber-700 flex items-center gap-1"><Info size={12} /> Demo: simulated run — nothing goes to the government.</span>
          <span className="text-xs text-rose-700">{msg}</span>
          <button onClick={onClose} className="ml-auto px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={run} disabled={busy || (needsItems && pick.size === 0)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white disabled:opacity-50"><Play size={14} /> Run{needsItems ? ` for ${pick.size}` : ""}</button>
        </div>
      </div>
    </div>
  );
}
