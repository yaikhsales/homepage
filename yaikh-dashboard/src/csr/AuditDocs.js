// CSR · DO — Compliance › Audit Management: the windows of the readiness page (AuditWorkspace.js).
//   ReqDrawer  one requirement: evidence with a review per document, legal reference, explanation, status, applicability
//   FixWizard  "Fix all": one priority group, requirement by requirement
//   AICheck    the evidence check, on the evidence that is really mapped (auditReadiness.evidenceCheck; rules, no outside AI)
//   AuditForm  add an audit from a template / edit it and add requirements
// Records: /api/compliance kinds audit_req · audit_doc · evidence_review · audit_plan. Simulated TEST FACTORY CO LTD data only.
import React, { useMemo, useRef, useState } from "react";
import { Upload, FolderOpen, Search, ChevronRight, Plus, RefreshCw, ExternalLink, Sparkles, Paperclip, X, CheckCircle2, AlertTriangle, CalendarClock, History, SkipForward } from "lucide-react";
import { stdOf, stdName, PROBLEM, evidenceCheck, docOutOfDate, docVersion, TEMPLATES, templateReqs } from "./auditReadiness";
import { fmt, AuditName } from "./auditUi";
import { openAudit, openDoc } from "./AuditFlow";
import { ReviewBtns } from "./DocManagement";
import { OK_EXT, MAXB, extOf, readText, hashOf, analyse, sendFile } from "./docReader";
import { Modal, Field, inputCls, TypeBadge, Sheet, Btn, stamp, withHist, guard, can, roleName } from "./domUi";

/** A file sent straight to a requirement: the person chose the requirement, so the link is confirmed. Dates only when the file states them. */
export async function uploadOne(file, R, api, t, to) {
  const hash = await hashOf(file); const twin = hash && R.docs.find((d) => d.hash === hash);
  if (twin) return { doc: twin, twin: true };
  const f = await sendFile(file); const text = await readText(file); const a = analyse(file.name, text, R.reqs);
  const doc = await api.createRet("audit_doc", { name: file.name.slice(0, 160), ext: extOf(file.name), size: file.size, std: to?.std || "", clauses: to?.clauses || [], ai_std: to ? "" : a.stds[0]?.std || "", doc_type: a.type, doc_date: a.issued?.v || "", expires: a.expires?.v || "", version: a.version || "1",
    uploaded_at: t, uploaded_by: roleName(), status: to ? "Categorised" : "Uncategorised", file_id: f.id, url: f.url, hash, extract: text.slice(0, 380), source: "upload", history: withHist({}, t, `Uploaded by ${roleName()}`) });
  return { doc, twin: false };
}
// ───────────────────────────── Audit readiness ─────────────────────────────
export const Bar3 = ({ a, h = "h-1.5" }) => (
  <div className={`flex ${h} w-full overflow-hidden rounded-full bg-slate-100`}>
    <span className="bg-emerald-500" style={{ width: `${(a.complete / (a.total || 1)) * 100}%` }} />
    <span className="bg-orange-500" style={{ width: `${(a.work / (a.total || 1)) * 100}%` }} />
    <span className="bg-rose-500" style={{ width: `${(a.missing / (a.total || 1)) * 100}%` }} />
  </div>
);
const STATUS = [["review", "Needs review"], ["complete", "Complete"], ["verified", "Verified"]];
const statusOf = (r) => (r.ai_status === "verified" ? "verified" : r.reviewed === false ? "review" : "complete");
const statusFields = (st, t) => (st === "verified" ? { reviewed: true, ai_status: "verified", ai_at: t } : st === "review" ? { reviewed: false, ai_status: "" } : { reviewed: true, ai_status: "" });
export const ProblemChip = ({ k }) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold"><span className={`h-2 w-2 shrink-0 rounded-full ${PROBLEM[k].dot}`} /><span>{PROBLEM[k].label}</span></span>;

