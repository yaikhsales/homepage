// CSR · Compliance › Audit Management as one flow on one set of records (Gamini 2026-12-23).
//   Audit Schedule          = WHEN      — AuditSchedule: year / month calendar and list; add, edit, delete, drag to another day, repeat.
//   Audit Program           = RESULT    — AuditPlan: one audit at a time, Planned → Prepare documents → Audit day → Findings →
//                                         Corrective actions → Closed, with owner, due dates, missing evidence and its CAPs.
//   Control Audit Document  = EVIDENCE  — AuditDocs.js; BlocksBar and UpcomingAudits here show which audit a missing document blocks.
// Every audit is one `audit_sched` record; a finding points to its audit with `audit_id`. All figures: auditReadiness.js.
import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, CheckCircle2, ChevronRight, ClipboardList, FolderOpen, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, X, AlertTriangle, Circle } from "lucide-react";
import { stdOf, FOLDER_ORDER, EXTRA_STDS, stdName, AUDIT_TYPES, SCHED_STATUS, REPEATS, RESULTS, STEPS, stepDue, projected, nextOccurrence, addMonths, addDays, daysTo, findingLate, auditTitle, PROBLEM } from "./auditReadiness";
import { Modal, Field, inputCls, fmt, range, AuditName } from "./auditUi";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPE_SHORT = { Internal: "Internal", "2nd-party customer": "Customer", "3rd-party certification": "Certification", Surveillance: "Surveillance", "Re-certification": "Re-cert" };
export const goTo = (f) => window.__compNav && window.__compNav(f);
export const openAudit = (r) => goTo(`audit-program?audit=${encodeURIComponent(r.id)}`);
export const openEvidence = (std, req) => goTo(`audit-documents?tab=readiness&audit=${encodeURIComponent(std)}${req ? `&req=${encodeURIComponent(req)}` : ""}`);
const missingOf = (r) => (r.rd ? r.rd.rows.filter((x) => PROBLEM[x.problem].group === "missing") : []);
const active = (r) => !r.projected && !["Done", "Closed", "Cancelled"].includes(r.st);
const soon = (r) => active(r) && r.st !== "Overdue" && r.days !== null && r.days <= 30;

// overdue red · due within 30 days amber · done green · confirmed sky · planned slate · repeat (not saved) dashed
const toneOf = (r) => r.projected ? "border border-dashed border-slate-300 bg-white text-slate-500"
  : r.st === "Overdue" ? "bg-rose-100 text-rose-800 ring-1 ring-rose-300"
  : r.st === "Done" || r.st === "Closed" ? "bg-emerald-50 text-emerald-700"
  : r.st === "Cancelled" ? "bg-slate-50 text-slate-400 line-through"
  : soon(r) ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
  : r.st === "Confirmed" ? "bg-sky-50 text-sky-800" : "bg-slate-100 text-slate-700";
