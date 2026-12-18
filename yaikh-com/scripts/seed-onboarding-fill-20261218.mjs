import { MongoClient } from "mongodb";
import fs from "fs";
const SEED = "onboarding-fill-20261218";
const BK = "/Users/gamini/GK Dev/backups/yaikh-onboarding-fill-20261218";
const c = new MongoClient(process.env.MONGO_URL); await c.connect(); const db = c.db("yaikh");
// 1) backup
for (const col of ["candidates", "interviews", "inductions", "workforce_master", "benefit_profiles", "contracts", "hr_shifts"]) {
  const f = `${BK}/${col}.json`;
  if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(await db.collection(col).find({}).toArray()));
}
console.log("backup:", fs.readdirSync(BK).join(", "));
// 2) idempotent: remove a previous run of this seed
const prevEmp = (await db.collection("workforce_master").find({ seed: SEED }).project({ no: 1 }).toArray()).map((x) => x.no);
await db.collection("benefit_profiles").deleteMany({ employee_no: { $in: prevEmp } });
await db.collection("contracts").deleteMany({ employee_no: { $in: prevEmp } });
await db.collection("hr_shifts").updateMany({}, { $pull: { people: { $in: prevEmp } } });
for (const col of ["workforce_master", "candidates", "interviews", "inductions"]) await db.collection(col).deleteMany({ seed: SEED });

const now = new Date();
const P = [
  // no, en, kh, sex, dob, position, dept, line, role, class(D/I), post, stage-plan, extra
  ["021", "Sok Malis", "សុខ ម៉ាលីស", "F", "2000-03-14", "Sewing Operator", "Sewing", "Line-2", "officer", "Direct", "ready", 0],
  ["022", "Chhorn Vuthy", "ឆន វុទ្ធី", "M", "1996-11-02", "Cutter", "Cutting", null, "officer", "Direct", "ready", 0],
  ["023", "Meas Rithy", "មាស រិទ្ធី", "M", "1991-05-21", "Mechanic", "Maintenance", null, "officer", "Indirect", "ready", 0],
  ["024", "Nuon Sreyleak", "នួន ស្រីលក្ខណ៍", "F", "1999-08-09", "Packer", "Finishing", "F-Line-1", "officer", "Direct", "draft", 3],
  ["025", "Ouk Chanthy", "អ៊ុក ចាន់ធី", "F", "1997-01-27", "HR Clerk", "Office", null, "officer", "Indirect", "draft", 6],
  ["026", "Pich Sokunthea", "ពេជ្រ សុគន្ធា", "F", "2001-12-05", "Sewing Operator", "Sewing", "Line-5", "officer", "Direct", "draft", 9],
  ["027", "Ros Sreypich", "រស់ ស្រីពេជ្រ", "F", "1998-04-18", "Sewing Operator", "Sewing", "Line-4", "officer", "Direct", "complete", 13, "2027-01-04", "draft"],
  ["028", "Tep Bunthoeun", "ទេព ប៊ុនធឿន", "M", "1994-09-30", "QC Inspector", "QC", null, "officer", "Indirect", "complete", 13, "2027-01-04", "signed"],
  ["029", "Hun Sovanndy", "ហ៊ុន សុវណ្ណឌី", "F", "1995-06-12", "Merchandiser", "Merchandising", null, "officer", "Indirect", "complete", 13, "2027-01-11", "signed"],
  ["030", "Yorn Piseth", "យ៉ន ពិសិដ្ឋ", "M", "1993-02-08", "Cutter", "Cutting", null, "officer", "Direct", "complete", 13, "2027-01-11", "draft"],
];
const SAL = { "Sewing Operator": 215, Cutter: 230, Mechanic: 320, Packer: 210, "HR Clerk": 380, "QC Inspector": 300, Merchandiser: 550 };
const POVS = ["Prey Veng", "Takeo", "Kampong Cham", "Svay Rieng", "Kandal", "Kampong Speu"];
const INTERVIEWER = { Direct: "Long Sophal (Production Supervisor)", Indirect: "Chea Sokha (QC Manager)" };
const day = (d) => new Date(`${d}T02:00:00Z`);
const TABS = ["personal", "working", "contract", "custom", "education", "training", "experience", "family", "contacts", "awards", "documents", "languages", "system"];

const indCount = await db.collection("inductions").find({ no: /^IND-2026-/ }).sort({ no: -1 }).limit(1).toArray();
let indN = Number(String(indCount[0]?.no || "IND-2026-000").slice(-3));
const wfLast = await db.collection("workforce_master").find({ no: /^EMP-2026-/ }).sort({ no: -1 }).limit(1).toArray();
let empN = Number(String(wfLast[0]?.no).slice(-4));
const shiftDay = (await db.collection("hr_shifts").findOne({ id: "day" })) ? "day" : null;

