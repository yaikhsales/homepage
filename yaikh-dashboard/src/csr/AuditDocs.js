// CSR · Compliance › Audit Management › Control Audit Document (Gamini 2026-12-22: "add on function control audit
// document … improve of two image here"). Three tabs:
//   Library        — upload documents; each file is read in the browser, matched to a standard and its clauses by
//                    keyword rules (auditReadiness.categorise — no outside AI) and filed in that folder; folders show
//                    file count and coverage of the standard's requirements.
//   Audit readiness — All Audits list (readiness %, complete / incomplete / action needed), the evidence-readiness
//                    donut, KPI cards, problem breakdown, priority actions and the requirements; a requirement drawer
//                    to attach evidence, legal reference, explanation and review; "Run AI evidence check".
//   Communication  — factory ↔ auditor threads per standard / clause with attach-from-library.
//   Audit program  — (Gamini 2026-12-23) the year's audit schedule: year / month calendar and list, add / edit / delete,
//                    repeat yearly or every 6 months, due-in-30-days and overdue flags, a countdown to the next audit
//                    and "Prepare" → Audit readiness for that standard. Records: kind audit_sched.
// Records: /api/compliance kinds audit_req · audit_doc · audit_msg · audit_sched; files: /api/compliance/file (GridFS).
// Simulated TEST FACTORY CO LTD data only.
import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Upload, FolderOpen, Folder, FileText, FileSpreadsheet, Image as ImageIcon, Pencil, Trash2, Search, ChevronRight, ChevronDown, ChevronsLeft,
  Plus, Download, FileUp, RefreshCw, HelpCircle, ExternalLink, Sparkles, MessageSquare, Send, Paperclip, X, CheckCircle2, AlertTriangle, Cloud,
  CalendarClock, History, Filter, Wrench, Wand2, SkipForward, MoreHorizontal, RotateCcw,
} from "lucide-react";
import { STANDARDS, stdOf, PROBLEMS, PROBLEM, readiness, priorityActions, folders, categorise, pdfText, evidenceCheck, docOutOfDate, headOf, filterRows, TEMPLATES, templateReqs, FOLDER_ORDER, AUDIT_TYPES, SCHED_STATUS, REPEATS, projected, addMonths } from "./auditReadiness";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${+d} ${MON[+m - 1]} ${y}`; };
const kb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1e3))} KB`);
const OK_EXT = /\.(pdf|docx|xlsx|jpe?g|png)$/i;
const MAXB = 10 * 1024 * 1024;
const RISK = { Critical: "border-rose-200 bg-rose-50 text-rose-700", High: "border-orange-200 bg-orange-50 text-orange-700", Medium: "border-amber-200 bg-amber-50 text-amber-700" };
const RISK_BAR = { Critical: "bg-rose-600", High: "bg-orange-500", Medium: "bg-amber-400" };

const TypeBadge = ({ ext }) => {
  const e = String(ext || "").toLowerCase();
  const [c, I] = e === "pdf" ? ["bg-rose-50 text-rose-600", FileText] : e === "xlsx" ? ["bg-emerald-50 text-emerald-700", FileSpreadsheet] : e === "docx" ? ["bg-sky-50 text-sky-700", FileText] : ["bg-violet-50 text-violet-700", ImageIcon];
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${c}`}><I size={11} />{e === "jpeg" ? "jpg" : e}</span>;
};
const PctChip = ({ f }) => {
  if (!f.k) return <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-black text-amber-700"><span>{f.files.length ? "Review" : "0%"}</span> ⚠</span>;
  if (f.mixed) return <span className="rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-black text-slate-600" title={`${f.pct}%`}>Mixed</span>;
  const tone = f.pct >= 100 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : f.pct < 50 ? "border-amber-200 bg-amber-50 text-amber-700" : "border-sky-200 bg-sky-50 text-sky-700";
  return <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-black tabular-nums ${tone}`}>{f.pct}%{f.pct < 50 ? " ⚠" : ""}</span>;
};

// ───────────────────────────── upload pipeline (Library + requirement drawer) ─────────────────────────────
async function uploadOne(file, R, api, t, force) {
  const text = /\.pdf$/i.test(file.name) ? await pdfText(file) : "";
  const cat = force || categorise(file.name, text, R.reqs);
  const fd = new FormData(); fd.append("file", file);
  const r = await fetch("/api/compliance/file", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({ ok: false }));
  if (!r.ok) throw new Error(r.error || "upload failed");
  const rec = { name: file.name.slice(0, 160), ext: (file.name.split(".").pop() || "").toLowerCase(), size: file.size, std: cat.std, clauses: cat.clauses, doc_date: t, expires: "",
    uploaded_by: "Demo user", status: cat.std ? "Categorised" : "Uncategorised", file_id: r.file.id, url: r.file.url, extract: text.slice(0, 380), source: "upload" };
  return api.createRet("audit_doc", rec);
}

