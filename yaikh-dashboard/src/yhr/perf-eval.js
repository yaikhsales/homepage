/* YHR → Performance Evaluation (Gamini 12-17: two parts; keys shared with mac.tl). Demo: TEST FACTORY CO LTD, fake people.
 *
 * PART A  Office & Staff (Indirect, and Supervisor and above in production)
 *   Stage 1 interview evaluation vs the job description (linked to the Interview record) →
 *   Stage 2 after training / induction the manager scores 8 lines → end of probation → yearly.
 *   Promotion or salary upgrade in the same form (proposed title + new salary).
 * PART B  Operation (Direct workers)
 *   Gate skill test: a group of new candidates goes to one supervisor (the evaluator), practical task
 *   sewing / cutting / packing, 8 lines → pass / fail + starting level. Batch entry on one screen.
 *   Probation pass (3 months) → Worker L1 with a proposed salary; then every 3 months.
 *   Career ladder Worker L1 → L2 → L3 → Leader L1 → L2 → Supervisor (then evaluated as office staff).
 * Each line 1–5 with a comment; overall score + rating A–E; employee acknowledgement ack { at, comment }.
 * Flow: evaluator → department head → HR. HR approval writes the salary into Benefit Profile history
 * (reason Performance → Payroll + Payslip) and the level into the person's ladder.
 * API: /api/hr-perf-evals (+ /api/hr-benefit-people?no= for the current basic, /api/interviews). No in-page back arrow.
 */
import WrapSheet, { WrapButton } from "./wrap-sheet";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Award, BarChart3, CalendarClock, ClipboardList, Plus, Sparkles, Search, Check, Clock, ListChecks, Undo2, TrendingUp,
  Briefcase, Factory, Users, MessagesSquare, ChevronsUp, Trash2,
} from "lucide-react";
import { COMPANY, json, fmt, usd, Chip, Card, Kpi, Bars, Modal, askHrPa } from "./hr-ui";