const StPill = ({ r }) => {
  const c = { Overdue: "bg-rose-600 text-white", Done: "bg-emerald-600 text-white", Closed: "bg-emerald-100 text-emerald-800", Confirmed: "bg-sky-600 text-white", Repeat: "border border-dashed border-slate-300 text-slate-500" }[r.st] || "bg-slate-200 text-slate-700";
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black ${c}`}><span>{r.st === "Repeat" ? "Repeats" : r.st}</span></span>;
};
const When = ({ r }) => {
  if (!active(r) || r.days === null) return <span className="text-slate-300">—</span>;
  if (r.st === "Overdue") return <span className="whitespace-nowrap text-[12px] font-black text-rose-600"><span className="tabular-nums">{daysTo(r.end_date || r.date, r.today)}</span> <span>days late</span></span>;
  return <span className={`whitespace-nowrap text-[12px] font-black ${r.days <= 30 ? "text-amber-600" : "text-slate-500"}`}>{r.days <= 0 ? <span>today</span> : <><span>in</span> <span className="tabular-nums">{r.days}</span> <span>days</span></>}</span>;
};
const Ready = ({ r, onClick }) => (r.rd
  ? <button onClick={onClick} className="whitespace-nowrap text-left hover:underline"><b className="tabular-nums">{r.rd.pct}%</b> <span className="text-slate-500">·</span> <b className="tabular-nums text-rose-600">{r.rd.missing}</b> <span className="text-slate-500">missing</span></button>
  : <span className="text-[11px] text-slate-400">No document checklist</span>);
const Primary = ({ children, ...p }) => <button {...p} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[13px] font-black text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
const Ghost = ({ children, ...p }) => <button {...p} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{children}</button>;

// ───────────────────────────── add / edit / delete one audit ─────────────────────────────
const AuditEditor = ({ rec, R, t, api, onClose, onDelete }) => {
  const [f, setF] = useState(() => ({ std: "", type: "Internal", date: t, end_date: "", auditor: "", owner: "", status: "Planned", repeat: "none", notes: "", title: "", building: "All", ...rec }));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = !!rec?.id && !rec.projected;
  const a = R.audits.find((x) => x.k === f.std && x.total);
  const put = (k, v) => { setErr(""); setF((x) => (k === "date" && x.end_date ? { ...x, date: v, end_date: v ? addDays(v, Math.max(0, daysTo(x.date || v, x.end_date))) : "" } : { ...x, [k]: v })); };
  const stds = [...FOLDER_ORDER, ...Object.keys(EXTRA_STDS), ...R.audits.map((x) => x.k)].filter((x, i, l) => l.indexOf(x) === i);
  const save = async () => {
    if (!f.std) return setErr("Choose the standard.");
    if (!f.date) return setErr("Enter the start date.");
    if (f.end_date && f.end_date < f.date) return setErr("The end date is before the start date.");
    setBusy(true);
    const body = { std: f.std, type: f.type, date: f.date, end_date: f.end_date || f.date, auditor: f.auditor.trim(), owner: f.owner.trim(), status: f.status, repeat: f.repeat, notes: f.notes.trim(), title: String(f.title || "").trim(), building: f.building || "All" };
    if (saved) await api.update(rec.id, body); else await api.create("audit_sched", body, "Audit added to the schedule");
    setBusy(false); onClose();
  };
  return (
    <Modal title={saved ? "Edit audit" : "Add audit"} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Audit name (optional)"><input value={f.title} onChange={(e) => put("title", e.target.value)} placeholder="Fire safety pre-check" className={inputCls} /></Field></div>
        <Field label="Standard"><select value={f.std} onChange={(e) => put("std", e.target.value)} className={inputCls}><option value="">Choose…</option>{stds.map((k) => <option key={k} value={k}>{stdName(k)}{stdOf(k)?.full || EXTRA_STDS[k] ? ` — ${stdOf(k)?.full || EXTRA_STDS[k]}` : ""}</option>)}</select></Field>
        <Field label="Audit type"><select value={f.type} onChange={(e) => put("type", e.target.value)} className={inputCls}>{AUDIT_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
        <Field label="Start date"><input type="date" value={f.date} onChange={(e) => put("date", e.target.value)} className={inputCls} /></Field>
        <Field label="End date"><input type="date" value={f.end_date} min={f.date} onChange={(e) => put("end_date", e.target.value)} className={inputCls} /></Field>
        <Field label="Auditor / body"><input value={f.auditor} onChange={(e) => put("auditor", e.target.value)} placeholder="Auditor Firm 1" className={inputCls} /></Field>
        <Field label="Owner"><input value={f.owner} onChange={(e) => put("owner", e.target.value)} placeholder="Compliance team" className={inputCls} /></Field>
        <Field label="Status"><select value={f.status} onChange={(e) => put("status", e.target.value)} className={inputCls}>{SCHED_STATUS.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
        <Field label="Repeat"><select value={f.repeat} onChange={(e) => put("repeat", e.target.value)} className={inputCls}>{REPEATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Notes"><textarea rows={2} value={f.notes} onChange={(e) => put("notes", e.target.value)} className={inputCls} /></Field></div>
      </div>
      {a && <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-600"><span>Linked readiness</span> <b className="tabular-nums text-slate-900">{a.pct}%</b> · <b className="tabular-nums text-rose-600">{a.missing}</b> <span>missing evidence</span> · <b className="tabular-nums text-orange-600">{a.work}</b> <span>needs work</span></div>}
      {err && <p role="alert" className="mt-2 text-[12px] font-bold text-rose-600">{err}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {saved && <div className="mr-auto flex gap-2"><button onClick={() => { onClose(); openAudit(rec); }} className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-2 text-[13px] font-bold text-indigo-700 hover:bg-indigo-50"><ClipboardList size={14} /><span>Open in Audit Program</span></button>
          {onDelete && <button onClick={() => { onClose(); onDelete(rec); }} title="Delete" aria-label="Delete" className="rounded-lg border border-slate-200 px-2.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>}</div>}
        <Ghost onClick={onClose}>Cancel</Ghost>
        <Primary onClick={save} disabled={busy}>{busy ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle2 size={14} />}<span>Save audit</span></Primary>
      </div>
    </Modal>
  );
};
const DeleteAudit = ({ r, api, onClose }) => (
  <Modal title="Delete audit" onClose={onClose}>
    <p className="text-[13px] text-slate-600"><b><AuditName r={r} /></b> · {range(r)}</p>
    <p className="mt-1 text-[13px] text-slate-600">This removes it from the schedule and the audit program.</p>
    {r.finds?.length > 0 && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] font-semibold text-amber-800"><span className="tabular-nums">{r.finds.length}</span> <span>findings stay in Findings & CAP without an audit.</span></p>}
    <div className="mt-4 flex justify-end gap-2"><Ghost onClick={onClose}>Cancel</Ghost><button onClick={async () => { await api.remove(r.id); onClose(); }} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-black text-white"><Trash2 size={13} /><span>Delete</span></button></div>
  </Modal>
);

// ───────────────────────────── Audit Schedule (when) ─────────────────────────────
export const AuditSchedule = ({ R, t, api }) => {
  const [view, setView] = useState("year");
  // year view and list: a rolling 12 months starting at `from` (this month first), moved 12 months at a time
  const [from, setFrom] = useState(t.slice(0, 7) + "-01");
  const [ym, setYm] = useState(t.slice(0, 7) + "-01");
  const [fStd, setFStd] = useState("");
  const [fSt, setFSt] = useState("");
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [drag, setDrag] = useState(null); // { r, day }
  const [over, setOver] = useState("");
  const [resetting, setResetting] = useState(false);
  const sch = R.sch;
  const until = addMonths(from, 12);
  const win = (r) => String(r.date) >= from && String(r.date) < until;
  const label = (s) => `${MONTHS[+s.slice(5, 7) - 1].slice(0, 3)} ${s.slice(0, 4)}`;
  const winLabel = `${label(from)} – ${label(addMonths(from, 11))}`;
  const all = useMemo(() => [...sch.rows, ...projected(sch.rows, addMonths(from > ym ? from : ym, 13))].map((r) => ({ ...r, today: t })).sort((a, b) => String(a.date).localeCompare(String(b.date))), [sch.rows, from, ym, t]);
  const list = all.filter((r) => (!fStd || r.std === fStd) && (!fSt || r.st === fSt || (fSt === "Due30" && soon(r)) || (fSt === "Done" && r.st === "Closed")));
  // a chip shows every audit it counts, also the ones before the 12 months on screen
  const listRows = list.filter((r) => (fSt ? !r.projected : win(r)));
  const nx = sch.next;
  const stds = [...new Set(sch.rows.map((r) => r.std))];
  const plan = (r) => setForm(r.projected ? { ...r, id: undefined, projected: true, status: "Planned", notes: "" } : r);
  const reset = async () => { setResetting(true); try { await api.resetAudit(); api.toast("Demo data restored"); } catch { api.toast("Could not reset — try again"); } setResetting(false); };
  const move = (r, date) => { if (date && date !== r.date) api.update(r.id, { date, end_date: addDays(date, Math.max(0, daysTo(r.date, r.end_date || r.date))) }); };
  const dropOn = (key, dateFor) => ({
    onDragOver: (e) => { if (drag) { e.preventDefault(); if (over !== key) setOver(key); } },
    onDrop: (e) => { e.preventDefault(); if (drag) move(drag.r, dateFor(drag)); setDrag(null); setOver(""); },
  });
  // called as a function, not <Entry>: a re-render during a drag must keep the same DOM node or the drag stops
  const entry = ({ r, small, day }) => (
    <button key={r.id} onClick={() => plan(r)} draggable={active(r)} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", r.id); setDrag({ r, day: day || r.date }); }} onDragEnd={() => { setDrag(null); setOver(""); }}
      title={`${auditTitle(r)} · ${range(r)} · ${r.auditor || "—"}`} className={`flex w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-left ${small ? "text-[10px]" : "text-[11px]"} font-bold ${active(r) ? "cursor-grab" : ""} ${toneOf(r)}`}>
      {!small && <span className="tabular-nums">{+r.date.slice(8, 10)}</span>}<span className="truncate">{stdName(r.std)}</span><span className="truncate font-normal opacity-80">{TYPE_SHORT[r.type] || r.type}</span>
    </button>
  );
  const chip = (k, l, n, tone) => <button key={k} onClick={() => { const on = fSt !== k; setFSt(on ? k : ""); if (on) setView("list"); }} className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${fSt === k ? "ring-2 ring-indigo-400" : ""} ${tone}`}><b className="tabular-nums">{n}</b> <span>{l}</span></button>;
  const lead = (new Date(ym + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday first
  const dim = +addDays(addMonths(ym, 1), -1).slice(8);
  const cells = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => `${ym.slice(0, 8)}${String(i + 1).padStart(2, "0")}`)];
  const Arrows = ({ prev, next, children, a, b }) => <div className="inline-flex items-center gap-1"><button onClick={prev} className="rounded p-1 hover:bg-slate-100" aria-label={a}><ChevronRight size={16} className="rotate-180" /></button><b className="min-w-[9.5rem] text-center text-[14px] tabular-nums">{children}</b><button onClick={next} className="rounded p-1 hover:bg-slate-100" aria-label={b}><ChevronRight size={16} /></button></div>;
  return (
    <div className="space-y-3">
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))" }}>
        <div className="rounded-2xl bg-white p-4 text-slate-900">
          <div className="text-[13px] font-black text-indigo-700"><span>Next audit</span></div>
          {nx ? (
            <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-2">
              <div className="min-w-0">
                <div className="text-[20px] font-black leading-tight"><span>{stdName(nx.std)}</span> <span className="text-[14px] font-bold text-slate-500">{nx.type}</span></div>
                <div className="text-[13px] text-slate-600">{range(nx)} · {nx.auditor || "—"} · <span>owner</span> {nx.owner || "—"}</div>
              </div>
              <div className={`text-center ${nx.days <= 30 ? "text-amber-600" : "text-indigo-700"}`}><div className="text-[34px] font-black leading-none tabular-nums">{Math.max(0, nx.days)}</div><div className="text-[11px] font-bold"><span>days to go</span></div></div>
              {nx.rd && <div className="text-[12px] text-slate-600"><div><span>Readiness</span> <b className="tabular-nums text-slate-900">{nx.rd.pct}%</b></div><div><b className="tabular-nums text-rose-600">{nx.rd.missing}</b> <span>missing evidence</span></div></div>}
              <div className="ml-auto"><Primary onClick={() => openAudit(nx)}><ClipboardList size={14} /><span>Open audit</span></Primary></div>
            </div>
          ) : <p className="mt-1 text-[13px] text-slate-500">No audit planned yet — add one.</p>}
        </div>
        <div className="flex flex-wrap content-start gap-2 rounded-2xl bg-white p-4">
          {chip("Overdue", "overdue", sch.overdue.length, "bg-rose-50 text-rose-700")}
          {chip("Due30", "due within 30 days", sch.due30.length, "bg-amber-50 text-amber-700")}
          {chip("Confirmed", "confirmed", sch.rows.filter((r) => r.st === "Confirmed").length, "bg-sky-50 text-sky-700")}
          {chip("Planned", "planned", sch.rows.filter((r) => r.st === "Planned").length, "bg-slate-100 text-slate-700")}
          {chip("Done", "done", sch.done.length, "bg-emerald-50 text-emerald-700")}
          <div className="w-full text-[12px] text-slate-500"><span>All audits</span>: <b className="tabular-nums text-slate-800">{sch.rows.length}</b> · <span>Audits in</span> {winLabel}: <b className="tabular-nums text-slate-800">{sch.rows.filter(win).length}</b></div>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 text-slate-900">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
            {[["year", "Year"], ["month", "Month"], ["list", "List"]].map(([k, l]) => <button key={k} onClick={() => { setView(k); if (k !== "list") setFSt(""); }} className={`rounded-md px-3 py-1 text-[12px] font-bold ${view === k ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}>{l}</button>)}
          </div>
          {view === "month" ? <Arrows prev={() => setYm(addMonths(ym, -1))} next={() => setYm(addMonths(ym, 1))} a="Previous month" b="Next month"><span>{MONTHS[+ym.slice(5, 7) - 1]}</span> {ym.slice(0, 4)}</Arrows>
            : fSt ? null : <Arrows prev={() => setFrom(addMonths(from, -12))} next={() => setFrom(addMonths(from, 12))} a="Previous 12 months" b="Next 12 months">{winLabel}</Arrows>}
          <select value={fStd} onChange={(e) => setFStd(e.target.value)} aria-label="All standards" className="rounded-lg border border-slate-200 px-2 py-1 text-[12px]"><option value="">All standards</option>{stds.map((k) => <option key={k} value={k}>{stdName(k)}</option>)}</select>
          {fSt && <button onClick={() => setFSt("")} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600"><X size={11} /><span>Clear filter</span></button>}
          <div className="ml-auto flex gap-2">
            <button onClick={reset} disabled={resetting} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">{resetting ? <RefreshCw size={12} className="animate-spin" /> : <RotateCcw size={12} />}<span>Reset demo</span></button>
            <button onClick={() => setForm({})} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[12px] font-black text-white hover:bg-indigo-700"><Plus size={14} /><span>Add audit</span></button>
          </div>
        </div>

        {view === "year" && (
          <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))" }}>
            {Array.from({ length: 12 }, (_, j) => addMonths(from, j)).map((m) => {
              const key = m.slice(0, 7);
              const xs = list.filter((r) => String(r.date).startsWith(key));
              const months = (d) => (+key.slice(0, 4) - +d.slice(0, 4)) * 12 + (+key.slice(5) - +d.slice(5, 7));
              return (
                <div key={key} {...dropOn(key, ({ r }) => addMonths(r.date, months(r.date)))} className={`min-h-[6.5rem] rounded-xl border p-2 ${over === key ? "border-indigo-500 bg-indigo-50" : t.startsWith(key) ? "border-indigo-300 bg-indigo-50/40" : "border-slate-200"}`}>
                  <button onClick={() => { setYm(m); setView("month"); }} className="mb-1 flex w-full items-center text-[12px] font-black text-slate-700 hover:text-indigo-700"><span>{MONTHS[+key.slice(5) - 1]}</span> <span className="ml-1 font-bold text-slate-400 tabular-nums">{key.slice(0, 4)}</span><span className="ml-auto rounded-full bg-slate-100 px-1.5 text-[10px] tabular-nums text-slate-500">{xs.length}</span></button>
                  <div className="space-y-0.5">{xs.map((r) => entry({ r }))}{!xs.length && <div className="pt-2 text-center text-[11px] text-slate-300">—</div>}</div>
                </div>
              );
            })}
          </div>
        )}

        {view === "month" && (
          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-7 gap-px rounded-xl border border-slate-200 bg-slate-200">
              {WD.map((d) => <div key={d} className="bg-slate-50 py-1 text-center text-[11px] font-black text-slate-500"><span>{d}</span></div>)}
              {cells.map((ds, i) => (
                <div key={i} {...(ds ? dropOn(ds, ({ r, day }) => addDays(r.date, daysTo(day, ds))) : {})} className={`group min-h-[5.5rem] p-1 ${ds && over === ds ? "bg-indigo-50" : "bg-white"} ${ds === t ? "ring-2 ring-inset ring-indigo-400" : ""}`}>
                  {ds && <><div className="flex items-center"><span className={`text-[11px] font-bold tabular-nums ${ds === t ? "text-indigo-700" : "text-slate-400"}`}>{+ds.slice(8)}</span><button onClick={() => setForm({ date: ds })} title="Add audit" aria-label="Add audit" className="ml-auto rounded text-slate-300 hover:text-indigo-700"><Plus size={12} /></button></div>
                    <div className="space-y-0.5">{list.filter((r) => r.date <= ds && (r.end_date || r.date) >= ds).map((r) => entry({ r, small: true, day: ds }))}</div></>}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === "list" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12px]">
              <thead><tr className="border-b border-slate-200 text-left text-[11px] font-black text-slate-500">
                <th className="py-2 pr-2">Dates</th><th className="pr-2">Audit</th><th className="pr-2">Auditor / body</th><th className="pr-2">Owner</th><th className="pr-2">Status</th><th className="pr-2">When</th><th className="pr-2">Readiness</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {listRows.map((r) => (
                  <tr key={r.id} className={`border-b border-slate-100 ${r.st === "Overdue" ? "bg-rose-50/60" : soon(r) ? "bg-amber-50/60" : ""}`}>
                    <td className="whitespace-nowrap py-2 pr-2 font-semibold tabular-nums">{range(r)}</td>
                    <td className="pr-2"><b>{stdName(r.std)}</b> <span className="text-slate-500">{r.type}</span>{r.title && <div className="text-[11px] text-slate-500">{r.title}</div>}</td>
                    <td className="pr-2">{r.auditor || "—"}</td>
                    <td className="pr-2">{r.owner || "—"}</td>
                    <td className="pr-2"><StPill r={r} /></td>
                    <td className="pr-2"><When r={r} /></td>
                    <td className="pr-2">{r.projected || !active(r) ? <span className="text-slate-300">—</span> : <Ready r={r} onClick={() => openEvidence(r.std)} />}</td>
                    <td className="whitespace-nowrap text-right">
                      {r.projected ? <button onClick={() => plan(r)} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><span>Plan it</span></button> : <>
                        <button onClick={() => openAudit(r)} className="mr-1 rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"><span>Open</span></button>
                        <button onClick={() => setForm(r)} title="Edit" aria-label="Edit" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil size={14} /></button>
                        <button onClick={() => setDel(r)} title="Delete" aria-label="Delete" className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 size={14} /></button>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!listRows.length && <p className="py-6 text-center text-[13px] text-slate-400"><span>No audits in these 12 months for this filter.</span></p>}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
          <span className="rounded bg-rose-100 px-1.5 text-rose-800"><span>Overdue</span></span><span className="rounded bg-amber-100 px-1.5 text-amber-800"><span>Due within 30 days</span></span><span className="rounded bg-sky-50 px-1.5 text-sky-800"><span>Confirmed</span></span><span className="rounded bg-slate-100 px-1.5 text-slate-700"><span>Planned</span></span><span className="rounded bg-emerald-50 px-1.5 text-emerald-700"><span>Done</span></span><span className="rounded border border-dashed border-slate-300 px-1.5"><span>Repeats</span></span>
          <span className="ml-auto"><span>Click an audit to edit it, or drag it to another day or month</span></span>
        </div>
      </div>
      {form && <AuditEditor rec={form} R={R} t={t} api={api} onClose={() => setForm(null)} onDelete={setDel} />}
      {del && <DeleteAudit r={del} api={api} onClose={() => setDel(null)} />}
    </div>
  );
};

// ───────────────────────────── Audit Program (plan and result of each audit) ─────────────────────────────
const NEXT = { Open: "In progress", "In progress": "Awaiting verification", "Awaiting verification": "Closed" };
const NEXT_LABEL = { Open: "Start work", "In progress": "Ask for verification", "Awaiting verification": "Close finding" };
const F_TONE = { Open: "bg-rose-50 text-rose-700", "In progress": "bg-amber-50 text-amber-700", "Awaiting verification": "bg-violet-50 text-violet-700", Closed: "bg-emerald-50 text-emerald-700" };
const SEV = ["Zero tolerance", "Major", "Minor"];

const FindingForm = ({ r, items, t, api, onDone }) => {
  const blank = { finding: "", severity: "Minor", owner: r.owner || "", due: addDays(t, 30) };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState("");
  const put = (k) => (e) => { setErr(""); setF({ ...f, [k]: e.target.value }); };
  const save = async () => {
    if (!f.finding.trim()) return setErr("Write what the auditor found.");
    if (!f.due) return setErr("Enter the due date.");
    const n = Math.max(0, ...items.filter((x) => x.kind === "finding").map((x) => +(String(x.ref || "").match(/(\d+)$/) || [0, 0])[1])) + 1;
    await api.create("finding", { ...f, finding: f.finding.trim(), owner: f.owner.trim(), ref: `CAP-${String(n).padStart(2, "0")}`, status: "Open", evidence: "", audit_id: r.id, program: items.find((x) => x.kind === "program" && x.std === r.std)?.name || "" }, "Finding added");
    setF(blank); onDone && onDone();
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3"><Field label="What did the auditor find?"><textarea rows={2} value={f.finding} onChange={put("finding")} className={inputCls} /></Field></div>
        <Field label="Severity"><select value={f.severity} onChange={put("severity")} className={inputCls}>{SEV.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
        <Field label="Owner"><input value={f.owner} onChange={put("owner")} className={inputCls} /></Field>
        <Field label="Due date"><input type="date" value={f.due} onChange={put("due")} className={inputCls} /></Field>
      </div>
      {err && <p role="alert" className="mt-2 text-[12px] font-bold text-rose-600">{err}</p>}
      <div className="mt-3 flex justify-end"><Primary onClick={save}><Plus size={14} /><span>Add finding</span></Primary></div>
    </div>
  );
};
const FindingRow = ({ f, t, api }) => {
  const [note, setNote] = useState(f.evidence || "");
  const late = findingLate(f, t);
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1 basis-60"><div className="text-[13px] font-bold"><span className="tabular-nums">{f.ref}</span> · <span>{f.finding}</span></div>
          <div className="mt-0.5 text-[12px] text-slate-500"><span>{f.severity}</span> · {f.owner || "—"} · <span>Due</span> <span className={`tabular-nums ${late ? "font-bold text-rose-600" : ""}`}>{fmt(f.due)}</span>{late && <> · <b className="text-rose-600">Overdue</b></>}</div></div>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${F_TONE[f.status] || "bg-slate-100"}`}><span>{f.status}</span></span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {f.status === "Closed" ? <div className="text-[12px] text-slate-600"><span>Evidence</span>: <span>{f.evidence || "—"}</span></div> : <>
          <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Corrective action / evidence" placeholder="Corrective action / evidence" className={`${inputCls} min-w-[12rem] flex-1`} />
          {note.trim() !== (f.evidence || "") && <Ghost onClick={() => api.update(f.id, { evidence: note.trim() })}>Save note</Ghost>}
          <Primary onClick={() => api.update(f.id, { status: NEXT[f.status] || "Closed", evidence: note.trim() })}><CheckCircle2 size={14} /><span>{NEXT_LABEL[f.status] || "Close finding"}</span></Primary></>}
      </div>
    </div>
  );
};
const ResultForm = ({ r, sch, t, api, onDone }) => {
  const [f, setF] = useState({ result: r.result || "Pass", score: r.score || "", notes: r.notes || "" });
  const early = r.date > t;
  const save = async () => {
    onDone();
    await api.update(r.id, { status: "Done", result: f.result, score: f.score.trim(), notes: f.notes.trim() });
    const n = nextOccurrence(sch.rows, r);
    if (n) await api.create("audit_sched", n, "Result saved — the next audit is in the schedule");
  };
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Result"><select value={f.result} onChange={(e) => setF({ ...f, result: e.target.value })} className={inputCls}>{RESULTS.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
        <Field label="Score / grade"><input value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} placeholder="82%" className={inputCls} /></Field>
        <div className="sm:col-span-2"><Field label="Notes"><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={inputCls} /></Field></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3"><Primary onClick={save} disabled={early}><CheckCircle2 size={14} /><span>Save the result</span></Primary>
        {early && <span className="text-[12px] text-slate-500"><span>The result opens on the audit day</span>: <b>{fmt(r.date)}</b></span>}</div>
    </div>
  );
};

