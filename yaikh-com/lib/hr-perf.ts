/* YHR Performance Evaluation + ID Card Hub — shared server bits (keys aligned with mac.tl).
 *
 * Mongo `hr_perf_evals` — one evaluation per person per review:
 *   { no: PE-YYYY-NNN, part: office|operation, employee_no | null, candidate: { no?, name_en, name_kh?, sex?, phone? } | null,
 *     interview_no?, batch?: GT-YYYY-NNN, task?: sewing|cutting|packing, evaluator,
 *     name_en, name_kh, dept, title, line, level (at the review), proposed_level?, proposed_title?,
 *     type: entry_interview|entry_skill_test|probation|quarterly|annual|contract|special, period, review_date,
 *     scores: { <criterion>: 1–5 } — criteria by part (CRITERIA_SETS office / interview / operation),
 *     result?: pass|fail (entry tests), start_level? (gate test),
 *     score_comments: { <criterion>: text } (optional comment per scored line),
 *     ack: { at, comment } | null  (employee acknowledgement),
 *     average, rating: A|B|C|D|E,
 *     recommendation: none|increase|promotion|confirm|extend|warning,
 *     increase: { mode: usd|pct, value, old, new, effective } | null,
 *     comments, status: pending_head|pending_hr|approved|returned,
 *     supervisor: { by, at }, head: { by, at, note }, hr: { by, at, note },
 *     applied: { field: "basic", old, new, effective, at } | null   (pay-history row written),
 *     demo?, createdAt, updatedAt }
 * Flow: supervisor scores → department head approves → HR approves.
 * HR approval with recommendation "increase" writes a pay-history row with reason "Performance"
 * into `hr_benefit_overrides` — the same history Benefit Profile keeps — so Payroll and the
 * Payslip pick it up once it is in force.
 *
 * Mongo `hr_idcards` — ID card requests:
 *   { no: IDC-YYYY-NNN, employee_no, name_en, name_kh, dept, title, line, hire_date,
 *     reason: new|lost|damaged|update, note, status: requested|printed|issued|cancelled,
 *     requested: { by, at }, printed: { by, at }, issued: { by, at }, copies, demo?, createdAt, updatedAt }
 */
export const PERF_EVALS = "hr_perf_evals";
export const IDCARDS = "hr_idcards";

export type Label = { key: string; en: string; km: string; zh: string; hint?: string };

/* Two parts (Gamini 12-17):
 *   office    — Office & Staff (Indirect, and Supervisor and above in production).
 *               entry_interview (vs the job description, linked to the Interview record), then probation, then annual.
 *   operation — Direct workers. entry_skill_test at the gate (batch: one evaluator, many candidates, a practical
 *               task sewing / cutting / packing → pass / fail + starting level), probation (3 months → Worker L1),
 *               then quarterly. Career ladder Worker L1 → L2 → L3 → Leader L1 → L2 → Supervisor (then office).
 */
export const PARTS = ["office", "operation"] as const;
export type Part = (typeof PARTS)[number];

