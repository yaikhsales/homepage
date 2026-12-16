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

/** A title or line of text. `zh` is used on Chinese-language posts. */
export type Bilingual = { km: string; en: string; zh?: string };

/** Poster language: Khmer posts (Khmer above English) or Chinese posts (Chinese above English). */
export const LANGS = ["km", "zh"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);
/** The line shown above the English one, by poster language. */
export const local = (b: Bilingual, lang: Lang = "km") => (lang === "zh" ? b.zh || b.km : b.km || b.zh || "");

export const TEMPLATES = [
  { id: "teal", name: "Dark teal · tech" },
  { id: "orange", name: "Bright orange · factory" },
  { id: "blue", name: "Clean blue · corporate" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];
export const isTemplate = (v: unknown): v is TemplateId => TEMPLATES.some((t) => t.id === v);

/** Preset staff titles (factory workers don't apply this way); HR can also type their own. */
export const JOB_TITLES: Bilingual[] = [
  { km: "អ្នកសម្របសម្រួលការបញ្ជាទិញ", en: "Merchandiser", zh: "跟单员" },
  { km: "អ្នកត្រួតពិនិត្យគុណភាព", en: "Quality Controller", zh: "品质检验员" },
  { km: "ប្រធានត្រួតពិនិត្យគុណភាព", en: "QC Supervisor", zh: "品质主管" },
  { km: "អ្នកគ្រប់គ្រង", en: "Supervisor", zh: "主管" },
  { km: "អ្នកគ្រប់គ្រងផលិតកម្ម", en: "Production Supervisor", zh: "生产主管" },
  { km: "អ្នកគ្រប់គ្រងផ្នែកបញ្ចប់", en: "Finishing Supervisor", zh: "后整主管" },
  { km: "ប្រធានខ្សែផលិតកម្ម", en: "Line Leader", zh: "拉长" },
  { km: "ជំនួយការធនធានមនុស្ស", en: "HR Assistant", zh: "人事助理" },
  { km: "បុគ្គលិកឃ្លាំង", en: "Warehouse Clerk", zh: "仓管员" },
];

export const POSTER_TEXT = {
  headline: { km: "ឱកាសការងារ", en: "Job Opportunity", zh: "工作机会" } as Bilingual,
  subtitle: { km: "ចូលរួមជាមួយក្រុមការងារ TEST FACTORY", en: "Join the TEST FACTORY team", zh: "加入 TEST FACTORY 团队" } as Bilingual,
  intro: {
    km: "រោងចក្រ TEST FACTORY CO LTD កំពុងពង្រីកផលិតកម្ម ហើយកំពុងស្វែងរកបុគ្គលិកថ្មីដែលមានការប្តេជ្ញាចិត្ត។ ចូលរួមជាមួយយើង ដើម្បីរីកចម្រើនជាមួយគ្នា!",
    en: "TEST FACTORY CO LTD is growing and looking for committed new team members. Grow with us!",
    zh: "TEST FACTORY CO LTD 业务不断发展，诚邀有责任心的新同事加入，与我们共同成长！",
  } as Bilingual,
  positions: { km: "មុខតំណែងជ្រើសរើស", en: "Open positions", zh: "招聘职位" } as Bilingual,
  benefits: [
    { km: "ប្រាក់ខែប្រកួតប្រជែង", en: "Competitive salary", zh: "薪资有竞争力" },
    { km: "ប្រាក់រង្វាន់វត្តមាន និងប្រាក់ម៉ោងបន្ថែម", en: "Attendance bonus and overtime", zh: "全勤奖及加班费" },
    { km: "បណ្តុះបណ្តាលការងារ និង ប.ស.ស (NSSF)", en: "On-the-job training and NSSF", zh: "在职培训及社保 (NSSF)" },
  ] as Bilingual[],
  apply: { km: "ដាក់ពាក្យ", en: "Apply", zh: "申请" } as Bilingual,
  closing: { km: "ផុតកំណត់ទទួលពាក្យ", en: "Closing date", zh: "截止日期" } as Bilingual,
  salary: { km: "ប្រាក់ខែ", en: "Salary", zh: "月薪" } as Bilingual,
  perMonth: { km: "ក្នុងមួយខែ", en: "per month", zh: "" } as Bilingual,
};

export type Salary = { show: boolean; min?: number | null; max?: number | null };

/** What the poster needs. Saved on the job_postings document. */
export type JobPost = {
  no?: string;
  template: TemplateId;
  lang?: Lang; // default "km"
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
  return {
    km: `${POSTER_TEXT.salary.km} ${km} ${POSTER_TEXT.perMonth.km}`,
    en: `${POSTER_TEXT.salary.en} ${en} ${POSTER_TEXT.perMonth.en}`,
    zh: `${POSTER_TEXT.salary.zh} ${en}`,
  };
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
      const b: Bilingual = { km: String(o.km || "").trim().slice(0, 60), en: String(o.en || "").trim().slice(0, 60) };
      const zh = String(o.zh || "").trim().slice(0, 60);
      return zh ? { ...b, zh } : b;
    })
    .filter((t) => t.en || t.km || t.zh);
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
  const lang: Lang = isLang(body.lang) ? body.lang : "km";
  return { template, lang, titles, salary, closing_at };
}

