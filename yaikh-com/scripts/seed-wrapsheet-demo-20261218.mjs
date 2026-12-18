import { MongoClient } from "mongodb";
import fs from "fs";
const SEED = "wrapsheet-demo-20261218";
const BK = "/Users/gamini/GK Dev/backups/yaikh-wrapsheet-demo-20261218";
const W = "EMP-2026-0001", M = "EMP-2026-1108";
const c = new MongoClient(process.env.MONGO_URL); await c.connect(); const db = c.db("yaikh");
for (const col of ["workforce_master", "hr_perf_evals", "hr_benefit_overrides", "inductions", "contracts", "hr_discipline"]) {
  const f = `${BK}/${col}.json`;
  if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(await db.collection(col).find({ $or: [{ no: { $in: [W, M] } }, { employee_no: { $in: [W, M] } }] }).toArray()));
}
// idempotent
for (const col of ["hr_perf_evals", "inductions", "hr_discipline"]) await db.collection(col).deleteMany({ seed: SEED });
await db.collection("contracts").deleteMany({ employee_no: M, seed: SEED });
await db.collection("hr_benefit_overrides").deleteMany({ employee_no: M, seed: SEED });
const at = (d) => new Date(`${d}T03:00:00Z`);
const now = new Date();
const avg = (s) => Math.round((Object.values(s).reduce((a, b) => a + b, 0) / Object.values(s).length) * 100) / 100;
const rating = (a) => (a >= 4.5 ? "A" : a >= 3.5 ? "B" : a >= 2.5 ? "C" : a >= 1.5 ? "D" : "E");
const OP = ["motion", "understanding", "machine_control", "quality_output", "speed", "rhythm", "communication", "quality_concept"];
const OF = ["job_knowledge", "hands_on", "industry_knowledge", "communication", "attendance", "discipline", "neatness", "teamwork"];
const sc = (keys, base) => Object.fromEntries(keys.map((k, i) => [k, Math.max(1, Math.min(5, Math.round(base + ((i * 7) % 5 - 2) * 0.35)))]));
const pe = (o) => { const a = avg(o.scores); return { candidate: null, interview_no: null, batch: null, task: null, line: null, proposed_level: null, proposed_title: null, result: null, start_level: null,
  score_comments: {}, average: a, rating: rating(a), increase: null, returned: null, ack: { at: at(o.review_date), comment: "Thank you" }, applied: null, level_applied: null, demo: true, seed: SEED,
  supervisor: { by: o.evaluator, at: at(o.review_date) }, head: { by: o.head, at: at(o.review_date), note: "" }, hr: { by: "Phan Vanna", at: at(o.review_date), note: "" }, status: "approved",
  createdAt: at(o.review_date), updatedAt: at(o.review_date), period: o.review_date.slice(0, 7), ...o }; };