for (const [i, p] of P.entries()) {
  const [n, en, kh, sex, dob, position, dept, line, role, dk, plan, upto, start, sign] = p;
  const no = `CAN-2026-${n}`, ivNo = `INT-2026-${String(11 + Number(n) - 20).padStart(3, "0")}`;
  const phone = `+855 12 000 3${n}`;
  const pov = POVS[i % POVS.length];
  const ivAt = new Date(Date.UTC(2026, 11, 8 + (i % 8), 2 + (i % 3)));
  const score = [4.0, 3.8, 4.4, 3.9, 4.1, 3.7, 4.3, 4.5, 4.2, 3.9][i];
  const form = { sex, position, name_en: en, name_kh: kh, nationality: "Cambodian", dob, id_card: `DEMO-${n}`, place_of_birth: pov, address: `Street ${100 + i}, Sen Sok, Phnom Penh (demo)`, alt_name: `${en.split(" ")[0]} Sophea`, alt_relation: ["Mother", "Father", "Sister", "Brother"][i % 4], alt_phone: `+855 12 000 4${n}`, alt_address: null };
  const stage = plan === "complete" ? "hired" : "onboarding";
  const history = [
    { stage: "received", at: new Date(ivAt.getTime() - 5 * 864e5), note: "Demo applicant (JOIN)", by: null },
    { stage: "interview", at: new Date(ivAt.getTime() - 2 * 864e5), note: `Interview ${ivNo}: TEST FACTORY CO LTD office`, by: "demo seed" },
    { stage: "onboarding", at: new Date(ivAt.getTime() + 3600e3), note: `Interview ${ivNo}: PASS (${score}/5)`, by: INTERVIEWER[dk].split(" (")[0] },
  ];
  await db.collection("candidates").insertOne({
    no, name_kh: kh, name_en: en, sex, phone, email: `${en.toLowerCase().replace(/ /g, ".")}.demo@example.com`, telegram: null, position, note: null,
    job_posting_no: "JP-2026-006", source: "Yai link", company: "TEST FACTORY CO LTD", consent: true, stage, submitted_at: history[0].at,
    history, demo: true, seed: SEED, dob, nationality: "Cambodian", form, form_version: "official-step1-2026-12", interview_no: ivNo,
    worker_class: dk, createdAt: history[0].at, updatedAt: now,
  });
  await db.collection("interviews").insertOne({
    no: ivNo, candidate_no: no, candidate_name: en, position, job_posting_no: "JP-2026-006", mode: "onsite", location: "TEST FACTORY CO LTD office, Phnom Penh",
    meeting_link: null, scheduled_at: ivAt.toISOString(), duration_min: 30, status: "done", outcome: "pass", line_leader: INTERVIEWER[dk], score, notes: null, created_by: "demo seed",
    demo: true, seed: SEED, createdAt: history[1].at, updatedAt: history[2].at,
    result: { interviewer: INTERVIEWER[dk], scores: { experience: 4, skills: 4, communication: 4, attitude: 5, language: 3 }, overall: score, notes: `${dk} hire — ${position}. Demo interview, invented person.`, recommendation: "pass", at: history[2].at },
  });
  if (plan === "ready") continue;

  // induction data filled up to step `upto`
  const has = (t) => TABS.indexOf(t) < upto;
  const s0 = start || "2027-01-04";
  const data = {
    photo_id: null, name_en: en, name_kh: kh, sex, dob, nationality: "Cambodian", phone, email: `${en.toLowerCase().replace(/ /g, ".")}.demo@example.com`, telegram: "",
    id_card: `DEMO-${n}`, pob: { province: pov, district: "", commune: "", village: "" }, present: { province: "Phnom Penh", district: "Sen Sok", commune: "", village: "", line: form.address },
    perm_same: true, emergency: { name: form.alt_name, relation: form.alt_relation, tel: form.alt_phone, address: "" }, position, department: dept, start_date: s0, role,
    calendar: "mon_sat", nssf_status: "eligible", payroll_status: "included", seniority_allow: "eligible", leave_policy: "standard", tax_by: "employee", emp_status: "Filling Forms",
    marital: i % 2 ? "Married" : "Single", education_level: dk === "Indirect" ? "bachelor" : "diploma",
  };
  if (has("working")) Object.assign(data, { section: line, supervisor: "EMP-2026-0009", payroll_group: dk === "Direct" ? "Production" : "Office", shift_id: shiftDay, leave_start: s0 });
  if (has("contract")) Object.assign(data, { contract_type: "probation", duration_months: dk === "Direct" ? 3 : 6, c_start: s0, ref_date: s0, pay_grade: dk === "Direct" ? "G1" : "G2", allow: { transport_housing: 7, attendance: dk === "Direct" ? 10 : 0, full_attendance: 5, meal: 0, meal_mode: "food" }, severance: "eligible", seniority_pay: "eligible", leave_payout: "eligible" });
  if (has("contract") && upto > 3) data.basic_salary = SAL[position];
  if (has("custom")) Object.assign(data, { worker_type: dk, bank_name_en: en.toUpperCase(), bank_no_usd: `000-DEMO-0${n}` });
  if (has("education")) data.education = [{ from: "2014-10", to: "2017-07", level: dk === "Indirect" ? "Bachelor" : "High school", major: dk === "Indirect" ? "Business admin" : "General", school: `${pov} Demo School`, certificate: "Yes" }];
  if (has("training")) data.training = [{ from: "2025-02-03", to: "2025-02-07", topic: dk === "Direct" ? "Machine safety" : "Office basics", result: "Pass", trainer: "Demo trainer" }];
  if (has("experience")) data.experience = [{ from: "2019-01", to: "2026-10", position, salary: String(SAL[position] - 10), company: "Demo Garment Co., Ltd." }];
  if (has("family")) data.family = [{ relation: form.alt_relation, name: form.alt_name, dob: "1970-01-01", occupation: "Farmer" }];
  if (has("contacts")) data.contacts = [{ relation: "Friend", name: "Demo Contact", phone: `+855 12 000 5${n}`, email: "" }];
  if (has("languages")) data.languages = [{ language: "Khmer", reading: "Native", writing: "Native", speaking: "Native" }];
  data.last_tab = TABS[Math.min(upto, TABS.length) - 1];

  indN++;
  const indNo = `IND-2026-${String(indN).padStart(3, "0")}`;
  const ind = { no: indNo, candidate_no: no, employee_no: null, status: "draft", demo: true, seed: SEED, data, documents: {}, createdAt: history[2].at, updatedAt: now };
  if (plan === "complete") {
    empN++;
    const emp = `EMP-2026-${String(empN).padStart(4, "0")}`;
    Object.assign(ind, { status: "complete", employee_no: emp, completedAt: now });
    ind.data.emp_status = "Active Staff";
    const cls = "worker";
    const months = data.duration_months;
    const endD = new Date(`${s0}T00:00:00Z`); endD.setUTCMonth(endD.getUTCMonth() + months); endD.setUTCDate(endD.getUTCDate() - 1);
    const end = endD.toISOString().slice(0, 10);
    ind.data.c_end = end;
    await db.collection("workforce_master").insertOne({
      no: emp, name_kh: kh, name_en: en, sex, dob, hire_date: s0, line, section: dept, skill_grade: "operator", status: "active", nationality: "KH", nssf_no: null,
      contract_type: "probation", position, role, phone, email: data.email, photo_id: null, induction_no: indNo, worker_class: dk, demo: true, seed: SEED, createdAt: now, updatedAt: now,
    });
    await db.collection("benefit_profiles").insertOne({ no: `BP-2027-${n}`, employee_no: emp, base_salary_usd: data.basic_salary, attendance_bonus_usd: data.allow.attendance, seniority_usd: 0, transport_usd: 7, meal_usd: 0, rice_allowance_usd: 0, effective_from: s0, effective_to: null, induction_no: indNo, demo: true, seed: SEED, createdAt: now, updatedAt: now });
    const kls = dk === "Indirect" && dept !== "QC" ? "staff" : cls;
    await db.collection("contracts").insertOne({
      employee_no: emp, name_en: en, name_kh: kh, department: dept === "Office" ? "Office" : dept, line, role, cls: kls, position, type: "probation", start: s0, end,
      last_action: "issued", last_action_at: now, renewal: null, sign_state: sign, ...(sign === "signed" ? { signed_at: now } : {}),
      history: [{ action: "issued", type: "probation", start: s0, end, at: now, by: "HR", note: `Onboarding ${indNo}` }, ...(sign === "signed" ? [{ action: "signed", type: "probation", start: s0, end, at: now, by: "HR", note: "Contract signed" }] : [])],
      demo: true, seed: SEED,
    });
    if (shiftDay) await db.collection("hr_shifts").updateOne({ id: shiftDay }, { $addToSet: { people: emp } });
    await db.collection("candidates").updateOne({ no }, { $set: { employee_no: emp }, $push: { history: { stage: "hired", at: now, note: `Onboarding complete (${indNo}) → ${emp}`, by: null } } });
  }
  await db.collection("inductions").insertOne(ind);
}
// Lim Sreyneang (existing draft) sits at step 12; existing contracts without a sign state count as signed
await db.collection("inductions").updateOne({ no: "IND-2026-001" }, { $set: { "data.last_tab": "languages" } });
await db.collection("contracts").updateMany({ sign_state: { $exists: false } }, { $set: { sign_state: "signed" } });
console.log("stages:", JSON.stringify(await db.collection("candidates").aggregate([{ $group: { _id: "$stage", n: { $sum: 1 } } }]).toArray()));
console.log("inductions:", JSON.stringify(await db.collection("inductions").find({}).project({ _id: 0, no: 1, candidate_no: 1, status: 1, employee_no: 1, "data.last_tab": 1 }).toArray()));
await c.close();
