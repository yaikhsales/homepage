// CSR · DO — Compliance › Audit Management (Gamini 2026-12-29): audit preparation, evidence readiness, compliance gaps and
// audit communication. It reads the same documents as Document Management (DocManagement.js); every figure is worked out
// from the records by auditReadiness.js, so a mapping, a review, a new version, an expiry or "Not applicable" shows at once.
//   Audit readiness   /audits/:auditId   (a standard, or the id of a scheduled audit)
//   Communication     /audits?tab=messages
//   Upcoming audits   /audit-schedule    calendar, list, add / edit / reschedule, and what blocks each audit (AuditFlow.js)
//   Results & findings /audit-program    result, findings and corrective actions (Compliance.js, AuditFlow.js)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus, Download, FileUp, Pencil, RotateCcw, Sparkles, Search, ChevronRight, Paperclip, X, Wand2, CheckCircle2, AlertTriangle, CalendarClock, MessageSquare, Send, Gauge,
  FileWarning, Wrench, MoreHorizontal, ClipboardList, CalendarDays, History, Activity, ListChecks, HelpCircle, WifiOff, RefreshCw, AtSign, Upload,
} from "lucide-react";
import { PROBLEMS, PROBLEM, priorityActions, headOf, stdName, pctTone } from "./auditReadiness";
import { fmt, range } from "./auditUi";
import { goTo, openAudit, openEvidence, openDoc } from "./AuditFlow";
import { Bar3, ProblemChip, Countdown, SchemeNote, CheckChip, ReqDrawer, FixWizard, AICheck, AuditForm, uploadOne } from "./AuditDocs";
import { OK_EXT, MAXB } from "./docReader";
import { Btn, Kpi, Tabs, Skeleton, Empty, Modal, MoreMenu, Field, inputCls, card, usePages, guard, stamp, roleName, nowPP } from "./domUi";

const RISK = { Critical: "bg-rose-50 text-rose-700 ring-rose-200", High: "bg-orange-50 text-orange-700 ring-orange-200", Medium: "bg-amber-50 text-amber-800 ring-amber-200" };
/** Threads per requirement, newest first. `wait`: the auditor wrote last, the factory has to answer. */
const threadsOf = (msgs) => {
  const m = new Map();
  for (const x of [...msgs].sort((a, b) => String(a.at).localeCompare(String(b.at)))) { const k = `${x.std}|${x.clause}`; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return [...m.entries()].map(([k, list]) => ({ k, std: list[0].std, clause: list[0].clause, list, last: list[list.length - 1], wait: list[list.length - 1].from === "Auditor" })).sort((a, b) => String(b.last.at).localeCompare(String(a.last.at)));
};

// ───────────────────────────── exports and import of requirements ─────────────────────────────
const exportXlsx = async (a, t) => {
  const XLSX = await import("xlsx");
  const rows = a.rows.concat(a.naRows).map((r) => ({ Audit: r.std, Section: r.section, Clause: r.clause, Question: r.question, Status: PROBLEM[r.problem].label, Evidence: r.ev.map((d) => d.name).join("; "), "Legal reference": r.legal_ref || "", Explanation: r.explanation || "", Reviewer: r.reviewer || "" }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), a.k.slice(0, 30)); XLSX.writeFile(wb, `${a.k} evidence readiness ${t}.xlsx`);
};
const exportPdf = async (a, t) => {
  const { jsPDF } = await import("jspdf"); const doc = new jsPDF({ unit: "pt", format: "a4" }); let y = 48;
  const put = (s, gap = 4) => { const ls = doc.splitTextToSize(s, 515); if (y + ls.length * 12 > 800) { doc.addPage(); y = 48; } doc.text(ls, 40, y); y += ls.length * 12 + gap; };
  doc.setFontSize(15); doc.text(`${a.name} — evidence readiness ${a.pct}% (${a.complete}/${a.total})`, 40, y); y += 18; doc.setFontSize(9);
  put(`TEST FACTORY CO LTD · ${t}${a.date ? ` · audit ${a.date}` : ""} · simulated demo data · not an audit score`); put(`Complete ${a.complete} · Missing evidence ${a.missing} · Needs work ${a.work} · Verified ${a.verified}`, 10);
  for (const g of priorityActions(a)) put(`${g.risk} — ${g.reqs.length} ${headOf(g, g.reqs.length)}: ${g.reqs.map((r) => r.clause).join(", ")}`, 2);
  y += 10; for (const r of a.rows) put(`${r.clause}  ${r.question}  —  ${PROBLEM[r.problem].label}${r.ev.length ? ` · ${r.ev.length} file(s)` : ""}`);
  doc.save(`${a.k} evidence readiness ${t}.pdf`);
};
const importTemplate = async (k) => {
  const XLSX = await import("xlsx"); const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Audit: k, Section: "1. Example section", Clause: "1.1", Question: "Example requirement question?", Keywords: "policy procedure", "Legal reference": "Labour Law art. 0" }]), "Requirements"); XLSX.writeFile(wb, "Audit requirements import template.xlsx");
};
const importFile = async (f, k, t, api) => {
  try {
    const XLSX = await import("xlsx"); const wb = XLSX.read(await f.arrayBuffer()); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const pk = (r, ...ks) => { for (const c of Object.keys(r)) if (ks.some((x) => c.toLowerCase().startsWith(x))) return String(r[c]).trim(); return ""; };
    const list = rows.slice(0, 150).map((r) => ({ std: pk(r, "audit", "standard") || k, section: pk(r, "section") || "Imported", clause: pk(r, "clause", "no"), question: pk(r, "question", "requirement"), kw: pk(r, "keyword"), legal_ref: pk(r, "legal") })).filter((x) => x.clause && x.question);
    if (!list.length) { api.toast("No rows found — use the Excel template"); return ""; }
    await api.createMany(list.map((x) => ({ kind: "audit_req", ...x, explanation: "", source: x.legal_ref ? "Imported" : "", reviewed: true, nc: false, issue_title: "", ai_status: "", history: [`${stamp(t)} · Imported from ${f.name}`] })));
    api.toast(`${list.length} requirements imported`); return list[0].std;
  } catch { api.toast("Could not read that file — use the Excel template"); return ""; }
};

