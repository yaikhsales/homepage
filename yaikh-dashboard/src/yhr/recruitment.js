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
import { useNavigate } from "react-router-dom";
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
  RotateCcw,
  Send,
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

// Same list as yaikh-com/lib/job-post.ts JOB_TITLES (the poster's source of truth).
const JOB_TITLES = [
  { km: "ជាងដេរ", en: "Sewing Operator" },
  { km: "អ្នកត្រួតពិនិត្យគុណភាព", en: "QC Inspector" },
  { km: "ប្រធានខ្សែផលិតកម្ម", en: "Line Leader" },
  { km: "ជាងកាត់", en: "Cutting Operator" },
  { km: "ជាងអ៊ុត", en: "Ironing Operator" },
  { km: "កម្មករវេចខ្ចប់", en: "Packing Worker" },
  { km: "បុគ្គលិកឃ្លាំង", en: "Warehouse Clerk" },
  { km: "ជាងជួសជុលម៉ាស៊ីន", en: "Mechanic" },
  { km: "ជំនួយការធនធានមនុស្ស", en: "HR Assistant" },
];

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
  if (doc.photo_url) return <img src={doc.photo_url} alt="" className="w-11 h-11 rounded-full object-cover border border-slate-200" />;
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
const Step = ({ n, title, children }) => (
  <div className="mb-6">
    <div className="flex items-center gap-2 mb-3">
      <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{n}</span>
      <span className="font-bold text-slate-800">{title}</span>
    </div>
    {children}
  </div>
);

