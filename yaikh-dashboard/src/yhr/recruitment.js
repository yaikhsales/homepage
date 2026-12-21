/* YHR → Recruitment (rebuilt 2026-12-16 for TEST FACTORY CO LTD).
 *
 * Tabs, in Gamini's order:
 *   Create Post · Received Applicants · Interview Schedule · Onboarding Confirm ·
 *   Ready to Hire · Talent Pool · Archived · All Applications
 *
 * Create Post: pick one of 3 poster templates, 1–3 job titles, a salary range
 * (or hide it) and a closing date → Generate saves the post (Mongo
 * job_postings via /api/job-postings) and gives the share link
 * https://yaikh.com/join/<JP-no> for Facebook / Telegram. Whoever opens it
 * lands on yaikh.com's JOIN Yai section and applies; the application shows up
 * here under Received Applicants (Mongo candidates, stage "received").
 *
 * The poster itself is drawn by yaikh.com (/jobposter), the same component the
 * public page uses; this panel shows it in an iframe and saves it as PNG.
 *
 * Moving a candidate between tabs = PATCH /api/candidates {no, stage}. The
 * Interview tab only lists who is at stage "interview"; the Interview screen
 * (yhr/interview.js) does the scheduling.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { QRCodeCanvas } from "qrcode.react";
import {
  ArrowLeft,
  Archive,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Inbox,
  Layers,
  Mail,
  MessageCircle,
  MoreVertical,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  Send,
  Search,
  Sparkles,
  UserCheck,
  Video,
  X,
  FileText,
} from "lucide-react";
import GeneralAIAgent from "../general-ag";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";

const COMPANY = "TEST FACTORY CO LTD";
const POSTER_W = 540;
const POSTER_H = 720;
const PREVIEW_W = 300; // 300×400 preview: fits beside the form on a 1512 laptop, PA open or closed

// Job titles come from HR Settings → Job titles (GET /api/job-titles):
// Khmer · English · Chinese, grouped by department, only active ones shown.

const OFFICE = "TEST FACTORY CO LTD office, Phnom Penh";
const MODE_BADGE = {
  onsite: ["CALL IN", "bg-amber-50 text-amber-700 border-amber-200"],
  teams: ["TEAMS", "bg-indigo-50 text-indigo-700 border-indigo-200"],
  zoom: ["ZOOM", "bg-sky-50 text-sky-700 border-sky-200"],
};

const TEMPLATES = [
  { id: "teal", name: "Dark teal", sub: "Tech look", swatch: "linear-gradient(135deg,#04121c,#0b3b47 60%,#2dd4bf)" },
  { id: "orange", name: "Bright orange", sub: "Factory look", swatch: "linear-gradient(135deg,#fff7ed,#fdba74 60%,#f97316)" },
  { id: "blue", name: "Clean blue", sub: "Corporate look", swatch: "linear-gradient(160deg,#0b2a6f,#143c8c 45%,#eef3ff 46%)" },
];

const TABS = [
  { id: "post", label: "Create Post", icon: Plus },
  { id: "received", label: "Received Applicants", icon: Inbox, stages: ["received", "new", "screening"] },
  { id: "interview", label: "Interview Schedule", icon: CalendarClock, stages: ["interview"] },
  { id: "onboarding", label: "Onboarding Confirm", icon: ClipboardCheck, stages: ["onboarding", "offer"] },
  { id: "ready", label: "Ready to Hire", icon: UserCheck, stages: ["ready"] },
  { id: "talent", label: "Talent Pool", icon: Sparkles, stages: ["talent_pool"] },
  { id: "archived", label: "Archived", icon: Archive, stages: ["archived", "rejected"] },
  { id: "all", label: "All Applications", icon: Layers },
];

const STAGE_BADGE = {
  received: ["RECEIVED", "bg-sky-50 text-sky-700 border-sky-200"],
  new: ["RECEIVED", "bg-sky-50 text-sky-700 border-sky-200"],
  screening: ["SCREENING", "bg-sky-50 text-sky-700 border-sky-200"],
  interview: ["INTERVIEW", "bg-violet-50 text-violet-700 border-violet-200"],
  onboarding: ["ONBOARDING", "bg-amber-50 text-amber-700 border-amber-200"],
  offer: ["ONBOARDING", "bg-amber-50 text-amber-700 border-amber-200"],
  ready: ["READY TO HIRE", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  hired: ["HIRED", "bg-emerald-600 text-white border-emerald-600"],
  talent_pool: ["TALENT POOL", "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200"],
  archived: ["ARCHIVED", "bg-slate-100 text-slate-600 border-slate-200"],
  rejected: ["REJECTED", "bg-rose-50 text-rose-700 border-rose-200"],
};

const AVATAR_TONES = ["bg-sky-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500"];

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

/* URL-safe base64 of a draft, read by yaikh.com/jobposter?d=… (decodePreview). */
const encodeDraft = (p) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(p))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const joinLink = (no) => `https://yaikh.com/join/${no}`;

