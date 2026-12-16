/* YHR → Training Record (Gamini 2026-12-16): the whole factory's training record.
 * HR arranges the training programs and keeps who attended; the training MATERIALS
 * live outside HR, in the Training module (/dashboard/training).
 * Tabs:
 *   Dashboard — KPIs, compliance by department, coming up, action needed (missing / expired / due).
 *   Programs  — programs on the left; click one for its sessions and who attended.
 *   Calendar  — the training calendar (month view); click a session to open it.
 *   People    — one person's training record (induction, health & safety, first aid, …).
 * "+ Arrange training" plans a session and invites people (by department or "only who needs it").
 * Open a session to take attendance, pass/fail and score; "Close session" issues certificates.
 * API: /api/hr-training.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, FileText, Video, Search, Plus, X, AlertTriangle, CalendarDays, GraduationCap, ShieldCheck, Clock, BookOpen, ChevronLeft, ChevronRight, Printer, Check,
} from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";

const COMPANY = "TEST FACTORY CO LTD";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const DAYMS = 864e5;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAYMS);
const fmt = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
const CAT = {
  Onboarding: "bg-purple-100 text-purple-700 border-purple-200",
  Safety: "bg-rose-100 text-rose-700 border-rose-200",
  Compliance: "bg-indigo-100 text-indigo-700 border-indigo-200",
  Leadership: "bg-amber-100 text-amber-700 border-amber-200",
  Quality: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Skills: "bg-sky-100 text-sky-700 border-sky-200",
};
const catCls = (c) => CAT[c] || "bg-slate-100 text-slate-700 border-slate-200";
const STATE = {
  ok: { label: "Up to date", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  due: { label: "Due ≤ 30 days", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  expired: { label: "Expired", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  missing: { label: "Not trained", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};
const STATUS = { planned: "bg-sky-50 text-sky-700 border-sky-200", done: "bg-emerald-50 text-emerald-700 border-emerald-200", cancelled: "bg-slate-100 text-slate-500 border-slate-200" };
const AUDIENCE = { chemical: ["Finishing", "Warehouse", "Maintenance", "QC"], machine_safety: ["Sewing", "Cutting", "Finishing", "Maintenance"] };
const appliesTo = (key, section) => !AUDIENCE[key] || AUDIENCE[key].includes(section || "");

/** Latest pass per program per person, the next planned invite, and each person's sessions. */
export function useTrainingIndex(sessions, today) {
  // Latest pass per program per person, and the next planned invite.
  const idx = useMemo(() => {
    const pass = new Map(); const next = new Map(); const byEmp = new Map();
    for (const s of sessions) {
      for (const a of s.attendees) {
        byEmp.set(a.employee_no, [...(byEmp.get(a.employee_no) || []), { s, a }]);
        if (s.status === "done" && a.result === "pass") {
          const k = `${s.program}|${a.employee_no}`; const cur = pass.get(k);
          if (!cur || cur.date < s.date) pass.set(k, { date: s.date, expires: a.expires, cert: a.cert_no });
        }
        if (s.status === "planned" && s.date >= today) {
          const k = `${s.program}|${a.employee_no}`; const cur = next.get(k);
          if (!cur || cur.date > s.date) next.set(k, s);
        }
      }
    }
    return { pass, next, byEmp };
  }, [sessions, today]);

  // emp = employee no, or the person (then new joiners get 30 days before "not trained" counts).
  const stateOf = useCallback((p, emp) => {
    const no = typeof emp === "string" ? emp : emp.no;
    const last = idx.pass.get(`${p.key}|${no}`);
    if (!last) return typeof emp !== "string" && emp.hire_date && daysBetween(emp.hire_date, today) <= 30 ? { state: "due", last: null, newJoiner: true } : { state: "missing", last: null };
    if (!last.expires) return { state: "ok", last };
    const left = daysBetween(today, last.expires);
    return { state: left < 0 ? "expired" : left <= 30 ? "due" : "ok", last, left };
  }, [idx, today]);

  return { idx, stateOf };
}

function Bars({ rows, color = "bg-emerald-500", unit = "" }) {
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <div key={r.key} className="w-full flex items-center gap-2">
          <span className="w-32 shrink-0 truncate text-[11px] text-slate-600" title={r.label}>{r.label}</span>
          <span className="flex-1 h-3.5 bg-slate-100 rounded overflow-hidden"><span className={`block h-full ${r.n < 80 ? "bg-rose-400" : r.n < 95 ? "bg-amber-400" : color} rounded`} style={{ width: `${r.n}%` }} /></span>
          <span className="w-10 text-right text-[11px] font-bold text-slate-700">{r.n}{unit}</span>
        </div>
      ))}
      {!rows.length && <div className="text-xs text-slate-400 py-2">No data.</div>}
    </div>
  );
}

