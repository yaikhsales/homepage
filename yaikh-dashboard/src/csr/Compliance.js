// CSR · DO — Compliance (Gamini 2026-12-21; split into two workspaces 2026-12-29). A navy sidebar with an overview and five
// areas, and one working page per function with add / view / edit / delete.
//   Document Management — documents and supporting evidence (DocManagement.js)
//   Audit Management    — evidence readiness · communication · upcoming audits · results & findings (AuditWorkspace.js),
//                         on one set of audit records, see AuditFlow.js
//   Legal & Other       — Compliance Certificates · Legal Register · Ministry / Supplier · Compliance Calendar
//   Inspection          — Inspection Dashboard · Health & Safety · Environment · Technical ("Do inspection")
//   Factory Visit       — Visit Details
// Data: /api/compliance (Mongo compliance_records, seeded with simulated TEST FACTORY CO LTD records —
// generic brands / auditors / providers, fake people, certificate numbers masked). Every figure on the
// Overview is computed here from those records, so it moves as soon as a record is added, edited or deleted
// (optimistic: the page changes first, the server follows; a failed save puts it back and says so).
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ShieldCheck, ClipboardCheck, ClipboardList, Scale, Landmark, CalendarDays, Gauge, HeartPulse, Leaf, Wrench, Building2, Search,
  Plus, Eye, Pencil, Trash2, X, ChevronRight, ChevronDown, ChevronLeft, ChevronsLeft, Home, Award, AlertTriangle, CheckCircle2,
  BookOpen, RefreshCw, ListChecks, Factory, FolderOpen, Upload, TrendingUp, TrendingDown,
} from "lucide-react";
import DocManagement from "./DocManagement";
import AuditWorkspace from "./AuditWorkspace";
import { AuditForm } from "./AuditDocs";
import { RolePicker, guard } from "./domUi";
import { readiness as auditReadiness, auditFigures, auditTitle, stdName, FOLDER_ORDER, EXTRA_STDS } from "./auditReadiness";
import { AuditSchedule, AuditPlan, UpcomingAudits, openAudit, openEvidence } from "./AuditFlow";
import { AuditName } from "./auditUi";
import { translateSiteText } from "../translate/siteText";
import { useTranslation } from "../translate/TranslationContext";
import { NavCover, useScreenTop } from "../components/ScreenTop";

// ───────────────────────────── store (one load, shared by every page) ─────────────────────────────
const API = "/api/compliance";
let S = { items: [], today: "", loading: true, error: "", loaded: false, toast: "" };
const subs = new Set();
const set = (p) => { S = { ...S, ...p }; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
let inflight = null;
const load = async (force) => {
  if (inflight && !force) return inflight;
  set({ loading: true, error: "" });
  inflight = fetch(API).then((r) => r.json()).then((j) => {
    if (!j.ok) throw new Error(j.error || "unavailable");
    set({ items: j.items || [], today: j.today || "", loading: false, loaded: true });
  }).catch(() => set({ loading: false, error: "The compliance records are unavailable right now." })).finally(() => { inflight = null; });
  return inflight;
};
const toast = (msg) => { set({ toast: msg }); setTimeout(() => S.toast === msg && set({ toast: "" }), 3200); };
const call = async (method, body, url = API) => {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({ ok: false }));
  if (!j.ok) throw new Error(j.error || "save failed");
  return j;
};
const create = async (kind, fields, okMsg = "Saved") => {
  const tmp = { ...fields, kind, id: `tmp-${Date.now()}` };
  set({ items: [...S.items, tmp] });
  try { const j = await call("POST", { ...fields, kind }); set({ items: S.items.map((x) => (x.id === tmp.id ? j.item : x)) }); toast(okMsg); }
  catch { set({ items: S.items.filter((x) => x.id !== tmp.id) }); toast("Could not save — try again"); }
};
const update = async (id, fields) => {
  const before = S.items.find((x) => x.id === id);
  set({ items: S.items.map((x) => (x.id === id ? { ...x, ...fields } : x)) });
  try { const j = await call("PATCH", { ...fields, id }); set({ items: S.items.map((x) => (x.id === id ? j.item : x)) }); toast("Saved"); return true; }
  catch { set({ items: S.items.map((x) => (x.id === id ? before : x)) }); toast("Could not save — try again"); return false; }
};
const remove = async (id) => {
  const before = S.items;
  set({ items: S.items.filter((x) => x.id !== id) });
  try { await call("DELETE", null, `${API}?id=${encodeURIComponent(id)}`); toast("Deleted"); }
  catch { set({ items: before }); toast("Could not delete — try again"); }
};
// Documents and audits: create and hand back the saved record · several edits at once · a file and its record
const createRet = async (kind, fields) => {
  const j = await call("POST", { ...fields, kind });
  set({ items: [...S.items, j.item] });
  return j.item;
};
const bulk = async (ops) => {
  const before = S.items;
  const by = new Map(ops.map((o) => [o.id, o]));
  set({ items: S.items.map((x) => (by.has(x.id) ? { ...x, ...by.get(x.id) } : x)) });
  try { const j = await call("PATCH", { ops }); const got = new Map((j.items || []).map((x) => [x.id, x])); set({ items: S.items.map((x) => got.get(x.id) || x) }); return true; }
  catch { set({ items: before }); toast("Could not save — try again"); return false; }
};
const removeDoc = async (d) => {
  const mine = S.items.filter((x) => (x.kind === "doc_version" || x.kind === "evidence_review") && x.doc_id === d.id); // earlier versions and reviews go with it
  const links = S.items.filter((x) => x.kind === "audit_req" && (x.docs || []).includes(d.id)).map((x) => ({ id: x.id, docs: x.docs.filter((k) => k !== d.id) }));
  try { await call("DELETE", null, `${API}?id=${encodeURIComponent(d.id)}`); } catch { toast("Could not delete — try again"); return; }
  const gone = new Set([d.id, ...mine.map((x) => x.id)]); set({ items: S.items.filter((x) => !gone.has(x.id)) });
  if (links.length) await bulk(links);
  mine.forEach((x) => call("DELETE", null, `${API}?id=${encodeURIComponent(x.id)}`).catch(() => {}));
  [d, ...mine].filter((x) => x.file_id).forEach((x) => fetch(`/api/compliance/file?id=${encodeURIComponent(x.file_id)}`, { method: "DELETE" }).catch(() => {}));
  toast("Deleted");
};
const createMany = async (list) => {
  const j = await call("POST", { items: list });
  set({ items: [...S.items, ...(j.items || [])] });
  return j.items || [];
};
const resetAudit = async () => {
  const j = await call("POST", { action: "reset_audit_docs" });
  set({ items: j.items || S.items });
  return j;
};
const AUDIT_API = { create, update, remove, createRet, bulk, removeDoc, toast, createMany, resetAudit, reload: () => load(true) };
const useStore = () => {
  const s = useSyncExternalStore(subscribe, () => S);
  useEffect(() => { if (!S.loaded && !inflight) load(); }, []);
  return s;
};

// ───────────────────────────── dates & derived status ─────────────────────────────
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dnum = (s) => (s ? Date.parse(s + "T00:00:00Z") / 864e5 : NaN);
const days = (a, b) => Math.round(dnum(b) - dnum(a));
const fmt = (s) => { if (!s) return "—"; const [y, m, d] = s.split("-"); return `${+d} ${MON[+m - 1]} ${y}`; };
const fmtShort = (s) => { if (!s) return "—"; const [, m, d] = s.split("-"); return `${+d} ${MON[+m - 1]}`; };
const addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const FREQ_DAYS = { Weekly: 7, Monthly: 30, Quarterly: 90, "Half-yearly": 182, Yearly: 365 };
const certStatus = (r, t) => (!r.expires ? "No expiry" : days(t, r.expires) < 0 ? "Expired" : days(t, r.expires) <= 90 ? "Expiring" : "Valid");
const findOverdue = (r, t) => r.status !== "Closed" && !!r.due && days(t, r.due) < 0;
const inspOverdue = (r, t) => !!r.next && days(t, r.next) < 0;
const sameMonth = (a, b) => !!a && !!b && a.slice(0, 7) === b.slice(0, 7);

// ───────────────────────────── the figures (Overview, sidebar badges, function counts) ─────────────────────────────
const figures = (items, t) => {
  const k = (kind) => items.filter((x) => x.kind === kind);
  const ad = auditReadiness(items, t);
  const A = auditFigures(items, t, ad.sch);
  const certs = k("certificate"), legal = k("legal"), mins = k("ministry"), insp = k("inspection"), visits = k("visit");
  const expired = certs.filter((c) => certStatus(c, t) === "Expired");
  const expiring = certs.filter((c) => certStatus(c, t) === "Expiring");
  const renew60 = certs.filter((c) => c.expires && days(t, c.expires) >= 0 && days(t, c.expires) <= 60);
  const legalOpen = legal.filter((l) => l.applicability !== "Not applicable" && l.evaluation !== "Compliant");
  const doneMonth = insp.filter((i) => sameMonth(i.last, t));
  const inspLate = insp.filter((i) => inspOverdue(i, t));
  const failedMonth = doneMonth.reduce((s, i) => s + (Number(i.failed_items) || 0), 0);
  const visitsUp = visits.filter((v) => v.status === "Upcoming");
  const visitsMissing = visits.filter((v) => v.report === "Missing");
  const cat = (c) => insp.filter((i) => i.category === c);
  return {
    ...A, ad,
    certs, expired, expiring, needAction: [...expired, ...expiring], renew60, legal, legalOpen, legalGaps: legal.filter((l) => l.evaluation === "Gap"), mins,
    insp, doneMonth, inspLate, failedMonth, hs: cat("Health & Safety"), env: cat("Environment"), tech: cat("Technical"),
    visits, visitsUp, visitsMissing,
    badge: {
      docs: ad.outOfDateDocs.length + ad.uncategorised.length,
      audit: A.badge,
      legal: expired.length + legal.filter((l) => l.evaluation === "Gap").length,
      inspection: inspLate.length,
      visit: visitsMissing.length,
    },
    // what each sidebar badge counts (shown on hover)
    badgeWhy: {
      docs: [[ad.outOfDateDocs.length, "documents out of date"], [ad.uncategorised.length, "documents to classify"]],
      audit: [[A.overdue.length, "overdue audits"], [A.findLate.length, "overdue corrective actions"]],
      legal: [[expired.length, "expired certificates"], [legal.filter((l) => l.evaluation === "Gap").length, "legal gaps"]],
      inspection: [[inspLate.length, "overdue inspections"]],
      visit: [[visitsMissing.length, "visit reports missing"]],
    },
  };
};

