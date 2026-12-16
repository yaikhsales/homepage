/* Job posts made in YHR → Recruitment → Create Post, shown as a poster and
 * shared as https://yaikh.com/join/<JP-no> (Facebook, Telegram …).
 *
 * The company is the workshop's demo factory, TEST FACTORY CO LTD. Every
 * contact detail here is fake on purpose (.example domains) — no real
 * person, ministry or brand appears on a poster.
 *
 * Pure data + helpers, safe on server and client.
 */

export const COMPANY = {
  name: "TEST FACTORY CO LTD",
  nameKm: "រោងចក្រ TEST FACTORY",
  email: "hr@testfactory.example",
  site: "testfactory.example",
  cityKm: "ភ្នំពេញ",
  city: "Phnom Penh",
  logo: "/brand/test-factory-logo.svg",
};

export type Bilingual = { km: string; en: string };

export const TEMPLATES = [
  { id: "teal", name: "Dark teal · tech" },
  { id: "orange", name: "Bright orange · factory" },
  { id: "blue", name: "Clean blue · corporate" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];
export const isTemplate = (v: unknown): v is TemplateId => TEMPLATES.some((t) => t.id === v);

/** Preset garment-factory job titles; HR can also type their own. */
export const JOB_TITLES: Bilingual[] = [
  { km: "ជាងដេរ", en: "Sewing Operator" },
  { km: "អ្នកត្រួតពិនិត្យគុណភាព", en: "QC Inspector" },
  { km: "ប្រធានខ្សែផលិតកម្ម", en: "Line Leader" },
  { km: "ជាងកាត់", en: "Cutting Operator" },
  { km: "ជាងអ៊ុត", en: "Ironing Operator" },
  { km: "កម្មករវេចខ្ចប់", en: "Packing Worker" },
  { km: "បុគ្គលិកឃ្លាំង", en: "Warehouse Clerk" },
  { km: "ជាងជួសជុលម៉ាស៊ីន", en: "Mechanic" },
  { km: "ជំនួយការធនធានមនុស្ស", en: "HR Assistant" },
];

export const POSTER_TEXT = {
  headline: { km: "ឱកាសការងារ", en: "Job Opportunity" } as Bilingual,
  subtitle: { km: "ចូលរួមជាមួយក្រុមការងារ TEST FACTORY", en: "Join the TEST FACTORY team" } as Bilingual,
  intro: {
    km: "រោងចក្រ TEST FACTORY CO LTD កំពុងពង្រីកផលិតកម្ម ហើយកំពុងស្វែងរកបុគ្គលិកថ្មីដែលមានការប្តេជ្ញាចិត្ត។ ចូលរួមជាមួយយើង ដើម្បីរីកចម្រើនជាមួយគ្នា!",
    en: "TEST FACTORY CO LTD is growing and looking for committed new team members. Grow with us!",
  } as Bilingual,
  positions: { km: "មុខតំណែងជ្រើសរើស", en: "Open positions" } as Bilingual,
  benefits: [
    { km: "ប្រាក់ខែប្រកួតប្រជែង", en: "Competitive salary" },
    { km: "ប្រាក់រង្វាន់វត្តមាន និងប្រាក់ម៉ោងបន្ថែម", en: "Attendance bonus and overtime" },
    { km: "បណ្តុះបណ្តាលការងារ និង ប.ស.ស (NSSF)", en: "On-the-job training and NSSF" },
  ] as Bilingual[],
  apply: { km: "ដាក់ពាក្យ", en: "Apply" } as Bilingual,
  closing: { km: "ផុតកំណត់ទទួលពាក្យ", en: "Closing date" } as Bilingual,
  salary: { km: "ប្រាក់ខែ", en: "Salary" } as Bilingual,
  perMonth: { km: "ក្នុងមួយខែ", en: "per month" } as Bilingual,
};

export type Salary = { show: boolean; min?: number | null; max?: number | null };

/** What the poster needs. Saved on the job_postings document. */
export type JobPost = {
  no?: string;
  template: TemplateId;
  titles: Bilingual[];
  salary: Salary;
  closing_at: string; // YYYY-MM-DD
};

const KM_DIGITS = "០១២៣៤៥៦៧៨៩";
export const kmDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => KM_DIGITS[Number(d)]);
const KM_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];

export function dateKm(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "";
  return `ថ្ងៃទី${kmDigits(Number(m[3]))} ខែ${KM_MONTHS[Number(m[2]) - 1]} ឆ្នាំ${kmDigits(m[1])}`;
}
export function dateEn(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso || "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function salaryText(s: Salary | undefined): Bilingual | null {
  if (!s?.show) return null;
  const min = Number(s.min) || 0;
  const max = Number(s.max) || 0;
  if (!min && !max) return null;
  const en = min && max && max !== min ? `$${min} – $${max}` : `$${max || min}`;
  const km = min && max && max !== min ? `$${kmDigits(min)} – $${kmDigits(max)}` : `$${kmDigits(max || min)}`;
  return { km: `${POSTER_TEXT.salary.km} ${km} ${POSTER_TEXT.perMonth.km}`, en: `${POSTER_TEXT.salary.en} ${en} ${POSTER_TEXT.perMonth.en}` };
}

export const joinUrl = (no: string) => `https://yaikh.com/join/${encodeURIComponent(no)}`;
export const JP_NO = /^JP-\d{4}-\d{3,4}$/;

/** Clean an untrusted post body (dashboard → API). Returns an error string or the post. */
export function cleanPost(body: Record<string, unknown>): JobPost | string {
  const template = isTemplate(body.template) ? body.template : null;
  if (!template) return "Pick a template.";
  const raw = Array.isArray(body.titles) ? body.titles : [];
  const titles = raw
    .map((t) => {
      const o = (t || {}) as Record<string, unknown>;
      return { km: String(o.km || "").trim().slice(0, 60), en: String(o.en || "").trim().slice(0, 60) };
    })
    .filter((t) => t.en || t.km);
  if (titles.length < 1 || titles.length > 3) return "Pick 1 to 3 job titles.";
  const s = (body.salary || {}) as Record<string, unknown>;
  const num = (v: unknown) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n > 0 && n < 100000 ? n : null;
  };
  const salary: Salary = { show: !!s.show, min: num(s.min), max: num(s.max) };
  if (salary.show && !salary.min && !salary.max) return "Enter the salary, or choose not to show it.";
  if (salary.min && salary.max && salary.min > salary.max) return "The lowest salary is above the highest.";
  const closing_at = String(body.closing_at || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closing_at)) return "Pick a closing date.";
  return { template, titles, salary, closing_at };
}

/** For the dashboard preview iframe: post → URL-safe base64 and back. */
export function encodePreview(p: JobPost): string {
  const json = JSON.stringify(p);
  const b64 = typeof window === "undefined" ? Buffer.from(json, "utf8").toString("base64") : btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodePreview(s: string): JobPost | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const json = typeof window === "undefined" ? Buffer.from(b64, "base64").toString("utf8") : decodeURIComponent(escape(atob(b64)));
    const raw = JSON.parse(json);
    const p = cleanPost(raw);
    if (typeof p === "string") return null;
    return JP_NO.test(String(raw?.no || "")) ? { ...p, no: String(raw.no) } : p;
  } catch {
    return null;
  }
}
