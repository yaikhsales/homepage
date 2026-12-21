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
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  FileSignature,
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
  { id: "training", label: "Training", icon: BookOpen, list: true },
  { id: "experience", label: "Experiences", icon: History, list: true },
  { id: "family", label: "Family", icon: Users, list: true },
  { id: "contacts", label: "Contact", icon: Phone, list: true },
  { id: "awards", label: "Award", icon: Medal, list: true },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "languages", label: "Language", icon: Languages, list: true },
  { id: "system", label: "System Info", icon: ListChecks },
];

const LIST_TABS = [
  { id: "todo", label: "Ready to onboard", icon: ClipboardCheck },
  { id: "draft", label: "In progress", icon: FileText },
  { id: "complete", label: "Completed", icon: CheckCircle2 },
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
function InductionForm({ start, refs, onClose, onSaved }) {
  const [rec, setRec] = useState(start);
  const [data, setData] = useState(start.data || {});
  const [tab, setTab] = useState(() => ((start.data && start.data.last_tab && start.status !== "complete") ? start.data.last_tab : "personal"));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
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
    setMsg({ text: `Profile activated — ${r.employee_no} is now Active Staff.` });
    onSaved && onSaved();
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
              <F label="Employee code" hint="System generated on activation"><input className={inputCls()} value={rec.employee_no || "AUTO"} disabled /></F>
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
              <F label="ID card number" req miss={missOn("id_card")}>{txt("id_card")}</F>
              <F label="NSSF number" hint="1234567-8907655-ត">
                <input className={inputCls()} value={v("nssf_no")} onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9A-Za-zក-៿]/g, "");
                  const parts = [raw.slice(0, 7), raw.slice(7, 14), raw.slice(14, 15)].filter(Boolean);
                  set("nssf_no", parts.join("-"));
                }} />
              </F>
              {[["workbook_no", "Work book no."], ["medical_no", "Medical cert no."], ["passport_no", "Passport no."], ["visa_no", "Visa no."], ["residence_no", "Residence cert no."], ["work_permit_no", "Work permit no."], ["police_no", "Police clearance no."], ["report_order_no", "Report order no."]].map(([k, l]) => <F key={k} label={l}>{txt(k)}</F>)}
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
        <button onClick={() => pick("photo")} title="Change photo" className="relative group">
          <Avatar name={data.name_en} src={photoSrc} size="w-11 h-11" />
          <span className="absolute inset-0 rounded-full bg-black/40 text-white text-[9px] font-bold hidden group-hover:flex items-center justify-center">PHOTO</span>
        </button>
        <div className="min-w-0">
          <div className="font-bold text-slate-900 truncate">{data.name_en || "New employee"} {data.name_kh && <span className="font-normal text-slate-500">· {data.name_kh}</span>}</div>
          <div className="text-[12px] text-slate-500 truncate">
            Master Personnel Induction · {COMPANY}{data.position ? ` · ${data.position}` : ""}{rec.candidate_no ? ` · from ${rec.candidate_no}` : ""}{rec.no ? ` · ${rec.no}` : ""}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {done ? <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-1">ACTIVE STAFF · {rec.employee_no}</span>
            : missing.length ? <span className="text-[11px] font-bold rounded border border-rose-200 bg-rose-50 text-rose-600 px-2 py-1 inline-flex items-center gap-1"><AlertTriangle size={13} /> {missing.length} MISSING</span>
            : <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-1">READY TO ACTIVATE</span>}
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700" title="Close"><X size={18} /></button>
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
      <div className="flex-1 overflow-y-auto p-4">{body()}</div>
      {/* sticky footer */}
      <div className="bg-white border-t border-slate-200 pl-5 pr-32 py-2.5 flex items-center gap-3">
        <button onClick={discard} className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm font-semibold hover:bg-rose-100">{done ? "Close" : "Discard induction"}</button>
        {msg && <span className={`text-sm ${msg.bad ? "text-rose-600" : "text-emerald-700"}`}>{msg.text}</span>}
        <div className="ml-auto flex items-center gap-2">
          <button disabled={busy} onClick={() => save(false)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Save size={15} /> Save draft</button>
          <button disabled={busy || done} onClick={complete} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-bold hover:bg-blue-700 disabled:opacity-50"><CheckCircle2 size={16} /> {done ? "Profile active" : "Complete induction & activate profile"}</button>
        </div>
      </div>
    </div>
  );
}