// ───────────────────────────── field and column specs per kind ─────────────────────────────
const BUILDINGS = ["All", "Building A", "Building B", "Building C"];
// Create VIP Visit Request (Factory Visit): places, demo people per place, generic customers and their office people.
// All names and e-mails are fake demo data (@testfactory.demo / *.demo).
const VISIT_TYPES = ["Buyer visit", "Social audit", "Technical visit", "Government inspection", "VIP / management visit", "Auditor follow-up"];
const VISIT_SUBJECTS = ["Factory tour", "Pre-production meeting", "Quality review", "Capacity check", "Social compliance audit", "CAP follow-up", "New style development"];
const VISIT_LOCATIONS = ["Building A", "Building B", "Building C", "L01", "L02", "L03", "L04", "L05", "L06", "L07", "Warehouse", "Cutting", "Finishing", "Office", "Canteen"];
const P = (n) => `${n}@testfactory.demo`;
const LOCATION_PEOPLE = {
  "Building A": [P("lim.sreypov"), P("sok.dara")], "Building B": [P("heng.rathana"), P("sok.dara")], "Building C": [P("mao.vannak"), P("sok.dara")],
  L01: [P("ly.kanha"), P("line01.leader")], L02: [P("ly.kanha"), P("line02.leader")], L03: [P("ly.kanha"), P("line03.leader")],
  L04: [P("heng.rathana"), P("line04.leader")], L05: [P("heng.rathana"), P("line05.leader")], L06: [P("mao.vannak"), P("line06.leader")], L07: [P("mao.vannak"), P("line07.leader")],
  Warehouse: [P("chan.bopha"), P("ros.sophea")], Cutting: [P("phan.vichea")], Finishing: [P("seng.malis")], Office: [P("keo.kanha"), P("chea.sreymom")], Canteen: [P("chea.sreymom"), P("touch.thida")],
};
const CUSTOMERS = ["Brand A (EU)", "Brand B (US)", "Buying Office C", "Brand D (JP)", "Retailer E (UK)"];
const CUSTOMER_PEOPLE = {
  "Brand A (EU)": ["qa.lead@brand-a.demo", "merchandiser@brand-a.demo"], "Brand B (US)": ["compliance@brand-b.demo", "sourcing@brand-b.demo"],
  "Buying Office C": ["office@buying-c.demo", "qc@buying-c.demo"], "Brand D (JP)": ["technical@brand-d.demo"], "Retailer E (UK)": ["ethical.trade@retailer-e.demo"],
};
const HQ_PEOPLE = ["hq.compliance@testfactory.demo", "agent.office@testfactory.demo"];
const SPECIAL_DEFAULTS = ["Lunch for 4 guests in the canteen meeting room", "Airport pick-up and drop-off", "Show the new cutting room and fabric inspection", "Translator (Khmer–English) during the tour", "PPE and visitor badges ready at the gate"];
const OWNERS = ["Keo Kanha (GM office)", "Chea Sreymom (HR)", "Lim Sreypov (Factory)", "Ly Kanha (Production)", "Touch Thida (Safety)", "Sok Dara (Facility)", "Ros Sophea (Chemical store)", "Pich Dalin (Accounting)"];
const AUDIT_STDS = [...FOLDER_ORDER, ...Object.keys(EXTRA_STDS)];
const FIELDS = {
  program: [
    { k: "name", label: "Programme", req: true, wide: true }, { k: "std", label: "Standard", type: "select", options: AUDIT_STDS },
    { k: "owner", label: "Owner", type: "select", options: OWNERS }, { k: "frequency", label: "Audit every (months)", type: "number" },
  ],
  finding: [
    { k: "ref", label: "Ref", req: true }, { k: "audit_id", label: "Audit", type: "audit", req: true },
    { k: "finding", label: "Finding", type: "textarea", req: true, wide: true }, { k: "severity", label: "Severity", type: "select", options: ["Zero tolerance", "Major", "Minor"] },
    { k: "owner", label: "Owner", type: "select", options: OWNERS }, { k: "due", label: "Due date", type: "date", req: true },
    { k: "status", label: "Status", type: "select", options: ["Open", "In progress", "Awaiting verification", "Closed"] }, { k: "evidence", label: "Evidence / note", type: "textarea", wide: true },
  ],
  certificate: [
    { k: "name", label: "Certificate / permit", req: true, wide: true }, { k: "issuer", label: "Issuer", req: true },
    { k: "number", label: "Number (stored masked)" }, { k: "issued", label: "Issued", type: "date" }, { k: "expires", label: "Expires (blank = no expiry)", type: "date" },
    { k: "owner", label: "Owner", type: "select", options: OWNERS }, { k: "building", label: "Building", type: "select", options: BUILDINGS },
  ],
  legal: [
    { k: "requirement", label: "Requirement", req: true, wide: true, type: "textarea" }, { k: "law", label: "Law / regulation", wide: true },
    { k: "area", label: "Area", type: "select", options: ["Labour", "NSSF", "Fire safety", "Environment", "Health", "Tax", "Technical"] },
    { k: "applicability", label: "Applicability", type: "select", options: ["Applicable", "Not applicable"] },
    { k: "evaluation", label: "Evaluation", type: "select", options: ["Compliant", "Gap", "Not evaluated"] }, { k: "last_evaluated", label: "Last evaluated", type: "date" },
    { k: "owner", label: "Owner", type: "select", options: OWNERS }, { k: "gap", label: "Gap / action", type: "textarea", wide: true },
  ],
  ministry: [
    { k: "name", label: "Name", req: true, wide: true }, { k: "type", label: "Type", type: "select", options: ["Ministry", "Authority", "Laboratory", "Service provider"] },
    { k: "role", label: "Role" }, { k: "contact", label: "Contact person / desk" }, { k: "phone", label: "Phone" }, { k: "email", label: "Email" },
    { k: "services", label: "Services", wide: true },
  ],
  inspection: [
    { k: "name", label: "Inspection plan", req: true, wide: true }, { k: "category", label: "Category", type: "select", options: ["Health & Safety", "Environment", "Technical"] },
    { k: "area", label: "Building", type: "select", options: BUILDINGS }, { k: "frequency", label: "Frequency", type: "select", options: Object.keys(FREQ_DAYS) },
    { k: "last", label: "Last done", type: "date" }, { k: "next", label: "Next due", type: "date", req: true },
    { k: "result", label: "Last result", type: "select", options: ["", "Pass", "Fail"] }, { k: "failed_items", label: "Failed items", type: "number" },
    { k: "inspector", label: "Inspector" }, { k: "checklist", label: "Checklist items (one per line)", type: "list", wide: true },
  ],
  visit: [
    { k: "visitor_org", label: "Visitor / organisation", req: true }, { k: "type", label: "Visit type", type: "select", options: ["Buyer", "Government", "Auditor", "Other", ...VISIT_TYPES] },
    { k: "purpose", label: "Purpose", wide: true, req: true }, { k: "host", label: "Host", type: "select", options: OWNERS }, { k: "date", label: "Date", type: "date", req: true },
    { k: "time", label: "Visiting Time", type: "time" }, { k: "end_date", label: "End Date", type: "date" },
    { k: "rehearsal_date", label: "Rehearsal Date", type: "date" }, { k: "rehearsal_time", label: "Rehearsal Time", type: "time" },
    { k: "status", label: "Status", type: "select", options: ["Upcoming", "Done", "Cancelled"] }, { k: "report", label: "Visit report", type: "select", options: ["Not needed", "Missing", "Uploaded"] },
    { k: "locations", label: "Visit Location (one per line)", type: "list" }, { k: "participants", label: "Requested Factory Participants (one per line)", type: "list" },
    { k: "office_participants", label: "Office Participants (one per line)", type: "list" }, { k: "buyer_names", label: "Buyer's Name and Title", type: "textarea" },
    { k: "special_request", label: "Special Request", type: "textarea", wide: true },
  ],
  event: [
    { k: "title", label: "Reminder", req: true, wide: true }, { k: "date", label: "Date", type: "date", req: true },
    { k: "category", label: "Category", type: "select", options: ["Renewal", "Drill", "Labour", "Environment", "Other"] }, { k: "note", label: "Note", type: "textarea", wide: true },
  ],
};
const DEFAULTS = (t) => ({
  program: { std: "BSCI", frequency: 12, owner: OWNERS[0] },
  finding: { severity: "Minor", status: "Open", owner: OWNERS[1], due: addDays(t, 30) },
  certificate: { building: "All", owner: OWNERS[0], issued: t, expires: addDays(t, 365) },
  legal: { area: "Labour", applicability: "Applicable", evaluation: "Not evaluated", owner: OWNERS[1] },
  ministry: { type: "Ministry" },
  inspection: { category: "Health & Safety", area: "All", frequency: "Monthly", next: addDays(t, 30), checklist: [] },
  visit: { type: "Buyer", status: "Upcoming", report: "Not needed", host: OWNERS[0], date: addDays(t, 14) },
  event: { category: "Renewal", date: addDays(t, 7) },
});

// ───────────────────────────── small UI bits ─────────────────────────────
const TONE = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200", red: "bg-rose-50 text-rose-700 border-rose-200", amber: "bg-amber-50 text-amber-700 border-amber-200",
  sky: "bg-sky-50 text-sky-700 border-sky-200", violet: "bg-violet-50 text-violet-700 border-violet-200", grey: "bg-slate-100 text-slate-600 border-slate-200",
};
const toneOf = (s) => {
  const x = String(s || "").toLowerCase();
  if (/^(pass|valid|compliant|closed|completed|done|uploaded|applicable)$/.test(x)) return "green";
  if (/^(fail|expired|gap|overdue|missing|zero tolerance|open)$/.test(x)) return "red";
  if (/^(expiring|conditional|major|in progress|awaiting verification|confirmed|not evaluated)$/.test(x)) return "amber";
  if (/^(planned|upcoming|minor|no expiry)$/.test(x)) return "sky";
  return "grey";
};
const Pill = ({ s, tone }) => (s ? <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE[tone || toneOf(s)]}`}>{s}</span> : <span className="text-slate-300">—</span>);
const Dot = ({ tone }) => <span className={`inline-block h-1.5 w-1.5 rounded-full ${tone === "red" ? "bg-rose-500" : tone === "amber" ? "bg-amber-500" : "bg-emerald-500"}`} />;
const Btn = ({ children, onClick, kind = "ghost", title, disabled }) => (
  <button title={title} disabled={disabled} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold transition disabled:opacity-50 ${kind === "primary" ? "bg-emerald-600 text-white hover:bg-emerald-700" : kind === "danger" ? "bg-rose-600 text-white hover:bg-rose-700" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{children}</button>
);
const IconBtn = ({ Icon, onClick, title, tone }) => (
  <button title={title} aria-label={title} onClick={onClick} className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 ${tone === "red" ? "text-rose-600" : tone === "indigo" ? "text-emerald-600" : "text-slate-500"}`}><Icon size={14} /></button>
);