function Card({ title, sub, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      <div className="flex items-baseline justify-between mb-2"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600">{title}</h3>{sub && <span className="text-[10px] text-slate-400">{sub}</span>}</div>
      {children}
    </div>
  );
}

function Modal({ title, sub, onClose, children, wide }) {
  return (
    <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className={`bg-white rounded-2xl w-full ${wide ? "max-w-[980px]" : "max-w-[620px]"} max-h-[92vh] flex flex-col overflow-hidden shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-start gap-2">
          <div className="min-w-0"><div className="font-black text-slate-800 uppercase tracking-tight">{title}</div>{sub && <div className="text-xs text-slate-400">{sub}</div>}</div>
          <button onClick={onClose} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function TrainingRecord({ onBack }) {
  const navigate = useNavigate();
  const [qs, setQs] = useSearchParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState(qs.get("emp") ? "people" : "dashboard");
  const [progSel, setProgSel] = useState("");
  const [openNo, setOpenNo] = useState(null);
  const [arrange, setArrange] = useState(null);
  const [newProg, setNewProg] = useState(false);
  const [month, setMonth] = useState("");
  const [pq, setPq] = useState("");
  const [empSel, setEmpSel] = useState(qs.get("emp") || "");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const load = useCallback(() => fetch("/api/hr-training").then((r) => r.json()).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setErr(""); setData(d);
  }).catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the training record.")), []);
  useEffect(() => { load(); }, [load]);

  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const today = data?.today || new Date().toISOString().slice(0, 10);
  const programs = data?.programs || [];
  const sessions = data?.sessions || [];
  const people = data?.people || [];
  const P = useMemo(() => Object.fromEntries(programs.map((p) => [p.key, p])), [programs]);
  const prog = P[progSel] || programs[0];
  const curMonth = month || today.slice(0, 7);

  const { idx, stateOf } = useTrainingIndex(sessions, today);

  const mandatory = useMemo(() => programs.filter((p) => p.mandatory), [programs]);
  const checks = useMemo(() => {
    const out = [];
    const started = people.filter((e) => !e.hire_date || e.hire_date <= today);
    for (const p of mandatory) for (const e of started) if (appliesTo(p.key, e.section)) out.push({ p, e, ...stateOf(p, e) });
    return out;
  }, [mandatory, people, stateOf, today]);

  const stats = useMemo(() => {
    const yr = today.slice(0, 4);
    const doneYr = sessions.filter((s) => s.status === "done" && s.date.slice(0, 4) === yr);
    const hours = doneYr.reduce((t, s) => t + s.attendees.filter((a) => a.attended).length * (P[s.program]?.hours || 0), 0);
    const ok = checks.filter((c) => c.state === "ok" || c.state === "due").length;
    const byDept = new Map();
    checks.forEach((c) => { const d = c.e.section || "Other"; const v = byDept.get(d) || { ok: 0, n: 0 }; v.n++; if (c.state === "ok" || c.state === "due") v.ok++; byDept.set(d, v); });
    const action = mandatory.map((p) => {
      const mine = checks.filter((c) => c.p.key === p.key);
      const need = mine.filter((c) => c.state !== "ok");
      return { p, missing: mine.filter((c) => c.state === "missing").length, expired: mine.filter((c) => c.state === "expired").length, due: mine.filter((c) => c.state === "due").length, need };
    }).filter((x) => x.need.length);
    return {
      sessionsYr: doneYr.length, hours: Math.round(hours), compliance: checks.length ? Math.round((ok / checks.length) * 100) : 100,
      gaps: checks.filter((c) => c.state === "missing" || c.state === "expired").length, due: checks.filter((c) => c.state === "due").length,
      byDept: [...byDept.entries()].map(([d, v]) => ({ key: d, label: d, n: Math.round((v.ok / v.n) * 100) })).sort((a, b) => a.n - b.n),
      upcoming: sessions.filter((s) => s.status === "planned" && s.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8),
      action,
    };
  }, [sessions, checks, mandatory, P, today]);

  const open = sessions.find((s) => s.no === openNo);
  const name = (p) => p?.en || "";

  const askArrange = (program, emps) => setArrange({ program: program || programs[0]?.key || "", emps: emps || null });

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Training Record</h2>
            <div className="text-xs text-slate-400">{COMPANY} · កំណត់ត្រាបណ្តុះបណ្តាល · 培训记录</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["dashboard", "Dashboard"], ["programs", `Programs (${programs.length})`], ["calendar", "Training calendar"], ["people", "People"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => navigate("/dashboard/training")} title="Training materials live in the Training module, outside HR" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"><BookOpen size={15} /> Materials</button>
          <button onClick={() => askArrange(tab === "programs" ? prog?.key : "")} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> Arrange training</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {data && tab === "dashboard" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                { icon: ShieldCheck, label: "Mandatory up to date", value: `${stats.compliance}%`, sub: `${people.length} active staff`, c: stats.compliance >= 95 ? "text-emerald-600" : "text-amber-600" },
                { icon: AlertTriangle, label: "Gaps", value: stats.gaps, sub: `not trained or expired · ${stats.due} due in 30 days`, c: "text-rose-600" },
                { icon: GraduationCap, label: `Sessions ${today.slice(0, 4)}`, value: stats.sessionsYr, sub: `${programs.length} programs`, c: "text-indigo-600" },
                { icon: Clock, label: `Training hours ${today.slice(0, 4)}`, value: stats.hours.toLocaleString(), sub: "person-hours attended", c: "text-slate-800" },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3">
                  <k.icon size={22} className={k.c} />
                  <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-xl font-black truncate ${k.c}`}>{k.value}</div><div className="text-[10px] text-slate-400 truncate">{k.sub}</div></div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              <Card title="Action needed" sub={`${stats.action.length} programs`}>
                <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                  {stats.action.map((x) => (
                    <div key={x.p.key} className={`rounded-lg border p-2 ${x.missing + x.expired ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                      <div className="flex items-center gap-1.5 text-xs font-black text-slate-800"><AlertTriangle size={13} className="text-amber-600" />{name(x.p)}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{[x.missing && `${x.missing} not trained`, x.expired && `${x.expired} expired`, x.due && `${x.due} due in 30 days`].filter(Boolean).join(" · ")}</div>
                      <button onClick={() => askArrange(x.p.key, x.need.map((c) => c.e.no))} className="text-[11px] font-bold text-indigo-700 mt-0.5 hover:underline">→ arrange a make-up session for these {x.need.length}</button>
                    </div>
                  ))}
                  {!stats.action.length && <div className="text-xs text-slate-400 py-2">Everyone is up to date.</div>}
                </div>
              </Card>
              <Card title="Mandatory training by department" sub="% up to date">
                <div className="max-h-[320px] overflow-y-auto pr-1"><Bars rows={stats.byDept} unit="%" /></div>
              </Card>
              <Card title="Coming up" sub="planned sessions">
                <div className="space-y-1.5">
                  {stats.upcoming.map((s) => (
                    <button key={s.no} onClick={() => setOpenNo(s.no)} className="w-full text-left rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 px-2 py-1.5 flex items-center gap-2">
                      <div className="w-12 text-center shrink-0"><div className="text-[10px] font-bold uppercase text-slate-400">{fmt(s.date).slice(3, 6)}</div><div className="text-lg font-black text-slate-800 leading-none">{s.date.slice(8)}</div></div>
                      <div className="min-w-0"><div className="text-xs font-bold text-slate-800 truncate">{name(P[s.program])}</div><div className="text-[10px] text-slate-400 truncate">{s.start}–{s.end} · {s.place} · {s.attendees.length} invited</div></div>
                    </button>
                  ))}
                  {!stats.upcoming.length && <div className="text-xs text-slate-400 py-2">Nothing planned. Use “Arrange training”.</div>}
                </div>
              </Card>
            </div>
          </div>
        )}

        {data && tab === "programs" && prog && (
          <ProgramsTab programs={programs} prog={prog} setProgSel={setProgSel} sessions={sessions} people={people} idx={idx} stateOf={stateOf} today={today}
            onOpen={setOpenNo} onArrange={askArrange} onNew={() => setNewProg(true)} />
        )}

        {data && tab === "calendar" && (
          <CalendarTab month={curMonth} setMonth={setMonth} today={today} sessions={sessions} P={P} onOpen={setOpenNo} onArrangeDay={(d) => setArrange({ program: programs[0]?.key || "", emps: null, date: d })} />
        )}

        {data && tab === "people" && (
          <PeopleTab people={people} q={pq} setQ={setPq} sel={empSel} setSel={(no) => { setEmpSel(no); const n = new URLSearchParams(qs); n.set("emp", no); setQs(n, { replace: true }); }}
            programs={programs} idx={idx} stateOf={stateOf} P={P} today={today} onOpen={setOpenNo} />
        )}
      </div>

      {open && <SessionModal s={open} P={P} today={today} onClose={() => setOpenNo(null)} onSaved={load} />}
      {arrange && <ArrangeModal init={arrange} programs={programs} people={people} stateOf={stateOf} today={today} onClose={() => setArrange(null)} onSaved={(no) => { setArrange(null); load().then(() => setOpenNo(no)); }} />}
      {newProg && <NewProgramModal onClose={() => setNewProg(false)} onSaved={(key) => { setNewProg(false); load(); setProgSel(key); }} />}
      {selectedVideo && <VideoViewer videoUrl={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function ProgramsTab({ programs, prog, setProgSel, sessions, people, idx, stateOf, today, onOpen, onArrange, onNew }) {
  const mine = sessions.filter((s) => s.program === prog.key);
  const need = prog.mandatory ? people.filter((e) => appliesTo(prog.key, e.section) && (!e.hire_date || e.hire_date <= today)).map((e) => ({ e, ...stateOf(prog, e) })).filter((c) => c.state !== "ok") : [];
  const trained = (key) => new Set(sessions.filter((s) => s.program === key && s.status === "done").flatMap((s) => s.attendees.filter((a) => a.result === "pass").map((a) => a.employee_no))).size;
  return (
    <div className="flex gap-3 items-start">
      <div className="w-72 shrink-0 rounded-xl border border-slate-200 bg-white p-2 space-y-1 sticky top-0">
        <div className="px-1 pb-1 text-[10px] font-black uppercase tracking-wide text-slate-400">Training programs</div>
        {programs.map((p) => (
          <button key={p.key} onClick={() => setProgSel(p.key)} className={`w-full text-left rounded-lg px-2 py-1.5 border ${p.key === prog.key ? "border-indigo-300 bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}>
            <div className="flex items-center gap-1.5"><span className="text-sm font-bold text-slate-800 truncate">{p.en}</span>{p.mandatory && <span className="ml-auto text-[9px] font-black uppercase text-rose-600">Must</span>}</div>
            <div className="text-[11px] text-slate-500 truncate">{p.km}</div>
            <div className="flex items-center gap-1.5 mt-0.5"><span className={`text-[9px] font-bold px-1.5 rounded border ${catCls(p.category)}`}>{p.category}</span><span className="text-[10px] text-slate-400">{trained(p.key)} trained</span></div>
          </button>
        ))}
        <button onClick={onNew} className="w-full mt-1 flex items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-50"><Plus size={13} /> New program</button>
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-start gap-3">
          <div className="min-w-0">
            <div className="text-lg font-black text-slate-800">{prog.en} <span className={`align-middle text-[10px] font-bold px-1.5 py-0.5 rounded border ${catCls(prog.category)}`}>{prog.category}</span></div>
            <div className="text-sm text-slate-600">{prog.km}{prog.zh ? ` · ${prog.zh}` : ""}</div>
            <div className="text-xs text-slate-400 mt-1">{prog.hours} h · {prog.refresh_months ? `refresh every ${prog.refresh_months} months` : "once"} · {prog.mandatory ? "mandatory" : "optional"} · trainer: {prog.trainer}</div>
          </div>
          <button onClick={() => onArrange(prog.key)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> Arrange this</button>
        </div>
        <Card title="Sessions" sub={`${mine.length} sessions · click one for who attended`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-slate-400"><tr>{["No", "Date", "Time", "Place", "Trainer", "Invited", "Attended", "Passed", "Status"].map((h) => <th key={h} className="text-left font-bold px-2 py-1.5">{h}</th>)}</tr></thead>
              <tbody>
                {mine.map((s) => {
                  const came = s.attendees.filter((a) => a.attended).length; const passed = s.attendees.filter((a) => a.result === "pass").length;
                  return (
                    <tr key={s.no} onClick={() => onOpen(s.no)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
                      <td className="px-2 py-1.5 font-mono text-slate-500">{s.no}</td><td className="px-2 py-1.5 font-bold">{fmt(s.date)}</td><td className="px-2 py-1.5">{s.start}–{s.end}</td>
                      <td className="px-2 py-1.5">{s.place}</td><td className="px-2 py-1.5">{s.trainer}</td><td className="px-2 py-1.5">{s.attendees.length}</td>
                      <td className="px-2 py-1.5">{s.status === "done" ? came : "—"}</td><td className="px-2 py-1.5">{s.status === "done" ? passed : "—"}</td>
                      <td className="px-2 py-1.5"><span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${STATUS[s.status]}`}>{s.status}</span></td>
                    </tr>
                  );
                })}
                {!mine.length && <tr><td colSpan={9} className="px-2 py-6 text-center text-slate-400">No sessions yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
        {prog.mandatory && (
          <Card title="Still needs this training" sub={`${need.length} people`}>
            {need.length ? (
              <>
                <div className="flex flex-wrap gap-1.5 max-h-[220px] overflow-y-auto">
                  {need.map((c) => {
                    const nxt = idx.next.get(`${prog.key}|${c.e.no}`);
                    return <span key={c.e.no} className={`text-[11px] px-2 py-0.5 rounded-full border ${STATE[c.state].cls}`} title={`${STATE[c.state].label}${nxt ? ` · invited ${fmt(nxt.date)}` : ""}`}>{c.e.name_en} · {c.e.section}{nxt ? " ✉" : ""}</span>;
                  })}
                </div>
                <div className="text-[10px] text-slate-400 mt-1.5">✉ = already invited to a planned session.</div>
                <button onClick={() => onArrange(prog.key, need.filter((c) => !idx.next.get(`${prog.key}|${c.e.no}`)).map((c) => c.e.no))} className="mt-2 text-xs font-bold text-indigo-700 hover:underline">→ arrange a make-up session for those not yet invited</button>
              </>
            ) : <div className="text-xs text-slate-400">Everyone is up to date.</div>}
          </Card>
        )}
      </div>
    </div>
  );
}

function CalendarTab({ month, setMonth, today, sessions, P, onOpen, onArrangeDay }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const shift = (n) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); };
  const byDay = new Map();
  sessions.filter((s) => s.date.slice(0, 7) === month).forEach((s) => byDay.set(s.date, [...(byDay.get(s.date) || []), s]));
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={() => shift(-1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"><ChevronLeft size={16} /></button>
        <div className="text-base font-black text-slate-800 w-44 text-center">{first.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</div>
        <button onClick={() => shift(1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"><ChevronRight size={16} /></button>
        <button onClick={() => setMonth(today.slice(0, 7))} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50">Today</button>
        <div className="ml-auto flex flex-wrap gap-1">{Object.keys(CAT).map((c) => <span key={c} className={`text-[10px] font-bold px-1.5 rounded border ${catCls(c)}`}>{c}</span>)}</div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-[10px] font-bold uppercase text-slate-400 mb-1">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="px-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => d ? (
          <div key={d} className={`min-h-[92px] rounded-lg border p-1 ${d === today ? "border-indigo-400 bg-indigo-50/40" : "border-slate-100"} group`}>
            <div className="flex items-center"><span className={`text-xs font-bold ${d === today ? "text-indigo-700" : "text-slate-500"}`}>{Number(d.slice(8))}</span>
              {d >= today && <button onClick={() => onArrangeDay(d)} className="ml-auto opacity-0 group-hover:opacity-100 text-slate-400 hover:text-indigo-600" title="Arrange training on this day"><Plus size={12} /></button>}</div>
            <div className="space-y-0.5 mt-0.5">
              {(byDay.get(d) || []).map((s) => (
                <button key={s.no} onClick={() => onOpen(s.no)} className={`w-full text-left text-[10px] leading-tight px-1 py-0.5 rounded border truncate ${catCls(P[s.program]?.category)} ${s.status === "cancelled" ? "line-through opacity-60" : ""}`} title={`${P[s.program]?.en} · ${s.start}–${s.end} · ${s.attendees.length} people`}>
                  {s.start} {P[s.program]?.en}
                </button>
              ))}
            </div>
          </div>
        ) : <div key={`x${i}`} />)}
      </div>
    </div>
  );
}

function PeopleTab({ people, q, setQ, sel, setSel, programs, idx, stateOf, P, today, onOpen }) {
  const s = q.trim().toLowerCase();
  const list = people.filter((p) => !s || [p.name_en, p.name_kh, p.no, p.section, p.line].some((x) => String(x || "").toLowerCase().includes(s)));
  const person = people.find((p) => p.no === sel) || null;
  const gaps = (e) => programs.filter((p) => p.mandatory && appliesTo(p.key, e.section)).filter((p) => ["missing", "expired"].includes(stateOf(p, e).state)).length;
  return (
    <div className="flex gap-3 items-start">
      <div className="w-72 shrink-0 rounded-xl border border-slate-200 bg-white p-2 sticky top-0">
        <div className="relative mb-1.5"><Search size={14} className="absolute left-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, no, department…" className="w-full rounded-lg border border-slate-200 pl-7 pr-2 py-1.5 text-xs" /></div>
        <div className="max-h-[calc(100vh-260px)] overflow-y-auto space-y-0.5">
          {list.map((p) => { const g = gaps(p); return (
            <button key={p.no} onClick={() => setSel(p.no)} className={`w-full text-left rounded-lg px-2 py-1 border ${p.no === sel ? "border-indigo-300 bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}>
              <div className="flex items-center gap-1.5"><span className="text-xs font-bold text-slate-800 truncate">{p.name_en}</span>{g > 0 && <span className="ml-auto text-[9px] font-black text-rose-600">{g} gap{g > 1 ? "s" : ""}</span>}</div>
              <div className="text-[10px] text-slate-400 truncate">{p.no} · {p.section}{p.line ? ` · ${p.line}` : ""}</div>
            </button>
          ); })}
          {!list.length && <div className="text-xs text-slate-400 p-2">Nobody matches.</div>}
        </div>
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        {!person && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">Pick a person on the left to see their training record.</div>}
        {person && <PersonTraining person={person} programs={programs} idx={idx} stateOf={stateOf} P={P} today={today} onOpen={onOpen} />}
      </div>
    </div>
  );
}

/** One person's training record: mandatory status today + full history. Also used by HR Calendar → My training. */
export function PersonTraining({ person, programs, idx, stateOf, P, today, onOpen, noPrint }) {
  const rec = [...(idx.byEmp.get(person.no) || [])].sort((a, b) => b.s.date.localeCompare(a.s.date));
  return (
    <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black">{(person.name_en || "?").slice(0, 1)}</div>
              <div className="min-w-0"><div className="text-lg font-black text-slate-800">{person.name_kh} · {person.name_en}</div><div className="text-xs text-slate-500">{person.no} · {person.section}{person.line ? ` · ${person.line}` : ""}{person.position || person.skill_grade ? ` · ${person.position || person.skill_grade}` : ""} · joined {fmt(person.hire_date)}</div></div>
              {!noPrint && <button onClick={() => window.print()} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 hover:bg-slate-50"><Printer size={14} /> Print</button>}
            </div>
            <Card title="Mandatory training" sub="status today">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {programs.filter((p) => p.mandatory && appliesTo(p.key, person.section)).map((p) => {
                  const st = stateOf(p, person); const nxt = idx.next.get(`${p.key}|${person.no}`);
                  return (
                    <div key={p.key} className={`rounded-lg border px-2 py-1.5 ${STATE[st.state].cls}`}>
                      <div className="text-xs font-black">{p.en}</div>
                      <div className="text-[11px]">{st.newJoiner ? "New joiner — train within 30 days" : STATE[st.state].label}{st.last ? ` · passed ${fmt(st.last.date)}` : ""}{st.last?.expires ? ` · until ${fmt(st.last.expires)}` : ""}</div>
                      {nxt && <div className="text-[10px] font-bold">✉ invited {fmt(nxt.date)}</div>}
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card title="Training history" sub={`${rec.length} sessions`}>
              <table className="w-full text-xs">
                <thead className="text-[10px] uppercase text-slate-400"><tr>{["Date", "Program", "Hours", "Attended", "Result", "Score", "Certificate", "Valid until"].map((h) => <th key={h} className="text-left font-bold px-2 py-1.5">{h}</th>)}</tr></thead>
                <tbody>
                  {rec.map(({ s: ss, a }) => (
                    <tr key={ss.no} onClick={() => onOpen && onOpen(ss.no)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
                      <td className="px-2 py-1.5 font-bold">{fmt(ss.date)}</td><td className="px-2 py-1.5">{P[ss.program]?.en}</td><td className="px-2 py-1.5">{P[ss.program]?.hours}</td>
                      <td className="px-2 py-1.5">{ss.status === "planned" ? <span className="text-sky-600 font-bold">invited</span> : ss.status === "cancelled" ? "cancelled" : a.attended ? "yes" : <span className="text-rose-600 font-bold">absent</span>}</td>
                      <td className="px-2 py-1.5">{a.result === "pass" ? <span className="text-emerald-700 font-bold">pass</span> : a.result === "fail" ? <span className="text-rose-600 font-bold">fail</span> : "—"}</td>
                      <td className="px-2 py-1.5">{a.score ?? "—"}</td><td className="px-2 py-1.5 font-mono text-[10px]">{a.cert_no || "—"}</td>
                      <td className="px-2 py-1.5">{a.expires ? <span className={a.expires < today ? "text-rose-600 font-bold" : ""}>{fmt(a.expires)}</span> : a.cert_no ? "no expiry" : "—"}</td>
                    </tr>
                  ))}
                  {!rec.length && <tr><td colSpan={8} className="px-2 py-6 text-center text-slate-400">No training yet.</td></tr>}
                </tbody>
              </table>
            </Card>
    </div>
  );
}

function SessionModal({ s, P, today, onClose, onSaved }) {
  const prog = P[s.program] || {};
  const [rows, setRows] = useState(() => s.attendees.map((a) => ({ ...a })));
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setRows(s.attendees.map((a) => ({ ...a }))); }, [s]);
  const editable = s.status === "planned" && s.date <= today;
  const set = (no, patch) => setRows((rs) => rs.map((r) => (r.employee_no === no ? { ...r, ...patch } : r)));
  const qq = q.trim().toLowerCase();
  const shown = rows.filter((r) => !qq || [r.name_en, r.name_kh, r.employee_no, r.section, r.line].some((x) => String(x || "").toLowerCase().includes(qq)));
  const send = async (body) => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/hr-training", json("PATCH", { no: s.no, ...body })).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Could not save.");
      await onSaved(); setMsg("Saved.");
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  const payload = () => rows.map((r) => ({ employee_no: r.employee_no, attended: r.attended, result: r.result, score: r.score }));
  const came = rows.filter((r) => r.attended).length; const passed = rows.filter((r) => r.result === "pass").length;
  return (
    <Modal wide title={`${prog.en || s.program} · ${s.no}`} sub={`${fmt(s.date)} · ${s.start}–${s.end} · ${s.place} · ${s.trainer} · ${rows.length} invited${s.status === "done" ? ` · ${came} attended · ${passed} passed` : ""}`} onClose={onClose}>
      <div className="px-4 py-2 border-b border-slate-100 flex flex-wrap items-center gap-2">
        <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${STATUS[s.status]}`}>{s.status}</span>
        {s.status === "planned" && s.date > today && <span className="text-[11px] text-slate-500">Attendance opens on the day.</span>}
        <div className="relative"><Search size={13} className="absolute left-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person" className="rounded-lg border border-slate-200 pl-7 pr-2 py-1 text-xs w-44" /></div>
        <div className="ml-auto flex flex-wrap gap-2">
          {editable && <button onClick={() => setRows((rs) => rs.map((r) => ({ ...r, attended: true, result: r.result || "pass" })))} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50">Mark all attended</button>}
          {editable && <button disabled={busy} onClick={() => send({ attendees: payload() })} className="px-2.5 py-1 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50">Save</button>}
          {editable && <button disabled={busy} onClick={() => send({ attendees: payload(), status: "done" })} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"><Check size={12} className="inline -mt-0.5" /> Close session · issue certificates</button>}
          {s.status === "planned" && <button disabled={busy} onClick={() => window.confirm("Cancel this session?") && send({ status: "cancelled" })} className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50">Cancel session</button>}
          {s.status !== "planned" && <button disabled={busy} onClick={() => send({ status: "reopen" })} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50">Reopen</button>}
        </div>
      </div>
      {msg && <div className={`px-4 py-1.5 text-xs ${msg === "Saved." ? "text-emerald-700" : "text-rose-700"}`}>{msg}</div>}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase text-slate-400"><tr>{["Person", "Department", "Attended", "Result", "Score", "Certificate", "Valid until"].map((h) => <th key={h} className="text-left font-bold px-3 py-1.5">{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.employee_no} className="border-t border-slate-100">
                <td className="px-3 py-1.5"><div className="font-bold text-slate-800">{r.name_en}</div><div className="text-[10px] text-slate-400">{r.name_kh} · {r.employee_no}</div></td>
                <td className="px-3 py-1.5">{r.section}{r.line ? ` · ${r.line}` : ""}</td>
                <td className="px-3 py-1.5">{editable ? (
                  <div className="flex gap-1">{[[true, "Yes"], [false, "No"]].map(([v, l]) => <button key={l} onClick={() => set(r.employee_no, { attended: v, result: v ? r.result || "pass" : null, score: v ? r.score : null })} className={`px-2 py-0.5 rounded border text-[11px] font-bold ${r.attended === v ? (v ? "bg-emerald-600 text-white border-emerald-600" : "bg-rose-600 text-white border-rose-600") : "border-slate-200 text-slate-500"}`}>{l}</button>)}</div>
                ) : s.status === "planned" ? <span className="text-sky-600 font-bold">invited</span> : r.attended ? "yes" : <span className="text-rose-600 font-bold">absent</span>}</td>
                <td className="px-3 py-1.5">{editable && r.attended ? (
                  <select value={r.result || "pass"} onChange={(e) => set(r.employee_no, { result: e.target.value })} className="rounded border border-slate-200 px-1 py-0.5 text-[11px]"><option value="pass">pass</option><option value="fail">fail</option></select>
                ) : r.result || "—"}</td>
                <td className="px-3 py-1.5">{editable && r.attended ? <input type="number" min={0} max={100} value={r.score ?? ""} onChange={(e) => set(r.employee_no, { score: e.target.value === "" ? null : Number(e.target.value) })} className="w-14 rounded border border-slate-200 px-1 py-0.5 text-[11px]" /> : r.score ?? "—"}</td>
                <td className="px-3 py-1.5 font-mono text-[10px]">{r.cert_no || "—"}</td>
                <td className="px-3 py-1.5">{r.expires ? fmt(r.expires) : r.cert_no ? "no expiry" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

function ArrangeModal({ init, programs, people, stateOf, today, onClose, onSaved }) {
  const [program, setProgram] = useState(init.program);
  const prog = programs.find((p) => p.key === program) || programs[0];
  const [f, setF] = useState({ date: init.date || today, start: "08:00", end: "10:00", place: "Training room A", trainer: prog?.trainer || "", capacity: "" });
  const [depts, setDepts] = useState([]);
  const [onlyNeed, setOnlyNeed] = useState(!!prog?.mandatory);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (prog) setF((x) => ({ ...x, trainer: prog.trainer, end: `${String(Math.min(17, Number(x.start.slice(0, 2)) + Math.ceil(prog.hours))).padStart(2, "0")}:${x.start.slice(3)}` })); }, [program]); // eslint-disable-line react-hooks/exhaustive-deps
  const allDepts = useMemo(() => [...new Set(people.map((p) => p.section || "Other"))].sort(), [people]);
  const invited = useMemo(() => {
    if (init.emps && program === init.program) { const set = new Set(init.emps); return people.filter((p) => set.has(p.no)); }
    return people.filter((p) => (!depts.length || depts.includes(p.section || "Other")) && appliesTo(program, p.section) && (!onlyNeed || stateOf(prog, p).state !== "ok"));
  }, [init, program, people, depts, onlyNeed, prog, stateOf]);
  const submit = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/hr-training", json("POST", { action: "session", program, ...f, capacity: Number(f.capacity) || invited.length, employee_nos: invited.map((p) => p.no) })).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Could not arrange.");
      onSaved(r.session.no);
    } catch (e) { setMsg(e.message); setBusy(false); }
  };
  const inp = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm";
  return (
    <Modal title="Arrange training" sub="Plan a session and invite people · the materials stay in the Training module" onClose={onClose}>
      <div className="p-4 space-y-3 overflow-y-auto">
        <label className="block text-xs font-bold text-slate-500">Program
          <select value={program} onChange={(e) => setProgram(e.target.value)} className={inp}>{programs.map((p) => <option key={p.key} value={p.key}>{p.en} — {p.km}</option>)}</select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs font-bold text-slate-500">Date<input type="date" value={f.date} min={today} onChange={(e) => setF({ ...f, date: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Start<input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">End<input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inp} /></label>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs font-bold text-slate-500">Place<input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Trainer<input value={f.trainer} onChange={(e) => setF({ ...f, trainer: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Room takes<input type="number" min={1} value={f.capacity} placeholder={String(invited.length)} onChange={(e) => setF({ ...f, capacity: e.target.value })} className={inp} /></label>
        </div>
        {init.emps && program === init.program ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">Make-up session for the {init.emps.length} people who need it.</div>
        ) : (
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">Invite departments <span className="font-normal text-slate-400">(none picked = everyone)</span></div>
            <div className="flex flex-wrap gap-1">{allDepts.map((d) => <button key={d} onClick={() => setDepts((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))} className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${depts.includes(d) ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{d}</button>)}</div>
            {prog?.mandatory && <label className="mt-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={onlyNeed} onChange={(e) => setOnlyNeed(e.target.checked)} /> Only people who need it (not trained, expired or due in 30 days)</label>}
          </div>
        )}
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="text-xs font-black text-slate-700">{invited.length} people will be invited</div>
          <div className="text-[11px] text-slate-500 max-h-24 overflow-y-auto mt-1">{invited.slice(0, 80).map((p) => p.name_en).join(", ")}{invited.length > 80 ? ` … +${invited.length - 80}` : ""}</div>
        </div>
        {msg && <div className="text-xs text-rose-700">{msg}</div>}
      </div>
      <div className="px-4 py-3 border-t border-slate-100 flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button disabled={busy || !invited.length} onClick={submit} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"><CalendarDays size={14} className="inline -mt-0.5" /> Arrange &amp; invite</button>
      </div>
    </Modal>
  );
}

function NewProgramModal({ onClose, onSaved }) {
  const [f, setF] = useState({ en: "", km: "", zh: "", category: "Skills", mandatory: false, refresh_months: 0, hours: 2, trainer: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const inp = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm";
  const submit = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/hr-training", json("POST", { action: "program", ...f })).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Could not add.");
      onSaved(r.program.key);
    } catch (e) { setMsg(e.message); setBusy(false); }
  };
  return (
    <Modal title="New training program" sub="The program name here; its materials go in the Training module" onClose={onClose}>
      <div className="p-4 space-y-2 overflow-y-auto">
        <label className="block text-xs font-bold text-slate-500">ខ្មែរ<input value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} className={inp} /></label>
        <label className="block text-xs font-bold text-slate-500">English<input value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} className={inp} /></label>
        <label className="block text-xs font-bold text-slate-500">中文<input value={f.zh} onChange={(e) => setF({ ...f, zh: e.target.value })} className={inp} /></label>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs font-bold text-slate-500">Category<select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inp}>{Object.keys(CAT).map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-xs font-bold text-slate-500">Hours<input type="number" min={0.5} step={0.5} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Refresh (months, 0 = once)<input type="number" min={0} value={f.refresh_months} onChange={(e) => setF({ ...f, refresh_months: e.target.value })} className={inp} /></label>
        </div>
        <label className="block text-xs font-bold text-slate-500">Trainer<input value={f.trainer} onChange={(e) => setF({ ...f, trainer: e.target.value })} className={inp} /></label>
        <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={f.mandatory} onChange={(e) => setF({ ...f, mandatory: e.target.checked })} /> Mandatory for everyone</label>
        {msg && <div className="text-xs text-rose-700">{msg}</div>}
      </div>
      <div className="px-4 py-3 border-t border-slate-100 flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button disabled={busy || !f.en.trim()} onClick={submit} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50">Add program</button>
      </div>
    </Modal>
  );
}