const AuditDetail = ({ r, R, items, t, api }) => {
  const [tab, setTab] = useState(null); // the step on screen; null = the step the audit is at
  const [form, setForm] = useState(false);
  const [del, setDel] = useState(false);
  const [adding, setAdding] = useState(false);
  const at = STEPS.findIndex(([k]) => k === r.step);
  const cur = tab || (r.step === "cancelled" ? "plan" : r.step);
  const miss = missingOf(r);
  const done = (i) => r.step === "closed" || i < at;
  return (
    <section className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-[18px] font-black leading-tight"><AuditName r={r} /></h2><StPill r={r} /><When r={r} /></div>
          <div className="mt-0.5 text-[13px] text-slate-600"><b>{stdName(r.std)}</b> · <span>{r.type}</span> · {range(r)} · {r.auditor || "—"} · <span>owner</span> {r.owner || "—"}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Ghost onClick={() => setForm(true)}><Pencil size={14} /><span>Edit</span></Ghost>
          {r.rd && <Ghost onClick={() => openEvidence(r.std)}><FolderOpen size={14} /><span>Evidence</span></Ghost>}
        </div>
      </div>

      <ol className="mt-4 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 9rem), 1fr))" }}>
        {STEPS.map(([k, l], i) => {
          const isAt = i === at && r.step !== "closed"; const due = stepDue(r, k); const late = isAt && due && due < t;
          return (
            <li key={k}><button onClick={() => { setTab(k); setAdding(false); }} aria-current={isAt ? "step" : undefined} className={`h-full w-full rounded-xl border p-2 text-left ${cur === k ? "ring-2 ring-indigo-400" : ""} ${done(i) ? "border-emerald-200 bg-emerald-50" : late ? "border-rose-300 bg-rose-50" : isAt ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
              <div className="flex items-center gap-1.5 text-[12px] font-black">{done(i) ? <CheckCircle2 size={14} className="shrink-0 text-emerald-600" /> : late ? <AlertTriangle size={14} className="shrink-0 text-rose-600" /> : <Circle size={14} className={`shrink-0 ${isAt ? "text-indigo-600" : "text-slate-300"}`} />}<span>{l}</span></div>
              <div className={`mt-0.5 text-[11px] ${late ? "font-bold text-rose-700" : "text-slate-500"}`}><span>by</span> <span className="tabular-nums">{fmt(due)}</span></div>
            </button></li>
          );
        })}
      </ol>

      <div className="mt-4 text-[13px]">
        {cur === "plan" && <div className="space-y-3">
          <p className="text-slate-600">{r.notes ? <span>{r.notes}</span> : <span>No notes yet.</span>}</p>
          {r.step === "plan" && <Primary onClick={() => { setTab(null); api.update(r.id, { status: "Confirmed" }); }}><CheckCircle2 size={14} /><span>Confirm the date and start preparing</span></Primary>}
          {r.step === "cancelled" && <Ghost onClick={() => api.update(r.id, { status: "Planned" })}>Plan it again</Ghost>}
        </div>}
        {cur === "prepare" && (r.rd ? <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><span><span>Readiness</span> <b className="tabular-nums">{r.rd.pct}%</b></span><span><b className="tabular-nums text-rose-600">{r.rd.missing}</b> <span>missing evidence</span></span><span><b className="tabular-nums text-orange-600">{r.rd.work}</b> <span>needs work</span></span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${r.rd.pct}%` }} /></div>
          {miss.length ? <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">{miss.map((x) => <li key={x.id} className="flex items-center gap-3 px-3 py-2"><b className="w-12 shrink-0 font-mono text-[12px]">{x.clause}</b><span className="min-w-0 flex-1">{x.question}</span><button onClick={() => openEvidence(r.std, x.id)} className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-[12px] font-bold text-indigo-700 hover:bg-indigo-100"><span>Add document</span></button></li>)}</ul>
            : <p className="rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800">Every requirement has a document.</p>}
        </div> : <p className="text-slate-600">This standard has no document checklist yet. Add its requirements in Control Audit Document › Audit readiness › Add Audit.</p>)}
        {cur === "audit" && (r.st === "Done" || r.st === "Closed" ? <div className="space-y-1"><div><span>Result</span>: <b>{r.result || "—"}</b> · <span>Score / grade</span>: <b>{r.score || "—"}</b></div>{r.notes && <p className="text-slate-600">{r.notes}</p>}</div> : <ResultForm key={r.id} r={r} sch={R.sch} t={t} api={api} onDone={() => setTab(null)} />)}
        {(cur === "findings" || cur === "capa") && <div className="space-y-3">
          {at < 3 ? <p className="text-slate-600">Save the audit result first, then record what the auditor found.</p> : <>
            {r.finds.map((f) => <FindingRow key={f.id + f.status} f={f} t={t} api={api} />)}
            {!r.finds.length && r.no_findings && <p className="rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800">No findings in this audit.</p>}
            {(adding || (cur === "findings" && r.step === "findings")) && <FindingForm r={r} items={items} t={t} api={api} onDone={() => { setAdding(false); setTab(null); }} />}
            {r.step !== "closed" && <div className="flex flex-wrap gap-2">
              {!adding && r.step === "capa" && <Ghost onClick={() => setAdding(true)}><Plus size={14} /><span>Add finding</span></Ghost>}
              {r.step === "findings" && <Ghost onClick={() => { setTab(null); api.update(r.id, { no_findings: true }); }}>No findings</Ghost>}
              {r.step === "capa" && !adding && (r.openF.length ? <span className="self-center text-[12px] text-slate-500"><span>Corrective actions still open</span>: <b className="tabular-nums">{r.openF.length}</b></span> : <Primary onClick={() => { setTab(null); api.update(r.id, { status: "Closed" }); }}><CheckCircle2 size={14} /><span>Close the audit</span></Primary>)}
            </div>}
          </>}
        </div>}
        {cur === "closed" && (r.step === "closed" ? <div className="space-y-3"><p className="rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800"><span>Audit closed</span> · <span>Result</span>: <span>{r.result || "—"}</span> · <span>Findings closed</span>: <span className="tabular-nums">{r.finds.length}</span></p><Ghost onClick={() => api.update(r.id, { status: "Done" })}>Reopen</Ghost></div>
          : <p className="text-slate-600">An audit closes when its result is saved and every corrective action is closed.</p>)}
      </div>
      {form && <AuditEditor rec={r} R={R} t={t} api={api} onClose={() => setForm(false)} onDelete={() => setDel(true)} />}
      {del && <DeleteAudit r={r} api={api} onClose={() => setDel(false)} />}
    </section>
  );
};