const API = "/api/hr-perf-evals";
const STATUS = {
  pending_head: { en: "Waiting dept head", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  pending_hr: { en: "Waiting HR", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  approved: { en: "Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  returned: { en: "Returned", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  recorded: { en: "Recorded", cls: "bg-slate-50 text-slate-600 border-slate-200" },
};
const RATING_CLS = { A: "bg-emerald-600", B: "bg-teal-500", C: "bg-sky-500", D: "bg-amber-500", E: "bg-rose-600" };
const TYPE_CLS = {
  entry_interview: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200", entry_skill_test: "bg-orange-50 text-orange-700 border-orange-200",
  probation: "bg-purple-50 text-purple-700 border-purple-200", quarterly: "bg-teal-50 text-teal-700 border-teal-200",
  annual: "bg-indigo-50 text-indigo-700 border-indigo-200", contract: "bg-cyan-50 text-cyan-700 border-cyan-200", special: "bg-slate-50 text-slate-600 border-slate-200",
};
const REC_CLS = { increase: "text-emerald-700", promotion: "text-indigo-700", confirm: "text-teal-700", extend: "text-amber-700", warning: "text-rose-700", none: "text-slate-500" };
const LEVEL_CLS = { trainee: "bg-slate-400", worker_l1: "bg-sky-400", worker_l2: "bg-sky-500", worker_l3: "bg-sky-600", leader_l1: "bg-violet-500", leader_l2: "bg-violet-600", supervisor: "bg-amber-500" };
const SHORT = { motion: "Motion", understanding: "Understand", machine_control: "Machine", quality_output: "Output Q", speed: "Speed", rhythm: "Rhythm", communication: "Comms", quality_concept: "Q concept" };
const short = (c) => SHORT[c.key] || c.en.split(/[ /]/)[0];
const ratingOf = (avg, ratings) => (ratings.find((r) => avg >= r.min) || ratings[ratings.length - 1] || { key: "-" }).key;
const Rating = ({ r }) => <span className={`inline-flex w-6 h-6 rounded-md items-center justify-center text-white text-xs font-black ${RATING_CLS[r] || "bg-slate-400"}`}>{r}</span>;
const critFor = (data, part, type) => (data?.criteria_sets || {})[part === "office" ? (type === "entry_interview" ? "interview" : "office") : "operation"] || [];
const PART_META = {
  office: { en: "Office & Staff", sub: "Indirect · Supervisor and above", km: "បុគ្គលិកការិយាល័យ", Icon: Briefcase },
  operation: { en: "Operation", sub: "Direct workers", km: "កម្មករផលិតកម្ម", Icon: Factory },
};

function Flow({ e }) {
  const step = (label, who, done, waiting) => (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${done ? "bg-emerald-500 text-white" : waiting ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-400"}`}>{done ? <Check size={12} /> : <Clock size={11} />}</span>
      <div className="min-w-0 leading-tight"><div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div><div className="text-[11px] font-semibold text-slate-700 truncate">{who}</div></div>
    </div>
  );
  if (e.status === "recorded") return step("Evaluator", `${e.evaluator || e.supervisor?.by} · ${fmt(e.review_date)}`, true, false);
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {step("Evaluator", e.supervisor ? `${e.supervisor.by} · ${fmt(String(e.supervisor.at).slice(0, 10))}` : "—", !!e.supervisor, false)}
      <span className="text-slate-300">→</span>
      {step("Dept head", e.head ? `${e.head.by} · ${fmt(String(e.head.at).slice(0, 10))}` : "Waiting", !!e.head, e.status === "pending_head")}
      <span className="text-slate-300">→</span>
      {step("HR", e.hr ? `${e.hr.by} · ${fmt(String(e.hr.at).slice(0, 10))}` : "Waiting", !!e.hr, e.status === "pending_hr")}
    </div>
  );
}

export default function PerfEval() {
  const [qs, setQs] = useSearchParams();
  const part = qs.get("part") === "operation" ? "operation" : "office";
  const tab = qs.get("tab") || "dash";
  const setParam = (k, v) => setQs((q) => { const n = new URLSearchParams(q); n.set(k, v); if (k === "part") n.set("tab", "dash"); return n; }, { replace: true });
  const setTab = (t) => setParam("tab", t);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [gate, setGate] = useState(false);
  const [calType, setCalType] = useState("");
  const [lvl, setLvl] = useState("");
  const [batchOpen, setBatchOpen] = useState("");

  const load = useCallback(() => {
    fetch(API).then((r) => r.json()).then((d) => (d.ok ? setData(d) : setErr(d.error || "Could not load."))).catch(() => setErr("Could not load."));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setDept(""); setStatus(""); setType(""); setCalType(""); }, [part]);

  const all = useMemo(() => (data?.items || []).filter((e) => e.part), [data]);
  const items = useMemo(() => all.filter((e) => e.part === part), [all, part]);
  const ratings = data?.ratings || [];
  const recLabel = useMemo(() => Object.fromEntries((data?.recommendations || []).map((r) => [r.key, r.en])), [data]);
  const typeLabel = useMemo(() => Object.fromEntries((data?.types || []).map((r) => [r.key, r.en])), [data]);
  const levelLabel = useMemo(() => Object.fromEntries((data?.levels || []).map((r) => [r.key, r.en])), [data]);
  const taskLabel = useMemo(() => Object.fromEntries((data?.tasks || []).map((r) => [r.key, r.en])), [data]);
  const partTypes = (data?.types || []).filter((t) => t.parts.includes(part));
  const people = useMemo(() => (data?.people || []).filter((p) => p.part === part), [data, part]);
  const depts = useMemo(() => {
    const m = new Map();
    items.forEach((e) => { const d = m.get(e.dept) || { dept: e.dept, n: 0, open: 0, sum: 0 }; d.n += 1; d.sum += e.average; if (["pending_head", "pending_hr", "returned"].includes(e.status)) d.open += 1; m.set(e.dept, d); });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [items]);
  const list = useMemo(() => items.filter((e) => (!dept || e.dept === dept) && (!status || e.status === status) && (!type || e.type === type) && (!q || `${e.name_en} ${e.name_kh} ${e.employee_no || ""} ${e.no} ${e.batch || ""}`.toLowerCase().includes(q.toLowerCase()))), [items, dept, status, type, q]);
  const year = (data?.today || "").slice(0, 4);
  const thisYear = items.filter((e) => e.review_date.startsWith(year));
  const count = (s) => items.filter((e) => e.status === s).length;
  const raises = items.filter((e) => e.applied);
  const ups = items.filter((e) => e.level_applied);
  const raiseTotal = raises.reduce((t, e) => t + (e.applied.new - e.applied.old), 0);
  const avg = thisYear.length ? thisYear.reduce((t, e) => t + e.average, 0) / thisYear.length : 0;
  const due = (data?.due || []).filter((d) => d.part === part);
  const dueOpen = due.filter((d) => !d.done);
  const overdue = dueOpen.filter((d) => d.days < 0).length;
  const batches = useMemo(() => {
    const m = new Map();
    items.filter((e) => e.batch).forEach((e) => { const b = m.get(e.batch) || { batch: e.batch, date: e.review_date, task: e.task, evaluator: e.evaluator, dept: e.dept, line: e.line, rows: [] }; b.rows.push(e); m.set(e.batch, b); });
    return [...m.values()].sort((a, b) => b.batch.localeCompare(a.batch));
  }, [items]);

  const askPa = () => askHrPa(part === "office"
    ? `Office & staff evaluations at ${COMPANY}: ${count("pending_head")} waiting for heads, ${count("pending_hr")} waiting for HR, ${dueOpen.length} probation/annual reviews due (${overdue} overdue), ${raises.length} salary upgrades applied. What should HR do first?`
    : `Operation (direct worker) evaluations at ${COMPANY}: ${batches.length} gate test batches, ${items.filter((e) => e.type === "entry_skill_test" && e.result === "pass").length} candidates passed; ${dueOpen.length} probation/quarterly reviews due (${overdue} overdue); ${ups.length} level upgrades. Which lines need attention?`);

  const TABS = part === "office"
    ? [["dash", "Dashboard", BarChart3], ["list", `Evaluations (${items.length})`, ClipboardList], ["interview", "Interview stage", MessagesSquare], ["cal", `Calendar${dueOpen.length ? ` (${dueOpen.length})` : ""}`, CalendarClock], ["rules", "Criteria", ListChecks]]
    : [["dash", "Dashboard", BarChart3], ["list", `Evaluations (${items.length})`, ClipboardList], ["gate", `Gate skill tests (${batches.length})`, Users], ["ladder", "Career ladder", ChevronsUp], ["cal", `Calendar${dueOpen.length ? ` (${dueOpen.length})` : ""}`, CalendarClock], ["rules", "Criteria", ListChecks]];
  // Supervisors are evaluated in Part A, but the ladder still counts them.
  const levelsCount = (data?.levels || []).map((l) => ({ ...l, n: (l.key === "supervisor" ? data?.people || [] : people).filter((p) => (p.level || "") === l.key).length }));

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-2.5 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 text-white flex items-center justify-center shadow-sm"><Award size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Performance Evaluation</h2>
          <div className="text-xs text-slate-400">ការវាយតម្លៃការងារ · 绩效评估 · {COMPANY}</div>
        </div>
        <div className="ml-auto flex rounded-xl border border-slate-200 p-1 bg-slate-50 gap-1">
          {["office", "operation"].map((k) => {
            const m = PART_META[k]; const n = all.filter((e) => e.part === k).length;
            return (
              <button key={k} onClick={() => setParam("part", k)} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-left ${part === k ? "bg-white shadow-sm ring-1 ring-indigo-200" : "hover:bg-white/60"}`}>
                <m.Icon size={18} className={part === k ? "text-indigo-600" : "text-slate-400"} />
                <div className="leading-tight"><div className={`text-sm font-black ${part === k ? "text-indigo-700" : "text-slate-600"}`}>{k === "office" ? "A" : "B"} · {m.en} <span className="font-semibold text-xs text-slate-400">({n})</span></div><div className="text-[10px] text-slate-400">{m.sub} · {m.km}</div></div>
              </button>
            );
          })}
        </div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-1.5">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{l}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {part === "operation" && <button onClick={() => setGate(true)} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-orange-500 text-white hover:bg-orange-600"><Users size={15} /> Gate test batch</button>}
          <button onClick={() => setForm({ part })} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> New evaluation</button>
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
              <Kpi label="Reviews due (60 days)" value={dueOpen.length} sub={`${overdue} overdue · ${part === "office" ? "probation + yearly" : "probation + every 3 months"}`} tone={overdue ? "text-rose-600" : "text-slate-800"} onClick={() => setTab("cal")} />
              {part === "office"
                ? <Kpi label="Salary upgrades" value={raises.length} sub={`+${usd(raiseTotal)} / month in Payroll`} tone="text-emerald-600" />
                : <Kpi label="Gate test pass rate" value={`${(() => { const g = items.filter((e) => e.type === "entry_skill_test"); return g.length ? Math.round((g.filter((e) => e.result === "pass").length / g.length) * 100) : 0; })()}%`} sub={`${items.filter((e) => e.type === "entry_skill_test").length} candidates · ${ups.length} level upgrades`} tone="text-emerald-600" onClick={() => setTab("gate")} />}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              <Card title="Rating spread" sub="A–E">
                <Bars rows={ratings.map((r) => ({ key: r.key, label: `${r.key} · ${r.en}`, n: items.filter((e) => e.rating === r.key).length, color: RATING_CLS[r.key] }))} />
              </Card>
              <Card title="By department" sub="click to open the list">
                <Bars rows={depts.map((d) => ({ key: d.dept, label: `${d.dept} (avg ${(d.sum / d.n).toFixed(1)})`, n: d.n }))} onPick={(k) => { setDept(k); setStatus(""); setTab("list"); }} />
              </Card>
              {part === "office" ? (
                <Card title="Recommendations">
                  <Bars color="bg-violet-500" rows={(data.recommendations || []).map((r) => ({ key: r.key, label: r.en, n: items.filter((e) => e.recommendation === r.key).length }))} />
                </Card>
              ) : (
                <Card title="Career ladder" sub="direct workers by level · click to open">
                  <Bars rows={levelsCount.map((l) => ({ key: l.key, label: l.en, n: l.n, color: LEVEL_CLS[l.key] }))} onPick={(k) => { setLvl(k); setTab("ladder"); }} />
                </Card>
              )}
            </div>
            <Card title="Waiting for a decision" sub="department head, then HR">
              <EvalTable rows={items.filter((e) => e.status === "pending_head" || e.status === "pending_hr").slice(0, 10)} recLabel={recLabel} typeLabel={typeLabel} levelLabel={levelLabel} onOpen={setOpen} />
            </Card>
          </div>
        )}

        {data && tab === "list" && (
          <div className="flex gap-3 items-start">
            <div className="w-48 shrink-0 rounded-xl border border-slate-200 bg-white p-2 hidden lg:block">
              <button onClick={() => setDept("")} className={`w-full flex justify-between px-2 py-1.5 rounded-lg text-sm ${!dept ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-600 hover:bg-slate-50"}`}><span>All departments</span><span>{items.length}</span></button>
              {depts.map((d) => (
                <button key={d.dept} onClick={() => setDept(d.dept)} className={`w-full flex justify-between px-2 py-1.5 rounded-lg text-sm ${dept === d.dept ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-600 hover:bg-slate-50"}`}>
                  <span className="truncate">{d.dept}</span><span className="text-xs">{d.n}{d.open ? <span className="text-amber-600"> · {d.open}</span> : ""}</span>
                </button>
              ))}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / EMP / PE / GT" className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm w-52" /></div>
                <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"><option value="">All review types</option>{partTypes.map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select>
                <select value={dept} onChange={(e) => setDept(e.target.value)} className="lg:hidden rounded-lg border border-slate-200 px-2 py-1.5 text-sm"><option value="">All departments</option>{depts.map((d) => <option key={d.dept}>{d.dept}</option>)}</select>
                {[["", "All"], ["pending_head", "Waiting head"], ["pending_hr", "Waiting HR"], ["approved", "Approved"], ["returned", "Returned"], ["recorded", "Recorded"]].map(([k, l]) => (
                  <button key={k} onClick={() => setStatus(k)} className={`px-2 py-1 rounded-lg text-xs font-bold border ${status === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
                ))}
                <span className="ml-auto text-xs text-slate-400">{list.length} shown</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto"><EvalTable rows={list} recLabel={recLabel} typeLabel={typeLabel} levelLabel={levelLabel} onOpen={setOpen} /></div>
            </div>
          </div>
        )}

        {data && tab === "interview" && part === "office" && <InterviewStage items={items} onOpen={setOpen} onEvaluate={(iv) => setForm({ part: "office", type: "entry_interview", candidate: { no: iv.candidate_no, name_en: iv.candidate_name, phone: iv.candidate_phone || "" }, interview_no: iv.no, title: iv.position, review_date: String(iv.scheduled_at || data.today).slice(0, 10) })} />}

        {data && tab === "gate" && part === "operation" && (
          <div className="space-y-2">
            {batches.map((b) => {
              const pass = b.rows.filter((e) => e.result === "pass").length;
              const openB = batchOpen === b.batch;
              return (
                <div key={b.batch} className="rounded-xl border border-slate-200 bg-white">
                  <button onClick={() => setBatchOpen(openB ? "" : b.batch)} className="w-full flex flex-wrap items-center gap-3 px-3 py-2 text-left hover:bg-slate-50">
                    <span className="font-mono font-black text-orange-600">{b.batch}</span>
                    <span className="text-sm font-bold text-slate-800">{taskLabel[b.task] || b.task}</span>
                    <span className="text-xs text-slate-500">{fmt(b.date)} · {b.dept}{b.line ? ` · ${b.line}` : ""} · evaluator <b>{b.evaluator}</b></span>
                    <span className="ml-auto flex items-center gap-2 text-xs"><Chip cls="bg-emerald-50 text-emerald-700 border-emerald-200">{pass} pass</Chip><Chip cls="bg-rose-50 text-rose-700 border-rose-200">{b.rows.length - pass} fail</Chip><span className="text-slate-400">{b.rows.length} candidates</span></span>
                  </button>
                  {openB && <GateTable rows={b.rows} crit={critFor(data, "operation", "entry_skill_test")} levelLabel={levelLabel} onOpen={setOpen} />}
                </div>
              );
            })}
            {!batches.length && <div className="text-sm text-slate-400">No gate tests yet — "Gate test batch" records a group on one screen.</div>}
          </div>
        )}

        {data && tab === "ladder" && part === "operation" && (
          <div className="space-y-3">
            <div className="flex items-stretch gap-1.5 overflow-x-auto">
              {levelsCount.map((l, i) => (
                <React.Fragment key={l.key}>
                  {i > 0 && <div className="self-center text-slate-300 font-black">›</div>}
                  <button onClick={() => setLvl(lvl === l.key ? "" : l.key)} className={`flex-1 min-w-[110px] rounded-xl border p-2 text-left ${lvl === l.key ? "border-indigo-500 ring-2 ring-indigo-100 bg-white" : "border-slate-200 bg-white hover:border-indigo-300"}`}>
                    <div className={`h-1.5 rounded-full mb-1.5 ${LEVEL_CLS[l.key]}`} />
                    <div className="text-xs font-black text-slate-800">{l.en}</div>
                    <div className="text-[10px] text-slate-400 truncate">{l.km}</div>
                    <div className="text-xl font-black text-slate-800">{l.n}</div>
                  </button>
                </React.Fragment>
              ))}
            </div>
            <div className="text-[11px] text-slate-500">Probation pass (3 months) → Worker L1 · then every 3 months a review can move one level up with a proposed salary · from Supervisor the person is evaluated in Part A (office).</div>
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50"><th className="px-3 py-2">Person</th><th>Department</th><th>Level</th><th>Since</th><th>History</th><th /></tr></thead>
                <tbody>
                  {(lvl === "supervisor" ? data.people || [] : people).filter((p) => !lvl || (p.level || "") === lvl).slice(0, 300).map((p) => {
                    const hist = p.level_history || [];
                    const last = hist[hist.length - 1];
                    const idx = (data.levels || []).findIndex((l) => l.key === p.level);
                    const next = (data.levels || [])[idx + 1];
                    return (
                      <tr key={p.no} className="border-t border-slate-100">
                        <td className="px-3 py-1.5"><div className="font-semibold text-slate-800">{p.name_en}</div><div className="text-[10px] text-slate-400">{p.no} · {p.title}</div></td>
                        <td>{p.dept}{p.line ? ` · ${p.line}` : ""}</td>
                        <td><span className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md text-white text-[11px] font-bold ${LEVEL_CLS[p.level] || "bg-slate-300"}`}>{levelLabel[p.level] || "—"}</span></td>
                        <td>{last ? fmt(last.effective) : fmt(p.hire_date)}</td>
                        <td className="text-[11px] text-slate-500">{hist.length ? hist.map((h) => levelLabel[h.level] || h.level).join(" → ") : "—"}</td>
                        <td className="text-right pr-3">{next && <button onClick={() => setForm({ part: "operation", employee_no: p.no, type: p.level === "trainee" ? "probation" : "quarterly", recommendation: "promotion", proposed_level: next.key })} className="px-2 py-1 rounded-lg border border-indigo-200 text-indigo-700 font-bold">Evaluate for {next.en}</button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && tab === "cal" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {[["", "All"], ["probation", "Probation"], ...(part === "office" ? [["annual", "Yearly"]] : [["quarterly", "Every 3 months"]]), ["contract", "Contract renewal"]].map(([k, l]) => (
                <button key={k} onClick={() => setCalType(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${calType === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l} ({due.filter((d) => !k || d.type === k).length})</button>
              ))}
              <span className="text-xs text-slate-400 ml-2">30 days back to 60 days ahead · {part === "office" ? "probation end, then yearly on the hire date" : "probation end (3 months), then every 3 months"}</span>
            </div>
            {groupByMonth(due.filter((d) => !calType || d.type === calType)).map(([ym, rows]) => (
              <Card key={ym} title={ym} sub={`${rows.length} review(s)`}>
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400"><th className="py-1">Due</th><th>Person</th><th>Department</th><th>Review</th><th>When</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {rows.slice(0, 80).map((d) => (
                      <tr key={`${d.employee_no}-${d.type}-${d.due}`} className="border-t border-slate-100">
                        <td className="py-1.5 font-semibold">{fmt(d.due)}</td>
                        <td><div className="font-semibold text-slate-800">{d.name_en}</div><div className="text-[10px] text-slate-400">{d.employee_no} · {d.title}{d.level ? ` · ${levelLabel[d.level]}` : ""}</div></td>
                        <td>{d.dept}{d.line ? ` · ${d.line}` : ""}</td>
                        <td><Chip cls={TYPE_CLS[d.type]}>{typeLabel[d.type] || d.type}</Chip></td>
                        <td className={d.done ? "text-slate-400" : d.days < 0 ? "text-rose-600 font-bold" : d.days <= 14 ? "text-amber-600 font-bold" : "text-slate-600"}>{d.days < 0 ? `${-d.days} days overdue` : d.days === 0 ? "today" : `in ${d.days} days`}</td>
                        <td>{d.done ? <button onClick={() => setOpen(d.done)} className="text-indigo-600 font-bold hover:underline">{d.done} · {STATUS[d.done_status]?.en}</button> : <Chip cls="bg-slate-50 text-slate-500 border-slate-200">Not evaluated</Chip>}</td>
                        <td className="text-right">{!d.done && <button onClick={() => setForm({ part, employee_no: d.employee_no, type: d.type, review_date: d.due, dept: d.dept, ...(d.type === "probation" && part === "operation" ? { recommendation: "promotion", proposed_level: "worker_l1" } : {}) })} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">Evaluate</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 80 && <div className="text-[11px] text-slate-400 pt-1">+{rows.length - 80} more — filter by type.</div>}
              </Card>
            ))}
            {!due.length && <div className="text-sm text-slate-400">No reviews due.</div>}
          </div>
        )}

        {data && tab === "rules" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
            {(part === "office" ? [["Stage 1 · Interview vs job description", "interview"], ["Stage 2 · After training, probation, yearly", "office"]] : [["Gate skill test, probation, every 3 months", "operation"]]).map(([t, k]) => (
              <Card key={k} title={t} sub="each line 1–5 + comment">
                {(data.criteria_sets[k] || []).map((c) => (
                  <div key={c.key} className="py-1 border-t first:border-0 border-slate-100"><div className="text-sm font-bold text-slate-800">{c.en} <span className="text-[10px] text-slate-400 font-mono">{c.key}</span></div><div className="text-[11px] text-slate-500">{c.km} · {c.zh} — {c.hint}</div></div>
                ))}
              </Card>
            ))}
            <Card title="Rating A–E" sub="from the average">
              {ratings.map((r) => (
                <div key={r.key} className="flex items-center gap-2 py-1 border-t first:border-0 border-slate-100"><Rating r={r.key} /><div><div className="text-sm font-bold text-slate-800">{r.en}</div><div className="text-[11px] text-slate-500">average ≥ {r.min} · {r.km}</div></div></div>
              ))}
              <div className="mt-2 text-[11px] text-slate-500">Flow: evaluator → department head → HR. HR approval writes the new salary into Benefit Profile (reason Performance → Payroll, Payslip){part === "operation" ? " and the new level into the career ladder" : ""}. The employee then acknowledges with a comment.</div>
            </Card>
            {part === "operation" && (
              <Card title="Career ladder & schedule">
                {(data.levels || []).map((l) => <div key={l.key} className="flex items-center gap-2 py-0.5"><span className={`w-3 h-3 rounded-sm ${LEVEL_CLS[l.key]}`} /><span className="text-sm text-slate-700">{l.en}</span><span className="text-[10px] text-slate-400">{l.km} · {l.key}</span></div>)}
                <div className="mt-2 text-[11px] text-slate-500">Gate test → pass / fail + starting level · probation 3 months → Worker L1 · every 3 months after · Supervisor moves to Part A.</div>
              </Card>
            )}
          </div>
        )}
      </div>

      {open && <EvalDetail no={open} data={data} recLabel={recLabel} typeLabel={typeLabel} levelLabel={levelLabel} taskLabel={taskLabel} onClose={() => setOpen(null)} onChanged={load} onEdit={(e) => { setOpen(null); setForm({ ...e, resubmit: true }); }} />}
      {form && <EvalForm init={form} data={data} onClose={() => setForm(null)} onSaved={(no) => { setForm(null); load(); if (no) setOpen(no); }} />}
      {gate && <GateBatch data={data} onClose={() => setGate(false)} onSaved={(b) => { setGate(false); load(); setTab("gate"); setBatchOpen(b); }} />}
    </div>
  );
}

function groupByMonth(rows) {
  const m = new Map();
  rows.forEach((d) => { const k = new Date(`${d.due}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }); if (!m.has(k)) m.set(k, []); m.get(k).push(d); });
  return [...m.entries()];
}

const proposal = (e, recLabel, levelLabel) => {
  if (e.type === "entry_skill_test" || e.type === "entry_interview") return e.result ? <span className={e.result === "pass" ? "text-emerald-700 font-bold" : "text-rose-600 font-bold"}>{e.result === "pass" ? "Pass" : "Fail"}{e.start_level ? ` · start ${levelLabel[e.start_level]}` : ""}</span> : "—";
  const bits = [recLabel[e.recommendation]];
  if (e.proposed_level) bits.push(`→ ${levelLabel[e.proposed_level]}`);
  if (e.proposed_title) bits.push(`→ ${e.proposed_title}`);
  if (e.increase) bits.push(e.increase.mode === "pct" ? `+${e.increase.value}%` : e.increase.mode === "new" ? `${usd(e.increase.value)}` : `+${usd(e.increase.value)}`);
  return <span className={`font-semibold ${REC_CLS[e.recommendation]}`}>{bits.join(" ")}</span>;
};

function EvalTable({ rows, recLabel, typeLabel, levelLabel, onOpen }) {
  const [wrap, setWrap] = useState(null);
  if (!rows.length) return <div className="text-xs text-slate-400 p-3">Nothing here.</div>;
  return (
    <>
    {wrap && <WrapSheet no={wrap} onClose={() => setWrap(null)} />}
    <table className="w-full text-xs">
      <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50"><th className="px-3 py-2">PE no</th><th>Person</th><th>Department</th><th>Review</th><th>Date</th><th className="text-center">Avg</th><th className="text-center">Rating</th><th>Outcome / proposal</th><th>Status</th><th>Profile</th></tr></thead>
      <tbody>
        {rows.map((e) => (
          <tr key={e.no} onClick={() => onOpen(e.no)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
            <td className="px-3 py-1.5 font-mono font-bold text-indigo-700">{e.no}</td>
            <td><div className="font-semibold text-slate-800">{e.name_en}{!e.employee_no && <span className="ml-1 text-[9px] font-black uppercase text-orange-600">candidate</span>}</div><div className="text-[10px] text-slate-400">{e.employee_no || e.batch || e.interview_no || ""}{e.title ? ` · ${e.title}` : ""}{e.level ? ` · ${levelLabel[e.level]}` : ""}</div></td>
            <td>{e.dept}{e.line ? ` · ${e.line}` : ""}</td>
            <td><Chip cls={TYPE_CLS[e.type]}>{typeLabel[e.type] || e.type}</Chip></td>
            <td>{fmt(e.review_date)}</td>
            <td className="text-center font-bold">{e.average.toFixed(2)}</td>
            <td className="text-center"><Rating r={e.rating} /></td>
            <td>{proposal(e, recLabel, levelLabel)}</td>
            <td><Chip cls={STATUS[e.status]?.cls}>{STATUS[e.status]?.en || e.status}</Chip>{e.ack && <span className="ml-1 text-emerald-600" title="Acknowledged by the employee">✓</span>}</td>
            <td className="pr-2">{e.employee_no && <WrapButton onClick={() => setWrap(e.employee_no)} />}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </>
  );
}

function GateTable({ rows, crit, levelLabel, onOpen }) {
  return (
    <div className="overflow-x-auto border-t border-slate-100">
      <table className="w-full text-xs">
        <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50"><th className="px-3 py-1.5">Candidate</th>{crit.map((c) => <th key={c.key} className="text-center" title={c.en}>{short(c)}</th>)}<th className="text-center">Avg</th><th>Result</th></tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.no} onClick={() => onOpen(e.no)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
              <td className="px-3 py-1"><div className="font-semibold text-slate-800">{e.name_en} <span className="text-slate-400 font-normal">{e.name_kh}</span></div><div className="text-[10px] text-slate-400">{e.no}{e.candidate?.sex ? ` · ${e.candidate.sex}` : ""}</div></td>
              {crit.map((c) => <td key={c.key} className="text-center font-bold text-slate-700" title={e.score_comments?.[c.key] || ""}>{e.scores[c.key]}{e.score_comments?.[c.key] ? "*" : ""}</td>)}
              <td className="text-center font-black">{e.average.toFixed(2)}</td>
              <td className={e.result === "pass" ? "text-emerald-700 font-bold" : "text-rose-600 font-bold"}>{e.result === "pass" ? `Pass · ${levelLabel[e.start_level] || ""}` : "Fail"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InterviewStage({ items, onOpen, onEvaluate }) {
  const [ivs, setIvs] = useState(null);
  useEffect(() => { fetch("/api/interviews").then((r) => r.json()).then((d) => setIvs(d.items || [])).catch(() => setIvs([])); }, []);
  const evals = items.filter((e) => e.type === "entry_interview");
  const byIv = new Map(evals.map((e) => [e.interview_no, e]));
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <Card title="Interviews" sub="Stage 1 · evaluate against the job description">
        {!ivs && <div className="text-xs text-slate-400">Loading…</div>}
        {ivs && (
          <table className="w-full text-xs">
            <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400"><th className="py-1">Interview</th><th>Candidate</th><th>Position</th><th>Date</th><th /></tr></thead>
            <tbody>
              {ivs.map((iv) => {
                const e = byIv.get(iv.no);
                return (
                  <tr key={iv.no} className="border-t border-slate-100">
                    <td className="py-1.5 font-mono">{iv.no}</td>
                    <td className="font-semibold text-slate-800">{iv.candidate_name}</td>
                    <td>{iv.position}</td>
                    <td>{fmt(String(iv.scheduled_at || "").slice(0, 10))}</td>
                    <td className="text-right">{e ? <button onClick={() => onOpen(e.no)} className="text-indigo-600 font-bold hover:underline">{e.no} · {e.average.toFixed(1)} {e.rating}</button> : <button onClick={() => onEvaluate(iv)} className="px-2 py-1 rounded-lg bg-indigo-600 text-white font-bold">Evaluate</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      <Card title="Then: Stage 2 after training / induction" sub="probation end, then yearly">
        <div className="text-xs text-slate-600 space-y-1">
          <p>Once the new staff member finishes the induction and training programs, the manager scores the 8 Stage-2 lines (job knowledge, hands-on, industry knowledge, communication, attendance & punctuality, discipline, workplace neatness, teamwork).</p>
          <p>The same form can recommend a promotion (proposed title) or a salary upgrade (new salary). After HR approval the salary goes into Benefit Profile → Payroll.</p>
          <p className="text-slate-400">{evals.length} interview evaluation(s) recorded · {evals.filter((e) => e.result === "pass").length} recommended to hire.</p>
        </div>
      </Card>
    </div>
  );
}

function EvalDetail({ no, data, recLabel, typeLabel, levelLabel, taskLabel, onClose, onChanged, onEdit }) {
  const e = (data?.items || []).find((x) => x.no === no);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!e) return null;
  const head = (data.heads || []).find((h) => h.department === e.dept);
  const crit = critFor(data, e.part, e.type).filter((c) => e.scores[c.key] !== undefined);
  const act = async (action) => {
    if (action === "return" && !note.trim()) { setMsg("Write why it goes back."); return; }
    setBusy(true); setMsg("");
    const by = action === "hr_approve" ? "HR Manager" : head ? head.head_name : "Department head";
    const r = await fetch(API, json("PATCH", { no, action, by, note })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    const bits = [];
    if (r.applied) bits.push(`basic ${usd(r.applied.old)} → ${usd(r.applied.new)} from ${fmt(r.applied.effective)}`);
    if (r.level_applied) bits.push(`level → ${levelLabel[r.level_applied.to]}`);
    if (bits.length) setMsg(`Written: ${bits.join(" · ")}.`); else onClose();
    onChanged();
  };
  const who = e.employee_no ? `${e.employee_no} · ${e.title || ""}` : `Candidate${e.candidate?.phone ? ` · ${e.candidate.phone}` : ""}${e.interview_no ? ` · ${e.interview_no}` : ""}${e.batch ? ` · ${e.batch}` : ""}`;
  return (
    <Modal wide title={`${e.no} · ${e.name_en}`} sub={`${who} · ${e.dept}${e.line ? ` · ${e.line}` : ""} · ${typeLabel[e.type]} ${fmt(e.review_date)}${e.task ? ` · ${taskLabel[e.task]}` : ""}`} onClose={onClose}
      footer={<>
        {msg && <span className="mr-auto text-xs font-semibold text-indigo-700">{msg}</span>}
        {(e.status === "pending_head" || e.status === "pending_hr") && <button disabled={busy} onClick={() => act("return")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-sm font-bold"><Undo2 size={14} /> Send back</button>}
        {e.status === "pending_head" && <button disabled={busy} onClick={() => act("head_approve")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-sm font-bold"><Check size={14} /> Approve as dept head{head ? ` (${head.head_name})` : ""}</button>}
        {e.status === "pending_hr" && <button disabled={busy} onClick={() => act("hr_approve")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-bold"><Check size={14} /> Approve as HR{e.increase || e.proposed_level ? " + apply" : ""}</button>}
        {e.status === "returned" && <button onClick={() => onEdit(e)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">Edit and resubmit</button>}
      </>}>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2"><Rating r={e.rating} /><div><div className="text-2xl font-black text-slate-800">{e.average.toFixed(2)} <span className="text-sm text-slate-400">/ 5</span></div><div className="text-xs text-slate-500">{(data.ratings || []).find((r) => r.key === e.rating)?.en}</div></div></div>
          {crit.map((c) => (
            <div key={c.key} className="py-1 border-t first:border-0 border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-44 text-xs text-slate-600">{c.en}</span>
                <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`w-5 h-3 rounded-sm ${n <= e.scores[c.key] ? "bg-indigo-500" : "bg-slate-100"}`} />)}</span>
                <span className="text-xs font-bold text-slate-700">{e.scores[c.key]}</span>
              </div>
              {e.score_comments?.[c.key] && <div className="text-[11px] text-slate-500 italic pl-1">“{e.score_comments[c.key]}”</div>}
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div><div className="text-[10px] font-black uppercase text-slate-400">Outcome / proposal</div><div className="text-sm">{proposal(e, recLabel, levelLabel)}</div>
            {e.level && <div className="text-xs text-slate-500">Level at review: {levelLabel[e.level]}{e.level_applied ? ` → now ${levelLabel[e.level_applied.to]} (from ${fmt(e.level_applied.effective)})` : ""}</div>}
            {e.increase && <div className="text-xs text-slate-600 mt-0.5"><TrendingUp size={12} className="inline mr-1 text-emerald-600" />Basic {usd(e.increase.old)} → <b>{usd(e.increase.new)}</b>{e.applied ? ` · in Benefit Profile from ${fmt(e.applied.effective)} (reason Performance)` : " · applied when HR approves"}</div>}
          </div>
          {e.comments && <div><div className="text-[10px] font-black uppercase text-slate-400">Evaluator comments</div><div className="text-sm text-slate-700">{e.comments}</div></div>}
          <div><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Flow</div><Flow e={e} /></div>
          {e.employee_no && <Ack e={e} onChanged={onChanged} />}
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
  const resubmit = !!init.resubmit;
  const part = init.part || "office";
  const people = (data.people || []).filter((p) => p.part === part);
  const types = (data.types || []).filter((t) => t.parts.includes(part) && t.key !== "entry_skill_test");
  const [emp, setEmp] = useState(init.employee_no || "");
  const cand = init.candidate || null;
  const [type, setType] = useState(init.type || (part === "office" ? "annual" : "quarterly"));
  const [date, setDate] = useState(init.review_date || data.today);
  const [scores, setScores] = useState(init.scores || {});
  const [notes, setNotes] = useState(init.score_comments || {});
  const [rec, setRec] = useState(init.recommendation || "none");
  const [mode, setMode] = useState(init.increase?.mode || (part === "operation" ? "new" : "usd"));
  const [val, setVal] = useState(init.increase?.value || "");
  const [plevel, setPlevel] = useState(init.proposed_level || "");
  const [ptitle, setPtitle] = useState(init.proposed_title || "");
  const [result, setResult] = useState(init.result || "pass");
  const [comments, setComments] = useState(init.comments || "");
  const [basic, setBasic] = useState(null);
  const [find, setFind] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const isEntry = type === "entry_interview";

  useEffect(() => {
    setBasic(null);
    if (!emp) return;
    fetch(`/api/hr-benefit-people?no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((d) => setBasic(d.ok ? d.resolved?.basic ?? null : null)).catch(() => {});
  }, [emp]);

  const person = (data.people || []).find((p) => p.no === emp);
  const crit = critFor(data, part, type);
  const done = crit.every((c) => scores[c.key]);
  const avg = done ? crit.reduce((t, c) => t + scores[c.key], 0) / crit.length : 0;
  const withRaise = !isEntry && (rec === "increase" || rec === "promotion");
  const v = Number(val) || 0;
  const newB = basic !== null && v ? (mode === "pct" ? basic * (1 + v / 100) : mode === "new" ? v : basic + v) : null;
  const shown = people.filter((p) => !find || `${p.name_en} ${p.name_kh} ${p.no} ${p.dept}`.toLowerCase().includes(find.toLowerCase())).slice(0, 60);

  const save = async () => {
    if (!emp && !cand) { setMsg("Pick the person."); return; }
    if (!done) { setMsg(`Score all ${crit.length} lines.`); return; }
    if (rec === "increase" && (!v || basic === null)) { setMsg("Give the salary change."); return; }
    setBusy(true); setMsg("");
    const increase = withRaise && v && basic !== null ? { mode, value: v, old: basic } : null;
    const common = { scores, score_comments: notes, recommendation: isEntry ? "none" : rec, increase, proposed_level: withRaise ? plevel || null : null, proposed_title: withRaise ? ptitle || null : null, comments };
    const evaluator = person ? (part === "operation" ? `${person.line || person.dept} supervisor` : `${person.dept} manager`) : "HR Manager";
    const body = resubmit
      ? { no: init.no, action: "resubmit", ...common, by: init.supervisor?.by || evaluator }
      : { part, ...(emp ? { employee_no: emp } : { candidate: cand, interview_no: init.interview_no, title: init.title }), type, review_date: date, dept: init.dept || person?.dept, result: isEntry ? result : undefined, ...common, by: evaluator };
    const r = await fetch(API, json(resubmit ? "PATCH" : "POST", body)).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    onSaved(resubmit ? init.no : r.no);
  };

  return (
    <Modal wide title={resubmit ? `Resubmit ${init.no}` : `New evaluation · ${PART_META[part].en}`} sub={isEntry ? "Stage 1 · interview vs the job description" : "Evaluator scores · then department head · then HR"} onClose={onClose}
      footer={<>{msg && <span className="mr-auto text-xs font-semibold text-rose-600">{msg}</span>}<button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Cancel</button><button disabled={busy} onClick={save} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">{isEntry ? "Record" : resubmit ? "Resubmit to dept head" : "Submit to dept head"}</button></>}>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          {!resubmit && !init.employee_no && !cand ? (
            <div>
              <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Person ({PART_META[part].sub})</div>
              <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name / EMP / department" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm mb-1" />
              <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-100">
                {shown.map((p) => <button key={p.no} onClick={() => setEmp(p.no)} className={`w-full text-left px-2.5 py-1 text-xs ${emp === p.no ? "bg-indigo-600 text-white" : "hover:bg-slate-50"}`}>{p.name_en} · {p.no} · {p.dept}{p.level ? ` · ${(data.levels || []).find((l) => l.key === p.level)?.en}` : ""}</button>)}
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5"><div className="font-bold text-slate-800">{person?.name_en || cand?.name_en || init.name_en || emp}{cand && <span className="ml-1 text-[9px] font-black uppercase text-orange-600">candidate</span>}</div><div className="text-xs text-slate-500">{emp || init.interview_no || ""} · {person?.title || init.title || ""} · {person?.dept || init.dept || ""}{person?.level ? ` · ${(data.levels || []).find((l) => l.key === person.level)?.en}` : ""}</div></div>
          )}
          {!resubmit && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs"><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Review</div><select value={type} disabled={!!cand} onChange={(e) => { setType(e.target.value); setScores({}); setNotes({}); }} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm">{types.filter((t) => (cand ? t.key === "entry_interview" : t.key !== "entry_interview")).map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select></label>
              <label className="text-xs"><div className="text-[10px] font-black uppercase text-slate-400 mb-1">Review date</div><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" /></label>
            </div>
          )}
          {isEntry ? (
            <div className="flex items-center gap-2"><span className="text-[10px] font-black uppercase text-slate-400">Result</span>{[["pass", "Recommend to hire"], ["fail", "Not suitable"]].map(([k, l]) => <button key={k} onClick={() => setResult(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${result === k ? (k === "pass" ? "bg-emerald-600 text-white border-emerald-600" : "bg-rose-600 text-white border-rose-600") : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>)}</div>
          ) : (
            <div>
              <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Recommendation</div>
              <select value={rec} onChange={(e) => setRec(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm">{(data.recommendations || []).map((r) => <option key={r.key} value={r.key}>{r.en}</option>)}</select>
            </div>
          )}
          {withRaise && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 space-y-1.5">
              {part === "operation" ? (
                <label className="flex items-center gap-2 text-xs text-emerald-800">Proposed level <select value={plevel} onChange={(e) => setPlevel(e.target.value)} className="rounded-md border border-emerald-200 px-2 py-1 text-sm"><option value="">— same level —</option>{(data.levels || []).filter((l) => l.key !== "trainee").map((l) => <option key={l.key} value={l.key}>{l.en}</option>)}</select></label>
              ) : (
                <label className="flex items-center gap-2 text-xs text-emerald-800">Proposed title <input value={ptitle} onChange={(e) => setPtitle(e.target.value)} placeholder="e.g. Senior Merchandiser" className="flex-1 rounded-md border border-emerald-200 px-2 py-1 text-sm" /></label>
              )}
              <div className="flex items-center gap-2">
                {[["new", "New salary"], ["usd", "+ $"], ["pct", "+ %"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`px-2 py-1 rounded-md text-xs font-bold ${mode === k ? "bg-emerald-600 text-white" : "bg-white text-emerald-700 border border-emerald-200"}`}>{l}</button>)}
                <input value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d.]/g, ""))} placeholder={mode === "pct" ? "5" : mode === "new" ? "e.g. 230" : "10"} className="w-24 rounded-md border border-emerald-200 px-2 py-1 text-sm" />
              </div>
              <div className="text-xs text-emerald-800">Current basic {basic === null ? "…" : usd(basic)}{newB !== null ? <> → <b>{usd(newB)}</b></> : ""} · goes into Benefit Profile (reason Performance) when HR approves.</div>
            </div>
          )}
          <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={2} placeholder="Overall comments" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
        </div>
        <div>
          <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Score each line 1–5 · comment</div>
          {crit.map((c) => (
            <div key={c.key} className="py-1 border-t first:border-0 border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0"><div className="text-sm font-bold text-slate-800 leading-tight">{c.en}</div><div className="text-[10px] text-slate-400 truncate">{c.km} · {c.hint}</div></div>
                <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setScores((s) => ({ ...s, [c.key]: n }))} className={`w-6 h-6 rounded-md text-xs font-black ${scores[c.key] === n ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 hover:bg-indigo-100"}`}>{n}</button>)}</div>
              </div>
              <input value={notes[c.key] || ""} onChange={(e) => setNotes((x) => ({ ...x, [c.key]: e.target.value.slice(0, 200) }))} placeholder="Comment" className="mt-0.5 w-full rounded-md border border-slate-100 px-2 py-0.5 text-[11px] text-slate-600" />
            </div>
          ))}
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 p-2">
            {done ? <><Rating r={ratingOf(avg, data.ratings || [])} /><span className="text-sm font-black text-slate-800">{avg.toFixed(2)} / 5</span><span className="text-xs text-slate-500">{(data.ratings || []).find((r) => r.key === ratingOf(avg, data.ratings || []))?.en}</span></> : <span className="text-xs text-slate-400">Score all {crit.length} lines to see the overall rating.</span>}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Gate skill test — one evaluator, one task, many candidates on one screen. */
function GateBatch({ data, onClose, onSaved }) {
  const crit = critFor(data, "operation", "entry_skill_test");
  const blank = () => ({ name_en: "", name_kh: "", sex: "F", scores: {}, result: "", start_level: "trainee" });
  const [task, setTask] = useState("sewing");
  const [evaluator, setEvaluator] = useState("");
  const [line, setLine] = useState("");
  const [date, setDate] = useState(data.today);
  const [rows, setRows] = useState([blank(), blank(), blank(), blank()]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const dept = task === "cutting" ? "Cutting" : task === "packing" ? "Finishing" : "Sewing";
  const sups = (data.people || []).filter((p) => p.dept === dept && (p.level === "supervisor" || /supervisor|leader/i.test(p.title || ""))).slice(0, 20);
  const setRow = (i, patch) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const avgOf = (r) => (crit.every((c) => r.scores[c.key]) ? crit.reduce((t, c) => t + r.scores[c.key], 0) / crit.length : null);
  const save = async () => {
    const use = rows.filter((r) => r.name_en.trim());
    if (!evaluator.trim()) { setMsg("Who is the evaluator (supervisor)?"); return; }
    if (!use.length) { setMsg("Add at least one candidate."); return; }
    const badRow = use.findIndex((r) => avgOf(r) === null);
    if (badRow >= 0) { setMsg(`${use[badRow].name_en}: score all ${crit.length} lines.`); return; }
    setBusy(true); setMsg("");
    const r = await fetch(API, json("POST", { action: "gate_batch", task, evaluator, review_date: date, dept, line, candidates: use.map((x) => ({ ...x, result: x.result || (avgOf(x) >= 3 ? "pass" : "fail") })) })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    onSaved(r.batch);
  };
  return (
    <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-[1180px] max-h-[92vh] flex flex-col overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="mr-2"><div className="font-black text-slate-800 uppercase tracking-tight">Gate skill test · batch</div><div className="text-xs text-slate-400">តេស្តជំនាញនៅច្រកទ្វារ · one supervisor, one practical task, the whole group</div></div>
          <select value={task} onChange={(e) => setTask(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-bold">{(data.tasks || []).map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select>
          <input list="gate-sups" value={evaluator} onChange={(e) => setEvaluator(e.target.value)} placeholder="Evaluator (supervisor)" className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm w-48" />
          <datalist id="gate-sups">{sups.map((p) => <option key={p.no} value={p.name_en}>{p.title}</option>)}</datalist>
          <input value={line} onChange={(e) => setLine(e.target.value)} placeholder="Line (optional)" className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm w-28" />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm" />
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50"><tr className="text-[10px] font-black uppercase text-slate-400">
              <th className="px-2 py-2 text-left">#</th><th className="text-left">Candidate name</th><th className="text-left">Sex</th>
              {crit.map((c) => <th key={c.key} className="px-0.5 text-center leading-tight w-12" title={`${c.en} — ${c.hint}`}>{short(c)}</th>)}
              <th className="text-center">Avg</th><th>Result</th><th>Start level</th><th />
            </tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const a = avgOf(r); const res = r.result || (a === null ? "" : a >= 3 ? "pass" : "fail");
                return (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-2 text-slate-400">{i + 1}</td>
                    <td className="py-1 pr-1"><input value={r.name_en} onChange={(e) => setRow(i, { name_en: e.target.value })} placeholder="Name (EN)" className="w-36 rounded border border-slate-200 px-1.5 py-1" /><input value={r.name_kh} onChange={(e) => setRow(i, { name_kh: e.target.value })} placeholder="ឈ្មោះ" className="ml-1 w-24 rounded border border-slate-200 px-1.5 py-1" /></td>
                    <td><select value={r.sex} onChange={(e) => setRow(i, { sex: e.target.value })} className="rounded border border-slate-200 px-1 py-1"><option>F</option><option>M</option></select></td>
                    {crit.map((c) => (
                      <td key={c.key} className="px-0.5 text-center">
                        <select value={r.scores[c.key] || ""} onChange={(e) => setRow(i, { scores: { ...r.scores, [c.key]: Number(e.target.value) } })} className={`w-11 rounded border px-0.5 py-1 text-center font-bold ${r.scores[c.key] ? (r.scores[c.key] >= 3 ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50") : "border-slate-200"}`}>
                          <option value="">–</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </td>
                    ))}
                    <td className="text-center font-black">{a === null ? "—" : a.toFixed(2)}</td>
                    <td><select value={res} onChange={(e) => setRow(i, { result: e.target.value })} className={`rounded border px-1 py-1 font-bold ${res === "pass" ? "text-emerald-700 border-emerald-200" : res === "fail" ? "text-rose-600 border-rose-200" : "border-slate-200"}`}><option value="">–</option><option value="pass">Pass</option><option value="fail">Fail</option></select></td>
                    <td><select value={r.start_level} disabled={res === "fail"} onChange={(e) => setRow(i, { start_level: e.target.value })} className="rounded border border-slate-200 px-1 py-1">{(data.levels || []).slice(0, 3).map((l) => <option key={l.key} value={l.key}>{l.en}</option>)}</select></td>
                    <td><button onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="p-1 text-slate-300 hover:text-rose-600" aria-label="Remove row"><Trash2 size={13} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button onClick={() => setRows((rs) => [...rs, blank()])} className="m-2 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600"><Plus size={13} /> Add candidate</button>
        </div>
        <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-2 justify-end">
          <span className="mr-auto text-[11px] text-slate-500">{msg ? <span className="text-rose-600 font-semibold">{msg}</span> : "Average ≥ 3 passes by default · pass → starts as Trainee unless the supervisor proposes a higher level."}</span>
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Cancel</button>
          <button disabled={busy} onClick={save} className="px-3 py-1.5 rounded-lg bg-orange-500 text-white text-sm font-bold">Save batch ({rows.filter((r) => r.name_en.trim()).length})</button>
        </div>
      </div>
    </div>
  );
}