// ---------- worker: Sok Chanthea, Sewing Operator, Line-1
const wk = { employee_no: W, name_en: "Sok Chanthea", name_kh: "សុខ ច័ន្ទថា", dept: "Sewing", title: "Sewing Operator", line: "Line-1", part: "operation", head: "Ly Kanha" };
const wEvals = [
  pe({ ...wk, no: "PE-2024-901", type: "entry_skill_test", task: "sewing", evaluator: "Line-1 leader", review_date: "2024-02-26", level: null, scores: sc(OP, 3.3), result: "pass", start_level: "trainee", recommendation: "none", comments: "Gate test: straight seam and overlock OK, a little slow.", status: "recorded", head: null }),
  pe({ ...wk, no: "PE-2024-902", type: "probation", evaluator: "Line-1 supervisor", review_date: "2024-05-27", level: "trainee", scores: sc(OP, 3.6), recommendation: "confirm", proposed_level: "worker_l1", level_applied: { from: "trainee", to: "worker_l1", effective: "2024-06-01", at: at("2024-05-30") }, comments: "Passed probation. Good rhythm, keep working on speed." }),
  pe({ ...wk, no: "PE-2025-901", type: "quarterly", evaluator: "Line-1 supervisor", review_date: "2025-05-26", level: "worker_l1", scores: sc(OP, 3.9), recommendation: "promotion", proposed_level: "worker_l2", level_applied: { from: "worker_l1", to: "worker_l2", effective: "2025-06-01", at: at("2025-05-29") }, comments: "Runs two operations on the collar now. Level 2." }),
  pe({ ...wk, no: "PE-2025-902", type: "quarterly", evaluator: "Line-1 supervisor", review_date: "2025-11-24", level: "worker_l2", scores: sc(OP, 3.7), recommendation: "none", comments: "Steady. One verbal warning for lateness in August — improved since." }),
  pe({ ...wk, no: "PE-2026-901", type: "quarterly", evaluator: "Line-1 supervisor", review_date: "2026-05-25", level: "worker_l2", scores: sc(OP, 4.1), recommendation: "promotion", proposed_level: "worker_l3", level_applied: { from: "worker_l2", to: "worker_l3", effective: "2026-06-01", at: at("2026-05-28") }, comments: "Multi-skill on Line-1, trains new helpers. Level 3." }),
];
await db.collection("hr_perf_evals").insertMany(wEvals);
await db.collection("workforce_master").updateOne({ no: W }, { $set: { position: "Sewing Operator", level_history: [
  { level: "trainee", from: null, effective: "2024-03-01", ref: "hire", at: at("2024-03-01") },
  { level: "worker_l1", from: "trainee", effective: "2024-06-01", ref: "PE-2024-902", by: "Phan Vanna", at: at("2024-05-30") },
  { level: "worker_l2", from: "worker_l1", effective: "2025-06-01", ref: "PE-2025-901", by: "Phan Vanna", at: at("2025-05-29") },
  { level: "worker_l3", from: "worker_l2", effective: "2026-06-01", ref: "PE-2026-901", by: "Phan Vanna", at: at("2026-05-28") }] } });
await db.collection("hr_discipline").insertOne({ no: "DSC-2025-001", employee_no: W, date: "2025-08-14", kind: "verbal", reason: "Late 3 times in one week (traffic). Talked through, no pay cut.", by: "Line-1 supervisor", ack: true, demo: true, seed: SEED, createdAt: at("2025-08-14") });

// ---------- manager: Heng Sopheap, Accounting Manager
const mg = { employee_no: M, name_en: "Heng Sopheap", name_kh: "ហេង សុភាព", dept: "Accounting", line: null, part: "office", head: "Chen Guoqiang" };
const inc = (old, nw, eff, mode = "usd") => ({ increase: { mode, value: mode === "pct" ? Math.round(((nw - old) / old) * 1000) / 10 : nw - old, old, new: nw, effective: eff }, applied: { field: "basic", old, new: nw, effective: eff, at: at(eff) } });
const mEvals = [
  pe({ ...mg, no: "PE-2022-901", type: "probation", title: "Senior Accountant", evaluator: "Chen Guoqiang", review_date: "2022-05-23", level: null, scores: sc(OF, 3.9), recommendation: "confirm", comments: "Closed the first month-end on time. Confirmed." }),
  pe({ ...mg, no: "PE-2023-901", type: "annual", title: "Senior Accountant", evaluator: "Chen Guoqiang", review_date: "2023-02-20", level: null, scores: sc(OF, 4.0), recommendation: "increase", ...inc(950, 1000, "2023-03-01", "pct"), comments: "Clean VAT filings all year. +5%." }),
  pe({ ...mg, no: "PE-2024-903", type: "annual", title: "Senior Accountant", evaluator: "Chen Guoqiang", review_date: "2024-03-15", level: null, scores: sc(OF, 4.4), recommendation: "promotion", proposed_title: "Accounting Manager", ...inc(1000, 1200, "2024-04-01"), comments: "Leads the team of 3 already. Promote to Accounting Manager." }),
  pe({ ...mg, no: "PE-2025-903", type: "annual", title: "Accounting Manager", evaluator: "Chen Guoqiang", review_date: "2025-02-20", level: null, scores: sc(OF, 4.2), recommendation: "increase", ...inc(1200, 1300, "2025-03-01"), comments: "Audit closed with no findings. +$100." }),
];
await db.collection("hr_perf_evals").insertMany(mEvals);
await db.collection("workforce_master").updateOne({ no: M }, { $set: { title_history: [
  { from: null, to: "Senior Accountant", effective: "2022-03-01", ref: "hire", by: "HR", at: at("2022-03-01") },
  { from: "Senior Accountant", to: "Accounting Manager", effective: "2024-04-01", ref: "PE-2024-903", by: "Phan Vanna", at: at("2024-03-20") }] } });