/** The list of audits on the left, the chosen one with its steps on the right. The choice sits in ?audit= so it can be linked. */
export const AuditPlan = ({ R, items, t, api }) => {
  const [sp, setSp] = useSearchParams();
  const [show, setShow] = useState("active");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const rows = useMemo(() => R.sch.rows.map((r) => ({ ...r, today: t })), [R.sch.rows, t]);
  const isActive = (r) => r.st !== "Closed" && r.st !== "Cancelled";
  const wanted = sp.get("audit");
  const sel = rows.find((r) => r.id === wanted) || rows.find((r) => r.id === R.sch.next?.id) || rows[0];
  const detail = useRef(null);
  // when the detail sits under the list (phone, or the PA panel open) it is brought into view
  const pick = (id) => { const n = new URLSearchParams(sp); n.set("audit", id); setSp(n, { replace: true }); setTimeout(() => { const el = detail.current; if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); };
  const s = q.trim().toLowerCase();
  const list = rows.filter((r) => (show === "all" || (show === "active" ? isActive(r) : !isActive(r)) || r.id === wanted) && (!s || `${auditTitle(r)} ${stdName(r.std)} ${r.type} ${r.auditor} ${r.owner} ${r.brand || ""}`.toLowerCase().includes(s)));
  const n = rows.filter(isActive).length;
  return (
    <div className="flex flex-wrap items-start gap-3">{/* widths follow the space left, also when the PA panel is open */}
      <section style={{ flex: "1 1 18rem" }} className="min-w-0 rounded-2xl bg-white p-3 text-slate-900 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {[["active", "Open", n], ["closed", "Closed", rows.length - n], ["all", "All", rows.length]].map(([k, l, c]) => <button key={k} onClick={() => setShow(k)} className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${show === k ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}><span>{l}</span> <span className="tabular-nums">{c}</span></button>)}
          <button onClick={() => setForm({})} title="Add audit" aria-label="Add audit" className="ml-auto rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-700"><Plus size={15} /></button>
        </div>
        <label className="relative mt-2 block"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className={`${inputCls} pl-8`} /></label>
        <div className="mt-2 max-h-64 space-y-1 overflow-y-auto lg:max-h-[38rem]">
          {list.map((r) => (
            <button key={r.id} onClick={() => pick(r.id)} aria-pressed={sel?.id === r.id} className={`block w-full rounded-lg border px-2.5 py-2 text-left ${sel?.id === r.id ? "border-indigo-300 bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}>
              <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-[13px] font-bold"><AuditName r={r} /></span><When r={r} /></div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500"><span className="tabular-nums">{fmt(r.date)}</span><span className={`rounded px-1.5 font-bold ${r.st === "Overdue" ? "bg-rose-100 text-rose-800" : r.step === "closed" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}><span>{r.step === "cancelled" ? "Cancelled" : STEPS.find(([k]) => k === r.step)[1]}</span></span>{r.openF.length > 0 && <span className="font-bold text-amber-700"><span className="tabular-nums">{r.openF.length}</span> <span>open CAP</span></span>}</div>
            </button>
          ))}
          {!list.length && <p className="py-4 text-center text-[13px] text-slate-400">No records match.</p>}
        </div>
      </section>
      {sel ? <div ref={detail} style={{ flex: "4 1 32rem" }} className="min-w-0 max-w-full scroll-mt-20"><AuditDetail key={sel.id} r={sel} R={R} items={items} t={t} api={api} /></div> : <section className="rounded-2xl bg-white p-6 text-slate-500">No audit planned yet — add one.</section>}
      {form && <AuditEditor rec={form} R={R} t={t} api={api} onClose={() => setForm(null)} />}
    </div>
  );
};

// ───────────────────────────── Control Audit Document: which audit the evidence is for ─────────────────────────────
/** One line above the evidence of a standard: the audit it is needed for and how many missing documents block it. */
export const BlocksBar = ({ R, std }) => {
  const a = R.audits.find((x) => x.k === std); const r = a?.next || R.sch.overdue.find((x) => x.std === std);
  if (!a) return null;
  if (!r) return <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[13px] text-slate-600"><b className="text-slate-900">{stdName(std)}</b><span>No audit is planned for this standard.</span><button onClick={() => goTo("audit-schedule")} className="font-bold text-indigo-700 hover:underline"><span>Audit Schedule</span></button></div>;
  const late = r.st === "Overdue";
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-2.5 text-[13px] ${late ? "bg-rose-50 text-rose-900" : a.missing && r.days <= 30 ? "bg-amber-50 text-amber-900" : "bg-white text-slate-700"}`}>
      <CalendarDays size={16} className="shrink-0" />
      <span><span>Needed for</span> <b><AuditName r={r} /></b> · <b className="tabular-nums">{range(r)}</b>{late ? <> · <b>Overdue</b></> : <> · <b className="tabular-nums">{Math.max(0, r.days)}</b> <span>days to go</span></>}</span>
      {a.missing > 0 ? <span className="font-bold"><span className="tabular-nums">{a.missing}</span> <span>missing documents block this audit</span></span> : <span className="font-bold text-emerald-700">No missing document</span>}
      <button onClick={() => openAudit(r)} className="ml-auto font-bold text-indigo-700 hover:underline"><span>Open audit</span></button>
    </div>
  );
};
/** Tab "Upcoming audits": every audit still to come (overdue first) with the documents that block it. */
export const UpcomingAudits = ({ R, onOpen }) => {
  const rows = [...R.sch.overdue, ...R.sch.upcoming];
  const [open, setOpen] = useState({});
  if (!rows.length) return <div className="rounded-2xl bg-white p-6 text-[13px] text-slate-500">No audit planned yet — add one.</div>;
  return (
    <div className="grid items-start gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))" }}>
      {rows.map((r) => { const miss = missingOf(r); const all = open[r.id]; return (
        <section key={r.id} className={`rounded-2xl border-l-4 bg-white p-4 text-slate-900 ${r.st === "Overdue" ? "border-rose-500" : r.days <= 30 ? "border-amber-400" : "border-slate-200"}`}>
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1 basis-52"><div className="text-[15px] font-black"><AuditName r={r} /></div><div className="text-[12px] text-slate-500"><b>{stdName(r.std)}</b> · {range(r)} · {r.owner || "—"}</div></div>
            {r.st === "Overdue" ? <StPill r={r} /> : <span className={`text-[13px] font-black ${r.days <= 30 ? "text-amber-600" : "text-slate-500"}`}><span className="tabular-nums">{Math.max(0, r.days)}</span> <span>days to go</span></span>}
            <button onClick={() => openAudit(r)} className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[12px] font-bold text-indigo-700 hover:bg-indigo-100"><span>Open audit</span></button>
          </div>
          {!r.rd ? <p className="mt-2 text-[12px] text-slate-500">No document checklist</p> : !miss.length ? <p className="mt-2 text-[12px] font-bold text-emerald-700">No missing document</p> : <>
            <p className="mt-2 text-[12px] font-bold text-rose-700"><span className="tabular-nums">{miss.length}</span> <span>missing documents block this audit</span></p>
            <ul className="mt-1">{(all ? miss : miss.slice(0, 3)).map((x) => <li key={x.id}><button onClick={() => onOpen(x)} className="flex w-full items-baseline gap-2 rounded px-1 py-1 text-left text-[13px] hover:bg-slate-50"><b className="w-12 shrink-0 font-mono text-[12px]">{x.clause}</b><span className="min-w-0 flex-1">{x.question}</span><ChevronRight size={14} className="shrink-0 self-center text-slate-400" /></button></li>)}</ul>
            {miss.length > 3 && <button onClick={() => setOpen({ ...open, [r.id]: !all })} className="mt-1 text-[12px] font-bold text-indigo-700 hover:underline">{all ? "Show less" : "Show all"}</button>}
          </>}
        </section>
      ); })}
    </div>
  );
};