/* ───────── Applicant profiles (applicant_profiles, AP-YYYY-NNN) ───────── */

/** The contact keys a person is recognised by. Never sent back to the browser. */
export type Contact = { phone?: string; telegram?: string; email?: string };

/** Cambodian numbers: drop spaces, a leading +855 / 855 / 0 → "12345678". */
export function normPhone(v: unknown): string {
  let d = String(v || "").replace(/\D/g, "");
  if (d.startsWith("855")) d = d.slice(3);
  d = d.replace(/^0+/, "");
  return d.length >= 8 && d.length <= 10 ? d : "";
}
export function normTelegram(v: unknown): string {
  const t = String(v || "").trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//i, "").toLowerCase();
  return /^[a-z0-9_]{4,32}$/.test(t) ? t : "";
}
export function normEmail(v: unknown): string {
  const e = String(v || "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120 ? e : "";
}
/** Clean contact, or an error string. At least one of the three is needed. */
export function cleanContact(body: Record<string, unknown>): Contact | string {
  const c: Contact = {};
  const rawPhone = String(body.phone || "").trim();
  const rawTg = String(body.telegram || "").trim();
  const rawEmail = String(body.email || "").trim();
  if (rawPhone) {
    c.phone = normPhone(rawPhone);
    if (!c.phone) return "Please check the phone number. · សូមពិនិត្យលេខទូរស័ព្ទ";
  }
  if (rawTg) {
    c.telegram = normTelegram(rawTg);
    if (!c.telegram) return "Please check the Telegram username.";
  }
  if (rawEmail) {
    c.email = normEmail(rawEmail);
    if (!c.email) return "Please check the email address.";
  }
  if (!c.phone && !c.telegram && !c.email) return "Enter your phone number, Telegram or email. · សូមបញ្ចូលលេខទូរស័ព្ទ";
  return c;
}

/* ───────── First application (Gamini's official form, step 1 only) ─────────
 * Copied from TexLink's "Job Application" and trimmed on 2026-12-16: one short
 * step. Background, Agreement, NDA and Contract come later (after interview /
 * onboarding). One list drives the public form, the server check and the
 * dashboard view — change the form by editing FORM_FIELDS only.
 * Phone / Telegram / email are not here: they come from the applicant profile. */

export type FormField = {
  key: string;
  type: "text" | "date" | "select" | "radio" | "textarea";
  label: Bilingual;
  hint?: Bilingual;
  required?: boolean;
  options?: { value: string; label: Bilingual }[];
  max?: number; // text length
  group?: "main" | "alt"; // alt = Alternative Contact box
  wide?: boolean; // full row on desktop
};

export const FORM_VERSION = "official-step1-2026-12";

export const FORM_FIELDS: FormField[] = [
  {
    key: "sex", type: "radio", required: true, label: { km: "ភេទ", en: "Gender", zh: "性别" },
    options: [
      { value: "M", label: { km: "ប្រុស", en: "Male", zh: "男" } },
      { value: "F", label: { km: "ស្រី", en: "Female", zh: "女" } },
    ],
  },
  { key: "position", type: "select", required: true, label: { km: "មុខតំណែងដាក់ពាក្យ", en: "Position applied", zh: "应聘职位" } },
  { key: "name_en", type: "text", required: true, max: 80, label: { km: "ឈ្មោះពេញ", en: "Full name", zh: "姓名" } },
  {
    key: "name_kh", type: "text", max: 80, label: { km: "ឈ្មោះពេញ (ខ្មែរ)", en: "Full name (Khmer)", zh: "高棉文姓名" },
    hint: { km: "ទុកចោល ប្រសិនបើមិនមែនជាជនជាតិខ្មែរ", en: "Leave blank if not Khmer", zh: "非柬埔寨籍可不填" },
  },
  {
    key: "nationality", type: "select", required: true, label: { km: "សញ្ជាតិ", en: "Nationality", zh: "国籍" },
    options: [
      { value: "Cambodian", label: { km: "ខ្មែរ", en: "Cambodian", zh: "柬埔寨" } },
      { value: "Chinese", label: { km: "ចិន", en: "Chinese", zh: "中国" } },
      { value: "Vietnamese", label: { km: "វៀតណាម", en: "Vietnamese", zh: "越南" } },
      { value: "Thai", label: { km: "ថៃ", en: "Thai", zh: "泰国" } },
      { value: "Malaysian", label: { km: "ម៉ាឡេស៊ី", en: "Malaysian", zh: "马来西亚" } },
      { value: "Other", label: { km: "ផ្សេងៗ", en: "Other", zh: "其他" } },
    ],
  },
  { key: "dob", type: "date", required: true, label: { km: "ថ្ងៃខែឆ្នាំកំណើត", en: "Date of birth", zh: "出生日期" } },
  { key: "id_card", type: "text", max: 30, label: { km: "លេខអត្តសញ្ញាណប័ណ្ណ", en: "ID card number", zh: "身份证/护照号" } },
  { key: "place_of_birth", type: "text", max: 120, label: { km: "ទីកន្លែងកំណើត", en: "Place of birth", zh: "出生地" } },
  { key: "address", type: "textarea", required: true, max: 240, wide: true, label: { km: "អាសយដ្ឋានបច្ចុប្បន្ន", en: "Present address", zh: "现住址" } },
  { key: "alt_name", type: "text", required: true, max: 80, group: "alt", label: { km: "ឈ្មោះ", en: "Name", zh: "姓名" } },
  { key: "alt_relation", type: "text", required: true, max: 40, group: "alt", label: { km: "ត្រូវជា", en: "Relationship", zh: "关系" } },
  { key: "alt_phone", type: "text", required: true, max: 30, group: "alt", label: { km: "លេខទូរស័ព្ទ", en: "Tel", zh: "电话" } },
  { key: "alt_address", type: "text", max: 160, group: "alt", label: { km: "អាសយដ្ឋាន", en: "Address", zh: "地址" } },
];

export const ALT_CONTACT_TITLE: Bilingual = { km: "ទំនាក់ទំនងបម្រុង", en: "Alternative contact", zh: "备用联系人" };

/** Check submitted answers against FORM_FIELDS. Returns an error string or clean answers. */
export function cleanAnswers(raw: Record<string, unknown>, positions: string[]): Record<string, string | null> | string {
  const out: Record<string, string | null> = {};
  for (const f of FORM_FIELDS) {
    let s = String(raw[f.key] ?? "").trim();
    if (f.key === "position") {
      if (!positions.includes(s)) return "Please pick a position. · សូមជ្រើសរើសមុខតំណែង";
    } else if (f.options) {
      if (s && !f.options.some((o) => o.value === s)) s = "";
    } else if (f.type === "date") {
      if (s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) s = "";
      if (s && (s < "1940-01-01" || s > new Date().toISOString().slice(0, 10))) s = "";
    } else {
      s = s.replace(/\s+/g, f.type === "textarea" ? " " : " ").slice(0, f.max || 200);
    }
    if (f.required && !s) return `Please fill in: ${f.label.en} · ${f.label.km}`;
    out[f.key] = s || null;
  }
  return out;
}

/** The fields the AI may fill from a CV (no position, no IDs it can't know). */
export const CV_FIELDS = ["sex", "name_en", "name_kh", "nationality", "dob", "place_of_birth", "address"] as const;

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