/* ───────── list page ───────── */
export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const [area, setArea] = useState(() => (new URLSearchParams(window.location.search).get("view") === "contracts" ? "contracts" : "onboarding"));
  const [tab, setTab] = useState("todo");
  const [rows, setRows] = useState([]);
  const [cands, setCands] = useState([]);
  const [q, setQ] = useState("");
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
  const counts = { todo: todo.length, draft: drafts.length, complete: completed.length };
  const s = q.trim().toLowerCase();
  const match = (x) => !s || [x.name_en, x.name_kh, x.phone, x.position, x.no, x.employee_no].some((y) => String(y || "").toLowerCase().includes(s));

  if (open) {
    return (
      <InductionForm
        key={open.no || open.candidate_no || "new"}
        start={open}
        refs={refs}
        onSaved={load}
        onClose={() => { setOpen(null); if (location.search) navigate("/dashboard/onboarding", { replace: true }); load(); }}
      />
    );
  }

  const list = tab === "todo" ? todo.filter(match) : (tab === "draft" ? drafts : completed).filter(match);
  const areaSwitch = (
    <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 mr-3 shrink-0 max-md:mt-2">
      {[["onboarding", "Employee Profile", UserPlus], ["contracts", "Contract Management", FileSignature]].map(([id, label, Icon]) => (
        <button key={id} onClick={() => setArea(id)} style={{ border: "1.5px solid #111" }} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold ${area === id ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
  if (area === "contracts") {
    return (
      <div className="bg-slate-50" style={{ minHeight: "calc(100vh - 56px)" }}>
        <div className="bg-white border-b border-slate-200 px-5 max-md:px-3 py-2 flex items-center max-md:flex-wrap gap-y-1">{areaSwitch}<span className="text-[13px] text-slate-500">Probation · FDC · UDC contracts issued at onboarding — {COMPANY}</span></div>
        <ContractManagement />
      </div>
    );
  }
  return (
    <div className="bg-slate-50" style={{ minHeight: "calc(100vh - 56px)" }}>
      <div className="bg-white border-b border-slate-200 px-5 max-md:px-3 flex items-center gap-2 max-md:flex-wrap max-md:gap-y-0">
        {areaSwitch}
        {LIST_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 px-3 py-3 text-sm font-semibold border-b-2 -mb-px ${tab === t.id ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            <t.icon size={16} /> {t.label} <span className="text-slate-400 font-normal">({counts[t.id]})</span>
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 py-2 max-md:w-full">
          <div className="relative max-md:flex-1 max-md:min-w-0"><Search size={15} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / phone…" className="h-9 w-56 max-md:w-full max-md:h-10 rounded-lg border border-slate-300 pl-8 pr-2 text-sm" /></div>
          <button onClick={newBlank} className="whitespace-nowrap max-md:min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-3 py-2 text-sm font-semibold hover:bg-blue-700"><UserPlus size={16} /> New employee</button>
        </div>
      </div>

      <div className="p-5">
        <div className="text-[12px] text-slate-500 mb-3">
          {tab === "todo" && "Passed the interview (Recruitment › Onboarding Confirm / Ready to Hire). Start their induction — the JOIN details are filled in already."}
          {tab === "draft" && "Inductions started but not activated yet."}
          {tab === "complete" && "Activated profiles — now Active Staff in the workforce list."}
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-5 max-md:px-2 py-3 max-md:py-2">Employee</th>
                <th className="text-left px-5 max-md:px-2 py-3 max-md:py-2 max-md:hidden">Position</th>
                <th className="text-left px-5 max-md:px-2 py-3 max-md:py-2">{tab === "todo" ? "Stage" : "Progress"}</th>
                <th className="text-left px-5 max-md:px-2 py-3 max-md:py-2 max-md:hidden">{tab === "complete" ? "Employee no" : tab === "todo" ? "Candidate" : "Induction"}</th>
                <th className="text-right px-5 max-md:px-2 py-3 max-md:py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Loading…</td></tr>}
              {!loading && !list.length && <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-400">Nothing here yet.</td></tr>}
              {list.map((r, i) => (
                <tr key={r.no} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-5 max-md:px-2 py-3 max-md:py-2">
                    <div className="flex items-center gap-3 max-md:gap-2">
                      <Avatar name={r.name_en || r.name_kh} src={r.photo_id ? `/api/join/file?id=${r.photo_id}` : null} idx={i} />
                      <div className="min-w-0"><div className="font-bold text-slate-900">{r.name_en || r.name_kh || "—"}</div><div className="text-[12px] text-slate-500 max-md:hidden">{r.phone || ""}</div><div className="md:hidden text-[12px] text-slate-500">{r.position || "—"} · <span className="font-mono">{tab === "complete" ? r.employee_no : r.no}</span></div></div>
                    </div>
                  </td>
                  <td className="px-5 max-md:px-2 py-3 max-md:py-2 text-slate-700 max-md:hidden">{r.position || "—"}{r.department ? <div className="text-[12px] text-slate-400">{r.department}</div> : null}</td>
                  <td className="px-5 max-md:px-2 py-3 max-md:py-2">
                    {tab === "todo" ? <span className="inline-block text-[11px] font-bold rounded border border-amber-200 bg-amber-50 text-amber-700 px-2 py-0.5 max-md:px-1 max-md:text-[10px]">{r.stage === "ready" ? "READY TO HIRE" : <>ONBOARDING<span className="max-md:hidden"> </span><br className="md:hidden" />CONFIRM</>}</span>
                      : tab === "draft" ? (
                        <div className="flex flex-col gap-1 items-start">
                          {(() => { const i = Math.max(0, FORM_TABS.findIndex((x) => x.id === r.last_tab)); return <span className="text-[11px] font-bold rounded border border-blue-200 bg-blue-50 text-blue-700 px-2 py-0.5">STEP {i + 1} / {FORM_TABS.length} · {FORM_TABS[i].label}</span>; })()}
                          {r.missing ? <span className="text-[11px] font-bold rounded border border-rose-200 bg-rose-50 text-rose-600 px-2 py-0.5">{r.missing} MISSING · {r.docs} docs</span> : <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-0.5">READY · {r.docs} docs</span>}
                        </div>
                      )
                      : <span className="text-[11px] font-bold rounded border border-emerald-200 bg-emerald-50 text-emerald-700 px-2 py-0.5">ACTIVE STAFF</span>}
                  </td>
                  <td className="px-5 max-md:px-2 py-3 max-md:py-2 font-mono text-[13px] text-slate-600 max-md:hidden">{tab === "complete" ? r.employee_no : r.no}{tab === "complete" && r.start_date ? <div className="font-sans text-[11px] text-slate-400">starts {new Date(`${r.start_date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</div> : null}</td>
                  <td className="px-5 max-md:px-2 py-3 max-md:py-2 text-right">
                    <button onClick={() => (tab === "todo" ? openCandidate(r.no) : openRecord(r.no))} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 text-blue-700 px-3 max-md:px-2 py-1.5 text-sm font-semibold hover:bg-blue-100">
                      {tab === "todo" ? <><ClipboardCheck size={15} /> <span className="max-md:hidden">Start onboarding</span><span className="md:hidden">Start</span></> : tab === "draft" ? <><FileText size={15} /> Continue</> : <><Eye size={15} /> Open</>}
                    </button>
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
