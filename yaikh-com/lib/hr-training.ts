/* YHR Training Record (Gamini 2026-12-16).
 * HR keeps the training RECORDS and arranges the programs; the training MATERIALS
 * live in the separate Training module (/dashboard/training), outside HR.
 *
 * Mongo `hr_training_programs`:
 *   { key, en, km, zh, category, mandatory, refresh_months (0 = once), trainer, hours, order, custom? }
 * Mongo `hr_training_sessions`, one per session held or planned:
 *   { no: TS-YYYY-NNN, program, date, start, end, place, trainer, capacity,
 *     status: planned|done|cancelled, invite: {depts[], lines[]},
 *     attendees: [{ employee_no, name_en, name_kh, section, line, position,
 *                   attended: true|false|null, result: pass|fail|null, score, cert_no, expires }],
 *     source?: "induction", demo, createdAt, updatedAt }
 * A person's record = every session they attended, newest first; a mandatory
 * program is MISSING if they never passed it and EXPIRED if the last pass ran out.
 */
export const PROGRAMS = "hr_training_programs";
export const SESSIONS = "hr_training_sessions";

export type Program = {
  key: string; en: string; km: string; zh: string; category: string;
  mandatory: boolean; refresh_months: number; trainer: string; hours: number; order: number; custom?: boolean;
};

const p = (key: string, en: string, km: string, zh: string, category: string, mandatory: boolean, refresh_months: number, trainer: string, hours: number): Program =>
  ({ key, en, km, zh, category, mandatory, refresh_months, trainer, hours, order: 0 });

export const DEFAULT_PROGRAMS: Program[] = [
  p("induction", "Induction program", "កម្មវិធីណែនាំការងារ", "入职培训", "Onboarding", true, 0, "HR team", 4),
  p("health_safety", "Health & Safety", "សុខភាព និងសុវត្ថិភាព", "健康与安全", "Safety", true, 12, "Compliance team", 3),
  p("first_aid", "First Aid", "ជំនួយសង្គ្រោះបឋម", "急救", "Safety", false, 24, "Factory clinic nurse", 6),
  p("fire_drill", "Fire drill & evacuation", "សមយុទ្ធអគ្គិភ័យ និងការជម្លៀស", "消防演习与疏散", "Safety", true, 6, "Safety officer", 1),
  p("chemical", "Chemical handling", "ការប្រើប្រាស់សារធាតុគីមី", "化学品处理", "Safety", false, 12, "Compliance team", 2),
  p("machine_safety", "Machine safety", "សុវត្ថិភាពម៉ាស៊ីន", "机器安全", "Safety", true, 12, "Maintenance supervisor", 2),
  p("code_of_conduct", "Compliance / code of conduct", "ក្រមសីលធម៌ និងអនុលោមភាព", "合规 / 行为准则", "Compliance", true, 12, "Compliance team", 2),
  p("anti_harassment", "Anti-harassment", "ការប្រឆាំងការយាយី", "反骚扰", "Compliance", true, 12, "HR team", 2),
  p("supervisor_leadership", "Supervisor leadership", "ភាពជាអ្នកដឹកនាំសម្រាប់ប្រធាន", "主管领导力", "Leadership", false, 0, "External trainer", 8),
  p("quality_basics", "Quality basics", "មូលដ្ឋានគ្រឹះគុណភាព", "品质基础", "Quality", false, 0, "Quality manager", 3),
  p("forklift", "Forklift driving", "ការបើកបររថយន្តលើកទំនិញ", "叉车驾驶", "Skills", false, 24, "Licensed instructor", 8),
].map((x, i) => ({ ...x, order: i }));

/** Who a program is for (demo seeding + "missing" checks). Empty = everyone. */
export const AUDIENCE: Record<string, string[]> = {
  chemical: ["Finishing", "Warehouse", "Maintenance", "QC"],
  machine_safety: ["Sewing", "Cutting", "Finishing", "Maintenance"],
  supervisor_leadership: [],
  quality_basics: ["QC", "Sewing", "Finishing"],
  forklift: ["Warehouse", "Shipping"],
};
/** Mandatory programs apply to everyone unless AUDIENCE narrows them. */
export function appliesTo(prog: Pick<Program, "key">, section: string | undefined): boolean {
  const a = AUDIENCE[prog.key];
  return !a || !a.length || a.includes(section || "");
}

export function addMonths(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
