/* YHR → HR Compliance Hub (Gamini 2026-12-23). PROTOTYPE, demo factory TEST FACTORY CO LTD. Deadlines and expiry rows are
 * clearly marked SAMPLE data with fake people. Legal Documents are real public documents (yaikh-com/lib/hr-legal-docs.json).
 *
 *   Ministry Tasks       — one tab per ministry system (ministry-tasks.js). Its dates also show in 3 and 4 as linked rows: they are read
 *                          from the task, so they are changed on the task and never stored a second time.
 *   1 Ministry Links     — FWCMS · LACMS · SICMS, plain links that open the official site in a new tab
 *                          (nothing here calls or automates those portals).
 *   2 Legal Documents    — Khmer + English title, type, number, date, system, topic, summary, legal status, source check;
 *                          search (Khmer or English), filters for system / type / topic / status. View opens the source link,
 *                          Download shows only when there is a real file. HR can upload missing documents (≤ 10 MB).
 *   3 Deadline Calendar  — add / edit / delete, days remaining; amber = due within 30 days, red = overdue; month view + list.
 *   5 Visas, Permits & Expiry — tab 1: passport / visa / work permit / contract expiry, alerts at 90 / 60 / 30 days and expired.
 *                          Tabs 2–5 (Gamini 2026-12-24) are the former Visa and Work Permit page (visa-work-permit.js, /api/hr-visas):
 *                          foreign staff with visa history, visa calendar, passport batches, quota and permits. Authorised HR only.
 *
 * API: /api/hr-compliance-hub (GET · POST · PATCH · DELETE · POST { action: "reset" }) and /api/hr-compliance-hub/file.
 * Simple English for HR staff, a Khmer label under each main heading; the site language switch translates the rest
 * (rows in translate/siteTranslationsHCH.json). Developer notes: docs/hr-compliance-hub-dev-notes.md.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Scale, Landmark, LayoutGrid, Globe, Building2, ClipboardCheck, FileText, CalendarDays, Hourglass, Upload, Download, Eye, Search,
  Pencil, Trash2, Plus, RotateCcw, ExternalLink, ChevronLeft, ChevronRight, ChevronDown, List, AlertTriangle, CheckCircle2, MessageCircle,
} from "lucide-react";
import { useTranslation } from "../translate/TranslationContext";
import siteRows from "../translate/siteTranslationsHCH.json";
import MinistryTasks, { ministryRole, roleHeaders } from "./ministry-tasks";
import { Modal, askHrPa } from "./hr-ui";
import VisaWorkPermit from "./visa-work-permit";

const API = "/api/hr-compliance-hub";
const FILE_API = "/api/hr-compliance-hub/file";
const SYSTEMS = ["FWCMS", "LACMS", "SICMS", "Internal", "Other"];
/* Legal Documents: the values must match LAW_TYPES / LAW_STATUS / SYSTEMS in the API route. */
const DOC_SYSTEMS = ["FWCMS", "LACMS", "SICMS", "General", "Internal", "Other"];
const LAW_TYPES = ["Law", "Sub-Decree", "Prakas", "Joint Prakas", "Decision", "Circular", "Instruction", "Notice", "Guideline", "Letter", "Internal document", "Other"];
const LAW_TOPICS = ["Labour Law", "Foreign workers", "Work permit and employment card", "Foreign worker quota", "Enterprise opening and closing", "Employee declaration and labour book",
  "Employment contracts", "Payroll and wages", "Internal rules", "Working hours and overtime", "Public holidays", "Suspension of contracts", "Shop stewards", "Health check",
  "Labour inspection", "Self-declaration", "Fines", "Online services and fees", "Other"];
