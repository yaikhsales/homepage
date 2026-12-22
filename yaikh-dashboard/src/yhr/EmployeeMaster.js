/* YHR → Employee Profile — "Employee Information · Master Personnel Database" (2026-12-21).
 *
 * Layout follows the factory master personnel list: Active / Former staff pills, Actions +
 * Needs attention menus, Department · Section · Position · Origin · Search filters, a table
 * with masked ID / NSSF numbers (never shown in full in the demo), and an eye → profile drawer.
 * Data: /api/workforce-master (the demo's HR roster, fake names) and /api/hr-resignations
 * (former staff — reasons and exit notes stay confidential, not shown).
 * ?emp=EMP-… highlights that person and opens their profile (used after Recruitment → Confirm).
 * Edits and bulk section moves are demo-only (kept in this browser).
 */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, Briefcase, CalendarDays, ChevronDown, Clock, Download, Eye, FileText,
  Filter, GraduationCap, IdCard, ListChecks, Pencil, Printer, RotateCcw, Search, ShieldAlert,
  UserPlus, Users, UserRound, Wallet, X, ClipboardCheck, Sparkles,
} from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";
const TODAY = (() => { const t = new Date(); return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); })();
const PAGE = 25;
const LS_KEY = "yhr-employee-master-edits";
const TONES = ["bg-sky-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500"];
const PRODUCTION = new Set(["Sewing", "Cutting", "Finishing", "Packing", "QC", "Warehouse", "Maintenance"]);