// ───────────────────────────── Library ─────────────────────────────
const Library = ({ R, t, api, openFolder, setOpenFolder }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [proc, setProc] = useState([]);
  const [drag, setDrag] = useState(false);
  const [q, setQ] = useState("");
  const [ren, setRen] = useState(null);
  const inp = useRef(null);
  const F = useMemo(() => folders(R, t), [R, t]);
  const cur = F.find((f) => f.k === openFolder) || F[0];
  const files = async (list) => {
    for (const file of Array.from(list || [])) {
      const key = `${file.name}-${Date.now()}-${Math.random()}`;
      if (!OK_EXT.test(file.name) || file.size > MAXB) { setProc((p) => [{ key, name: file.name, st: "bad" }, ...p]); continue; }
      setProc((p) => [{ key, name: file.name, st: "read" }, ...p]);
      try {
        const doc = await uploadOne(file, R, api, t);
        setProc((p) => p.map((x) => (x.key === key ? { ...x, st: doc.std ? "ok" : "none", std: doc.std } : x)));
        setOpenFolder(doc.std || "");
      } catch { setProc((p) => p.map((x) => (x.key === key ? { ...x, st: "err" } : x))); }
    }
  };
  const s = q.trim().toLowerCase();
  const hits = s ? R.docs.filter((d) => `${d.name} ${(d.clauses || []).join(" ")} ${d.std}`.toLowerCase().includes(s)) : null;
  const FileRow = ({ d }) => {
    const late = d.std && docOutOfDate(d, t);
    return (
      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 hover:bg-slate-100">
        <TypeBadge ext={d.ext} />
        {ren === d.id ? (
          <input autoFocus defaultValue={d.name} onBlur={(e) => { const v = e.target.value.trim(); setRen(null); if (v && v !== d.name) api.update(d.id, { name: v }); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setRen(null); }} className="min-w-0 flex-1 rounded border border-indigo-300 px-1.5 py-0.5 text-[13px]" />
        ) : d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800 hover:text-indigo-700 hover:underline">{d.name}</a>
          : <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800" title={d.name}>{d.name}</span>}
        <span className="hidden whitespace-nowrap text-[11px] text-slate-500 tabular-nums lg:inline">{fmt(d.doc_date)}{d.expires ? <> · <span>expires</span> {fmt(d.expires)}</> : null} · {kb(d.size)}</span>
        {(d.clauses || []).slice(0, 3).map((c) => <span key={c} className="hidden rounded bg-white px-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200 xl:inline">{c}</span>)}
        <button onClick={() => setRen(d.id)} className="rounded p-1 text-slate-400 hover:bg-white hover:text-indigo-600" aria-label="Rename"><Pencil size={13} /></button>
        <select value={d.std || ""} onChange={(e) => api.update(d.id, { std: e.target.value, status: e.target.value ? "Categorised" : "Uncategorised" })} className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[11px] font-bold text-emerald-700" title="Move to folder">
          <option value="">Uncategorised</option>{STANDARDS.map((x) => <option key={x.k} value={x.k}>{x.folder}</option>)}
        </select>
        <span className={`h-2 w-2 shrink-0 rounded-full ${!d.std ? "bg-slate-300" : late ? "bg-rose-500" : "bg-emerald-500"}`} title={!d.std ? "Uncategorised" : late ? "Out of date" : "In date"} />
        <button onClick={() => api.removeDoc(d)} className="rounded p-1 text-slate-300 hover:bg-white hover:text-rose-600" aria-label="Delete"><Trash2 size={13} /></button>
      </div>
    );
  };
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      {collapsed ? (
        <button onClick={() => setCollapsed(false)} className="self-start rounded-full border-2 border-emerald-300 bg-white p-2 text-emerald-700 shadow-sm" aria-label="Show upload"><ChevronsLeft size={16} className="rotate-180" /></button>
      ) : (
        <section className="w-full shrink-0 rounded-2xl bg-white p-4 text-slate-900 shadow-sm lg:w-80">
          <div className="flex items-start"><h3 className="mr-auto text-[16px] font-black">Upload Documents</h3><button onClick={() => setCollapsed(true)} className="rounded-full border-2 border-emerald-300 p-1 text-emerald-700" aria-label="Hide upload"><ChevronsLeft size={14} /></button></div>
          <p className="mt-1 text-[13px] text-slate-600">AI will read each file, match it to your compliance standards, and sort it into the right folder automatically</p>
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); files(e.dataTransfer.files); }}
            className={`mt-3 flex flex-col items-center rounded-xl border-2 border-dashed px-3 py-6 text-center ${drag ? "border-emerald-500 bg-emerald-50" : "border-emerald-300"}`}>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Upload size={22} /></span>
            <div className="mt-2 text-[14px] font-black">Drop files here</div>
            <div className="text-[11px] text-slate-500">PDF, DOCX, XLSX, JPG, PNG supported · up to 10 MB each</div>
            <button onClick={() => inp.current?.click()} className="mt-3 rounded-lg bg-emerald-800 px-4 py-2 text-[13px] font-black text-white hover:bg-emerald-700">Browse Files</button>
            <input ref={inp} type="file" multiple accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { files(e.target.files); e.target.value = ""; }} />
            <div className="my-3 flex w-full items-center gap-2 text-[10px] text-slate-400"><span className="h-px flex-1 bg-slate-200" /><span>or connect cloud storage</span><span className="h-px flex-1 bg-slate-200" /></div>
            <div className="grid w-full grid-cols-2 gap-2">
              {["Google Drive", "OneDrive"].map((x) => <button key={x} onClick={() => api.toast("Cloud storage connects in production — demo only")} className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-2 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"><Cloud size={12} />{x}</button>)}
            </div>
          </div>
          {proc.length > 0 && (
            <div className="mt-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500"><span>Processing</span> (<span className="tabular-nums">{proc.length}</span> <span>{proc.length === 1 ? "file" : "files"}</span>)</div>
              <div className="mt-2 space-y-1.5">
                {proc.slice(0, 6).map((p) => (
                  <div key={p.key} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${p.st === "ok" ? "bg-emerald-50" : p.st === "read" ? "bg-sky-50" : "bg-amber-50"}`}>
                    <TypeBadge ext={p.name.split(".").pop()} />
                    <div className="min-w-0 flex-1"><div className="truncate text-[12px] font-bold">{p.name}</div>
                      <div className="text-[11px]">{p.st === "read" ? <span className="text-sky-700">Reading and matching…</span> : p.st === "ok" ? <span className="text-emerald-700">✓ <span>Categorised</span> → {stdOf(p.std)?.folder || p.std}</span> : p.st === "none" ? <span className="text-amber-700">Uncategorised — move it to a folder</span> : p.st === "bad" ? <span className="text-amber-700">Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB</span> : <span className="text-rose-700">Upload failed — try again</span>}</div></div>
                    {p.st === "ok" ? <CheckCircle2 size={16} className="text-emerald-600" /> : p.st === "read" ? <RefreshCw size={14} className="animate-spin text-sky-600" /> : <AlertTriangle size={14} className="text-amber-600" />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
      <section className="min-w-0 flex-1 rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
        <div className="flex flex-wrap items-start gap-2">
          <div className="mr-auto"><h3 className="text-[16px] font-black">Document Library</h3>
            <div className="text-[11px] text-slate-500"><span className="tabular-nums">{R.docs.length}</span> <span>documents</span> · <span>Auto-organised by AI</span> · <span>Click a folder to view its files</span></div></div>
          <label className="relative"><Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files..." className="w-56 rounded-lg border border-slate-200 py-1.5 pl-8 pr-2 text-[13px] focus:border-emerald-400 focus:outline-none" /></label>
        </div>
        {hits ? (
          <div className="mt-3 space-y-1.5">{hits.length ? hits.map((d) => <FileRow key={d.id} d={d} />) : <div className="py-6 text-center text-[13px] text-slate-400">No file matches</div>}</div>
        ) : (
          <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-start">
            <div className="w-full shrink-0 space-y-1.5 md:w-60">
              {F.map((f) => {
                const on = cur && cur.k === f.k;
                const warn = !f.k || f.pct < 50;
                return (
                  <button key={f.k || "un"} onClick={() => setOpenFolder(f.k)} className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left ${on ? "border-emerald-400 ring-2 ring-emerald-100" : warn ? "border-amber-200" : "border-slate-200 hover:border-slate-300"}`}>
                    <Folder size={15} className={warn ? "text-amber-500" : "text-emerald-600"} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-bold" title={f.full}>{f.label}{f.k ? <span className="font-normal text-slate-500"> — {f.full}</span> : null}</span>
                    <span className="text-[11px] text-slate-500 tabular-nums">{f.files.length}</span><PctChip f={f} />
                    {on && <ChevronRight size={13} className="text-emerald-600" />}
                  </button>
                );
              })}
            </div>
            {cur && (
              <div className="min-w-0 flex-1 rounded-xl border border-slate-200 p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px]"><FolderOpen size={15} className="text-emerald-600" /><b>{cur.label}{cur.k ? <> — {cur.full}</> : null}</b>
                  <span className="text-slate-500">· <span className="tabular-nums">{cur.files.length}</span> <span>{cur.files.length === 1 ? "file in this folder" : "files in this folder"}</span></span>
                  {cur.k && <span className="ml-auto text-[11px] text-slate-500"><span className="tabular-nums">{cur.covered}</span>/<span className="tabular-nums">{cur.total}</span> <span>requirements covered</span></span>}</div>
                <div className="space-y-1.5">{cur.files.length ? [...cur.files].sort((a, b) => String(b.doc_date).localeCompare(String(a.doc_date))).map((d) => <FileRow key={d.id} d={d} />) : <div className="py-6 text-center text-[13px] text-slate-400">No files yet — upload or move one here</div>}</div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

// ───────────────────────────── Audit readiness ─────────────────────────────
const Bar3 = ({ a, h = "h-1.5" }) => (
  <div className={`flex ${h} w-full overflow-hidden rounded-full bg-slate-100`}>
    <span className="bg-emerald-500" style={{ width: `${(a.complete / (a.total || 1)) * 100}%` }} />
    <span className="bg-orange-500" style={{ width: `${(a.work / (a.total || 1)) * 100}%` }} />
    <span className="bg-rose-500" style={{ width: `${(a.missing / (a.total || 1)) * 100}%` }} />
  </div>
);
const Donut = ({ pct }) => {
  const r = 60, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 150 150" className="h-36 w-36">
      <circle cx="75" cy="75" r={r} fill="none" stroke="#f1f5f9" strokeWidth="12" />
      <circle cx="75" cy="75" r={r} fill="none" stroke={pct >= 80 ? "#10b981" : pct >= 50 ? "#f97316" : "#e11d48"} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 75 75)" />
      <text x="75" y="84" textAnchor="middle" className="fill-slate-900" style={{ fontSize: 28, fontWeight: 900 }}>{Math.round(pct)}%</text>
    </svg>
  );
};
const Modal = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
    <div onClick={(e) => e.stopPropagation()} className={`max-h-[90vh] w-full overflow-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
      <div className="mb-3 flex items-center"><h3 className="mr-auto text-[17px] font-black">{title}</h3><button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
      {children}
    </div>
  </div>
);
const Field = ({ label, children }) => <label className="block text-[12px] font-bold text-slate-600"><span>{label}</span><div className="mt-1">{children}</div></label>;
const inputCls = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] font-normal text-slate-900 focus:border-indigo-400 focus:outline-none";

// "Now" stamp for a requirement's history (Phnom Penh time).
const stamp = (t) => `${t} ${new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16)}`;
const withHist = (live, t, ...lines) => [...(live.history || []), ...lines.map((x) => `${stamp(t)} · ${x}`)].slice(-30);
const STATUS = [["review", "Needs review"], ["complete", "Complete"], ["verified", "Verified"]];
const statusOf = (r) => (r.ai_status === "verified" ? "verified" : r.reviewed === false ? "review" : "complete");
const statusFields = (st, t) => (st === "verified" ? { reviewed: true, ai_status: "verified", ai_at: t } : st === "review" ? { reviewed: false, ai_status: "" } : { reviewed: true, ai_status: "" });
const ProblemChip = ({ k }) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold"><span className={`h-2 w-2 shrink-0 rounded-full ${PROBLEM[k].dot}`} /><span>{PROBLEM[k].label}</span></span>;

/** Countdown to the audit date: "Audit in 30 days" (red ≤ 14 days, orange ≤ 45). */
const Countdown = ({ a }) => {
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
          <button key={d.id} onClick={() => onPick(d)} className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[12px] hover:bg-indigo-50"><TypeBadge ext={d.ext} /><span className="min-w-0 flex-1 truncate">{d.name}</span>
            {d.std && <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500">{stdOf(d.std)?.folder || d.std}</span>}<Plus size={12} className="shrink-0 text-indigo-600" /></button>
        )) : <div className="px-2 py-2 text-[12px] text-slate-400">Nothing found</div>}
      </div>
    </div>
  );
};

const ReqDrawer = ({ req, R, t, api, onClose }) => {
  const live = R.reqs.find((r) => r.id === req.id) || req;
  const [v, setV] = useState({ question: live.question || "", legal_ref: live.legal_ref || "", source: live.source || "", explanation: live.explanation || "", reviewer: live.reviewer || "", status: statusOf(live), nc: !!live.nc, issue_title: live.issue_title || "" });
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const inp = useRef(null);
  const p = PROBLEM[live.problem];
  const attach = (d) => { api.update(live.id, { docs: [...new Set([...(live.docs || []), d.id])], ai_status: "", history: withHist(live, t, `Attached ${d.name}`) }); setPicking(false); };
  const detach = (d) => {
    if ((live.docs || []).includes(d.id)) api.update(live.id, { docs: (live.docs || []).filter((x) => x !== d.id), history: withHist(live, t, `Removed ${d.name}`) });
    else { api.update(d.id, { clauses: (d.clauses || []).filter((c) => c !== live.clause) }); api.update(live.id, { history: withHist(live, t, `Removed ${d.name}`) }); }
  };
  const up = async (f) => {
    if (!f) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { api.toast("Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB"); return; }
    setBusy(true);
    try { const d = await uploadOne(f, R, api, t, { std: live.std, clauses: [live.clause] }); api.update(live.id, { history: withHist(live, t, `Uploaded ${d.name}`) }); api.toast("Evidence uploaded and linked"); } catch { api.toast("Upload failed — try again"); }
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
    const { status, ...rest } = v;
    api.update(live.id, { ...rest, question: v.question.trim() || live.question, ...statusFields(status, t), history: ch.length ? withHist(live, t, ...ch) : live.history || [] });
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[250] flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-xl overflow-auto bg-white p-5 text-slate-900 shadow-2xl">
        <div className="flex items-start gap-2">
          <div className="mr-auto text-[11px] font-black tracking-wider text-indigo-700"><span>{live.std}</span> · <span>{live.section}</span> · <span className="tabular-nums">{live.clause}</span></div>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
        </div>
        <textarea rows={2} value={v.question} onChange={(e) => setV({ ...v, question: e.target.value })} className="mt-1 w-full resize-none rounded-lg border border-transparent px-1 text-[17px] font-black leading-snug hover:border-slate-200 focus:border-indigo-400 focus:outline-none" aria-label="Question" />
        <div className="mt-1 flex flex-wrap items-center gap-2"><ProblemChip k={live.problem} />{p.fix && <span className="text-[12px] text-slate-500">{p.fix}</span>}</div>
        <div className="mt-4">
          <div className="text-[12px] font-black uppercase tracking-wider text-slate-500"><span>Evidence</span> (<span className="tabular-nums">{live.ev.length}</span>)</div>
          <div className="mt-2 space-y-1.5">
            {live.ev.length ? live.ev.map((d) => (
              <div key={d.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"><TypeBadge ext={d.ext} />
                {d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[13px] font-semibold hover:underline">{d.name}</a> : <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{d.name}</span>}
                <span className={`text-[11px] font-bold ${docOutOfDate(d, t) ? "text-rose-600" : "text-emerald-600"}`}>{docOutOfDate(d, t) ? "Out of date" : "In date"}</span>
                <button onClick={() => detach(d)} className="rounded p-1 text-slate-400 hover:text-rose-600" aria-label="Remove"><X size={13} /></button>
              </div>
            )) : <div className="rounded-lg border border-dashed border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">No evidence attached yet</div>}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => setPicking(!picking)} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[12px] font-black text-indigo-700"><FolderOpen size={13} />Attach from Library</button>
            <button onClick={() => inp.current?.click()} disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[12px] font-black text-white disabled:opacity-60">{busy ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}Upload</button>
            <input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { up(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          {picking && <div className="mt-2"><DocPicker R={R} std={live.std} exclude={live.ev.map((d) => d.id)} onPick={attach} /></div>}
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
        <div className="mt-5 flex gap-2">
          <button onClick={save} className="rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white hover:bg-indigo-700">Save</button>
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold">Cancel</button>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider text-slate-500"><History size={13} /><span>History</span></div>
          <div className="mt-2 space-y-1">
            {(live.history || []).length ? [...live.history].reverse().map((h, i) => <div key={i} className="text-[12px] text-slate-600">{h}</div>)
              : <div className="text-[12px] text-slate-400">No changes yet</div>}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Last updated <span className="tabular-nums">{fmt(String(live.updatedAt || "").slice(0, 10))}</span></p>
        </div>
      </aside>
    </div>
  );
};

/** "Fix all": step through one priority group requirement by requirement. */
const FixWizard = ({ group, R, t, api, onClose, openReq }) => {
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
    setBusy(true); try { const d = await uploadOne(f, R, api, t, { std: live.std, clauses: [live.clause] }); api.update(live.id, { history: withHist(live, t, `Uploaded ${d.name}`) }); } catch { api.toast("Upload failed — try again"); } setBusy(false);
  };
  const k = group.k;
  return (
    <Modal title={<><span>Fix all</span> — <span>{PROBLEM[k].label}</span></>} onClose={onClose} wide>
      {!done ? (
        <div>
          <div className="flex items-center gap-2 text-[12px] text-slate-500"><span className="tabular-nums">{i + 1}</span> / <span className="tabular-nums">{ids.length}</span>
            <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-500" style={{ width: `${(i / ids.length) * 100}%` }} /></div>
            <span className="text-emerald-700"><span className="tabular-nums">{fixedN}</span> <span>fixed</span></span></div>
          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] font-black tracking-wider text-indigo-700"><span>{live.std}</span> · <span>{live.section}</span></div>
            <div className="mt-0.5 text-[15px] font-black"><span className="mr-1 font-mono text-slate-400">{live.clause}</span>{live.question}</div>
            <div className="mt-1.5 flex items-center gap-2">{live.problem === k ? <ProblemChip k={live.problem} /> : <span className="inline-flex items-center gap-1 text-[12px] font-black text-emerald-700"><CheckCircle2 size={14} /><span>Fixed</span> → <span>{PROBLEM[live.problem].label}</span></span>}
              <button onClick={() => openReq(live)} className="ml-auto text-[12px] font-bold text-indigo-700 hover:underline">Open the full requirement</button></div>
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
            <button onClick={saveNext} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white hover:bg-indigo-700"><span>{i + 1 < ids.length ? "Save & next" : "Save & finish"}</span><ChevronRight size={14} /></button>
            <button onClick={next} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold"><SkipForward size={14} />Skip</button>
          </div>
        </div>
      ) : (
        <div className="py-4 text-center">
          <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
          <div className="mt-2 text-[17px] font-black"><span className="tabular-nums">{fixedN}</span> <span>of</span> <span className="tabular-nums">{ids.length}</span> <span>fixed</span></div>
          <button onClick={onClose} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white">Close</button>
        </div>
      )}
    </Modal>
  );
};

/** Run AI evidence check with per-requirement progress, then a summary with links. */
const AICheck = ({ a, t, api, onClose, openReq }) => {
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
      <div className="flex items-center gap-2 text-[12px] text-slate-600"><Sparkles size={14} className="text-indigo-600" /><span>Checking</span> <span className="tabular-nums">{Math.min(n, total)}</span> / <span className="tabular-nums">{total}</span>
        <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-500 transition-all" style={{ width: `${(Math.min(n, total) / (total || 1)) * 100}%` }} /></div></div>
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
      {n >= total && <div className="mt-3 text-right"><button onClick={onClose} className="rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white">Done</button></div>}
    </Modal>
  );
};

/** Add Audit from a template · Edit Audit (name, date, auditor, add a requirement). */
const AuditForm = ({ a, R, t, api, onClose, onCreated, edit }) => {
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
        {!edit && <Field label="Template"><div className="flex flex-wrap gap-1.5">{TEMPLATES.map((x) => <button key={x.k} onClick={() => setV({ ...v, tpl: x.k, name: x.k === "Custom" ? "" : x.k })} className={`rounded-full border px-3 py-1 text-[12px] font-bold ${v.tpl === x.k ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}>{x.k}</button>)}</div>
          <p className="mt-1 text-[11px] font-normal text-slate-500"><span className="tabular-nums">{templateReqs(v.tpl, R.reqs).length}</span> <span>requirements will be added</span></p></Field>}
        <Field label="Audit name"><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. SMETA Brand A" className={inputCls} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Audit date"><input type="date" value={v.audit_date} onChange={(e) => setV({ ...v, audit_date: e.target.value })} className={inputCls} /></Field>
          <Field label="Auditor"><input value={v.auditor} onChange={(e) => setV({ ...v, auditor: e.target.value })} placeholder="e.g. Auditor Firm 1" className={inputCls} /></Field>
        </div>
        <button disabled={busy || (!edit && !v.name.trim())} onClick={edit ? saveEdit : create} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white disabled:opacity-50">{busy && <RefreshCw size={13} className="animate-spin" />}{edit ? "Save" : "Create audit"}</button>
        {edit && (
          <div className="mt-2 border-t border-slate-100 pt-3">
            <div className="mb-2 text-[12px] font-black uppercase tracking-wider text-slate-500">Add a requirement</div>
            <div className="grid grid-cols-3 gap-2"><Field label="Clause"><input value={rq.clause} onChange={(e) => setRq({ ...rq, clause: e.target.value })} className={inputCls} /></Field><div className="col-span-2"><Field label="Section"><input value={rq.section} onChange={(e) => setRq({ ...rq, section: e.target.value })} className={inputCls} /></Field></div></div>
            <div className="mt-2"><Field label="Question"><textarea rows={2} value={rq.question} onChange={(e) => setRq({ ...rq, question: e.target.value })} className={inputCls} /></Field></div>
            <div className="mt-2 grid grid-cols-2 gap-2"><Field label="Keywords (for matching documents)"><input value={rq.kw} onChange={(e) => setRq({ ...rq, kw: e.target.value })} placeholder="e.g. fire drill evacuation" className={inputCls} /></Field><Field label="Legal reference"><input value={rq.legal_ref} onChange={(e) => setRq({ ...rq, legal_ref: e.target.value })} className={inputCls} /></Field></div>
            <button disabled={!rq.clause.trim() || !rq.question.trim()} onClick={addReq} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[12px] font-black text-indigo-700 disabled:opacity-50"><Plus size={13} />Add requirement</button>
          </div>
        )}
      </div>
    </Modal>
  );
};