const LAW_STATUS = {
  in_force: { label: "In force", chip: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  amended: { label: "Amended", chip: "bg-sky-50 text-sky-700 border-sky-200" },
  replaced: { label: "Replaced", chip: "bg-rose-50 text-rose-700 border-rose-200" },
  not_checked: { label: "Not checked", chip: "bg-slate-50 text-slate-600 border-slate-200" },
};
const KM_DIGITS = "០១២៣៤៥៦៧៨៩";
/** Same text for "លេខ១១០/២៥" and "110/25"; ignores the invisible spaces that Khmer pages put between words. */
const forSearch = (x) => String(x || "").replace(/[\u200b\u200c\u200d]/g, "").replace(/[០-៩]/g, (d) => KM_DIGITS.indexOf(d)).replace(/ស្ត/g, "ស្ដ").toLowerCase();
const DOC_TYPES = [["passport", "Passport"], ["visa", "Visa"], ["work_permit", "Work permit"], ["contract", "Contract"]];
const LINKED_TYPES = [["approval", "Ministry approval"], ["medical_cert", "Health check certificate"]]; // rows that come from Ministry Tasks
const DOC_TYPE_LABEL = Object.fromEntries([...DOC_TYPES, ...LINKED_TYPES]);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const MINISTRY_LINKS = [
  { code: "FWCMS", url: "https://fwcms.mlvt.gov.kh", icon: Globe, color: "from-pink-500 to-pink-600",
    what: "Foreign workers and work permits", km: "ពលករបរទេស និងប័ណ្ណការងារ" },
  { code: "LACMS", url: "https://lacms.mlvt.gov.kh", icon: Building2, color: "from-sky-500 to-sky-600",
    what: "Labour services", km: "សេវាការងារ" },
  { code: "SICMS", url: "https://sicms.mlvt.gov.kh", icon: ClipboardCheck, color: "from-emerald-500 to-emerald-600",
    what: "Labour inspection self-declaration", km: "ការប្រកាសខ្លួនឯងសម្រាប់អធិការកិច្ចការងារ" },
];

const SYS_CHIP = {
  FWCMS: "bg-pink-50 text-pink-700 border-pink-200",
  LACMS: "bg-sky-50 text-sky-700 border-sky-200",
  SICMS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  General: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Internal: "bg-slate-50 text-slate-700 border-slate-200",
  Other: "bg-violet-50 text-violet-700 border-violet-200",
};

/** Deadline state: done · overdue (red) · soon (≤ 30 days, amber) · later (green). */
const deadlineState = (d, today) => {
  if (d.done) return "done";
  const n = daysBetween(today, d.due);
  return n < 0 ? "overdue" : n <= 30 ? "soon" : "later";
};
const DL_STYLE = {
  overdue: { row: "bg-rose-50/60", chip: "bg-rose-100 text-rose-700 border-rose-200", dot: "bg-rose-500", cell: "bg-rose-100 text-rose-800 border-rose-200" },
  soon: { row: "bg-amber-50/60", chip: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500", cell: "bg-amber-100 text-amber-900 border-amber-200" },
  later: { row: "", chip: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", cell: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  done: { row: "opacity-60", chip: "bg-slate-100 text-slate-500 border-slate-200", dot: "bg-slate-400", cell: "bg-slate-100 text-slate-500 border-slate-200 line-through" },
};

/** Expiry alert level: expired · 30 · 60 · 90 · ok. */
const expiryLevel = (days) => (days < 0 ? "expired" : days <= 30 ? "30" : days <= 60 ? "60" : days <= 90 ? "90" : "ok");
const EXP_LEVELS = [
  { key: "expired", label: "Expired", chip: "bg-rose-600 text-white border-rose-600" },
  { key: "30", label: "Within 30 days", chip: "bg-rose-100 text-rose-700 border-rose-200" },
  { key: "60", label: "Within 60 days", chip: "bg-amber-100 text-amber-800 border-amber-200" },
  { key: "90", label: "Within 90 days", chip: "bg-yellow-50 text-yellow-800 border-yellow-200" },
  { key: "ok", label: "More than 90 days", chip: "bg-emerald-50 text-emerald-700 border-emerald-200" },
];
const EXP_BY_KEY = Object.fromEntries(EXP_LEVELS.map((l) => [l.key, l]));

const Chip = ({ cls, children, title }) => (
  <span title={title} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>
);
const SampleBadge = () => (
  <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-dashed border-amber-400 bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wide">Sample</span>
);
const inp = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-lime-400";
const lab = "block text-xs font-bold text-slate-600 mb-1";
const btn = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors";
const btnGhost = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const btnMain = `${btn} bg-gradient-to-br from-green-500 to-lime-500 text-white hover:from-green-600 hover:to-lime-600 shadow-sm`;
const iconBtn = "inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50";

/** Days left as two text nodes (number + words) so the site translator can translate the words. */
function DaysLeft({ n, done }) {
  if (done) return <span>Done</span>;
  if (n === 0) return <span>Due today</span>;
  if (n < 0) return <span><b>{-n}</b> <span>days overdue</span></span>;
  return <span><b>{n}</b> <span>{n === 1 ? "day left" : "days left"}</span></span>;
}

function Section({ id, icon: Icon, title, km, sub, right, children, showKm, compact }) {
  return (
    <section id={id} className={`rounded-2xl border border-slate-200 bg-white shadow-sm scroll-mt-4 ${compact ? "h-full p-3" : "p-4 sm:p-5"}`}>
      <div className={`flex flex-wrap items-start gap-3 ${compact ? "mb-2" : "mb-4"}`}>
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-lime-500 text-white shrink-0">
          <Icon className="w-5 h-5" strokeWidth={1.9} />
        </div>
        <div className={`flex-1 ${compact ? "min-w-[190px]" : "min-w-0"}`}>
          <h2 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">{title}</h2>
          {showKm && <div className="text-sm text-slate-500 leading-tight" lang="km">{km}</div>}
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        {right && <div className="w-full sm:w-auto sm:ml-auto flex flex-wrap gap-2">{right}</div>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, error }) {
  return (
    <label className="block">
      <span className={lab}>{label}</span>
      {children}
      {error && <span className="block text-xs text-rose-600 mt-1">{error}</span>}
    </label>
  );
}

const PARTS = [["links", "Ministry Links", "តំណភ្ជាប់ក្រសួង", Globe], ["tasks", "Ministry Tasks", "កិច្ចការជាមួយក្រសួង", Landmark], ["docs", "Legal Documents", "ឯកសារច្បាប់", FileText],
  ["deadlines", "Deadline Calendar", "ប្រតិទិនកាលកំណត់", CalendarDays], ["expiry", "Visas, Permits & Expiry", "ទិដ្ឋាការ ប័ណ្ណការងារ និងការផុតសុពលភាព", Hourglass]];
const PART_IDS = PARTS.map(([id]) => id);
// Tabs of point 5: the address says ?part=expiry&view=…; the second value is the tab name inside visa-work-permit.js.
const VISA_VIEWS = [["staff", "list", "Foreign staff"], ["calendar", "cal", "Visa calendar"], ["batches", "batch", "Passport batches"], ["quota", "quota", "Quota & permits"]];

/* ------------------------------------------------------------------ page ------------------------------------------------------------------ */

export default function HrComplianceHub({ onBack }) {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const showKm = language !== "km";
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [role, setRole] = useState(ministryRole);
  const [openTask, setOpenTask] = useState(null);
  const [tasks, setTasks] = useState(null); // the Ministry Tasks figures for the opening screen
  const [visas, setVisas] = useState(null); // foreign staff, quota and passport batches (same records as the visa tabs)
  const [sp, setSp] = useSearchParams();
  const [resetKey, setResetKey] = useState(0);

  const load = useCallback(() => {
    setErr("");
    return fetch(API, { headers: roleHeaders(role) }).then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error(j?.error || "");
      setData(j);
    }).catch((e) => setErr(`Could not load the records. ${e.message || "Check the connection and try again."}`));
  }, [role]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (role === "hr") fetch("/api/hr-visas").then((r) => r.json()).then((j) => { if (j?.ok) setVisas(j); }).catch(() => {}); }, [role]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);

  const today = data?.today || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const items = data?.items || [];
  const docs = useMemo(() => items.filter((r) => r.kind === "doc").sort((a, b) => String(b.date).localeCompare(String(a.date))), [items]);
  const deadlines = useMemo(() => items.filter((r) => r.kind === "deadline").sort((a, b) => String(a.due).localeCompare(String(b.due))), [items]);
  const expiries = useMemo(() => items.filter((r) => r.kind === "expiry").map((r) => ({ ...r, days: daysBetween(today, r.expiry) })).sort((a, b) => a.days - b.days), [items, today]);

  const upsert = (item) => setData((d) => ({ ...d, items: [...(d?.items || []).filter((r) => r.id !== item.id), item] }));
  const remove = (id) => setData((d) => ({ ...d, items: (d?.items || []).filter((r) => r.id !== id) }));

  const save = async (payload, id) => {
    const r = await fetch(API, json(id ? "PATCH" : "POST", id ? { id, ...payload } : payload));
    const j = await r.json().catch(() => ({}));
    if (!j?.ok) throw new Error(j?.error || "Could not save. Try again.");
    upsert(j.item);
    return j.item;
  };
  const del = async (rec, what) => {
    if (!window.confirm(`Delete this ${what}?\n\n${rec.title || rec.title_km || rec.employee_name || ""}`)) return;
    const r = await fetch(`${API}?id=${encodeURIComponent(rec.id)}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    if (!j?.ok) { setToast(j?.error || "Could not delete. Try again."); return; }
    remove(rec.id);
    setToast("Deleted.");
  };
  const reset = async () => {
    if (!window.confirm("Reset the demo?\n\nThe legal documents go back to the checked list. The ministry tasks, deadlines and expiry records go back to the sample data. Your changes and uploaded files are removed (a backup copy of the records is kept).")) return;
    setBusy(true);
    try {
      const post = (url) => { const o = json("POST", { action: "reset" }); return fetch(url, { ...o, headers: { ...o.headers, ...roleHeaders("hr") } }).then((r) => r.json()).then((j) => { if (!j?.ok) throw new Error(j?.error || ""); return j; }); };
      await post("/api/ministry-tasks");
      await post(API);
      setOpenTask(null);
      setResetKey((n) => n + 1);
      await load();
      setToast("Demo reset.");
    } catch (e) { setToast(`Could not reset. ${e.message || ""}`); }
    setBusy(false);
  };

  const overdue = deadlines.filter((d) => deadlineState(d, today) === "overdue").length;
  const soon = deadlines.filter((d) => deadlineState(d, today) === "soon").length;
  const expSoon = expiries.filter((e) => e.days >= 0 && e.days <= 90).length;
  const expired = expiries.filter((e) => e.days < 0).length;
  // The opening screen shows all five points at once; ?part=… is the one that is open. ?ministry=… (old links, HR PA) = the tasks.
  const part = PART_IDS.includes(sp.get("part")) ? sp.get("part") : sp.has("ministry") ? "tasks" : "";
  const show = (id) => { setSp(id ? { part: id } : {}); window.scrollTo(0, 0); };
  const view = part === "expiry" ? VISA_VIEWS.find(([k]) => k === sp.get("view")) : null;
  const setView = (k) => setSp(k ? { part: "expiry", view: k } : { part: "expiry" });
  const goBack = () => (part ? show("") : onBack ? onBack() : navigate("/dashboard/yhr"));
  const openLinked = (l) => setOpenTask(l.employee ? { employee: l.employee } : { task: l.task, record: l.record || null });

  return (
    <div className="min-h-full bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-3 sm:space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-3">
          {/* The top bar hides every page's own back button and shows one round arrow instead (goes up to YHR). ChevronLeft,
              not ArrowLeft, so that it does not also hide this page's title and Sample data badge. */}
          <button onClick={goBack} className={`${btnGhost} shrink-0`} aria-label={part ? "All 5 points" : "Back to YHR"}>
            <ChevronLeft size={16} /> <span>{part ? "All 5 points" : "Back to YHR"}</span>
          </button>
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="hidden sm:flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-lime-500 text-white shadow-lg shadow-lime-200 shrink-0">
              <Scale className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">HR Compliance Hub</h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md border-2 border-dashed border-amber-400 bg-amber-50 text-amber-700 text-xs font-black uppercase tracking-wide">Sample data</span>
              </div>
              {showKm && <div className="hidden text-sm text-slate-500 sm:block" lang="km">មជ្ឈមណ្ឌលអនុលោមភាពធនធានមនុស្ស</div>}
              <p className="hidden sm:block text-sm text-slate-600 mt-1">Ministry systems, legal documents and deadlines in one place.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button onClick={() => askHrPa("What compliance deadlines and document expiries are coming up?")} className={btnGhost}>
              <MessageCircle size={15} /> <span>Ask HR PA</span>
            </button>
            <button onClick={reset} disabled={busy} className={btnGhost}>
              <RotateCcw size={15} className={busy ? "animate-spin" : ""} /> <span>Reset demo</span>
            </button>
          </div>
        </div>

        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 flex items-center gap-2"><AlertTriangle size={16} /> <span>{err}</span> <button onClick={load} className="ml-auto underline font-bold">Try again</button></div>}

        {part ? (
          <nav className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Sections">
            <button onClick={() => show("")} className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"><LayoutGrid size={13} /> <span>All 5 points</span></button>
            {PARTS.map(([id, label], i) => (
              <button key={id} onClick={() => show(id)} aria-current={part === id ? "page" : undefined} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${part === id ? "border-lime-500 bg-lime-50 text-slate-900" : "border-slate-300 bg-white text-slate-700 hover:border-lime-400"}`}>
                <span>{i + 1}</span> · <span>{label}</span>
              </button>
            ))}
          </nav>
        ) : <Overview {...{ show, showKm, tasks, docs, deadlines, expiries, today, ready: !!data, visas: role === "hr" ? visas : null }} counts={{ overdue, soon, expSoon, expired }}
          calendar={data && <Deadlines compact onOpen={() => show("deadlines")} {...{ deadlines, today, save, del, openLinked, showKm, setToast }} />} />}

        {part && part !== "links" && !data && !err && <div className="text-sm text-slate-500 py-10 text-center">Loading…</div>}

        <MinistryTasks showKm={showKm} setToast={setToast} role={role} setRole={setRole} onChanged={load} open={openTask} setOpen={setOpenTask} reloadKey={resetKey} hidden={part !== "tasks"} onSummary={setTasks} />

        {part === "links" && <Section id="hch-links" icon={Globe} title="1. Ministry Links" km="តំណភ្ជាប់ក្រសួង" showKm={showKm}
          sub="Each card opens the official website in a new tab. Sign in there with your own account.">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {MINISTRY_LINKS.map((m) => {
              const Icon = m.icon;
              return (
                <a key={m.code} href={m.url} target="_blank" rel="noopener noreferrer"
                  className="group rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3 hover:border-lime-400 hover:shadow-md transition-all">
                  <div className={`flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br ${m.color} text-white shrink-0`}>
                    <Icon className="w-6 h-6" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-800">{m.code}</span>
                      <ExternalLink size={14} className="text-slate-400 group-hover:text-lime-600" />
                    </div>
                    <div className="text-sm text-slate-700">{m.what}</div>
                    {showKm && <div className="text-xs text-slate-500" lang="km">{m.km}</div>}
                    <div className="text-xs text-blue-600 mt-1 break-all" data-no-i18n>{m.url.replace("https://", "")}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </Section>}

        {part === "docs" && data && <LegalDocuments docs={docs} save={save} del={del} showKm={showKm} setToast={setToast} />}
        {part === "deadlines" && data && <Deadlines deadlines={deadlines} today={today} save={save} del={del} openLinked={openLinked} showKm={showKm} setToast={setToast} />}
        {part === "expiry" && (
          <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm" role="tablist" aria-label="Visas, Permits & Expiry">
            {[["", "", "Expiry list"], ...VISA_VIEWS].map(([k, , label]) => { const on = (view ? view[0] : "") === k; const n = !visas || role !== "hr" ? null : k === "staff" ? visas.items.length : k === "batches" ? visas.batches.filter((b) => b.status !== "returned").length : null; return (
              <button key={k || "list"} role="tab" aria-selected={on} onClick={() => setView(k)} className={`shrink-0 rounded-lg px-3 py-2 text-sm font-bold ${on ? "bg-gradient-to-br from-green-500 to-lime-500 text-white" : "text-slate-700 hover:bg-slate-100"}`}><span>{label}</span>{n !== null && <span className="ml-1.5 opacity-75">{n}</span>}</button>); })}
          </div>
        )}
        {part === "expiry" && !view && data && <ExpiryTracker expiries={expiries} save={save} del={del} openLinked={openLinked} showKm={showKm} setToast={setToast} />}
        {view && (role === "hr" ? <VisaWorkPermit view={view[1]} setView={(t) => setView(VISA_VIEWS.find(([, v]) => v === t)?.[0])} onData={setVisas} />
          : <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">Passport and visa details are for authorised HR only.</div>)}

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] leading-snug text-amber-900">
          This page is a prototype. The legal documents are real public documents. The deadlines, visas, permits and expiry dates are sample data with made-up names, not official deadlines.
        </div>
        <p className="text-[11px] text-slate-400 text-center sm:pb-2">Prototype · TEST FACTORY CO LTD</p>
      </div>
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[250] rounded-xl bg-slate-900 text-white text-sm font-bold px-4 py-2 shadow-xl" role="status">{toast}</div>
      )}
    </div>
  );
}

/** The opening screen: all five points on one screen, each with its live figures. A click opens that point.
    From tablet size up the Deadline Calendar is the calendar itself (Gamini 2026-12-24); on a phone it is a card like the rest. */
function Overview({ show, showKm, tasks, docs, deadlines, expiries, today, ready, visas, counts, calendar }) {
  const open = deadlines.filter((d) => !d.done);
  const due = (n) => (n < 0 ? <span className="text-rose-700"><b>{-n}</b> <span>days overdue</span></span> : n === 0 ? <span>Today</span> : <span><b>{n}</b> <span>days</span></span>);
  const cards = {
    tasks: tasks && { figs: [[tasks.todo, "To do this week", "text-rose-600"], [tasks.missing, "Missing documents", "text-amber-600"], [tasks.expiring, "Expiring soon", "text-amber-600"]],
      rows: tasks.next.map((x, i) => [i, <span data-no-i18n={showKm ? true : undefined}>{showKm ? x.en : x.km || x.en}</span>, x.date ? due(x.days) : null]) },
    docs: ready && { figs: [[docs.length, "documents", "text-slate-800"]], rows: docs.slice(0, 3).map((d) => [d.id, <span data-no-i18n>{showKm ? d.title || d.title_km : d.title_km || d.title}</span>, <span>{fmt(d.date)}</span>]) },
    deadlines: ready && { figs: [[counts.overdue, "Overdue", "text-rose-600"], [counts.soon, "Due within 30 days", "text-amber-600"]], rows: open.slice(0, 3).map((d) => [d.id, <span>{d.title}</span>, due(daysBetween(today, d.due))]) },
    expiry: ready && { figs: [[counts.expired, "Expired", "text-rose-600"], [counts.expSoon, "Within 90 days", "text-amber-600"], ...(visas ? [[visas.items.length, "Foreign staff", "text-slate-800"]] : [])],
      rows: expiries.slice(0, 3).map((e) => [e.id, <><Who e={e} /> · <span>{DOC_TYPE_LABEL[e.doc_type] || e.doc_type}</span></>, e.days < 0 ? <span className="text-rose-700"><b>{-e.days}</b> <span>days ago</span></span> : <span><b>{e.days}</b> <span>days</span></span>]) },
  };
  const Head = ({ i }) => { const [, label, km, Icon] = PARTS[i]; return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-lime-500 text-white"><Icon className="h-5 w-5" strokeWidth={1.9} /></span>
      <span className="min-w-0"><span className="block text-base font-black leading-tight text-slate-800 sm:text-lg"><span>{i + 1}</span>. <span>{label}</span></span>
        {showKm && <span className="block truncate pb-0.5 text-xs leading-relaxed text-slate-500 sm:text-sm" lang="km" data-no-i18n>{km}</span>}</span>
    </span>); };
  return (
    <div className="grid gap-2 sm:gap-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" data-hch-overview>
      <section className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm sm:p-3 md:col-span-2 md:flex md:items-center md:gap-4">
        <button onClick={() => show("links")} className="mb-2 text-left md:mb-0 md:shrink-0"><Head i={0} /></button>
        <div className="grid flex-1 grid-cols-3 gap-2 sm:gap-3">
          {MINISTRY_LINKS.map((m) => { const Icon = m.icon; return (
            <a key={m.code} href={m.url} target="_blank" rel="noopener noreferrer" title={m.url} className="group flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 px-2.5 py-2 hover:border-lime-400 hover:shadow-md">
              <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white sm:flex ${m.color}`}><Icon className="h-5 w-5" strokeWidth={1.75} /></span>
              <span className="min-w-0"><span className="flex items-center gap-1.5 text-sm font-black text-slate-800"><span data-no-i18n>{m.code}</span> <ExternalLink size={13} className="text-slate-400 group-hover:text-lime-600" /></span>
                <span className="hidden text-xs leading-snug text-slate-600 sm:line-clamp-2">{m.what}</span></span>
            </a>); })}
        </div>
      </section>
      {PARTS.slice(1).map(([id], k) => { const c = cards[id]; return (
        <button key={id} data-part={id} onClick={() => show(id)} className={`${id === "deadlines" ? "md:hidden" : ""} group relative flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-2.5 text-left shadow-sm transition sm:p-3 hover:border-lime-400 hover:shadow-md`}>
          <ChevronRight size={20} className="absolute right-2.5 top-5 text-slate-300 group-hover:text-lime-600" />
          <span className="flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 pr-6"><Head i={k + 1} />
            {c && <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:ml-auto sm:gap-x-5">{c.figs.map(([n, l, tone]) => <span key={l} className="inline-flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-1"><b className={`text-xl font-black leading-none tabular-nums sm:text-2xl sm:leading-none ${n ? tone : "text-slate-300"}`}>{n}</b><span className="text-xs font-bold leading-tight text-slate-600">{l}</span></span>)}</span>}
          </span>
          {!c ? <span className="mt-2 text-xs text-slate-400">Loading…</span> : <>
            <span className="mt-2 hidden w-full border-t border-slate-100 sm:block">{c.rows.map(([key, what, when]) => <span key={key} className="flex items-baseline gap-3 border-b border-slate-50 py-1 text-xs last:border-0"><span className="min-w-0 flex-1 truncate text-slate-700">{what}</span><span className="shrink-0 tabular-nums text-slate-500">{when}</span></span>)}</span>
          </>}
        </button>); })}
      <div className="hidden min-w-0 md:col-start-2 md:row-span-3 md:row-start-2 md:block">{calendar}</div>
    </div>
  );
}

/* --------------------------------------------------------------- 2 Legal Documents --------------------------------------------------------------- */

const FIRST_ROWS = 10;
const smallBtn = btnGhost.replace("px-3 py-2", "px-2.5 py-1.5");

/** View = the source link (or HR's uploaded file). Download = only when there is a real file. */
const viewUrl = (d) => (d.file_id ? `${FILE_API}?id=${encodeURIComponent(d.file_id)}` : d.source_url || "");
const downloadUrl = (d) => (d.file_id ? `${FILE_API}?id=${encodeURIComponent(d.file_id)}&dl=1` : d.file_url || "");

function DocInfo({ d }) {
  const hr = d.origin === "hr";
  return (
    <div className="mt-1 space-y-0.5 text-xs text-slate-500 leading-snug">
      {d.summary && <p className="text-slate-600" data-no-i18n>{d.summary}</p>}
      {d.status_note && <p data-no-i18n>{d.status_note}</p>}
      {d.note && <p className={d.confirm === "check" ? "text-amber-800" : ""}><span>Note</span>: <span data-no-i18n>{d.note}</span></p>}
      <p className="text-[11px] text-slate-400">
        {hr && <><span className="font-bold text-lime-700">Added by HR</span> · </>}
        {(d.source_name || d.source_url) && <><span>Source</span>: <span data-no-i18n className="break-words">{d.source_name || d.source_url.replace(/^https?:\/\//, "").split("/")[0]}</span></>}
        {d.checked && <> · <span>Date checked</span>: <span>{fmt(d.checked)}</span></>}
        {d.file_note && <> · <span>File</span>: <span data-no-i18n>{d.file_note}</span></>}
        {d.file_name && <> · <span data-no-i18n>{d.file_name}</span></>}
      </p>
    </div>
  );
}

function DocChips({ d }) {
  const st = LAW_STATUS[d.status] || LAW_STATUS.not_checked;
  const ok = d.confirm === "official";
  return (
    <>
      <Chip cls={st.chip}><span>{st.label}</span></Chip>
      <Chip cls={ok ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-100 text-amber-800 border-amber-300"}>
        {ok ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />} <span>{ok ? "Official source" : "Needs checking"}</span>
      </Chip>
    </>
  );
}

function LegalDocuments({ docs, save, del, showKm, setToast }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({ system: "", type: "", topic: "", status: "" });
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null); // the one document whose details are shown
  const [form, setForm] = useState(null); // null = closed; {} = new
  const words = forSearch(q).split(/\s+/).filter(Boolean);
  const shown = docs.filter((d) => {
    if ((f.system && d.system !== f.system) || (f.type && (d.type || "Other") !== f.type) || (f.topic && (d.topic || "Other") !== f.topic) || (f.status && (d.status || "not_checked") !== f.status)) return false;
    if (!words.length) return true;
    // The topic and type are searched in all six languages, so "កូតា" finds the quota notices too.
    const hay = forSearch([d.title_km, d.title, d.number, d.type, d.system, d.topic, d.summary, ...(siteRows[d.topic] || []), ...(siteRows[d.type] || [])].join(" "));
    return words.every((w) => hay.includes(w));
  });
  const rows = all ? shown : shown.slice(0, FIRST_ROWS);
  const used = (key, order, dflt) => order.filter((v) => docs.some((d) => (d[key] || dflt) === v));
  const filters = [
    ["system", "Filter by system", "All systems", used("system", DOC_SYSTEMS, "Other").map((v) => [v, v])],
    ["type", "Filter by type", "All types", used("type", LAW_TYPES, "Other").map((v) => [v, v])],
    ["topic", "Filter by topic", "All topics", used("topic", LAW_TOPICS, "Other").map((v) => [v, v])],
    ["status", "Filter by status", "All statuses", Object.entries(LAW_STATUS).map(([v, x]) => [v, x.label])],
  ];
  const filtered = q || Object.values(f).some(Boolean);
  const clear = () => { setQ(""); setF({ system: "", type: "", topic: "", status: "" }); };
  const actions = (d) => (
    <>
      {viewUrl(d) && <a href={viewUrl(d)} target="_blank" rel="noopener noreferrer" className={smallBtn}><Eye size={14} /> <span>View</span></a>}
      {downloadUrl(d) && <a href={downloadUrl(d)} target="_blank" rel="noopener noreferrer" className={smallBtn}><Download size={14} /> <span>Download</span></a>}
      {d.origin === "hr" && (
        <>
          <button onClick={() => setForm(d)} className={iconBtn} title="Edit" aria-label="Edit"><Pencil size={14} /></button>
          <button onClick={() => del(d, "document")} className={iconBtn} title="Delete" aria-label="Delete"><Trash2 size={14} /></button>
        </>
      )}
    </>
  );
  return (
    <Section id="hch-docs" icon={FileText} title="3. Legal Documents" km="ឯកសារច្បាប់" showKm={showKm}
      sub="Cambodian labour laws, Prakas, notices and guides for FWCMS, LACMS and SICMS. Upload a document if one is missing."
      right={<button onClick={() => setForm({})} className={btnMain}><Upload size={15} /> <span>Upload document</span></button>}>
      <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        This list is not complete and is not legal advice. Check with the Ministry of Labour before you use a document.
      </p>
      <div className="relative mb-2">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in Khmer or English, or by number" className={`${inp} pl-9`} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2">
        {filters.map(([key, aria, any, opts]) => (
          <select key={key} value={f[key]} onChange={(e) => setF((x) => ({ ...x, [key]: e.target.value }))} className={inp} aria-label={aria}>
            <option value="">{any}</option>
            {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>
      <div className="flex items-center gap-2 mb-3 text-xs text-slate-500">
        <span><b>{shown.length}</b> / <b>{docs.length}</b> <span>documents</span></span>
        {filtered && <button onClick={clear} className="font-bold text-blue-600 underline">Clear filters</button>}
      </div>

      {/* Title-only list: click a title to open its details */}
      <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
        {rows.map((d) => {
          const isOpen = open === d.id;
          return (
            <div key={d.id} className={isOpen ? "bg-slate-50/60" : ""}>
              <button type="button" onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen}
                className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className={`font-bold text-slate-800 leading-relaxed ${isOpen ? "" : "truncate"}`} lang={d.title_km ? "km" : undefined} data-no-i18n>{d.title_km || d.title}</div>
                  {d.title_km && d.title && <div className={`text-[13px] text-slate-500 leading-snug ${isOpen ? "" : "truncate"}`} data-no-i18n>{d.title}</div>}
                </div>
                <ChevronDown size={18} className={`mt-1 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-3 pb-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span className="font-bold">{d.type || "Other"}</span>{d.number && <span className="font-mono" data-no-i18n>{d.number}</span>}
                    <span>·</span><span>{fmt(d.date)}</span><span>·</span><span>{d.topic || "Other"}</span>
                    {d.title_unofficial && <span className="text-[10px] font-bold text-slate-400">(<span>Unofficial translation</span>)</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <Chip cls={SYS_CHIP[d.system] || SYS_CHIP.Other}>{d.system}</Chip><DocChips d={d} />
                  </div>
                  <DocInfo d={d} />
                  <div className="flex flex-wrap gap-1.5 mt-2">{actions(d)}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!shown.length && <div className="text-sm text-slate-500 py-6 text-center">No documents match. Clear the search or the filter.</div>}
      {shown.length > FIRST_ROWS && (
        <div className="text-center mt-3">
          <button onClick={() => setAll((x) => !x)} className={btnGhost}>{all ? <span>Show fewer</span> : <><span>Show all</span> <span>({shown.length})</span></>}</button>
        </div>
      )}

      {form && <DocForm doc={form} onClose={() => setForm(null)} save={save} setToast={setToast} />}
    </Section>
  );
}

function DocForm({ doc, onClose, save, setToast }) {
  const editing = !!doc.id;
  const [f, setF] = useState({
    title_km: doc.title_km || "", title: doc.title || "", title_unofficial: !!doc.title_unofficial, type: doc.type || "", number: doc.number || "", date: doc.date || "", system: doc.system || "",
    topic: doc.topic || "", summary: doc.summary || "", status: doc.status || "not_checked", source_url: doc.source_url || "", confirm: doc.confirm || "check", checked: doc.checked || "", note: doc.note || "",
  });
  const [file, setFile] = useState(null);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: v })); setErrs((x) => ({ ...x, [k]: "" })); };
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim() && !f.title_km.trim()) er.title_km = "Enter the document title.";
    if (!f.type) er.type = "Pick the document type.";
    if (!f.date) er.date = "Pick the document date.";
    if (!f.system) er.system = "Pick the system.";
    if (f.source_url && !/^https?:\/\/\S+$/i.test(f.source_url.trim())) er.source_url = "Enter a full web address that starts with https://";
    if (!editing && !file) er.file = "Choose the file to upload.";
    if (file && file.size > 10 * 1024 * 1024) er.file = "Use a file no larger than 10 MB.";
    if (Object.keys(er).length) { setErrs(er); return; }
    setBusy(true);
    try {
      const payload = { kind: "doc", ...f, source_url: f.source_url.trim() };
      if (file) {
        const fd = new FormData(); fd.append("file", file);
        const up = await fetch(FILE_API, { method: "POST", body: fd }).then((r) => r.json()).catch(() => null);
        if (!up?.ok) throw new Error(up?.error || "The file could not be uploaded. Try again.");
        payload.file_id = up.file.id; payload.file_name = up.file.name;
      }
      await save(payload, editing ? doc.id : null);
      setToast(editing ? "Document updated." : "Document uploaded.");
      onClose();
    } catch (x) { setErrs({ form: x.message }); }
    setBusy(false);
  };
  const pick = (k, opts) => (
    <select value={f[k]} onChange={set(k)} className={inp}>
      <option value="">Pick one</option>
      {opts.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
  return (
    <Modal title={editing ? "Edit document" : "Upload document"} sub="PDF, Word, Excel, JPG or PNG · up to 10 MB" onClose={onClose}
      footer={<>
        <button onClick={onClose} className={btnGhost}>Cancel</button>
        <button onClick={submit} disabled={busy} className={btnMain}><Upload size={15} /> <span>{busy ? "Saving…" : editing ? "Save" : "Upload"}</span></button>
      </>}>
      <form onSubmit={submit} className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="Khmer title" error={errs.title_km}><input value={f.title_km} onChange={set("title_km")} className={inp} lang="km" /></Field></div>
        <div className="sm:col-span-2">
          <Field label="English title"><input value={f.title} onChange={set("title")} className={inp} /></Field>
          <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={f.title_unofficial} onChange={set("title_unofficial")} /> <span>The English title is an unofficial translation</span></label>
        </div>
        <Field label="Type" error={errs.type}>{pick("type", LAW_TYPES)}</Field>
        <Field label="Document number"><input value={f.number} onChange={set("number")} className={inp} placeholder="Example: REF-0123" /></Field>
        <Field label="Date issued" error={errs.date}><input type="date" value={f.date} onChange={set("date")} className={inp} /></Field>
        <Field label="System" error={errs.system}>{pick("system", DOC_SYSTEMS)}</Field>
        <Field label="Topic">{pick("topic", LAW_TOPICS)}</Field>
        <Field label="Status">
          <select value={f.status} onChange={set("status")} className={inp}>{Object.entries(LAW_STATUS).map(([v, x]) => <option key={v} value={v}>{x.label}</option>)}</select>
        </Field>
        <div className="sm:col-span-2"><Field label="Short summary (optional)"><textarea rows={2} value={f.summary} onChange={set("summary")} className={inp} /></Field></div>
        <div className="sm:col-span-2"><Field label="Source link (optional)" error={errs.source_url}><input value={f.source_url} onChange={set("source_url")} className={inp} placeholder="https://" inputMode="url" /></Field></div>
        <Field label="Source check">
          <select value={f.confirm} onChange={set("confirm")} className={inp}><option value="check">Needs checking</option><option value="official">Official source</option></select>
        </Field>
        <Field label="Date checked (optional)"><input type="date" value={f.checked} onChange={set("checked")} className={inp} /></Field>
        <div className="sm:col-span-2"><Field label={editing ? "Replace file (optional)" : "File"} error={errs.file}>
          <input type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" onChange={(e) => { setFile(e.target.files?.[0] || null); setErrs((x) => ({ ...x, file: "" })); }} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-100 file:px-3 file:py-2 file:text-sm file:font-bold file:text-lime-800" />
        </Field></div>
        <div className="sm:col-span-2"><Field label="Note (optional)"><input value={f.note} onChange={set("note")} className={inp} /></Field></div>
        {errs.form && <div className="sm:col-span-2 text-sm text-rose-600">{errs.form}</div>}
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- 3 Deadline Calendar --------------------------------------------------------------- */

function Deadlines({ deadlines, today, save, del, showKm, setToast, openLinked, compact, onOpen }) {
  const [mode, setMode] = useState("calendar");
  const [form, setFormOnly] = useState(null);
  const setForm = (d) => (d?.linked ? openLinked(d.linked) : setFormOnly(d));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [pickDay, setPickDay] = useState("");
  const [showDone, setShowDone] = useState(false);
  const toggleDone = async (d) => { try { await save({ done: !d.done }, d.id); setToast(d.done ? "Marked as not done." : "Marked as done."); } catch (x) { setToast(x.message); } };

  const listRows = deadlines.filter((d) => showDone || !d.done);
  const legend = (
    <div className={`flex flex-wrap text-xs ${compact ? "ml-auto gap-1" : "gap-2 mb-3"}`}>
      <Chip cls={DL_STYLE.overdue.chip}><span className={`w-2 h-2 rounded-full ${DL_STYLE.overdue.dot}`} /> <span>Overdue</span></Chip>
      <Chip cls={DL_STYLE.soon.chip}><span className={`w-2 h-2 rounded-full ${DL_STYLE.soon.dot}`} /> <span>Due within 30 days</span></Chip>
      <Chip cls={DL_STYLE.later.chip}><span className={`w-2 h-2 rounded-full ${DL_STYLE.later.dot}`} /> <span>Later</span></Chip>
      <Chip cls={DL_STYLE.done.chip}><span className={`w-2 h-2 rounded-full ${DL_STYLE.done.dot}`} /> <span>Done</span></Chip>
    </div>
  );
  return (
    <Section id="hch-deadlines" icon={CalendarDays} title="4. Deadline Calendar" km="ប្រតិទិនកាលកំណត់" showKm={showKm}
      sub={compact ? "" : "Add the dates HR must not miss. Amber = due within 30 days. Red = overdue."} compact={compact}
      right={<>
        <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
          <button onClick={() => setMode("calendar")} className={`px-3 py-2 text-sm font-bold inline-flex items-center gap-1.5 ${mode === "calendar" ? "bg-slate-800 text-white" : "bg-white text-slate-700"}`}><CalendarDays size={15} /> <span>Calendar</span></button>
          <button onClick={() => setMode("list")} className={`px-3 py-2 text-sm font-bold inline-flex items-center gap-1.5 ${mode === "list" ? "bg-slate-800 text-white" : "bg-white text-slate-700"}`}><List size={15} /> <span>List</span></button>
        </div>
        <button onClick={() => setForm({ due: pickDay || "" })} className={btnMain}><Plus size={15} /> <span>Add deadline</span></button>
        {onOpen && <button onClick={onOpen} className={iconBtn} title="Open" aria-label="Open"><ChevronRight size={18} /></button>}
      </>}>
      {!(compact && mode === "calendar") && legend}
      {mode === "calendar" ? (
        <MonthCalendar month={month} setMonth={setMonth} today={today} deadlines={deadlines} pickDay={pickDay} setPickDay={setPickDay} onOpen={setForm} compact={compact} legend={compact && legend} />
      ) : (
        <>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 mb-2"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> <span>Show done</span></label>
          <DeadlineList rows={listRows} today={today} onEdit={setForm} onDelete={(d) => del(d, "deadline")} onToggle={toggleDone} />
        </>
      )}
      {mode === "calendar" && pickDay && (
        <div className="mt-3">
          <div className="text-xs font-black uppercase tracking-wide text-slate-500 mb-1"><span>Due on</span> {fmt(pickDay)}</div>
          <DeadlineList rows={deadlines.filter((d) => d.due === pickDay)} today={today} onEdit={setForm} onDelete={(d) => del(d, "deadline")} onToggle={toggleDone} empty="Nothing due on this day." />
        </div>
      )}
      {form && <DeadlineForm d={form} onClose={() => setForm(null)} save={save} del={del} setToast={setToast} />}
    </Section>
  );
}

function MonthCalendar({ month, setMonth, today, deadlines, pickDay, setPickDay, onOpen, compact, legend }) {
  const cell = compact ? "min-h-[58px]" : "min-h-[44px] sm:min-h-[92px]";
  const y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7));
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  while (cells.length % 7) cells.push(null);
  const byDay = {};
  deadlines.forEach((d) => { (byDay[d.due] = byDay[d.due] || []).push(d); });
  const shift = (n) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`); setPickDay(""); };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button onClick={() => shift(-1)} className={iconBtn} aria-label="Previous month"><ChevronLeft size={16} /></button>
        <div className="font-black text-slate-800 min-w-[150px] text-center"><span>{MONTHS_LONG[m - 1]}</span> {y}</div>
        <button onClick={() => shift(1)} className={iconBtn} aria-label="Next month"><ChevronRight size={16} /></button>
        {month !== today.slice(0, 7) && <button onClick={() => { setMonth(today.slice(0, 7)); setPickDay(""); }} className="text-xs font-bold text-lime-700 underline ml-1">Today</button>}
        {legend}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black uppercase text-slate-400 mb-1">
        {WEEK.map((w) => <div key={w}>{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} className={cell} />;
          const list = byDay[day] || [];
          const isToday = day === today;
          const sel = day === pickDay;
          return (
            <button key={day} onClick={() => setPickDay(sel ? "" : day)}
              className={`${cell} rounded-lg border p-1 text-left align-top flex flex-col transition-colors ${sel ? "border-lime-500 ring-2 ring-lime-300" : "border-slate-200 hover:border-lime-300"} ${isToday ? "bg-lime-50" : "bg-white"}`}>
              <span className={`text-xs font-bold ${isToday ? "text-lime-700" : "text-slate-500"}`}>{Number(day.slice(8))}</span>
              {/* phone: dots · desktop: titles */}
              <span className="flex flex-wrap gap-0.5 mt-0.5 sm:hidden">
                {list.map((d) => <span key={d.id} className={`w-2 h-2 rounded-full ${DL_STYLE[deadlineState(d, today)].dot}`} />)}
              </span>
              <span className="hidden sm:flex flex-col gap-0.5 mt-0.5 min-w-0">
                {list.slice(0, 3).map((d) => (
                  <span key={d.id} onClick={(e) => { e.stopPropagation(); onOpen(d); }} title={d.title}
                    className={`block truncate rounded border px-1 py-0.5 text-[10px] font-bold leading-tight cursor-pointer ${DL_STYLE[deadlineState(d, today)].cell}`}>{d.title}</span>
                ))}
                {list.length > 3 && <span className="text-[10px] text-slate-500">+{list.length - 3}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {!compact && <p className="text-[11px] text-slate-400 mt-1">Tap a day to see what is due. Tap a deadline to edit it.</p>}
    </div>
  );
}

function DeadlineList({ rows, today, onEdit, onDelete, onToggle, empty = "No deadlines yet. Add one with “Add deadline”." }) {
  if (!rows.length) return <div className="text-sm text-slate-500 py-4 text-center">{empty}</div>;
  return (
    <div className="space-y-2">
      {rows.map((d) => {
        const st = deadlineState(d, today);
        const n = daysBetween(today, d.due);
        return (
          <div key={d.id} className={`rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-2 ${DL_STYLE[st].row}`}>
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <input type="checkbox" checked={!!d.done} disabled={!!d.linked} onChange={() => onToggle(d)} className="mt-1 w-4 h-4 accent-lime-600" aria-label="Done" />
              <div className="min-w-0">
                <div className={`font-bold text-slate-800 ${d.done ? "line-through" : ""}`}><span>{d.title}</span> {d.sample && <SampleBadge />}</div>
                {d.sub && <div className="text-xs text-slate-600">{d.sub}</div>}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-0.5">
                  <Chip cls={SYS_CHIP[d.system] || SYS_CHIP.Other}>{d.system}</Chip>
                  <span><span>Due</span> {fmt(d.due)}</span>
                  {d.owner && <span>· {d.owner}</span>}
                </div>
                {d.note && <div className="text-xs text-slate-500 mt-0.5">{d.note}</div>}
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:ml-auto">
              <Chip cls={DL_STYLE[st].chip}>{st === "overdue" ? <AlertTriangle size={12} /> : st === "done" ? <CheckCircle2 size={12} /> : null}<DaysLeft n={n} done={d.done} /></Chip>
              {d.linked ? <OpenTask onClick={() => onEdit(d)} /> : <>
                <button onClick={() => onEdit(d)} className={iconBtn} title="Edit" aria-label="Edit"><Pencil size={14} /></button>
                <button onClick={() => onDelete(d)} className={iconBtn} title="Delete" aria-label="Delete"><Trash2 size={14} /></button>
              </>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DeadlineForm({ d, onClose, save, del, setToast }) {
  const editing = !!d.id;
  const [f, setF] = useState({ title: d.title || "", system: d.system || "Internal", due: d.due || "", owner: d.owner || "", note: d.note || "", done: !!d.done });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); setErrs((x) => ({ ...x, [k]: "" })); };
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim()) er.title = "Enter what is due.";
    if (!f.due) er.due = "Pick the due date.";
    if (Object.keys(er).length) { setErrs(er); return; }
    setBusy(true);
    try { await save({ kind: "deadline", ...f }, editing ? d.id : null); setToast(editing ? "Deadline updated." : "Deadline added."); onClose(); }
    catch (x) { setErrs({ form: x.message }); }
    setBusy(false);
  };
  return (
    <Modal title={editing ? "Edit deadline" : "Add deadline"} onClose={onClose}
      footer={<>
        {editing && <button onClick={async () => { await del(d, "deadline"); onClose(); }} className={`${btnGhost} mr-auto text-rose-600`}><Trash2 size={15} /> <span>Delete</span></button>}
        <button onClick={onClose} className={btnGhost}>Cancel</button>
        <button onClick={submit} disabled={busy} className={btnMain}>{busy ? "Saving…" : "Save"}</button>
      </>}>
      <form onSubmit={submit} className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="What is due" error={errs.title}><input value={f.title} onChange={set("title")} className={inp} placeholder="Example: Send work permit renewal list" /></Field></div>
        <Field label="Due date" error={errs.due}><input type="date" value={f.due} onChange={set("due")} className={inp} /></Field>
        <Field label="System">
          <select value={f.system} onChange={set("system")} className={inp}>{SYSTEMS.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </Field>
        <Field label="Person in charge (optional)"><input value={f.owner} onChange={set("owner")} className={inp} /></Field>
        <Field label="Note (optional)"><input value={f.note} onChange={set("note")} className={inp} /></Field>
        {editing && <label className="sm:col-span-2 inline-flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={f.done} onChange={set("done")} className="w-4 h-4 accent-lime-600" /> <span>Done</span></label>}
        {errs.form && <div className="sm:col-span-2 text-sm text-rose-600">{errs.form}</div>}
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- 4 Expiry Tracker --------------------------------------------------------------- */

/** A linked row is changed on its ministry task, so it has one button. */
const OpenTask = ({ onClick }) => <button onClick={onClick} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"><Eye size={13} /> <span>Open task</span></button>;
/** People's names are not translated; the name of a task, or the text for other staff, is. */
const Who = ({ e }) => (e.company || (e.linked && !e.linked.employee) ? <span>{e.employee_name}</span> : <span data-no-i18n>{e.employee_name}</span>);

function ExpiryTracker({ expiries, save, del, showKm, setToast, openLinked }) {
  const [level, setLevel] = useState("");
  const [all, setAll] = useState(false);
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const counts = useMemo(() => { const c = {}; expiries.forEach((e) => { const k = expiryLevel(e.days); c[k] = (c[k] || 0) + 1; }); return c; }, [expiries]);
  const shown = expiries.filter((e) => (!level || expiryLevel(e.days) === level) && (!type || e.doc_type === type) && (!q || `${e.employee_name} ${e.employee_no}`.toLowerCase().includes(q.toLowerCase())));
  const rows = all ? shown : shown.slice(0, FIRST_ROWS); // soonest first
  return (
    <Section id="hch-expiry" icon={Hourglass} title="5. Expiry list" km="បញ្ជីផុតសុពលភាព" showKm={showKm}
      sub="Passports, visas, work permits and contracts. Alerts at 90, 60 and 30 days before the expiry date."
      right={<button onClick={() => setForm({})} className={btnMain}><Plus size={15} /> <span>Add record</span></button>}>
      <div className="flex flex-wrap gap-2 mb-3">
        <button onClick={() => setLevel("")} className={`rounded-full border px-3 py-1 text-xs font-bold ${!level ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-700 border-slate-300"}`}>
          <span>All</span> <span className="opacity-70">{expiries.length}</span>
        </button>
        {EXP_LEVELS.map((l) => (
          <button key={l.key} onClick={() => setLevel(level === l.key ? "" : l.key)}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${level === l.key ? "ring-2 ring-offset-1 ring-slate-400 " : ""}${l.chip}`}>
            <span>{l.label}</span> <span className="opacity-80">{counts[l.key] || 0}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee name or number" className={`${inp} pl-9`} />
        </div>
        <select value={type} onChange={(e) => setType(e.target.value)} className={`${inp} sm:w-52`} aria-label="Filter by document type">
          <option value="">All document types</option>
          {[...DOC_TYPES, ...LINKED_TYPES.filter(([k]) => expiries.some((e) => e.doc_type === k))].map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-black uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Document type</th><th className="px-3 py-2">Expiry date</th><th className="px-3 py-2">Days left</th><th className="px-3 py-2">Alert</th><th className="px-3 py-2 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const lv = EXP_BY_KEY[expiryLevel(e.days)];
              return (
                <tr key={e.id} className={`border-t border-slate-100 ${e.days < 0 ? "bg-rose-50/50" : e.days <= 30 ? "bg-rose-50/30" : ""}`}>
                  <td className="px-3 py-2"><div className="font-bold text-slate-800 flex items-center gap-2"><Who e={e} />{e.sample && <SampleBadge />}</div><div className="text-[11px] text-slate-400 font-mono" data-no-i18n>{e.employee_no}{e.doc_ref ? ` · ${e.doc_ref}` : ""}</div></td>
                  <td className="px-3 py-2 text-slate-700">{DOC_TYPE_LABEL[e.doc_type] || e.doc_type}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-slate-700">{fmt(e.expiry)}</td>
                  <td className="px-3 py-2 whitespace-nowrap font-bold text-slate-700">{e.days < 0 ? <span className="text-rose-700"><b>{-e.days}</b> <span>days ago</span></span> : <span><b>{e.days}</b> <span>days</span></span>}</td>
                  <td className="px-3 py-2"><Chip cls={lv.chip}>{e.days <= 30 && <AlertTriangle size={12} />}<span>{lv.label}</span></Chip></td>
                  <td className="px-3 py-2"><div className="flex justify-end gap-1.5">
                    {e.linked ? <OpenTask onClick={() => openLinked(e.linked)} /> : <>
                      <button onClick={() => setForm(e)} className={iconBtn} title="Edit" aria-label="Edit"><Pencil size={14} /></button>
                      <button onClick={() => del(e, "record")} className={iconBtn} title="Delete" aria-label="Delete"><Trash2 size={14} /></button>
                    </>}
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="md:hidden space-y-2">
        {rows.map((e) => {
          const lv = EXP_BY_KEY[expiryLevel(e.days)];
          return (
            <div key={e.id} className={`rounded-xl border border-slate-200 p-3 ${e.days < 0 ? "bg-rose-50/50" : ""}`}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1"><div className="font-bold text-slate-800"><Who e={e} /></div><div className="text-[11px] text-slate-400 font-mono" data-no-i18n>{e.employee_no}</div></div>
                {e.sample && <SampleBadge />}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                <span className="font-bold">{DOC_TYPE_LABEL[e.doc_type] || e.doc_type}</span><span>·</span><span>{fmt(e.expiry)}</span>
                <Chip cls={lv.chip}>{e.days <= 30 && <AlertTriangle size={12} />}<span>{lv.label}</span></Chip>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-xs font-bold text-slate-700 flex-1">{e.days < 0 ? <span className="text-rose-700"><b>{-e.days}</b> <span>days ago</span></span> : <span><b>{e.days}</b> <span>days</span></span>}</span>
                {e.linked ? <OpenTask onClick={() => openLinked(e.linked)} /> : <>
                  <button onClick={() => setForm(e)} className={iconBtn} aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => del(e, "record")} className={iconBtn} aria-label="Delete"><Trash2 size={14} /></button>
                </>}
              </div>
            </div>
          );
        })}
      </div>
      {!shown.length && <div className="text-sm text-slate-500 py-6 text-center">No records match. Clear the search or the filter.</div>}
      {shown.length > FIRST_ROWS && (
        <div className="text-center mt-3">
          <button onClick={() => setAll((x) => !x)} className={btnGhost}>{all ? <span>Show fewer</span> : <><span>Show all</span> <span>({shown.length})</span></>}</button>
        </div>
      )}
      {form && <ExpiryForm e={form} onClose={() => setForm(null)} save={save} setToast={setToast} />}
    </Section>
  );
}

function ExpiryForm({ e, onClose, save, setToast }) {
  const editing = !!e.id;
  const [f, setF] = useState({ employee_name: e.employee_name || "", employee_no: e.employee_no || "", doc_type: e.doc_type || "", doc_ref: e.doc_ref || "", expiry: e.expiry || "" });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (ev) => { setF((x) => ({ ...x, [k]: ev.target.value })); setErrs((x) => ({ ...x, [k]: "" })); };
  const submit = async (ev) => {
    ev.preventDefault();
    const er = {};
    if (!f.employee_name.trim()) er.employee_name = "Enter the employee name.";
    if (!f.doc_type) er.doc_type = "Pick the document type.";
    if (!f.expiry) er.expiry = "Pick the expiry date.";
    if (Object.keys(er).length) { setErrs(er); return; }
    setBusy(true);
    try { await save({ kind: "expiry", ...f }, editing ? e.id : null); setToast(editing ? "Record updated." : "Record added."); onClose(); }
    catch (x) { setErrs({ form: x.message }); }
    setBusy(false);
  };
  return (
    <Modal title={editing ? "Edit expiry record" : "Add expiry record"} onClose={onClose}
      footer={<>
        <button onClick={onClose} className={btnGhost}>Cancel</button>
        <button onClick={submit} disabled={busy} className={btnMain}>{busy ? "Saving…" : "Save"}</button>
      </>}>
      <form onSubmit={submit} className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Employee name" error={errs.employee_name}><input value={f.employee_name} onChange={set("employee_name")} className={inp} /></Field>
        <Field label="Employee number (optional)"><input value={f.employee_no} onChange={set("employee_no")} className={inp} /></Field>
        <Field label="Document type" error={errs.doc_type}>
          <select value={f.doc_type} onChange={set("doc_type")} className={inp}>
            <option value="">Pick one</option>
            {DOC_TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Expiry date" error={errs.expiry}><input type="date" value={f.expiry} onChange={set("expiry")} className={inp} /></Field>
        <div className="sm:col-span-2"><Field label="Document reference (optional, last 4 digits only)"><input value={f.doc_ref} onChange={set("doc_ref")} className={inp} placeholder="Example: ****1234" /></Field></div>
        {errs.form && <div className="sm:col-span-2 text-sm text-rose-600">{errs.form}</div>}
      </form>
    </Modal>
  );
}