export const CRITERIA_SETS: Record<string, Label[]> = {
  office: [
    { key: "job_knowledge", en: "Job knowledge", km: "ចំណេះដឹងការងារ", zh: "岗位知识", hint: "Knows the duties in the job description" },
    { key: "hands_on", en: "Hands-on experience", km: "បទពិសោធន៍ជាក់ស្តែង", zh: "实操经验", hint: "Can do the work without help" },
    { key: "industry_knowledge", en: "Industry knowledge", km: "ចំណេះដឹងឧស្សាហកម្ម", zh: "行业知识", hint: "Garment process, buyers, compliance" },
    { key: "communication", en: "Communication skill", km: "ជំនាញទំនាក់ទំនង", zh: "沟通能力", hint: "Clear with team, buyers, other departments" },
    { key: "attendance", en: "Attendance & punctuality", km: "វត្តមាន និងការទៀងពេល", zh: "出勤与守时", hint: "On time, few absences" },
    { key: "discipline", en: "Discipline", km: "វិន័យ", zh: "纪律", hint: "Follows rules and instructions" },
    { key: "neatness", en: "Workplace neatness", km: "សណ្តាប់ធ្នាប់កន្លែងធ្វើការ", zh: "工作场所整洁", hint: "Desk, files and area kept clean (5S)" },
    { key: "teamwork", en: "Teamwork", km: "ការងារជាក្រុម", zh: "团队合作", hint: "Helps others, shares work" },
  ],
  interview: [
    { key: "jd_fit", en: "Fit to the job description", km: "សមនឹងការពិពណ៌នាការងារ", zh: "符合岗位描述", hint: "Matches the duties and requirements" },
    { key: "job_knowledge", en: "Job knowledge", km: "ចំណេះដឹងការងារ", zh: "岗位知识", hint: "Answers the technical questions" },
    { key: "hands_on", en: "Hands-on experience", km: "បទពិសោធន៍ជាក់ស្តែង", zh: "实操经验", hint: "Has done this work before" },
    { key: "industry_knowledge", en: "Industry knowledge", km: "ចំណេះដឹងឧស្សាហកម្ម", zh: "行业知识", hint: "Knows the garment industry" },
    { key: "communication", en: "Communication skill", km: "ជំនាញទំនាក់ទំនង", zh: "沟通能力", hint: "Khmer / English / Chinese as the job needs" },
    { key: "attitude", en: "Attitude", km: "អាកប្បកិរិយា", zh: "态度", hint: "Willing, polite, stable" },
  ],
  operation: [
    { key: "motion", en: "Motion smoothness", km: "ភាពរលូននៃចលនា", zh: "动作流畅", hint: "Hands move smoothly, no wasted motion" },
    { key: "understanding", en: "Understands the operation", km: "យល់ពីប្រតិបត្តិការ", zh: "理解工序", hint: "Knows what the operation must achieve" },
    { key: "machine_control", en: "Machine control", km: "ការគ្រប់គ្រងម៉ាស៊ីន", zh: "机器控制", hint: "Speed pedal, guide, threading" },
    { key: "quality_output", en: "Quality of output", km: "គុណភាពផលិតផល", zh: "产出质量", hint: "Straight, even, no defects" },
    { key: "speed", en: "Speed", km: "ល្បឿន", zh: "速度", hint: "Pieces per hour vs the target" },
    { key: "rhythm", en: "Rhythm of movement", km: "ចង្វាក់ចលនា", zh: "动作节奏", hint: "Steady, repeatable cycle" },
    { key: "communication", en: "Communication / understands instructions", km: "ទំនាក់ទំនង / យល់ការណែនាំ", zh: "沟通/理解指示", hint: "Asks when unsure, follows the leader" },
    { key: "quality_concept", en: "Quality concept", km: "គំនិតគុណភាព", zh: "质量意识", hint: "Checks own work, knows the standard" },
  ],
};
/** Criteria set for a part + type. */
export const criteriaFor = (part: string, type: string): Label[] =>
  part === "office" ? (type === "entry_interview" ? CRITERIA_SETS.interview : CRITERIA_SETS.office) : CRITERIA_SETS.operation;
/** Old 6 criteria (first demo version) — kept so old records still read. */
export const CRITERIA: Label[] = CRITERIA_SETS.office;
export const CRITERIA_KEYS = CRITERIA.map((c) => c.key);

export const LEVELS: (Label & { rank: number })[] = [
  { key: "trainee", rank: 0, en: "Trainee (probation)", km: "កម្មករសាកល្បង", zh: "试用工" },
  { key: "worker_l1", rank: 1, en: "Worker L1", km: "កម្មករ កម្រិត ១", zh: "一级工" },
  { key: "worker_l2", rank: 2, en: "Worker L2", km: "កម្មករ កម្រិត ២", zh: "二级工" },
  { key: "worker_l3", rank: 3, en: "Worker L3", km: "កម្មករ កម្រិត ៣", zh: "三级工" },
  { key: "leader_l1", rank: 4, en: "Leader L1", km: "ប្រធានក្រុម កម្រិត ១", zh: "一级组长" },
  { key: "leader_l2", rank: 5, en: "Leader L2", km: "ប្រធានក្រុម កម្រិត ២", zh: "二级组长" },
  { key: "supervisor", rank: 6, en: "Supervisor", km: "អ្នកគ្រប់គ្រងផ្នែក", zh: "主管" },
];
export const LEVEL_KEYS = LEVELS.map((l) => l.key);
export const TASKS: Label[] = [
  { key: "sewing", en: "Sewing operation", km: "ការដេរ", zh: "车缝工序" },
  { key: "cutting", en: "Cutting operation", km: "ការកាត់", zh: "裁剪工序" },
  { key: "packing", en: "Packing operation", km: "ការវេចខ្ចប់", zh: "包装工序" },
];
export const TASK_KEYS = TASKS.map((t) => t.key);
/** Production sections whose workers (below Supervisor) are evaluated in the operation part. */
export const DIRECT_SECTIONS = ["Sewing", "Cutting", "Finishing", "Packing", "Warehouse", "Production", "Packing & Finishing"];
export function partOf(p: { section?: string; skill_grade?: string | null; role?: string | null; level?: string | null }): Part {
  if (p.level === "supervisor") return "office";
  if (["supervisor", "manager"].includes(String(p.skill_grade || ""))) return "office";
  if (["supervisor", "management", "executive", "staff"].includes(String(p.role || ""))) return "office";
  return DIRECT_SECTIONS.includes(String(p.section || "")) ? "operation" : "office";
}

