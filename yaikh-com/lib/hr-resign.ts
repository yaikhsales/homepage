/* YHR Resign — everyone who left, and the patterns behind it (Gamini 2026-12-16).
 * Mongo `hr_resignations`, one record per departure:
 *   { no: RS-YYYY-NNN, employee_no, name_en, name_kh, sex, department, line, position,
 *     join_date, last_day, tenure_days, type, reason, note, province, notice_given,
 *     exit_notes, confidential (harassment), final_pay: { status: pending|paid, amount? },
 *     by, demo, createdAt, updatedAt }
 * Leaving keeps the rest of YHR in step: workforce_master.status = "resigned",
 * the contract is closed (last_action "not_renewed" or "left"), and the induction's
 * System Info status becomes Resigned / Abandoned / Not Renewed / Terminated / Contract Ended.
 */
export const RESIGNS = "hr_resignations";

export type Label = { key: string; en: string; km: string; zh: string };

export const RESIGN_TYPES: Label[] = [
  { key: "resigned", en: "Resigned", km: "លាឈប់", zh: "辞职" },
  { key: "abandoned", en: "Abandoned", km: "បោះបង់ការងារ", zh: "自动离职" },
  { key: "not_renewed", en: "Not renewed", km: "មិនបន្តកិច្ចសន្យា", zh: "不续约" },
  { key: "terminated", en: "Terminated", km: "បញ្ចប់ការងារ", zh: "解雇" },
  { key: "contract_ended", en: "Contract ended", km: "កិច្ចសន្យាផុតកំណត់", zh: "合同期满" },
];

/** Induction System Info status for each leaving type. */
export const INDUCTION_STATUS: Record<string, string> = {
  resigned: "Resigned", abandoned: "Abandoned", not_renewed: "Not Renewed", terminated: "Terminated", contract_ended: "Contract Ended",
};

export const RESIGN_REASONS: Label[] = [
  { key: "better_pay", en: "Better pay elsewhere", km: "ប្រាក់ខែល្អជាងនៅកន្លែងផ្សេង", zh: "别处薪资更高" },
  { key: "family", en: "Family reasons", km: "មូលហេតុគ្រួសារ", zh: "家庭原因" },
  { key: "health", en: "Health / pregnancy", km: "សុខភាព / មានផ្ទៃពោះ", zh: "健康 / 怀孕" },
  { key: "home_province", en: "Returning to home province", km: "ត្រឡប់ទៅស្រុកកំណើត", zh: "返回家乡" },
  { key: "abroad", en: "Migrating abroad (Thailand / Korea / Japan)", km: "ទៅធ្វើការនៅបរទេស (ថៃ / កូរ៉េ / ជប៉ុន)", zh: "出国务工（泰国/韩国/日本）" },
  { key: "supervisor", en: "Supervisor treatment", km: "ការប្រព្រឹត្តរបស់ប្រធាន", zh: "主管对待方式" },
  { key: "harassment", en: "Harassment", km: "ការយាយី", zh: "骚扰" },
  { key: "workload", en: "Workload / OT", km: "បន្ទុកការងារ / ម៉ោងបន្ថែម", zh: "工作量 / 加班" },
  { key: "transport", en: "Transport / distance", km: "ការធ្វើដំណើរ / ចម្ងាយ", zh: "交通 / 距离" },
  { key: "study", en: "Study", km: "ការសិក្សា", zh: "学习" },
  { key: "contract_ended", en: "Contract ended", km: "កិច្ចសន្យាផុតកំណត់", zh: "合同到期" },
  { key: "abandoned", en: "Abandoned (no notice)", km: "បោះបង់ការងារ (គ្មានការជូនដំណឹង)", zh: "自动离职（未通知）" },
  { key: "other", en: "Other", km: "ផ្សេងៗ", zh: "其他" },
];

/** Cambodia's 25 provinces — same names as the induction form. */
export const PROVINCES: [string, string][] = [
  ["កណ្ដាល", "Kandal"], ["កែប", "Kep"], ["កោះកុង", "Koh Kong"], ["កំពង់ចាម", "Kampong Cham"], ["កំពង់ឆ្នាំង", "Kampong Chhnang"],
  ["កំពង់ធំ", "Kampong Thom"], ["កំពង់ស្ពឺ", "Kampong Speu"], ["កំពត", "Kampot"], ["ក្រចេះ", "Kratie"], ["តាកែវ", "Takeo"],
  ["ត្បូងឃ្មុំ", "Tboung Khmum"], ["បន្ទាយមានជ័យ", "Banteay Meanchey"], ["បាត់ដំបង", "Battambang"], ["ប៉ៃលិន", "Pailin"], ["ពោធិ៍សាត់", "Pursat"],
  ["ព្រៃវែង", "Prey Veng"], ["ព្រះវិហារ", "Preah Vihear"], ["ព្រះសីហនុ", "Preah Sihanouk"], ["ភ្នំពេញ", "Phnom Penh"], ["មណ្ឌលគិរី", "Mondul Kiri"],
  ["រតនគិរី", "Ratanak Kiri"], ["សៀមរាប", "Siemreap"], ["ស្ទឹងត្រែង", "Stung Treng"], ["ស្វាយរៀង", "Svay Rieng"], ["ឧត្ដរមានជ័យ", "Oddar Meanchey"],
];

export const TYPE_KEYS = RESIGN_TYPES.map((t) => t.key);
export const REASON_KEYS = RESIGN_REASONS.map((r) => r.key);
export const PROVINCE_KEYS = PROVINCES.map(([, en]) => en);

export function tenureDays(join: string | null | undefined, last: string): number | null {
  if (!join) return null;
  const d = Math.round((Date.parse(`${last}T00:00:00Z`) - Date.parse(`${join}T00:00:00Z`)) / 864e5);
  return Number.isFinite(d) && d >= 0 ? d : null;
}
