/* YHR → Onboarding — "Master Personnel Induction" (rebuilt 2026-12-16).
 *
 * Copied from TexLink's induction form (spec: docs/yhr-onboarding-form-spec.md):
 * 13 tabs + sticky footer (Discard · Save draft · Complete induction & activate profile).
 * Data: /api/induction (Mongo `inductions`), files: /api/induction/doc.
 *   - From Recruitment → Onboarding Confirm (?candidate=CAN-…): prefilled from JOIN
 *     (name, gender, nationality, DOB, place of birth, address, photo, ID, phone, email,
 *     alternative contact → emergency contact, position, department).
 *   - "+ New employee": a blank form.
 *   - Complete → workforce_master (EMP no) + benefit_profiles + shift + skills,
 *     candidate → "hired".
 * Dropdowns: Job titles, Shifts, Pay grades, Skills (HR Settings) and the demo
 * workforce (departments = sections, supervisors). Look copies recruitment.js.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ContractManagement from "./contracts";
import ResignTracker from "./resign-tracker";
import EmployeeMaster, { contractKind } from "./EmployeeMaster";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  FileSignature,
  UserMinus,
  FileText,
  GraduationCap,
  Languages,
  Medal,
  Plus,
  Search,
  Settings2,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
  Users,
  Phone,
  BookOpen,
  History,
  ListChecks,
  X,
  Save,
  Eye,
  ClipboardCheck,
  ClipboardList,
  FolderOpen,
} from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";

const PROVINCES = [
  ["កណ្ដាល", "Kandal"], ["កែប", "Kep"], ["កោះកុង", "Koh Kong"], ["កំពង់ចាម", "Kampong Cham"], ["កំពង់ឆ្នាំង", "Kampong Chhnang"],
  ["កំពង់ធំ", "Kampong Thom"], ["កំពង់ស្ពឺ", "Kampong Speu"], ["កំពត", "Kampot"], ["ក្រចេះ", "Kratie"], ["តាកែវ", "Takeo"],
  ["ត្បូងឃ្មុំ", "Tboung Khmum"], ["បន្ទាយមានជ័យ", "Banteay Meanchey"], ["បាត់ដំបង", "Battambang"], ["ប៉ៃលិន", "Pailin"], ["ពោធិ៍សាត់", "Pursat"],
  ["ព្រៃវែង", "Prey Veng"], ["ព្រះវិហារ", "Preah Vihear"], ["ព្រះសីហនុ", "Preah Sihanouk"], ["ភ្នំពេញ", "Phnom Penh"], ["មណ្ឌលគិរី", "Mondul Kiri"],
  ["រតនគិរី", "Ratanak Kiri"], ["សៀមរាប", "Siemreap"], ["ស្ទឹងត្រែង", "Stung Treng"], ["ស្វាយរៀង", "Svay Rieng"], ["ឧត្ដរមានជ័យ", "Oddar Meanchey"],
];
const NATIONALITIES = ["Cambodian", "Chinese", "Vietnamese", "Filipino", "Malaysian", "Thai", "Indonesian", "Bangladeshi", "Indian", "Sri Lankan", "Korean", "Japanese", "Taiwanese", "Other"];
const EDU = [["diploma", "Diploma (សញ្ញាបត្រ)"], ["associate", "Associate (បរិញ្ញាបត្ររង)"], ["bachelor", "Bachelor (បរិញ្ញាបត្រ)"], ["master", "Master (បរិញ្ញាបត្រជាន់ខ្ពស់)"], ["phd", "PhD (បណ្ឌិត)"]];
const ROLES = [["executive", "Top management / Executive"], ["management", "Management"], ["supervisor", "Supervisor"], ["leader", "Leader / Assistant Supervisor"], ["officer", "Officer / Assistant / Clerk"]];
const CALENDARS = [["mon_sat", "Mon → Sat · 26 days"], ["mon_fri", "Mon → Fri · 22 days"], ["mon_sun", "Mon → Sun · whole month"]];
const PAY_GROUPS = ["Supervisor", "Office", "Office (150%/200% OT)", "Production", "Leader", "Doctor", "Fixed salary"];
const CONTRACTS = [["probation", "Probation"], ["fdc", "Fixed Duration Contract (FDC)"], ["udc", "Undefined Duration Contract (UDC)"], ["internship", "Internship"]];
const EMP_STATUS = [
  "New Application", "Under Review", "Action Needed", "Interview Scheduled", "Needs Reschedule", "Interview Confirmed",
  "Pending Contract Setup", "Filling Forms", "Onboarding Completed", "Account Created (Pending Activation)", "Active Staff",
  "Talent Pool", "Rejected", "Not Renewed", "Offer Rejected", "Renewal Offered", "Resigned", "Terminated", "Abandoned",
  "Contract Ended", "Temporary Training Participant",
];
const LEVELS = ["Basic", "Good", "Fluent", "Native"];

const DOCS = [
  { key: "personal_background", en: "Personal Background", km: "ប្រវត្តិរូប", group: "compliance" },
  { key: "onboarding_agreement", en: "Onboarding Agreement", km: "កិច្ចព្រមព្រៀងចូលធ្វើការ", group: "compliance" },
  { key: "signed_nda", en: "Signed NDA", km: "កិច្ចព្រមព្រៀងរក្សាការសម្ងាត់", group: "compliance" },
  { key: "employment_contract", en: "Employment Contract", km: "កិច្ចសន្យាការងារ", group: "compliance" },
  { key: "employee_signature", en: "Employee Signature", km: "ហត្ថលេខាបុគ្គលិក", group: "compliance" },
  { key: "national_id", en: "Identity Card (National ID)", km: "អត្តសញ្ញាណប័ណ្ណ", group: "onboarding" },
  { key: "family_book", en: "Family Book / Birth Certificate", km: "សៀវភៅគ្រួសារ / សំបុត្រកំណើត", group: "onboarding" },
  { key: "education_cert", en: "Education Certificate", km: "សញ្ញាបត្រ", group: "onboarding" },
  { key: "photo_4x6", en: "Photo (4×6)", km: "រូបថត ៤×៦", group: "onboarding" },
  { key: "work_book", en: "Work Book (Local)", km: "សៀវភៅការងារ", group: "onboarding" },
  { key: "health_cert", en: "Health Certificate", km: "វិញ្ញាបនបត្រសុខភាព", group: "onboarding" },
  { key: "nssf_card", en: "NSSF Card", km: "កាត ប.ស.ស", group: "onboarding" },
];

const LISTS = {
  education: { title: "Education Background", add: "Add Education", cols: [["from", "From", "month"], ["to", "To", "month"], ["level", "Level"], ["major", "Major"], ["school", "School name"], ["certificate", "Certificate"]] },
  training: { title: "Training Record", add: "Add Training", cols: [["from", "From", "date"], ["to", "To", "date"], ["topic", "Topic"], ["result", "Result"], ["trainer", "Trainer"]] },
  experience: { title: "Work Experience", add: "Add Experience", cols: [["from", "From", "month"], ["to", "To", "month"], ["position", "Position"], ["salary", "Salary ($)"], ["company", "Company"]] },
  family: { title: "Family Members", add: "Add Family Member", cols: [["relation", "Relation"], ["name", "Name"], ["dob", "Date of birth", "date"], ["occupation", "Occupation"]] },
  contacts: { title: "Contact Registry", add: "Add Contact", cols: [["relation", "Relation"], ["name", "Name"], ["phone", "Phone"], ["email", "Email"]] },
  awards: { title: "Awards & Rewards", add: "Add Award", cols: [["date", "Date", "date"], ["body", "Awarding body"], ["name", "Award name"]] },
  languages: { title: "Language Proficiency", add: "Add Language", cols: [["language", "Language"], ["reading", "Reading", LEVELS], ["writing", "Writing", LEVELS], ["speaking", "Speaking / listening", LEVELS]] },
};

const FORM_TABS = [
  { id: "personal", label: "Personal Info", icon: UserRound },
  { id: "working", label: "Working Info", icon: Briefcase },
  { id: "contract", label: "Contract", icon: FileSignature },
  { id: "custom", label: "Custom Field", icon: Settings2 },
  { id: "education", label: "Education", icon: GraduationCap, list: true },
  { id: "training", label: "Training", icon: ClipboardList, list: true }, // not BookOpen/FileText: the top bar hides "training"/"document" buttons with those icons
  { id: "experience", label: "Experiences", icon: History, list: true },
  { id: "family", label: "Family", icon: Users, list: true },
  { id: "contacts", label: "Contact", icon: Phone, list: true },
  { id: "awards", label: "Award", icon: Medal, list: true },
  { id: "documents", label: "Documents", icon: FolderOpen },
  { id: "languages", label: "Language", icon: Languages, list: true },
  { id: "system", label: "System Info", icon: ListChecks },
];

const AVATAR_TONES = ["bg-sky-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500"];
const api = async (url, opts) => {
  const r = await fetch(url, opts);
  return r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
};
const json = (body, method = "POST") => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const get = (o, path) => path.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
const setIn = (o, path, v) => {
  const ks = path.split(".");
  const out = { ...o };
  let cur = out;
  ks.slice(0, -1).forEach((k) => { cur[k] = { ...(cur[k] || {}) }; cur = cur[k]; });
  cur[ks[ks.length - 1]] = v;
  return out;
};

function Avatar({ name, src, idx = 0, size = "w-10 h-10" }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) return <img src={src} alt="" onError={() => setBroken(true)} className={`${size} rounded-full object-cover border border-slate-200`} />;
  const initials = String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <div className={`${size} rounded-full ${AVATAR_TONES[idx % AVATAR_TONES.length]} text-white flex items-center justify-center font-bold text-sm shrink-0`}>{initials || "?"}</div>;
}

/* ───────── small field kit ───────── */
const inputCls = (miss) => `w-full h-9 rounded-lg border px-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-200 ${miss ? "border-rose-300 bg-rose-50/40" : "border-slate-300"}`;
function F({ label, req, miss, hint, span = 1, children }) {
  return (
    <label className={`block ${span === 2 ? "col-span-2" : span === 4 ? "col-span-full" : ""}`}>
      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-600 mb-1">
        {label}{req && <span className="text-rose-500">*</span>}
        {miss && <span className="text-[9px] font-bold tracking-wide rounded bg-rose-100 text-rose-600 px-1 py-px">MISSING</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">{hint}</span>}
    </label>
  );
}
function Section({ title, children, cols = 4 }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">{title}</h3>
      <div className={`grid gap-x-4 gap-y-3 ${cols === 3 ? "grid-cols-2 lg:grid-cols-3" : cols === 2 ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4"}`}>{children}</div>
    </section>
  );
}