function CreatePost({ posts, counts, onSaved, reloadPosts }) {
  const [template, setTemplate] = useState("teal");
  const [titles, setTitles] = useState([JOB_TITLES[0], JOB_TITLES[1]]);
  const [custom, setCustom] = useState({ en: "", km: "" });
  const [showSalary, setShowSalary] = useState(true);
  const [salary, setSalary] = useState({ min: 220, max: 300 });
  const [closing, setClosing] = useState(addDays(14));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState("");

  const draft = useMemo(
    () => ({
      template,
      titles,
      salary: { show: showSalary, min: showSalary ? Number(salary.min) || null : null, max: showSalary ? Number(salary.max) || null : null },
      closing_at: closing,
      ...(saved ? { no: saved.no } : {}),
    }),
    [template, titles, showSalary, salary, closing, saved],
  );
  const previewSrc = titles.length ? `/jobposter?d=${encodeDraft(draft)}` : null;

  const toggleTitle = (t) => {
    setSaved(null);
    setTitles((cur) => (cur.some((x) => x.en === t.en) ? cur.filter((x) => x.en !== t.en) : cur.length >= 3 ? cur : [...cur, t]));
  };
  const addCustom = () => {
    const t = { en: custom.en.trim(), km: custom.km.trim() };
    if (!t.en && !t.km) return;
    if (titles.length >= 3) return setError("Up to 3 job titles per post.");
    setTitles((cur) => [...cur, t]);
    setCustom({ en: "", km: "" });
    setSaved(null);
  };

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
    <div className="p-6 lg:p-8">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <Step n={1} title="Pick a template">
            <div className="grid grid-cols-3 gap-3 max-w-xl">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTemplate(t.id);
                    setSaved(null);
                  }}
                  className={`rounded-xl border-2 p-2 text-left transition ${template === t.id ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"}`}
                >
                  <div className="h-16 rounded-lg mb-2" style={{ background: t.swatch }} />
                  <div className="text-sm font-bold text-slate-800">{t.name}</div>
                  <div className="text-xs text-slate-500">{t.sub}</div>
                </button>
              ))}
            </div>
          </Step>

          <Step n={2} title={`Pick job titles (${titles.length}/3)`}>
            <div className="flex flex-wrap gap-2 max-w-3xl">
              {JOB_TITLES.map((t) => {
                const on = titles.some((x) => x.en === t.en);
                return (
                  <button
                    key={t.en}
                    onClick={() => toggleTitle(t)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:border-blue-400"}`}
                  >
                    <span className="font-semibold">{t.km}</span> <span className={on ? "text-blue-100" : "text-slate-400"}>{t.en}</span>
                  </button>
                );
              })}
              {titles
                .filter((t) => !JOB_TITLES.some((x) => x.en === t.en))
                .map((t) => (
                  <span key={t.en + t.km} className="rounded-full border border-blue-600 bg-blue-600 text-white px-3 py-1.5 text-sm flex items-center gap-1">
                    {t.km} {t.en && <span className="text-blue-100">{t.en}</span>}
                    <button onClick={() => setTitles((c) => c.filter((x) => x !== t))}>
                      <X size={14} />
                    </button>
                  </span>
                ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-3 max-w-3xl">
              <input value={custom.km} onChange={(e) => setCustom({ ...custom, km: e.target.value })} placeholder="Own title in Khmer" className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input value={custom.en} onChange={(e) => setCustom({ ...custom, en: e.target.value })} placeholder="…and in English" className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button onClick={addCustom} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1">
                <Plus size={14} /> Add
              </button>
            </div>
          </Step>

          <Step n={3} title="Salary">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-sm font-semibold">
                <button onClick={() => { setShowSalary(true); setSaved(null); }} className={`px-3 py-2 ${showSalary ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>
                  Show a range
                </button>
                <button onClick={() => { setShowSalary(false); setSaved(null); }} className={`px-3 py-2 ${!showSalary ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>
                  Don't show
                </button>
              </div>
              {showSalary && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-500">$</span>
                  <input type="number" min="0" value={salary.min} onChange={(e) => { setSalary({ ...salary, min: e.target.value }); setSaved(null); }} className="w-24 rounded-lg border border-slate-300 px-2 py-2" />
                  <span className="text-slate-500">to $</span>
                  <input type="number" min="0" value={salary.max} onChange={(e) => { setSalary({ ...salary, max: e.target.value }); setSaved(null); }} className="w-24 rounded-lg border border-slate-300 px-2 py-2" />
                  <span className="text-slate-500">per month</span>
                </div>
              )}
            </div>
          </Step>

          <Step n={4} title="Closing date">
            <input type="date" value={closing} min={addDays(0)} onChange={(e) => { setClosing(e.target.value); setSaved(null); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </Step>

          {error && <p className="mb-3 text-sm font-semibold text-rose-600">{error}</p>}

          {saved ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 max-w-2xl">
              <div className="flex items-center gap-2 text-emerald-800 font-bold">
                <CheckCircle2 size={20} /> Post {saved.no} saved — share this link on Facebook or Telegram
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-sm text-slate-800">{joinLink(saved.no)}</code>
                <button onClick={() => copy(saved.no)} className="rounded-lg bg-emerald-600 text-white px-3 py-2 text-sm font-semibold flex items-center gap-1">
                  <Copy size={14} /> {copied === saved.no ? "Copied" : "Copy link"}
                </button>
                <a href={joinLink(saved.no)} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 flex items-center gap-1">
                  <ExternalLink size={14} /> Open
                </a>
                <button onClick={() => png(saved.no)} disabled={busy === saved.no} className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 flex items-center gap-1 disabled:opacity-50">
                  <Download size={14} /> {busy === saved.no ? "Saving…" : "Poster PNG"}
                </button>
              </div>
              <button onClick={() => setSaved(null)} className="mt-3 text-sm font-semibold text-emerald-700 underline">
                Make another post
              </button>
            </div>
          ) : (
            <button onClick={generate} disabled={saving || !titles.length} className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white shadow hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
              <Send size={16} /> {saving ? "Generating…" : "Generate post & link"}
            </button>
          )}
        </div>

        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Preview</div>
          <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-slate-100" style={{ width: 360, height: 480 }}>
            {previewSrc ? (
              <iframe
                key={previewSrc}
                title="Poster preview"
                src={previewSrc}
                style={{ width: POSTER_W, height: POSTER_H, border: 0, transform: `scale(${360 / POSTER_W})`, transformOrigin: "top left" }}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">Pick a job title</div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10">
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
                  <td className="px-4 py-3 font-mono font-bold text-slate-700">{p.no}</td>
                  <td className="px-4 py-3">
                    {(p.titles || []).map((t) => (
                      <div key={t.en + t.km}>
                        <span className="font-semibold">{t.km}</span> <span className="text-slate-400">{t.en}</span>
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

function Applicants({ tab, rows, move, navigate }) {
  const [cat, setCat] = useState("");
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
            btn("Interview", green, CalendarClock, () => move(r, "interview")),
            btn("Reject", red, X, () => window.confirm(`Reject ${r.name_en || r.name_kh}?`) && move(r, "rejected")),
          ],
          menu: [toPool, toArchive],
        };
      case "interview":
        return {
          main: [
            btn("Open Interview", blue, ExternalLink, () => navigate("/dashboard/interview")),
            btn("Passed", green, CheckCircle2, () => move(r, "onboarding")),
          ],
          menu: [toPool, toArchive],
        };
      case "onboarding":
        return { main: [btn("Confirm", green, ClipboardCheck, () => move(r, "ready"))], menu: [toPool, toArchive] };
      case "ready":
        return { main: [btn("Hired", green, BadgeCheck, () => move(r, "hired"))], menu: [toArchive] };
      case "talent":
        return { main: [btn("Interview", green, CalendarClock, () => move(r, "interview"))], menu: [toArchive] };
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
              <th className="text-left px-5 py-3">Submitted</th>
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
                        <div className="font-bold text-slate-800">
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
                    <div className="text-slate-700">{when.date}</div>
                    <div className="text-xs text-slate-400">{when.time}</div>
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
  const [tab, setTab] = useState("post");
  const [posts, setPosts] = useState([]);
  const [cands, setCands] = useState([]);
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [toast, setToast] = useState("");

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
  useEffect(() => {
    loadPosts();
    loadCands();
  }, [loadPosts, loadCands]);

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

      <div className="px-4 lg:px-8 border-b border-slate-100 bg-white shrink-0 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map((t) => {
            const n = t.id === "post" ? posts.length : rowsFor(t.id).length;
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3.5 text-sm font-semibold border-b-2 transition ${on ? "border-blue-600 text-blue-700 bg-blue-50/50" : "border-transparent text-slate-500 hover:text-slate-800"}`}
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
          <Applicants tab={tab} rows={rowsFor(tab)} move={move} navigate={navigate} />
        )}
      </div>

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