/** The filtered requirement list (opened by a section, a KPI card, a bar segment, a breakdown row or a problem tag). */
const ReqList = ({ rows, onOpen, title, onClear, boxRef }) => (
  <div ref={boxRef} className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm ring-2 ring-indigo-200">
    <div className="mb-2 flex items-center gap-2"><Filter size={15} className="text-indigo-600" /><h3 className="text-[15px] font-black">{title}</h3><span className="rounded-full bg-slate-100 px-2 text-[12px] font-bold tabular-nums">{rows.length}</span>
      <button onClick={onClear} className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold text-slate-500 hover:bg-slate-100"><X size={13} />Clear filter</button></div>
    {rows.length ? (
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="hidden grid-cols-[64px_minmax(0,1fr)_170px_48px_96px_64px] gap-2 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-500 md:grid"><span>Clause</span><span>Question</span><span>Status</span><span>Files</span><span>Last updated</span><span /></div>
        {rows.map((r) => (
          <div key={r.id} onClick={() => onOpen(r)} className="grid cursor-pointer grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-2 border-t border-slate-100 px-3 py-1.5 text-[13px] hover:bg-indigo-50/50 md:grid-cols-[64px_minmax(0,1fr)_170px_48px_96px_64px]">
            <span className="font-mono text-[12px] font-bold">{r.clause}</span>
            <span className="truncate">{r.question}</span>
            <span className="hidden md:block"><ProblemChip k={r.problem} /></span>
            <span className="hidden items-center gap-1 text-[12px] text-slate-500 md:inline-flex"><Paperclip size={11} /><span className="tabular-nums">{r.ev.length}</span></span>
            <span className="hidden text-[12px] text-slate-500 tabular-nums md:block">{fmt(String(r.updatedAt || "").slice(0, 10))}</span>
            <button onClick={(e) => { e.stopPropagation(); onOpen(r); }} className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-black text-white hover:bg-indigo-700"><Wrench size={11} />Fix</button>
          </div>
        ))}
      </div>
    ) : <div className="rounded-xl bg-emerald-50 px-3 py-3 text-[13px] font-bold text-emerald-700">✓ Nothing here</div>}
  </div>
);