// ───────────────────────────── audit readiness ─────────────────────────────
const Priority = ({ a, setWiz, openReq, showProblem }) => {
  const groups = priorityActions(a);
  if (!groups.length) return <Empty I={CheckCircle2} title={a.total ? "No open problems in this audit" : "No requirements yet"} text={a.total ? null : "Add them with Edit audit or import an Excel file."} />;
  return (
    <ol className="divide-y divide-slate-100">
      {groups.map((g) => (
        <li key={g.k} data-prio={g.k} className="grid gap-x-4 gap-y-2 px-4 py-3.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto]">
          <div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ring-1 ${RISK[g.risk]}`}>{g.risk}</span><b className="text-[14px]"><span className="tabular-nums">{g.reqs.length}</span> <span>{headOf(g, g.reqs.length)}</span></b></div><p className="mt-1 text-[12.5px] text-slate-600">{g.fix}</p></div>
          <div className="min-w-0 space-y-1">{g.reqs.slice(0, 3).map((r) => <button key={r.id} type="button" onClick={() => openReq(r)} className="flex w-full items-baseline gap-2 text-left text-[13px] text-slate-700 hover:text-emerald-700"><span className="w-12 shrink-0 font-mono text-[12px] font-bold text-emerald-700" data-no-i18n>{r.clause}</span><span>{r.question}</span></button>)}
            {g.reqs.length > 3 && <button type="button" onClick={() => showProblem(g.k)} className="text-[12.5px] font-bold text-emerald-700 hover:underline"><span>Show all</span> <span className="tabular-nums">{g.reqs.length}</span></button>}</div>
          <div><Btn sm kind="soft" I={Wand2} onClick={() => setWiz(g)}>Fix all</Btn></div>
        </li>))}
    </ol>
  );
};
const Requirements = ({ a, f, setF, openReq }) => {
  const [q, setQ] = useState(""); const s = q.trim().toLowerCase(); const all = [...a.rows, ...a.naRows];
  const hit = (r) => (!f.st || (f.st.startsWith("g:") ? PROBLEM[r.problem].group === f.st.slice(2) : r.problem === f.st)) && (!f.sec || r.section === f.sec) && (!s || `${r.clause} ${r.question} ${r.section} ${r.legal_ref || ""} ${r.ev.map((d) => d.name).join(" ")}`.toLowerCase().includes(s));
  const list = all.filter(hit); const pg = usePages(list, 25); const { reset } = pg;
  useEffect(() => { reset(); }, [a.k, f.st, f.sec, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const has = (k) => all.filter((r) => r.problem === k).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 p-3">
        <label className="relative min-w-[190px] flex-1"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clause, requirement or file…" aria-label="Search requirements" className={`${inputCls} pl-9`} /></label>
        <select value={f.st} onChange={(e) => setF({ ...f, st: e.target.value })} aria-label="Status" className={`${inputCls} !w-auto max-w-full`}><option value="">All statuses</option><option value="g:missing">Missing evidence</option><option value="g:work">Needs work</option><option value="g:complete">Complete</option>{[...PROBLEMS, PROBLEM.na].filter((p) => has(p.k)).map((p) => <option key={p.k} value={p.k}>{p.label}</option>)}</select>
        <select value={f.sec} onChange={(e) => setF({ ...f, sec: e.target.value })} aria-label="Section" className={`${inputCls} !w-auto max-w-full`}><option value="">All sections</option>{a.sections.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}</select>
        {(q || f.st || f.sec) && <Btn sm I={X} onClick={() => { setQ(""); setF({ st: "", sec: "" }); }}>Clear</Btn>}
      </div>
      {!list.length ? <Empty I={Search} title={all.length ? "No requirement matches" : "No requirements yet"} text={all.length ? "Try another word or clear the filters." : "Add them with Edit audit or import an Excel file."} /> : <>
        <div className="dom-table overflow-x-auto"><table className="w-full text-left text-[13px]">
          <thead><tr className="border-y border-slate-200 bg-slate-50 text-[11.5px] font-bold text-slate-500"><th className="px-3 py-2.5">Clause</th><th className="px-2.5">Requirement</th><th className="px-2.5">Evidence</th><th className="px-2.5">Status</th><th className="px-2.5">Reviewer</th><th className="pr-3" /></tr></thead>
          <tbody>{pg.rows.map((r) => (
            <tr key={r.id} data-req={r.id} onClick={() => openReq(r)} className={`cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50/70 ${r.na ? "text-slate-400" : ""}`}>
              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px] font-bold" data-no-i18n>{r.clause}</td><td className="px-2.5 py-2.5"><span>{r.question}</span>{r.check === "Needs checking" && <span className="ml-2"><CheckChip v={r.check} /></span>}</td>
              <td className="whitespace-nowrap px-2.5"><span className={`inline-flex items-center gap-1 font-semibold ${r.ev.length ? "" : "text-slate-400"}`}><Paperclip size={12} /><span className="tabular-nums">{r.ev.length}</span></span></td><td className="px-2.5"><ProblemChip k={r.problem} /></td><td className="px-2.5 text-[12.5px] text-slate-600">{r.reviewer ? <span data-no-i18n>{r.reviewer}</span> : "—"}</td>
              <td className="pr-3 text-right"><button type="button" onClick={(e) => { e.stopPropagation(); openReq(r); }} className="whitespace-nowrap rounded-lg px-2 py-1 text-[12px] font-bold text-emerald-700 hover:bg-emerald-50">{PROBLEM[r.problem].risk ? "Fix" : "Open"}</button></td>
            </tr>))}</tbody></table></div>
        <div className="divide-y divide-slate-100 border-t border-slate-200 dom-cards">{pg.rows.map((r) => <button key={r.id} type="button" data-req={r.id} onClick={() => openReq(r)} className="block w-full px-3 py-3 text-left"><span className="text-[14px] leading-snug"><b className="mr-1.5 font-mono text-[12.5px]" data-no-i18n>{r.clause}</b><span>{r.question}</span></span><span className="mt-1.5 flex items-center gap-2"><ProblemChip k={r.problem} /><span className="inline-flex items-center gap-1 text-[12px] text-slate-500"><Paperclip size={12} />{r.ev.length}</span></span></button>)}</div>
        {pg.bar}
      </>}
    </div>
  );
};
/** What happened on this audit: requirement and document history lines, and messages, newest first. */
const Timeline = ({ a, R }) => {
  const [n, setN] = useState(20);
  const rows = useMemo(() => {
    const out = []; const push = (line, who, I) => { const m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d) · (.+)$/.exec(line); if (m) out.push({ at: `${m[1]} ${m[2]}`, text: m[3], who, I }); };
    a.rows.concat(a.naRows).forEach((r) => (r.history || []).forEach((h) => push(h, r.clause, ListChecks)));
    R.docs.concat(R.archived).filter((d) => d.std === a.k).forEach((d) => (d.history || []).forEach((h) => push(h, d.name, Paperclip)));
    R.msgs.filter((m) => m.std === a.k).forEach((m) => out.push({ at: m.at, text: m.text, who: `${m.author} · ${m.clause}`, I: MessageSquare }));
    return out.sort((x, y) => y.at.localeCompare(x.at));
  }, [a, R]);
  if (!rows.length) return <Empty I={History} title="No activity yet" text="Uploads, mappings, reviews and messages for this audit appear here." />;
  return <div className="px-4 py-3">{rows.slice(0, n).map((x, i) => <div key={i} className="flex gap-3 border-l-2 border-slate-200 pb-3 pl-4 text-[13px]"><x.I size={15} className="mt-0.5 shrink-0 text-slate-400" /><div className="min-w-0"><div className="break-words" data-no-i18n>{x.text}</div><div className="text-[11.5px] text-slate-500" data-no-i18n><span className="tabular-nums">{fmt(x.at)} {x.at.slice(11)}</span> · {x.who}</div></div></div>)}{rows.length > n && <Btn sm onClick={() => setN(n + 40)}>Show more</Btn>}</div>;
};

const Readiness = ({ R, t, api, auditId, loading, error }) => {
  const [sp, setSp] = useSearchParams();
  const list = useMemo(() => [...R.audits].sort((a, b) => (a.days == null) - (b.days == null) || a.days - b.days || a.n - b.n), [R.audits]);
  const a = R.audits.find((x) => x.k === auditId) || R.audits.find((x) => x.k === R.sch.rows.find((r) => r.id === auditId)?.std) || list[0];
  const [view, setView] = useState("priority"); const [f, setF] = useState({ st: "", sec: "" }); const [wiz, setWiz] = useState(null); const [ai, setAi] = useState(false); const [win, setWin] = useState(""); const [how, setHow] = useState(false); const [busy, setBusy] = useState(false);
  const imp = useRef(null); const k = a?.k;
  useEffect(() => { setF({ st: "", sec: "" }); }, [k]);
  // ?req= opens one requirement (links from Document Management, Results & findings and the CSR PA)
  const reqId = sp.get("req"); const open = reqId && R.reqs.find((r) => r.id === reqId);
  const openReq = (r) => { const n = new URLSearchParams(sp); if (r) n.set("req", r.id); else n.delete("req"); setSp(n, { replace: true }); };
  if (!a) return loading ? <div className={card}><Skeleton /></div> : <div className={card}>{error ? <Empty I={WifiOff} title="No connection to the audit records" text="The records are unavailable right now."><Btn I={RefreshCw} onClick={api.reload}>Retry</Btn></Empty> : <Empty I={ClipboardList} title="No audits yet"><Btn kind="primary" I={Plus} onClick={() => setWin("add")}>Add audit</Btn></Empty>}</div>;
  const show = (st) => { setF({ st, sec: "" }); setView("reqs"); };
  const audit = a.next; const lastRun = a.rows.map((r) => r.ai_at).filter(Boolean).sort().pop(); const prio = priorityActions(a).length;
  return (
    <div className="dom-split" style={{ "--side": "264px" }}>
      <nav aria-label="Audits" className={`${card} dom-side p-2`}>
        <h2 className="flex items-center px-2 pb-1.5 pt-1 text-[12px] font-black text-slate-500"><span className="mr-auto">Audits</span><span className="font-semibold">next date first</span></h2>
        {list.map((x) => (
          <button key={x.k} type="button" data-audit={x.k} aria-current={x.k === a.k || undefined} onClick={() => openEvidence(x.k)} className={`block w-full rounded-lg px-2.5 py-2 text-left ${x.k === a.k ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-slate-50"}`}>
            <span className="flex items-baseline gap-2 text-[13.5px]"><b className={`mr-auto ${x.k === a.k ? "text-emerald-800" : ""}`} data-no-i18n>{x.name}</b><b className={`tabular-nums ${pctTone(x.pct)}`}>{x.pct}%</b></span>
            <span className="mt-1 block"><Bar3 a={x} /></span>
            <span className="mt-1 flex gap-2 text-[11.5px] text-slate-500"><span className="mr-auto">{x.date ? <><span>in</span> <span className="tabular-nums">{x.days}</span> <span>days</span></> : "No date"}</span>{x.missing > 0 && <span className="font-semibold text-rose-600"><span className="tabular-nums">{x.missing}</span> <span>missing</span></span>}</span>
          </button>))}
      </nav>
      <div className="flex min-w-0 flex-col gap-3">
        <select value={a.k} onChange={(e) => openEvidence(e.target.value)} aria-label="Audits" className={`${inputCls} font-bold dom-noside`}>{list.map((x) => <option key={x.k} value={x.k}>{x.name} · {x.pct}%</option>)}</select>
        <section className={`${card} p-4`}>
          <div className="flex flex-wrap items-start gap-3">
            <div className="mr-auto min-w-0"><h2 className="text-[19px] font-black leading-tight"><span data-no-i18n>{a.name}</span></h2>{a.full !== a.name && <div className="text-[13px] text-slate-500">{a.full}</div>}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-slate-600">{audit ? <><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} /><span className="tabular-nums">{range(audit)}</span></span><span>{audit.type}</span></> : a.date ? <span className="tabular-nums">{fmt(a.date)}</span> : <span>No audit is planned for this standard.</span>}{a.auditor && <span data-no-i18n>{a.auditor}</span>}<Countdown a={a} /></div></div>
            <div className="flex flex-wrap items-center gap-2">
              {audit ? <Btn sm I={ClipboardList} onClick={() => openAudit(audit)}>Open audit plan</Btn> : <Btn sm I={CalendarDays} onClick={() => goTo("audit-schedule")}>Plan an audit</Btn>}
              <Btn sm kind="primary" I={Sparkles} disabled={!a.total} onClick={guard("audit", api, () => setAi(true))}>Run AI evidence check</Btn>
              <MoreMenu items={[["Edit audit", Pencil, guard("audit", api, () => setWin("edit"))], ["Export Excel", Download, () => exportXlsx(a, t)], ["Export PDF", Download, () => exportPdf(a, t)], ["Import requirements", FileUp, guard("audit", api, () => imp.current?.click())], ["Import template", Download, () => importTemplate(a.k)], ["Reset demo data", RotateCcw, guard("audit", api, () => setWin("reset")), true]]}><button type="button" aria-label="More" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-50"><MoreHorizontal size={16} /></button></MoreMenu>
              <input ref={imp} type="file" accept=".xlsx,.csv" className="hidden" onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ""; if (x) { const s = await importFile(x, a.k, t, api); if (s) openEvidence(s); } }} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2"><div><div className={`text-[34px] font-black leading-none tabular-nums ${pctTone(a.pct)}`} data-pct>{a.pct}%</div><div className="mt-1 text-[12px] text-slate-500">Evidence readiness, not an audit score</div></div>
            <div className="min-w-[220px] flex-1"><Bar3 a={a} h="h-3" />
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">{[["g:complete", "bg-emerald-500", a.complete, "complete"], ["g:work", "bg-orange-500", a.work, "need work"], ["g:missing", "bg-rose-500", a.missing, "missing evidence"], ["na", "bg-slate-300", a.naRows.length, "not applicable"]].map(([key, dot, n, l]) => (n || key !== "na") && <button key={key} type="button" onClick={() => show(key)} className="inline-flex items-center gap-1.5 hover:underline"><span className={`h-2 w-2 rounded-full ${dot}`} /><b className="tabular-nums">{n}</b><span>{l}</span></button>)}
                <button type="button" aria-expanded={how} onClick={() => setHow(!how)} className="ml-auto inline-flex items-center gap-1 font-bold text-emerald-700"><HelpCircle size={13} /><span>How is this calculated?</span></button></div></div></div>
          {how && <div className="mt-3 rounded-lg bg-slate-50 p-3 text-[12.5px] text-slate-600"><div className="font-bold text-slate-900 tabular-nums">{a.complete} ÷ {a.total} = {a.pct}%</div><p className="mt-1">Complete requirements divided by all applicable requirements. Each one is counted once, under its most serious problem.</p><p className="mt-1">A document counts when it is mapped to the requirement, is in date, and no reviewer turned it down. The figure changes as soon as one of these changes.</p></div>}
          <p className="mt-3 text-[12px] text-slate-500">{lastRun ? <><span>AI evidence check run</span> <span className="tabular-nums">{fmt(lastRun)}</span></> : <span>No AI evidence check run yet</span>}</p>
        </section>
        <SchemeNote a={a} />
        <section className={card}>
          <div className="px-3 pt-1"><Tabs label="Audit" value={view} onChange={setView} items={[["priority", "Priority actions", prio, AlertTriangle], ["reqs", "Requirements", a.total + a.naRows.length, ListChecks], ["log", "Activity", null, Activity]]} /></div>
          {view === "priority" && <Priority a={a} setWiz={guard("edit", api, setWiz)} openReq={openReq} showProblem={show} />}
          {view === "reqs" && <Requirements a={a} f={f} setF={setF} openReq={openReq} />}
          {view === "log" && <Timeline key={a.k} a={a} R={R} />}
        </section>
      </div>
      {open && <ReqDrawer key={open.id} req={open} R={R} t={t} api={api} onClose={() => openReq(null)} />}
      {wiz && !open && <FixWizard group={wiz} R={R} t={t} api={api} onClose={() => setWiz(null)} openReq={openReq} />}
      {ai && <AICheck a={a} t={t} api={api} onClose={() => setAi(false)} openReq={(r) => { setAi(false); openReq(r); }} />}
      {win === "edit" && <AuditForm a={a} R={R} t={t} api={api} onClose={() => setWin("")} edit />}
      {win === "add" && <AuditForm a={a} R={R} t={t} api={api} onClose={() => setWin("")} onCreated={openEvidence} />}
      {win === "reset" && <Modal title="Reset demo data" onClose={() => setWin("")} foot={<><Btn onClick={() => setWin("")}>Cancel</Btn><Btn kind="danger" I={RotateCcw} busy={busy} onClick={async () => { setBusy(true); try { await api.resetAudit(); api.toast("Demo data restored"); } catch { api.toast("Could not reset — try again"); } setBusy(false); setWin(""); }}>Reset demo data</Btn></>}><p className="text-[13px] text-slate-700">Documents, audits, requirements, reviews and messages go back to the starting demo data, for every visitor. A backup copy of the current data is kept first.</p></Modal>}
    </div>
  );
};