await db.collection("hr_benefit_overrides").updateOne({ employee_no: M }, { $set: { "values.basic": 1300, updatedAt: now, seed: SEED }, $push: { history: { $each: [
  { field: "basic", label: "Basic salary", old: 950, new: 1000, reason: "Performance", effective: "2023-03-01", by: "Phan Vanna", at: at("2023-02-25"), ref: "PE-2023-901" },
  { field: "basic", label: "Basic salary", old: 1000, new: 1200, reason: "Promotion", effective: "2024-04-01", by: "Phan Vanna", at: at("2024-03-20"), ref: "PE-2024-903" },
  { field: "basic", label: "Basic salary", old: 1200, new: 1300, reason: "Performance", effective: "2025-03-01", by: "Phan Vanna", at: at("2025-02-25"), ref: "PE-2025-903" }] } } }, { upsert: true });
if (!(await db.collection("contracts").findOne({ employee_no: M }))) await db.collection("contracts").insertOne({
  employee_no: M, name_en: "Heng Sopheap", name_kh: "ហេង សុភាព", department: "Accounting", line: null, role: "management", cls: "management", position: "Accounting Manager",
  type: "udc", start: "2024-06-01", end: null, last_action: "renewed", last_action_at: at("2024-05-20"), renewal: null, sign_state: "signed", signed_at: at("2024-05-22"),
  history: [
    { action: "issued", type: "probation", start: "2022-03-01", end: "2022-05-31", at: at("2022-03-01"), by: "HR", note: "Hired as Senior Accountant" },
    { action: "renewed", type: "fdc", start: "2022-06-01", end: "2024-05-31", at: at("2022-05-25"), by: "HR", note: "Probation passed (PE-2022-901)" },
    { action: "renewed", type: "udc", start: "2024-06-01", end: null, at: at("2024-05-20"), by: "HR", note: "Converted to UDC after 2 years FDC" }],
  demo: true, seed: SEED });