const fmtWhen = (doc) => {
  const d = new Date(doc.submitted_at || doc.createdAt || Date.now());
  return {
    date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
};

/* Save a post's poster as PNG: load yaikh.com/jobposter?no=… in a hidden
 * iframe (same origin) and copy it with html2canvas. */
async function downloadPoster(no) {
  const frame = document.createElement("iframe");
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${POSTER_W}px;height:${POSTER_H}px;border:0;`;
  frame.src = `/jobposter?no=${encodeURIComponent(no)}`;
  document.body.appendChild(frame);
  try {
    let el = null;
    for (let i = 0; i < 40 && !el; i++) {
      await new Promise((r) => setTimeout(r, 250));
      el = frame.contentDocument && frame.contentDocument.getElementById("poster");
    }
    if (!el) throw new Error("The poster did not load.");
    try {
      await frame.contentDocument.fonts.ready;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 300));
    const { default: html2canvas } = await import("html2canvas");
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: null, useCORS: true, logging: false });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${no}-poster.png`;
    a.click();
  } finally {
    frame.remove();
  }
}

function Avatar({ doc, idx }) {
  const name = doc.name_en || doc.name_kh || "?";
  const [broken, setBroken] = useState(false);
  const src = doc.photo_id ? `/api/join/file?id=${doc.photo_id}` : doc.photo_url;
  if (src && !broken) return <img src={src} alt="" onError={() => setBroken(true)} className="w-11 h-11 rounded-full object-cover border border-slate-200" />;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className={`w-11 h-11 rounded-full ${AVATAR_TONES[idx % AVATAR_TONES.length]} text-white flex items-center justify-center font-bold text-sm`}>
      {initials || "?"}
    </div>
  );
}

/* ─────────────── Create Post ─────────────── */
// Compact layout (Gamini 12-16): the whole form + preview fits a 1512×860 laptop, PA open or closed.
// Job titles: one search box (Khmer / English / 中文) with a dropdown; "+ Add your own title" is the last item.
const Step = ({ n, title, children, className = "" }) => (
  <div className={`mb-4 ${className}`}>
    <div className="flex items-center gap-2 mb-1.5">
      <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">{n}</span>
      <span className="font-bold text-sm text-slate-800">{title}</span>
    </div>
    {children}
  </div>
);

