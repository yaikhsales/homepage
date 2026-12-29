// CSR · DO — Compliance › Document Management (Gamini 2026-12-29: two separate workspaces on one shared evidence store).
// The library: folders per standard, status tabs, search / sort / filters, and everything a document needs — upload with
// suggested filing, preview, download, details, mapping to requirements, new version, archive, delete.
// Audit Management (AuditWorkspace.js) reads the same records: a mapping, a new version or an expiry moves the audit
// readiness by itself, because the figures are worked out from the records (auditReadiness.js), never stored.
//   audit_doc        the document, with its current file · doc_version  an earlier file of it
//   evidence_review  accepted / rejected, one per requirement + document + version
// A suggestion never counts as evidence: the document stays "Needs review" until a person confirms the mapping.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Upload, FileText, CheckCircle2, CalendarClock, HelpCircle, Folder, FolderOpen, Layers, Search, ArrowUp, ArrowDown, Eye, Download, Pencil, Link2, History, Archive, Trash2,
  ArchiveRestore, X, RefreshCw, AlertTriangle, Sparkles, Copy, FileUp, ChevronRight, ThumbsUp, ThumbsDown, Inbox, WifiOff,
} from "lucide-react";
import { folders, docStatus, docVersion, docOutOfDate, reviewOf, stdName, stdOf, PROBLEM, SOON_DAYS } from "./auditReadiness";
import { fmt } from "./auditUi";
import { openEvidence } from "./AuditFlow";
import { OK_EXT, MAXB, DOC_TYPES, extOf, kb, readText, sheetRows, hashOf, analyse, sendFile } from "./docReader";
import { Btn, IconBtn, Status, TypeBadge, Kpi, Tabs, Skeleton, Empty, Modal, Sheet, MoreMenu, Field, inputCls, card, usePages, guard, can, roleName, withHist } from "./domUi";

const upDate = (d) => d.uploaded_at || d.doc_date || "";
const OK_TEXT = "PDF, DOCX, XLSX, JPG, PNG · up to 10 MB each";

/** Requirements this document is evidence for, with the review of each link. */
const linksOf = (R, d) => R.reqs.flatMap((r) => { const l = r.links.find((x) => x.d.id === d.id); return l ? [{ r, rev: l.rev }] : []; });
/** Save which requirements a document supports: its own standard by clause, other standards on the requirement. */
export async function saveMapping(R, api, t, d, std, ids, extra = {}) {
  const ops = [];
  const mine = R.reqs.filter((r) => r.std === std);
  for (const r of R.reqs) {
    const want = ids.has(r.id); const byHand = (r.docs || []).includes(d.id); const was = r.links.some((x) => x.d.id === d.id);
    const f = {};
    if (want && r.std !== std && !byHand) f.docs = [...(r.docs || []), d.id];
    if (byHand && (!want || r.std === std)) f.docs = (r.docs || []).filter((x) => x !== d.id);
    if (want !== was) { f.ai_status = ""; f.history = withHist(r, t, `${want ? "Attached" : "Removed"} ${d.name}`); }
    if (Object.keys(f).length) ops.push({ id: r.id, ...f });
  }
  const clauses = mine.filter((r) => ids.has(r.id)).map((r) => r.clause);
  const line = std ? `Mapping confirmed: ${stdName(std)}${clauses.length ? ` ${clauses.join(", ")}` : ""}` : "Moved to Unclassified";
  return api.bulk([{ id: d.id, std, clauses, status: std ? "Categorised" : "Uncategorised", ai_std: "", ...extra, history: withHist(d, t, line) }, ...ops]);
}