/** Countdown to the audit date: "Audit in 30 days" (red ≤ 14 days, orange ≤ 45). */
export const Countdown = ({ a }) => {
  if (a.days == null) return null;
  const tone = a.days < 0 ? "bg-slate-100 text-slate-500" : a.days <= 14 ? "bg-rose-50 text-rose-700" : a.days <= 45 ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`} title={fmt(a.date)}><CalendarClock size={11} />
      {a.days === 0 ? <span>Audit today</span> : a.days > 0 ? <><span>Audit in</span> <span className="tabular-nums">{a.days}</span> <span>{a.days === 1 ? "day" : "days"}</span></> : <><span>Audited</span> <span className="tabular-nums">{-a.days}</span> <span>{a.days === -1 ? "day ago" : "days ago"}</span></>}
    </span>
  );
};

/** Search the library and pick a file. */
const DocPicker = ({ R, std, exclude = [], onPick }) => {
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase();
  const list = R.docs.filter((d) => !exclude.includes(d.id) && (!s || `${d.name} ${d.std} ${(d.clauses || []).join(" ")}`.toLowerCase().includes(s)))
    .sort((a, b) => (b.std === std) - (a.std === std) || String(b.doc_date).localeCompare(String(a.doc_date))).slice(0, 40);
  return (
    <div className="rounded-lg border border-slate-200">
      <label className="relative block border-b border-slate-100"><Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library…" className="w-full rounded-t-lg py-1.5 pl-8 pr-2 text-[12px] focus:outline-none" /></label>
      <div className="max-h-44 overflow-auto p-1">
        {list.length ? list.map((d) => (
          <button key={d.id} onClick={() => onPick(d)} className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[12px] hover:bg-emerald-50"><TypeBadge ext={d.ext} /><span className="min-w-0 flex-1 truncate">{d.name}</span>
            {d.std && <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500">{stdOf(d.std)?.folder || d.std}</span>}<Plus size={12} className="shrink-0 text-emerald-600" /></button>
        )) : <div className="px-2 py-2 text-[12px] text-slate-400">Nothing found</div>}
      </div>
    </div>
  );
};

export const ReqDrawer = ({ req, R, t, api, onClose }) => {
  const live = R.reqs.find((r) => r.id === req.id) || req;
  const [v, setV] = useState({ question: live.question || "", legal_ref: live.legal_ref || "", source: live.source || "", explanation: live.explanation || "", reviewer: live.reviewer || "", status: statusOf(live), nc: !!live.nc, issue_title: live.issue_title || "", na: !!live.na, na_reason: live.na_reason || "" });
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const inp = useRef(null);
  const p = PROBLEM[live.problem];
  const blocks = p.group === "missing" && R.audits.find((x) => x.k === live.std)?.next;
  const attach = (d) => { api.update(live.id, { docs: [...new Set([...(live.docs || []), d.id])], ai_status: "", history: withHist(live, t, `Attached ${d.name}`) }); setPicking(false); };
  const detach = (d) => {
    if ((live.docs || []).includes(d.id)) api.update(live.id, { docs: (live.docs || []).filter((x) => x !== d.id), history: withHist(live, t, `Removed ${d.name}`) });
    else { api.update(d.id, { clauses: (d.clauses || []).filter((c) => c !== live.clause) }); api.update(live.id, { history: withHist(live, t, `Removed ${d.name}`) }); }
  };
  const up = async (f) => {
    if (!f) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { api.toast("Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB"); return; }
    setBusy(true);
    try { const { doc: d, twin } = await uploadOne(f, R, api, t, { std: live.std, clauses: [live.clause] }); await api.update(live.id, { ...(twin ? { docs: [...new Set([...(live.docs || []), d.id])] } : {}), ai_status: "", history: withHist(live, t, `${twin ? "Attached" : "Uploaded"} ${d.name}`) }); api.toast(twin ? "This file is already in the library, so it was linked" : "Evidence uploaded and linked"); } catch { api.toast("Upload failed — try again"); }
    setBusy(false);
  };
  const save = () => {
    const ch = [];
    if (v.question.trim() && v.question.trim() !== live.question) ch.push("Question edited");
    if (v.legal_ref !== (live.legal_ref || "")) ch.push(`Legal reference: ${v.legal_ref || "—"}`);
    if (v.source !== (live.source || "")) ch.push(`Source: ${v.source || "—"}`);
    if (v.explanation !== (live.explanation || "")) ch.push("Explanation updated");
    if (v.reviewer !== (live.reviewer || "")) ch.push(`Reviewer: ${v.reviewer || "—"}`);
    if (v.status !== statusOf(live)) ch.push(`Status → ${STATUS.find((x) => x[0] === v.status)[1]}`);
    if (v.nc !== !!live.nc) ch.push(v.nc ? "Flagged as potential NC" : "NC flag cleared");
    if (v.issue_title !== (live.issue_title || "")) ch.push(`Issue title: ${v.issue_title || "—"}`);
    if (v.na !== !!live.na) ch.push(v.na ? `Not applicable: ${v.na_reason || "—"}` : "Applicable again");
    const { status, ...rest } = v;
    if (v.na && !v.na_reason.trim()) { setErr("Write why this requirement does not apply."); return; }
    if (status === "verified" && statusOf(live) !== "verified" && !can("verify")) { api.toast("Permission denied: this role cannot do that"); return; }
    api.update(live.id, { ...rest, question: v.question.trim() || live.question, ...statusFields(status, t), history: ch.length ? withHist(live, t, ...ch) : live.history || [] });
    onClose();
  };
  return (
    <Sheet onClose={onClose} title={<><span data-no-i18n>{stdName(live.std)} {live.clause}</span></>} sub={<span>{live.section}</span>} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={guard("edit", api, save)}>Save</Btn></>}>
        <textarea rows={2} value={v.question} onChange={(e) => setV({ ...v, question: e.target.value })} className="mt-1 w-full resize-none rounded-lg border border-transparent px-1 text-[17px] font-black leading-snug hover:border-slate-200 focus:border-emerald-400 focus:outline-none" aria-label="Question" />
        <div className="mt-1 flex flex-wrap items-center gap-2"><ProblemChip k={live.problem} />{p.fix && <span className="text-[12px] text-slate-500">{p.fix}</span>}</div>
        {live.check && <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-slate-600"><CheckChip v={live.check} /><SrcLink r={live} /></div>}
        {blocks && <button onClick={() => { onClose(); openAudit(blocks); }} className={`mt-2 flex w-full flex-wrap items-center gap-x-1.5 rounded-lg px-3 py-2 text-left text-[12px] font-semibold ${blocks.days <= 30 ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-700"}`}><AlertTriangle size={13} /><span>Blocks this audit</span>: <b><AuditName r={blocks} /></b> · <span className="tabular-nums">{fmt(blocks.date)}</span></button>}
        <div className="mt-4">
          <div className="text-[12px] font-black uppercase tracking-wider text-slate-500"><span>Evidence</span> <span className="tabular-nums">{live.ev.length}</span></div>
          <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {live.links.map(({ d, rev }) => { const late = docOutOfDate(d, t); return (
              <div key={d.id} className={`flex items-center gap-2 px-2.5 py-2 ${rev?.status === "rejected" ? "opacity-60" : ""}`}><TypeBadge ext={d.ext} />
                <div className="min-w-0 flex-1"><button type="button" onClick={() => openDoc(d.id)} className="break-words text-left text-[13px] font-bold hover:text-emerald-700 hover:underline" data-no-i18n>{d.name}</button>
                  <div className="text-[11.5px]"><span data-no-i18n className="text-slate-500">v{docVersion(d)}</span> · <span className={`font-bold ${late ? "text-rose-600" : "text-emerald-600"}`}>{late ? "Out of date" : "In date"}</span> · <span className={rev?.status === "accepted" ? "font-bold text-emerald-700" : rev?.status === "rejected" ? "font-bold text-rose-700" : "text-slate-500"}>{rev?.status === "accepted" ? "Accepted" : rev?.status === "rejected" ? "Turned down" : "Not reviewed"}</span></div></div>
                <ReviewBtns R={R} api={api} t={t} r={live} d={d} rev={rev} />
                <button onClick={guard("edit", api, () => detach(d))} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600" aria-label="Remove" title="Remove"><X size={14} /></button>
              </div>); })}
            {!live.links.length && <div className="px-3 py-3 text-[13px] text-rose-700">No evidence attached yet</div>}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={guard("edit", api, () => setPicking(!picking))} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12px] font-black text-emerald-700"><FolderOpen size={13} />Attach from Library</button>
            <button onClick={guard("upload", api, () => inp.current?.click())} disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[12px] font-black text-white disabled:opacity-60">{busy ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}Upload</button>
            <input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { up(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          {picking && <div className="mt-2"><DocPicker R={R} std={live.std} exclude={live.links.map((x) => x.d.id)} onPick={attach} /></div>}
        </div>
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Legal reference"><input value={v.legal_ref} onChange={(e) => setV({ ...v, legal_ref: e.target.value })} placeholder="e.g. Labour Law art. 139" className={inputCls} /></Field>
            <Field label="Source consulted"><input value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} placeholder="e.g. Factory legal register" className={inputCls} /></Field>
          </div>
          <Field label="Explanation"><textarea rows={3} value={v.explanation} onChange={(e) => setV({ ...v, explanation: e.target.value })} placeholder="How the factory meets this requirement" className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Reviewer"><input value={v.reviewer} onChange={(e) => setV({ ...v, reviewer: e.target.value })} placeholder="e.g. Keo Kanha" className={inputCls} /></Field>
            <div><div className="text-[12px] font-bold text-slate-600">Status</div>
              <div className="mt-1 flex overflow-hidden rounded-lg border border-slate-200">{STATUS.map(([k, l]) => <button key={k} onClick={() => setV({ ...v, status: k })} className={`flex-1 px-1.5 py-1.5 text-[11px] font-bold ${v.status === k ? (k === "verified" ? "bg-emerald-600 text-white" : k === "complete" ? "bg-sky-600 text-white" : "bg-orange-500 text-white") : "bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}</div></div>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={v.nc} onChange={(e) => setV({ ...v, nc: e.target.checked })} /><span>Potential non-conformity</span></label>
          {v.nc && <Field label="Issue title"><input value={v.issue_title} onChange={(e) => setV({ ...v, issue_title: e.target.value })} placeholder="e.g. Overtime above 2 h on Line 4" className={inputCls} /></Field>}
        </div>
        <label className="mt-3 flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={v.na} onChange={(e) => setV({ ...v, na: e.target.checked })} /><span>Not applicable to this factory</span></label>
        {v.na && <div className="mt-2"><Field label="Why it does not apply"><input value={v.na_reason} onChange={(e) => setV({ ...v, na_reason: e.target.value })} className={inputCls} /></Field><p className="mt-1 text-[11.5px] text-slate-500">It stays on the list but is not counted in the readiness.</p></div>}
        {err && <div role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{err}</div>}
        <div className="mt-5 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider text-slate-500"><History size={13} /><span>History</span></div>
          <div className="mt-2 space-y-1">
            {(live.history || []).length ? [...live.history].reverse().map((h, i) => <div key={i} className="text-[12px] text-slate-600">{h}</div>)
              : <div className="text-[12px] text-slate-400">No changes yet</div>}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Last updated <span className="tabular-nums">{fmt(String(live.updatedAt || "").slice(0, 10))}</span></p>
        </div>
    </Sheet>
  );
};

export const CheckChip = ({ v }) => <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${v === "Confirmed" ? "bg-emerald-100 text-emerald-800" : v === "Set by factory" ? "bg-slate-200 text-slate-700" : "bg-amber-100 text-amber-900"}`}>{v}</span>;
const SrcLink = ({ r }) => (r.src_url ? <a href={r.src_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"><span>{r.src_name}</span><ExternalLink size={12} /></a> : <span className="font-semibold">{r.src_name}</span>);
/** Where a checklist comes from, how many points are not confirmed, and that it is not complete. */
export const SchemeNote = ({ a }) => {
  const xs = a.rows.filter((r) => r.check);
  if (!xs.length) return null;
  const own = xs.every((r) => r.check === "Set by factory"); const ask = xs.filter((r) => r.check === "Needs checking").length;
  const src = [...new Map(xs.map((r) => [r.src_name, r])).values()];
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-700">
      <div className="flex flex-wrap items-center gap-2">{own ? <CheckChip v="Set by factory" /> : ask > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900"><span className="tabular-nums">{ask}</span> <span>points still need checking</span></span>}
        <span>{own ? "6S is a house method without one owner. These points are set by the factory, from its own 6S checklist." : "Written in our own words from what the scheme owner publishes. This list is not complete: check the owner's own text before an audit."}</span></div>
      {!own && <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">{src.map((r) => <SrcLink key={r.src_name} r={r} />)}</div>}
    </div>
  );
};

/** "Fix all": step through one priority group requirement by requirement. */
export const FixWizard = ({ group, R, t, api, onClose, openReq }) => {
  const [ids] = useState(() => group.reqs.map((r) => r.id));
  const [i, setI] = useState(0);
  const [v, setV] = useState({});
  const [busy, setBusy] = useState(false);
  const inp = useRef(null);
  const done = i >= ids.length;
  const live = !done ? R.reqs.find((r) => r.id === ids[i]) : null;
  const fixedN = ids.filter((id) => R.reqs.find((r) => r.id === id)?.problem !== group.k).length;
  const next = () => { setV({}); setI(i + 1); };
  const saveNext = () => {
    if (live) {
      const f = {}; const ch = [];
      if (v.legal_ref) { f.legal_ref = v.legal_ref; ch.push(`Legal reference: ${v.legal_ref}`); if (!live.source) f.source = "Factory legal register"; }
      if (v.source) { f.source = v.source; ch.push(`Source: ${v.source}`); }
      if (v.explanation) { f.explanation = v.explanation; ch.push("Explanation updated"); }
      if (v.issue_title) { f.issue_title = v.issue_title; ch.push(`Issue title: ${v.issue_title}`); }
      if (v.reviewed) { f.reviewed = true; f.ai_status = ""; ch.push("Status → Complete"); }
      if (v.clearNc) { f.nc = false; ch.push("NC flag cleared"); }
      if (ch.length) api.update(live.id, { ...f, history: withHist(live, t, ...ch) });
    }
    next();
  };
  const attach = (d) => api.update(live.id, { docs: [...new Set([...(live.docs || []), d.id])], ai_status: "", history: withHist(live, t, `Attached ${d.name}`) });
  const up = async (f) => {
    if (!f || !live) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { api.toast("Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB"); return; }
    setBusy(true); try { const { doc: d, twin } = await uploadOne(f, R, api, t, { std: live.std, clauses: [live.clause] }); await api.update(live.id, { ...(twin ? { docs: [...new Set([...(live.docs || []), d.id])] } : {}), ai_status: "", history: withHist(live, t, `${twin ? "Attached" : "Uploaded"} ${d.name}`) }); } catch { api.toast("Upload failed — try again"); } setBusy(false);
  };
  const k = group.k;
  return (
    <Modal title={<><span>Fix all</span> — <span>{PROBLEM[k].label}</span></>} onClose={onClose} wide>
      {!done ? (
        <div>
          <div className="flex items-center gap-2 text-[12px] text-slate-500"><span className="tabular-nums">{i + 1}</span> / <span className="tabular-nums">{ids.length}</span>
            <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${(i / ids.length) * 100}%` }} /></div>
            <span className="text-emerald-700"><span className="tabular-nums">{fixedN}</span> <span>fixed</span></span></div>
          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] font-black tracking-wider text-emerald-700"><span>{live.std}</span> · <span>{live.section}</span></div>
            <div className="mt-0.5 text-[15px] font-black"><span className="mr-1 font-mono text-slate-400">{live.clause}</span>{live.question}</div>
            <div className="mt-1.5 flex items-center gap-2">{live.problem === k ? <ProblemChip k={live.problem} /> : <span className="inline-flex items-center gap-1 text-[12px] font-black text-emerald-700"><CheckCircle2 size={14} /><span>Fixed</span> → <span>{PROBLEM[live.problem].label}</span></span>}
              <button onClick={() => openReq(live)} className="ml-auto text-[12px] font-bold text-emerald-700 hover:underline">Open the full requirement</button></div>
          </div>
          <div className="mt-3 space-y-2">
            <p className="text-[12px] text-slate-600">{PROBLEM[k].fix}</p>
            {["noAttach", "outOfDate", "lawOnly", "nc"].includes(k) && (
              <div>
                <div className="mb-1 flex items-center gap-2"><span className="text-[12px] font-bold text-slate-600">Attach from Library</span>
                  <button onClick={() => inp.current?.click()} disabled={busy} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[12px] font-black text-white disabled:opacity-60">{busy ? <RefreshCw size={12} className="animate-spin" /> : <Upload size={12} />}Upload</button>
                  <input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { up(e.target.files?.[0]); e.target.value = ""; }} /></div>
                {live.ev.length > 0 && <div className="mb-1 flex flex-wrap gap-1">{live.ev.map((d) => <span key={d.id} className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ring-1 ${docOutOfDate(d, t) ? "text-rose-700 ring-rose-200" : "text-emerald-700 ring-emerald-200"}`}><Paperclip size={10} />{d.name}</span>)}</div>}
                <DocPicker R={R} std={live.std} exclude={live.ev.map((d) => d.id)} onPick={attach} />
              </div>
            )}
            {k === "noLegal" && <Field label="Legal reference"><input value={v.legal_ref || ""} onChange={(e) => setV({ ...v, legal_ref: e.target.value })} placeholder="e.g. Labour Law art. 139" className={inputCls} /></Field>}
            {k === "noSource" && <Field label="Source consulted"><input value={v.source || ""} onChange={(e) => setV({ ...v, source: e.target.value })} placeholder="e.g. Factory legal register" className={inputCls} /></Field>}
            {(k === "noExpl" || k === "nc") && <Field label={k === "nc" ? "Corrective action" : "Explanation"}><textarea rows={2} value={v.explanation || ""} onChange={(e) => setV({ ...v, explanation: e.target.value })} className={inputCls} /></Field>}
            {k === "noIssue" && <Field label="Issue title"><input value={v.issue_title || ""} onChange={(e) => setV({ ...v, issue_title: e.target.value })} className={inputCls} /></Field>}
            {k === "review" && <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={!!v.reviewed} onChange={(e) => setV({ ...v, reviewed: e.target.checked })} /><span>Evidence reviewed</span></label>}
            {k === "nc" && <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={!!v.clearNc} onChange={(e) => setV({ ...v, clearNc: e.target.checked })} /><span>Close the NC (corrective action done)</span></label>}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={saveNext} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-black text-white hover:bg-emerald-700"><span>{i + 1 < ids.length ? "Save & next" : "Save & finish"}</span><ChevronRight size={14} /></button>
            <button onClick={next} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold"><SkipForward size={14} />Skip</button>
          </div>
        </div>
      ) : (
        <div className="py-4 text-center">
          <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
          <div className="mt-2 text-[17px] font-black"><span className="tabular-nums">{fixedN}</span> <span>of</span> <span className="tabular-nums">{ids.length}</span> <span>fixed</span></div>
          <button onClick={onClose} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-black text-white">Close</button>
        </div>
      )}
    </Modal>
  );
};

/** Run AI evidence check with per-requirement progress, then a summary with links. */
export const AICheck = ({ a, t, api, onClose, openReq }) => {
  const [rows] = useState(() => a.rows);
  const [ops] = useState(() => evidenceCheck(a, t));
  const [n, setN] = useState(0);
  const by = useMemo(() => new Map(ops.map((o) => [o.id, o])), [ops]);
  const total = rows.length;
  const saved = useRef(false);
  React.useEffect(() => {
    if (n >= total) { if (!saved.current) { saved.current = true; if (ops.length) api.bulk(ops); } return undefined; }
    const h = setTimeout(() => setN(n + 1), 90);
    return () => clearTimeout(h);
  }, [n, total, ops, api]);
  const res = (r) => { const o = by.get(r.id); return !o ? "none" : o.ai_status; };
  const verified = rows.filter((r) => res(r) === "verified");
  const issues = rows.filter((r) => res(r) !== "verified");
  const LBL = { verified: "Verified", not_relevant: "Not about this requirement", out_of_date: "Out of date", none: "No evidence attached" };
  return (
    <Modal title={<><span>AI evidence check</span> — <span>{a.name}</span></>} onClose={onClose} wide>
      <div className="flex items-center gap-2 text-[12px] text-slate-600"><Sparkles size={14} className="text-emerald-600" /><span>Checking</span> <span className="tabular-nums">{Math.min(n, total)}</span> / <span className="tabular-nums">{total}</span>
        <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(Math.min(n, total) / (total || 1)) * 100}%` }} /></div></div>
      {n >= total && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-emerald-50 p-3"><div className="text-2xl font-black tabular-nums text-emerald-700">{verified.length}</div><div className="text-[12px] font-bold text-emerald-800">verified</div></div>
          <div className="rounded-xl bg-rose-50 p-3"><div className="text-2xl font-black tabular-nums text-rose-700">{issues.length}</div><div className="text-[12px] font-bold text-rose-800">need attention</div></div>
        </div>
      )}
      <div className="mt-3 max-h-[46vh] space-y-0.5 overflow-auto">
        {rows.slice(0, Math.min(n, total)).map((r) => {
          const x = res(r);
          return (
            <button key={r.id} onClick={() => openReq(r)} className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[12px] hover:bg-slate-50">
              {x === "verified" ? <CheckCircle2 size={14} className="shrink-0 text-emerald-600" /> : <AlertTriangle size={14} className="shrink-0 text-orange-500" />}
              <span className="w-14 shrink-0 font-mono font-bold">{r.clause}</span><span className="min-w-0 flex-1 truncate">{r.question}</span>
              <span className={`shrink-0 font-bold ${x === "verified" ? "text-emerald-700" : "text-orange-600"}`}>{LBL[x]}</span>
            </button>
          );
        })}
      </div>
      {n >= total && <div className="mt-3 text-right"><button onClick={onClose} className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-black text-white">Done</button></div>}
    </Modal>
  );
};

/** Add Audit from a template · Edit Audit (name, date, auditor, add a requirement). */
export const AuditForm = ({ a, R, t, api, onClose, onCreated, edit }) => {
  const [v, setV] = useState(edit ? { name: a.name, audit_date: a.date || "", auditor: a.auditor || "" } : { tpl: "ISO 9001", name: "ISO 9001", audit_date: "", auditor: "" });
  const [rq, setRq] = useState({ section: "", clause: "", question: "", kw: "", legal_ref: "" });
  const [busy, setBusy] = useState(false);
  const keys = new Set(R.audits.map((x) => x.k));
  const uniq = (k) => { let x = k.trim() || "Audit"; let i = 2; while (keys.has(x)) x = `${k.trim()} (${i++})`; return x; };
  const create = async () => {
    setBusy(true);
    try {
      const std = uniq(v.name); const tp = TEMPLATES.find((x) => x.k === v.tpl);
      const reqs = templateReqs(v.tpl, R.reqs).map((r) => ({ kind: "audit_req", ...r, std, explanation: "", reviewed: true, nc: false, issue_title: "", ai_status: "", history: [`${stamp(t)} · Created from template ${v.tpl}`] }));
      await api.createMany([{ kind: "audit_plan", std, name: std, full: tp?.full || std, template: v.tpl, audit_date: v.audit_date, auditor: v.auditor }, ...reqs]);
      api.toast(`${std}: ${reqs.length} requirements added`); onCreated(std); onClose();
    } catch { api.toast("Could not save — try again"); }
    setBusy(false);
  };
  const saveEdit = async () => {
    setBusy(true);
    const f = { name: v.name.trim() || a.k, audit_date: v.audit_date, auditor: v.auditor };
    if (a.plan) await api.update(a.plan.id, f); else await api.create("audit_plan", { std: a.k, full: a.full, ...f });
    setBusy(false); onClose();
  };
  const addReq = () => {
    if (!rq.clause.trim() || !rq.question.trim()) return;
    api.create("audit_req", { ...rq, std: a.k, section: rq.section || "General", explanation: "", source: rq.legal_ref ? "Factory legal register" : "", reviewed: true, nc: false, issue_title: "", ai_status: "", history: [`${stamp(t)} · Added by hand`] });
    setRq({ section: rq.section, clause: "", question: "", kw: "", legal_ref: "" });
  };
  return (
    <Modal title={edit ? <><span>Edit Audit</span> — <span>{a.name}</span></> : "Add Audit"} onClose={onClose} wide={edit}>
      <div className="space-y-3">
        {!edit && <Field label="Template"><div className="flex flex-wrap gap-1.5">{TEMPLATES.map((x) => <button key={x.k} onClick={() => setV({ ...v, tpl: x.k, name: x.k === "Custom" ? "" : x.k })} className={`rounded-full border px-3 py-1 text-[12px] font-bold ${v.tpl === x.k ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600"}`}>{x.k}</button>)}</div>
          <p className="mt-1 text-[11px] font-normal text-slate-500"><span className="tabular-nums">{templateReqs(v.tpl, R.reqs).length}</span> <span>requirements will be added</span></p></Field>}
        <Field label="Audit name"><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. SMETA Brand A" className={inputCls} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Audit date"><input type="date" value={v.audit_date} onChange={(e) => setV({ ...v, audit_date: e.target.value })} className={inputCls} /></Field>
          <Field label="Auditor"><input value={v.auditor} onChange={(e) => setV({ ...v, auditor: e.target.value })} placeholder="e.g. Auditor Firm 1" className={inputCls} /></Field>
        </div>
        <button disabled={busy || (!edit && !v.name.trim())} onClick={edit ? saveEdit : create} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-black text-white disabled:opacity-50">{busy && <RefreshCw size={13} className="animate-spin" />}{edit ? "Save" : "Create audit"}</button>
        {edit && (
          <div className="mt-2 border-t border-slate-100 pt-3">
            <div className="mb-2 text-[12px] font-black uppercase tracking-wider text-slate-500">Add a requirement</div>
            <div className="grid grid-cols-3 gap-2"><Field label="Clause"><input value={rq.clause} onChange={(e) => setRq({ ...rq, clause: e.target.value })} className={inputCls} /></Field><div className="col-span-2"><Field label="Section"><input value={rq.section} onChange={(e) => setRq({ ...rq, section: e.target.value })} className={inputCls} /></Field></div></div>
            <div className="mt-2"><Field label="Question"><textarea rows={2} value={rq.question} onChange={(e) => setRq({ ...rq, question: e.target.value })} className={inputCls} /></Field></div>
            <div className="mt-2 grid grid-cols-2 gap-2"><Field label="Keywords (for matching documents)"><input value={rq.kw} onChange={(e) => setRq({ ...rq, kw: e.target.value })} placeholder="e.g. fire drill evacuation" className={inputCls} /></Field><Field label="Legal reference"><input value={rq.legal_ref} onChange={(e) => setRq({ ...rq, legal_ref: e.target.value })} className={inputCls} /></Field></div>
            <button disabled={!rq.clause.trim() || !rq.question.trim()} onClick={addReq} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12px] font-black text-emerald-700 disabled:opacity-50"><Plus size={13} />Add requirement</button>
          </div>
        )}
      </div>
    </Modal>
  );
};