function TitlePicker({ catalog, setCatalog, titles, setTitles, lang, onChange }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState(null); // { km, en, zh, dept } while the add pop-up is open
  const [err, setErr] = useState("");
  const [adding, setAdding] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const depts = useMemo(() => [...new Set(catalog.map((t) => t.dept || "Other"))], [catalog]);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    const picked = new Set(titles.map((t) => t.en));
    return catalog
      .filter((t) => !picked.has(t.en))
      .filter((t) => !s || [t.km, t.en, t.zh, t.dept].some((x) => String(x || "").toLowerCase().includes(s)))
      .slice(0, 8);
  }, [catalog, q, titles]);
  const full = titles.length >= 3;
  const pick = (t) => {
    if (full) return;
    setTitles((cur) => [...cur, { km: t.km, en: t.en, zh: t.zh }]);
    setQ("");
    setOpen(false);
    onChange();
  };
  const startOwn = () => {
    const s = q.trim();
    const isKm = /[ក-៿]/.test(s), isZh = /[一-鿿]/.test(s);
    setOwn({ km: isKm ? s : "", zh: isZh ? s : "", en: !isKm && !isZh ? s : "", dept: "", level: "" });
    setErr("");
    setOpen(false);
  };
  const saveOwn = async () => {
    const t = { km: own.km.trim(), en: own.en.trim(), zh: own.zh.trim(), dept: own.dept.trim() || "Other", level: own.level };
    if (!t.km || !t.en || !t.zh) return setErr("Fill Khmer, English and Chinese.");
    setAdding(true);
    setErr("");
    try {
      const r = await fetch("/api/job-titles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Could not add the title.");
      setCatalog((c) => [...c, j.item]);
      setOwn(null);
      pick(j.item);
    } catch (e) {
      setErr(e.message);
    } finally {
      setAdding(false);
    }
  };
  const field = "w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm";
  return (
    <div ref={box} className="relative">
      <div className="relative">
        <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          disabled={full}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) pick(matches[0]); if (e.key === "Escape") setOpen(false); }}
          placeholder={full ? "3 titles picked — remove one to change" : "Search job title · ស្វែងរក · 搜索职位"}
          className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-sm disabled:bg-slate-50"
        />
      </div>
      {open && !full && (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
          {catalog.length === 0 && <div className="px-3 py-2 text-sm text-slate-400">Loading titles from HR Settings…</div>}
          {matches.map((t) => (
            <button key={t.key} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(t)} className="w-full text-left px-3 py-1.5 text-sm hover:bg-blue-50 flex items-baseline gap-2">
              <span className="font-semibold text-slate-800">{t.km}</span>
              <span className="text-slate-500">{t.en}</span>
              <span className="text-rose-500">{t.zh}</span>
              <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-400">{t.dept}</span>
            </button>
          ))}
          {catalog.length > 0 && matches.length === 0 && <div className="px-3 py-1.5 text-sm text-slate-400">No match in HR Settings.</div>}
          <button onMouseDown={(e) => e.preventDefault()} onClick={startOwn} className="w-full text-left px-3 py-2 text-sm font-semibold text-blue-700 border-t border-slate-100 hover:bg-blue-50 flex items-center gap-1.5">
            <Plus size={14} /> Add your own title{q.trim() ? `: “${q.trim()}”` : ""}
          </button>
        </div>
      )}
      {own && (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-blue-200 bg-white shadow-xl p-3">
          <div className="text-xs font-bold text-slate-600 mb-2">New job title · saved to HR Settings</div>
          <div className="grid grid-cols-2 gap-2">
            <input autoFocus className={field} placeholder="ខ្មែរ Khmer" value={own.km} onChange={(e) => setOwn({ ...own, km: e.target.value })} />
            <input className={field} placeholder="English" value={own.en} onChange={(e) => setOwn({ ...own, en: e.target.value })} />
            <input className={field} placeholder="中文 Chinese" value={own.zh} onChange={(e) => setOwn({ ...own, zh: e.target.value })} />
            <input className={field} placeholder="Department" list="cp-depts" value={own.dept} onChange={(e) => setOwn({ ...own, dept: e.target.value })} />
            <datalist id="cp-depts">{depts.map((d) => <option key={d} value={d} />)}</datalist>
            <select className={`${field} col-span-2 text-slate-700`} value={own.level} onChange={(e) => setOwn({ ...own, level: e.target.value })}>
              <option value="">Level…</option>
              {["Manager", "Executive", "Supervisor", "Leader", "Officer", "Worker"].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          {err && <div className="mt-2 text-xs font-semibold text-rose-600">{err}</div>}
          <div className="mt-2 flex justify-end gap-2">
            <button onClick={() => setOwn(null)} className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <button onClick={saveOwn} disabled={adding} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">{adding ? "Adding…" : "Add & select"}</button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5 mt-2 min-h-[30px]">
        {titles.length === 0 && <span className="text-xs text-slate-400 self-center">Up to 3 titles per post.</span>}
        {titles.map((t) => (
          <span key={t.en} className="rounded-full bg-blue-600 text-white pl-3 pr-1.5 py-1 text-[13px] flex items-center gap-1">
            {lang === "zh" ? t.zh || t.km : t.km} <span className="text-blue-100">{t.en}</span>
            <button onClick={() => { setTitles((c) => c.filter((x) => x.en !== t.en)); onChange(); }} title="Remove" className="rounded-full hover:bg-white/20 p-0.5">
              <X size={13} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/* QR for a post's apply link (Gamini 12-21): scan → yaikh.com/join/<no>. Drawn on the
 * device (qrcode.react), nothing sent to any QR web service. */
function QrModal({ no, onClose }) {
  const box = useRef(null);
  const link = joinLink(no);
  const save = () => {
    const c = box.current && box.current.querySelector("canvas");
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${no}-QR.png`;
    a.click();
  };
  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="font-bold text-slate-800 flex items-center gap-2"><QrCode size={18} /> QR · {no}</div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
        </div>
        <div ref={box} className="mt-4 flex justify-center rounded-xl border border-slate-200 bg-white p-3">
          <QRCodeCanvas value={link} size={220} level="M" includeMargin data-qr-link={link} />
        </div>
        <div className="mt-2 text-center text-xs font-semibold text-slate-600">ស្កេនដើម្បីដាក់ពាក្យ · Scan to apply</div>
        <div className="mt-1 text-center text-[11px] text-slate-400 break-all">{link}</div>
        <button onClick={save} className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 flex items-center justify-center gap-2">
          <Download size={15} /> Download QR
        </button>
      </div>
    </div>
  );
}

function CreatePost({ posts, counts, onSaved, reloadPosts }) {
  const [template, setTemplate] = useState("teal");
  const [lang, setLang] = useState("km");
  const [titles, setTitles] = useState([]);
  const [catalog, setCatalog] = useState([]);
  useEffect(() => {
    fetch("/api/job-titles")
      .then((r) => r.json())
      .then((j) => j?.ok && setCatalog(j.items.filter((t) => t.active !== false)))
      .catch(() => {});
  }, []);
  const [showSalary, setShowSalary] = useState(true);
  const [salary, setSalary] = useState({ min: 220, max: 300 });
  const [closing, setClosing] = useState(addDays(14));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState("");
  const [qrFor, setQrFor] = useState("");

  const draft = useMemo(
    () => ({
      template,
      lang,
      titles,
      salary: { show: showSalary, min: showSalary ? Number(salary.min) || null : null, max: showSalary ? Number(salary.max) || null : null },
      closing_at: closing,
      ...(saved ? { no: saved.no } : {}),
    }),
    [template, lang, titles, showSalary, salary, closing, saved],
  );
  const previewSrc = titles.length ? `/jobposter?d=${encodeDraft(draft)}` : null;

  const generate = async () => {
    setError("");
    if (!titles.length) return setError("Pick at least one job title.");
    setSaving(true);
    try {
      const r = await fetch("/api/job-postings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, no: undefined, created_by: localStorage.getItem("yai-acct-name") || "" }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Could not save the post.");
      setSaved(j.item);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const copy = async (no) => {
    try {
      await navigator.clipboard.writeText(joinLink(no));
      setCopied(no);
      setTimeout(() => setCopied(""), 1800);
    } catch (_) {
      window.prompt("Copy this link", joinLink(no));
    }
  };
  const png = async (no) => {
    setBusy(no);
    try {
      await downloadPoster(no);
    } catch (e) {
      alert(e.message || "Could not save the poster.");
    } finally {
      setBusy("");
    }
  };
  const setStatus = async (no, status) => {
    await fetch("/api/job-postings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no, status }) });
    reloadPosts();
  };

  return (
    <div className="px-5 pt-4 pb-6">
      {qrFor && <QrModal no={qrFor} onClose={() => setQrFor("")} />}
      <div className="flex flex-wrap items-start gap-6">
        <div className="w-full max-w-[560px]">
          <div className="flex flex-wrap gap-x-6">
            <Step n={1} title="Template">
              <div className="flex gap-2">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setTemplate(t.id); setSaved(null); }}
                    title={t.sub}
                    className={`w-[104px] rounded-lg border-2 p-1 text-left transition ${template === t.id ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    <div className="h-7 rounded" style={{ background: t.swatch }} />
                    <div className="mt-1 text-xs font-bold text-slate-800 leading-tight">{t.name}</div>
                  </button>
                ))}
              </div>
            </Step>
            <Step n={2} title="Language">
              <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold">
                {[
                  ["km", "ខ្មែរ + EN"],
                  ["zh", "中文 + EN"],
                ].map(([id, label]) => (
                  <button key={id} onClick={() => { setLang(id); setSaved(null); }} className={`px-3 py-2 ${lang === id ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>
                    {label}
                  </button>
                ))}
              </div>
            </Step>
          </div>

          <Step n={3} title={`Job titles (${titles.length}/3)`}>
            <TitlePicker catalog={catalog} setCatalog={setCatalog} titles={titles} setTitles={setTitles} lang={lang} onChange={() => setSaved(null)} />
          </Step>

          <div className="flex flex-wrap gap-x-6">
            <Step n={4} title="Salary">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-xs font-semibold">
                  <button onClick={() => { setShowSalary(true); setSaved(null); }} className={`px-2.5 py-2 ${showSalary ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>Range</button>
                  <button onClick={() => { setShowSalary(false); setSaved(null); }} className={`px-2.5 py-2 ${!showSalary ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>Hide</button>
                </div>
                {showSalary && (
                  <div className="flex items-center gap-1.5 text-sm">
                    <span className="text-slate-500">$</span>
                    <input type="number" min="0" value={salary.min} onChange={(e) => { setSalary({ ...salary, min: e.target.value }); setSaved(null); }} className="w-[68px] rounded-md border border-slate-300 px-2 py-1.5" />
                    <span className="text-slate-500">–</span>
                    <input type="number" min="0" value={salary.max} onChange={(e) => { setSalary({ ...salary, max: e.target.value }); setSaved(null); }} className="w-[68px] rounded-md border border-slate-300 px-2 py-1.5" />
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>
                )}
              </div>
            </Step>
            <Step n={5} title="Closing date">
              <input type="date" value={closing} min={addDays(0)} onChange={(e) => { setClosing(e.target.value); setSaved(null); }} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm" />
            </Step>
          </div>

          {error && <p className="mb-2 text-sm font-semibold text-rose-600">{error}</p>}

          {saved ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 size={18} /> Post {saved.no} saved — share on Facebook or Telegram
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="rounded-md bg-white border border-emerald-200 px-2 py-1.5 text-xs text-slate-800">{joinLink(saved.no)}</code>
                <button onClick={() => copy(saved.no)} className="rounded-md bg-emerald-600 text-white px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1">
                  <Copy size={13} /> {copied === saved.no ? "Copied" : "Copy link"}
                </button>
                <a href={joinLink(saved.no)} target="_blank" rel="noreferrer" className="rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1">
                  <ExternalLink size={13} /> Open
                </a>
                <button onClick={() => png(saved.no)} disabled={busy === saved.no} className="rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1 disabled:opacity-50">
                  <Download size={13} /> {busy === saved.no ? "Saving…" : "Poster PNG"}
                </button>
                <button onClick={() => setQrFor(saved.no)} className="rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1">
                  <QrCode size={13} /> QR
                </button>
                <button onClick={() => setSaved(null)} className="text-xs font-semibold text-emerald-700 underline">Make another</button>
              </div>
            </div>
          ) : (
            <button onClick={generate} disabled={saving || !titles.length} className="rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white shadow hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
              <Send size={16} /> {saving ? "Generating…" : "Generate post & link"}
            </button>
          )}
        </div>

        <div className="sticky top-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Preview</div>
          <div className="rounded-xl overflow-hidden shadow-lg border border-slate-200 bg-slate-100" style={{ width: PREVIEW_W, height: PREVIEW_W * POSTER_H / POSTER_W }}>
            {previewSrc ? (
              <iframe
                key={previewSrc}
                title="Poster preview"
                src={previewSrc}
                style={{ width: POSTER_W, height: POSTER_H, border: 0, transform: `scale(${PREVIEW_W / POSTER_W})`, transformOrigin: "top left" }}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400 px-6 text-center">Pick a job title to see the poster</div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div className="font-bold text-slate-800 mb-3">Posts ({posts.length})</div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Post</th>
                <th className="text-left px-4 py-3">Job titles</th>
                <th className="text-left px-4 py-3">Closes</th>
                <th className="text-left px-4 py-3">Applicants</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Share</th>
              </tr>
            </thead>
            <tbody>
              {posts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">No posts yet.</td>
                </tr>
              )}
              {posts.map((p) => (
                <tr key={p.no} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-mono font-bold text-slate-700">
                    {p.no}
                    {p.lang === "zh" && <div className="text-[10px] font-sans font-bold text-rose-600">中文</div>}
                  </td>
                  <td className="px-4 py-3">
                    {(p.titles || []).map((t) => (
                      <div key={t.en + t.km}>
                        <span className="font-semibold">{p.lang === "zh" ? t.zh || t.km : t.km || t.zh}</span> <span className="text-slate-400">{t.en}</span>
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.closing_at}</td>
                  <td className="px-4 py-3 font-semibold">{counts[p.no] || 0}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.status === "open" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{p.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => copy(p.no)} title="Copy link" className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1">
                        <Copy size={13} /> {copied === p.no ? "Copied" : "Link"}
                      </button>
                      <button onClick={() => png(p.no)} disabled={busy === p.no} title="Poster PNG" className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 disabled:opacity-50">
                        <Download size={13} /> {busy === p.no ? "…" : "PNG"}
                      </button>
                      <button onClick={() => setQrFor(p.no)} title="QR code" className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1">
                        <QrCode size={13} /> QR
                      </button>
                      <button onClick={() => setStatus(p.no, p.status === "open" ? "closed" : "open")} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        {p.status === "open" ? "Close" : "Reopen"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Applicant tables ─────────────── */
function RowMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  if (!items.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-xl py-1">
          {items.map((it) => (
            <button
              key={it.label}
              onClick={() => {
                setOpen(false);
                it.run();
              }}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              {it.icon && <it.icon size={14} />} {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const fmtSlot = (iso) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });

/* Interview button → call in at the office, or online on Teams / Zoom. */
function InterviewModal({ cand, onClose, onBooked }) {
  const [mode, setMode] = useState("onsite");
  const [date, setDate] = useState(addDays(1));
  const [time, setTime] = useState("09:00");
  const [dur, setDur] = useState(30);
  const [location, setLocation] = useState(OFFICE);
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const start = new Date(`${date}T${time}`);
  const end = new Date(start.getTime() + dur * 60000);
  const name = cand.name_en || cand.name_kh;
  const subject = `Interview: ${name} - ${cand.position || "TEST FACTORY CO LTD"}`;

  const setUpTeams = () => {
    const q = new URLSearchParams({ subject, startTime: start.toISOString(), endTime: end.toISOString(), content: `${COMPANY} interview for ${cand.position || "the role"}.` });
    window.open(`https://teams.microsoft.com/l/meeting/new?${q.toString()}`, "_blank", "noopener");
  };
  const setUpZoom = () => window.open("https://zoom.us/meeting/schedule", "_blank", "noopener");

  const confirm = async () => {
    setError("");
    if (Number.isNaN(start.getTime())) return setError("Pick the date and time.");
    setSaving(true);
    try {
      const r = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_no: cand.no,
          mode,
          scheduled_at: start.toISOString(),
          duration_min: dur,
          location: mode === "onsite" ? location : undefined,
          meeting_link: mode === "onsite" ? undefined : link.trim() || undefined,
          by: localStorage.getItem("yai-acct-name") || "",
        }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Not saved");
      onBooked(j.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const ModeBtn = ({ id, title, sub }) => (
    <button onClick={() => setMode(id)} className={`flex-1 rounded-xl border-2 p-3 text-left ${mode === id ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:border-slate-300"}`}>
      <div className="font-bold text-slate-800 text-sm">{title}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[200] bg-slate-900/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <div className="font-black text-slate-800">Schedule interview</div>
            <div className="text-xs text-slate-500">
              {name} · {cand.position || "—"} · {cand.no}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <ModeBtn id="onsite" title="Call in" sub="At the office" />
            <ModeBtn id="teams" title="Teams" sub="Online" />
            <ModeBtn id="zoom" title="Zoom" sub="Online" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="text-xs font-semibold text-slate-600">
              Date
              <input type="date" value={date} min={addDays(0)} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Time
              <input type="time" value={time} step={900} onChange={(e) => setTime(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Length
              <select value={dur} onChange={(e) => setDur(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm">
                {[15, 30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </label>
          </div>
          {mode === "onsite" ? (
            <label className="block text-xs font-semibold text-slate-600">
              Office location
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
          ) : (
            <div className="space-y-2">
              <button onClick={mode === "teams" ? setUpTeams : setUpZoom} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2">
                <ExternalLink size={14} /> Set up {mode === "teams" ? "Teams" : "Zoom"} meeting
              </button>
              <label className="block text-xs font-semibold text-slate-600">
                Meeting link <span className="font-normal text-slate-400">(optional — paste it from {mode === "teams" ? "Teams" : "Zoom"})</span>
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
            </div>
          )}
          {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600">
            Cancel
          </button>
          <button onClick={confirm} disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50 flex items-center gap-1">
            <CheckCircle2 size={15} /> {saving ? "Saving…" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

const FORM_LABELS = {
  sex: "Gender",
  name_en: "Full name",
  name_kh: "Full name (Khmer)",
  nationality: "Nationality",
  dob: "Date of birth",
  position: "Position applied",
  id_card: "ID card number",
  place_of_birth: "Place of birth",
  address: "Present address",
  alt_name: "Alternative contact",
  alt_relation: "Relationship",
  alt_phone: "Tel",
  alt_address: "Address",
};

/* Click an applicant → what they sent. */
function Details({ cand, iv, onClose }) {
  const f = cand.form || {};
  const rows = Object.keys(FORM_LABELS)
    .map((k) => [FORM_LABELS[k], k === "sex" ? { M: "Male", F: "Female" }[f[k]] || f[k] : f[k] ?? cand[k]])
    .filter(([, v]) => v);
  return (
    <div className="fixed inset-0 z-[200] bg-slate-900/40 flex justify-end" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <Avatar doc={cand} idx={0} />
          <div className="flex-1">
            <div className="font-black text-slate-800">{cand.name_en || cand.name_kh}</div>
            <div className="text-xs text-slate-500">
              {cand.no} · {cand.job_posting_no || "—"}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4 text-sm">
          <div className="space-y-1">
            {cand.phone && <div className="flex items-center gap-2 text-slate-700"><Phone size={13} /> {cand.phone}</div>}
            {cand.telegram && <div className="flex items-center gap-2 text-slate-700"><Send size={13} /> @{cand.telegram}</div>}
            {cand.email && <div className="flex items-center gap-2 text-slate-700"><Mail size={13} /> {cand.email}</div>}
          </div>
          {iv && (
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
              <div className="text-xs font-bold text-violet-700 mb-1">Interview {iv.no}</div>
              <div className="font-semibold text-slate-800">{fmtSlot(iv.scheduled_at)}</div>
              <div className="text-slate-600">{iv.mode === "onsite" ? iv.location : iv.mode === "teams" ? "Microsoft Teams" : "Zoom"}</div>
              {iv.meeting_link && <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="text-blue-600 underline break-all">{iv.meeting_link}</a>}
            </div>
          )}
          <table className="w-full">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-t border-slate-100">
                  <td className="py-1.5 pr-3 text-slate-500 align-top whitespace-nowrap">{k}</td>
                  <td className="py-1.5 text-slate-800">{String(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {cand.cv_id && (
            <a href={`/api/join/file?id=${cand.cv_id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
              <FileText size={15} /> Open CV
            </a>
          )}
          {!cand.form && <p className="text-xs text-slate-400">Added before the online form; no form details.</p>}
        </div>
      </div>
    </div>
  );
}

function Applicants({ tab, rows, move, ivOf, onBook, onDetail, decide }) {
  const navigate = useNavigate();
  const [cat, setCat] = useState("");
  const [hiring, setHiring] = useState(null);
  // Confirm → activate as staff (EMP no) and go straight to Employee Profile with that person open.
  const hire = async (r) => {
    if (hiring) return;
    setHiring(r.no);
    try {
      const res = await fetch("/api/induction", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "quick_hire", candidate_no: r.no }) });
      const j = await res.json();
      if (!res.ok || !j.ok || !j.employee_no) throw new Error(j.error || "Not saved");
      navigate(`/dashboard/onboarding?emp=${encodeURIComponent(j.employee_no)}`);
    } catch (e) {
      setHiring(null);
      window.alert(`Could not add ${r.name_en || r.no} to Employee Profile: ${e.message}`);
    }
  };
  const positions = useMemo(() => Array.from(new Set(rows.map((r) => r.position).filter(Boolean))).sort(), [rows]);
  const shown = tab === "talent" && cat ? rows.filter((r) => r.position === cat) : rows;

  const actions = (r) => {
    const btn = (label, cls, icon, run) => ({ label, cls, icon, run });
    const green = "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100";
    const red = "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100";
    const blue = "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100";
    const toPool = { label: "Move to Talent Pool", icon: Sparkles, run: () => move(r, "talent_pool") };
    const toArchive = { label: "Archive", icon: Archive, run: () => move(r, "archived") };
    switch (tab) {
      case "received":
        return {
          main: [
            btn("Interview", green, CalendarClock, () => onBook(r)),
            btn("Reject", red, X, () => window.confirm(`Reject ${r.name_en || r.name_kh}?`) && move(r, "rejected")),
          ],
          menu: [toPool, toArchive],
        };
      case "interview":
        return {
          main: [
            btn("Passed → Onboarding", green, CheckCircle2, () => decide(r, "pass", "onboarding")),
            btn("Fail", red, X, () => decide(r, "fail", "talent_pool")),
          ],
          menu: [
            { label: "Reschedule", icon: CalendarClock, run: () => onBook(r) },
            { label: "Fail → Talent Pool", icon: Sparkles, run: () => decide(r, "fail", "talent_pool") },
            { label: "Fail → Archive", icon: Archive, run: () => decide(r, "fail", "archived") },
          ],
        };
      case "onboarding":
        return {
          main: [
            btn("Onboarding form", blue, ClipboardCheck, () => navigate(`/dashboard/onboarding?candidate=${r.no}`)),
            btn(hiring === r.no ? "Adding…" : "Confirm", green, ClipboardCheck, () => hire(r)),
          ],
          menu: [toPool, toArchive],
        };
      case "ready":
        return {
          main: [
            btn("Onboarding form", blue, ClipboardCheck, () => navigate(`/dashboard/onboarding?candidate=${r.no}`)),
            btn(hiring === r.no ? "Adding…" : "Hired", green, BadgeCheck, () => hire(r)),
          ],
          menu: [toArchive],
        };
      case "talent":
        return { main: [btn("Interview", green, CalendarClock, () => onBook(r))], menu: [toArchive] };
      case "archived":
        return { main: [btn("Restore", blue, RotateCcw, () => move(r, "received"))], menu: [] };
      default:
        return { main: [], menu: [] };
    }
  };

  return (
    <div className="p-6 lg:p-8">
      {tab === "talent" && positions.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {["", ...positions].map((p) => (
            <button key={p || "all"} onClick={() => setCat(p)} className={`rounded-full border px-3 py-1 text-sm font-semibold ${cat === p ? "bg-fuchsia-600 border-fuchsia-600 text-white" : "border-slate-300 text-slate-600"}`}>
              {p || "All categories"}
            </button>
          ))}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="text-left px-5 py-3">Applicant / Contact</th>
              <th className="text-left px-5 py-3">Position applied for</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">{tab === "interview" ? "Interview" : "Submitted"}</th>
              <th className="text-right px-5 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-400">Nobody here yet.</td>
              </tr>
            )}
            {shown.map((r, i) => {
              const [label, tone] = STAGE_BADGE[r.stage] || [String(r.stage || "—").toUpperCase(), "bg-slate-100 text-slate-600 border-slate-200"];
              const when = fmtWhen(r);
              const a = actions(r);
              return (
                <tr key={r.no || i} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar doc={r} idx={i} />
                      <div>
                        <div className="font-bold text-slate-800 cursor-pointer hover:text-blue-700" onClick={() => onDetail(r)}>
                          {r.name_en || r.name_kh}
                          {r.name_en && r.name_kh && r.name_kh !== r.name_en && <span className="font-normal text-slate-400"> · {r.name_kh}</span>}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <Phone size={11} /> {r.phone || "—"}
                        </div>
                        {(r.email || r.telegram) && (
                          <div className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail size={11} /> {r.email || `@${r.telegram}`}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-700">
                    {r.position || <span className="text-slate-400">Not specified</span>}
                    {r.job_posting_no && <div className="text-xs text-slate-400 font-mono">{r.job_posting_no}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-md border px-2 py-1 text-[11px] font-bold tracking-wide ${tone}`}>{label}</span>
                  </td>
                  <td className="px-5 py-3">
                    {tab === "interview" && ivOf(r) ? (
                      (() => {
                        const iv = ivOf(r);
                        const [ml, mt] = MODE_BADGE[iv.mode] || ["—", "bg-slate-100 text-slate-600 border-slate-200"];
                        return (
                          <div>
                            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${mt}`}>{ml}</span>
                            <div className="mt-1 font-semibold text-slate-700">{fmtSlot(iv.scheduled_at)}</div>
                            <div className="text-xs text-slate-500 max-w-[220px] truncate">
                              {iv.mode === "onsite" ? iv.location : iv.meeting_link ? (
                                <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="text-blue-600 underline">Join link</a>
                              ) : (
                                "Link not added yet"
                              )}
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <>
                        <div className="text-slate-700">{when.date}</div>
                        <div className="text-xs text-slate-400">{when.time}</div>
                      </>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {a.main.map((b) => (
                        <button key={b.label} onClick={b.run} className={`rounded-lg border px-3 py-1.5 text-xs font-bold flex items-center gap-1 ${b.cls}`}>
                          <b.icon size={13} /> {b.label}
                        </button>
                      ))}
                      <RowMenu items={a.menu} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─────────────── Page ─────────────── */
const Recruitment = ({ onBack }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState(() => {
    const t = new URLSearchParams(location.search).get("tab");
    return TABS.some((x) => x.id === t) ? t : "post";
  });
  const [posts, setPosts] = useState([]);
  const [cands, setCands] = useState([]);
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [toast, setToast] = useState("");
  const [ivs, setIvs] = useState([]);
  const [booking, setBooking] = useState(null);
  const [detail, setDetail] = useState(null);

  const loadPosts = useCallback(() => {
    fetch("/api/job-postings?kind=poster")
      .then((r) => r.json())
      .then((j) => j?.ok && setPosts(j.items))
      .catch(() => {});
  }, []);
  const loadCands = useCallback(() => {
    fetch("/api/candidates")
      .then((r) => r.json())
      .then((j) => j?.ok && setCands(j.items))
      .catch(() => {});
  }, []);
  const loadIvs = useCallback(() => {
    fetch("/api/interviews")
      .then((r) => r.json())
      .then((j) => j?.ok && setIvs(j.items))
      .catch(() => {});
  }, []);
  useEffect(() => {
    loadPosts();
    loadCands();
    loadIvs();
  }, [loadPosts, loadCands, loadIvs]);

  // Latest booking per candidate (a scheduled one wins).
  const ivOf = useCallback(
    (c) => {
      const mine = ivs.filter((i) => i.candidate_no === c.no && i.mode);
      return mine.find((i) => i.status === "scheduled") || mine[0] || null;
    },
    [ivs],
  );

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  const decide = async (r, outcome, stage) => {
    const iv = ivOf(r);
    if (iv) await fetch("/api/interviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: iv.no, outcome }) }).catch(() => {});
    await move(r, stage);
    loadIvs();
  };

  const counts = useMemo(() => {
    const c = {};
    cands.forEach((x) => x.job_posting_no && (c[x.job_posting_no] = (c[x.job_posting_no] || 0) + 1));
    return c;
  }, [cands]);

  const rowsFor = (t) => {
    const def = TABS.find((x) => x.id === t);
    if (!def || t === "post") return [];
    return def.stages ? cands.filter((c) => def.stages.includes(c.stage || "new")) : cands;
  };

  const move = async (r, stage) => {
    // Show it at once; put it back if the server says no.
    const before = cands;
    setCands((cur) => cur.map((c) => (c.no === r.no ? { ...c, stage } : c)));
    try {
      const res = await fetch("/api/candidates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no: r.no, stage, by: localStorage.getItem("yai-acct-name") || "" }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || "Not saved");
      const label = (STAGE_BADGE[stage] || [stage])[0];
      setToast(`${r.name_en || r.name_kh} → ${label}`);
      setTimeout(() => setToast(""), 2200);
    } catch (e) {
      setCands(before);
      alert(`Could not move ${r.name_en || r.name_kh}: ${e.message}`);
    }
  };

  const handleBack = () => (onBack ? onBack() : navigate(-1));

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Recruitment</h2>
            <div className="text-xs text-slate-400">{COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training">
            <Video size={18} className="text-blue-600" />
          </button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training">
            <FileText size={18} className="text-blue-600" />
          </button>
        </div>
      </div>

      {/* Tabs wrap instead of scrolling, so none hide under the docked PA panel. */}
      <div className="px-4 lg:px-6 border-b border-slate-100 bg-white shrink-0">
        <div className="flex flex-wrap gap-x-1">
          {TABS.map((t) => {
            const n = t.id === "post" ? posts.length : rowsFor(t.id).length;
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-3 text-sm font-semibold border-b-2 transition ${on ? "border-blue-600 text-blue-700 bg-blue-50/50" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              >
                <t.icon size={15} /> {t.label}
                {t.id !== "all" && <span className={`text-xs ${on ? "text-blue-600" : "text-slate-400"}`}>({n})</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50/40">
        {tab === "post" ? (
          <CreatePost posts={posts} counts={counts} onSaved={loadPosts} reloadPosts={loadPosts} />
        ) : (
          <Applicants tab={tab} rows={rowsFor(tab)} move={move} ivOf={ivOf} onBook={setBooking} onDetail={setDetail} decide={decide} />
        )}
      </div>

      {booking && (
        <InterviewModal
          cand={booking}
          onClose={() => setBooking(null)}
          onBooked={(iv) => {
            setCands((cur) => cur.map((c) => (c.no === booking.no ? { ...c, stage: "interview" } : c)));
            setIvs((cur) => [iv, ...cur.map((x) => (x.candidate_no === iv.candidate_no && x.status === "scheduled" ? { ...x, status: "rescheduled" } : x))]);
            flash(`${booking.name_en || booking.name_kh} → Interview ${fmtSlot(iv.scheduled_at)}`);
            setBooking(null);
          }}
        />
      )}
      {detail && <Details cand={detail} iv={ivOf(detail)} onClose={() => setDetail(null)} />}
      {toast && <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[160] rounded-full bg-slate-900 text-white px-4 py-2 text-sm shadow-lg">{toast}</div>}

      <button onClick={() => setIsBotOpen(true)} className="fixed bottom-8 right-8 z-[150] w-14 h-14 bg-blue-600 text-white rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all flex items-center justify-center group">
        <MessageCircle className="w-7 h-7 group-hover:rotate-12 transition-transform" />
      </button>
      {isBotOpen && <GeneralAIAgent onClose={() => setIsBotOpen(false)} moduleContext="Recruitment" />}
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
};

export default Recruitment;