// ───────────────────────────── files: preview and download ─────────────────────────────
const getBlob = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error("gone"); return r.blob(); };
const saveBlob = (b, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
async function download(d, api, R) {
  try {
    if (d.url) { saveBlob(await getBlob(d.url), d.name); return; }
    const { jsPDF } = await import("jspdf"); const p = new jsPDF({ unit: "pt", format: "a4" }); let y = 70; // sample record: a page made from its details
    p.setFontSize(10); p.text("TEST FACTORY CO LTD · demo record, no original file is stored", 50, 44);
    p.setFontSize(17); p.splitTextToSize(d.name.replace(/\.[^.]+$/, ""), 490).forEach((l) => { p.text(l, 50, y); y += 22; }); p.setFontSize(11); y += 8;
    [["Standard", d.std ? stdName(d.std) : "-"], ["Clause", (d.clauses || []).join(", ") || "-"], ["Version", docVersion(d)], ["Document date", d.doc_date || "-"], ["Expiry date", d.expires || "-"], ["Uploaded by", d.uploaded_by || "-"], ...linksOf(R, d).map(({ r }) => [`${r.std} ${r.clause}`, r.question])]
      .forEach(([a, b]) => { const ls = p.splitTextToSize(String(b), 370); p.text(a, 50, y); p.text(ls, 170, y); y += ls.length * 14 + 6; });
    p.save(`${d.name.replace(/\.[^.]+$/, "")} (demo).pdf`);
  } catch { api.toast("The file is unavailable. Try again."); }
}
const Preview = ({ d, R, t, api, onClose }) => {
  const [s, setS] = useState({ st: d.url ? "load" : "sample" }); const [n, setN] = useState(0);
  useEffect(() => {
    if (!d.url) return undefined;
    let live = true, src = "";
    (async () => {
      setS({ st: "load" });
      try {
        const b = await getBlob(d.url); const e = extOf(d.name) === d.ext ? d.ext : d.ext || extOf(d.name);
        const next = e === "xlsx" ? { st: "sheet", sheets: await sheetRows(b) } : e === "docx" ? { st: "text", text: await readText(b, "x.docx") } : { st: e === "pdf" ? "pdf" : "img", src: (src = URL.createObjectURL(b)) };
        if (live) setS(next);
      } catch { if (live) setS({ st: "err" }); }
    })();
    return () => { live = false; if (src) URL.revokeObjectURL(src); };
  }, [d, n]);
  return (
    <Modal xl title={<span data-no-i18n>{d.name}</span>} sub={<><span data-no-i18n>v{docVersion(d)}</span> · {kb(d.size)}</>} onClose={onClose} foot={<><Btn onClick={onClose}>Close</Btn><Btn kind="primary" I={Download} onClick={() => download(d, api, R)}>Download</Btn></>}>
      {s.st === "load" && <Skeleton rows={7} />}
      {s.st === "err" && <Empty I={WifiOff} title="The file is unavailable" text="Check the connection and try again."><Btn I={RefreshCw} onClick={() => setN(n + 1)}>Retry</Btn></Empty>}
      {s.st === "pdf" && <iframe title={d.name} src={s.src} className="h-[68vh] w-full rounded-lg border border-slate-200" />}
      {s.st === "img" && <img src={s.src} alt={d.name} className="mx-auto max-h-[68vh] rounded-lg" />}
      {s.st === "text" && <pre data-no-i18n className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 font-sans text-[13px]">{s.text || "—"}</pre>}
      {s.st === "sheet" && s.sheets.map((x) => <div key={x.name} data-no-i18n className="mb-4"><b className="text-[13px]">{x.name}</b><div className="mt-1 overflow-auto rounded-lg border border-slate-200"><table className="text-[12px]"><tbody>{x.rows.map((r, i) => <tr key={i} className={i ? "border-t border-slate-100" : "bg-slate-50 font-bold"}>{r.map((c, j) => <td key={j} className="whitespace-nowrap px-2 py-1">{c}</td>)}</tr>)}</tbody></table></div></div>)}
      {s.st === "sample" && (
        <div className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">Demo record: no original file is stored. Use “Upload new version” to add one.</p>
          <div className="text-[11px] font-black tracking-wider text-slate-400" data-no-i18n>TEST FACTORY CO LTD</div>
          <h4 className="mt-1 text-[19px] font-black" data-no-i18n>{d.name.replace(/\.[^.]+$/, "")}</h4>
          <Facts d={d} t={t} />
        </div>
      )}
    </Modal>
  );
};
const Facts = ({ d, t }) => (
  <dl className="mt-3 grid grid-cols-[130px_1fr] gap-x-3 gap-y-1.5 text-[13px]">
    {[["Status", <Status key="s" s={docStatus(d, t)} />], ["Document type", d.doc_type || "—"], ["Standard", d.std ? <span data-no-i18n>{stdName(d.std)}</span> : "—"], ["Version", <span key="v" data-no-i18n>v{docVersion(d)}</span>], ["Document date", fmt(d.doc_date)], ["Expiry date", d.expires ? fmt(d.expires) : "No expiry date"], ["Uploaded", <span key="u"><span className="tabular-nums">{fmt(upDate(d))}</span> · <span data-no-i18n>{d.uploaded_by}</span></span>]]
      .map(([k, v]) => <React.Fragment key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></React.Fragment>)}
  </dl>
);

// ───────────────────────────── mapping ─────────────────────────────
/** Pick the folder (standard) and every requirement the document supports, in any standard. */
const MapPicker = ({ R, std, setStd, ids, toggle, hints = {} }) => {
  const [q, setQ] = useState(""); const s = q.trim().toLowerCase();
  const F = R.audits.map((a) => [a.k, a.name]);
  const list = R.reqs.filter((r) => (s ? `${r.std} ${r.clause} ${r.question}`.toLowerCase().includes(s) : r.std === std || ids.has(r.id))).sort((a, b) => ids.has(b.id) - ids.has(a.id) || !!hints[b.id] - !!hints[a.id]).slice(0, 60);
  return (
    <div className="grid gap-3">
      <Field label="Compliance standard"><select value={std} onChange={(e) => setStd(e.target.value)} className={inputCls}><option value="">Unclassified</option>{F.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
      <div>
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-slate-600"><span>Requirements it supports</span><span className="rounded-full bg-emerald-100 px-1.5 text-emerald-800 tabular-nums">{ids.size}</span></div>
        <div className="mt-1 overflow-hidden rounded-lg border border-slate-300">
          <label className="relative block border-b border-slate-200"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clauses in every standard…" className="w-full py-2 pl-8 pr-2 text-[13px] focus:outline-none" /></label>
          <div className="max-h-56 overflow-auto">
            {list.map((r) => <label key={r.id} className={`flex cursor-pointer items-start gap-2 border-t border-slate-100 px-2.5 py-2 text-[13px] first:border-0 hover:bg-slate-50 ${ids.has(r.id) ? "bg-emerald-50/60" : ""}`}><input type="checkbox" checked={ids.has(r.id)} onChange={() => toggle(r.id)} className="mt-0.5 h-4 w-4 accent-emerald-600" /><span className="min-w-0 flex-1"><b className="mr-1.5 font-mono text-[12px]" data-no-i18n>{r.std === std ? "" : `${stdName(r.std)} `}{r.clause}</b><span>{r.question}</span>{hints[r.id] && <span className="ml-1.5 inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 text-[11px] font-bold text-sky-700"><Sparkles size={10} /><span>Suggested</span></span>}</span></label>)}
            {!list.length && <div className="px-3 py-4 text-[12.5px] text-slate-500">{std || s ? "No requirement found" : "Choose a standard or search for a clause"}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};
const useMapping = (R, std0, ids0) => {
  const [std, setS] = useState(std0); const [ids, setIds] = useState(() => new Set(ids0));
  return { std, ids, setIds, setStd: (k) => { setS(k); if (!k) setIds(new Set()); }, toggle: (id) => setIds((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; }) };
};
const hintsOf = (R, a) => Object.fromEntries((a?.stds || []).flatMap((s) => s.clauses.map((c) => { const r = R.reqs.find((x) => x.std === s.std && x.clause === c.clause); return r ? [r.id, c.words] : null; }).filter(Boolean)));
// ticked in advance: the best clause, and others only when two words or more match
const idsFor = (R, s) => (s ? s.clauses.filter((c, i) => i === 0 || c.words.length > 1).map((c) => R.reqs.find((r) => r.std === s.std && r.clause === c.clause)?.id).filter(Boolean) : []);
/** Why a standard is suggested: match strength, the words, the place in the file. */
const Suggestion = ({ a, std, pick }) => (
  <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-[12.5px]">
    <div className="flex items-center gap-1.5 font-black text-sky-900"><Sparkles size={14} /><span>Suggested filing</span></div>
    {!a.readable && <p className="mt-1 text-slate-600">No readable text in this file (photo or scan). The suggestion uses the file name only.</p>}
    {a.stds.length ? <div className="mt-2 space-y-1.5">{a.stds.map((s) => (
      <button key={s.std} type="button" onClick={() => pick(s)} aria-pressed={std === s.std} className={`block w-full rounded-lg border bg-white px-2.5 py-2 text-left ${std === s.std ? "border-emerald-500 ring-1 ring-emerald-500" : "border-slate-200 hover:border-slate-300"}`}>
        <span className="flex flex-wrap items-center gap-2"><b data-no-i18n>{stdName(s.std)}</b><span className={`rounded-full px-1.5 text-[11px] font-bold ${s.conf === "High" ? "bg-emerald-100 text-emerald-800" : s.conf === "Medium" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}><span>{s.conf}</span> <span>match</span></span>{s.clauses.length > 0 && <span className="text-slate-600" data-no-i18n>{s.clauses.map((c) => c.clause).join(" · ")}</span>}</span>
        <span className="mt-0.5 block text-[11.5px] text-slate-500"><span>Words found:</span> <span data-no-i18n>{[...new Set([...s.words, ...s.clauses.flatMap((c) => c.words)])].slice(0, 8).join(", ")}</span></span>
        {s.src && <span className="mt-0.5 block text-[11.5px] italic text-slate-500" data-no-i18n>“…{s.src}…”</span>}
      </button>))}</div> : <p className="mt-1 text-slate-600">No standard matches. Choose one yourself, or leave it Unclassified.</p>}
  </div>
);

const MapModal = ({ d, R, t, api, onClose }) => {
  const a = useMemo(() => analyse(d.name, d.extract || "", R.reqs), [d, R.reqs]);
  const m = useMapping(R, d.std || d.ai_std || "", d.std ? linksOf(R, d).map((x) => x.r.id) : idsFor(R, a.stds.find((s) => s.std === d.ai_std)));
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); const ok = await saveMapping(R, api, t, d, m.std, m.ids); setBusy(false); if (ok) { api.toast("Mapping saved"); onClose(); } };
  return (
    <Modal wide title="Update compliance mapping" sub={<span data-no-i18n>{d.name}</span>} onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" I={CheckCircle2} busy={busy} onClick={save}>Confirm mapping</Btn></>}>
      <div className="grid gap-4 md:grid-cols-2"><MapPicker R={R} {...m} hints={hintsOf(R, a)} /><Suggestion a={a} std={m.std} pick={(s) => { m.setStd(s.std); m.setIds(new Set(idsFor(R, s))); }} /></div>
    </Modal>
  );
};

// ───────────────────────────── upload ─────────────────────────────
const STEP = { hash: "Checking for a copy…", dup: "Already in the library", same: "Same name as a document in the library", up: "Uploading…", read: "Reading and matching…", review: "Check and confirm", saved: "Filed", later: "Saved as Needs review", unc: "Saved as Unclassified", gone: "Skipped", bad: "Not accepted: use PDF, DOCX, XLSX, JPG or PNG up to 10 MB", err: "Upload failed" };
const Review = ({ x, R, t, api, done }) => {
  const { a, doc } = x;
  const first = a.stds.find((s) => s.std === x.std) || (x.std ? null : a.stds[0]);
  const m = useMapping(R, x.std || first?.std || "", idsFor(R, first));
  const [v, setV] = useState({ title: a.title, doc_type: a.type || "", doc_date: a.issued?.v || "", expires: a.expires?.v || "", version: a.version || "1" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const save = async () => {
    if (!v.title.trim()) { setErr("Write a title."); return; }
    if (v.doc_date && v.expires && v.expires < v.doc_date) { setErr("The expiry date is before the document date."); return; }
    if (v.doc_date > t) { setErr("The document date is in the future."); return; }
    setErr(""); setBusy(true);
    const ok = await saveMapping(R, api, t, doc, m.std, m.ids, { name: `${v.title.trim()}.${doc.ext}`, doc_type: v.doc_type, doc_date: v.doc_date, expires: v.expires, version: v.version.trim() || "1" });
    setBusy(false); if (ok) done(m.std ? "saved" : "unc", m.std); else setErr("Could not save — try again");
  };
  const src = (s) => (s ? <span className="italic" data-no-i18n>“…{s.src}…”</span> : <span>Not found in the file</span>);
  return (
    <div className="mt-3 grid gap-4 border-t border-slate-200 pt-3 md:grid-cols-2">
      <div className="grid content-start gap-3">
        <Field label="Title"><input value={v.title} onChange={set("title")} className={inputCls} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Document type"><select value={v.doc_type} onChange={set("doc_type")} className={inputCls}><option value="">—</option>{DOC_TYPES.map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field label="Version"><input value={v.version} onChange={set("version")} maxLength={8} className={inputCls} /></Field>
          <Field label="Document date" hint={src(a.issued)}><input type="date" value={v.doc_date} onChange={set("doc_date")} className={inputCls} /></Field>
          <Field label="Expiry date" hint={src(a.expires)}><input type="date" value={v.expires} onChange={set("expires")} className={inputCls} /></Field>
        </div>
        <Suggestion a={a} std={m.std} pick={(s) => { m.setStd(s.std); m.setIds(new Set(idsFor(R, s))); }} />
      </div>
      <div className="grid content-start gap-3">
        <MapPicker R={R} {...m} hints={hintsOf(R, a)} />
        {err && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{err}</div>}
        <div className="flex flex-wrap justify-end gap-2"><Btn onClick={() => done("later")}>Review later</Btn><Btn kind="primary" I={CheckCircle2} busy={busy} onClick={save}>{m.std ? "Confirm and file" : "Save as Unclassified"}</Btn></div>
      </div>
    </div>
  );
};
const UploadModal = ({ R, t, api, std0, onClose, addVersion }) => {
  const [q, setQ] = useState([]); const [std, setStd] = useState(std0 || ""); const [drag, setDrag] = useState(false);
  const inp = useRef(null); const Rr = useRef(R); Rr.current = R;
  const put = (key, f) => setQ((l) => l.map((x) => (x.key === key ? { ...x, ...f } : x)));
  const store = async (x) => {
    try {
      put(x.key, { st: "up", pct: 0 });
      const f = await sendFile(x.file, (pct) => put(x.key, { pct }));
      put(x.key, { st: "read" });
      const text = await readText(x.file); const a = analyse(x.file.name, text, Rr.current.reqs); const s = a.stds[0];
      const doc = await api.createRet("audit_doc", { name: x.file.name.slice(0, 160), ext: extOf(x.file.name), size: x.file.size, std: "", clauses: [], ai_std: std || s?.std || "", ai_conf: s?.conf || "", doc_type: a.type, doc_date: "", expires: "", version: "1", uploaded_at: t, uploaded_by: roleName(), status: "Uncategorised",
        file_id: f.id, url: f.url, hash: x.hash, extract: text.slice(0, 380), source: "upload", history: withHist({}, t, `Uploaded by ${roleName()}`) });
      put(x.key, { st: "review", doc, a, std });
    } catch (e) { put(x.key, { st: "err", msg: e.message }); }
  };
  const add = async (files) => {
    for (const file of Array.from(files || [])) {
      const key = `${file.name}-${Math.random()}`;
      if (!OK_EXT.test(file.name) || file.size > MAXB || !file.size) { setQ((l) => [...l, { key, file, st: "bad" }]); continue; }
      setQ((l) => [...l, { key, file, st: "hash" }]);
      const hash = await hashOf(file); const all = [...Rr.current.docs, ...Rr.current.archived];
      const twin = hash && all.find((d) => d.hash === hash); const name = !twin && all.find((d) => d.name.toLowerCase() === file.name.toLowerCase());
      if (twin || name) put(key, { st: twin ? "dup" : "same", twin: twin || name, hash }); else await store({ key, file, hash });
    }
  };
  const busy = q.some((x) => ["hash", "up", "read"].includes(x.st)); const open = q.find((x) => x.st === "review");
  return (
    <Modal xl title="Upload Documents" sub="Each file is stored first, then read and matched. Nothing is filed until you confirm." onClose={onClose} foot={<Btn onClick={onClose}>{busy ? "Continue in the background" : "Close"}</Btn>}>
      <div className="grid gap-3 md:grid-cols-[1fr_260px]">
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }} className={`flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 ${drag ? "border-emerald-500 bg-emerald-50" : "border-slate-300"}`}>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Upload size={20} /></span>
          <div className="mr-auto"><div className="text-[14px] font-black">Drop files here</div><div className="text-[12px] text-slate-500">{OK_TEXT}</div></div>
          <Btn kind="primary" I={FileUp} onClick={() => inp.current?.click()}>Browse Files</Btn>
          <input ref={inp} type="file" multiple accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" data-upload onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </div>
        <Field label="Compliance standard" hint="Applies to the files you add next"><select value={std} onChange={(e) => setStd(e.target.value)} className={inputCls}><option value="">Suggest from the file</option>{R.audits.map((a) => <option key={a.k} value={a.k}>{a.name}</option>)}</select></Field>
      </div>
      <div className="mt-4 space-y-2">
        {q.map((x) => (
          <div key={x.key} data-up={x.st} className={`rounded-xl border p-3 ${x.st === "bad" || x.st === "err" ? "border-rose-200 bg-rose-50/50" : x.st === "dup" || x.st === "same" ? "border-amber-200 bg-amber-50/50" : "border-slate-200"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <TypeBadge ext={extOf(x.file.name)} />
              <div className="min-w-0 flex-1"><div className="break-words text-[13px] font-bold" data-no-i18n>{x.file.name}</div>
                <div className="text-[12px] text-slate-500"><span>{STEP[x.st]}</span>{x.st === "up" && <> <span className="tabular-nums">{x.pct}%</span></>}{x.st === "err" && x.msg && <>: <span>{x.msg}</span></>}{x.st === "saved" && x.to && <> → <b data-no-i18n>{stdName(x.to)}</b></>}{x.twin && <>: <b data-no-i18n>{x.twin.name}</b></>}</div>
                {x.st === "up" && <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${x.pct}%` }} /></div>}</div>
              {["hash", "read"].includes(x.st) && <Status s="Processing" />}
              {x.st === "saved" && <CheckCircle2 size={18} className="text-emerald-600" />}
              {x.st === "err" && <Btn sm I={RefreshCw} onClick={() => store(x)}>Retry</Btn>}
              {x.st === "dup" && <><Btn sm onClick={() => put(x.key, { st: "gone" })}>Skip this file</Btn><Btn sm I={Copy} onClick={() => store(x)}>Keep both</Btn></>}
              {x.st === "same" && <><Btn sm onClick={() => store(x)}>Keep both</Btn><Btn sm kind="primary" I={History} onClick={async () => { put(x.key, { st: "up", pct: 0 }); try { await addVersion(x.twin, x.file, {}, x.hash); put(x.key, { st: "saved", to: x.twin.std }); } catch (e) { put(x.key, { st: "err", msg: e.message }); } }}>Upload as new version</Btn></>}
            </div>
            {open === x && <Review x={x} R={R} t={t} api={api} done={(st, to) => put(x.key, { st, to })} />}
          </div>
        ))}
        {!q.length && <p className="py-6 text-center text-[13px] text-slate-500">Files you add appear here, one line each.</p>}
      </div>
    </Modal>
  );
};

// ───────────────────────────── details, edit, new version ─────────────────────────────
const EditModal = ({ d, t, api, onClose }) => {
  const [v, setV] = useState({ name: d.name.replace(/\.[^.]+$/, ""), doc_type: d.doc_type || "", version: docVersion(d), doc_date: d.doc_date || "", expires: d.expires || "", note: d.note || "" }); const [err, setErr] = useState("");
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const save = () => {
    if (!v.name.trim()) { setErr("Write a title."); return; }
    if (v.doc_date && v.expires && v.expires < v.doc_date) { setErr("The expiry date is before the document date."); return; }
    const ch = []; const name = `${v.name.trim()}.${d.ext}`; if (name !== d.name) ch.push(`Renamed to ${name}`); if (v.expires !== (d.expires || "")) ch.push(`Expiry date: ${v.expires || "none"}`); if (v.doc_date !== (d.doc_date || "")) ch.push(`Document date: ${v.doc_date || "none"}`); if (v.version !== docVersion(d)) ch.push(`Version ${v.version}`); if (v.doc_type !== (d.doc_type || "")) ch.push(`Type: ${v.doc_type || "—"}`);
    api.update(d.id, { ...v, version: v.version.trim() || "1", name, history: ch.length ? withHist(d, t, ...ch) : d.history || [] }); onClose();
  };
  return (
    <Modal title="Edit details" onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}>Save</Btn></>}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><Field label="Title"><input value={v.name} onChange={set("name")} className={inputCls} /></Field></div>
        <Field label="Document type"><select value={v.doc_type} onChange={set("doc_type")} className={inputCls}><option value="">—</option>{DOC_TYPES.map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Version"><input value={v.version} onChange={set("version")} maxLength={8} className={inputCls} /></Field>
        <Field label="Document date"><input type="date" value={v.doc_date} onChange={set("doc_date")} className={inputCls} /></Field>
        <Field label="Expiry date"><input type="date" value={v.expires} onChange={set("expires")} className={inputCls} /></Field>
        <div className="col-span-2"><Field label="Note"><textarea rows={2} value={v.note} onChange={set("note")} className={inputCls} /></Field></div>
      </div>
      {err && <div role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{err}</div>}
    </Modal>
  );
};
const VersionModal = ({ d, api, onClose, addVersion }) => {
  const [file, setFile] = useState(null); const [a, setA] = useState(null); const [v, setV] = useState({ doc_date: "", expires: "" }); const [pct, setPct] = useState(-1); const [err, setErr] = useState(""); const inp = useRef(null);
  const pick = async (f) => {
    if (!f) return; if (!OK_EXT.test(f.name) || f.size > MAXB) { setErr("Use a PDF, DOCX, XLSX, JPG or PNG file up to 10 MB."); return; }
    setErr(""); setFile(f); const r = analyse(f.name, await readText(f), []); setA(r); setV({ doc_date: r.issued?.v || "", expires: r.expires?.v || "" });
  };
  const save = async () => {
    const hash = await hashOf(file); if (hash && hash === d.hash) { setErr("This is the same file as the current version."); return; }
    if (v.doc_date && v.expires && v.expires < v.doc_date) { setErr("The expiry date is before the document date."); return; }
    setPct(0); try { await addVersion(d, file, v, hash, setPct); api.toast("New version saved"); onClose(); } catch (e) { setPct(-1); setErr(e.message); }
  };
  return (
    <Modal title="Upload new version" sub={<><span data-no-i18n>{d.name}</span> · <span>current</span> <span data-no-i18n>v{docVersion(d)}</span></>} onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" I={Upload} disabled={!file} busy={pct >= 0} onClick={save}>{pct >= 0 ? <span className="tabular-nums">{pct}%</span> : "Save new version"}</Btn></>}>
      <button type="button" onClick={() => inp.current?.click()} className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 px-4 py-4 text-left hover:border-emerald-500"><FileUp size={20} className="text-emerald-700" /><span className="min-w-0"><span className="block break-words text-[14px] font-black">{file ? <span data-no-i18n>{file.name}</span> : "Choose the new file"}</span><span className="text-[12px] text-slate-500">{OK_TEXT}</span></span></button>
      <input ref={inp} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className="hidden" data-version onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {file && <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label="Document date" hint={a && !a.issued ? "Not found in the file" : null}><input type="date" value={v.doc_date} onChange={(e) => setV({ ...v, doc_date: e.target.value })} className={inputCls} /></Field>
        <Field label="Expiry date" hint={a && !a.expires ? "Not found in the file" : null}><input type="date" value={v.expires} onChange={(e) => setV({ ...v, expires: e.target.value })} className={inputCls} /></Field></div>}
      <p className="mt-3 text-[12.5px] text-slate-500">The earlier version stays in the history. The document keeps its links to audit requirements.</p>
      {err && <div role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{err}</div>}
    </Modal>
  );
};
/** Accept or turn down one document for one requirement. The other links of the document are not touched.
 *  Accepting evidence is the review of the requirement, so "Needs review" is cleared. */
export async function reviewLink(R, api, t, r, d, status) {
  const old = reviewOf(R.reviews, r, d); const f = { status, version: docVersion(d), by: roleName(), at: t };
  if (old) await api.update(old.id, old.status === status ? { ...f, status: "" } : f); else await api.createRet("evidence_review", { req_id: r.id, doc_id: d.id, ...f });
  await api.bulk([{ id: r.id, ai_status: "", ...(status === "accepted" && old?.status !== status ? { reviewed: true } : {}), history: withHist(r, t, `${old?.status === status ? "Review withdrawn" : status === "accepted" ? "Accepted" : "Turned down"}: ${d.name} v${docVersion(d)}`) }]);
}
export const ReviewBtns = ({ R, api, t, r, d, rev }) => (
  <span className="inline-flex shrink-0 gap-1">
    <button type="button" aria-pressed={rev?.status === "accepted"} aria-label="Accept" title="Accept" onClick={guard("verify", api, () => reviewLink(R, api, t, r, d, "accepted"))} className={`rounded-lg p-1.5 ${rev?.status === "accepted" ? "bg-emerald-600 text-white" : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"}`}><ThumbsUp size={14} /></button>
    <button type="button" aria-pressed={rev?.status === "rejected"} aria-label="Turn down" title="Turn down" onClick={guard("verify", api, () => reviewLink(R, api, t, r, d, "rejected"))} className={`rounded-lg p-1.5 ${rev?.status === "rejected" ? "bg-rose-600 text-white" : "text-slate-400 hover:bg-rose-50 hover:text-rose-600"}`}><ThumbsDown size={14} /></button>
  </span>
);
const Details = ({ d, R, t, api, act, onClose }) => {
  const links = linksOf(R, d); const old = R.versions.filter((v) => v.doc_id === d.id).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const H = ({ children, n }) => <h4 className="mb-1.5 mt-5 flex items-center gap-2 text-[13px] font-black"><span>{children}</span>{n != null && <span className="rounded-full bg-slate-100 px-1.5 text-[11px] text-slate-600 tabular-nums">{n}</span>}</h4>;
  return (
    <Sheet title={<span data-no-i18n>{d.name}</span>} onClose={onClose} foot={<>{!d.archived && <Btn I={Pencil} onClick={() => act("edit", d)}>Edit details</Btn>}<Btn I={Eye} onClick={() => act("preview", d)}>Preview</Btn><Btn kind="primary" I={Download} onClick={() => act("download", d)}>Download</Btn></>}>
      <Facts d={d} t={t} />{d.note && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[13px]" data-no-i18n>{d.note}</p>}
      {d.std && docOutOfDate(d, t) && !d.expires && <p className="mt-2 text-[12.5px] text-rose-700">Older than one year, so it no longer counts as current evidence.</p>}
      <H n={links.length}>Linked audit requirements</H>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {links.map(({ r, rev }) => <div key={r.id} className="flex items-start gap-2 px-3 py-2 text-[13px]"><div className="min-w-0 flex-1"><b className="mr-1.5 font-mono text-[12px]" data-no-i18n>{stdName(r.std)} {r.clause}</b><span>{r.question}</span><div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-slate-500"><span className={`font-bold ${rev?.status === "accepted" ? "text-emerald-700" : rev?.status === "rejected" ? "text-rose-700" : ""}`}>{rev?.status === "accepted" ? "Accepted" : rev?.status === "rejected" ? "Turned down" : "Not reviewed"}</span><span>·</span><span>{PROBLEM[r.problem].label}</span><button type="button" onClick={() => openEvidence(r.std, r.id)} className="inline-flex items-center font-bold text-emerald-700 hover:underline"><span>Open requirement</span><ChevronRight size={12} /></button></div></div>{!d.archived && <ReviewBtns R={R} api={api} t={t} r={r} d={d} rev={rev} />}</div>)}
        {!links.length && <p className="px-3 py-4 text-[13px] text-slate-500">{d.archived ? "Archived documents are not used as evidence." : "Not linked to any requirement yet."}</p>}
      </div>
      {!d.archived && <Btn sm className="mt-2" I={Link2} onClick={() => act("map", d)}>Update mapping</Btn>}
      <H n={old.length + 1}>Versions</H>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-[13px]">
        {[{ ...d, cur: true }, ...old].map((v) => <div key={v.cur ? "cur" : v.id} className="flex items-center gap-2 px-3 py-2"><b data-no-i18n>v{docVersion(v)}</b>{v.cur && <span className="rounded-full bg-emerald-100 px-1.5 text-[11px] font-bold text-emerald-800">Current</span>}<span className="min-w-0 flex-1 break-words text-slate-600"><span className="tabular-nums">{fmt(upDate(v))}</span> · <span data-no-i18n>{v.uploaded_by}</span></span><IconBtn I={Download} label="Download" onClick={() => act("download", v)} /></div>)}
      </div>
      {!d.archived && <Btn sm className="mt-2" I={History} onClick={() => act("version", d)}>Upload new version</Btn>}
      <H>History</H>
      <div className="space-y-1 text-[12.5px] text-slate-600" data-no-i18n>{(d.history || []).length ? [...d.history].reverse().map((h, i) => <div key={i}>{h}</div>) : <span>—</span>}</div>
    </Sheet>
  );
};

// ───────────────────────────── the page ─────────────────────────────
const VIEWS = { all: null, expiring: ["Expiring soon", "Expired"], review: ["Needs review", "Unclassified"], valid: ["Valid"], archived: ["Archived"] };
export default function DocManagement({ R, t, api, loading, error, uploadOpen, setUpload }) {
  const [sp, setSp] = useSearchParams();
  const get = (k) => sp.get(k) || ""; const folder = get("folder") || "all"; const view = get("view") in VIEWS && get("view") ? get("view") : "all";
  const patch = (o) => { const n = new URLSearchParams(sp); Object.entries(o).forEach(([k, v]) => (v && v !== "all" ? n.set(k, v) : n.delete(k))); setSp(n, { replace: true }); };
  const [q, setQ] = useState(""); const [ext, setExt] = useState(""); const [type, setType] = useState(""); const [sort, setSort] = useState({ k: "up", dir: -1 });
  const [win, setWin] = useState(null); // { k, id }
  const F = useMemo(() => folders(R, t), [R, t]);
  const st = useMemo(() => new Map([...R.docs, ...R.archived].map((d) => [d.id, docStatus(d, t)])), [R, t]);
  const n = (v) => R.docs.filter((d) => VIEWS[v].includes(st.get(d.id))).length;
  const inFolder = (d) => folder === "all" || (folder === "none" ? !d.std : d.std === folder);
  const base = (view === "archived" ? R.archived : R.docs).filter(inFolder);
  const s = q.trim().toLowerCase();
  const val = { name: (d) => d.name.toLowerCase(), std: (d) => stdName(d.std || "~"), ver: (d) => parseFloat(docVersion(d)) || 0, up: upDate, exp: (d) => d.expires || "9999", st: (d) => ["Expired", "Expiring soon", "Needs review", "Unclassified", "Valid", "Archived"].indexOf(st.get(d.id)) }[sort.k];
  const list = base.filter((d) => (view === "all" || view === "archived" || VIEWS[view].includes(st.get(d.id))) && (!ext || (ext === "img" ? ["jpg", "jpeg", "png"].includes(d.ext) : d.ext === ext)) && (!type || d.doc_type === type)
    && (!s || `${d.name} ${stdName(d.std)} ${stdOf(d.std)?.full || ""} ${(d.clauses || []).join(" ")} ${d.doc_type || ""} ${d.uploaded_by} ${d.extract || ""}`.toLowerCase().includes(s))).sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || a.name.localeCompare(b.name); });
  const pg = usePages(list); const { reset } = pg;
  useEffect(() => { reset(); }, [folder, view, q, ext, type]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = [...R.docs, ...R.archived]; const cur = win?.id && all.find((d) => d.id === win.id); const docId = get("doc"); const shown = docId && all.find((d) => d.id === docId);
  const addVersion = async (d, file, f, hash, onPct) => {
    const up = await sendFile(file, onPct); const text = await readText(file);
    await api.createRet("doc_version", { doc_id: d.id, version: docVersion(d), name: d.name, ext: d.ext, size: d.size, file_id: d.file_id || "", url: d.url || "", hash: d.hash || "", doc_date: d.doc_date || "", expires: d.expires || "", uploaded_by: d.uploaded_by || "", uploaded_at: upDate(d) });
    const next = String((parseInt(docVersion(d), 10) || 1) + 1); const e = extOf(file.name);
    const linked = linksOf(R, d).map(({ r }) => ({ id: r.id, ai_status: "", history: withHist(r, t, `New version v${next} of ${d.name}`) }));
    await api.bulk([{ id: d.id, version: next, ext: e, name: `${d.name.replace(/\.[^.]+$/, "")}.${e}`, size: file.size, file_id: up.id, url: up.url, hash, extract: text.slice(0, 380), doc_date: f.doc_date || "", expires: f.expires || "", uploaded_by: roleName(), uploaded_at: t, history: withHist(d, t, `Version ${next} uploaded by ${roleName()}`) }, ...linked]);
  };
  const act = (k, d) => {
    if (k === "download") { download(d, api, R); return; }
    if (k === "details") { patch({ doc: d.id }); return; }
    const need = { edit: "edit", map: "edit", version: "upload", archive: "archive", restore: "archive", delete: "delete" }[k];
    if (need && !can(need)) { api.toast("Permission denied: this role cannot do that"); return; }
    if (k === "restore") { api.update(d.id, { archived: false, history: withHist(d, t, "Restored from the archive") }); return; }
    setWin({ k, id: d.id });
  };
  const menu = (d) => [["Details and links", FileText, () => act("details", d)], ...(d.archived ? [["Restore", ArchiveRestore, () => act("restore", d)]] : [["Edit details", Pencil, () => act("edit", d)], ["Update mapping", Link2, () => act("map", d)], ["Upload new version", History, () => act("version", d)], ["Archive", Archive, () => act("archive", d)]]), ["Delete", Trash2, () => act("delete", d), true]];
  const Th = ({ k, children, className = "" }) => <th aria-sort={sort.k === k ? (sort.dir > 0 ? "ascending" : "descending") : undefined} className={`px-2 py-2.5 ${className}`}>{k ? <button type="button" onClick={() => setSort((o) => ({ k, dir: o.k === k ? -o.dir : 1 }))} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900"><span>{children}</span>{sort.k === k && (sort.dir > 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}</button> : children}</th>;
  const Clauses = ({ d }) => { const l = linksOf(R, d); return l.length ? <span className="flex flex-wrap gap-1" data-no-i18n>{l.slice(0, 3).map(({ r }) => <span key={r.id} title={r.question} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">{r.std === d.std ? "" : `${stdName(r.std)} `}{r.clause}</span>)}{l.length > 3 && <span className="text-[11px] text-slate-500">+{l.length - 3}</span>}</span> : <span className="text-slate-400">—</span>; };
  const Std = ({ d }) => (d.std ? <span className="font-semibold" data-no-i18n>{stdName(d.std)}</span> : d.ai_std ? <button type="button" onClick={() => act("map", d)} className="inline-flex items-center gap-1 text-left text-[12px] font-bold text-sky-700 hover:underline"><Sparkles size={12} className="shrink-0" /><span data-no-i18n>{stdName(d.ai_std)}?</span></button> : <span className="text-slate-400">—</span>);
  const row = [["all", "All Standards", R.docs.length, Layers], ...F.map((f) => [f.k, f.label, f.files.length, Folder, f]), ["none", "Unclassified", R.uncategorised.length, Inbox]];
  const curF = F.find((f) => f.k === folder); const filtered = s || ext || type || view !== "all" || folder !== "all";
  const clear = () => { setQ(""); setExt(""); setType(""); patch({ folder: "", view: "" }); };
  const first = loading && !R.docs.length;
  return (
    <div className="space-y-3" data-page="documents">
      <div className="dom-kpis">
        <Kpi I={FileText} tone="bg-slate-100 text-slate-700" label="Total Documents" value={R.docs.length} sub={<><span className="tabular-nums">{R.archived.length}</span> <span>archived</span></>} on={view === "all" && folder === "all"} onClick={clear} />
        <Kpi I={CheckCircle2} tone="bg-emerald-50 text-emerald-700" label="Valid" value={n("valid")} sub="Within their validity period" on={view === "valid"} onClick={() => patch({ view: view === "valid" ? "" : "valid", folder: "" })} />
        <Kpi I={CalendarClock} tone="bg-amber-50 text-amber-700" label="Expiring / Expired" value={n("expiring")} sub={<><span className="tabular-nums">{R.docs.filter((d) => st.get(d.id) === "Expired").length}</span> <span>expired</span> · <span className="tabular-nums">{R.docs.filter((d) => st.get(d.id) === "Expiring soon").length}</span> <span>{`within ${SOON_DAYS} days`}</span></>} on={view === "expiring"} onClick={() => patch({ view: view === "expiring" ? "" : "expiring", folder: "" })} />
        <Kpi I={HelpCircle} tone="bg-sky-50 text-sky-700" label="Needs Review" value={n("review")} sub="Not filed under a standard yet" on={view === "review"} onClick={() => patch({ view: view === "review" ? "" : "review", folder: "" })} />
      </div>
      <div className="dom-split">
        <nav aria-label="Compliance folders" className={`${card} dom-side p-2`}>
          <h2 className="px-2 pb-1.5 pt-1 text-[12px] font-black text-slate-500">Compliance folders</h2>
          {row.map(([k, l, c, I, f]) => { const on = folder === k; const O = on && I === Folder ? FolderOpen : I; return <button key={k} type="button" aria-current={on || undefined} title={f?.full} onClick={() => patch({ folder: k })} className={`flex w-full items-center gap-2 rounded-lg px-2 py-[7px] text-left text-[13px] ${on ? "bg-emerald-50 font-bold text-emerald-800" : "font-medium text-slate-700 hover:bg-slate-50"}`}><O size={16} className={on ? "text-emerald-600" : "text-slate-400"} /><span className="min-w-0 flex-1">{l}</span><span className={`rounded-full px-1.5 text-[11.5px] font-bold tabular-nums ${on ? "bg-emerald-100" : "bg-slate-100 text-slate-600"}`}>{c}</span></button>; })}
        </nav>
        <section className={`${card} min-w-0`}>
          <div className="px-3 pt-1"><Tabs label="Document status" value={view === "valid" ? "all" : view} onChange={(k) => patch({ view: k })} items={[["all", "All Documents", R.docs.filter(inFolder).length], ["expiring", "Expiring / Expired", R.docs.filter((d) => inFolder(d) && VIEWS.expiring.includes(st.get(d.id))).length], ["review", "Needs Review", R.docs.filter((d) => inFolder(d) && VIEWS.review.includes(st.get(d.id))).length], ...(R.archived.length ? [["archived", "Archived", R.archived.filter(inFolder).length]] : [])]} /></div>
          <div className="flex flex-wrap items-center gap-2 p-3">
            <select value={folder} onChange={(e) => patch({ folder: e.target.value })} aria-label="Compliance folders" className={`${inputCls} dom-noside`}>{row.map(([k, l, c]) => <option key={k} value={k}>{l} ({c})</option>)}</select>
            <label className="relative min-w-[200px] flex-1"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, clause or text…" aria-label="Search documents" className={`${inputCls} pl-9`} /></label>
            <select value={ext} onChange={(e) => setExt(e.target.value)} aria-label="File type" className={`${inputCls} !w-auto`}><option value="">All file types</option><option value="pdf">PDF</option><option value="docx">Word</option><option value="xlsx">Excel</option><option value="img">Photo</option></select>
            {R.docs.some((d) => d.doc_type) && <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Document type" className={`${inputCls} !w-auto`}><option value="">All document types</option>{DOC_TYPES.filter((k) => R.docs.some((d) => d.doc_type === k)).map((k) => <option key={k}>{k}</option>)}</select>}
            {filtered && <Btn sm I={X} onClick={clear}>Clear</Btn>}
          </div>
          {curF && <div className="mx-3 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[13px]"><b data-no-i18n>{curF.label}</b>{curF.full !== curF.label && <span className="text-slate-500">{curF.full}</span>}<span className="ml-auto text-slate-600"><b className="tabular-nums">{curF.covered}</b> / <b className="tabular-nums">{curF.total}</b> <span>requirements covered</span></span><button type="button" onClick={() => openEvidence(curF.k)} className="inline-flex items-center font-bold text-emerald-700 hover:underline"><span>Open audit readiness</span><ChevronRight size={14} /></button></div>}
          {first ? <Skeleton /> : error && !R.docs.length ? <Empty I={WifiOff} title="No connection to the document library" text="The records are unavailable right now."><Btn I={RefreshCw} onClick={api.reload}>Retry</Btn></Empty>
            : !list.length ? (s || ext || type ? <Empty I={Search} title="No document matches" text="Try another word or clear the filters."><Btn I={X} onClick={clear}>Clear</Btn></Empty>
              : view !== "all" ? <Empty I={CheckCircle2} title="Nothing here" text="No document has this status." /> : <Empty I={Folder} title="This folder is empty" text="Upload a document or move one here with “Update mapping”."><Btn kind="primary" I={Upload} onClick={() => setUpload(true)}>Upload Documents</Btn></Empty>)
              : <>
                <div className="dom-table overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead><tr className="border-y border-slate-200 bg-slate-50 text-[11.5px] font-bold text-slate-500"><Th k="name" className="pl-3">Document</Th><Th k="std">Standard</Th><Th>Requirement</Th><Th k="ver">Version</Th><Th k="up">Uploaded</Th><Th k="exp">Expiry date</Th><Th k="st">Status</Th><Th className="pr-3">Actions</Th></tr></thead>
                    <tbody>{pg.rows.map((d) => (
                      <tr key={d.id} data-doc={d.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                        <td className="min-w-[190px] py-2.5 pl-3 pr-2"><div className="flex items-center gap-2.5"><TypeBadge ext={d.ext} /><div className="min-w-0"><button type="button" onClick={() => act("details", d)} className="break-words text-left font-bold leading-snug text-slate-900 hover:text-emerald-700 hover:underline" data-no-i18n>{d.name}</button><div className="text-[11.5px] text-slate-500">{d.doc_type && <><span>{d.doc_type}</span> · </>}<span data-no-i18n>{kb(d.size)}</span></div></div></div></td>
                        <td className="whitespace-nowrap px-2"><Std d={d} /></td><td className="px-2"><Clauses d={d} /></td><td className="px-2 tabular-nums" data-no-i18n>v{docVersion(d)}</td>
                        <td className="whitespace-nowrap px-2 tabular-nums text-slate-600">{fmt(upDate(d))}</td><td className="whitespace-nowrap px-2 tabular-nums text-slate-600">{d.expires ? fmt(d.expires) : <span className="text-slate-400">—</span>}</td><td className="px-2"><Status s={st.get(d.id)} /></td>
                        <td className="whitespace-nowrap pr-1"><IconBtn I={Eye} label="Preview" className="!w-7" onClick={() => act("preview", d)} /><IconBtn I={Download} label="Download" className="!w-7" onClick={() => act("download", d)} /><MoreMenu items={menu(d)} /></td>
                      </tr>))}</tbody>
                  </table>
                </div>
                <div className="divide-y divide-slate-100 border-t border-slate-200 dom-cards">{pg.rows.map((d) => (
                  <div key={d.id} data-doc={d.id} className="flex items-start gap-2.5 px-3 py-3"><TypeBadge ext={d.ext} /><div className="min-w-0 flex-1"><button type="button" onClick={() => act("details", d)} className="break-words text-left text-[14px] font-bold leading-snug" data-no-i18n>{d.name}</button><div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-600"><Status s={st.get(d.id)} /><Std d={d} /><Clauses d={d} /></div><div className="mt-1 text-[12px] text-slate-500"><span data-no-i18n>v{docVersion(d)}</span> · <span className="tabular-nums">{fmt(upDate(d))}</span>{d.expires && <> · <span>expires</span> <span className="tabular-nums">{fmt(d.expires)}</span></>}</div></div><IconBtn I={Eye} label="Preview" onClick={() => act("preview", d)} /><MoreMenu items={[["Download", Download, () => act("download", d)], ...menu(d)]} /></div>))}</div>
                {pg.bar}
              </>}
        </section>
      </div>
      {uploadOpen && <UploadModal R={R} t={t} api={api} std0={folder !== "all" && folder !== "none" ? folder : ""} onClose={() => setUpload(false)} addVersion={addVersion} />}
      {shown && !(win && win.id === shown.id && win.k === "preview") && <Details d={shown} R={R} t={t} api={api} act={act} onClose={() => patch({ doc: "" })} />}
      {cur && win.k === "preview" && <Preview d={cur} R={R} t={t} api={api} onClose={() => setWin(null)} />}
      {cur && win.k === "edit" && <EditModal d={cur} t={t} api={api} onClose={() => setWin(null)} />}
      {cur && win.k === "map" && <MapModal d={cur} R={R} t={t} api={api} onClose={() => setWin(null)} />}
      {cur && win.k === "version" && <VersionModal d={cur} api={api} onClose={() => setWin(null)} addVersion={addVersion} />}
      {cur && (win.k === "archive" || win.k === "delete") && (() => { const del = win.k === "delete"; const l = linksOf(R, cur).length; const go = async () => { setWin(null); if (del) { patch({ doc: "" }); await api.removeDoc(cur); } else api.update(cur.id, { archived: true, history: withHist(cur, t, `Archived by ${roleName()}`) }); }; return (
        <Modal title={del ? "Delete this document?" : "Archive this document?"} onClose={() => setWin(null)} foot={<><Btn onClick={() => setWin(null)}>Cancel</Btn><Btn kind={del ? "danger" : "primary"} I={del ? Trash2 : Archive} onClick={go}>{del ? "Delete" : "Archive"}</Btn></>}>
          <p className="break-words text-[14px] font-bold" data-no-i18n>{cur.name}</p>
          <p className="mt-2 text-[13px] text-slate-600">{del ? "The document, its earlier versions and its files are removed. This cannot be undone. Archive keeps them." : "It leaves the library and no longer counts as evidence. You can restore it from the Archived tab."}</p>
          {l > 0 && <p className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] font-semibold text-amber-900"><AlertTriangle size={15} className="shrink-0" /><span><span className="tabular-nums">{l}</span> <span>audit requirements use it. Their readiness is recalculated.</span></span></p>}
        </Modal>); })()}
    </div>
  );
}