const Modal = ({ title, onClose, children, foot, wide }) => (
  <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 pt-20" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className={`w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl bg-white text-slate-900 shadow-2xl`}>
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3"><h3 className="text-[16px] font-black">{title}</h3><button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>
      <div className="px-5 py-4">{children}</div>
      {foot && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">{foot}</div>}
    </div>
  </div>
);

const Field = ({ f, value, onChange, ro }) => {
  const cls = "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-emerald-400 focus:outline-none disabled:bg-slate-50 disabled:text-slate-700";
  let input;
  if (ro) {
    const v = f.type === "audit" ? (() => { const a = S.items.find((x) => x.id === value); return a ? `${fmt(a.date)} · ${auditTitle(a)}` : "—"; })() : f.type === "date" ? fmt(value) : f.type === "list" ? (value || []).join(" · ") : value === "" || value === undefined || value === null ? "—" : String(value);
    input = <div className="min-h-[34px] rounded-lg bg-slate-50 px-2.5 py-1.5 text-[13px] text-slate-800 whitespace-pre-wrap">{v || "—"}</div>;
  } else if (f.type === "audit") {
    const list = S.items.filter((x) => x.kind === "audit_sched").sort((a, b) => String(b.date).localeCompare(String(a.date)));
    input = <select className={cls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}><option value="">Choose…</option>{list.map((a) => <option key={a.id} value={a.id}>{`${fmt(a.date)} · ${auditTitle(a)}`}</option>)}</select>;
  } else if (f.type === "select") {
    const opts = f.options;
    input = <select className={cls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>{(opts || []).map((o) => <option key={o} value={o}>{o || "—"}</option>)}{value && !(opts || []).includes(value) && <option value={value}>{value}</option>}</select>;
  } else if (f.type === "textarea") input = <textarea rows={2} className={cls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  else if (f.type === "list") input = <textarea rows={3} className={cls} value={(value || []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />;
  else input = <input type={f.type === "date" ? "date" : f.type === "time" ? "time" : f.type === "number" ? "number" : "text"} className={cls} value={value ?? ""} onChange={(e) => onChange(f.type === "number" ? e.target.value : e.target.value)} />;
  return (
    <label className={`block ${f.wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{f.label}{f.req && !ro ? " *" : ""}</span>
      {input}
    </label>
  );
};

// Add / view / edit one record
const RecordForm = ({ kind, rec, mode, onClose, onMode, extraFoot }) => {
  const { today } = S;
  const [v, setV] = useState(() => (rec ? { ...rec } : { ...(DEFAULTS(today)[kind] || {}) }));
  const [err, setErr] = useState("");
  const ro = mode === "view";
  const fields = FIELDS[kind];
  const save = () => {
    const miss = fields.find((f) => f.req && !String(v[f.k] ?? "").trim());
    if (miss) { setErr(`Fill in: ${miss.label}`); return; }
    const out = {};
    fields.forEach((f) => { out[f.k] = f.type === "list" ? (v[f.k] || []).map((x) => x.trim()).filter(Boolean) : f.type === "number" ? Number(v[f.k] || 0) : v[f.k] ?? ""; });
    if (rec) update(rec.id, out); else create(kind, out);
    onClose();
  };
  const title = `${mode === "add" ? "Add" : mode === "edit" ? "Edit" : "View"} · ${KIND_LABEL[kind]}`;
  return (
    <Modal title={title} onClose={onClose} wide foot={ro ? <>{extraFoot}<Btn onClick={onClose}>Close</Btn><Btn kind="primary" onClick={() => onMode("edit")}><Pencil size={14} />Edit</Btn></> : <><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}>Save</Btn></>}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => <Field key={f.k} f={f} ro={ro} value={v[f.k]} onChange={(x) => setV((o) => ({ ...o, [f.k]: x }))} />)}
      </div>
      {err && <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{err}</div>}
    </Modal>
  );
};
const KIND_LABEL = { program: "Audit programme", finding: "Finding / CAP", certificate: "Certificate", legal: "Legal requirement", ministry: "Ministry / supplier", inspection: "Inspection plan", visit: "Factory visit", event: "Calendar reminder" };

const ConfirmDelete = ({ rec, kind, onClose }) => (
  <Modal title="Delete this record?" onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="danger" onClick={() => { remove(rec.id); onClose(); }}><Trash2 size={14} />Delete</Btn></>}>
    <p className="text-[14px] text-slate-700"><b>{KIND_LABEL[kind]}</b>: {rec.title || rec.name || rec.requirement || rec.finding || rec.visitor_org || rec.ref}</p>
    <p className="mt-1 text-[12px] text-slate-500">It is removed from the list and from every figure on the overview.</p>
  </Modal>
);

// ───────────────────────────── generic CRUD table ─────────────────────────────
const CrudTable = ({ kind, rows, cols, title, sub, chips, chip, setChip, extraActions, addLabel, onAdd }) => {
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null); // {mode, rec}
  const [del, setDel] = useState(null);
  const s = q.trim().toLowerCase();
  const shown = rows.filter((r) => !s || Object.values(r).some((x) => String(Array.isArray(x) ? x.join(" ") : x ?? "").toLowerCase().includes(s)));
  return (
    <section className="rounded-2xl bg-white text-slate-900 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
        <div className="mr-auto min-w-0">
          <div className="flex items-baseline gap-2"><h2 className="text-[16px] font-black">{title}</h2><span className="rounded-full bg-slate-100 px-2 text-[12px] font-bold text-slate-600 tabular-nums">{shown.length}</span></div>
          {sub && <div className="text-[12px] text-slate-500">{sub}</div>}
        </div>
        {chips && <div className="flex flex-wrap gap-1.5">{chips.map(([k, l, n, tone]) => (
          <button key={k} onClick={() => setChip(chip === k ? "" : k)} className={`rounded-full border px-2.5 py-1 text-[12px] font-bold ${TONE[tone || "grey"]} ${chip === k ? "ring-2 ring-emerald-400" : ""}`}><span>{l}</span> <span className="tabular-nums opacity-80">{n}</span></button>
        ))}</div>}
        <label className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-48 rounded-lg border border-slate-200 py-1.5 pl-8 pr-2 text-[13px] focus:border-emerald-400 focus:outline-none" /></label>
        <Btn kind="primary" onClick={() => (onAdd ? onAdd() : setModal({ mode: "add" }))}><Plus size={14} />{addLabel || "Add"}</Btn>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">{cols.map((c) => <th key={c.k} className="whitespace-nowrap px-3 py-2 font-bold">{c.label}</th>)}<th className="px-3 py-2 text-right font-bold">Actions</th></tr></thead>
          <tbody>
            {S.loading && !S.loaded ? <tr><td colSpan={cols.length + 1} className="px-3 py-6 text-slate-400">Loading…</td></tr>
              : !shown.length ? <tr><td colSpan={cols.length + 1} className="px-3 py-6 text-slate-400">No records match.</td></tr>
              : shown.map((r) => (
                <tr key={r.id} className={`border-t border-slate-100 hover:bg-emerald-50/40 ${String(r.id).startsWith("tmp-") ? "opacity-60" : ""}`}>
                  {cols.map((c) => <td key={c.k} className={`px-3 py-2 align-top ${c.cls || ""}`}>{c.render ? c.render(r) : r[c.k] === "" || r[c.k] === undefined ? <span className="text-slate-300">—</span> : String(r[c.k])}</td>)}
                  <td className="px-3 py-2 align-top"><div className="flex justify-end gap-1">
                    {extraActions && extraActions(r)}
                    <IconBtn Icon={Eye} title="View" onClick={() => setModal({ mode: "view", rec: r })} />
                    <IconBtn Icon={Pencil} title="Edit" tone="indigo" onClick={() => setModal({ mode: "edit", rec: r })} />
                    <IconBtn Icon={Trash2} title="Delete" tone="red" onClick={() => setDel(r)} />
                  </div></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {modal && <RecordForm key={modal.mode + (modal.rec?.id || "")} kind={kind} rec={modal.rec} mode={modal.mode} onMode={(m) => setModal({ ...modal, mode: m })} onClose={() => setModal(null)} />}
      {del && <ConfirmDelete rec={del} kind={kind} onClose={() => setDel(null)} />}
    </section>
  );
};

// ───────────────────────────── the 11 functions ─────────────────────────────
// Audit Schedule and Audit Program: AuditFlow.js. Under the audits, Audit Program keeps the full findings / CAP list and the programmes.
const Schedule = ({ R, t }) => {
  const [sp, setSp] = useSearchParams(); const blocks = sp.get("view") === "blocks";
  const pick = (b) => { const n = new URLSearchParams(sp); if (b) n.set("view", "blocks"); else n.delete("view"); setSp(n, { replace: true }); };
  return (
    <div className="space-y-3">
      <div className="flex w-fit max-w-full overflow-x-auto rounded-xl bg-slate-200/70 p-1">{[[false, "Calendar and list"], [true, "Missing documents per audit"]].map(([k, l]) => <button key={l} type="button" aria-pressed={blocks === k} onClick={() => pick(k)} className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-bold ${blocks === k ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>)}</div>
      {blocks ? <UpcomingAudits R={R} onOpen={(r) => openEvidence(r.std, r.id)} /> : <AuditSchedule R={R} t={t} api={AUDIT_API} />}
    </div>
  );
};
const AuditProgram = ({ items, t, F }) => {
  const [sp, setSp] = useSearchParams();
  const view = ["findings", "programmes"].includes(sp.get("view")) ? sp.get("view") : "audits";
  const setView = (k) => { const n = new URLSearchParams(sp); if (k === "audits") n.delete("view"); else n.set("view", k); setSp(n, { replace: true }); };
  const [chip, setChip] = useState("");
  const [fchip, setFchip] = useState("");
  const { progs, finds } = F;
  const auditOf = (f) => F.audits.find((a) => a.id === f.audit_id);
  const fst = (f) => (findOverdue(f, t) ? "Overdue" : f.status);
  const fn = (k) => finds.filter((f) => fst(f) === k).length;
  return (
    <div className="space-y-3">
      <div className="flex max-w-full overflow-x-auto rounded-xl bg-slate-200/70 p-1 sm:w-fit">
        {[["audits", "Audits", F.active.length], ["findings", "Findings & CAP", F.openF.length], ["programmes", "Programmes", progs.length]].map(([k, l, n]) => <button key={k} onClick={() => setView(k)} className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-bold ${view === k ? "bg-white text-slate-900 shadow" : "text-slate-600 hover:text-slate-900"}`}><span>{l}</span> <span className="tabular-nums opacity-70">{n}</span></button>)}
      </div>
      {view === "audits" && <AuditPlan R={F.ad} items={items} t={t} api={AUDIT_API} />}
      {view === "programmes" && <CrudTable kind="program" title="Programmes" sub="One line per standard — the last and next audit come from Audit Schedule" addLabel="Add programme"
        chips={[["late", "Overdue audit", F.progLate.length, "red"], ["ok", "On schedule", progs.length - F.progLate.length, "green"]]} chip={chip} setChip={setChip}
        rows={progs.filter((p) => !chip || (chip === "late" ? p.late.length : !p.late.length))}
        cols={[
          { k: "name", label: "Programme", render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-slate-500">{r.owner}</div></div> },
          { k: "std", label: "Standard", render: (r) => <Pill s={stdName(r.std)} tone="violet" /> },
          { k: "frequency", label: "Every", render: (r) => <span className="tabular-nums">{r.frequency} mo</span> },
          { k: "last", label: "Last audit", render: (r) => (r.last ? <button onClick={() => openAudit(r.last)} className="whitespace-nowrap tabular-nums hover:underline">{fmt(r.last.date)}</button> : <span className="text-slate-300">—</span>) },
          { k: "next", label: "Next audit", render: (r) => (r.next ? <button onClick={() => openAudit(r.next)} className={`whitespace-nowrap font-bold tabular-nums hover:underline ${r.late.length ? "text-rose-600" : ""}`}>{fmt(r.next.date)}</button> : <span className="text-slate-300">—</span>) },
          { k: "score", label: "Last score" },
          { k: "openCap", label: "Open CAP", render: (r) => <span className={`font-bold tabular-nums ${r.openCap ? "text-amber-600" : "text-slate-400"}`}>{r.openCap}</span> },
          { k: "flag", label: "Status", render: (r) => <Pill s={r.late.length ? "Overdue" : "On schedule"} tone={r.late.length ? "red" : "green"} /> },
        ]} />}
      {view === "findings" && <CrudTable kind="finding" title="Findings & corrective actions (CAP)" sub="open → in progress → awaiting verification → closed" addLabel="Add finding"
        chips={[["Open", "Open", fn("Open"), "red"], ["In progress", "In progress", fn("In progress"), "amber"], ["Awaiting verification", "Awaiting verification", fn("Awaiting verification"), "violet"], ["Overdue", "Overdue", fn("Overdue"), "red"], ["Closed", "Closed", fn("Closed"), "green"]]}
        chip={fchip} setChip={setFchip}
        rows={finds.filter((f) => !fchip || fst(f) === fchip)}
        extraActions={(r) => r.status !== "Closed" ? <IconBtn Icon={ChevronRight} title="Move to the next step" tone="indigo" onClick={() => update(r.id, { status: NEXT_STEP[r.status] || "Closed" })} /> : null}
        cols={[
          { k: "ref", label: "Ref", render: (r) => <span className="font-bold">{r.ref}</span> },
          { k: "finding", label: "Finding", render: (r) => { const a = auditOf(r); return <div className="max-w-[28rem]"><div className="font-semibold">{r.finding}</div>{a ? <button onClick={() => openAudit(a)} className="text-left text-[11px] text-emerald-700 hover:underline"><AuditName r={a} /> · {fmt(a.date)}</button> : <div className="text-[11px] text-slate-400">No audit linked</div>}</div>; } },
          { k: "severity", label: "Severity", render: (r) => <Pill s={r.severity} /> }, { k: "owner", label: "Owner" },
          { k: "due", label: "Due", render: (r) => <span className={`whitespace-nowrap tabular-nums ${findOverdue(r, t) ? "font-bold text-rose-600" : ""}`}>{fmt(r.due)}</span> },
          { k: "status", label: "Status", render: (r) => <Pill s={fst(r)} /> },
          { k: "evidence", label: "Evidence", render: (r) => <span className="text-[12px] text-slate-600">{r.evidence || "—"}</span> },
        ]} />}
    </div>
  );
};
const NEXT_STEP = { Open: "In progress", "In progress": "Awaiting verification", "Awaiting verification": "Closed" };

const RenewModal = ({ rec, t, onClose }) => {
  const [issued, setIssued] = useState(t);
  const [expires, setExpires] = useState(addDays(t, 365));
  return (
    <Modal title="Renew certificate" onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { update(rec.id, { issued, expires }); onClose(); }}><RefreshCw size={14} />Save renewal</Btn></>}>
      <div className="mb-3 text-[14px] font-bold">{rec.name}</div>
      <div className="grid grid-cols-2 gap-3">
        <Field f={{ k: "issued", label: "New issue date", type: "date" }} value={issued} onChange={setIssued} />
        <Field f={{ k: "expires", label: "New expiry date", type: "date" }} value={expires} onChange={setExpires} />
      </div>
    </Modal>
  );
};
const Certificates = ({ items, t }) => {
  const [chip, setChip] = useState("");
  const [renew, setRenew] = useState(null);
  const rows = items.filter((x) => x.kind === "certificate").sort((a, b) => (a.expires || "9999").localeCompare(b.expires || "9999"));
  const n = (k) => rows.filter((r) => certStatus(r, t) === k).length;
  return (
    <>
      <CrudTable kind="certificate" title="Compliance Certificates" sub="Licences, permits and test reports — status from the expiry date (expiring = within 90 days)" addLabel="Add certificate"
        chips={[["Expired", "Expired", n("Expired"), "red"], ["Expiring", "Expiring ≤ 90 days", n("Expiring"), "amber"], ["Valid", "Valid", n("Valid"), "green"], ["No expiry", "No expiry", n("No expiry"), "sky"]]}
        chip={chip} setChip={setChip} rows={rows.filter((r) => !chip || certStatus(r, t) === chip)}
        extraActions={(r) => (r.expires && certStatus(r, t) !== "Valid" ? <IconBtn Icon={RefreshCw} title="Renew" tone="indigo" onClick={() => setRenew(r)} /> : null)}
        cols={[
          { k: "name", label: "Certificate / permit", render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-slate-500">{r.building} · {r.owner}</div></div> },
          { k: "issuer", label: "Issuer", render: (r) => <span className="text-[12px]">{r.issuer}</span> },
          { k: "number", label: "Number", render: (r) => <span className="font-mono text-[12px] text-slate-600">{r.number || "—"}</span> },
          { k: "issued", label: "Issued", render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt(r.issued)}</span> },
          { k: "expires", label: "Expires", render: (r) => <span className="whitespace-nowrap tabular-nums">{r.expires ? fmt(r.expires) : "—"}</span> },
          { k: "days", label: "Days", render: (r) => (r.expires ? <span className={`whitespace-nowrap font-bold tabular-nums ${days(t, r.expires) < 0 ? "text-rose-600" : days(t, r.expires) <= 90 ? "text-amber-600" : "text-emerald-600"}`}>{days(t, r.expires) < 0 ? `${-days(t, r.expires)} d ago` : `in ${days(t, r.expires)} d`}</span> : <span className="text-slate-300">—</span>) },
          { k: "status", label: "Status", render: (r) => <Pill s={certStatus(r, t)} /> },
        ]} />
      {renew && <RenewModal rec={renew} t={t} onClose={() => setRenew(null)} />}
    </>
  );
};

const LegalRegister = ({ items }) => {
  const [chip, setChip] = useState("");
  const rows = items.filter((x) => x.kind === "legal");
  const n = (k) => rows.filter((r) => r.evaluation === k).length;
  return <CrudTable kind="legal" title="Legal Register" sub="Legal and other requirements that apply to the factory, with the latest evaluation" addLabel="Add requirement"
    chips={[["Gap", "Gap", n("Gap"), "red"], ["Not evaluated", "Not evaluated", n("Not evaluated"), "amber"], ["Compliant", "Compliant", n("Compliant"), "green"]]} chip={chip} setChip={setChip}
    rows={rows.filter((r) => !chip || r.evaluation === chip)}
    cols={[
      { k: "requirement", label: "Requirement", render: (r) => <div className="max-w-[26rem]"><div className="font-bold">{r.requirement}</div><div className="text-[11px] text-slate-500">{r.law}</div></div> },
      { k: "area", label: "Area", render: (r) => <Pill s={r.area} tone="violet" /> }, { k: "applicability", label: "Applies", render: (r) => <Pill s={r.applicability} tone={r.applicability === "Applicable" ? "sky" : "grey"} /> },
      { k: "evaluation", label: "Evaluation", render: (r) => <Pill s={r.evaluation} /> }, { k: "last_evaluated", label: "Last evaluated", render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt(r.last_evaluated)}</span> },
      { k: "gap", label: "Gap / action", render: (r) => <span className="text-[12px] text-slate-600">{r.gap || "—"}</span> }, { k: "owner", label: "Owner" },
    ]} />;
};

const MinistrySupplier = ({ items }) => {
  const [chip, setChip] = useState("");
  const rows = items.filter((x) => x.kind === "ministry");
  const types = ["Ministry", "Authority", "Laboratory", "Service provider"];
  return <CrudTable kind="ministry" title="Ministry / Supplier" sub="Authorities and service providers the factory deals with for compliance" addLabel="Add contact"
    chips={types.map((k) => [k, k, rows.filter((r) => r.type === k).length, k === "Service provider" ? "violet" : k === "Laboratory" ? "sky" : "amber"])} chip={chip} setChip={setChip}
    rows={rows.filter((r) => !chip || r.type === chip)}
    cols={[
      { k: "name", label: "Name", render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-slate-500">{r.role}</div></div> },
      { k: "type", label: "Type", render: (r) => <Pill s={r.type} tone="violet" /> }, { k: "contact", label: "Contact" },
      { k: "phone", label: "Phone", render: (r) => <span className="whitespace-nowrap tabular-nums">{r.phone || "—"}</span> }, { k: "email", label: "Email", render: (r) => <span className="text-[12px]">{r.email || "—"}</span> },
      { k: "services", label: "Services", render: (r) => <span className="text-[12px] text-slate-600">{r.services || "—"}</span> },
    ]} />;
};

// Do an inspection: tick pass / fail per checklist item → last = today, next = today + frequency, result, failed items
const DoInspection = ({ rec, t, onClose }) => {
  const list = (rec.checklist && rec.checklist.length ? rec.checklist : ["General condition"]);
  const [res, setRes] = useState(() => Object.fromEntries(list.map((x) => [x, "pass"])));
  const [by, setBy] = useState(rec.inspector || "");
  const failed = Object.values(res).filter((x) => x === "fail").length;
  const save = () => { update(rec.id, { last: t, next: addDays(t, FREQ_DAYS[rec.frequency] || 30), result: failed ? "Fail" : "Pass", failed_items: failed, inspector: by }); onClose(); };
  return (
    <Modal title="Do inspection" onClose={onClose} foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}><CheckCircle2 size={14} />Submit inspection</Btn></>}>
      <div className="mb-1 text-[14px] font-black">{rec.name}</div>
      <div className="mb-3 text-[12px] text-slate-500">{rec.category} · {rec.area} · {rec.frequency} · {fmt(t)}</div>
      <div className="space-y-1.5">
        {list.map((x) => (
          <div key={x} className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-1.5">
            <span className="flex-1 text-[13px]">{x}</span>
            {["pass", "fail"].map((k) => <button key={k} onClick={() => setRes((o) => ({ ...o, [x]: k }))} className={`rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${res[x] === k ? (k === "pass" ? TONE.green : TONE.red) : "border-slate-200 text-slate-400"}`}>{k === "pass" ? "Pass" : "Fail"}</button>)}
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field f={{ k: "inspector", label: "Inspector" }} value={by} onChange={setBy} />
        <div className="flex items-end"><span className={`rounded-lg px-3 py-2 text-[13px] font-bold ${failed ? TONE.red : TONE.green}`}>{failed ? `${failed} failed item${failed > 1 ? "s" : ""}` : "All items pass"}</span></div>
      </div>
    </Modal>
  );
};
const Inspections = ({ items, t, category, title, sub }) => {
  const [chip, setChip] = useState("");
  const [doing, setDoing] = useState(null);
  const all = items.filter((x) => x.kind === "inspection" && (!category || x.category === category)).sort((a, b) => (a.next || "").localeCompare(b.next || ""));
  const st = (r) => (inspOverdue(r, t) ? "Overdue" : r.next && days(t, r.next) <= 7 ? "Due soon" : "On schedule");
  const n = (k) => all.filter((r) => st(r) === k).length;
  return (
    <>
      {!category && (
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {[["Health & Safety", HeartPulse, "health-safety"], ["Environment", Leaf, "environment"], ["Technical", Wrench, "technical"]].map(([c, I, slug]) => {
            const list = items.filter((x) => x.kind === "inspection" && x.category === c);
            return (
              <a key={c} href={`#${slug}`} onClick={(e) => { e.preventDefault(); window.__compNav && window.__compNav(slug); }} className="block rounded-2xl bg-white p-4 text-slate-900 shadow-sm hover:shadow-md">
                <div className="mb-2 flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><I size={18} /></span><span className="font-black">{c}</span><ChevronRight size={16} className="ml-auto text-slate-400" /></div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div><div className="text-xl font-black tabular-nums">{list.length}</div><div className="text-[11px] text-slate-500">plans</div></div>
                  <div><div className="text-xl font-black tabular-nums text-emerald-600">{list.filter((x) => sameMonth(x.last, t)).length}</div><div className="text-[11px] text-slate-500">done this month</div></div>
                  <div><div className={`text-xl font-black tabular-nums ${list.filter((x) => inspOverdue(x, t)).length ? "text-rose-600" : "text-slate-400"}`}>{list.filter((x) => inspOverdue(x, t)).length}</div><div className="text-[11px] text-slate-500">overdue</div></div>
                </div>
              </a>
            );
          })}
        </div>
      )}
      <CrudTable kind="inspection" title={title} sub={sub} addLabel="Add inspection plan"
        chips={[["Overdue", "Overdue", n("Overdue"), "red"], ["Due soon", "Due in 7 days", n("Due soon"), "amber"], ["On schedule", "On schedule", n("On schedule"), "green"]]} chip={chip} setChip={setChip}
        rows={all.filter((r) => !chip || st(r) === chip)}
        extraActions={(r) => <button onClick={() => setDoing(r)} className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2 text-[12px] font-bold text-white hover:bg-emerald-700"><ListChecks size={13} />Do inspection</button>}
        cols={[
          { k: "name", label: "Inspection plan", render: (r) => <div><div className="font-bold">{r.name}</div><div className="text-[11px] text-slate-500">{(r.checklist || []).length} checklist items · {r.inspector || "—"}</div></div> },
          ...(category ? [] : [{ k: "category", label: "Category", render: (r) => <Pill s={r.category} tone="violet" /> }]),
          { k: "area", label: "Building", cls: "whitespace-nowrap" }, { k: "frequency", label: "Frequency" },
          { k: "last", label: "Last done", render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt(r.last)}</span> },
          { k: "next", label: "Next due", render: (r) => <span className={`whitespace-nowrap font-bold tabular-nums ${inspOverdue(r, t) ? "text-rose-600" : ""}`}>{fmt(r.next)}</span> },
          { k: "result", label: "Result", render: (r) => <Pill s={r.result} /> },
          { k: "failed_items", label: "Failed", render: (r) => <span className={`font-bold tabular-nums ${Number(r.failed_items) ? "text-rose-600" : "text-slate-400"}`}>{Number(r.failed_items) || 0}</span> },
          { k: "st", label: "Status", render: (r) => <Pill s={st(r)} tone={st(r) === "Overdue" ? "red" : st(r) === "Due soon" ? "amber" : "green"} /> },
        ]} />
      {doing && <DoInspection rec={doing} t={t} onClose={() => setDoing(null)} />}
    </>
  );
};

const VisitDetails = ({ items, t }) => {
  const [chip, setChip] = useState("");
  const [req, setReq] = useState(false);
  const rows = items.filter((x) => x.kind === "visit").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return <>{req && <VipVisitRequest t={t} items={items} onClose={() => setReq(false)} />}<CrudTable kind="visit" onAdd={() => setReq(true)} title="Visit Details" sub="Buyer, government and auditor visits — the report is flagged when it is missing" addLabel="Add visit"
    chips={[["Upcoming", "Upcoming", rows.filter((r) => r.status === "Upcoming").length, "sky"], ["Missing", "Report missing", rows.filter((r) => r.report === "Missing").length, "red"], ["Done", "Done", rows.filter((r) => r.status === "Done").length, "green"]]}
    chip={chip} setChip={setChip} rows={rows.filter((r) => !chip || (chip === "Missing" ? r.report === "Missing" : r.status === chip))}
    extraActions={(r) => (r.report === "Missing" ? <IconBtn Icon={ClipboardCheck} title="Mark report uploaded" tone="indigo" onClick={() => update(r.id, { report: "Uploaded" })} /> : null)}
    cols={[
      { k: "date", label: "Date", render: (r) => <div className="whitespace-nowrap"><div className="font-semibold tabular-nums">{fmt(r.date)}{r.end_date && r.end_date !== r.date ? <span> – {fmtShort(r.end_date)}</span> : null}</div>{r.time && <div className="text-[11px] text-slate-500 tabular-nums">{r.time}{r.rehearsal_date ? <> · <span>Rehearsal</span> {fmtShort(r.rehearsal_date)} {r.rehearsal_time}</> : null}</div>}</div> },
      { k: "visitor_org", label: "Visitor", render: (r) => <div><div className="font-bold">{r.visitor_org}</div><div className="text-[11px] text-slate-500">{r.purpose}</div>{Array.isArray(r.locations) && r.locations.length ? <div className="mt-0.5 text-[11px] text-slate-400">{r.locations.join(" · ")}</div> : null}</div> },
      { k: "type", label: "Type", render: (r) => <Pill s={r.type} tone="violet" /> }, { k: "host", label: "Host" },
      { k: "status", label: "Status", render: (r) => <Pill s={r.status} /> }, { k: "report", label: "Report", render: (r) => <Pill s={r.report} tone={r.report === "Not needed" ? "grey" : undefined} /> },
    ]} /></>;
};

// ── Create VIP Visit Request (the "Add visit" action) ──
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ReqLabel = ({ children, req }) => <span className="mb-1 block text-[12px] font-bold text-slate-700">{children}{req && <span className="text-rose-600">*</span>}</span>;
const inCls = "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-emerald-400 focus:outline-none";
// One value: type or pick from the list
const ComboOne = ({ id, value, onChange, options, placeholder }) => (
  <><input list={id} className={inCls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /><datalist id={id}>{options.map((o) => <option key={o} value={o} />)}</datalist></>
);
// Several values as chips: type (Enter adds) or pick from the list; email=true checks the address
const Chips = ({ values, onChange, options = [], email, placeholder, id }) => {
  const [q, setQ] = useState("");
  const [bad, setBad] = useState("");
  const add = (raw) => {
    const v = String(raw || "").trim().replace(/[,;]$/, "");
    if (!v) return;
    if (email && !EMAIL_RE.test(v)) { setBad(v); return; }
    if (!email) { const hit = options.find((o) => o.toLowerCase() === v.toLowerCase()); if (!hit) { setBad(v); return; } if (!values.includes(hit)) onChange([...values, hit]); }
    else if (!values.includes(v.toLowerCase())) onChange([...values, v.toLowerCase()]);
    setQ(""); setBad("");
  };
  const left = options.filter((o) => !values.includes(o) && (!q || o.toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <div className="flex min-h-[38px] flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 focus-within:border-emerald-400">
        {values.map((v) => <span key={v} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-semibold text-emerald-700">{v}<button type="button" aria-label="Remove" onClick={() => onChange(values.filter((x) => x !== v))} className="text-emerald-400 hover:text-rose-600"><X size={12} /></button></span>)}
        <input list={id} value={q} placeholder={values.length ? "" : placeholder} onChange={(e) => { const v = e.target.value; if (!email && options.includes(v)) { add(v); return; } setQ(v); setBad(""); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === "," || e.key === ";") { e.preventDefault(); add(q); } else if (e.key === "Backspace" && !q && values.length) onChange(values.slice(0, -1)); }}
          onBlur={() => q && add(q)} className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-0.5 text-[13px] text-slate-900 focus:outline-none" />
        {!email && <datalist id={id}>{left.map((o) => <option key={o} value={o} />)}</datalist>}
      </div>
      {bad && <div className="mt-1 text-[11px] font-semibold text-rose-600">{email ? <><span>Not a valid e-mail</span>: {bad}</> : <><span>Pick from the list</span>: {bad}</>}</div>}
    </div>
  );
};
const Suggest = ({ title, list, values, onAdd }) => {
  const left = list.filter((x) => !values.includes(x));
  if (!left.length) return null;
  return (
    <div className="mt-1.5"><div className="text-[11px] font-bold text-slate-500">{title}</div>
      <div className="mt-1 flex flex-wrap gap-1">{left.map((x) => <button type="button" key={x} onClick={() => onAdd(x)} className="rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[11px] text-slate-600 hover:border-emerald-400 hover:text-emerald-700">+ {x}</button>)}</div>
    </div>
  );
};
const hourBefore = (d, tm) => {
  if (!d || !tm) return [d, tm];
  const [h, m] = tm.split(":").map(Number);
  let mins = h * 60 + m - 60; let date = d;
  if (mins < 0) { mins += 1440; date = addDays(d, -1); }
  return [date, `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`];
};
const VipVisitRequest = ({ t, items, onClose }) => {
  const d0 = addDays(t || new Date().toISOString().slice(0, 10), 7);
  const [v, setV] = useState({ locations: [], participants: [], customer: "", office: [], date: d0, time: "09:00", rdate: d0, rtime: "08:00", special: "", buyers: "", type: "", subject: "", multi: false, end: "" });
  const [rTouched, setRTouched] = useState(false);
  const [err, setErr] = useState("");
  const setF = (k, x) => setV((o) => {
    const n = { ...o, [k]: x };
    if ((k === "date" || k === "time") && !rTouched) { const [rd, rt] = hourBefore(n.date, n.time); n.rdate = rd; n.rtime = rt; }
    if (k === "date" && n.end && n.end < x) n.end = x;
    return n;
  });
  const locSuggest = [...new Set(v.locations.flatMap((l) => LOCATION_PEOPLE[l] || []))];
  const custSuggest = [...(CUSTOMER_PEOPLE[v.customer] || []), ...HQ_PEOPLE];
  const prevSpecial = [...new Set([...items.filter((x) => x.kind === "visit" && x.special_request).map((x) => x.special_request), ...SPECIAL_DEFAULTS])];
  const submit = () => {
    const need = [[!v.locations.length, "Visit Location"], [!v.participants.length, "Requested Factory Participants"], [!v.customer.trim(), "Customer From"],
      [!v.date, "Visiting Date"], [!v.time, "Visiting Time"], [!v.rdate, "Rehearsal Date"], [!v.rtime, "Rehearsal Time"], [!v.type.trim(), "Type of Visit"],
      [v.multi && !v.end, "End Date"]].find(([miss]) => miss);
    if (need) { setErr(need[1]); return; }
    if (v.multi && v.end < v.date) { setErr("End Date"); return; }
    if (`${v.rdate}T${v.rtime}` > `${v.date}T${v.time}`) { setErr("Rehearsal Date"); return; }
    const host = OWNERS.find((o) => v.participants.some((p) => p.startsWith(o.split(" (")[0].toLowerCase().replace(/\s+/g, ".")))) || OWNERS[0];
    create("visit", {
      visitor_org: v.customer.trim(), type: v.type.trim(), purpose: (v.subject || v.type).trim(), host, date: v.date, time: v.time, end_date: v.multi ? v.end : "",
      rehearsal_date: v.rdate, rehearsal_time: v.rtime, locations: v.locations, participants: v.participants, office_participants: v.office,
      special_request: v.special.trim(), buyer_names: v.buyers.trim(), status: "Upcoming", report: "Not needed", source: "vip-request",
    }, "Visit request submitted");
    onClose();
  };
  return (
    <Modal title="Create VIP Visit Request" onClose={onClose} wide foot={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={submit}>Submit Request</Btn></>}>
      <div className="grid grid-cols-1 gap-x-5 gap-y-3.5 sm:grid-cols-2">
        <div><ReqLabel req>Visit Location</ReqLabel>
          <Chips id="vv-loc" values={v.locations} onChange={(x) => setF("locations", x)} options={VISIT_LOCATIONS} placeholder="Type or select" /></div>
        <div><ReqLabel req>Requested Factory Participants</ReqLabel>
          <Chips id="vv-fp" email values={v.participants} onChange={(x) => setF("participants", x)} placeholder="Type e-mail and press Enter" />
          <Suggest title="Suggestions by location" list={locSuggest} values={v.participants} onAdd={(x) => setF("participants", [...v.participants, x])} />
          {!v.locations.length && <div className="mt-1 text-[11px] text-slate-400">Pick a location to see suggestions</div>}</div>
        <div><ReqLabel req>Customer From</ReqLabel>
          <ComboOne id="vv-cust" value={v.customer} onChange={(x) => setF("customer", x)} options={CUSTOMERS} placeholder="Type or select" /></div>
        <div><ReqLabel>Office Participants</ReqLabel>
          <Chips id="vv-op" email values={v.office} onChange={(x) => setF("office", x)} placeholder="Type e-mail and press Enter" />
          <Suggest title="Suggestions by customer" list={custSuggest} values={v.office} onAdd={(x) => setF("office", [...v.office, x])} /></div>
        <p className="text-[12px] font-semibold text-rose-600 sm:col-span-2">Please mention only the start visit date and visit time; if there is more detail, write it in Special Request</p>
        <div className="grid grid-cols-2 gap-2"><label><ReqLabel req>Visiting Date</ReqLabel><input type="date" className={inCls} value={v.date} min={t} onChange={(e) => setF("date", e.target.value)} /></label>
          <label><ReqLabel req>Visiting Time</ReqLabel><input type="time" className={inCls} value={v.time} onChange={(e) => setF("time", e.target.value)} /></label></div>
        <div className="grid grid-cols-2 gap-2"><label><ReqLabel req>Rehearsal Date</ReqLabel><input type="date" className={inCls} value={v.rdate} onChange={(e) => { setRTouched(true); setF("rdate", e.target.value); }} /></label>
          <label><ReqLabel req>Rehearsal Time</ReqLabel><input type="time" className={inCls} value={v.rtime} onChange={(e) => { setRTouched(true); setF("rtime", e.target.value); }} /></label></div>
        <div><ReqLabel>Special Request</ReqLabel><textarea rows={3} className={inCls} value={v.special} onChange={(e) => setF("special", e.target.value)} placeholder="Lunch, transport, translator…" />
          <Suggest title="Previous requests" list={prevSpecial.slice(0, 5)} values={[v.special]} onAdd={(x) => setF("special", v.special ? `${v.special}\n${x}` : x)} /></div>
        <label><ReqLabel>Buyer's Name and Title</ReqLabel><textarea rows={3} className={inCls} value={v.buyers} onChange={(e) => setF("buyers", e.target.value)} placeholder="e.g. Ms A. Example — Head of Sourcing" /></label>
        <div><ReqLabel req>Type of Visit</ReqLabel><ComboOne id="vv-type" value={v.type} onChange={(x) => setF("type", x)} options={VISIT_TYPES} placeholder="Type or select" /></div>
        <div><ReqLabel>Subject</ReqLabel><ComboOne id="vv-subj" value={v.subject} onChange={(x) => setF("subject", x)} options={VISIT_SUBJECTS} placeholder="Type or select" /></div>
        <div className="sm:col-span-2 flex flex-wrap items-end gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-bold text-slate-700">
            <button type="button" role="switch" aria-checked={v.multi} onClick={() => setF("multi", !v.multi)} className={`relative h-5 w-9 rounded-full transition ${v.multi ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${v.multi ? "left-[18px]" : "left-0.5"}`} /></button>
            <span>End Date</span><span className="text-[11px] font-normal text-slate-500">(visit over several days)</span></label>
          {v.multi && <label className="w-48"><ReqLabel req>End Date</ReqLabel><input type="date" className={inCls} value={v.end} min={v.date} onChange={(e) => setF("end", e.target.value)} /></label>}
        </div>
      </div>
      {err && <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700"><span>Fill in</span>: <span>{err}</span></div>}
    </Modal>
  );
};

// Compliance Calendar: a month of renewals (certificate expiries), audits, inspections due, visits and reminders
const CAL_TONE = { certificate: "bg-orange-100 text-orange-800", audit: "bg-indigo-100 text-indigo-800", inspection: "bg-emerald-100 text-emerald-800", visit: "bg-yellow-100 text-yellow-800", event: "bg-slate-200 text-slate-800" };
const CAL_LABEL = { certificate: "Renewal", audit: "Audit", inspection: "Inspection due", visit: "Visit", event: "Reminder" };
const calItems = (items) => items.flatMap((x) => {
  if (x.kind === "certificate" && x.expires) return [{ date: x.expires, kind: x.kind, rec: x, label: x.name }];
  if (x.kind === "audit_sched" && x.date && x.status !== "Cancelled") return [{ date: x.date, kind: "audit", rec: x, label: auditTitle(x) }];
  if (x.kind === "inspection" && x.next) return [{ date: x.next, kind: x.kind, rec: x, label: x.name }];
  if (x.kind === "visit" && x.date && x.status !== "Cancelled") {
    const out = [{ date: x.date, kind: x.kind, rec: x, label: `${x.visitor_org}${x.time ? ` ${x.time}` : ""}` }];
    if (x.end_date && x.end_date > x.date) for (let d = addDays(x.date, 1), i = 0; d <= x.end_date && i < 14; d = addDays(d, 1), i++) out.push({ date: d, kind: x.kind, rec: x, label: `${x.visitor_org} (cont.)` });
    if (x.rehearsal_date) out.push({ date: x.rehearsal_date, kind: x.kind, rec: x, label: `Rehearsal · ${x.visitor_org}${x.rehearsal_time ? ` ${x.rehearsal_time}` : ""}` });
    return out;
  }
  if (x.kind === "event" && x.date) return [{ date: x.date, kind: x.kind, rec: x, label: x.title }];
  return [];
});
const ComplianceCalendar = ({ items, t }) => {
  const [ym, setYm] = useState(t.slice(0, 7));
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const [day, setDay] = useState(t);
  const all = calItems(items);
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const startDow = (first.getUTCDay() + 6) % 7;
  const nDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(startDow).fill(null), ...Array.from({ length: nDays }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
  const by = (d) => all.filter((x) => x.date === d);
  const shift = (n) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setYm(d.toISOString().slice(0, 7)); };
  const renew60 = items.filter((c) => c.kind === "certificate" && c.expires && days(t, c.expires) >= 0 && days(t, c.expires) <= 60).sort((a, b) => a.expires.localeCompare(b.expires));
  const list = by(day);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-[16px] font-black">Compliance Calendar</h2>
          <button onClick={() => shift(-1)} className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50" aria-label="Previous month"><ChevronLeft size={16} /></button>
          <span className="w-36 text-center font-bold"><span>{MONTH[m - 1]}</span> {y}</span>
          <button onClick={() => shift(1)} className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50" aria-label="Next month"><ChevronRight size={16} /></button>
          <Btn onClick={() => { setYm(t.slice(0, 7)); setDay(t); }}>Today</Btn>
          <Btn kind="primary" onClick={() => setModal({ mode: "add", kind: "event" })}><Plus size={14} />Add reminder</Btn>
        </div>
        <div className="mb-2 flex flex-wrap gap-2 text-[11px]">{Object.keys(CAL_TONE).map((k) => <span key={k} className={`rounded-full px-2 py-0.5 font-bold ${CAL_TONE[k]}`}>{CAL_LABEL[k]}</span>)}</div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-400">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d}>{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => d ? (
            <button key={d} onClick={() => setDay(d)} className={`min-h-[84px] rounded-lg border p-1 text-left align-top transition ${d === day ? "border-emerald-400 ring-2 ring-emerald-200" : "border-slate-100 hover:border-slate-300"} ${d === t ? "bg-emerald-50" : "bg-white"}`}>
              <div className={`text-[12px] font-bold ${d === t ? "text-emerald-700" : "text-slate-600"}`}>{+d.slice(8)}</div>
              {by(d).slice(0, 3).map((x, j) => <div key={j} className={`mt-0.5 truncate rounded px-1 text-[10px] font-semibold ${CAL_TONE[x.kind]}`}>{x.label}</div>)}
              {by(d).length > 3 && <div className="text-[10px] text-slate-400">+{by(d).length - 3}</div>}
            </button>
          ) : <div key={`e${i}`} />)}
        </div>
      </section>
      <div className="space-y-4">
        <section className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
          <div className="mb-2 font-black">{fmt(day)}</div>
          {!list.length ? <div className="text-[13px] text-slate-400">Nothing on this day.</div> : list.map((x, i) => (
            <div key={i} className="mb-1.5 flex items-center gap-2 rounded-lg border border-slate-100 px-2 py-1.5">
              <span className={`rounded px-1.5 text-[10px] font-bold ${CAL_TONE[x.kind]}`}>{CAL_LABEL[x.kind]}</span>
              <span className="flex-1 truncate text-[13px] font-semibold">{x.label}</span>
              {x.kind === "audit" ? <IconBtn Icon={Eye} title="Open audit" tone="indigo" onClick={() => openAudit(x.rec)} /> : <>
                <IconBtn Icon={Eye} title="View" onClick={() => setModal({ mode: "view", kind: x.kind, rec: x.rec })} />
                <IconBtn Icon={Pencil} title="Edit" tone="indigo" onClick={() => setModal({ mode: "edit", kind: x.kind, rec: x.rec })} /></>}
              {x.kind === "event" && <IconBtn Icon={Trash2} title="Delete" tone="red" onClick={() => setDel(x.rec)} />}
            </div>
          ))}
        </section>
        <section className="rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
          <div className="mb-2 flex items-baseline gap-2"><span className="font-black">Renewals in the next 60 days</span><span className="rounded-full bg-orange-100 px-2 text-[12px] font-bold text-orange-700">{renew60.length}</span></div>
          {!renew60.length ? <div className="text-[13px] text-slate-400">No renewals due.</div> : renew60.map((c) => (
            <button key={c.id} onClick={() => { setYm(c.expires.slice(0, 7)); setDay(c.expires); }} className="mb-1 flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-slate-50">
              <span className="flex-1 truncate text-[13px]">{c.name}</span><span className="whitespace-nowrap text-[12px] font-bold text-amber-600 tabular-nums">{fmtShort(c.expires)} · {days(t, c.expires)} d</span>
            </button>
          ))}
        </section>
      </div>
      {modal && <RecordForm key={modal.mode + (modal.rec?.id || "")} kind={modal.kind} rec={modal.rec} mode={modal.mode} onMode={(mm) => setModal({ ...modal, mode: mm })} onClose={() => setModal(null)} />}
      {del && <ConfirmDelete rec={del} kind="event" onClose={() => setDel(null)} />}
    </div>
  );
};

// ───────────────────────────── navigation model ─────────────────────────────
const AREAS = [
  { k: "docs", label: "Document Management", Icon: FolderOpen, head: "bg-sky-50 text-sky-800", ic: "bg-sky-100 text-sky-700", fns: ["documents"] },
  { k: "audit", label: "Audit Management", Icon: ClipboardCheck, head: "bg-indigo-50 text-indigo-800", ic: "bg-indigo-100 text-indigo-600", fns: ["audits", "audit-schedule", "audit-program"] },
  { k: "legal", label: "Legal & Other Requirements", Icon: ShieldCheck, head: "bg-orange-50 text-orange-800", ic: "bg-orange-100 text-orange-600", fns: ["certificates", "legal-register", "ministry-supplier", "compliance-calendar"] },
  { k: "inspection", label: "Inspection", Icon: Search, head: "bg-emerald-50 text-emerald-800", ic: "bg-emerald-100 text-emerald-600", fns: ["inspection-dashboard", "health-safety", "environment", "technical"] },
  { k: "visit", label: "Factory Visit", Icon: Building2, head: "bg-yellow-50 text-yellow-800", ic: "bg-yellow-100 text-yellow-700", fns: ["visit-details"] },
];
// Routes: /dashboard/compliance opens HOME (Document Management); the overview is /overview; audits/:auditId is one audit.
// The earlier address audit-documents (one page with four tabs) still opens the right place: see oldLink.
const HOME = "documents";
const pathOf = (f) => { const [k, q] = String(f || "overview").split("?"); return `/dashboard/compliance/${k}${q ? `?${q}` : ""}`; }; // "audit-program?audit=…" keeps its query
const oldLink = (sp) => {
  const tab = sp.get("tab"), audit = sp.get("audit"), req = sp.get("req");
  if (tab === "messages") return "audits?tab=messages";
  if (tab === "program") return "audit-schedule?view=blocks";
  if (tab === "readiness" || audit || req) return `audits${audit ? `/${encodeURIComponent(audit)}` : ""}${req ? `?req=${encodeURIComponent(req)}` : ""}`;
  return HOME;
};
const FN = {
  documents: { label: "Document Management", sub: "Manage compliance documents and supporting evidence.", Icon: FolderOpen, area: "docs" },
  audits: { label: "Audit readiness", Icon: Gauge, area: "audit" },
  "audit-schedule": { label: "Upcoming audits", Icon: CalendarDays, area: "audit" },
  "audit-program": { label: "Results & findings", Icon: ClipboardList, area: "audit" },
  certificates: { label: "Compliance Certificates", Icon: Award, area: "legal" },
  "legal-register": { label: "Legal Register", Icon: Scale, area: "legal" },
  "ministry-supplier": { label: "Ministry / Supplier", Icon: Landmark, area: "legal" },
  "compliance-calendar": { label: "Compliance Calendar", Icon: CalendarDays, area: "legal" },
  "inspection-dashboard": { label: "Inspection Dashboard", Icon: Gauge, area: "inspection" },
  "health-safety": { label: "Health & Safety", Icon: HeartPulse, area: "inspection" },
  environment: { label: "Environment", Icon: Leaf, area: "inspection" },
  technical: { label: "Technical", Icon: Wrench, area: "inspection" },
  "visit-details": { label: "Visit Details", Icon: Factory, area: "visit" },
};
// count + one-line status per function (the area cards on the Overview)
const fnLine = (fn, F, t) => {
  switch (fn) {
    case "audit-schedule": return { n: F.overdue.length + F.ad.sch.upcoming.length, tone: F.overdue.length ? "red" : F.next && F.next.days <= 30 ? "amber" : "green", parts: [["audits"], F.next ? ["next", fmtShort(F.next.date)] : ["No audit planned"], [F.overdue.length, "overdue"]] };
    case "audit-program": return { n: F.openF.length, tone: F.findLate.length ? "red" : F.openF.length ? "amber" : "green", parts: [["open findings (CAP)"], [F.findLate.length, "overdue"]] };
    case "documents": return { n: F.ad.docs.length, tone: F.ad.outOfDateDocs.length ? "red" : F.ad.uncategorised.length ? "amber" : "green", parts: [["documents"], [F.ad.outOfDateDocs.length, "out of date"], [F.ad.uncategorised.length, "to classify"]] };
    case "audits": return { n: `${F.ad.pct}%`, tone: F.ad.missing ? "red" : F.ad.work ? "amber" : "green", parts: [["evidence ready"], [F.ad.missing, "missing evidence"]] };
    case "certificates": return { n: F.needAction.length, tone: F.expired.length ? "red" : F.expiring.length ? "amber" : "green", parts: [["need action"], [F.expired.length, "expired"]] };
    case "legal-register": return { n: F.legalOpen.length, tone: F.legalGaps.length ? "red" : "green", parts: [["gaps or requirements awaiting evaluation"]] };
    case "ministry-supplier": return { n: F.mins.length, tone: "green", parts: [["authorities and service providers"]] };
    case "compliance-calendar": return { n: F.renew60.length, tone: F.renew60.length ? "amber" : "green", parts: [["renewals in the next 60 days"]] };
    case "inspection-dashboard": return { n: F.doneMonth.length, tone: F.inspLate.length ? "red" : "green", parts: [["done in", MONTH[+t.slice(5, 7) - 1]], [F.inspLate.length, "overdue"]] };
    case "health-safety": return { n: F.hs.length, tone: F.hs.some((x) => inspOverdue(x, t)) ? "red" : "green", parts: [["recurring inspection plans"]] };
    case "environment": return { n: F.env.length, tone: F.env.some((x) => inspOverdue(x, t)) ? "red" : "green", parts: [["recurring inspection plans"]] };
    case "technical": return { n: F.tech.length, tone: F.tech.some((x) => inspOverdue(x, t)) ? "red" : "green", parts: [["recurring inspection plans"]] };
    case "visit-details": return { n: F.visitsUp.length, tone: F.visitsMissing.length ? "red" : "green", parts: [["upcoming"], [F.visitsMissing.length, "reports missing"]] };
    default: return { n: 0, tone: "green", parts: [] };
  }
};
const Parts = ({ parts }) => parts.map((p, i) => <React.Fragment key={i}>{i > 0 && <span> · </span>}{p.map((x, j) => <span key={j}>{j > 0 ? " " : ""}{x}</span>)}</React.Fragment>);

// ───────────────────────────── Overview ─────────────────────────────
const Kpi = ({ title, n, lines, chip, chipTone, onClick }) => (
  <button onClick={onClick} className="rounded-2xl bg-white p-4 text-left text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="text-[13px] font-bold text-slate-600">{title}</div>
    <div className="my-1 text-3xl font-black tabular-nums">{n}</div>
    <div className="min-h-[18px] text-[12px] text-slate-500">{lines}</div>
    {chip && <div className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE[chipTone]}`}>{chipTone === "green" ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}{chip}</div>}
  </button>
);
const Overview = ({ F, t, go }) => {
  const [how, setHow] = useState(false);
  const nextIn = F.next ? Math.max(0, F.next.days) : null;
  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-900 text-[15px] font-black text-white">TFC</span>
        <div className="mr-auto min-w-0">
          <div className="text-[17px] font-black">TEST FACTORY CO LTD</div>
          <div className="text-[12px] text-slate-500"><span>Buildings A–C · 7 sewing lines</span> · <span className="tabular-nums">{F.certs.length}</span> <span>certificates on file</span></div>
        </div>
        <div className="text-[13px] text-slate-600"><span>Status as of</span> <b className="text-slate-900">{fmt(t)}</b></div>
      </section>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi title="Audits in the next 60 days" n={F.in60.length} onClick={() => go("audit-schedule")}
          lines={F.next ? <><span>Next:</span> <AuditName r={F.next} /> · {fmtShort(F.next.date)}</> : <span>No audit planned</span>}
          chip={F.next ? <><span>Next audit in</span> <span>{nextIn}</span> <span>days</span></> : null} chipTone={nextIn !== null && nextIn <= 30 ? "red" : "amber"} />
        <Kpi title="Open findings (CAP)" n={F.openF.length} onClick={() => go("audit-program?view=findings")}
          lines={<><span className="tabular-nums">{F.findLate.length}</span> <span>overdue</span> · <span className="tabular-nums">{F.findAwait.length}</span> <span>awaiting verification</span></>}
          chip={F.openF.length ? "Follow up corrective actions" : "No open findings"} chipTone={F.findLate.length ? "red" : F.openF.length ? "amber" : "green"} />
        <Kpi title="Certificates needing action" n={F.needAction.length} onClick={() => go("certificates")}
          lines={<><span className="tabular-nums">{F.expired.length}</span> <span>expired</span> · <span className="tabular-nums">{F.expiring.length}</span> <span>expiring in 90 days</span></>}
          chip={F.expired.length ? "Renew expired permit" : F.expiring.length ? "Plan renewals" : "All certificates valid"} chipTone={F.expired.length ? "red" : F.expiring.length ? "amber" : "green"} />
        <Kpi title={<><span>Inspections in</span> <span>{MONTH[+t.slice(5, 7) - 1]}</span></>} n={F.doneMonth.length} onClick={() => go("inspection-dashboard")}
          lines={<><span className="tabular-nums">{F.inspLate.length}</span> <span>plans overdue</span> · <span className="tabular-nums">{F.failedMonth}</span> <span>failed items this month</span></>}
          chip={F.inspLate.length ? "Overdue inspections" : "No overdue inspections"} chipTone={F.inspLate.length ? "red" : "green"} />
        <Kpi title="Audit evidence readiness" n={`${F.ad.pct}%`} onClick={() => go("audits")}
          lines={<><span className="tabular-nums">{F.ad.missing}</span> <span>missing evidence</span> · <span className="tabular-nums">{F.ad.outOfDateDocs.length}</span> <span>documents out of date</span></>}
          chip={F.ad.missing ? "Upload missing evidence" : "Evidence complete"} chipTone={F.ad.missing ? "red" : F.ad.work ? "amber" : "green"} />
      </div>
      <div>
        <button onClick={() => setHow(!how)} className="inline-flex items-center gap-1 text-[13px] font-bold text-sky-700 hover:underline">{how ? <ChevronDown size={14} /> : <ChevronRight size={14} />}How these numbers are calculated</button>
        {how && (
          <ul className="mt-2 list-disc space-y-1 rounded-xl bg-white/95 p-3 pl-8 text-[12px] text-slate-700">
            <li>Audits in the next 60 days: audits in Audit Schedule dated from today to 60 days ahead that are not finished or cancelled.</li>
            <li>Open findings (CAP): findings not closed; overdue when the due date has passed.</li>
            <li>Certificates needing action: expired, or expiring within 90 days of today.</li>
            <li>Inspections this month: inspection plans last done this month; overdue when the next due date has passed; failed items are summed from this month's inspections.</li>
            <li>Audit evidence readiness: requirements of every audit (GMP, ILO, WRAP …) whose evidence is complete, divided by all requirements — not an audit score.</li>
            <li>Every figure is recalculated as soon as a record is added, edited or deleted.</li>
          </ul>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {AREAS.map((a) => (
          <section key={a.k} className="overflow-hidden rounded-2xl bg-white text-slate-900 shadow-sm">
            <div className={`flex items-center gap-2 px-4 py-3 ${a.head}`}><a.Icon size={18} /><span className="mr-auto font-black">{a.label}</span><span className="text-[11px] font-bold"><span className="tabular-nums">{a.fns.length}</span> <span>{a.fns.length === 1 ? "function" : "functions"}</span></span></div>
            {a.fns.map((fn) => { const L = fnLine(fn, F, t); const I = FN[fn].Icon; return (
              <button key={fn} onClick={() => go(fn)} className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-left hover:bg-slate-50">
                <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${a.ic}`}><I size={17} /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold">{FN[fn].label}</span><span className="flex items-center gap-1.5 text-[12px] text-slate-500"><Dot tone={L.tone} /><span className="truncate"><Parts parts={L.parts} /></span></span></span>
                <span className="text-xl font-black tabular-nums">{L.n}</span>
              </button>
            ); })}
          </section>
        ))}
      </div>
    </div>
  );
};

