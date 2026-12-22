// CSR · Compliance › Audit Management › Control Audit Document (Gamini 2026-12-22: "add on function control audit
// document … improve of two image here"). Three tabs:
//   Library        — upload documents; each file is read in the browser, matched to a standard and its clauses by
//                    keyword rules (auditReadiness.categorise — no outside AI) and filed in that folder; folders show
//                    file count and coverage of the standard's requirements.
//   Audit readiness — All Audits list (readiness %, complete / incomplete / action needed), the evidence-readiness
//                    donut, KPI cards, problem breakdown, priority actions and the requirements; a requirement drawer
//                    to attach evidence, legal reference, explanation and review; "Run AI evidence check".
//   Communication  — factory ↔ auditor threads per standard / clause with attach-from-library.
// Records: /api/compliance kinds audit_req · audit_doc · audit_msg; files: /api/compliance/file (GridFS).
// Simulated TEST FACTORY CO LTD data only.
import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Upload, FolderOpen, Folder, FileText, FileSpreadsheet, Image as ImageIcon, Pencil, Trash2, Search, ChevronRight, ChevronDown, ChevronsLeft,
  Plus, Download, FileUp, RefreshCw, HelpCircle, ExternalLink, Sparkles, MessageSquare, Send, Paperclip, X, CheckCircle2, AlertTriangle, Cloud,
} from "lucide-react";
import { STANDARDS, stdOf, PROBLEMS, PROBLEM, readiness, priorityActions, folders, categorise, pdfText, evidenceCheck, docOutOfDate, headOf } from "./auditReadiness";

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

