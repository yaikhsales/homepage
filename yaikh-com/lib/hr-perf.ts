/* YHR Performance Evaluation + ID Card Hub — shared server bits (keys aligned with mac.tl).
 *
 * Mongo `hr_perf_evals` — one evaluation per person per review:
 *   { no: PE-YYYY-NNN, employee_no, name_en, name_kh, dept, title, line,
 *     type: probation|annual|contract|special, period ("2026", "2026-12" …), review_date,
 *     scores: { quality, output, attendance, teamwork, safety, learning } (1–5 each),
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

export const CRITERIA: Label[] = [
  { key: "quality", en: "Quality of work", km: "គុណភាពការងារ", zh: "工作质量", hint: "Few defects, follows the standard" },
  { key: "output", en: "Output / productivity", km: "ផលិតភាព", zh: "产量 / 效率", hint: "Meets the line or job target" },
  { key: "attendance", en: "Attendance & punctuality", km: "វត្តមាន និងការទៀងពេល", zh: "出勤与守时", hint: "On time, few absences" },
  { key: "teamwork", en: "Teamwork & attitude", km: "ការងារជាក្រុម និងអាកប្បកិរិយា", zh: "团队合作与态度", hint: "Helps others, takes instruction" },
  { key: "safety", en: "Safety & compliance", km: "សុវត្ថិភាព និងការអនុលោម", zh: "安全与合规", hint: "Follows safety and factory rules" },
  { key: "learning", en: "Skills & learning", km: "ជំនាញ និងការរៀនសូត្រ", zh: "技能与学习", hint: "Learns new operations, multi-skill" },
];
export const CRITERIA_KEYS = CRITERIA.map((c) => c.key);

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
  { key: "promotion", en: "Promotion", km: "ដំឡើងតំណែង", zh: "晋升" },
  { key: "confirm", en: "Confirm (pass probation)", km: "បញ្ជាក់ (ជាប់សាកល្បង)", zh: "转正" },
  { key: "extend", en: "Extend probation", km: "ពន្យារសាកល្បង", zh: "延长试用期" },
  { key: "warning", en: "Warning", km: "ការព្រមាន", zh: "警告" },
];
export const REC_KEYS = RECOMMENDATIONS.map((r) => r.key);

export const EVAL_TYPES: Label[] = [
  { key: "probation", en: "Probation review", km: "វាយតម្លៃសាកល្បង", zh: "试用期评估" },
  { key: "annual", en: "Annual review", km: "វាយតម្លៃប្រចាំឆ្នាំ", zh: "年度评估" },
  { key: "contract", en: "Contract renewal review", km: "វាយតម្លៃបន្តកិច្ចសន្យា", zh: "续约评估" },
  { key: "special", en: "Special review", km: "វាយតម្លៃពិសេស", zh: "特别评估" },
];
export const TYPE_KEYS = EVAL_TYPES.map((t) => t.key);

export const EVAL_STATUS = ["pending_head", "pending_hr", "approved", "returned"] as const;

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