// ---------- imported 13-tab profiles
const base = (o) => ({ status: "complete", imported: true, demo: true, seed: SEED, documents: {}, createdAt: now, updatedAt: now, ...o });
await db.collection("inductions").insertMany([
  base({ no: "IND-2024-001", candidate_no: null, employee_no: W, completedAt: at("2024-03-01"), data: {
    name_en: "Sok Chanthea", name_kh: "សុខ ច័ន្ទថា", sex: "F", dob: "2002-04-12", nationality: "Cambodian", phone: "+855 12 000 001", email: "", id_card: "DEMO-0001", marital: "Single",
    pob: { province: "Prey Veng" }, present: { province: "Phnom Penh", line: "Street 5, Chaom Chau, Phnom Penh (demo)" }, emergency: { name: "Sok Sophea", relation: "Mother", tel: "+855 12 000 401" },
    position: "Sewing Operator", department: "Sewing", section: "Line-1", role: "officer", start_date: "2024-03-01", shift_id: "day", payroll_group: "Production", calendar: "mon_sat", emp_status: "Active Staff",
    contract_type: "udc", c_start: "2024-03-01", pay_grade: "G1", basic_salary: 204, severance: "eligible", seniority_pay: "eligible", worker_type: "Direct", bank_name_en: "SOK CHANTHEA", bank_no_usd: "000-DEMO-1001",
    education: [{ from: "2014", to: "2019", level: "Lower secondary", major: "General", school: "Prey Veng Demo School" }],
    training: [{ from: "2023-08-01", topic: "Basic sewing (NGO course)", result: "Pass", trainer: "Demo Skills Centre" }],
    experience: [{ from: "2020-01", to: "2024-02", position: "Helper", company: "Demo Garment Co., Ltd." }],
    family: [{ relation: "Mother", name: "Sok Sophea", occupation: "Farmer" }, { relation: "Brother", name: "Sok Rotha", occupation: "Student" }],
    contacts: [{ relation: "Friend", name: "Chea Sreypov", phone: "+855 12 000 501" }],
    awards: [{ date: "2025-12-20", title: "Best quality, Line-1 (Q4)", by: "Production Manager" }],
    languages: [{ language: "Khmer", reading: "Native", writing: "Native", speaking: "Native" }, { language: "English", reading: "Basic", writing: "Basic", speaking: "Basic" }],
    nssf_status: "registered", payroll_status: "included", tax_by: "employee", leave_policy: "standard", last_tab: "system" } }),
  base({ no: "IND-2022-001", candidate_no: null, employee_no: M, completedAt: at("2022-03-01"), data: {
    name_en: "Heng Sopheap", name_kh: "ហេង សុភាព", sex: "F", dob: "1990-05-10", nationality: "Cambodian", phone: "+855 12 000 108", email: "heng.sopheap.demo@example.com", id_card: "DEMO-1108", marital: "Married",
    pob: { province: "Kandal" }, present: { province: "Phnom Penh", line: "Street 271, Toul Kork, Phnom Penh (demo)" }, emergency: { name: "Heng Dara", relation: "Husband", tel: "+855 12 000 408" },
    position: "Senior Accountant", department: "Accounting", section: "", role: "management", start_date: "2022-03-01", shift_id: "office", payroll_group: "Office", calendar: "mon_fri", emp_status: "Active Staff",
    contract_type: "probation", duration_months: 3, c_start: "2022-03-01", c_end: "2022-05-31", pay_grade: "M1", basic_salary: 950, severance: "eligible", seniority_pay: "eligible", worker_type: "Indirect", bank_name_en: "HENG SOPHEAP", bank_no_usd: "000-DEMO-2108",
    education: [{ from: "2008", to: "2012", level: "Bachelor", major: "Accounting", school: "Demo University of Finance" }, { from: "2016", to: "2018", level: "Master", major: "Finance", school: "Demo Business School" }],
    training: [{ from: "2021-06-01", topic: "CIPFA-style public finance (demo)", result: "Pass", trainer: "Demo Institute" }],
    experience: [{ from: "2012-07", to: "2016-12", position: "Accountant", company: "Demo Trading Co., Ltd." }, { from: "2017-01", to: "2022-02", position: "Senior Accountant", company: "Demo Garment Co., Ltd." }],
    family: [{ relation: "Husband", name: "Heng Dara", occupation: "Engineer" }, { relation: "Daughter", name: "Heng Malika", occupation: "Student" }],
    contacts: [{ relation: "Former manager", name: "Demo Reference", phone: "+855 12 000 508" }],
    awards: [{ date: "2025-01-15", title: "Clean audit 2024", by: "General Manager" }],
    languages: [{ language: "Khmer", reading: "Native", writing: "Native", speaking: "Native" }, { language: "English", reading: "Good", writing: "Good", speaking: "Good" }, { language: "Chinese", reading: "Basic", writing: "—", speaking: "Basic" }],
    nssf_status: "registered", payroll_status: "included", tax_by: "employee", leave_policy: "standard", last_tab: "system" } }),
]);
console.log("seeded", await db.collection("hr_perf_evals").countDocuments({ seed: SEED }), "evals; backup", fs.readdirSync(BK).join(","));
await c.close();
