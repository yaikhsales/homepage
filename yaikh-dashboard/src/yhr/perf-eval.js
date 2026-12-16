/* YHR → Performance Evaluation (TexLink gap item; keys aligned with mac.tl). Demo: TEST FACTORY CO LTD, fake people.
 * Tabs:
 *   Dashboard       — KPIs, rating spread A–E, by department, waiting for me.
 *   Evaluations     — list per department (left), status filter; open one for scores, flow and approval.
 *   Review calendar — probation ends, contract renewals and annual (hire anniversary) reviews due; "Evaluate".
 *   Criteria        — the 6 criteria, the A–E scale and what each recommendation does.
 * Each scored line can carry a comment; the employee acknowledges the evaluation (ack { at, comment }).
 * Flow: supervisor scores → department head → HR. HR approval of a "Salary increase" writes a pay-history
 * row (reason "Performance") into the Benefit Profile history, so Payroll and the Payslip use it.
 * API: /api/hr-perf-evals (+ /api/hr-benefit-people?no= for the current basic). No in-page back arrow.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, BarChart3, CalendarClock, ClipboardList, Plus, Sparkles, Search, Check, Clock, ListChecks, Undo2, TrendingUp } from "lucide-react";
import { COMPANY, json, fmt, usd, Chip, Card, Kpi, Bars, Modal, askHrPa } from "./hr-ui";

const API = "/api/hr-perf-evals";
const STATUS = {
  pending_head: { en: "Waiting dept head", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  pending_hr: { en: "Waiting HR", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  approved: { en: "Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  returned: { en: "Returned", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};
const RATING_CLS = { A: "bg-emerald-600", B: "bg-teal-500", C: "bg-sky-500", D: "bg-amber-500", E: "bg-rose-600" };
const TYPE_CLS = { probation: "bg-purple-50 text-purple-700 border-purple-200", annual: "bg-indigo-50 text-indigo-700 border-indigo-200", contract: "bg-cyan-50 text-cyan-700 border-cyan-200", special: "bg-slate-50 text-slate-600 border-slate-200" };
const REC_CLS = { increase: "text-emerald-700", promotion: "text-indigo-700", confirm: "text-teal-700", extend: "text-amber-700", warning: "text-rose-700", none: "text-slate-500" };
const ratingOf = (avg, ratings) => (ratings.find((r) => avg >= r.min) || ratings[ratings.length - 1] || { key: "-" }).key;
const Rating = ({ r }) => <span className={`inline-flex w-6 h-6 rounded-md items-center justify-center text-white text-xs font-black ${RATING_CLS[r] || "bg-slate-400"}`}>{r}</span>;

function Flow({ e }) {
  const step = (label, who, done, waiting) => (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${done ? "bg-emerald-500 text-white" : waiting ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-400"}`}>{done ? <Check size={12} /> : <Clock size={11} />}</span>
      <div className="min-w-0 leading-tight"><div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div><div className="text-[11px] font-semibold text-slate-700 truncate">{who}</div></div>
    </div>
  );
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {step("Supervisor", e.supervisor ? `${e.supervisor.by} · ${fmt(String(e.supervisor.at).slice(0, 10))}` : "—", !!e.supervisor, false)}
      <span className="text-slate-300">→</span>
      {step("Dept head", e.head ? `${e.head.by} · ${fmt(String(e.head.at).slice(0, 10))}` : "Waiting", !!e.head, e.status === "pending_head")}
      <span className="text-slate-300">→</span>
      {step("HR", e.hr ? `${e.hr.by} · ${fmt(String(e.hr.at).slice(0, 10))}` : "Waiting", !!e.hr, e.status === "pending_hr")}
    </div>
  );
}

export default function PerfEval() {
  const [qs, setQs] = useSearchParams();
  const tab = qs.get("tab") || "dash";
  const setTab = (t) => setQs((q) => { const n = new URLSearchParams(q); n.set("tab", t); return n; }, { replace: true });
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null); // PE no
  const [form, setForm] = useState(null); // new evaluation prefill
  const [calType, setCalType] = useState("");

  const load = useCallback(() => {
    fetch(API).then((r) => r.json()).then((d) => (d.ok ? setData(d) : setErr(d.error || "Could not load."))).catch(() => setErr("Could not load."));
  }, []);
  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => data?.items || [], [data]);
  const ratings = data?.ratings || [];
  const recLabel = useMemo(() => Object.fromEntries((data?.recommendations || []).map((r) => [r.key, r.en])), [data]);
  const typeLabel = useMemo(() => Object.fromEntries((data?.types || []).map((r) => [r.key, r.en])), [data]);
  const depts = useMemo(() => {
    const m = new Map();
    items.forEach((e) => { const d = m.get(e.dept) || { dept: e.dept, n: 0, open: 0, sum: 0 }; d.n += 1; d.sum += e.average; if (e.status !== "approved") d.open += 1; m.set(e.dept, d); });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [items]);
  const list = useMemo(() => items.filter((e) => (!dept || e.dept === dept) && (!status || e.status === status) && (!q || `${e.name_en} ${e.name_kh} ${e.employee_no} ${e.no}`.toLowerCase().includes(q.toLowerCase()))), [items, dept, status, q]);
  const year = (data?.today || "").slice(0, 4);
  const thisYear = items.filter((e) => e.review_date.startsWith(year));
  const count = (s) => items.filter((e) => e.status === s).length;
  const raises = items.filter((e) => e.applied);
  const raiseTotal = raises.reduce((t, e) => t + (e.applied.new - e.applied.old), 0);
  const avg = thisYear.length ? thisYear.reduce((t, e) => t + e.average, 0) / thisYear.length : 0;
  const due = data?.due || [];
  const dueOpen = due.filter((d) => !d.done);
  const overdue = dueOpen.filter((d) => d.days < 0).length;

  const askPa = () => askHrPa(`Performance evaluations at ${COMPANY}: ${count("pending_head")} waiting for department heads, ${count("pending_hr")} waiting for HR, ${dueOpen.length} reviews due in the next 90 days (${overdue} overdue), ${raises.length} performance raises applied (${usd(raiseTotal)} a month). What should HR do first?`);

  const TABS = [["dash", "Dashboard", BarChart3], ["list", `Evaluations (${items.length})`, ClipboardList], ["cal", `Review calendar${dueOpen.length ? ` (${dueOpen.length})` : ""}`, CalendarClock], ["rules", "Criteria & ratings", ListChecks]];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 text-white flex items-center justify-center shadow-sm"><Award size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Performance Evaluation</h2>
          <div className="text-xs text-slate-400">ការវាយតម្លៃការងារ · 绩效评估 · {COMPANY}</div>
        </div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{l}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setForm({})} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> New evaluation</button>
          <button onClick={askPa} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="text-sm text-rose-600">{err}</div>}
        {!data && !err && <div className="text-sm text-slate-400">Loading…</div>}

        {data && tab === "dash" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
              <Kpi label={`Evaluations ${year}`} value={thisYear.length} sub={`average ${avg.toFixed(2)} / 5 · rating ${thisYear.length ? ratingOf(avg, ratings) : "—"}`} />
              <Kpi label="Waiting dept head" value={count("pending_head")} tone="text-amber-600" onClick={() => { setStatus("pending_head"); setTab("list"); }} />
              <Kpi label="Waiting HR" value={count("pending_hr")} tone="text-blue-600" onClick={() => { setStatus("pending_hr"); setTab("list"); }} />
              <Kpi label="Reviews due (90 days)" value={dueOpen.length} sub={overdue ? `${overdue} overdue` : "none overdue"} tone={overdue ? "text-rose-600" : "text-slate-800"} onClick={() => setTab("cal")} />
              <Kpi label="Performance raises" value={raises.length} sub={`+${usd(raiseTotal)} / month in Payroll`} tone="text-emerald-600" />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              <Card title="Rating spread" sub="A–E, all evaluations">
                <Bars rows={ratings.map((r) => ({ key: r.key, label: `${r.key} · ${r.en}`, n: items.filter((e) => e.rating === r.key).length, color: RATING_CLS[r.key] }))} />
              </Card>
              <Card title="By department" sub="click to open the list">
                <Bars rows={depts.map((d) => ({ key: d.dept, label: `${d.dept} (avg ${(d.sum / d.n).toFixed(1)})`, n: d.n }))} onPick={(k) => { setDept(k); setStatus(""); setTab("list"); }} />
              </Card>
              <Card title="Recommendations">
                <Bars color="bg-violet-500" rows={(data.recommendations || []).map((r) => ({ key: r.key, label: r.en, n: items.filter((e) => e.recommendation === r.key).length }))} />
              </Card>
            </div>
            <Card title="Waiting for a decision" sub="department head, then HR">
              <EvalTable rows={items.filter((e) => e.status === "pending_head" || e.status === "pending_hr").slice(0, 12)} recLabel={recLabel} typeLabel={typeLabel} onOpen={setOpen} />
            </Card>
          </div>
        )}

        {data && tab === "list" && (
          <div className="flex gap-3 items-start">
            <div className="w-52 shrink-0 rounded-xl border border-slate-200 bg-white p-2 hidden md:block">
              <button onClick={() => setDept("")} className={`w-full flex justify-between px-2 py-1.5 rounded-lg text-sm ${!dept ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-600 hover:bg-slate-50"}`}><span>All departments</span><span>{items.length}</span></button>
              {depts.map((d) => (
                <button key={d.dept} onClick={() => setDept(d.dept)} className={`w-full flex justify-between px-2 py-1.5 rounded-lg text-sm ${dept === d.dept ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-600 hover:bg-slate-50"}`}>
                  <span className="truncate">{d.dept}</span><span className="text-xs">{d.n}{d.open ? <span className="text-amber-600"> · {d.open}</span> : ""}</span>
                </button>
              ))}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / EMP / PE no" className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm w-60" /></div>
                <select value={dept} onChange={(e) => setDept(e.target.value)} className="md:hidden rounded-lg border border-slate-200 px-2 py-1.5 text-sm"><option value="">All departments</option>{depts.map((d) => <option key={d.dept}>{d.dept}</option>)}</select>
                {[["", "All"], ["pending_head", "Waiting head"], ["pending_hr", "Waiting HR"], ["approved", "Approved"], ["returned", "Returned"]].map(([k, l]) => (
                  <button key={k} onClick={() => setStatus(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${status === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
                ))}
                <span className="ml-auto text-xs text-slate-400">{list.length} shown</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto"><EvalTable rows={list} recLabel={recLabel} typeLabel={typeLabel} onOpen={setOpen} /></div>
            </div>
          </div>
        )}

        {data && tab === "cal" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {[["", "All"], ["probation", "Probation"], ["contract", "Contract renewal"], ["annual", "Annual"]].map(([k, l]) => (
                <button key={k} onClick={() => setCalType(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${calType === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l} ({due.filter((d) => !k || d.type === k).length})</button>
              ))}
              <span className="text-xs text-slate-400 ml-2">30 days back to 90 days ahead · probation and contract dates from Contract Management, annual = hire anniversary</span>
            </div>
            {groupByMonth(due.filter((d) => !calType || d.type === calType)).map(([ym, rows]) => (
              <Card key={ym} title={ym} sub={`${rows.length} review(s)`}>
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400"><th className="py-1">Due</th><th>Person</th><th>Department</th><th>Review</th><th>When</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {rows.map((d) => (
                      <tr key={`${d.employee_no}-${d.type}-${d.due}`} className="border-t border-slate-100">
                        <td className="py-1.5 font-semibold">{fmt(d.due)}</td>
                        <td><div className="font-semibold text-slate-800">{d.name_en}</div><div className="text-[10px] text-slate-400">{d.employee_no} · {d.title}</div></td>
                        <td>{d.dept}{d.line ? ` · ${d.line}` : ""}</td>
                        <td><Chip cls={TYPE_CLS[d.type]}>{typeLabel[d.type] || d.type}</Chip></td>
                        <td className={d.done ? "text-slate-400" : d.days < 0 ? "text-rose-600 font-bold" : d.days <= 14 ? "text-amber-600 font-bold" : "text-slate-600"}>{d.days < 0 ? `${-d.days} days overdue` : d.days === 0 ? "today" : `in ${d.days} days`}</td>
                        <td>{d.done ? <button onClick={() => setOpen(d.done)} className="text-indigo-600 font-bold hover:underline">{d.done} · {STATUS[d.done_status]?.en}</button> : <Chip cls="bg-slate-50 text-slate-500 border-slate-200">Not evaluated</Chip>}</td>
                        <td className="text-right">{!d.done && <button onClick={() => setForm({ employee_no: d.employee_no, type: d.type, review_date: d.due, dept: d.dept })} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">Evaluate</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ))}
            {!due.length && <div className="text-sm text-slate-400">No reviews due.</div>}
          </div>
        )}

        {data && tab === "rules" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
            <Card title="6 criteria" sub="each scored 1–5 by the supervisor">
              {(data.criteria || []).map((c) => (
                <div key={c.key} className="py-1.5 border-t first:border-0 border-slate-100"><div className="text-sm font-bold text-slate-800">{c.en} <span className="text-[10px] text-slate-400 font-mono">{c.key}</span></div><div className="text-[11px] text-slate-500">{c.km} · {c.zh} — {c.hint}</div></div>
              ))}
            </Card>
            <Card title="Rating A–E" sub="from the average of the 6 scores">
              {ratings.map((r) => (
                <div key={r.key} className="flex items-center gap-2 py-1.5 border-t first:border-0 border-slate-100"><Rating r={r.key} /><div><div className="text-sm font-bold text-slate-800">{r.en}</div><div className="text-[11px] text-slate-500">average ≥ {r.min} · {r.km} · {r.zh}</div></div></div>
              ))}
            </Card>
            <Card title="Recommendation → what happens">
              {[["increase", "HR approval writes a new basic salary into Benefit Profile history (reason Performance) → Payroll and Payslip from the effective date."], ["promotion", "Optional raise as above; HR changes the job title in Benefit Profile."], ["confirm", "Passes probation — Contract Management issues the next contract."], ["extend", "Probation extended — HR sets the new end date in Contract Management."], ["warning", "Recorded on the person's file; a follow-up review is planned."], ["none", "Recorded only."]].map(([k, t]) => (
                <div key={k} className="py-1.5 border-t first:border-0 border-slate-100"><div className={`text-sm font-bold ${REC_CLS[k]}`}>{recLabel[k]}</div><div className="text-[11px] text-slate-500">{t}</div></div>
              ))}
              <div className="mt-2 text-[11px] text-slate-500">Flow: supervisor scores → department head approves → HR approves. Either can send it back with a reason.</div>
            </Card>
          </div>
        )}
      </div>

      {open && <EvalDetail no={open} data={data} recLabel={recLabel} typeLabel={typeLabel} onClose={() => setOpen(null)} onChanged={load} onEdit={(e) => { setOpen(null); setForm({ ...e, resubmit: true }); }} />}
      {form && <EvalForm init={form} data={data} onClose={() => setForm(null)} onSaved={(no) => { setForm(null); load(); if (no) setOpen(no); }} />}
    </div>
  );
}

function groupByMonth(rows) {
  const m = new Map();
  rows.forEach((d) => { const k = new Date(`${d.due}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }); if (!m.has(k)) m.set(k, []); m.get(k).push(d); });
  return [...m.entries()];
}

function EvalTable({ rows, recLabel, typeLabel, onOpen }) {
  if (!rows.length) return <div className="text-xs text-slate-400 p-3">Nothing here.</div>;
  return (
    <table className="w-full text-xs">
      <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50"><th className="px-3 py-2">PE no</th><th>Person</th><th>Department</th><th>Review</th><th>Date</th><th className="text-center">Avg</th><th className="text-center">Rating</th><th>Recommendation</th><th>Status</th></tr></thead>
      <tbody>
        {rows.map((e) => (
          <tr key={e.no} onClick={() => onOpen(e.no)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
            <td className="px-3 py-1.5 font-mono font-bold text-indigo-700">{e.no}</td>
            <td><div className="font-semibold text-slate-800">{e.name_en}</div><div className="text-[10px] text-slate-400">{e.employee_no} · {e.title}</div></td>
            <td>{e.dept}{e.line ? ` · ${e.line}` : ""}</td>
            <td><Chip cls={TYPE_CLS[e.type]}>{typeLabel[e.type] || e.type}</Chip></td>
            <td>{fmt(e.review_date)}</td>
            <td className="text-center font-bold">{e.average.toFixed(2)}</td>
            <td className="text-center"><Rating r={e.rating} /></td>
            <td className={`font-semibold ${REC_CLS[e.recommendation]}`}>{recLabel[e.recommendation]}{e.increase ? ` ${e.increase.mode === "pct" ? `+${e.increase.value}%` : `+${usd(e.increase.value)}`}` : ""}</td>
            <td><Chip cls={STATUS[e.status]?.cls}>{STATUS[e.status]?.en || e.status}</Chip></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EvalDetail({ no, data, recLabel, typeLabel, onClose, onChanged, onEdit }) {
  const e = (data?.items || []).find((x) => x.no === no);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!e) return null;
  const head = (data.heads || []).find((h) => h.department === e.dept);
  const act = async (action) => {
    if (action === "return" && !note.trim()) { setMsg("Write why it goes back."); return; }
    setBusy(true); setMsg("");
    const by = action === "head_approve" ? (head ? head.head_name : "Department head") : action === "hr_approve" ? "HR Manager" : e.status === "pending_head" ? (head ? head.head_name : "Department head") : "HR Manager";
    const r = await fetch(API, json("PATCH", { no, action, by, note })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    if (r.applied) setMsg(`Pay history written: basic ${usd(r.applied.old)} → ${usd(r.applied.new)} from ${fmt(r.applied.effective)}.`);
    onChanged();
    if (!r.applied) onClose();
  };
  return (
    <Modal wide title={`${e.no} · ${e.name_en}`} sub={`${e.employee_no} · ${e.title} · ${e.dept}${e.line ? ` · ${e.line}` : ""} · ${typeLabel[e.type]} ${fmt(e.review_date)}`} onClose={onClose}
      footer={<>
        {msg && <span className="mr-auto text-xs font-semibold text-indigo-700">{msg}</span>}
        {(e.status === "pending_head" || e.status === "pending_hr") && <button disabled={busy} onClick={() => act("return")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-sm font-bold"><Undo2 size={14} /> Send back</button>}
        {e.status === "pending_head" && <button disabled={busy} onClick={() => act("head_approve")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-sm font-bold"><Check size={14} /> Approve as dept head{head ? ` (${head.head_name})` : ""}</button>}
        {e.status === "pending_hr" && <button disabled={busy} onClick={() => act("hr_approve")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-bold"><Check size={14} /> Approve as HR{e.increase ? " + apply raise" : ""}</button>}
        {e.status === "returned" && <button onClick={() => onEdit(e)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">Edit and resubmit</button>}
      </>}>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-3"><Rating r={e.rating} /><div><div className="text-2xl font-black text-slate-800">{e.average.toFixed(2)} <span className="text-sm text-slate-400">/ 5</span></div><div className="text-xs text-slate-500">{(data.ratings || []).find((r) => r.key === e.rating)?.en}</div></div></div>
          {(data.criteria || []).map((c) => (
            <div key={c.key} className="flex items-center gap-2 py-1">
              <span className="w-40 text-xs text-slate-600">{c.en}</span>
              <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`w-5 h-3 rounded-sm ${n <= e.scores[c.key] ? "bg-indigo-500" : "bg-slate-100"}`} />)}</span>
              <span className="text-xs font-bold text-slate-700">{e.scores[c.key]}</span>
              {e.score_comments?.[c.key] && <span className="text-[11px] text-slate-500 italic truncate" title={e.score_comments[c.key]}>“{e.score_comments[c.key]}”</span>}
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div><div className="text-[10px] font-black uppercase text-slate-400">Recommendation</div><div className={`text-sm font-bold ${REC_CLS[e.recommendation]}`}>{recLabel[e.recommendation]}</div>
            {e.increase && <div className="text-xs text-slate-600 mt-0.5"><TrendingUp size={12} className="inline mr-1 text-emerald-600" />Basic {usd(e.increase.old)} → <b>{usd(e.increase.new)}</b> ({e.increase.mode === "pct" ? `+${e.increase.value}%` : `+${usd(e.increase.value)}`}){e.applied ? ` · applied from ${fmt(e.applied.effective)} (Benefit Profile history, reason Performance)` : " · applied when HR approves"}</div>}
          </div>
          {e.comments && <div><div className="text-[10px] font-black uppercase text-slate-400">Supervisor comments</div><div className="text-sm text-slate-700">{e.comments}</div></div>}
          <div><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Flow</div><Flow e={e} /></div>
          <Ack e={e} onChanged={onChanged} />
          {e.returned && <div className="rounded-lg bg-rose-50 border border-rose-200 p-2 text-xs text-rose-700"><b>Sent back</b> by {e.returned.by}: {e.returned.note}</div>}
          {(e.head?.note || e.hr?.note) && <div className="text-xs text-slate-500">{e.head?.note && <div>Head: {e.head.note}</div>}{e.hr?.note && <div>HR: {e.hr.note}</div>}</div>}
          {(e.status === "pending_head" || e.status === "pending_hr") && <input value={note} onChange={(x) => setNote(x.target.value)} placeholder="Note (needed to send back)" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />}
        </div>
      </div>
    </Modal>
  );
}

function Ack({ e, onChanged }) {
  const [c, setC] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (e.ack) return <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-xs text-emerald-800"><b>Acknowledged by {e.name_en}</b> · {fmt(String(e.ack.at).slice(0, 10))}{e.ack.comment ? <div className="italic mt-0.5">“{e.ack.comment}”</div> : null}</div>;
  if (e.status === "returned") return null;
  const go = async () => {
    setBusy(true); setMsg("");
    const r = await fetch(API, json("PATCH", { no: e.no, action: "ack", comment: c })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    onChanged();
  };
  return (
    <div className="rounded-lg border border-slate-200 p-2 space-y-1.5">
      <div className="text-[10px] font-black uppercase text-slate-400">Employee acknowledgement <span className="normal-case font-normal">· ការទទួលស្គាល់របស់បុគ្គលិក</span></div>
      <div className="flex gap-2">
        <input value={c} onChange={(x) => setC(x.target.value)} placeholder="Employee comment (optional)" className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
        <button disabled={busy} onClick={go} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold whitespace-nowrap">I have read it</button>
      </div>
      {msg && <div className="text-xs text-rose-600">{msg}</div>}
    </div>
  );
}

function EvalForm({ init, data, onClose, onSaved }) {
  const [people, setPeople] = useState([]);
  const [emp, setEmp] = useState(init.employee_no || "");
  const [type, setType] = useState(init.type || "annual");
  const [date, setDate] = useState(init.review_date || data.today);
  const [scores, setScores] = useState(init.scores || {});
  const [notes, setNotes] = useState(init.score_comments || {});
  const [rec, setRec] = useState(init.recommendation || "none");
  const [mode, setMode] = useState(init.increase?.mode || "usd");
  const [val, setVal] = useState(init.increase?.value || "");
  const [comments, setComments] = useState(init.comments || "");
  const [basic, setBasic] = useState(null);
  const [find, setFind] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const resubmit = !!init.resubmit;

  useEffect(() => { fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => setPeople(d.items || [])).catch(() => {}); }, []);
  useEffect(() => {
    setBasic(null);
    if (!emp) return;
    fetch(`/api/hr-benefit-people?no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((d) => setBasic(d.ok ? d.resolved?.basic ?? null : null)).catch(() => {});
  }, [emp]);

  const person = people.find((p) => p.no === emp);
  const crit = data.criteria || [];
  const done = crit.every((c) => scores[c.key]);
  const avg = done ? crit.reduce((t, c) => t + scores[c.key], 0) / crit.length : 0;
  const withRaise = rec === "increase" || rec === "promotion";
  const v = Number(val) || 0;
  const newBasic = basic !== null && v ? (mode === "pct" ? basic * (1 + v / 100) : basic + v) : null;
  const shown = people.filter((p) => !find || `${p.name_en} ${p.name_kh} ${p.no} ${p.section}`.toLowerCase().includes(find.toLowerCase())).slice(0, 60);

  const save = async () => {
    if (!emp) { setMsg("Pick the person."); return; }
    if (!done) { setMsg("Score all 6 criteria."); return; }
    if (rec === "increase" && (!v || basic === null)) { setMsg("Give the raise ($ or %)."); return; }
    setBusy(true); setMsg("");
    const increase = withRaise && v && basic !== null ? { mode, value: v, old: basic } : null;
    const body = resubmit
      ? { no: init.no, action: "resubmit", scores, score_comments: notes, recommendation: rec, increase, comments, by: init.supervisor?.by || "Line supervisor" }
      : { employee_no: emp, type, review_date: date, scores, score_comments: notes, recommendation: rec, increase, comments, dept: init.dept || person?.section, by: person?.line ? `${person.line} supervisor` : `${person?.section || ""} supervisor`.trim() };
    const r = await fetch(API, json(resubmit ? "PATCH" : "POST", body)).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    onSaved(resubmit ? init.no : r.no);
  };

  return (
    <Modal wide title={resubmit ? `Resubmit ${init.no}` : "New evaluation"} sub="Supervisor scores · then department head · then HR" onClose={onClose}
      footer={<>{msg && <span className="mr-auto text-xs font-semibold text-rose-600">{msg}</span>}<button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Cancel</button><button disabled={busy} onClick={save} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">{resubmit ? "Resubmit to dept head" : "Submit to dept head"}</button></>}>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          {!resubmit && !init.employee_no ? (
            <div>
              <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Person</div>
              <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name / EMP / department" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm mb-1" />
              <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-100">
                {shown.map((p) => <button key={p.no} onClick={() => setEmp(p.no)} className={`w-full text-left px-2.5 py-1 text-xs ${emp === p.no ? "bg-indigo-600 text-white" : "hover:bg-slate-50"}`}>{p.name_en} · {p.no} · {p.section}{p.line ? ` · ${p.line}` : ""}</button>)}
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5"><div className="font-bold text-slate-800">{person?.name_en || init.name_en || emp}</div><div className="text-xs text-slate-500">{emp} · {person?.position || init.title} · {person?.section || init.dept}</div></div>
          )}
          {!resubmit && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs"><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Review</div><select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm">{(data.types || []).map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select></label>
              <label className="text-xs"><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Review date</div><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" /></label>
            </div>
          )}
          <div>
            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Recommendation</div>
            <select value={rec} onChange={(e) => setRec(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm">{(data.recommendations || []).map((r) => <option key={r.key} value={r.key}>{r.en}</option>)}</select>
          </div>
          {withRaise && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 space-y-1.5">
              <div className="flex items-center gap-2">
                {[["usd", "$ a month"], ["pct", "%"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`px-2 py-1 rounded-md text-xs font-bold ${mode === k ? "bg-emerald-600 text-white" : "bg-white text-emerald-700 border border-emerald-200"}`}>{l}</button>)}
                <input value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d.]/g, ""))} placeholder={mode === "pct" ? "e.g. 5" : "e.g. 10"} className="w-24 rounded-md border border-emerald-200 px-2 py-1 text-sm" />
              </div>
              <div className="text-xs text-emerald-800">Current basic {basic === null ? "…" : usd(basic)}{newBasic !== null ? <> → <b>{usd(newBasic)}</b></> : ""} · written to Benefit Profile history (reason Performance) when HR approves.</div>
            </div>
          )}
          <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3} placeholder="Supervisor comments" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
        </div>
        <div>
          <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Scores 1–5</div>
          {crit.map((c) => (
            <div key={c.key} className="py-1.5 border-t first:border-0 border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0"><div className="text-sm font-bold text-slate-800">{c.en}</div><div className="text-[10px] text-slate-400 truncate">{c.km} · {c.hint}</div></div>
                <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setScores((s) => ({ ...s, [c.key]: n }))} className={`w-7 h-7 rounded-md text-xs font-black ${scores[c.key] === n ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 hover:bg-indigo-100"}`}>{n}</button>)}</div>
              </div>
              <input value={notes[c.key] || ""} onChange={(e) => setNotes((x) => ({ ...x, [c.key]: e.target.value.slice(0, 200) }))} placeholder="Comment on this line (optional)" className="mt-1 w-full rounded-md border border-slate-100 px-2 py-1 text-[11px] text-slate-600" />
            </div>
          ))}
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 p-2">
            {done ? <><Rating r={ratingOf(avg, data.ratings || [])} /><span className="text-sm font-black text-slate-800">{avg.toFixed(2)} / 5</span><span className="text-xs text-slate-500">{(data.ratings || []).find((r) => r.key === ratingOf(avg, data.ratings || []))?.en}</span></> : <span className="text-xs text-slate-400">Score all 6 to see the rating.</span>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