const Readiness = ({ R, t, api, sel, setSel, openReq, setOpenReq, setTab, setOpenFolder }) => {
  const a = R.audits.find((x) => x.k === sel) || R.audits[0];
  const [open, setOpen] = useState({});
  const [how, setHow] = useState(false);
  const [help, setHelp] = useState(false);
  const [allGroups, setAllGroups] = useState(false);
  const [showAll, setShowAll] = useState({});
  const [modal, setModal] = useState(null);
  const [menu, setMenu] = useState("");
  const [q, setQ] = useState("");
  const [filt, setFilt] = useState(null);
  const [wiz, setWiz] = useState(null);
  const [ai, setAi] = useState(false);
  const [resetting, setResetting] = useState(false);
  const imp = useRef(null);
  const listRef = useRef(null);
  React.useEffect(() => { if (filt && listRef.current) listRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [filt]);
  if (!a) return <div className="rounded-2xl bg-white p-6 text-slate-500">No audits yet</div>;
  const pick = (k, f = null) => { setSel(k); setFilt(f); };
  const F = (f) => setFilt(f);
  const groups = priorityActions(a);
  const lastRun = a.rows.map((r) => r.ai_at).filter(Boolean).sort().pop();
  const exportXlsx = async () => {
    const XLSX = await import("xlsx");
    const rows = a.rows.map((r) => ({ Audit: r.std, Section: r.section, Clause: r.clause, Question: r.question, Status: PROBLEM[r.problem].label, Evidence: r.ev.map((d) => d.name).join("; "), "Legal reference": r.legal_ref || "", Explanation: r.explanation || "", Reviewer: r.reviewer || "" }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), a.k.slice(0, 30)); XLSX.writeFile(wb, `${a.k} evidence readiness ${t}.xlsx`); setMenu("");
  };
  const exportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" }); let y = 48;
    doc.setFontSize(15); doc.text(`${a.name} — evidence readiness ${a.pct}% (${a.complete}/${a.total})`, 40, y); y += 18;
    doc.setFontSize(9); doc.text(`TEST FACTORY CO LTD · ${t}${a.date ? ` · audit ${a.date}` : ""} · simulated demo data · not an audit score`, 40, y); y += 16;
    doc.text(`Complete ${a.complete} · Missing evidence ${a.missing} · Needs work ${a.work} · Verified ${a.verified}`, 40, y); y += 20;
    for (const g of groups) { const line = `${g.risk} — ${g.reqs.length} ${headOf(g, g.reqs.length)}: ${g.reqs.map((r) => r.clause).join(", ")}`; const ls = doc.splitTextToSize(line, 515); doc.text(ls, 40, y); y += ls.length * 12 + 2; }
    y += 10;
    for (const r of a.rows) { const lines = doc.splitTextToSize(`${r.clause}  ${r.question}  —  ${PROBLEM[r.problem].label}${r.ev.length ? ` · ${r.ev.length} file(s)` : ""}`, 515); if (y + lines.length * 12 > 800) { doc.addPage(); y = 48; } doc.text(lines, 40, y); y += lines.length * 12 + 4; }
    doc.save(`${a.k} evidence readiness ${t}.pdf`); setMenu("");
  };
  const template = async () => {
    const XLSX = await import("xlsx");
    const rows = [{ Audit: a.k, Section: "1. Example section", Clause: "1.1", Question: "Example requirement question?", Keywords: "policy procedure", "Legal reference": "Labour Law art. 0" }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Requirements"); XLSX.writeFile(wb, "Audit requirements import template.xlsx"); setMenu("");
  };
  const importFile = async (f) => {
    if (!f) return;
    try {
      const XLSX = await import("xlsx"); const wb = XLSX.read(await f.arrayBuffer()); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      const pickK = (r, ...ks) => { for (const k of Object.keys(r)) if (ks.some((x) => k.toLowerCase().startsWith(x))) return String(r[k]).trim(); return ""; };
      const list = rows.slice(0, 150).map((r) => ({ std: pickK(r, "audit", "standard") || a.k, section: pickK(r, "section") || "Imported", clause: pickK(r, "clause", "no"), question: pickK(r, "question", "requirement"), kw: pickK(r, "keyword"), legal_ref: pickK(r, "legal") })).filter((x) => x.clause && x.question);
      if (!list.length) { api.toast("No rows found — use the Excel template"); return; }
      await api.createMany(list.map((x) => ({ kind: "audit_req", ...x, explanation: "", source: x.legal_ref ? "Imported" : "", reviewed: true, nc: false, issue_title: "", ai_status: "", history: [`${stamp(t)} · Imported from ${f.name}`] })));
      api.toast(`${list.length} requirements imported`); pick(list[0].std);
    } catch { api.toast("Could not read that file — use the Excel template"); }
  };
  const reset = async () => {
    setResetting(true);
    try { await api.resetAudit(); setFilt(null); setSel("GMP"); api.toast("Demo data restored"); } catch { api.toast("Could not reset — try again"); }
    setResetting(false); setModal(null);
  };
  const s = q.trim().toLowerCase();
  const found = s ? [...R.reqs.filter((r) => `${r.clause} ${r.question} ${r.std}`.toLowerCase().includes(s)).slice(0, 8).map((r) => ({ type: "req", r })), ...R.docs.filter((d) => d.name.toLowerCase().includes(s)).slice(0, 5).map((d) => ({ type: "doc", d }))] : [];
  const Btn = ({ I, children, onClick, tone = "" }) => <button onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold hover:bg-slate-50 ${tone}`}><I size={14} />{children}</button>;
  const Menu = ({ id, children }) => menu === id && <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-lg border border-slate-200 bg-white py-1 shadow-lg" onMouseLeave={() => setMenu("")}>{children}</div>;
  const MI = ({ onClick, children }) => <button onClick={onClick} className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-slate-50">{children}</button>;
  const COLS = [["nc", "outOfDate", "noExpl", "complete"], ["noAttach", "review", "noSource", "verified"], ["lawOnly", "noLegal", "noIssue"]];
  const GROUP_LBL = { complete: "Complete", work: "Needs work", missing: "Missing evidence" };
  const fTitle = !filt ? "" : filt.kind === "section" ? filt.v : filt.kind === "group" ? GROUP_LBL[filt.v] : filt.kind === "problem" ? PROBLEM[filt.v].label : "All requirements";
  const isF = (kind, v) => filt && filt.kind === kind && filt.v === v;
  const pctTxt = (n) => `${Math.round(n * 10) / 10}%`;
  return (
    <div className="space-y-3">
      <section className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 text-slate-900 shadow-sm">
        <Btn I={Plus} onClick={() => setModal({ type: "add" })}>Add Audit</Btn>
        <div className="relative"><Btn I={FileUp} onClick={() => setMenu(menu === "imp" ? "" : "imp")}>Import</Btn>
          <Menu id="imp"><MI onClick={() => { setMenu(""); imp.current?.click(); }}>Import Excel (.xlsx / .csv)</MI><MI onClick={template}>Download Excel template</MI></Menu></div>
        <input ref={imp} type="file" accept=".xlsx,.csv" className="hidden" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
        <Btn I={RefreshCw} tone="text-indigo-700" onClick={() => api.toast("Drive sync connects in production — demo only")}>Sync to Drive</Btn>
        <div className="relative"><Btn I={Download} onClick={() => setMenu(menu === "exp" ? "" : "exp")}>Export</Btn>
          <Menu id="exp"><MI onClick={exportXlsx}>Excel (.xlsx)</MI><MI onClick={exportPdf}>PDF</MI></Menu></div>
        <Btn I={Pencil} tone="text-emerald-700" onClick={() => setModal({ type: "edit" })}>Edit Audit</Btn>
        <button onClick={() => setHelp(!help)} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white" aria-label="Help"><HelpCircle size={17} /></button>
        <div className="relative"><button onClick={() => setMenu(menu === "more" ? "" : "more")} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="More"><MoreHorizontal size={16} /></button>
          <Menu id="more"><MI onClick={() => { setMenu(""); setModal({ type: "reset" }); }}><span className="inline-flex items-center gap-1.5 text-rose-700"><RotateCcw size={13} />Reset demo data</span></MI></Menu></div>
        <div className="relative ml-auto">
          <label className="relative block"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files or questions" className="w-64 rounded-full border border-slate-200 py-1.5 pl-3 pr-8 text-[13px] focus:border-indigo-400 focus:outline-none" /><Search size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-indigo-600" /></label>
          {s && (
            <div className="absolute right-0 top-full z-30 mt-1 w-96 rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
              {found.length ? found.map((x) => x.type === "req" ? (
                <button key={x.r.id} onClick={() => { pick(x.r.std); setOpenReq(x.r); setQ(""); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-[12px] hover:bg-slate-50"><b>{x.r.std} {x.r.clause}</b> <span className="text-slate-600">{x.r.question}</span></button>
              ) : (
                <button key={x.d.id} onClick={() => { if (x.d.url) window.open(x.d.url, "_blank", "noopener"); else { setOpenFolder(x.d.std || ""); setTab("library"); } setQ(""); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] hover:bg-slate-50"><TypeBadge ext={x.d.ext} /><span className="truncate">{x.d.name}</span></button>
              )) : <div className="px-2 py-2 text-[12px] text-slate-400">Nothing found</div>}
            </div>
          )}
        </div>
      </section>
      {help && (
        <div className="rounded-xl bg-white/95 p-3 text-[12px] text-slate-700">
          <ul className="list-disc space-y-1 pl-5">
            <li>Each audit lists its requirements. A document filed under the audit's standard with the requirement's clause counts as evidence automatically; you can also attach any library file by hand.</li>
            <li>Each requirement is counted once, under its most serious problem: potential NC, no attachment, out of date, no legal reference, no explanation, no source consulted, needs review.</li>
            <li>Run AI evidence check: every attached file is checked for being present, in date (not expired, not older than a year) and about the requirement. Matching requirements are marked Verified.</li>
            <li>Click any number, bar, problem or section to see its requirements, then Fix them one by one or with Fix all.</li>
          </ul>
        </div>
      )}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
        <section className="w-full shrink-0 rounded-2xl bg-white p-4 text-slate-900 shadow-sm xl:w-[400px]">
          <h3 className="mb-2 text-[17px] font-black">All Audits</h3>
          <div className="space-y-1">
            {R.audits.map((x, i) => (
              <div key={x.k} onClick={() => pick(x.k)} className={`cursor-pointer rounded-xl px-3 py-2.5 ${x.k === a.k ? "bg-slate-100 ring-1 ring-indigo-200" : "hover:bg-slate-50"}`}>
                <div className="flex items-center gap-2">
                  <span className="mr-auto text-left text-[15px] font-black"><span className="tabular-nums">{i + 1}.</span> <span className={x.k === a.k ? "underline" : ""}>{x.name}</span></span>
                  <span className={`text-[12px] font-black tabular-nums ${x.pct >= 80 ? "text-emerald-600" : x.pct >= 50 ? "text-orange-600" : "text-rose-600"}`}>{x.pct}%</span>
                  <span className="text-[12px] text-slate-500 tabular-nums">({x.complete} / {x.total})</span>
                  <button onClick={(e) => { e.stopPropagation(); setOpen((o) => ({ ...o, [x.k]: !o[x.k] })); }} className="rounded p-0.5 text-slate-400 hover:bg-white" aria-label="Sections">{open[x.k] ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>
                </div>
                <div className="mt-1.5"><Bar3 a={x} /></div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <button onClick={(e) => { e.stopPropagation(); pick(x.k, { kind: "group", v: "complete" }); }} className="text-emerald-700 hover:underline">● <span className="tabular-nums">{x.complete}</span> <span>complete</span></button>
                  <button onClick={(e) => { e.stopPropagation(); pick(x.k, { kind: "group", v: "work" }); }} className="text-orange-600 hover:underline">● <span className="tabular-nums">{x.work}</span> <span>incomplete</span></button>
                  <button onClick={(e) => { e.stopPropagation(); pick(x.k, { kind: "group", v: "missing" }); }} className="text-rose-600 hover:underline">● <span className="tabular-nums">{x.missing}</span> <span>action needed</span></button>
                  <span className="ml-auto"><Countdown a={x} /></span>
                </div>
                {open[x.k] && (
                  <div className="mt-2 space-y-0.5 border-t border-slate-200 pt-2">
                    {x.sections.map((sct) => (
                      <button key={sct.name} onClick={(e) => { e.stopPropagation(); pick(x.k, { kind: "section", v: sct.name }); }} className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[12px] hover:bg-white ${x.k === a.k && isF("section", sct.name) ? "bg-white ring-1 ring-indigo-300" : ""}`}>
                        <span className="min-w-0 flex-1 truncate text-slate-700">{sct.name}</span>
                        {sct.missing > 0 && <span className="text-rose-600">● <span className="tabular-nums">{sct.missing}</span></span>}
                        {sct.work > 0 && <span className="text-orange-600">● <span className="tabular-nums">{sct.work}</span></span>}
                        <span className="tabular-nums text-slate-500">{sct.complete}/{sct.total}</span>
                        <span className={`w-12 text-right font-bold tabular-nums ${sct.pct >= 80 ? "text-emerald-600" : sct.pct >= 50 ? "text-orange-600" : "text-rose-600"}`}>{sct.pct}%</span>
                      </button>
                    ))}
                    {!x.sections.length && <div className="text-[12px] text-slate-400">No requirements yet — add them with Edit Audit</div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[14px] text-slate-900 shadow-sm"><span className="text-slate-500">My files</span><ChevronRight size={14} className="text-slate-400" /><b>{a.name}</b><span className="hidden text-[12px] text-slate-500 md:inline">— {a.full}</span>
            <Countdown a={a} />{a.auditor && <span className="text-[12px] text-slate-500">{a.auditor}</span>}
            <button onClick={() => api.toast("Google Drive opens in production — demo only")} className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-[12px] font-bold text-indigo-700 hover:bg-slate-50"><span>Open in Drive</span><ExternalLink size={12} /></button></div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[280px_1fr]">
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 text-center text-slate-900 shadow-sm">
              <Donut pct={a.pct} />
              <div className="mt-1 text-[15px] font-black">Evidence readiness</div>
              <div className="text-[12px] text-slate-500">Not an audit score</div>
              <button onClick={() => setHow(!how)} className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-emerald-700">{how ? <ChevronDown size={13} /> : <ChevronRight size={13} />}How is this calculated?</button>
              {how && (
                <div className="mt-1 w-full rounded-lg bg-slate-50 p-2 text-left text-[11px] text-slate-600">
                  <div className="font-mono text-[12px] font-bold text-slate-800"><span className="tabular-nums">{a.complete}</span> ÷ <span className="tabular-nums">{a.total}</span> = <span className="tabular-nums">{pctTxt(a.pct)}</span></div>
                  <div className="mt-1"><span>Complete</span> = <span className="tabular-nums">{a.count.verified}</span> <span>verified</span> + <span className="tabular-nums">{a.count.complete}</span> <span>complete, not verified</span></div>
                  <div><span>Missing evidence</span> = <span className="tabular-nums">{a.count.noAttach}</span> <span>no attachment</span> + <span className="tabular-nums">{a.count.nc}</span> <span>potential NC</span></div>
                  <div><span>Needs work</span> = <span className="tabular-nums">{a.work}</span> (<span>out of date, no legal reference, no explanation, no source, needs review</span>)</div>
                  <div className="mt-1">Each requirement is counted once, under its most serious problem. Fix one problem and the requirement moves to the next one, or to Complete.</div>
                </div>
              )}
              <div className="mt-2 text-[11px] text-slate-500">{lastRun ? <><span>AI evidence check run</span> {fmt(lastRun)}</> : <span>No AI evidence check run yet</span>}</div>
              <button onClick={() => setAi(true)} disabled={!a.total} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[12px] font-black text-white hover:bg-indigo-700 disabled:opacity-60"><Sparkles size={13} />Run AI evidence check</button>
            </div>
            <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {[["all", "Requirements", a.total, "", null, null], ["complete", "Complete", a.complete, "text-emerald-600", a.verified, "verified by AI check"], ["missing", "Missing evidence", a.missing, "text-rose-600", a.count.nc, "potential NC"], ["work", "Needs work", a.work, "text-orange-500", a.outDocs, "documents out of date"]].map(([k, l, n, tone, sub, subL]) => {
                  const on = k === "all" ? filt?.kind === "all" : isF("group", k);
                  return (
                    <button key={k} onClick={() => F(on ? null : k === "all" ? { kind: "all" } : { kind: "group", v: k })} className={`rounded-xl p-2 text-left transition hover:bg-slate-50 ${on ? "bg-indigo-50 ring-2 ring-indigo-300" : ""}`}>
                      <div className="text-[12px] text-slate-600">{l}</div><div className={`text-3xl font-black tabular-nums ${tone}`}>{n}</div>
                      {subL && <div className="text-[11px] text-slate-500"><span className="tabular-nums">{sub}</span> <span>{subL}</span></div>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                {[["missing", "group", "bg-rose-600", a.missing, "Missing evidence"], ["work", "group", "bg-orange-500", a.work, "Needs work"], ["complete", "problem", "bg-sky-500", a.count.complete, "Complete, not verified"], ["verified", "problem", "bg-emerald-500", a.count.verified, "Verified"]].map(([v, kind, c, n, l]) => n > 0 && (
                  <button key={v} onClick={() => F({ kind, v })} title={`${l}: ${n}`} className={`${c} h-full transition hover:brightness-110 ${isF(kind, v) ? "ring-2 ring-inset ring-white" : ""}`} style={{ width: `${(n / (a.total || 1)) * 100}%` }} aria-label={l} />
                ))}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-3">
                {COLS.map((col, i) => <div key={i} className="space-y-0.5">{col.map((k) => (
                  <button key={k} onClick={() => F(isF("problem", k) ? null : { kind: "problem", v: k })} disabled={!a.count[k]} className={`flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left text-[13px] ${isF("problem", k) ? "bg-indigo-50 ring-1 ring-indigo-300" : a.count[k] ? "hover:bg-slate-50" : "opacity-60"}`}>
                    <span className={`h-2 w-2 shrink-0 rounded-full ${PROBLEM[k].dot}`} /><span className="flex-1">{PROBLEM[k].label}</span><b className="tabular-nums">{a.count[k]}</b>
                  </button>
                ))}</div>)}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Each requirement is counted once, under its most serious problem.</p>
            </div>
          </div>
          {filt && <ReqList boxRef={listRef} rows={filterRows(a, filt)} title={fTitle} onClear={() => setFilt(null)} onOpen={setOpenReq} />}
          <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
            <div className="flex items-end"><div className="mr-auto"><h3 className="text-[15px] font-black">Priority actions</h3><p className="text-[12px] text-slate-600">Highest risk first. Requirements that share the same problem are grouped — fixing it once clears them together.</p></div>
              {groups.length > 3 && <button onClick={() => setAllGroups(!allGroups)} className="text-[12px] font-bold">{allGroups ? "Show fewer" : <><span>Show all</span> <span className="tabular-nums">{groups.length}</span></>}</button>}</div>
            {groups.length ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                <div className="grid grid-cols-[130px_minmax(0,1fr)_minmax(0,1fr)] bg-slate-50 px-3 py-2 text-[12px] font-bold text-slate-600"><span>Risk</span><span>Problem</span><span>Requirements affected</span></div>
                {(allGroups ? groups : groups.slice(0, 3)).map((g, i) => {
                  const all = showAll[g.k];
                  return (
                    <div key={g.k} className="grid grid-cols-[130px_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-t border-slate-100 px-3 py-3 text-[13px]">
                      <div><div className="text-[11px] text-slate-400 tabular-nums">#{i + 1}</div><div className="mt-0.5 flex items-center gap-1.5 font-bold"><span className={`h-3 w-1 rounded ${RISK_BAR[g.risk]}`} />{g.risk}</div>
                        <button onClick={() => F({ kind: "problem", v: g.k })} className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold hover:brightness-95 ${RISK[g.risk]}`}>{g.label}</button></div>
                      <div><div className="font-black"><span>{g.reqs.length}</span> <span>{headOf(g, g.reqs.length)}</span></div><div className="text-[12px] text-slate-600">{g.fix}</div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <button onClick={() => setWiz(g)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[12px] font-black text-white hover:bg-indigo-700"><Wand2 size={12} />Fix all</button>
                          {g.reqs.length > 4 && <button onClick={() => setShowAll((o) => ({ ...o, [g.k]: !all }))} className="inline-flex items-center gap-1 text-[12px] font-bold text-emerald-700">{all ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{all ? "Show fewer" : <><span>Show all</span> <span className="tabular-nums">{g.reqs.length}</span> <span>requirements</span></>}</button>}
                        </div></div>
                      <div className="min-w-0 space-y-1">{(all ? g.reqs : g.reqs.slice(0, 4)).map((r) => <button key={r.id} onClick={() => setOpenReq(r)} className="flex w-full items-baseline gap-2 text-left hover:text-indigo-700"><span className="w-12 shrink-0 font-mono text-[12px] font-bold text-indigo-700 underline decoration-dotted">{r.clause}</span><span className="truncate text-[12px] text-slate-700">{r.question}</span></button>)}</div>
                    </div>
                  );
                })}
              </div>
            ) : <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-3 text-[13px] font-bold text-emerald-700">✓ No open problems in this audit</div>}
          </div>
          <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
            <h3 className="mb-2 text-[15px] font-black">Requirements</h3>
            {a.sections.map((sct) => (
              <div key={sct.name} className="mb-2">
                <button onClick={() => F({ kind: "section", v: sct.name })} className="flex w-full items-center gap-2 py-1 text-left text-[12px] font-black uppercase tracking-wider text-slate-500 hover:text-indigo-700"><span className="mr-auto">{sct.name}</span><span className="tabular-nums">{sct.complete}/{sct.total}</span></button>
                {a.rows.filter((r) => r.section === sct.name).map((r) => (
                  <button key={r.id} onClick={() => setOpenReq(r)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50">
                    <span className="w-14 shrink-0 font-mono text-[12px] font-bold">{r.clause}</span>
                    <span className="min-w-0 flex-1 truncate text-[13px]">{r.question}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Paperclip size={11} /><span className="tabular-nums">{r.ev.length}</span></span>
                    <span className="inline-flex w-44 items-center gap-1.5 text-[12px] font-semibold"><span className={`h-2 w-2 shrink-0 rounded-full ${PROBLEM[r.problem].dot}`} /><span className="truncate">{PROBLEM[r.problem].label}</span></span>
                  </button>
                ))}
              </div>
            ))}
            {!a.sections.length && <div className="text-[13px] text-slate-400">No requirements yet — add them with Edit Audit</div>}
          </div>
        </section>
      </div>
      {openReq && <ReqDrawer key={openReq.id} req={openReq} R={R} t={t} api={api} onClose={() => setOpenReq(null)} />}
      {wiz && <FixWizard group={wiz} R={R} t={t} api={api} onClose={() => setWiz(null)} openReq={(r) => setOpenReq(r)} />}
      {ai && <AICheck a={a} t={t} api={api} onClose={() => setAi(false)} openReq={(r) => { setAi(false); setOpenReq(r); }} />}
      {modal?.type === "add" && <AuditForm a={a} R={R} t={t} api={api} onClose={() => setModal(null)} onCreated={(k) => pick(k)} />}
      {modal?.type === "edit" && <AuditForm a={a} R={R} t={t} api={api} onClose={() => setModal(null)} edit />}
      {modal?.type === "reset" && (
        <Modal title="Reset demo data" onClose={() => setModal(null)}>
          <p className="text-[13px] text-slate-700">Puts the Control Audit Document demo back to its starting data: uploaded files, new audits, messages and edits are removed. A backup copy of the current data is kept first.</p>
          <div className="mt-4 flex gap-2">
            <button onClick={reset} disabled={resetting} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-black text-white disabled:opacity-60">{resetting ? <RefreshCw size={13} className="animate-spin" /> : <RotateCcw size={13} />}Reset demo data</button>
            <button onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold">Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ───────────────────────────── Communication ─────────────────────────────
const Communication = ({ R, t, api }) => {
  const threads = useMemo(() => {
    const m = new Map();
    for (const x of [...R.msgs].sort((a, b) => String(a.at).localeCompare(String(b.at)))) { const k = `${x.std}|${x.clause}`; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
    return [...m.entries()].map(([k, list]) => ({ k, std: list[0].std, clause: list[0].clause, list, last: list[list.length - 1] })).sort((a, b) => String(b.last.at).localeCompare(String(a.last.at)));
  }, [R.msgs]);
  const [sel, setSel] = useState(threads[0]?.k || "");
  const [from, setFrom] = useState("Factory");
  const [text, setText] = useState("");
  const [doc, setDoc] = useState("");
  const [nu, setNu] = useState(false);
  const [nv, setNv] = useState({ std: "GMP", clause: "" });
  const cur = threads.find((x) => x.k === sel) || (sel ? { k: sel, std: sel.split("|")[0], clause: sel.split("|")[1], list: [] } : null);
  const req = cur && R.reqs.find((r) => r.std === cur.std && r.clause === cur.clause);
  const send = () => {
    if (!cur || !text.trim()) return;
    const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16);
    api.create("audit_msg", { std: cur.std, clause: cur.clause, from, author: from === "Factory" ? "Demo user (Factory)" : "Auditor (demo)", text: text.trim(), at: `${t} ${now}`, doc_name: doc }, "Sent");
    setText(""); setDoc("");
  };
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
      <section className="w-full shrink-0 rounded-2xl bg-white p-3 text-slate-900 shadow-sm lg:w-80">
        <div className="mb-2 flex items-center"><h3 className="mr-auto text-[15px] font-black">Threads</h3><button onClick={() => setNu(!nu)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[12px] font-black text-white"><Plus size={13} />New</button></div>
        {nu && (
          <div className="mb-2 space-y-2 rounded-lg bg-slate-50 p-2">
            <select value={nv.std} onChange={(e) => setNv({ std: e.target.value, clause: "" })} className={inputCls}>{R.audits.map((x) => <option key={x.k} value={x.k}>{x.k}</option>)}</select>
            <select value={nv.clause} onChange={(e) => setNv({ ...nv, clause: e.target.value })} className={inputCls}><option value="">Requirement…</option>{R.reqs.filter((r) => r.std === nv.std).map((r) => <option key={r.id} value={r.clause}>{r.clause} — {r.question.slice(0, 60)}</option>)}</select>
            <button disabled={!nv.clause} onClick={() => { setSel(`${nv.std}|${nv.clause}`); setNu(false); }} className="rounded-lg bg-indigo-600 px-3 py-1 text-[12px] font-black text-white disabled:opacity-50">Open thread</button>
          </div>
        )}
        <div className="space-y-1">
          {threads.map((th) => (
            <button key={th.k} onClick={() => setSel(th.k)} className={`block w-full rounded-lg px-2.5 py-2 text-left ${sel === th.k ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
              <div className="flex items-center gap-2 text-[13px]"><b>{th.std}</b><span className="font-mono text-[12px] text-slate-500">{th.clause}</span><span className="ml-auto text-[11px] text-slate-400 tabular-nums">{th.list.length}</span></div>
              <div className="truncate text-[12px] text-slate-500"><span className="font-semibold">{th.last.from === "Auditor" ? "Auditor" : "Factory"}:</span> {th.last.text}</div>
            </button>
          ))}
        </div>
      </section>
      <section className="flex min-h-[420px] min-w-0 flex-1 flex-col rounded-2xl bg-white text-slate-900 shadow-sm">
        {cur ? (
          <>
            <div className="border-b border-slate-100 px-4 py-3"><div className="text-[11px] font-black tracking-wider text-indigo-700">{cur.std} · {cur.clause}</div><div className="text-[14px] font-bold">{req?.question || "—"}</div></div>
            <div className="flex-1 space-y-2 overflow-auto px-4 py-3">
              {cur.list.length ? cur.list.map((m) => (
                <div key={m.id} className={`flex ${m.from === "Factory" ? "justify-end" : ""}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-[13px] ${m.from === "Factory" ? "bg-emerald-50 text-emerald-950" : "bg-slate-100"}`}>
                    <div className="text-[11px] font-bold text-slate-500">{m.author} · <span className="tabular-nums">{m.at}</span></div>
                    <div>{m.text}</div>
                    {m.doc_name && <div className="mt-1 inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-slate-200"><Paperclip size={11} />{m.doc_name}</div>}
                  </div>
                </div>
              )) : <div className="py-10 text-center text-[13px] text-slate-400">No messages yet — start the thread</div>}
            </div>
            <div className="border-t border-slate-100 p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {["Factory", "Auditor"].map((x) => <button key={x} onClick={() => setFrom(x)} className={`rounded-full px-3 py-1 text-[12px] font-bold ${from === x ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}>{x}</button>)}
                <select value={doc} onChange={(e) => setDoc(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-[12px]"><option value="">Attach from library…</option>{R.docs.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</select>
              </div>
              <div className="flex gap-2"><textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Write a message…" className={inputCls} />
                <button onClick={send} disabled={!text.trim()} className="inline-flex items-center gap-1 self-end rounded-lg bg-indigo-600 px-3 py-2 text-[13px] font-black text-white disabled:opacity-50"><Send size={14} />Send</button></div>
            </div>
          </>
        ) : <div className="m-auto text-[13px] text-slate-400">Choose a thread</div>}
      </section>
    </div>
  );
};


// ───────────────────────────── Audit program (schedule) ─────────────────────────────
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPE_SHORT = { Internal: "Internal", "2nd-party customer": "Customer", "3rd-party certification": "Certification", Surveillance: "Surveillance", "Re-certification": "Re-cert" };
const stdLabel = (k) => stdOf(k)?.folder || k;
// tone of one planned audit: overdue red · due within 30 days amber · done green · confirmed sky · planned slate · repeat (not saved) dashed
const toneOfSched = (r) => r.projected ? "border border-dashed border-slate-300 bg-white text-slate-500"
  : r.st === "Overdue" ? "bg-rose-100 text-rose-800 ring-1 ring-rose-300"
  : r.st === "Done" ? "bg-emerald-50 text-emerald-700"
  : r.days !== null && r.days <= 30 ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
  : r.st === "Confirmed" ? "bg-sky-50 text-sky-800" : "bg-slate-100 text-slate-700";
const StPill = ({ r }) => {
  const c = { Overdue: "bg-rose-600 text-white", Done: "bg-emerald-600 text-white", Confirmed: "bg-sky-600 text-white", Planned: "bg-slate-200 text-slate-700", Repeat: "border border-dashed border-slate-300 text-slate-500" }[r.st] || "bg-slate-200 text-slate-700";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-black ${c}`}><span>{r.st === "Repeat" ? "Repeats" : r.st}</span></span>;
};
const SchedWhen = ({ r }) => {
  if (r.projected || r.st === "Done" || r.days === null) return <span className="text-slate-300">—</span>;
  if (r.st === "Overdue") return <span className="whitespace-nowrap text-[12px] font-black text-rose-600"><span className="tabular-nums">{-r.days}</span> <span>days late</span></span>;
  return <span className={`whitespace-nowrap text-[12px] font-black ${r.days <= 30 ? "text-amber-600" : "text-slate-500"}`}>{r.days === 0 ? <span>today</span> : <><span>in</span> <span className="tabular-nums">{r.days}</span> <span>days</span></>}</span>;
};
const range = (r) => (r.end_date && r.end_date !== r.date ? `${fmt(r.date)} – ${fmt(r.end_date)}` : fmt(r.date));

const SchedForm = ({ rec, R, t, api, onClose }) => {
  const [f, setF] = useState(() => ({ std: "", type: "Internal", date: t, end_date: "", auditor: "", owner: "", status: "Planned", repeat: "none", notes: "", ...rec }));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const a = R.audits.find((x) => x.k === f.std);
  const put = (k, v) => { setErr(""); setF((x) => ({ ...x, [k]: v })); };
  const save = async () => {
    if (!f.std) return setErr("Choose the standard.");
    if (!f.date) return setErr("Enter the start date.");
    if (f.end_date && f.end_date < f.date) return setErr("The end date is before the start date.");
    setBusy(true);
    const body = { std: f.std, type: f.type, date: f.date, end_date: f.end_date || f.date, auditor: f.auditor.trim(), owner: f.owner.trim(), status: f.status, repeat: f.repeat, notes: f.notes.trim() };
    if (rec?.id && !rec.projected) await api.update(rec.id, body); else await api.create("audit_sched", body, "Audit added to the program");
    setBusy(false); onClose();
  };
  return (
    <Modal title={rec?.id && !rec.projected ? "Edit audit" : "Add audit"} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Standard"><select value={f.std} onChange={(e) => put("std", e.target.value)} className={inputCls}><option value="">Choose…</option>{FOLDER_ORDER.map((k) => <option key={k} value={k}>{stdLabel(k)} — {stdOf(k)?.full}</option>)}</select></Field>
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
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button onClick={save} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle2 size={14} />}<span>Save audit</span></button>
      </div>
    </Modal>
  );
};

const AuditProgram = ({ R, t, api, setSel }) => {
  const [view, setView] = useState("year");
  const [year, setYear] = useState(+t.slice(0, 4));
  // Year view and list: a rolling 12 months starting at `from` (this month first), moved 12 months at a time
  const [from, setFrom] = useState(t.slice(0, 7) + "-01");
  const until = addMonths(from, 12);
  const win = (r) => String(r.date) >= from && String(r.date) < until;
  const winLabel = `${MONTHS[+from.slice(5, 7) - 1].slice(0, 3)} ${from.slice(0, 4)} – ${MONTHS[+addMonths(from, 11).slice(5, 7) - 1].slice(0, 3)} ${addMonths(from, 11).slice(0, 4)}`;
  const [month, setMonth] = useState(+t.slice(5, 7) - 1);
  const [fStd, setFStd] = useState("");
  const [fSt, setFSt] = useState("");
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [resetting, setResetting] = useState(false);
  const sch = R.sch;
  const shown = (r) => (!fStd || r.std === fStd) && (!fSt || r.st === fSt || (fSt === "Due30" && !r.projected && r.st !== "Done" && r.st !== "Overdue" && r.days !== null && r.days <= 30));
  const all = useMemo(() => [...sch.rows, ...projected(sch.rows, `${year + 2}-12-31`)].sort((a, b) => String(a.date).localeCompare(String(b.date))), [sch.rows, year]);
  const list = all.filter(shown);
  const rd = (k) => R.audits.find((a) => a.k === k);
  const nx = sch.next;
  const nxa = nx && rd(nx.std);
  const prepare = (k) => setSel(k);
  const done = async (r) => {
    await api.update(r.id, { status: "Done" });
    const step = r.repeat === "yearly" ? 12 : r.repeat === "6m" ? 6 : 0;
    if (step && !sch.rows.some((x) => x.id !== r.id && x.std === r.std && x.type === r.type && x.date > r.date))
      await api.create("audit_sched", { std: r.std, type: r.type, date: addMonths(r.date, step), end_date: addMonths(r.end_date || r.date, step), auditor: r.auditor || "", owner: r.owner || "", status: "Planned", repeat: r.repeat, notes: "" }, "Done — next audit added to the program");
  };
  const reset = async () => { setResetting(true); try { await api.resetAudit(); api.toast("Demo data restored"); } catch { api.toast("Could not reset — try again"); } setResetting(false); };
  const onDay = (ds) => list.filter((r) => r.date <= ds && (r.end_date || r.date) >= ds);
  const Entry = ({ r, small }) => (
    <button onClick={() => setForm(r.projected ? { ...r, id: undefined, projected: true, status: "Planned", notes: "" } : r)} title={`${stdLabel(r.std)} · ${r.type} · ${range(r)} · ${r.auditor || "—"}`}
      className={`flex w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-left ${small ? "text-[10px]" : "text-[11px]"} font-bold ${toneOfSched(r)}`}>
      {!small && <span className="tabular-nums">{+r.date.slice(8, 10)}</span>}<span className="truncate">{stdLabel(r.std)}</span><span className="truncate font-normal opacity-80">{TYPE_SHORT[r.type] || r.type}</span>
    </button>
  );
  const chip = (k, label, n, tone) => <button key={k} onClick={() => setFSt(fSt === k ? "" : k)} className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${fSt === k ? "ring-2 ring-indigo-400" : ""} ${tone}`}><b className="tabular-nums">{n}</b> <span>{label}</span></button>;
  const thisYear = sch.rows.filter(win);
  // month grid (Monday first)
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const dim = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`)];
  const stepMonth = (n) => { let m = month + n, y = year; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } setMonth(m); setYear(y); };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="rounded-2xl bg-white p-4 text-slate-900">
          <div className="text-[11px] font-black uppercase tracking-wider text-indigo-700"><span>Next audit</span></div>
          {nx ? (
            <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-2">
              <div className="min-w-0">
                <div className="text-[20px] font-black leading-tight">{stdLabel(nx.std)} <span className="text-[14px] font-bold text-slate-500">{nx.type}</span></div>
                <div className="text-[13px] text-slate-600">{range(nx)} · {nx.auditor || "—"} · <span>owner</span> {nx.owner || "—"}</div>
              </div>
              <div className={`text-center ${nx.days <= 30 ? "text-amber-600" : "text-indigo-700"}`}><div className="text-[34px] font-black leading-none tabular-nums">{nx.days}</div><div className="text-[11px] font-bold"><span>days to go</span></div></div>
              {nxa && <div className="text-[12px] text-slate-600"><div><span>Readiness</span> <b className="tabular-nums text-slate-900">{nxa.pct}%</b></div><div><b className="tabular-nums text-rose-600">{nxa.missing}</b> <span>missing evidence</span></div></div>}
              <button onClick={() => prepare(nx.std)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[13px] font-black text-white hover:bg-indigo-700"><Wrench size={14} /><span>Prepare</span></button>
            </div>
          ) : <p className="mt-1 text-[13px] text-slate-500">No audit planned yet — add one.</p>}
        </div>
        <div className="flex flex-wrap content-start gap-2 rounded-2xl bg-white p-4">
          {chip("Overdue", "overdue", sch.overdue.length, "bg-rose-50 text-rose-700")}
          {chip("Due30", "due within 30 days", sch.due30.length, "bg-amber-50 text-amber-700")}
          {chip("Confirmed", "confirmed", sch.rows.filter((r) => r.st === "Confirmed").length, "bg-sky-50 text-sky-700")}
          {chip("Planned", "planned", sch.rows.filter((r) => r.st === "Planned").length, "bg-slate-100 text-slate-700")}
          {chip("Done", "done", sch.done.length, "bg-emerald-50 text-emerald-700")}
          <div className="w-full text-[12px] text-slate-500"><span>Audits in</span> {winLabel}: <b className="tabular-nums text-slate-800">{thisYear.length}</b> · <span>dashed = repeats, not saved yet</span></div>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 text-slate-900">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
            {[["year", "Year"], ["month", "Month"], ["list", "List"]].map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`rounded-md px-3 py-1 text-[12px] font-bold ${view === k ? "bg-white text-slate-900 shadow" : "text-slate-600"}`}>{l}</button>)}
          </div>
          {view === "month"
            ? <div className="inline-flex items-center gap-1"><button onClick={() => stepMonth(-1)} className="rounded p-1 hover:bg-slate-100" aria-label="Previous month"><ChevronRight size={16} className="rotate-180" /></button><b className="min-w-[8.5rem] text-center text-[14px]"><span>{MONTHS[month]}</span> {year}</b><button onClick={() => stepMonth(1)} className="rounded p-1 hover:bg-slate-100" aria-label="Next month"><ChevronRight size={16} /></button></div>
            : <div className="inline-flex items-center gap-1"><button onClick={() => { const f = addMonths(from, -12); setFrom(f); setYear(+f.slice(0, 4)); }} className="rounded p-1 hover:bg-slate-100" aria-label="Previous 12 months"><ChevronRight size={16} className="rotate-180" /></button><b className="min-w-[10.5rem] text-center text-[14px] tabular-nums">{winLabel}</b><button onClick={() => { const f = addMonths(from, 12); setFrom(f); setYear(+f.slice(0, 4)); }} className="rounded p-1 hover:bg-slate-100" aria-label="Next 12 months"><ChevronRight size={16} /></button></div>}
          <select value={fStd} onChange={(e) => setFStd(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-[12px]"><option value="">All standards</option>{FOLDER_ORDER.map((k) => <option key={k} value={k}>{stdLabel(k)}</option>)}</select>
          {fSt && <button onClick={() => setFSt("")} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600"><X size={11} /><span>Clear filter</span></button>}
          <div className="ml-auto flex gap-2">
            <button onClick={reset} disabled={resetting} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">{resetting ? <RefreshCw size={12} className="animate-spin" /> : <RotateCcw size={12} />}<span>Reset demo</span></button>
            <button onClick={() => setForm({})} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[12px] font-black text-white hover:bg-indigo-700"><Plus size={14} /><span>Add audit</span></button>
          </div>
        </div>

        {view === "year" && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, j) => addMonths(from, j)).map((mStart) => {
              const key = mStart.slice(0, 7); const i = +key.slice(5, 7) - 1; const m = MONTHS[i];
              const xs = list.filter((r) => String(r.date).startsWith(key));
              const now = t.slice(0, 7) === key;
              return (
                <div key={key} className={`min-h-[6.5rem] rounded-xl border p-2 ${now ? "border-indigo-300 bg-indigo-50/40" : "border-slate-200"}`}>
                  <button onClick={() => { setMonth(i); setYear(+key.slice(0, 4)); setView("month"); }} className="mb-1 flex w-full items-center text-[12px] font-black text-slate-700 hover:text-indigo-700"><span>{m}</span> <span className="ml-1 font-bold text-slate-400 tabular-nums">{key.slice(0, 4)}</span><span className="ml-auto rounded-full bg-slate-100 px-1.5 text-[10px] tabular-nums text-slate-500">{xs.length}</span></button>
                  <div className="space-y-0.5">{xs.map((r) => <Entry key={r.id} r={r} />)}{!xs.length && <div className="pt-2 text-center text-[11px] text-slate-300">—</div>}</div>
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
                <div key={i} className={`min-h-[5.5rem] bg-white p-1 ${ds === t ? "ring-2 ring-inset ring-indigo-400" : ""}`}>
                  {ds && <><div className={`text-[11px] font-bold tabular-nums ${ds === t ? "text-indigo-700" : "text-slate-400"}`}>{+ds.slice(8)}</div><div className="space-y-0.5">{onDay(ds).map((r) => <Entry key={r.id} r={r} small />)}</div></>}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === "list" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[12px]">
              <thead><tr className="border-b border-slate-200 text-left text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-2">Dates</th><th className="pr-2">Standard</th><th className="pr-2">Type</th><th className="pr-2">Auditor / body</th><th className="pr-2">Owner</th><th className="pr-2">Status</th><th className="pr-2">When</th><th className="pr-2">Readiness</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {list.filter(win).map((r) => { const a = rd(r.std); return (
                  <tr key={r.id} className={`border-b border-slate-100 ${r.st === "Overdue" ? "bg-rose-50/60" : !r.projected && r.st !== "Done" && r.days !== null && r.days <= 30 ? "bg-amber-50/60" : ""}`}>
                    <td className="whitespace-nowrap py-2 pr-2 font-semibold tabular-nums">{range(r)}</td>
                    <td className="pr-2 font-black">{stdLabel(r.std)}</td>
                    <td className="pr-2">{r.type}</td>
                    <td className="pr-2">{r.auditor || "—"}</td>
                    <td className="pr-2">{r.owner || "—"}</td>
                    <td className="pr-2"><StPill r={r} /></td>
                    <td className="pr-2"><SchedWhen r={r} /></td>
                    <td className="pr-2">{a ? <button onClick={() => prepare(r.std)} className="text-left hover:underline"><b className="tabular-nums">{a.pct}%</b> <span className="text-slate-500">·</span> <b className="tabular-nums text-rose-600">{a.missing}</b> <span className="text-slate-500">missing</span></button> : "—"}</td>
                    <td className="whitespace-nowrap text-right">
                      {r.projected ? <button onClick={() => setForm({ ...r, id: undefined, projected: true, status: "Planned", notes: "" })} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><span>Plan it</span></button> : <>
                        <button onClick={() => prepare(r.std)} className="mr-1 rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"><span>Prepare</span></button>
                        {r.st !== "Done" && <button onClick={() => done(r)} title="Mark done" aria-label="Mark done" className="rounded p-1 text-emerald-600 hover:bg-emerald-50"><CheckCircle2 size={14} /></button>}
                        <button onClick={() => setForm(r)} title="Edit" aria-label="Edit" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil size={14} /></button>
                        <button onClick={() => setDel(r)} title="Delete" aria-label="Delete" className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 size={14} /></button>
                      </>}
                    </td>
                  </tr>
                ); })}
              </tbody>
            </table>
            {!list.some(win) && <p className="py-6 text-center text-[13px] text-slate-400"><span>No audits in these 12 months for this filter.</span></p>}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
          <span className="rounded bg-rose-100 px-1.5 text-rose-800"><span>Overdue</span></span><span className="rounded bg-amber-100 px-1.5 text-amber-800"><span>Due within 30 days</span></span><span className="rounded bg-sky-50 px-1.5 text-sky-800"><span>Confirmed</span></span><span className="rounded bg-slate-100 px-1.5 text-slate-700"><span>Planned</span></span><span className="rounded bg-emerald-50 px-1.5 text-emerald-700"><span>Done</span></span><span className="rounded border border-dashed border-slate-300 px-1.5"><span>Repeats</span></span>
          <span className="ml-auto"><span>Click an audit to edit it · simulated factory, fake auditor bodies</span></span>
        </div>
      </div>
      {form && <SchedForm rec={form} R={R} t={t} api={api} onClose={() => setForm(null)} />}
      {del && (
        <Modal title="Delete audit" onClose={() => setDel(null)}>
          <p className="text-[13px] text-slate-600"><b>{stdLabel(del.std)} · {del.type}</b> · {range(del)}</p>
          <p className="mt-1 text-[13px] text-slate-600">This removes it from the audit program.</p>
          <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDel(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold text-slate-600">Cancel</button><button onClick={async () => { await api.remove(del.id); setDel(null); }} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-black text-white"><Trash2 size={13} /><span>Delete</span></button></div>
        </Modal>
      )}
    </div>
  );
};

// ───────────────────────────── the function page ─────────────────────────────
const TABS = [["library", "Library", FolderOpen], ["readiness", "Audit readiness", CheckCircle2], ["messages", "Communication", MessageSquare], ["program", "Audit program", CalendarClock]];
export default function AuditDocs({ items, t, api }) {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([k]) => k === sp.get("tab")) ? sp.get("tab") : "library";
  const setTab = (k) => { const n = new URLSearchParams(sp); n.set("tab", k); setSp(n, { replace: true }); };
  const sel = sp.get("audit") || "GMP";
  const setSel = (k) => { const n = new URLSearchParams(sp); n.set("tab", "readiness"); n.set("audit", k); setSp(n, { replace: true }); };
  const [openFolder, setOpenFolder] = useState("ISO 9001");
  const [openReq, setOpenReq] = useState(null);
  const R = useMemo(() => readiness(items, t), [items, t]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl bg-white/10 p-1">
          {TABS.map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold ${tab === k ? "bg-white text-slate-900 shadow" : "text-slate-200 hover:bg-white/10"}`}><I size={14} />{l}</button>)}
        </div>
        <div className="ml-auto flex flex-wrap gap-2 text-[12px]">
          {R.sch.next && <button onClick={() => setTab("program")} className={`rounded-full px-2.5 py-1 ${R.sch.next.days <= 30 ? "bg-amber-400/20 text-amber-100" : "bg-white/10"}`}><span>Next audit</span> <b>{stdOf(R.sch.next.std)?.folder || R.sch.next.std}</b> · <b className="tabular-nums">{R.sch.next.days}</b> <span>days</span></button>}
          {R.sch.overdue.length > 0 && <button onClick={() => setTab("program")} className="rounded-full bg-rose-500/25 px-2.5 py-1 text-rose-100"><b className="tabular-nums">{R.sch.overdue.length}</b> <span>audit overdue</span></button>}
          <span className="rounded-full bg-white/10 px-2.5 py-1"><span>Readiness</span> <b className="tabular-nums">{R.pct}%</b></span>
          <span className="rounded-full bg-white/10 px-2.5 py-1"><b className="tabular-nums text-rose-300">{R.missing}</b> <span>missing evidence</span></span>
          <span className="rounded-full bg-white/10 px-2.5 py-1"><b className="tabular-nums text-orange-300">{R.outOfDateDocs.length}</b> <span>documents out of date</span></span>
        </div>
      </div>
      {tab === "library" && <Library R={R} t={t} api={api} openFolder={openFolder} setOpenFolder={setOpenFolder} />}
      {tab === "readiness" && <Readiness R={R} t={t} api={api} sel={sel} setSel={setSel} openReq={openReq} setOpenReq={setOpenReq} setTab={setTab} setOpenFolder={setOpenFolder} />}
      {tab === "messages" && <Communication R={R} t={t} api={api} />}
      {tab === "program" && <AuditProgram R={R} t={t} api={api} setSel={setSel} />}
    </div>
  );
}