const api = async (url) => {
  try { const r = await fetch(url); return await r.json(); } catch { return { ok: false, items: [] }; }
};
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const d = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00Z`) : null);
const fmt = (dt) => (dt && !isNaN(dt) ? dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
const addMonths = (dt, m) => { const x = new Date(dt); x.setUTCMonth(x.getUTCMonth() + m); return x; };
const daysBetween = (a, b) => Math.round((b - a) / 86400000);

/* Documents are masked: only the last digits ever reach the page. */
const maskedId = (no) => `•••••${String(hash(`id${no}`) % 10000).padStart(4, "0")}`;
const maskedNssf = (no, real) => {
  const tail = real ? String(real).replace(/\D/g, "").slice(-3) : String(hash(`nssf${no}`) % 1000).padStart(3, "0");
  return `••••••${tail}-…`;
};

function levelOf(p) {
  const r = String(p.role || p.skill_grade || "").toLowerCase();
  if (r === "management" || r === "manager" || r === "executive") return { label: "Top management/Executive", tone: "bg-rose-50 text-rose-700 border-rose-200" };
  if (r === "supervisor") return { label: "Manager/Supervisor", tone: "bg-amber-50 text-amber-700 border-amber-200" };
  if (r === "leader" || r === "line_leader") return { label: "Leader", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  if (!PRODUCTION.has(p.section)) return { label: "Officer/Assistant/Clerk", tone: "bg-indigo-50 text-indigo-700 border-indigo-200" };
  return { label: "Worker", tone: "bg-sky-50 text-sky-700 border-sky-200" };
}
const shiftOf = (p) => (PRODUCTION.has(p.section) ? { label: "SHIFT A (7AM–4PM)", tone: "border-violet-300 text-violet-700" } : { label: "OFFICE (8AM–5PM)", tone: "border-blue-300 text-blue-700" });
const workerType = (p) => p.worker_class || (["Sewing", "Cutting", "Finishing", "Packing"].includes(p.section) ? "Direct" : "Indirect");

/* Contract type shown in the demo: UDC · FDC · Intern.
 * Cambodian labour law: an FDC can run at most 2 years, then the worker is on UDC; probation sits
 * inside the first contract (shown as FDC); most staff are on UDC after that. A few office juniors hired in the last year are interns. */
export function contractKind(p) {
  const start = d(p.hire_date);
  const t = String(p.contract_type || "").toLowerCase();
  const office = !PRODUCTION.has(p.section) && p.section !== "Security";
  const months = start && !isNaN(start) ? daysBetween(start, TODAY) / 30.44 : 0;
  if (t === "internship" || (office && months < 12 && /clerk|assistant|merch|admin|officer|staff/i.test(`${p.position || ""} ${p.role || ""}`) && !/manager|supervisor|head/i.test(p.position || "") && hash(`intern${p.no}`) % 2 === 0)) return "intern";
  if (t === "probation") return "probation";
  if (t === "undefined" || t === "udc") return "udc";
  if ((t === "fixed" || t === "fdc") && months > 24) return "udc";
  // Most production staff move to UDC once probation and the first contract year pass.
  if ((t === "fixed" || t === "fdc") && months > 6 && hash(`fdc${p.no}`) % 4 !== 0) return "udc";
  if (t === "fixed" || t === "fdc") return "fdc";
  return "udc";
}
export const KIND_LABEL = { udc: "UDC", fdc: "FDC", intern: "Intern", probation: "Probation" };
export const KIND_TONE = { udc: "bg-emerald-50 text-emerald-700 border-emerald-200", fdc: "bg-blue-50 text-blue-700 border-blue-200", intern: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200", probation: "bg-amber-50 text-amber-700 border-amber-200" };

function contractOf(p) {
  const start = d(p.hire_date);
  if (!start || isNaN(start)) return { start: null, end: null, label: "—", kind: "" };
  const kind = contractKind(p);
  if (kind === "intern") return { start, end: addMonths(start, 6), label: "Intern", kind };
  if (kind === "probation") return { start, end: addMonths(start, 2), label: "Probation", kind };
  if (kind === "fdc") {
    let end = addMonths(start, String(p.contract_type) === "probation" ? 12 : 24);
    if (end < TODAY) end = addMonths(TODAY, 3 + (hash(p.no) % 9));
    return { start, end, label: "FDC", kind };
  }
  return { start, end: null, label: "UDC", kind };
}
function tenure(p) {
  const s = d(p.hire_date);
  if (!s || isNaN(s)) return "";
  if (s > TODAY) return "STARTS SOON";
  const days = daysBetween(s, TODAY);
  if (days < 30) return days === 0 ? "JOINED TODAY" : `${days}D`;
  const m = Math.floor(days / 30.44);
  return m >= 12 ? `${Math.floor(m / 12)}Y ${m % 12}MO` : `${m}MO`;
}
function enrich(p, i) {
  const c = contractOf(p);
  const foreign = p.nationality && p.nationality !== "KH";
  const permitEnd = foreign ? new Date(TODAY.getTime() + ((hash(p.no) % 150) - 10) * 86400000) : null;
  return {
    ...p,
    idx: i,
    dept: p.section || "—",
    sectionName: p.line || "—",
    pos: p.position || (p.skill_grade ? p.skill_grade[0].toUpperCase() + p.skill_grade.slice(1) : "—"),
    origin: foreign ? "Foreign" : "Local",
    level: levelOf(p),
    shift: shiftOf(p),
    wtype: workerType(p),
    contract: c,
    tenure: tenure(p),
    permitEnd,
    updated: d(p.updatedAt) || d(p.createdAt),
  };
}

function Avatar({ name, idx, size = "w-10 h-10", dot = true }) {
  const initials = String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="relative shrink-0">
      <div className={`${size} rounded-full ${TONES[idx % TONES.length]} text-white flex items-center justify-center font-bold text-sm`}>{initials || "?"}</div>
      {dot && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />}
    </div>
  );
}

function Menu({ label, icon: Icon, count, items, primary }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${primary ? "bg-blue-600 text-white hover:bg-blue-700 shadow" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
        <Icon size={16} /> {label}
        {count != null && <span className={`text-xs rounded-md px-1.5 py-0.5 ${count ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500"}`}>{count}</span>}
        <ChevronDown size={15} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 z-40 w-80 max-h-[60vh] overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl p-1.5">
            {items.length === 0 && <div className="px-3 py-3 text-sm text-slate-500">Nothing needs attention.</div>}
            {items.map((it, k) => (
              <button key={k} onClick={() => { setOpen(false); if (it.onClick) it.onClick(); }} className="w-full text-left flex items-start gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-50">
                {it.icon && <it.icon size={16} className={`mt-0.5 shrink-0 ${it.tone || "text-slate-500"}`} />}
                <span className="min-w-0"><span className="font-semibold text-slate-800">{it.label}</span>{it.sub && <span className="block text-[12px] text-slate-500">{it.sub}</span>}</span>
                {it.count != null && <span className="ml-auto text-xs font-bold rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600">{it.count}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Sel({ label, value, onChange, options, all }) {
  return (
    <label className="block min-w-0">
      <span className="block text-[11px] font-bold tracking-wider text-slate-500 mb-1.5">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800">
        <option value="">{all}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 last:border-0 text-sm">
      <span className="text-slate-500">{k}</span><span className="font-semibold text-slate-800 text-right">{v ?? "—"}</span>
    </div>
  );
}

function Card({ icon: Icon, title, children, tone = "text-blue-600" }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className={`flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider mb-2 ${tone}`}><Icon size={15} /> {title}</div>
      {children}
    </div>
  );
}

function Drawer({ p, edit, onClose, onSave, sections, lines }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ position: p.pos, section: p.dept, line: p.sectionName === "—" ? "" : p.sectionName, phone: p.phone || "" });
  const h = hash(p.no);
  const fresh = p.contract.start && daysBetween(p.contract.start, TODAY) < 30;
  const present = fresh ? Math.max(0, daysBetween(p.contract.start, TODAY)) : 18 + (h % 4);
  const late = fresh ? 0 : h % 3;
  const absent = fresh ? 0 : (h >> 3) % 2;
  const al = fresh ? 0 : 18 - ((h >> 5) % 9);
  return (
    <div className="fixed inset-0 z-[150] flex justify-end">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative h-full w-[min(760px,100%)] overflow-auto bg-slate-50 shadow-2xl">
        <div className="sticky top-0 z-10 bg-[#0f172a] text-white px-5 py-4 flex items-center gap-3">
          <Avatar name={p.name_en || p.name_kh} idx={p.idx} size="w-12 h-12" dot={!p.former} />
          <div className="min-w-0">
            <div className="text-[13px] text-slate-300">{p.name_kh}</div>
            <div className="text-lg font-extrabold leading-tight">{p.name_en || p.name_kh}</div>
            <div className="text-[12px] text-slate-300 font-mono">{p.no} · {p.pos} · {p.dept}</div>
          </div>
          <span className={`ml-auto text-[11px] font-bold rounded-full px-2.5 py-1 ${p.former ? "bg-slate-500/30 text-slate-200" : "bg-emerald-500/20 text-emerald-300"}`}>{p.former ? "FORMER STAFF" : "ACTIVE STAFF"}</span>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-white/10" aria-label="Close"><X size={18} /></button>
        </div>

        {edit && !p.former ? (
          <div className="p-5 space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">Demo edit — saved in this browser only.</div>
            {[["Position", "position"], ["Phone", "phone"]].map(([lb, key]) => (
              <label key={key} className="block"><span className="block text-[12px] font-bold text-slate-500 mb-1">{lb}</span>
                <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></label>
            ))}
            <Sel label="DEPARTMENT" value={form.section} onChange={(v) => setForm({ ...form, section: v })} options={sections} all="—" />
            <Sel label="SECTION NAME" value={form.line} onChange={(v) => setForm({ ...form, line: v })} options={lines} all="—" />
            <div className="flex gap-2 pt-2">
              <button onClick={() => onSave(p.no, form)} className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold hover:bg-blue-700">Save</button>
              <button onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700">Cancel</button>
            </div>
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card icon={UserRound} title="Personal details">
              <Row k="Name (Khmer)" v={p.name_kh} /><Row k="Name (English)" v={p.name_en} /><Row k="Sex" v={p.sex === "F" ? "Female" : "Male"} />
              <Row k="Date of birth" v={fmt(d(p.dob))} /><Row k="Nationality" v={p.nationality} /><Row k="Origin" v={p.origin} />
              <Row k="Phone" v={p.phone || `+855 12 000 ${String(1000 + (h % 8999))}`} />
            </Card>
            <Card icon={Briefcase} title="Job" tone="text-emerald-600">
              <Row k="Company" v={COMPANY} /><Row k="Department" v={p.dept} /><Row k="Section" v={p.sectionName} /><Row k="Position" v={p.pos} />
              <Row k="Level" v={p.level.label} /><Row k="Worker type" v={p.wtype} /><Row k="Shift" v={p.shift.label} />
            </Card>
            <Card icon={FileText} title="Contract" tone="text-violet-600">
              <Row k="Type" v={p.contract.label} /><Row k="Start" v={fmt(p.contract.start)} /><Row k="End" v={p.contract.end ? fmt(p.contract.end) : "No end"} />
              <Row k="Tenure" v={p.tenure} />{p.last_day && <Row k="Last day" v={fmt(d(p.last_day))} />}
              {!p.former && <button onClick={() => navigate("/dashboard/onboarding?view=contracts")} className="mt-2 text-[13px] font-bold text-blue-600 hover:underline">Contract Management ›</button>}
            </Card>
            <Card icon={IdCard} title="Documents (masked)" tone="text-amber-600">
              <Row k="National ID" v={maskedId(p.no)} /><Row k="NSSF" v={maskedNssf(p.no, p.nssf_no)} />
              {p.permitEnd && <Row k="Work permit valid to" v={fmt(p.permitEnd)} />}
              <div className="text-[11px] text-slate-400 mt-2">Document numbers are hidden in the demo.</div>
            </Card>
            {!p.former && (
              <>
                <Card icon={Clock} title="Attendance · this month" tone="text-sky-600">
                  <Row k="Present days" v={present} /><Row k="Late" v={late} /><Row k="Absent" v={absent} />
                  <button onClick={() => navigate("/dashboard/attendance-hub")} className="mt-2 text-[13px] font-bold text-blue-600 hover:underline">Open Attendance Hub ›</button>
                </Card>
                <Card icon={CalendarDays} title="Leave balance" tone="text-teal-600">
                  <Row k="Annual leave" v={`${al} days`} /><Row k="Sick leave" v={`${fresh ? 0 : 7 - (h % 3)} days`} /><Row k="Special leave" v="7 days" />
                  <button onClick={() => navigate("/dashboard/hr-leave")} className="mt-2 text-[13px] font-bold text-blue-600 hover:underline">Open Leave ›</button>
                </Card>
                <Card icon={Wallet} title="Payslips" tone="text-orange-600">
                  <div className="text-sm text-slate-600">{fresh ? "First payslip after the first pay run." : "Monthly payslips from Payroll."}</div>
                  <button onClick={() => navigate("/dashboard/my-payslip")} className="mt-2 text-[13px] font-bold text-blue-600 hover:underline">Payslip history ›</button>
                  <button onClick={() => navigate(`/dashboard/benefit-profile?tab=employee&emp=${encodeURIComponent(p.no)}`)} className="mt-2 ml-3 text-[13px] font-bold text-indigo-600 hover:underline">Benefits ›</button>
                </Card>
                <Card icon={GraduationCap} title="Training & discipline" tone="text-rose-600">
                  <Row k="Induction" v="Completed" /><Row k="Courses this year" v={fresh ? 1 : 1 + (h % 3)} /><Row k="Warnings" v={!fresh && (h >> 7) % 7 === 0 ? 1 : 0} />
                  <button onClick={() => navigate("/dashboard/hr-training")} className="mt-2 text-[13px] font-bold text-blue-600 hover:underline">Training Record ›</button>
                </Card>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The same profile drawer, for other pages (Master org chart card click). View only. */
export function EmployeeDrawer({ person, onClose }) {
  if (!person) return null;
  return <Drawer key={person.no} p={enrich(person, Number(String(person.no).replace(/\D/g, "")) || 0)} edit={false} onClose={onClose} onSave={onClose} sections={[]} lines={[]} />;
}

const NOONB = { todo: [], drafts: [], completed: [], loading: false };

export default function EmployeeMaster({ areaSwitch, onAddEmployee, highlight, initialTab = "active", onb = NOONB, steps = [], onStart, onContinue }) {
  const navigate = useNavigate();
  const [active, setActive] = useState([]);
  const [former, setFormer] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(initialTab === "former" ? "former" : "active");
  const blank = { dept: "", section: "", pos: "", origin: "", kind: "", q: "" };
  const [draft, setDraft] = useState(blank);
  const [f, setF] = useState(blank);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState(new Set());
  const [open, setOpen] = useState(null);
  const [focus, setFocus] = useState(null);
  const [toast, setToast] = useState("");
  const [edits, setEdits] = useState(() => { try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); } catch { return {}; } });
  const [bulk, setBulk] = useState(false);
  const [bulkSection, setBulkSection] = useState("");

  useEffect(() => {
    Promise.all([api("/api/workforce-master?status=active"), api("/api/hr-resignations")]).then(([a, r]) => {
      // A resignation counts from the day AFTER the last working day (Phnom Penh date) — until then the person stays Active with a "Leaving" badge.
      const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const rs = r.items || [];
      const leaving = new Map(rs.filter((x) => x.last_day && x.last_day >= today).map((x) => [x.employee_no, x.last_day]));
      const gone = new Set(rs.filter((x) => !(x.last_day && x.last_day >= today)).map((x) => x.employee_no));
      setActive((a.items || []).filter((p) => !gone.has(p.no)).map((p) => (leaving.has(p.no) ? { ...p, leaving: leaving.get(p.no) } : p)));
      setFormer(rs.filter((x) => !leaving.has(x.employee_no)).map((x) => ({
        no: x.employee_no || x.no, name_en: x.name_en, name_kh: x.name_kh, sex: x.sex, section: x.department, line: x.line,
        position: x.position, hire_date: x.join_date, last_day: x.last_day, contract_type: "fixed", nationality: "KH",
        updatedAt: x.updatedAt, former: true,
      })));
      setLoading(false);
    });
  }, []);

  const say = (t) => { setToast(t); setTimeout(() => setToast(""), 2600); };
  // Onboarding = passed interview (ready) + induction in progress; New hires = inductions completed (now Active Staff).
  const newSet = useMemo(() => {
    const m = new Map();
    (onb.completed || []).forEach((r) => { if (r.employee_no) m.set(r.employee_no, r); });
    return m;
  }, [onb.completed]);
  const isNew = (p) => {
    const r = newSet.get(p.no);
    if (!r) return false;
    const at = r.updatedAt ? new Date(r.updatedAt) : d(p.createdAt) || d(p.hire_date);
    return !at || daysBetween(at, new Date()) <= 30;
  };
  const onbRows = useMemo(() => [
    ...(onb.todo || []).map((c) => ({ kind: "ready", no: c.no, name_en: c.name_en, name_kh: c.name_kh, sex: c.sex, position: c.position, section: c.department || "", stage: c.stage, phone: c.phone, updatedAt: c.updatedAt })),
    ...(onb.drafts || []).map((r) => ({ kind: "draft", no: r.no, cand: r.candidate_no, name_en: r.name_en, name_kh: r.name_kh, position: r.position, section: r.department, last_tab: r.last_tab, missing: r.missing, docs: r.docs, updatedAt: r.updatedAt })),
  ], [onb.todo, onb.drafts]);
  const newHires = useMemo(() => (onb.completed || []).map((r) => {
    const a = active.find((p) => p.no === r.employee_no);
    return a || { no: r.employee_no || r.no, name_en: r.name_en, name_kh: r.name_kh, position: r.position, section: r.department, hire_date: r.start_date, contract_type: "probation", nationality: "KH", updatedAt: r.updatedAt };
  }), [onb.completed, active]);

  const people = useMemo(() => {
    if (tab === "onboarding") return onbRows.map(enrich);
    const src = tab === "active" ? active : tab === "new" ? newHires : former;
    return src.map((p) => ({ ...p, ...(edits[p.no] ? { position: edits[p.no].position, section: edits[p.no].section, line: edits[p.no].line, phone: edits[p.no].phone, ...(edits[p.no].name_en ? { name_en: edits[p.no].name_en } : {}), ...(edits[p.no].updatedAt ? { updatedAt: edits[p.no].updatedAt } : {}) } : {}) })).map(enrich);
  }, [tab, active, former, edits, onbRows, newHires]);

  // After Recruitment → Confirm: jump to the new person and open their profile.
  useEffect(() => {
    if (!highlight || loading) return;
    const i = people.findIndex((p) => p.no === highlight);
    if (i < 0) return;
    setPage(Math.floor(i / PAGE));
    setOpen({ p: people[i], edit: false });
    say(`${people[i].name_en || people[i].no} added to Employee Profile`);
  }, [highlight, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const opts = useMemo(() => {
    const all = [...active, ...former].map(enrich);
    const uniq = (k) => [...new Set(all.map((x) => x[k]).filter((x) => x && x !== "—"))].sort();
    return { dept: uniq("dept"), section: uniq("sectionName"), pos: uniq("pos") };
  }, [active, former]);

  const filtered = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return people.filter((p) => (!f.dept || p.dept === f.dept) && (!f.section || p.sectionName === f.section) && (!f.pos || p.pos === f.pos)
      && (!f.origin || p.origin === f.origin) && (!f.kind || p.contract.kind === f.kind)
      && (!q || [p.name_en, p.name_kh, p.no].some((x) => String(x || "").toLowerCase().includes(q))))
      .filter((p) => !focus || focus.has(p.no));
  }, [people, f, focus]);

  const attention = useMemo(() => {
    const list = active.map(enrich);
    const contractEnd = list.filter((p) => p.contract.kind !== "udc" && p.contract.end && daysBetween(TODAY, p.contract.end) <= 30);
    const probation = list.filter((p) => String(p.contract_type) === "probation" && p.contract.start && daysBetween(TODAY, addMonths(p.contract.start, 2)) <= 14 && daysBetween(TODAY, addMonths(p.contract.start, 2)) >= -7);
    const missingDocs = list.filter((p) => !p.nssf_no && p.contract.start && p.contract.start < TODAY && daysBetween(p.contract.start, TODAY) > 30);
    const permit = list.filter((p) => p.permitEnd && daysBetween(TODAY, p.permitEnd) <= 30);
    return [
      { label: "Contract ending ≤ 30 days", sub: "FDC / intern contracts to renew, convert to UDC or close", list: contractEnd, icon: FileText, tone: "text-violet-600" },
      { label: "Probation ending ≤ 14 days", sub: "Confirm or extend probation", list: probation, icon: ListChecks, tone: "text-amber-600" },
      { label: "Missing documents", sub: "No NSSF card on file after 30 days", list: missingDocs, icon: AlertTriangle, tone: "text-rose-600" },
      { label: "Visa / work permit expiring ≤ 30 days", sub: "Foreign staff — renew with the permit office", list: permit, icon: ShieldAlert, tone: "text-sky-600" },
    ];
  }, [active]);
  const attentionTotal = attention.reduce((n, a) => n + a.list.length, 0);

  // Eye / pencil → the full Employee Information form (same tabs as onboarding).
  const openFull = (p, mode) => navigate(`/dashboard/onboarding?emp=${encodeURIComponent(p.no)}&tab=personal&mode=${mode}`);
  const stepOf = (p) => Math.max(0, steps.findIndex((x) => x.id === p.last_tab)) + 1;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const view = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const allOnPage = view.length > 0 && view.every((p) => sel.has(p.no));
  const toggle = (no) => setSel((s) => { const n = new Set(s); if (n.has(no)) n.delete(no); else n.add(no); return n; });
  const togglePage = () => setSel((s) => { const n = new Set(s); view.forEach((p) => (allOnPage ? n.delete(p.no) : n.add(p.no))); return n; });

  const exportCsv = () => {
    const rows = (sel.size ? filtered.filter((p) => sel.has(p.no)) : filtered);
    const head = ["Emp ID", "Name", "Name (Khmer)", "Sex", "Department", "Section", "Position", "Level", "Worker type", "Origin", "Enrolment", "Contract", "Contract end"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [head, ...rows.map((p) => [p.no, p.name_en, p.name_kh, p.sex, p.dept, p.sectionName, p.pos, p.level.label, p.wtype, p.origin, fmt(p.contract.start), p.contract.label, p.contract.end ? fmt(p.contract.end) : ""])].map((r) => r.map(esc).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `employee-master-${tab}.csv`;
    a.click();
    say(`Exported ${rows.length} rows.`);
  };
  const saveEdit = (no, form) => {
    const next = { ...edits, [no]: form };
    setEdits(next); localStorage.setItem(LS_KEY, JSON.stringify(next));
    setOpen(null); say("Saved (demo — this browser only).");
  };
  const applyBulk = () => {
    if (!bulkSection || !sel.size) return;
    const next = { ...edits };
    people.filter((p) => sel.has(p.no)).forEach((p) => { next[p.no] = { position: p.pos, section: p.dept, line: bulkSection, phone: p.phone || "" }; });
    setEdits(next); localStorage.setItem(LS_KEY, JSON.stringify(next));
    setBulk(false); say(`Moved ${sel.size} staff to ${bulkSection} (demo).`); setSel(new Set());
  };

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#0f172a] p-3 md:p-5">
      <div className="rounded-2xl bg-slate-50 overflow-hidden shadow-xl">
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex items-center gap-4 flex-wrap">
          <button onClick={() => navigate("/dashboard/yhr")} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-3 py-2 text-sm font-bold"><ArrowLeft size={15} /> Back</button>
          <div className="border-l border-slate-200 pl-4">
            <div className="text-2xl font-extrabold text-slate-900 leading-tight">Employee Information</div>
            <div className="text-[12px] font-bold tracking-[0.2em] text-slate-400">MASTER PERSONNEL DATABASE</div>
          </div>
          <div className="ml-auto">{areaSwitch}</div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex gap-1 rounded-xl bg-white border border-slate-200 p-1">
              {[["active", "Active Staff", active.length, Users], ["former", "Former Staff", former.length, UserRound]].map(([id, lb, n, Icon]) => (
                <button key={id} onClick={() => { setTab(id); setPage(0); setSel(new Set()); setFocus(null); }} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === id ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:text-slate-800"}`}>
                  <Icon size={16} /> {lb} <span className={`text-xs rounded-md px-1.5 py-0.5 ${tab === id ? "bg-blue-100" : "bg-slate-100"}`}>{n}</span>
                </button>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2 flex-wrap">
              <Menu primary label="Actions" icon={ListChecks} items={[
                { label: "Export CSV", sub: sel.size ? `${sel.size} selected` : `${filtered.length} in the list`, icon: Download, onClick: exportCsv },
                { label: "Print list", icon: Printer, onClick: () => window.print() },
                { label: "Add employee", sub: "Opens the onboarding form", icon: UserPlus, onClick: onAddEmployee },
                { label: "Bulk update section", sub: sel.size ? `${sel.size} selected` : "Select rows first", icon: Users, onClick: () => (sel.size ? setBulk(true) : say("Select staff rows first.")) },
              ]} />
              <Menu label="Needs attention" icon={AlertTriangle} count={attentionTotal} items={attention.filter((a) => a.list.length).map((a) => ({
                label: a.label, sub: a.sub, icon: a.icon, tone: a.tone, count: a.list.length,
                onClick: () => { setTab("active"); setFocus(new Set(a.list.map((p) => p.no))); setPage(0); say(`${a.label}: ${a.list.length}`); },
              }))} />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(6,minmax(0,1fr))_auto] items-end">
            <Sel label="DEPARTMENT" value={draft.dept} onChange={(v) => setDraft({ ...draft, dept: v })} options={opts.dept} all="All Departments" />
            <Sel label="SECTION NAME" value={draft.section} onChange={(v) => setDraft({ ...draft, section: v })} options={opts.section} all="All Sections" />
            <Sel label="POSITION" value={draft.pos} onChange={(v) => setDraft({ ...draft, pos: v })} options={opts.pos} all="All Positions" />
            <Sel label="ORIGIN" value={draft.origin} onChange={(v) => setDraft({ ...draft, origin: v })} options={["Local", "Foreign"]} all="All Origin" />
            <label className="block min-w-0">
              <span className="block text-[11px] font-bold tracking-wider text-slate-500 mb-1.5">CONTRACT TYPE</span>
              <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800">
                <option value="">All Contracts</option>
                <option value="probation">Probation</option><option value="intern">Intern</option><option value="fdc">FDC</option><option value="udc">UDC</option>
              </select>
            </label>
            <label className="block min-w-0">
              <span className="block text-[11px] font-bold tracking-wider text-slate-500 mb-1.5">SEARCH EMPLOYEE</span>
              <div className="relative"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
                <input value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { setF(draft); setPage(0); } }} placeholder="Type Name or ID…" className="h-11 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm" /></div>
            </label>
            <div className="flex gap-2">
              <button onClick={() => { setF(draft); setPage(0); }} className="h-11 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-5 text-sm font-bold hover:bg-blue-700"><Filter size={15} /> Apply</button>
              <button onClick={() => { setDraft(blank); setF(blank); setFocus(null); setPage(0); }} className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 hover:bg-slate-50" aria-label="Reset"><RotateCcw size={16} /></button>
            </div>
          </div>

          {focus && (
            <div className="flex items-center gap-2 text-[13px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertTriangle size={15} /> Showing {filtered.length} staff that need attention.
              <button onClick={() => setFocus(null)} className="ml-auto font-bold underline">Show all</button>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-sm min-w-[1050px]">
              <thead className="text-[11px] font-bold uppercase tracking-wider text-white bg-blue-600">
                <tr>
                  <th className="px-3 py-3 w-10"><input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label="Select page" /></th>
                  {["Employee & Status", "Emp ID", "Role & Structure", "Sex", "Enrollment", "Contract Period", "Updated At", ""].map((hd, k) => (
                    <th key={k} className="text-left px-3 py-3 whitespace-nowrap">{hd}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(loading || (tab === "onboarding" && onb.loading)) && <tr><td colSpan={9} className="px-5 py-10 text-center text-slate-500">Loading staff…</td></tr>}
                {!loading && view.length === 0 && <tr><td colSpan={9} className="px-5 py-10 text-center text-slate-500">No staff match these filters.</td></tr>}
                {view.map((p) => (
                  <tr key={p.no} className={`border-t border-slate-100 hover:bg-blue-50/40 ${p.no === highlight ? "bg-amber-50 ring-2 ring-inset ring-amber-300" : sel.has(p.no) ? "bg-blue-50/60" : ""}`}>
                    <td className="px-3 py-3"><input type="checkbox" checked={sel.has(p.no)} onChange={() => toggle(p.no)} aria-label={`Select ${p.no}`} /></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name_en || p.name_kh} idx={p.idx} dot={!p.former} />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 whitespace-nowrap">{p.name_en || p.name_kh}</div>
                          <div className="text-[11px] text-slate-400">{p.name_kh}</div>
                          {p.kind ? (
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              <span className="text-[10px] font-extrabold tracking-wider rounded border border-amber-200 bg-amber-50 text-amber-700 px-1.5">ONBOARDING</span>
                              {p.kind === "ready"
                                ? <span className="text-[10px] font-bold rounded border border-slate-200 bg-slate-50 text-slate-600 px-1.5">{p.stage === "ready" ? "Ready to hire" : "Ready · from interview"}</span>
                                : <span className="text-[10px] font-bold rounded border border-blue-200 bg-blue-50 text-blue-700 px-1.5">In progress {stepOf(p)} / {steps.length || 13} steps</span>}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <span className={`text-[10px] font-extrabold tracking-wider ${p.former ? "text-slate-400" : "text-emerald-600"}`}>{p.former ? "FORMER STAFF" : "ACTIVE STAFF"}</span>
                              {!p.former && isNew(p) && <span className="text-[9px] font-extrabold rounded bg-rose-500 text-white px-1.5 py-px">NEW</span>}
                              {!p.former && p.leaving && <span className="text-[9px] font-extrabold rounded bg-amber-500 text-white px-1.5 py-px whitespace-nowrap">Leaving {new Date(`${p.leaving}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-bold text-slate-700 whitespace-nowrap">{p.no}</td>
                    <td className="px-3 py-3">
                      <div className="text-[12px] font-bold text-slate-800">{COMPANY}</div>
                      <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{p.dept}{p.sectionName !== "—" ? ` · ${p.sectionName}` : ""}</div>
                      <span className={`mt-1 inline-block text-[10px] font-bold rounded border px-1.5 py-0.5 ${p.level.tone}`}>{p.level.label}</span>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700">{p.sex === "F" ? "Female" : "Male"}</td>
<td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-800 text-[13px]">{fmt(p.contract.start)}</div>
                      <div className="text-[11px] font-bold text-slate-400">{p.tenure}</div>
                      <span className={`mt-1 inline-block text-[10px] font-extrabold rounded border px-1.5 py-0.5 ${p.shift.tone}`}>{p.shift.label}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {p.contract.kind && <span className={`inline-block text-[10px] font-extrabold rounded border px-1.5 py-0.5 mb-1 ${KIND_TONE[p.contract.kind]}`}>{KIND_LABEL[p.contract.kind]}</span>}
                      <div className="font-bold text-slate-800 text-[13px]">{fmt(p.contract.start)}</div>
                      <div className="text-[11px] font-bold text-slate-400">→ {p.former ? `LEFT ${fmt(d(p.last_day))}` : p.contract.end ? fmt(p.contract.end) : "no end"}</div>
                    </td>
                    <td className="px-3 py-3 text-[12px] font-semibold text-slate-600 whitespace-nowrap">{fmt(p.updated)}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      {p.kind ? (
                        <button onClick={() => (p.kind === "ready" ? onStart && onStart(p.no) : onContinue && onContinue(p.no))} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 px-3 py-1.5 text-[13px] font-bold hover:bg-blue-100">
                          <ClipboardCheck size={14} /> {p.kind === "ready" ? "Start onboarding" : "Continue onboarding"}
                        </button>
                      ) : (<>
                      <button onClick={() => openFull(p, "view")} className="inline-flex w-8 h-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 mr-1.5" aria-label="View"><Eye size={15} /></button>
                      {!p.former && <button onClick={() => openFull(p, "edit")} className="inline-flex w-8 h-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300" aria-label="Edit"><Pencil size={14} /></button>}
                      </>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600 flex-wrap">
            <span>Showing {filtered.length ? page * PAGE + 1 : 0}–{Math.min(filtered.length, (page + 1) * PAGE)} of {filtered.length}{sel.size ? ` · ${sel.size} selected` : ""}</span>
            <div className="ml-auto flex items-center gap-2">
              <button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 bg-white text-slate-700 px-3 py-1.5 font-bold disabled:opacity-40">‹ Prev</button>
              <span className="font-semibold">{page + 1} / {pages}</span>
              <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 bg-white text-slate-700 px-3 py-1.5 font-bold disabled:opacity-40">Next ›</button>
            </div>
          </div>
        </div>
      </div>

      {open && <Drawer key={open.p.no + (open.edit ? "e" : "v")} p={open.p} edit={open.edit} onClose={() => setOpen(null)} onSave={saveEdit} sections={opts.dept} lines={opts.section} />}
      {bulk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setBulk(false)} />
          <div className="relative w-[min(420px,100%)] rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="text-lg font-extrabold text-slate-900">Bulk update section</div>
            <div className="text-sm text-slate-500">{sel.size} staff selected · demo only, saved in this browser.</div>
            <Sel label="SECTION NAME" value={bulkSection} onChange={setBulkSection} options={opts.section} all="Choose a section" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setBulk(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">Cancel</button>
              <button onClick={applyBulk} disabled={!bulkSection} className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold disabled:opacity-40">Apply</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold shadow-xl">{toast}</div>}
    </div>
  );
}