function RecordList({ cfg, rows, onChange }) {
  const add = () => onChange([...(rows || []), {}]);
  const upd = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const del = (i) => onChange(rows.filter((_, j) => j !== i));
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center px-4 py-3 border-b border-slate-100">
        <h3 className="font-bold text-slate-800">{cfg.title}</h3>
        <button onClick={add} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-3 py-1.5 text-sm font-semibold hover:bg-blue-700"><Plus size={15} /> {cfg.add}</button>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
          <tr>{cfg.cols.map(([k, l]) => <th key={k} className="text-left px-3 py-2">{l}</th>)}<th className="w-10" /></tr>
        </thead>
        <tbody>
          {(!rows || !rows.length) && <tr><td colSpan={cfg.cols.length + 1} className="px-4 py-6 text-center text-slate-400">No records yet — use “{cfg.add}”.</td></tr>}
          {(rows || []).map((r, i) => (
            <tr key={i} className="border-t border-slate-100">
              {cfg.cols.map(([k, , kind]) => (
                <td key={k} className="px-2 py-1.5">
                  {Array.isArray(kind) ? (
                    <select className={inputCls()} value={r[k] || ""} onChange={(e) => upd(i, k, e.target.value)}>
                      <option value="">—</option>{kind.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input type={kind || "text"} className={inputCls()} value={r[k] || ""} onChange={(e) => upd(i, k, e.target.value)} />
                  )}
                </td>
              ))}
              <td className="px-2"><button onClick={() => del(i)} className="text-slate-400 hover:text-rose-600" title="Remove"><Trash2 size={16} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AddressRow({ value = {}, onChange, withLine }) {
  const v = value || {};
  const set = (k, x) => onChange({ ...v, [k]: x });
  return (
    <>
      <F label="Province">
        <select className={inputCls()} value={v.province || ""} onChange={(e) => set("province", e.target.value)}>
          <option value="">Select province</option>
          {v.province && !PROVINCES.some(([, en]) => en === v.province) && <option value={v.province}>{v.province}</option>}
          {PROVINCES.map(([km, en]) => <option key={en} value={en}>{km} ({en})</option>)}
        </select>
      </F>
      <F label="District"><input className={inputCls()} value={v.district || ""} onChange={(e) => set("district", e.target.value)} /></F>
      <F label="Commune"><input className={inputCls()} value={v.commune || ""} onChange={(e) => set("commune", e.target.value)} /></F>
      <F label="Village"><input className={inputCls()} value={v.village || ""} onChange={(e) => set("village", e.target.value)} /></F>
      {withLine && <F label="Street / house (from JOIN)" span={4}><input className={inputCls()} value={v.line || ""} onChange={(e) => set("line", e.target.value)} /></F>}
    </>
  );
}

/* ───────── the form ───────── */
/* Masked document number: only the last 4 characters are ever shown. */
const maskDoc = (x) => { const t = String(x || "").replace(/\s/g, ""); return t ? `•••••${t.slice(-4)}` : "—"; };
const DOC_KEYS = ["id_card", "nssf_no", "workbook_no", "medical_no", "passport_no", "visa_no", "residence_no", "work_permit_no", "police_no", "report_order_no"];

function InductionForm({ start, refs, onClose, onSaved, profile }) {
  const [rec, setRec] = useState(start);
  const [data, setData] = useState(start.data || {});
  const [tab, setTab] = useState(() => (profile ? (FORM_TABS.some((t) => t.id === profile.tab) ? profile.tab : "personal") : (start.data && start.data.last_tab && start.status !== "complete") ? start.data.last_tab : "personal"));
  const readOnly = !!(profile && profile.readOnly);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(() => (profile && profile.saved ? { text: "Saved — Employee Profile updated." } : null));
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef(null);
  const [upKey, setUpKey] = useState(null);

  const missing = useMemo(() => {
    const req = { name_en: "personal", sex: "personal", dob: "personal", phone: "personal", id_card: "personal", start_date: "working", department: "working", position: "working", contract_type: "contract", basic_salary: "contract" };
    return Object.entries(req).filter(([k]) => data[k] === undefined || data[k] === null || String(data[k]).trim() === "").map(([k, t]) => ({ key: k, tab: t }));
  }, [data]);
  const missOn = (k) => missing.some((m) => m.key === k);
  const missTabs = useMemo(() => new Set(missing.map((m) => m.tab)), [missing]);

  const v = (path) => get(data, path) ?? "";
  const set = (path, val) => { setData((d) => setIn(d, path, val)); setDirty(true); };
  const txt = (path, props = {}) => <input className={inputCls(props.req && missOn(path))} value={v(path)} onChange={(e) => set(path, e.target.value)} {...props} req={undefined} />;
  const num = (path) => <input type="number" step="0.01" className={inputCls(missOn(path))} value={v(path)} onChange={(e) => set(path, e.target.value === "" ? "" : Number(e.target.value))} />;
  const date = (path, type = "date") => <input type={type} className={inputCls(missOn(path))} value={v(path)} onChange={(e) => set(path, e.target.value)} />;
  const sel = (path, opts, ph = "Select…") => (
    <select className={inputCls(missOn(path))} value={v(path)} onChange={(e) => set(path, e.target.value)}>
      <option value="">{ph}</option>
      {opts.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
    </select>
  );
  const chips = (path, opts) => (
    <div className="flex flex-wrap gap-1.5">
      {opts.map(([val, label]) => (
        <button key={val} type="button" onClick={() => set(path, val)} className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${v(path) === val ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300 text-slate-600 hover:border-blue-300"}`}>{label}</button>
      ))}
    </div>
  );

  const save = useCallback(async (quiet) => {
    setBusy(true);
    const r = await api("/api/induction", json({ no: rec.no || undefined, candidate_no: rec.candidate_no || undefined, data: { ...data, last_tab: tab } }));
    setBusy(false);
    if (!r.ok) { setMsg({ bad: true, text: r.error || "Could not save." }); return null; }
    setRec(r.item); setDirty(false);
    if (!quiet) setMsg({ text: `Saved ${r.item.no}` });
    onSaved && onSaved();
    return r.item;
  }, [rec, data, onSaved]);

  const complete = async () => {
    const cur = dirty || !rec.no ? await save(true) : rec;
    if (!cur) return;
    if (missing.length) { setMsg({ bad: true, text: `Fill the ${missing.length} MISSING field(s) first.` }); setTab(missing[0].tab); return; }
    setBusy(true);
    const r = await api("/api/induction", json({ no: cur.no, action: "complete" }));
    setBusy(false);
    if (!r.ok) { setMsg({ bad: true, text: r.error || "Could not complete." }); if (r.missing?.[0]) setTab(r.missing[0].tab); return; }
    setRec((x) => ({ ...x, status: "complete", employee_no: r.employee_no }));
    setData((d) => ({ ...d, emp_status: "Active Staff" }));
    setMsg({ text: `Profile activated — ${r.employee_no} is now Active Staff. Opening Employee Profile…` });
    onSaved && onSaved();
    setTimeout(() => onClose(r.employee_no), 900);
  };

  const discard = async () => {
    if (rec.status === "complete") return onClose();
    if (!window.confirm("Discard this induction? Nothing will be kept.")) return;
    if (rec.no) await api(`/api/induction?no=${rec.no}`, { method: "DELETE" });
    onSaved && onSaved();
    onClose();
  };

  const upload = async (doc, file) => {
    if (!file) return;
    const cur = rec.no ? rec : await save(true);
    if (!cur) return;
    const fd = new FormData();
    fd.append("no", cur.no); fd.append("doc", doc); fd.append("file", file);
    setBusy(true);
    const r = await api("/api/induction/doc", { method: "POST", body: fd });
    setBusy(false);
    if (!r.ok) return setMsg({ bad: true, text: r.error || "Upload failed." });
    setRec((x) => ({ ...x, no: cur.no, documents: { ...(x.documents || {}), [doc]: r.file } }));
    setMsg({ text: "Uploaded." });
  };
  const pick = (doc) => { setUpKey(doc); fileRef.current && (fileRef.current.value = "", fileRef.current.click()); };
  const docUrl = (doc) => `/api/induction/doc?no=${rec.no}&doc=${doc}`;
  const photoSrc = rec.documents?.photo ? docUrl("photo") : data.photo_id ? `/api/join/file?id=${data.photo_id}` : null;

  const positions = refs.titles.filter((t) => t.active !== false);
  const deptOptions = [...new Set([...refs.depts, ...(data.department ? [data.department] : [])])];

  const body = () => {
    switch (tab) {
      case "personal":
        return (
          <div className="space-y-3">
            <Section title="Basic information">
              <F label="Employee code" hint={profile ? "Employee ID" : "System generated on activation"}><input className={inputCls()} value={profile ? profile.emp : rec.employee_no || "AUTO"} disabled /></F>
              <F label="Name (English)" req miss={missOn("name_en")}>{txt("name_en")}</F>
              <F label="Name (Khmer)">{txt("name_kh")}</F>
              <F label="Gender" req miss={missOn("sex")}>{sel("sex", [["M", "Male"], ["F", "Female"], ["O", "Other"]])}</F>
              <F label="Date of birth" req miss={missOn("dob")} hint="Min. 18 years old">{date("dob")}</F>
              <F label="Nationality">{sel("nationality", NATIONALITIES)}</F>
              <F label="Marital status" hint="Dependent spouse = 0.5 tax deduction">{sel("marital", ["Single", "Married", "Divorced", "Widowed"])}</F>
              <F label="Education level">{sel("education_level", EDU)}</F>
              <F label="Eligible children (tax)" hint="0.5 deduction per child">{num("children_eligible")}</F>
              <F label="Total children (HR record)">{num("children_total")}</F>
            </Section>
            <Section title="Place of birth"><AddressRow value={data.pob} onChange={(x) => set("pob", x)} /></Section>
            <Section title="Contact">
              <F label="Phone" req miss={missOn("phone")}>{txt("phone")}</F>
              <F label="Email">{txt("email")}</F>
              <F label="Telegram">{txt("telegram")}</F>
              <F label="Attendance report">
                <label className="flex items-center gap-2 h-9 text-sm"><input type="checkbox" checked={!!data.email_attendance} onChange={(e) => set("email_attendance", e.target.checked)} /> Auto-send by email</label>
              </F>
            </Section>
            <Section title="Present address"><AddressRow value={data.present} onChange={(x) => set("present", x)} withLine /></Section>
            <Section title="Permanent address">
              <F label="" span={4}><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!data.perm_same} onChange={(e) => set("perm_same", e.target.checked)} /> Same as present address</label></F>
              {!data.perm_same && <AddressRow value={data.permanent} onChange={(x) => set("permanent", x)} />}
            </Section>
            <Section title="Primary emergency contact (from JOIN alternative contact)">
              <F label="Name">{txt("emergency.name")}</F>
              <F label="Relationship">{txt("emergency.relation")}</F>
              <F label="Tel">{txt("emergency.tel")}</F>
              <F label="Address">{txt("emergency.address")}</F>
            </Section>
            <Section title="Identity documents">
              {profile ? DOC_KEYS.map((k) => {
                const label = { id_card: "ID card number", nssf_no: "NSSF number", workbook_no: "Work book no.", medical_no: "Medical cert no.", passport_no: "Passport no.", visa_no: "Visa no.", residence_no: "Residence cert no.", work_permit_no: "Work permit no.", police_no: "Police clearance no.", report_order_no: "Report order no." }[k];
                return (
                  <F key={k} label={label} hint={readOnly ? undefined : "Hidden — type a new number to replace it"}>
                    <div className="flex gap-1.5">
                      <input className={`${inputCls()} font-mono bg-slate-50`} value={maskDoc(data[k])} disabled />
                      {!readOnly && <input className={`${inputCls()} font-mono`} placeholder="replace…" autoComplete="off" value={(data._replace || {})[k] || ""} onChange={(e) => set(`_replace.${k}`, e.target.value)} />}
                    </div>
                  </F>
                );
              }) : <>
              <F label="ID card number" req miss={missOn("id_card")}>{txt("id_card")}</F>
              <F label="NSSF number" hint="1234567-8907655-ត">
                <input className={inputCls()} value={v("nssf_no")} onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9A-Za-zក-៿]/g, "");
                  const parts = [raw.slice(0, 7), raw.slice(7, 14), raw.slice(14, 15)].filter(Boolean);
                  set("nssf_no", parts.join("-"));
                }} />
              </F>
              {[["workbook_no", "Work book no."], ["medical_no", "Medical cert no."], ["passport_no", "Passport no."], ["visa_no", "Visa no."], ["residence_no", "Residence cert no."], ["work_permit_no", "Work permit no."], ["police_no", "Police clearance no."], ["report_order_no", "Report order no."]].map(([k, l]) => <F key={k} label={l}>{txt(k)}</F>)}
              </>}
            </Section>
          </div>
        );
      case "working": {
        const shift = refs.shifts.find((s) => s.id === data.shift_id);
        return (
          <div className="space-y-3">
            <Section title="Position">
              <F label="Start date (join date)" req miss={missOn("start_date")}>{date("start_date")}</F>
              <F label="Department" req miss={missOn("department")}>{sel("department", deptOptions)}</F>
              <F label="Section / line">{sel("section", ["Line-1", "Line-2", "Line-3", "Office"])}</F>
              <F label="Position" req miss={missOn("position")} hint="From HR Settings › Job titles">
                <select className={inputCls(missOn("position"))} value={v("position")} onChange={(e) => {
                  const t = positions.find((x) => x.en === e.target.value);
                  set("position", e.target.value);
                  if (t && !data.department) set("department", t.dept);
                }}>
                  <option value="">Select position</option>
                  {data.position && !positions.some((t) => t.en === data.position) && <option value={data.position}>{data.position}</option>}
                  {[...new Set(positions.map((t) => t.dept))].map((d) => (
                    <optgroup key={d} label={d}>{positions.filter((t) => t.dept === d).map((t) => <option key={t.key} value={t.en}>{t.km} · {t.en}</option>)}</optgroup>
                  ))}
                </select>
              </F>
              <F label="Role (org chart level)" span={2}>{sel("role", ROLES)}</F>
              <F label="Supervisor" span={2}>{sel("supervisor", refs.people.map((p) => [p.no, `${p.name_en || p.name_kh} · ${p.section || ""} (${p.no})`]))}</F>
            </Section>
            <Section title="Calendar, NSSF & payroll">
              <F label="Working calendar" span={2}>{chips("calendar", CALENDARS)}</F>
              <F label="NSSF status">{sel("nssf_status", [["eligible", "Eligible (2% deduction)"], ["not", "Not eligible"]])}</F>
              <F label="Normal payroll" hint="Excluded = NSSF & exports only">{sel("payroll_status", [["included", "Included in normal payroll"], ["excluded", "Excluded (Director / NSSF only)"]])}</F>
              <F label="Seniority allowance" hint="$2–$11/month after 1 year">{sel("seniority_allow", [["eligible", "Eligible"], ["not", "Not eligible"]])}</F>
              <F label="Annual leave start">{date("leave_start")}</F>
              <F label="Annual leave policy">{sel("leave_policy", [["standard", "Standard (18–20 days/year)"], ["none", "No annual leave"]])}</F>
              <F label="Payroll group">{sel("payroll_group", PAY_GROUPS)}</F>
            </Section>
            <Section title="Attendance">
              <F label="Attendance rule (shift)" span={2} hint="From HR Settings › Shifts">
                {sel("shift_id", refs.shifts.map((s) => [s.id, `${s.en} · ${s.km} · ${s.start}–${s.end}`]))}
              </F>
              <F label="Shift days">{shift ? <div className="h-9 flex items-center text-sm text-slate-600">{(shift.days || []).map((d) => d.slice(0, 2)).join(" ")}</div> : <div className="h-9 flex items-center text-sm text-slate-400">—</div>}</F>
              <F label="Payroll approval"><label className="flex items-center gap-2 h-9 text-sm"><input type="checkbox" checked={!!data.ignore_att_approval} onChange={(e) => set("ignore_att_approval", e.target.checked)} /> Ignore attendance approval</label></F>
            </Section>
            <Section title="Manual adjustments (Benefit & Deduction)">
              <F label="Manual bonus ($)">{num("adj.bonus")}</F>
              <F label="Retro pay (ប៉ូវម៉ោង, hrs)">{num("adj.retro_hours")}</F>
              <F label="Mid-month deduction ($)">{num("adj.mid_month")}</F>
              <F label="Other deduction ($)">{num("adj.other_ded")}</F>
              <F label="Union fee 1 ($)">{num("adj.union1")}</F>
              <F label="Union fee 2 ($)">{num("adj.union2")}</F>
              <F label="Union fee 3 ($)">{num("adj.union3")}</F>
            </Section>
          </div>
        );
      }
      case "contract": {
        const grade = refs.grades.find((g) => g.code === data.pay_grade);
        return (
          <div className="space-y-3">
            <Section title="Current contract">
              <F label="Contract type" req miss={missOn("contract_type")} span={4}>{chips("contract_type", CONTRACTS)}</F>
              <F label="Duration (months)">{num("duration_months")}</F>
              <F label="Employer notice (days)" hint="FDC ≤ 6 months: no notice needed">{num("notice_days")}</F>
              <F label="Start date">{date("c_start")}</F>
              <F label="End date">{date("c_end")}</F>
              <F label="Reference date (original join)" hint="Seniority across renewals">{date("ref_date")}</F>
            </Section>
            <Section title="Salary">
              <F label="Basic salary ($)" req miss={missOn("basic_salary")} hint="Used by payroll">{num("basic_salary")}</F>
              <F label="Salary grade" hint={grade ? `$${grade.from}–$${grade.to} / month` : "From HR Settings › Pay grades"}>{sel("pay_grade", refs.grades.map((g) => [g.code, `${g.code} · ${g.en}`]))}</F>
              <F label="Planned next salary ($)">{num("next_salary")}</F>
              <F label="Tax responsibility">{sel("tax_by", [["company", "Company pays (no deduction)"], ["employee", "Employee pays (deduct)"]])}</F>
            </Section>
            <Section title="Legal & compliance (Cambodia law)">
              <F label="Severance pay (5%)">{sel("severance", [["eligible", "Eligible (5% at end)"], ["now", "Pay now (one-time)"], ["custom", "Custom amount"], ["not", "Not eligible"]])}</F>
              <F label="Seniority pay (UDC)" hint="7.5 days in Jun / Dec">{sel("seniority_pay", [["eligible", "Eligible"], ["now", "Pay now (one-time)"], ["not", "Not eligible"]])}</F>
              <F label="Unused leave payout">{sel("leave_payout", [["eligible", "Eligible (on contract end)"], ["now", "Pay now (one-time)"], ["not", "Not eligible"]])}</F>
              <F label="Company signature on print"><label className="flex items-center gap-2 h-9 text-sm"><input type="checkbox" checked={!!data.print_blank_sig} onChange={(e) => set("print_blank_sig", e.target.checked)} /> Leave empty (sign by hand)</label></F>
            </Section>
            <Section title="Allowances & benefits ($ / month)">
              <F label="Transport & housing">{num("allow.transport_housing")}</F>
              <F label="Attendance bonus" hint="Standard $10">{num("allow.attendance")}</F>
              <F label="Full attendance bonus" hint="Standard $5">{num("allow.full_attendance")}</F>
              <F label="Group bonus">{num("allow.group")}</F>
              <F label="Meal">
                <div className="flex gap-2">{num("allow.meal")}<select className={inputCls()} value={v("allow.meal_mode")} onChange={(e) => set("allow.meal_mode", e.target.value)}><option value="cash">💰 Cash</option><option value="food">🍱 Factory food</option></select></div>
              </F>
              <F label="Living allowance">{num("allow.living")}</F>
              <F label="Communication">{num("allow.communication")}</F>
              <F label="Other allowance">{num("allow.other")}</F>
              <F label="Child #1 start" hint="$9/month · 18 + 18 months">{date("child1")}</F>
              <F label="Child #2 start">{date("child2")}</F>
              <F label="Child #3 start">{date("child3")}</F>
              <F label="Meeting hours">
                <div className="flex gap-2"><select className={inputCls()} value={v("meeting_enabled") ? "1" : ""} onChange={(e) => set("meeting_enabled", !!e.target.value)}><option value="">Off</option><option value="1">On</option></select>{data.meeting_enabled ? <>{num("meeting_hours")}{num("meeting_rate")}</> : null}</div>
              </F>
              <F label="Contract notes" span={4}><textarea rows={2} className={`${inputCls()} h-auto py-2`} value={v("contract_notes")} onChange={(e) => set("contract_notes", e.target.value)} /></F>
            </Section>
          </div>
        );
      }
      case "custom":
        return (
          <div className="space-y-3">
            <Section title="Bank information">
              <F label="Account name (EN)">{txt("bank_name_en")}</F>
              <F label="Account no (USD)">{txt("bank_no_usd")}</F>
              <F label="Account name (KH)">{txt("bank_name_kh")}</F>
              <F label="Account no (KHR)">{txt("bank_no_khr")}</F>
            </Section>
            <Section title="Other details">
              <F label="Worker type">{sel("worker_type", ["Direct", "Indirect"])}</F>
              <F label="ID card (IE)">{txt("ie_card")}</F>
              <F label="Sewing skill grade">{sel("sewing_grade", ["Grade A", "Grade B", "Grade C"])}</F>
              <F label="Father name (optional)">{txt("father_name")}</F>
              <F label="Mother name (optional)">{txt("mother_name")}</F>
            </Section>
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Skills (HR Settings › Skills)</h3>
              <div className="flex flex-wrap gap-1.5">
                {refs.skills.map((s) => {
                  const on = (data.skills || []).includes(s.key);
                  return <button key={s.key} type="button" onClick={() => set("skills", on ? data.skills.filter((x) => x !== s.key) : [...(data.skills || []), s.key])} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${on ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 text-slate-600 hover:border-emerald-300"}`}>{s.en} · {s.km}</button>;
                })}
              </div>
            </section>
          </div>
        );
      case "documents":
        return (
          <div className="rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500"><tr><th className="text-left px-4 py-2">Document</th><th className="text-left px-4 py-2">Group</th><th className="text-left px-4 py-2">Status</th><th className="text-right px-4 py-2">File</th></tr></thead>
              <tbody>
                {DOCS.map((d) => {
                  const f = rec.documents?.[d.key];
                  return (
                    <tr key={d.key} className="border-t border-slate-100">
                      <td className="px-4 py-2"><div className="font-semibold text-slate-800">{d.en}</div><div className="text-[12px] text-slate-500">{d.km}</div></td>
                      <td className="px-4 py-2"><span className={`text-[10px] font-bold tracking-wide rounded px-1.5 py-0.5 ${d.group === "compliance" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{d.group.toUpperCase()}</span></td>
                      <td className="px-4 py-2">
                        {f ? <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-0.5">UPLOADED</span>
                          : d.group === "compliance" ? <span className="text-[11px] font-bold rounded border border-amber-200 bg-amber-50 text-amber-700 px-2 py-0.5">TO SIGN</span>
                          : <span className="text-[11px] font-bold rounded border border-rose-200 bg-rose-50 text-rose-600 px-2 py-0.5">MISSING</span>}
                      </td>
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        {f && <a href={docUrl(d.key)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 mr-2 text-blue-600 font-semibold"><Eye size={15} /> View</a>}
                        <button onClick={() => pick(d.key)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:border-blue-300"><Upload size={14} /> {f ? "Replace" : "Upload"}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      case "system":
        return (
          <div className="space-y-3">
            <Section title="Employment status">
              <F label="Status" span={2}>{sel("emp_status", EMP_STATUS)}</F>
              <F label="Public profile (social)" span={2}>{txt("social")}</F>
              <F label="Admin notes / remarks" span={4}><textarea rows={3} className={`${inputCls()} h-auto py-2`} value={v("admin_notes")} onChange={(e) => set("admin_notes", e.target.value)} /></F>
            </Section>
            <Section title="System account & signature">
              <F label="System account" span={2} hint="Digital induction login: [Code] [Name] · password = employee ID">{txt("account_user", { placeholder: rec.employee_no ? `${rec.employee_no} ${data.name_en || ""}` : "Created on activation" })}</F>
              <F label="Employee signature" span={2} hint="PNG or JPG on white or transparent background">
                <div className="flex items-center gap-3 h-9">
                  {rec.documents?.signature ? <img src={docUrl("signature")} alt="signature" className="h-9 border rounded bg-white" /> : <span className="text-sm text-slate-400">No signature</span>}
                  <button onClick={() => pick("signature")} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-semibold text-slate-700"><Upload size={14} /> Upload</button>
                </div>
              </F>
            </Section>
          </div>
        );
      default:
        return LISTS[tab] ? <RecordList cfg={LISTS[tab]} rows={data[tab] || []} onChange={(rows) => set(tab, rows)} /> : null;
    }
  };

  const done = rec.status === "complete";
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-slate-50">
      <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => upload(upKey, e.target.files?.[0])} />
      {/* header strip */}
      <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex items-center gap-3">
        {profile && <button onClick={profile.onBack} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-3 py-2 text-sm font-bold mr-1">← Back</button>}
        <button onClick={() => !profile && pick("photo")} title={profile ? "" : "Change photo"} className="relative group">
          <Avatar name={data.name_en} src={photoSrc} size="w-11 h-11" />
          <span className="absolute inset-0 rounded-full bg-black/40 text-white text-[9px] font-bold hidden group-hover:flex items-center justify-center">PHOTO</span>
        </button>
        <div className="min-w-0">
          <div className="font-bold text-slate-900 truncate">{data.name_en || "New employee"} {data.name_kh && <span className="font-normal text-slate-500">· {data.name_kh}</span>}</div>
          <div className="text-[12px] text-slate-500 truncate">
            {profile ? `Employee Information · ${profile.emp} · ${COMPANY}${data.position ? ` · ${data.position}` : ""}` : <>Master Personnel Induction · {COMPANY}{data.position ? ` · ${data.position}` : ""}{rec.candidate_no ? ` · from ${rec.candidate_no}` : ""}{rec.no ? ` · ${rec.no}` : ""}</>}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {profile ? <span className={`text-[11px] font-bold rounded border px-2 py-1 ${profile.former ? "border-slate-200 bg-slate-50 text-slate-600" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{profile.former ? "FORMER STAFF" : "ACTIVE STAFF"} · {profile.emp}</span>
            : done ? <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-1">ACTIVE STAFF · {rec.employee_no}</span>
            : missing.length ? <span className="text-[11px] font-bold rounded border border-rose-200 bg-rose-50 text-rose-600 px-2 py-1 inline-flex items-center gap-1"><AlertTriangle size={13} /> {missing.length} MISSING</span>
            : <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-1">READY TO ACTIVATE</span>}
          <button onClick={profile ? profile.onBack : onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700" title="Close"><X size={18} /></button>
        </div>
      </div>
      {/* tabs */}
      <div className="bg-white border-b border-slate-200 px-3 flex flex-wrap">
        {FORM_TABS.map((t) => {
          const on = tab === t.id;
          const count = t.list ? (data[t.id] || []).length : t.id === "documents" ? Object.keys(rec.documents || {}).filter((k) => DOCS.some((d) => d.key === k)).length : 0;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-semibold border-b-2 -mb-px ${on ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <t.icon size={15} /> {t.label}
              {count > 0 && <span className="text-[11px] text-slate-400">({count})</span>}
              {missTabs.has(t.id) && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
            </button>
          );
        })}
      </div>
      {/* body */}
      <div className="flex-1 overflow-y-auto p-4">{readOnly ? <fieldset disabled className="contents [&_input]:bg-slate-50 [&_select]:bg-slate-50">{body()}</fieldset> : body()}</div>
      {/* sticky footer */}
      {profile ? (
      <div className="bg-white border-t border-slate-200 pl-5 pr-32 py-2.5 flex items-center gap-3">
        <button onClick={profile.onBack} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">← Back to list</button>
        {msg && <span className={`text-sm ${msg.bad ? "text-rose-600" : "text-emerald-700"}`}>{msg.text}</span>}
        <div className="ml-auto flex items-center gap-2">
          {readOnly ? (
            !profile.former && <button onClick={profile.onEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold hover:bg-blue-700"><Settings2 size={15} /> Edit</button>
          ) : (<>
            <button onClick={profile.onCancel} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>
            <button onClick={() => {
              const rp = data._replace || {};
              const next = { ...data };
              Object.entries(rp).forEach(([k, x]) => { if (String(x || "").trim()) next[k] = String(x).trim(); });
              delete next._replace;
              profile.onSave(next);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold hover:bg-blue-700"><Save size={15} /> Save</button>
          </>)}
        </div>
      </div>
      ) : (
      <div className="bg-white border-t border-slate-200 pl-5 pr-32 py-2.5 flex items-center gap-3">
        <button onClick={discard} className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm font-semibold hover:bg-rose-100">{done ? "Close" : "Discard induction"}</button>
        {msg && <span className={`text-sm ${msg.bad ? "text-rose-600" : "text-emerald-700"}`}>{msg.text}</span>}
        <div className="ml-auto flex items-center gap-2">
          <button disabled={busy} onClick={() => save(false)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Save size={15} /> Save draft</button>
          <button disabled={busy || done} onClick={complete} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold hover:bg-blue-700 disabled:opacity-50"><CheckCircle2 size={16} /> {done ? "Profile active" : "Complete induction & activate profile"}</button>
        </div>
      </div>
      )}
    </div>
  );
}

/* ───────── Employee Information: full form for one employee (view / edit) ───────── */
const PROFILE_LS = (emp) => `yhr-emp-profile:${emp}`;
const LIST_EDITS = "yhr-employee-master-edits";
const fnv = (x) => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const NAT_NAME = { KH: "Cambodian", CN: "Chinese", VN: "Vietnamese", PH: "Filipino", MY: "Malaysian", TH: "Thai", LK: "Sri Lankan", KR: "Korean" };
const DISTRICTS = ["Chbar Ampov", "Dangkao", "Sen Sok", "Mean Chey", "Por Senchey", "Ta Khmau", "Kien Svay", "Ang Snuol"];
const PROD_DEPTS = ["Sewing", "Cutting", "Finishing", "Packing", "QC", "Warehouse", "Maintenance"];

function profileData(p, ind) {
  const h = fnv(p.no);
  const prod = PROD_DEPTS.includes(p.section);
  const role = { manager: "management", management: "management", supervisor: "supervisor", leader: "leader", line_leader: "leader" }[String(p.role || p.skill_grade || "")] || "officer";
  const ct = { udc: "udc", fdc: "fdc", intern: "internship", probation: "probation" }[contractKind(p)] || "udc";
  const surname = String(p.name_en || "").split(/\s+/)[0] || "Sok";
  const base = {
    name_en: p.name_en || "", name_kh: p.name_kh || "", sex: p.sex || "", dob: p.dob || "",
    nationality: NAT_NAME[p.nationality] || p.nationality || "Cambodian",
    marital: h % 3 === 0 ? "Married" : "Single", education_level: h % 4 === 0 ? "associate" : "diploma",
    children_eligible: h % 3 === 0 ? (h >> 4) % 3 : 0, children_total: h % 3 === 0 ? (h >> 4) % 3 : 0,
    pob: { province: PROVINCES[h % PROVINCES.length][1], district: "", commune: "", village: "" },
    phone: p.phone || `+855 12 000 ${String(1000 + (h % 8999))}`, email: p.email || "", telegram: "",
    present: { province: "Phnom Penh", district: DISTRICTS[h % DISTRICTS.length], commune: `Sangkat ${1 + (h % 4)}`, village: `Phum ${1 + ((h >> 3) % 9)}`, line: `#${10 + (h % 190)}, St. ${100 + ((h >> 5) % 500)}` },
    perm_same: true,
    emergency: { name: `${surname} Sokha`, relation: h % 2 ? "Mother" : "Sister", tel: `+855 17 000 ${String(1000 + ((h >> 7) % 8999))}`, address: "Same as present address" },
    id_card: String(100000000 + (h % 899999999)), nssf_no: p.nssf_no || `${1000000 + (h % 8999999)}-${2000000 + ((h >> 3) % 7999999)}-1`,
    start_date: p.hire_date || "", department: p.section || "", section: p.line || "", position: p.position || "", role,
    calendar: "mon_sat", nssf_status: "eligible", payroll_status: "included", seniority_allow: "eligible", leave_policy: "standard",
    payroll_group: prod ? "Production" : "Office", shift_id: prod ? "day" : "office",
    contract_type: ct, c_start: p.hire_date || "", ref_date: p.hire_date || "", basic_salary: prod ? 210 : 260, tax_by: "employee",
    severance: "eligible", seniority_pay: "eligible", leave_payout: "eligible", allow: { attendance: 10, full_attendance: 5, meal_mode: "cash" },
    worker_type: p.worker_class || (["Sewing", "Cutting", "Finishing", "Packing"].includes(p.section) ? "Direct" : "Indirect"),
    emp_status: p.former ? "Resigned" : "Active Staff",
    education: [{ level: "High school", school: "Demo High School", from: "2010-09", to: "2013-07" }],
    family: [{ relation: h % 2 ? "Mother" : "Sister", name: `${surname} Sokha` }],
    languages: [{ language: "Khmer", reading: "Native", writing: "Native", speaking: "Native" }],
  };
  return { ...base, ...((ind && ind.data) || {}) };
}

function EmployeeProfileForm({ emp, tab, mode, refs }) {
  const navigate = useNavigate();
  const [state, setState] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const [a, r] = await Promise.all([api("/api/workforce-master"), api("/api/hr-resignations")]);
      let p = (a.items || []).find((x) => x.no === emp);
      if (!p) {
        const x = (r.items || []).find((y) => (y.employee_no || y.no) === emp);
        if (x) p = { no: emp, name_en: x.name_en, name_kh: x.name_kh, sex: x.sex, section: x.department, line: x.line, position: x.position, hire_date: x.join_date, contract_type: "fixed", nationality: "KH", former: true };
      }
      if (!p) { if (live) setState({ missing: true }); return; }
      const ind = p.induction_no ? (await api(`/api/induction?no=${encodeURIComponent(p.induction_no)}`)).item : null;
      // Saved edits live on the workforce record (profile); replaced document numbers stay in this browser only.
      let docs = {};
      try { docs = JSON.parse(localStorage.getItem(PROFILE_LS(emp)) || "{}"); } catch { docs = {}; }
      if (live) setState({ p, data: { ...profileData(p, ind), ...(p.profile || {}), ...docs }, documents: (ind && ind.documents) || {} });
    })();
    return () => { live = false; };
  }, [emp]);

  const go = (m, t) => navigate(`/dashboard/onboarding?emp=${encodeURIComponent(emp)}&tab=${t || tab || "personal"}&mode=${m}`, { replace: true });
  const back = () => navigate("/dashboard/onboarding");
  if (!state) return <div className="p-10 text-center text-slate-500">Loading employee…</div>;
  if (state.missing) return <div className="p-10 text-center text-slate-500">Employee {emp} not found. <button className="text-blue-600 font-bold" onClick={back}>Back to list</button></div>;
  const save = async (data) => {
    if (state.p.former) return;
    const docs = {};
    const profile = {};
    Object.entries(data).forEach(([k, x]) => { if (DOC_KEYS.includes(k)) docs[k] = x; else profile[k] = x; });
    const code = Object.keys(NAT_NAME).find((c) => NAT_NAME[c] === data.nationality) || data.nationality;
    const r = await fetch("/api/workforce-master", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ no: emp, set: { name_en: data.name_en, name_kh: data.name_kh, sex: data.sex, dob: data.dob, phone: data.phone, email: data.email, position: data.position, section: data.department, line: data.section, nationality: code, profile } }),
    }).then((x) => x.json()).catch(() => ({ ok: false }));
    if (!r.ok) { window.alert(`Could not save: ${r.error || "network error"}`); return; }
    localStorage.setItem(PROFILE_LS(emp), JSON.stringify(docs));
    let edits = {};
    try { edits = JSON.parse(localStorage.getItem(LIST_EDITS) || "{}"); } catch { edits = {}; }
    delete edits[emp];
    localStorage.setItem(LIST_EDITS, JSON.stringify(edits));
    setState((st) => ({ ...st, p: { ...st.p, ...r.item }, data, savedAt: Date.now() }));
    go("view");
  };
  return (
    <InductionForm
      key={`${emp}-${mode}-${state.savedAt || 0}`}
      start={{ no: null, status: "complete", employee_no: emp, data: state.data, documents: state.documents }}
      refs={refs}
      onClose={back}
      profile={{
        emp, tab, former: !!state.p.former, readOnly: mode !== "edit",
        onBack: back, onEdit: () => go("edit"), onCancel: () => go("view"), onSave: save,
        saved: !!state.savedAt,
      }}
    />
  );
}

/* ───────── list page ───────── */
export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const [area, setArea] = useState(() => {
    const sp = new URLSearchParams(window.location.search);
    const v = sp.get("view");
    return v === "contracts" ? "contracts" : v === "resign" ? "resign" : "profile";
  });
  const empParam = new URLSearchParams(location.search).get("emp");
  // Links like ?view=resign&emp=… from Contract Management switch the top tab.
  useEffect(() => { const v = new URLSearchParams(location.search).get("view"); if (v === "resign" || v === "contracts") setArea(v); }, [location.search]);
  const [rows, setRows] = useState([]);
  const [cands, setCands] = useState([]);
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refs, setRefs] = useState({ titles: [], shifts: [], grades: [], skills: [], people: [], depts: [] });

  const load = useCallback(async () => {
    const [ind, c1, c2] = await Promise.all([
      api("/api/induction"),
      api("/api/candidates?stage=onboarding"),
      api("/api/candidates?stage=ready"),
    ]);
    setRows(ind.items || []);
    setCands([...(c1.items || []), ...(c2.items || [])]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    Promise.all([api("/api/job-titles"), api("/api/hr-shifts"), api("/api/hr-pay-grades"), api("/api/hr-skills"), api("/api/workforce-master?status=active")]).then(([t, s, g, k, w]) => {
      const people = w.items || [];
      setRefs({
        titles: t.items || [], shifts: s.items || [], grades: g.items || [], skills: k.items || [], people,
        depts: [...new Set([...people.map((p) => p.section).filter(Boolean), "Merchandising", "Admin", "Warehouse", "Maintenance", "Management"])].sort(),
      });
    });
  }, [load]);

  const openCandidate = useCallback(async (no) => {
    const r = await api(`/api/induction?candidate=${encodeURIComponent(no)}`);
    if (r.ok) setOpen(r.item);
  }, []);
  const openRecord = async (no) => {
    const r = await api(`/api/induction?no=${encodeURIComponent(no)}`);
    if (r.ok) setOpen(r.item);
  };
  const newBlank = () => setOpen({ no: null, candidate_no: null, status: "new", data: { nationality: "Cambodian", start_date: new Date().toISOString().slice(0, 10), role: "officer", calendar: "mon_sat", nssf_status: "eligible", payroll_status: "included", contract_type: "probation", perm_same: true, tax_by: "employee", emp_status: "Filling Forms" }, documents: {} });

  // Opened from Recruitment → Onboarding Confirm (?candidate=CAN-…)
  useEffect(() => {
    const c = new URLSearchParams(location.search).get("candidate");
    if (c) openCandidate(c);
  }, [location.search, openCandidate]);

  const byCand = useMemo(() => new Map(rows.filter((r) => r.candidate_no).map((r) => [r.candidate_no, r])), [rows]);
  const todo = useMemo(() => cands.filter((c) => !byCand.has(c.no)), [cands, byCand]);
  const drafts = rows.filter((r) => r.status === "draft");
  const completed = rows.filter((r) => r.status === "complete");

  const spNow = new URLSearchParams(location.search);
  if (!open && empParam && spNow.get("tab")) {
    return <EmployeeProfileForm emp={empParam} tab={spNow.get("tab")} mode={spNow.get("mode") === "edit" ? "edit" : "view"} refs={refs} />;
  }
  if (open) {
    return (
      <InductionForm
        key={open.no || open.candidate_no || "new"}
        start={open}
        refs={refs}
        onSaved={load}
        onClose={(emp) => {
          setOpen(null); load();
          if (typeof emp === "string" && emp) { setArea("profile"); navigate(`/dashboard/onboarding?emp=${encodeURIComponent(emp)}`, { replace: true }); }
          else { setArea("profile"); navigate("/dashboard/onboarding?view=onboarding", { replace: true }); }
        }}
      />
    );
  }

  const areaSwitch = (
    <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 shrink-0">
      {[["profile", "Employee Profile", Users], ["contracts", "Contract Management", FileSignature], ["resign", "Resign", UserMinus]].map(([id, label, Icon]) => (
        <button key={id} onClick={() => { setArea(id); navigate(id === "profile" ? "/dashboard/onboarding" : `/dashboard/onboarding?view=${id}`, { replace: true }); }} style={{ border: "1.5px solid #111" }} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold ${area === id ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
  if (area === "resign") return <ResignTracker areaSwitch={areaSwitch} />;
  if (area === "contracts") {
    return (
      <div className="bg-slate-50" style={{ minHeight: "calc(100vh - 56px)" }}>
        <div className="bg-white border-b border-slate-200 px-5 max-md:px-3 py-2 flex items-center max-md:flex-wrap gap-3 gap-y-1">{areaSwitch}<span className="text-[13px] text-slate-500">Probation · FDC · UDC contracts issued at onboarding — {COMPANY}</span></div>
        <ContractManagement />
      </div>
    );
  }
  // Employee Profile = master personnel list; onboarding (ready / in progress / new hires) lives inside it as status pills.
  const view = new URLSearchParams(location.search).get("view");
  return (
    <EmployeeMaster
      key={location.search || "list"}
      areaSwitch={areaSwitch}
      highlight={empParam}
      initialTab={view === "former" ? "former" : "active"}
      onb={{ todo, drafts, completed, loading }}
      steps={FORM_TABS}
      onStart={openCandidate}
      onContinue={openRecord}
      onAddEmployee={newBlank}
    />
  );
}