/** Rating from the average of the 6 scores (1–5). */
export const RATINGS: (Label & { min: number })[] = [
  { key: "A", min: 4.5, en: "Outstanding", km: "ឆ្នើម", zh: "优秀" },
  { key: "B", min: 3.75, en: "Exceeds expectations", km: "លើសការរំពឹងទុក", zh: "良好" },
  { key: "C", min: 3, en: "Meets expectations", km: "តាមការរំពឹងទុក", zh: "合格" },
  { key: "D", min: 2, en: "Needs improvement", km: "ត្រូវកែលម្អ", zh: "需改进" },
  { key: "E", min: 0, en: "Unsatisfactory", km: "មិនពេញចិត្ត", zh: "不合格" },
];
export function ratingOf(avg: number): string {
  return (RATINGS.find((r) => avg >= r.min) || RATINGS[RATINGS.length - 1]).key;
}

export const RECOMMENDATIONS: Label[] = [
  { key: "none", en: "No change", km: "គ្មានការផ្លាស់ប្តូរ", zh: "无变化" },
  { key: "increase", en: "Salary increase", km: "ដំឡើងប្រាក់ខែ", zh: "加薪" },
  { key: "promotion", en: "Promotion / level upgrade", km: "ដំឡើងតំណែង / កម្រិត", zh: "晋升 / 升级" },
  { key: "confirm", en: "Confirm (pass probation)", km: "បញ្ជាក់ (ជាប់សាកល្បង)", zh: "转正" },
  { key: "extend", en: "Extend probation", km: "ពន្យារសាកល្បង", zh: "延长试用期" },
  { key: "warning", en: "Warning", km: "ការព្រមាន", zh: "警告" },
];
export const REC_KEYS = RECOMMENDATIONS.map((r) => r.key);

export const EVAL_TYPES: (Label & { parts: string[] })[] = [
  { key: "entry_interview", parts: ["office"], en: "Interview evaluation", km: "វាយតម្លៃសម្ភាសន៍", zh: "面试评估" },
  { key: "entry_skill_test", parts: ["operation"], en: "Gate skill test", km: "តេស្តជំនាញនៅច្រកទ្វារ", zh: "入厂技能测试" },
  { key: "probation", parts: ["office", "operation"], en: "Probation review", km: "វាយតម្លៃសាកល្បង", zh: "试用期评估" },
  { key: "quarterly", parts: ["operation"], en: "Quarterly review", km: "វាយតម្លៃប្រចាំត្រីមាស", zh: "季度评估" },
  { key: "annual", parts: ["office"], en: "Annual review", km: "វាយតម្លៃប្រចាំឆ្នាំ", zh: "年度评估" },
  { key: "contract", parts: ["office", "operation"], en: "Contract renewal review", km: "វាយតម្លៃបន្តកិច្ចសន្យា", zh: "续约评估" },
  { key: "special", parts: ["office", "operation"], en: "Special review", km: "វាយតម្លៃពិសេស", zh: "特别评估" },
];
export const TYPE_KEYS = EVAL_TYPES.map((t) => t.key);

export const EVAL_STATUS = ["pending_head", "pending_hr", "approved", "returned", "recorded"] as const; // recorded = entry test / interview result

export const CARD_REASONS: Label[] = [
  { key: "new", en: "New card", km: "កាតថ្មី", zh: "新卡" },
  { key: "lost", en: "Lost card", km: "បាត់កាត", zh: "遗失补办" },
  { key: "damaged", en: "Damaged card", km: "កាតខូច", zh: "损坏换卡" },
  { key: "update", en: "Update details", km: "កែប្រែព័ត៌មាន", zh: "信息更新" },
];
export const CARD_REASON_KEYS = CARD_REASONS.map((r) => r.key);
export const CARD_STATUS = ["requested", "printed", "issued", "cancelled"] as const;

export const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const money = (n: number) => Math.round(n * 100) / 100;