const ReqDrawer = ({ req, R, t, api, onClose }) => {
  const [v, setV] = useState({ legal_ref: req.legal_ref || "", source: req.source || "", explanation: req.explanation || "", reviewed: req.reviewed !== false, nc: !!req.nc, issue_title: req.issue_title || "" });
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const inp = useRef(null);
  const live = R.reqs.find((r) => r.id === req.id) || req;
  const p = PROBLEM[live.problem];
  const others = R.docs.filter((d) => !live.ev.some((e) => e.id === d.id)).sort((a, b) => (a.std === live.std ? -1 : 0) - (b.std === live.std ? -1 : 0));
  const attach = (id) => { if (!id) return; api.update(live.id, { docs: [...new Set([...(live.docs || []), id])], ai_status: "" }); setPick(""); };
  const detach = (d) => {
    if ((live.docs || []).includes(d.id)) api.update(live.id, { docs: (live.docs || []).filter((x) => x !== d.id) });
    else api.update(d.id, { clauses: (d.clauses || []).filter((c) => c !== live.clause) });
  };
  const up = async (f) => { if (!f) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { api.toast("Use PDF, DOCX, XLSX, JPG or PNG up to 10 MB"); return; } setBusy(true); try { await uploadOne(f, R, api, t, { std: live.std, clauses: [live.clause] }); api.toast("Evidence uploaded and linked"); } catch { api.toast("Upload failed — try again"); } setBusy(false); };
  return (
    <div className="fixed inset-0 z-[250] flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-xl overflow-auto bg-white p-5 text-slate-900 shadow-2xl">
        <div className="flex items-start gap-2">
          <div className="mr-auto"><div className="text-[11px] font-black tracking-wider text-indigo-700">{live.std} · {live.section}</div><h3 className="mt-0.5 text-[17px] font-black leading-snug"><span className="mr-1 text-slate-400 tabular-nums">{live.clause}</span>{live.question}</h3></div>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-bold"><span className={`h-2 w-2 rounded-full ${p.dot}`} />{p.label}</div>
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
            <select value={pick} onChange={(e) => attach(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[12px]">
              <option value="">Attach from library…</option>{others.map((d) => <option key={d.id} value={d.id}>{d.std ? `[${stdOf(d.std)?.folder || d.std}] ` : ""}{d.name}</option>)}
            </select>
            <button onClick={() => inp.current?.click()} disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[12px] font-black text-white disabled:opacity-60">{busy ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}Upload</button>
            <input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { up(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <Field label="Legal reference"><input value={v.legal_ref} onChange={(e) => setV({ ...v, legal_ref: e.target.value })} placeholder="e.g. Labour Law art. 139" className={inputCls} /></Field>
          <Field label="Source consulted"><input value={v.source} onChange={(e) => setV({ ...v, source: e.target.value })} placeholder="e.g. Factory legal register" className={inputCls} /></Field>
          <Field label="Explanation"><textarea rows={3} value={v.explanation} onChange={(e) => setV({ ...v, explanation: e.target.value })} placeholder="How the factory meets this requirement" className={inputCls} /></Field>
          <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={v.reviewed} onChange={(e) => setV({ ...v, reviewed: e.target.checked })} /><span>Evidence reviewed</span></label>
          <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={v.nc} onChange={(e) => setV({ ...v, nc: e.target.checked })} /><span>Potential non-conformity</span></label>
          {v.nc && <Field label="Issue title"><input value={v.issue_title} onChange={(e) => setV({ ...v, issue_title: e.target.value })} className={inputCls} /></Field>}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={() => { api.update(live.id, { ...v, ai_status: v.reviewed ? live.ai_status === "not_relevant" ? "" : live.ai_status || "" : "" }); onClose(); }} className="rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white hover:bg-indigo-700">Save</button>
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-bold">Cancel</button>
        </div>
        <p className="mt-3 text-[11px] text-slate-400">Last updated <span className="tabular-nums">{fmt(String(live.updatedAt || "").slice(0, 10))}</span></p>
      </aside>
    </div>
  );
};

const AddReq = ({ std, onClose, api, newAudit }) => {
  const [v, setV] = useState({ std: std || "", section: "", clause: "", question: "", kw: "", legal_ref: "" });
  const ok = v.std.trim() && v.clause.trim() && v.question.trim();
  return (
    <Modal title={newAudit ? "Add Audit" : `Edit Audit — ${std}`} onClose={onClose}>
      <div className="space-y-3">
        {newAudit && <Field label="Audit / standard name"><input value={v.std} onChange={(e) => setV({ ...v, std: e.target.value })} placeholder="e.g. SLCP" className={inputCls} /></Field>}
        {!newAudit && <p className="text-[12px] text-slate-500">Add a requirement to this audit.</p>}
        <div className="grid grid-cols-3 gap-2"><Field label="Clause"><input value={v.clause} onChange={(e) => setV({ ...v, clause: e.target.value })} className={inputCls} /></Field><div className="col-span-2"><Field label="Section"><input value={v.section} onChange={(e) => setV({ ...v, section: e.target.value })} className={inputCls} /></Field></div></div>
        <Field label="Question"><textarea rows={2} value={v.question} onChange={(e) => setV({ ...v, question: e.target.value })} className={inputCls} /></Field>
        <Field label="Keywords (for matching documents)"><input value={v.kw} onChange={(e) => setV({ ...v, kw: e.target.value })} placeholder="e.g. fire drill evacuation" className={inputCls} /></Field>
        <Field label="Legal reference"><input value={v.legal_ref} onChange={(e) => setV({ ...v, legal_ref: e.target.value })} className={inputCls} /></Field>
        <button disabled={!ok} onClick={() => { api.create("audit_req", { ...v, std: v.std.trim(), section: v.section || "General", explanation: "", source: v.legal_ref ? "Factory legal register" : "", reviewed: true, nc: false, issue_title: "", ai_status: "" }); onClose(); }} className="rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-black text-white disabled:opacity-50">Save</button>
      </div>
    </Modal>
  );
};

const Readiness = ({ R, t, api, sel, setSel, openReq, setOpenReq, setTab, setOpenFolder }) => {
  const a = R.audits.find((x) => x.k === sel) || R.audits[0];
  const [open, setOpen] = useState({});
  const [how, setHow] = useState(false);
  const [help, setHelp] = useState(false);
  const [allGroups, setAllGroups] = useState(false);
  const [showAll, setShowAll] = useState({});
  const [modal, setModal] = useState(null);
  const [exp, setExp] = useState(false);
  const [q, setQ] = useState("");
  const [running, setRunning] = useState(false);
  const imp = useRef(null);
  if (!a) return <div className="rounded-2xl bg-white p-6 text-slate-500">No audits yet</div>;
  const groups = priorityActions(a);
  const lastRun = a.rows.map((r) => r.ai_at).filter(Boolean).sort().pop();
  const run = async () => {
    setRunning(true);
    const ops = evidenceCheck(a, t);
    await api.bulk(ops);
    setRunning(false);
    api.toast(`AI evidence check: ${ops.filter((o) => o.ai_status === "verified").length} verified · ${ops.filter((o) => o.ai_status !== "verified").length} need attention`);
  };
  const exportXlsx = async () => {
    const XLSX = await import("xlsx");
    const rows = a.rows.map((r) => ({ Audit: r.std, Section: r.section, Clause: r.clause, Question: r.question, Status: PROBLEM[r.problem].label, Evidence: r.ev.map((d) => d.name).join("; "), "Legal reference": r.legal_ref || "", Explanation: r.explanation || "" }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), a.k.slice(0, 30)); XLSX.writeFile(wb, `${a.k} evidence readiness ${t}.xlsx`); setExp(false);
  };
  const exportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" }); let y = 48;
    doc.setFontSize(15); doc.text(`${a.k} — evidence readiness ${a.pct}% (${a.complete}/${a.total})`, 40, y); y += 18;
    doc.setFontSize(9); doc.text(`TEST FACTORY CO LTD · ${t} · simulated demo data · not an audit score`, 40, y); y += 22;
    for (const r of a.rows) { const lines = doc.splitTextToSize(`${r.clause}  ${r.question}  —  ${PROBLEM[r.problem].label}${r.ev.length ? ` · ${r.ev.length} file(s)` : ""}`, 515); if (y + lines.length * 12 > 800) { doc.addPage(); y = 48; } doc.text(lines, 40, y); y += lines.length * 12 + 4; }
    doc.save(`${a.k} evidence readiness ${t}.pdf`); setExp(false);
  };
  const importFile = async (f) => {
    if (!f) return;
    try {
      const XLSX = await import("xlsx"); const wb = XLSX.read(await f.arrayBuffer()); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      const pickK = (r, ...ks) => { for (const k of Object.keys(r)) if (ks.some((x) => k.toLowerCase().startsWith(x))) return String(r[k]).trim(); return ""; };
      const list = rows.slice(0, 150).map((r) => ({ std: pickK(r, "audit", "standard") || a.k, section: pickK(r, "section") || "Imported", clause: pickK(r, "clause", "no"), question: pickK(r, "question", "requirement"), kw: pickK(r, "keyword"), legal_ref: pickK(r, "legal") })).filter((x) => x.clause && x.question);
      for (const x of list) await api.create("audit_req", { ...x, explanation: "", source: x.legal_ref ? "Imported" : "", reviewed: true, nc: false, issue_title: "", ai_status: "" }, "Imported");
      api.toast(`${list.length} requirements imported`);
    } catch { api.toast("Could not read that file — use the exported Excel layout"); }
  };
  const s = q.trim().toLowerCase();
  const found = s ? [...R.reqs.filter((r) => `${r.clause} ${r.question} ${r.std}`.toLowerCase().includes(s)).slice(0, 8).map((r) => ({ type: "req", r })), ...R.docs.filter((d) => d.name.toLowerCase().includes(s)).slice(0, 5).map((d) => ({ type: "doc", d }))] : [];
  const Btn = ({ I, children, onClick, tone = "" }) => <button onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold hover:bg-slate-50 ${tone}`}><I size={14} />{children}</button>;
  const COLS = [["nc", "outOfDate", "noExpl", "complete"], ["noAttach", "review", "noSource", "verified"], ["lawOnly", "noLegal", "noIssue"]];
  return (
    <div className="space-y-3">
      <section className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 text-slate-900 shadow-sm">
        <Btn I={Plus} onClick={() => setModal({ newAudit: true })}>Add Audit</Btn>
        <Btn I={FileUp} onClick={() => imp.current?.click()}>Import</Btn>
        <input ref={imp} type="file" accept=".xlsx,.csv" className="hidden" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
        <Btn I={RefreshCw} tone="text-indigo-700" onClick={() => api.toast("Drive sync connects in production — demo only")}>Sync to Drive</Btn>
        <div className="relative"><Btn I={Download} onClick={() => setExp(!exp)}>Export</Btn>
          {exp && <div className="absolute left-0 top-full z-20 mt-1 w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"><button onClick={exportXlsx} className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-slate-50">Excel (.xlsx)</button><button onClick={exportPdf} className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-slate-50">PDF</button></div>}
        </div>
        <Btn I={Pencil} tone="text-emerald-700" onClick={() => setModal({ newAudit: false })}>Edit Audit</Btn>
        <button onClick={() => setHelp(!help)} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white" aria-label="Help"><HelpCircle size={17} /></button>
        <div className="relative ml-auto">
          <label className="relative block"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files or questions" className="w-64 rounded-full border border-slate-200 py-1.5 pl-3 pr-8 text-[13px] focus:border-indigo-400 focus:outline-none" /><Search size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-indigo-600" /></label>
          {s && (
            <div className="absolute right-0 top-full z-30 mt-1 w-96 rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
              {found.length ? found.map((x) => x.type === "req" ? (
                <button key={x.r.id} onClick={() => { setSel(x.r.std); setOpenReq(x.r); setQ(""); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-[12px] hover:bg-slate-50"><b>{x.r.std} {x.r.clause}</b> <span className="text-slate-600">{x.r.question}</span></button>
              ) : (
                <button key={x.d.id} onClick={() => { setOpenFolder(x.d.std || ""); setTab("library"); setQ(""); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] hover:bg-slate-50"><TypeBadge ext={x.d.ext} /><span className="truncate">{x.d.name}</span></button>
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
          </ul>
        </div>
      )}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
        <section className="w-full shrink-0 rounded-2xl bg-white p-4 text-slate-900 shadow-sm xl:w-[400px]">
          <h3 className="mb-2 text-[17px] font-black">All Audits</h3>
          <div className="space-y-1">
            {R.audits.map((x, i) => (
              <div key={x.k} className={`rounded-xl px-3 py-2.5 ${x.k === a.k ? "bg-slate-100" : "hover:bg-slate-50"}`}>
                <div className="flex items-center gap-2">
                  <button onClick={() => setSel(x.k)} className="mr-auto text-left text-[15px] font-black"><span className="tabular-nums">{i + 1}.</span> <span className={x.k === a.k ? "underline" : ""}>{x.k}</span></button>
                  <span className={`text-[12px] font-black tabular-nums ${x.pct >= 80 ? "text-emerald-600" : x.pct >= 50 ? "text-orange-600" : "text-rose-600"}`}>{x.pct}%</span>
                  <span className="text-[12px] text-slate-500 tabular-nums">({x.complete} / {x.total})</span>
                  <button onClick={() => setOpen((o) => ({ ...o, [x.k]: !o[x.k] }))} className="rounded p-0.5 text-slate-400 hover:bg-white" aria-label="Sections">{open[x.k] ? <ChevronDown size={15} /> : <ChevronDown size={15} className="-rotate-90" />}</button>
                </div>
                <div className="mt-1.5"><Bar3 a={x} /></div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                  <span className="text-emerald-700">● <span className="tabular-nums">{x.complete}</span> <span>complete</span></span>
                  <span className="text-orange-600">● <span className="tabular-nums">{x.work}</span> <span>incomplete</span></span>
                  <span className="text-rose-600">● <span className="tabular-nums">{x.missing}</span> <span>action needed</span></span>
                </div>
                {open[x.k] && <div className="mt-2 space-y-1 border-t border-slate-200 pt-2">{x.sections.map((sct) => <div key={sct.name} className="flex items-center gap-2 text-[12px]"><span className="min-w-0 flex-1 truncate text-slate-600">{sct.name}</span><span className="tabular-nums text-slate-500">{sct.complete}/{sct.total}</span><span className="w-12 text-right font-bold tabular-nums">{sct.pct}%</span></div>)}</div>}
              </div>
            ))}
          </div>
        </section>
        <section className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[14px] text-slate-900 shadow-sm"><span className="text-slate-500">My files</span><ChevronRight size={14} className="text-slate-400" /><b>{a.k}</b><span className="hidden text-[12px] text-slate-500 md:inline">— {a.full}</span>
            <button onClick={() => api.toast("Google Drive opens in production — demo only")} className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-[12px] font-bold text-indigo-700 hover:bg-slate-50"><span>Open in Drive</span><ExternalLink size={12} /></button></div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[280px_1fr]">
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 text-center text-slate-900 shadow-sm">
              <Donut pct={a.pct} />
              <div className="mt-1 text-[15px] font-black">Evidence readiness</div>
              <div className="text-[12px] text-slate-500">Not an audit score</div>
              <button onClick={() => setHow(!how)} className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-emerald-700">{how ? <ChevronDown size={13} /> : <ChevronRight size={13} />}How is this calculated?</button>
              {how && <p className="mt-1 text-left text-[11px] text-slate-600">Complete requirements (verified, or complete and not yet verified) divided by all requirements of this audit. Each requirement is counted once.</p>}
              <div className="mt-2 text-[11px] text-slate-500">{lastRun ? <><span>AI evidence check run</span> {fmt(lastRun)}</> : <span>No AI evidence check run yet</span>}</div>
              <button onClick={run} disabled={running} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[12px] font-black text-white hover:bg-indigo-700 disabled:opacity-60">{running ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}Run AI evidence check</button>
            </div>
            <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div><div className="text-[12px] text-slate-600">Requirements</div><div className="text-3xl font-black tabular-nums">{a.total}</div></div>
                <div><div className="text-[12px] text-slate-600">Complete</div><div className="text-3xl font-black tabular-nums text-emerald-600">{a.complete}</div><div className="text-[11px] text-slate-500"><span className="tabular-nums">{a.verified}</span> <span>verified by AI check</span></div></div>
                <div><div className="text-[12px] text-slate-600">Missing evidence</div><div className="text-3xl font-black tabular-nums text-rose-600">{a.missing}</div><div className="text-[11px] text-slate-500"><span className="tabular-nums">{a.count.nc}</span> <span>potential NC</span></div></div>
                <div><div className="text-[12px] text-slate-600">Needs work</div><div className="text-3xl font-black tabular-nums text-orange-500">{a.work}</div><div className="text-[11px] text-slate-500"><span className="tabular-nums">{a.outDocs}</span> <span>documents out of date</span></div></div>
              </div>
              <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <span className="bg-rose-600" style={{ width: `${(a.missing / (a.total || 1)) * 100}%` }} />
                <span className="bg-orange-500" style={{ width: `${(a.work / (a.total || 1)) * 100}%` }} />
                <span className="bg-sky-500" style={{ width: `${(a.count.complete / (a.total || 1)) * 100}%` }} />
                <span className="bg-emerald-500" style={{ width: `${(a.count.verified / (a.total || 1)) * 100}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-3">
                {COLS.map((col, i) => <div key={i} className="space-y-1">{col.map((k) => <div key={k} className="flex items-center gap-2 text-[13px]"><span className={`h-2 w-2 rounded-full ${PROBLEM[k].dot}`} /><span className="flex-1">{PROBLEM[k].label}</span><b className="tabular-nums">{a.count[k]}</b></div>)}</div>)}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Each requirement is counted once, under its most serious problem.</p>
            </div>
          </div>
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
                      <div><div className="text-[11px] text-slate-400 tabular-nums">#{i + 1}</div><div className="mt-0.5 flex items-center gap-1.5 font-bold"><span className={`h-3 w-1 rounded ${RISK_BAR[g.risk]}`} />{g.risk}</div><span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold ${RISK[g.risk]}`}>{g.label}</span></div>
                      <div><div className="font-black"><span>{g.reqs.length}</span> <span>{headOf(g, g.reqs.length)}</span></div><div className="text-[12px] text-slate-600">{g.fix}</div>
                        {g.reqs.length > 4 && <button onClick={() => setShowAll((o) => ({ ...o, [g.k]: !all }))} className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold text-emerald-700">{all ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{all ? "Show fewer" : <><span>Show all</span> <span className="tabular-nums">{g.reqs.length}</span> <span>requirements</span></>}</button>}</div>
                      <div className="min-w-0 space-y-1">{(all ? g.reqs : g.reqs.slice(0, 4)).map((r) => <button key={r.id} onClick={() => setOpenReq(r)} className="flex w-full items-baseline gap-2 text-left hover:text-indigo-700"><span className="w-12 shrink-0 font-mono text-[12px] font-bold">{r.clause}</span><span className="truncate text-[12px] text-slate-700">{r.question}</span></button>)}</div>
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
                <div className="flex items-center gap-2 py-1 text-[12px] font-black uppercase tracking-wider text-slate-500"><span className="mr-auto">{sct.name}</span><span className="tabular-nums">{sct.complete}/{sct.total}</span></div>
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
          </div>
        </section>
      </div>
      {openReq && <ReqDrawer key={openReq.id} req={openReq} R={R} t={t} api={api} onClose={() => setOpenReq(null)} />}
      {modal && <AddReq std={modal.newAudit ? "" : a.k} newAudit={modal.newAudit} api={api} onClose={() => setModal(null)} />}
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

// ───────────────────────────── the function page ─────────────────────────────
const TABS = [["library", "Library", FolderOpen], ["readiness", "Audit readiness", CheckCircle2], ["messages", "Communication", MessageSquare]];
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
          <span className="rounded-full bg-white/10 px-2.5 py-1"><span>Readiness</span> <b className="tabular-nums">{R.pct}%</b></span>
          <span className="rounded-full bg-white/10 px-2.5 py-1"><b className="tabular-nums text-rose-300">{R.missing}</b> <span>missing evidence</span></span>
          <span className="rounded-full bg-white/10 px-2.5 py-1"><b className="tabular-nums text-orange-300">{R.outOfDateDocs.length}</b> <span>documents out of date</span></span>
        </div>
      </div>
      {tab === "library" && <Library R={R} t={t} api={api} openFolder={openFolder} setOpenFolder={setOpenFolder} />}
      {tab === "readiness" && <Readiness R={R} t={t} api={api} sel={sel} setSel={setSel} openReq={openReq} setOpenReq={setOpenReq} setTab={setTab} setOpenFolder={setOpenFolder} />}
      {tab === "messages" && <Communication R={R} t={t} api={api} />}
    </div>
  );
}
