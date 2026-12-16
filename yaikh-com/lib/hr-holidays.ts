/* YHR — the ONE Cambodia public-holiday list for HR (HR Calendar, Leave, payroll).
 * Dates come from components/task/cambodia-holidays.ts (2026–2027). Lunar holidays
 * (Visak Bochea, Royal Plowing, Pchum Ben, Water Festival) and every 2027 date are
 * marked to_confirm until the government issues the official sub-decree for the year.
 */
import { CAMBODIA_HOLIDAYS } from "@/components/task/cambodia-holidays";

export type HrHoliday = { date: string; en: string; km: string; to_confirm: boolean };

const KM: Record<string, string> = {
  "New Year's Day": "ទិវាចូលឆ្នាំសកល",
  "Victory over Genocide": "ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍",
  "International Women's Day": "ទិវានារីអន្តរជាតិ",
  "Khmer New Year": "ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ",
  "Khmer New Year Holiday": "ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ",
  "Labour Day": "ទិវាពលកម្មអន្តរជាតិ",
  "Visak Bochea": "ពិធីបុណ្យវិសាខបូជា",
  "Royal Plowing Ceremony": "ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល",
  "King's Birthday": "ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម ព្រះមហាក្សត្រ",
  "King Mother's Birthday": "ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម ព្រះវររាជមាតា",
  "Constitution Day": "ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ",
  "Pchum Ben": "ពិធីបុណ្យភ្ជុំបិណ្ឌ",
  "Pchum Ben Holiday": "ពិធីបុណ្យភ្ជុំបិណ្ឌ",
  "Commemoration of King Father": "ទិវាប្រារព្ធពិធីគោរពព្រះវិញ្ញាណក្ខន្ធ ព្រះបរមរតនកោដ្ឋ",
  "King's Coronation Day": "ព្រះរាជពិធីគ្រងព្រះបរមរាជសម្បត្តិ",
  "Independence Day": "ពិធីបុណ្យឯករាជ្យជាតិ",
  "Water Festival": "ព្រះរាជពិធីបុណ្យអុំទូក",
  "Water Festival Holiday": "ព្រះរាជពិធីបុណ្យអុំទូក",
  "Peace Day": "ទិវាសន្តិភាពនៅកម្ពុជា",
};
const LUNAR = /Visak|Plowing|Pchum|Water Festival/;

export const HR_HOLIDAYS: HrHoliday[] = CAMBODIA_HOLIDAYS.map((h) => ({
  date: h.date, en: h.name, km: KM[h.name] || h.name, to_confirm: LUNAR.test(h.name) || h.date >= "2027-01-01",
}));

const BY_DATE = new Map(HR_HOLIDAYS.map((h) => [h.date, h]));
export const isHoliday = (date: string): HrHoliday | undefined => BY_DATE.get(date);