// ───────────────────────────── shell: sidebar + header + page ─────────────────────────────
const Sidebar = ({ fn, go, F, collapsed, setCollapsed }) => {
  const { language } = useTranslation(); const [phoneOpen, setPhoneOpen] = useState(false); // phone width: one line until it is opened
  const area = FN[fn]?.area || ""; const pick = (f) => { setPhoneOpen(false); go(f); };
  const why = (k) => F.badgeWhy[k].filter(([n]) => n).map(([n, l]) => `${n} ${translateSiteText(language, l)}`).join(" · ");
  const Badge = ({ k, mini }) => (F.badge[k] > 0 ? <span title={why(k)} className={`rounded-full bg-orange-500 font-black tabular-nums text-white ${mini ? "absolute -right-1 -top-1 px-1 text-[9px]" : "px-1.5 text-[11px]"}`}>{F.badge[k]}</span> : null);
  const ring = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400";
  const nav = [{ k: "", label: "Overview", Icon: Home, fns: [""] }, ...AREAS];
  const mini = collapsed && ( // wide screens only; a phone or tablet keeps the one-line menu
    <aside className="sticky top-2 hidden w-14 shrink-0 flex-col items-center gap-1.5 self-start rounded-xl border border-slate-700 bg-slate-950 py-3 text-slate-300 lg:flex">
      <button type="button" onClick={() => setCollapsed(false)} className={`rounded-lg p-1.5 hover:bg-slate-800 ${ring}`} aria-label="Expand"><ChevronsLeft size={18} className="rotate-180" /></button>
      {nav.map((a) => <button type="button" key={a.k} onClick={() => go(a.fns[0])} title={a.label} aria-label={a.label} aria-current={area === a.k ? "page" : undefined} className={`relative rounded-lg p-2.5 ${ring} ${area === a.k ? "bg-emerald-600 text-white" : "hover:bg-slate-800"}`}><a.Icon size={18} />{a.k && <Badge k={a.k} mini />}</button>)}
    </aside>
  );
  return (<>{mini}
    <aside className={`${collapsed ? "lg:hidden" : ""} w-full shrink-0 rounded-xl border border-slate-700 bg-slate-950 p-1 text-slate-300 lg:sticky lg:top-2 lg:w-60 lg:self-start lg:p-3`}>
      <div className="hidden items-center px-2 pb-2 lg:flex"><span className="mr-auto text-[15px] font-black text-white">DO — Compliance</span><button type="button" onClick={() => setCollapsed(true)} className={`rounded-lg p-1 text-slate-400 hover:bg-slate-800 ${ring}`} aria-label="Collapse"><ChevronsLeft size={18} /></button></div>
      <button type="button" onClick={() => setPhoneOpen(!phoneOpen)} aria-expanded={phoneOpen} className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-left text-[14px] font-bold text-white lg:hidden"><span className="flex-1"><span className="font-semibold text-slate-400">DO — Compliance</span> <span className="text-slate-500">/</span> <span>{AREAS.find((a) => a.k === area)?.label || "Overview"}</span></span><ChevronDown size={16} className={`text-slate-400 transition ${phoneOpen ? "rotate-180" : ""}`} /></button>
      <nav aria-label="DO — Compliance" className={`${phoneOpen ? "block" : "hidden"} space-y-1 lg:block`}>
        {nav.map((a) => { const on = area === a.k; const subs = ["legal", "inspection"].includes(a.k) && on ? a.fns : []; return (
          <div key={a.k}>
            <button type="button" data-nav={a.k || "overview"} onClick={() => pick(a.fns[0])} aria-current={on ? "page" : undefined} className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[14px] font-semibold ${ring} ${on ? "bg-emerald-600 text-white" : "hover:bg-slate-800 hover:text-white"}`}><a.Icon size={17} className="shrink-0" /><span className="flex-1 leading-tight">{a.label}</span>{a.k && <Badge k={a.k} />}</button>
            {subs.length > 0 && <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-700 pl-2">{subs.map((f) => <button type="button" key={f} onClick={() => pick(f)} aria-current={fn === f ? "page" : undefined} className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] max-lg:py-2.5 ${ring} ${fn === f ? "bg-slate-800 font-bold text-emerald-300" : "text-slate-400 hover:text-white"}`}>{FN[f].label}</button>)}</div>}
          </div>); })}
        <div className="mt-3 border-t border-slate-800 pt-2">
          {[["digital-audit-questions", "Digital audit question bank", BookOpen], ["checklist-6s", "6S checklist", ListChecks]].map(([p, l, I]) => <button key={p} type="button" onClick={() => window.__compRoute && window.__compRoute(`/dashboard/${p}`)} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-slate-400 hover:text-white max-lg:py-2.5 ${ring}`}><I size={13} /><span>{l}</span></button>)}
        </div>
      </nav>
    </aside>
  </>);
};

/** Says which audit moved when a document, a review or a date changed: "ISO 9001 60% → 80%". */
const useMoved = (st, ad) => {
  const old = useRef(null); const [note, setNote] = useState(null); const timer = useRef(0);
  useEffect(() => {
    if (!st.loaded) return;
    const now = Object.fromEntries(ad.audits.map((a) => [a.k, [a.pct, a.missing]])); const was = old.current; old.current = now;
    const m = was ? ad.audits.filter((a) => was[a.k] && String(was[a.k]) !== String(now[a.k])).map((a) => [a.name, ...was[a.k], a.pct, a.missing]) : [];
    if (m.length) { setNote(m); clearTimeout(timer.current); timer.current = setTimeout(() => setNote(null), 6000); }
  }, [st.loaded, ad]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return note;
};

// The layout follows the width that is really free (an open PA takes 484 px), so it is measured, not a screen breakpoint.
const CSS = `@media (min-width: 768px) { body.yai-pa-open .yai-pa-aware.comp-screen { padding-right: 484px; } }
.dom-kpis { display: grid; gap: .75rem; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.dom-split { display: grid; gap: .75rem; align-items: start; grid-template-columns: var(--side, 232px) minmax(0, 1fr); }
.dom-noside, .dom-cards { display: none; }
.dom-tabs { scrollbar-width: none; } .dom-tabs::-webkit-scrollbar { display: none; }
[data-kpis="2"] .dom-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
[data-side="0"] .dom-split { grid-template-columns: minmax(0, 1fr); } [data-side="0"] .dom-side { display: none; } [data-side="0"] .dom-noside { display: block; }
[data-side="0"] .dom-open .dom-list, [data-side="0"] .dom-split:not(.dom-open) > .dom-thread { display: none; }
[data-table="0"] .dom-table { display: none; } [data-table="0"] .dom-cards { display: block; }`;
const useWidth = () => {
  const ref = useRef(null); const [w, setW] = useState(1100);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(ref.current); return () => o.disconnect(); }, []);
  return [ref, { "data-kpis": w >= 860 ? 4 : 2, "data-side": w >= 940 ? 1 : 0, "data-table": w >= 880 ? 1 : 0 }];
};

export default function Compliance({ onBack }) {
  const [mainRef, fit] = useWidth();
  const { fn: fnParam, auditId } = useParams(); const [sp] = useSearchParams();
  const fn = fnParam === "overview" ? "" : FN[fnParam] ? fnParam : HOME; // "" = the overview
  const navigate = useNavigate();
  const [topRef, topPad] = useScreenTop();
  const st = useStore();
  const [collapsed, setCollapsed] = useState(false); const [upload, setUpload] = useState(false); const [addAudit, setAddAudit] = useState(false);
  const t = st.today || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const F = useMemo(() => figures(st.items, t), [st.items, t]);
  const moved = useMoved(st, F.ad);
  const go = useCallback((f) => navigate(pathOf(f)), [navigate]);
  useEffect(() => { window.__compNav = go; window.__compRoute = (p) => navigate(p); return () => { delete window.__compNav; delete window.__compRoute; }; }, [go, navigate]);
  useEffect(() => { if (fnParam === "audit-documents") navigate(pathOf(oldLink(sp)), { replace: true }); }, [fnParam, sp, navigate]);
  const area = FN[fn]?.area || ""; const isAudit = area === "audit"; const A = AREAS.find((a) => a.k === area);
  const back = () => (onBack ? onBack() : navigate(-1));
  const page = (() => {
    const p = { items: st.items, t };
    switch (fn) {
      case "documents": return <DocManagement R={F.ad} t={t} api={AUDIT_API} loading={st.loading} error={st.error} uploadOpen={upload} setUpload={guard("upload", AUDIT_API, setUpload)} />;
      case "audit-schedule": return <Schedule R={F.ad} t={t} />;
      case "audit-program": return <AuditProgram {...p} F={F} />;
      case "certificates": return <Certificates {...p} />;
      case "legal-register": return <LegalRegister {...p} />;
      case "ministry-supplier": return <MinistrySupplier {...p} />;
      case "compliance-calendar": return <ComplianceCalendar {...p} />;
      case "inspection-dashboard": return <Inspections {...p} title="Inspection Dashboard" sub="Every recurring inspection plan — Health & Safety, Environment and Technical" />;
      case "health-safety": return <Inspections {...p} category="Health & Safety" title="Health & Safety" sub="Recurring inspection plans — fire, first aid, exits, sharp tools" />;
      case "environment": return <Inspections {...p} category="Environment" title="Environment" sub="Recurring inspection plans — chemicals, wastewater, waste, air and noise" />;
      case "technical": return <Inspections {...p} category="Technical" title="Technical" sub="Recurring inspection plans — electrical, boiler, compressors, generator, lift" />;
      case "visit-details": return <VisitDetails {...p} />;
      case "audits": return null;
      default: return <Overview F={F} t={t} go={go} />;
    }
  })();
  const title = isAudit ? "Audit Management" : fn ? FN[fn].label : "Compliance Overview";
  const sub = isAudit ? "Prepare each audit: evidence, gaps, messages, dates and results." : fn ? FN[fn].sub : "What needs action now and what is coming in the next 60 days.";
  const crumb = isAudit ? (auditId ? F.ad.audits.find((a) => a.k === auditId)?.name || stdName(F.ad.sch.rows.find((x) => x.id === auditId)?.std || auditId) : sp.get("tab") === "messages" ? "Communication" : FN[fn].label) : area && A.fns.length > 1 ? FN[fn].label : "";
  const Cr = ({ children, to }) => <><span aria-hidden="true" className="text-slate-400">/</span>{to !== undefined ? <button type="button" onClick={() => go(to)} className="hover:text-emerald-700 hover:underline">{children}</button> : <span aria-current="page" className="font-semibold text-slate-700">{children}</span>}</>;
  return (
    <div ref={topRef} style={{ paddingTop: topPad }} className="yai-pa-aware comp-screen min-h-screen bg-slate-900 px-3 pb-6 font-sans text-slate-800 md:px-4">
      <style>{CSS}</style>
      <NavCover />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <Sidebar fn={fn} go={go} F={F} collapsed={collapsed} setCollapsed={setCollapsed} />
        <main ref={mainRef} {...fit} className="min-w-0 flex-1 rounded-xl bg-slate-50 p-3 sm:p-4 lg:min-h-[calc(100vh-88px)]">
          <header className="mb-3 flex flex-wrap items-start gap-x-3 gap-y-2">
            <button type="button" onClick={back} className="-ml-1 mt-1 rounded-lg max-sm:hidden sm:mt-4 p-1 text-slate-500 hover:bg-slate-200" aria-label="Back"><ChevronLeft size={20} /></button>
            <div className="mr-auto min-w-0 flex-1 basis-60">
              <nav aria-label="Breadcrumb" className="hidden flex-wrap sm:flex items-center gap-1.5 text-[12px] text-slate-500"><button type="button" onClick={() => go("")} className="hover:text-emerald-700 hover:underline">DO — Compliance</button>{A && <Cr to={crumb ? A.fns[0] : undefined}>{A.label}</Cr>}{crumb && <Cr>{crumb}</Cr>}</nav>
              <h1 className="text-[23px] font-black leading-tight text-slate-900">{title}</h1>
              {sub && <p className="text-[13.5px] text-slate-600 max-sm:hidden">{sub}</p>}
            </div>
            <div className="flex items-center gap-2 max-sm:w-full sm:pt-3">
              {(isAudit || fn === HOME) && <RolePicker />}
              <button type="button" onClick={() => load(true)} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50" aria-label="Refresh" title="Refresh"><RefreshCw size={15} className={st.loading ? "animate-spin" : ""} /></button>
              {fn === HOME && <button type="button" onClick={guard("upload", AUDIT_API, () => setUpload(true))} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[13px] font-bold text-white hover:bg-emerald-700"><Upload size={15} /><span>Upload Documents</span></button>}
              {fn === "audits" && <button type="button" onClick={guard("audit", AUDIT_API, () => setAddAudit(true))} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[13px] font-bold text-white hover:bg-emerald-700"><Plus size={15} /><span>Add audit</span></button>}
            </div>
          </header>
          {st.error && st.items.length > 0 && <div role="alert" className="mb-3 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900"><span>{st.error}</span><button type="button" onClick={() => load(true)} className="rounded border border-amber-400 px-2 py-0.5 text-[12px] font-bold">Retry</button></div>}
          {isAudit ? <AuditWorkspace fn={fn} R={F.ad} F={F} t={t} api={AUDIT_API} auditId={auditId} loading={st.loading} error={st.error}>{page}</AuditWorkspace>
            : st.error && !st.items.length && fn !== HOME ? <div role="alert" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-[14px]"><p>{st.error}</p><button type="button" onClick={() => load(true)} className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] font-bold">Retry</button></div> : page}
          <p className="mt-4 text-[11px] text-slate-500">Demo factory: company, buyer, auditor and people names are made up; certificate numbers are shown masked.</p>
        </main>
      </div>
      {addAudit && <AuditForm a={F.ad.audits[0]} R={F.ad} t={t} api={AUDIT_API} onClose={() => setAddAudit(false)} onCreated={openEvidence} />}
      <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[300] flex w-max max-w-[92vw] -translate-x-1/2 flex-col items-center gap-2">
        {moved && <div data-moved className="rounded-xl bg-emerald-900 px-4 py-2 text-[13px] font-bold text-white shadow-lg"><span>Readiness recalculated</span>{moved.slice(0, 3).map(([n, p0, m0, p1, m1]) => <div key={n} className="flex items-center gap-1.5 tabular-nums">{p1 > p0 || (p1 === p0 && m1 < m0) ? <TrendingUp size={14} /> : <TrendingDown size={14} />}<span data-no-i18n>{n}</span>{p0 !== p1 ? <span data-no-i18n>{p0}% → {p1}%</span> : <><span>missing evidence</span><span data-no-i18n>{m0} → {m1}</span></>}</div>)}{moved.length > 3 && <div>+{moved.length - 3}</div>}</div>}
        {st.toast && <div className="rounded-full bg-slate-900 px-4 py-2 text-center text-[13px] font-bold text-white shadow-lg ring-1 ring-white/20">{st.toast}</div>}
      </div>
    </div>
  );
}