// ───────────────────────────── communication ─────────────────────────────
const PEOPLE = ["Keo Kanha", "Chea Sreymom", "Lim Sreypov", "Ly Kanha", "Touch Thida", "Sok Dara", "Ros Sophea", "Pich Dalin"];
const Said = ({ text }) => String(text).split(new RegExp(`(@(?:${PEOPLE.join("|")}))`, "g")).map((x, i) => (x.startsWith("@") && PEOPLE.includes(x.slice(1)) ? <b key={i} className="rounded bg-emerald-100 px-1 text-emerald-900" data-no-i18n>{x}</b> : <span key={i}>{x}</span>));
const Communication = ({ R, t, api }) => {
  const threads = useMemo(() => threadsOf(R.msgs), [R.msgs]);
  const [fStd, setFStd] = useState(""); const [sel, setSel] = useState(""); const [from, setFrom] = useState("Factory"); const [text, setText] = useState(""); const [doc, setDoc] = useState(""); const [nu, setNu] = useState(null); const [phone, setPhone] = useState(false); const [busy, setBusy] = useState(false);
  const inp = useRef(null); const end = useRef(null);
  const list = threads.filter((x) => !fStd || x.std === fStd); const key = sel || list[0]?.k || "";
  const cur = threads.find((x) => x.k === key) || (key ? { k: key, std: key.split("|")[0], clause: key.split("|")[1], list: [] } : null);
  const req = cur && R.reqs.find((r) => r.std === cur.std && r.clause === cur.clause); const n = cur?.list.length;
  useEffect(() => { const box = end.current?.parentElement; if (box) box.scrollTop = box.scrollHeight; }, [key, n]);
  const send = guard("message", api, () => {
    if (!cur || !text.trim()) return;
    api.create("audit_msg", { std: cur.std, clause: cur.clause, from, author: from === "Factory" ? `${roleName()} (Factory)` : "Auditor (demo)", text: text.trim(), at: `${t} ${nowPP()}`, doc_name: R.docs.find((d) => d.id === doc)?.name || "", doc_id: doc }, "Sent"); setText(""); setDoc("");
  });
  const attach = async (f) => { if (!f) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { api.toast("Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB"); return; } setBusy(true); try { const x = await uploadOne(f, R, api, t); setDoc(x.doc.id); api.toast("File attached. It waits for review in Document Management."); } catch { api.toast("Upload failed — try again"); } setBusy(false); };
  return (
    <div className={`dom-split ${phone ? "dom-open" : ""}`} style={{ "--side": "300px", alignItems: "stretch" }}>
      <section className={`${card} p-3 dom-list`}>
        <div className="flex items-center gap-2"><select value={fStd} onChange={(e) => { setFStd(e.target.value); setSel(""); }} aria-label="All standards" className={inputCls}><option value="">All standards</option>{[...new Set(threads.map((x) => x.std))].map((k) => <option key={k} value={k}>{stdName(k)}</option>)}</select><Btn sm kind="primary" I={Plus} onClick={guard("message", api, () => setNu({ std: fStd || R.audits[0]?.k || "", clause: "" }))}>New</Btn></div>
        <div className="mt-2 space-y-1">{list.map((x) => (
          <button key={x.k} type="button" onClick={() => { setSel(x.k); setPhone(true); }} aria-current={key === x.k || undefined} className={`block w-full rounded-lg px-2.5 py-2 text-left ${key === x.k ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-slate-50"}`}><span className="flex items-center gap-2 text-[13px]"><b data-no-i18n>{stdName(x.std)} {x.clause}</b>{x.wait && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-bold text-amber-900">Reply needed</span>}<span className="ml-auto text-[11.5px] text-slate-500 tabular-nums">{fmt(x.last.at)}</span></span><span className="line-clamp-2 block text-[12.5px] text-slate-600"><b>{x.last.from === "Auditor" ? "Auditor" : "Factory"}</b>: <span>{x.last.text}</span></span></button>))}
          {!list.length && <Empty I={MessageSquare} title="No messages yet" />}</div>
      </section>
      <section className={`${card} flex min-h-[460px] min-w-0 flex-col dom-thread`}>
        {cur ? <>
          <div className="border-b border-slate-200 px-4 py-3"><button type="button" onClick={() => setPhone(false)} className="mb-1 inline-flex items-center text-[12.5px] font-bold text-emerald-700 dom-noside"><ChevronRight size={14} className="inline rotate-180" /><span>All threads</span></button><div className="flex flex-wrap items-baseline gap-x-2"><b data-no-i18n>{stdName(cur.std)} {cur.clause}</b><span className="text-[13px] text-slate-600">{req?.question || "Whole audit"}</span>{req && <button type="button" onClick={() => openEvidence(req.std, req.id)} className="ml-auto inline-flex items-center text-[12.5px] font-bold text-emerald-700 hover:underline"><span>Open requirement</span><ChevronRight size={13} /></button>}</div></div>
          <div className="max-h-[52vh] flex-1 space-y-2.5 overflow-auto px-4 py-3">{cur.list.map((m) => { const d = m.doc_name && R.docs.find((x) => x.id === m.doc_id || x.name === m.doc_name); return (
            <div key={m.id} className={`flex ${m.from === "Factory" ? "justify-end" : ""}`}><div className={`max-w-[85%] rounded-xl px-3 py-2 text-[13.5px] sm:max-w-[75%] ${m.from === "Factory" ? "bg-emerald-50" : "bg-slate-100"}`}><div className="text-[11.5px] font-bold text-slate-500">{m.author} · <span className="tabular-nums">{fmt(m.at)} {m.at.slice(11)}</span></div><div className="break-words"><Said text={m.text} /></div>{m.doc_name && (d ? <button type="button" onClick={() => openDoc(d.id)} className="mt-1 inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-left text-[12px] font-semibold text-emerald-800 ring-1 ring-slate-200 hover:underline" data-no-i18n><Paperclip size={12} className="shrink-0" />{m.doc_name}</button> : <span className="mt-1 inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[12px] text-slate-500 ring-1 ring-slate-200" data-no-i18n><Paperclip size={12} />{m.doc_name}</span>)}</div></div>); })}
            {!cur.list.length && <Empty I={MessageSquare} title="No messages yet" text="Write the first message below." />}<span ref={end} /></div>
          <div className="border-t border-slate-200 p-3 max-sm:pb-16">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px]"><span className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Write as">{["Factory", "Auditor"].map((x) => <button key={x} type="button" aria-pressed={from === x} onClick={() => setFrom(x)} className={`rounded-md px-2.5 py-1 font-bold ${from === x ? "bg-white shadow-sm" : "text-slate-500"}`}>{x}</button>)}</span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 pl-2"><AtSign size={13} className="text-slate-500" /><select value="" onChange={(e) => e.target.value && setText((x) => `${x}${x && !x.endsWith(" ") ? " " : ""}@${e.target.value} `)} aria-label="Mention a person" className="rounded-lg bg-transparent py-1.5 pr-1"><option value="">Mention a person</option>{PEOPLE.map((p) => <option key={p} value={p}>{p}</option>)}</select></span>
              <select value={doc} onChange={(e) => setDoc(e.target.value)} aria-label="Attach from the library" className="min-w-0 max-w-full flex-1 rounded-lg border border-slate-300 px-2 py-1.5"><option value="">Attach from the library</option>{R.docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
              <Btn sm I={Upload} busy={busy} onClick={guard("upload", api, () => inp.current?.click())}>Upload</Btn><input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} /></div>
            <div className="flex items-end gap-2"><textarea rows={2} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Write a message…" aria-label="Write a message…" className={inputCls} /><Btn kind="primary" I={Send} disabled={!text.trim()} onClick={send}>Send</Btn></div>
            <p className="mt-1.5 text-[11.5px] text-slate-500">Demo: messages stay on this page. No e-mail or phone alert is sent.</p>
          </div></> : <Empty I={MessageSquare} title="No messages yet" text="Start a thread for an audit or a requirement." />}
      </section>
      {nu && <Modal title="New thread" onClose={() => setNu(null)} foot={<><Btn onClick={() => setNu(null)}>Cancel</Btn><Btn kind="primary" onClick={() => { setFStd(""); setSel(`${nu.std}|${nu.clause}`); setPhone(true); setNu(null); }}>Open thread</Btn></>}><div className="grid gap-3"><Field label="Audit"><select value={nu.std} onChange={(e) => setNu({ std: e.target.value, clause: "" })} className={inputCls}>{R.audits.map((x) => <option key={x.k} value={x.k}>{x.name}</option>)}</select></Field><Field label="Requirement"><select value={nu.clause} onChange={(e) => setNu({ ...nu, clause: e.target.value })} className={inputCls}><option value="">Whole audit</option>{R.reqs.filter((r) => r.std === nu.std).map((r) => <option key={r.id} value={r.clause}>{r.clause} — {r.question.slice(0, 70)}</option>)}</select></Field></div></Modal>}
    </div>
  );
};

// ───────────────────────────── the workspace ─────────────────────────────
export default function AuditWorkspace({ fn, R, F, t, api, auditId, loading, error, children }) {
  const [sp] = useSearchParams();
  const tab = fn === "audit-schedule" ? "schedule" : fn === "audit-program" ? "program" : sp.get("tab") === "messages" ? "messages" : "readiness";
  const go = (k) => goTo({ readiness: "audits", messages: "audits?tab=messages", schedule: "audit-schedule", program: "audit-program" }[k]);
  const wait = useMemo(() => threadsOf(R.msgs).filter((x) => x.wait).length, [R.msgs]); const nx = R.sch.next;
  return (
    <div className="space-y-3" data-page="audits">
      <div className="dom-kpis">
        <Kpi I={Gauge} tone="bg-emerald-50 text-emerald-700" label="Evidence readiness" value={`${R.pct}%`} sub={<><span className="tabular-nums">{R.complete}</span> / <span className="tabular-nums">{R.total}</span> <span>requirements complete</span></>} />
        <Kpi I={FileWarning} tone="bg-rose-50 text-rose-700" label="Missing evidence" value={R.missing} sub="Requirements that need a document or a correction" />
        <Kpi I={Wrench} tone="bg-orange-50 text-orange-700" label="Needs work" value={R.work} sub={<><span className="tabular-nums">{R.outOfDateDocs.length}</span> <span>documents out of date</span></>} onClick={() => goTo("documents?view=expiring")} />
        <Kpi I={CalendarClock} tone="bg-sky-50 text-sky-700" label="Next audit" value={nx ? <span data-no-i18n>{stdName(nx.std)}</span> : "—"} sub={nx ? <><span className="tabular-nums">{fmt(nx.date)}</span> · <span className="tabular-nums">{Math.max(0, nx.days)}</span> <span>days to go</span></> : "No audit planned"} onClick={() => (nx ? openEvidence(nx.std) : go("schedule"))} />
      </div>
      <Tabs label="Audit Management" value={tab} onChange={go} items={[["readiness", "Audit readiness", null, Gauge], ["messages", "Communication", wait || null, MessageSquare], ["schedule", "Upcoming audits", R.sch.overdue.length + R.sch.upcoming.length, CalendarDays], ["program", "Results & findings", F.openF.length, ClipboardList]]} />
      {tab === "readiness" && <Readiness R={R} t={t} api={api} auditId={auditId} loading={loading} error={error} />}
      {tab === "messages" && <Communication R={R} t={t} api={api} />}
      {(tab === "schedule" || tab === "program") && (loading && !R.reqs.length ? <div className={card}><Skeleton /></div> : children)}
    </div>
  );
}
