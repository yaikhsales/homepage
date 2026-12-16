/* YHR government-portal agents — LACMS, FWCMS, NSSF (Gamini 2026-12-16).
 *
 * The same idea as the IEWS White/Green agents on the GDT portal: a fixed list of
 * commands (log in, fill a form, check status, download) that an agent runs in a
 * Chrome where the user has signed in themselves. On the yaikh.com demo
 * (TEST FACTORY CO LTD) every run is SIMULATED — nothing is sent to the real
 * portals and no password is ever asked for or stored.
 *
 * Mongo `gov_agent_jobs`: { no: GA-YYYY-NNNN, portal, command, items: [{employee_no, name, …}],
 *   status: queued|login|filling|submitted|done|failed, log: [{at, step}], result: {receipt?, note?, error?},
 *   by, demo, sim, createdAt, updatedAt }
 *
 * Research (checked 2026-12-16; anything not confirmed is marked `confirm: true`):
 *  - LACMS (lacms.mlvt.gov.kh, MLVT): staff list within 7 days of signing a contract (15 for agriculture);
 *    payroll book / enterprise book templates downloaded from LACMS (Prakas 113/25, May 2025);
 *    online self-declaration twice a year, June and December.
 *    Sources: KPMG Cambodia TU July 2025; Andersen Cambodia Labor Booklet 2025; Tilleke & Gibbins 2025.
 *  - FWCMS (fwcms.mlvt.gov.kh, MLVT): Foreign Manpower Quota first (2026 window 1 Sep – 30 Nov 2025),
 *    then work permit + employment card online with passport, latest patent tax certificate,
 *    medical form and 4×6 photo; new arrivals apply within 90 days; renewals by 31 March;
 *    about USD 100 government fee + USD 30 online fee.
 *    Sources: Tilleke & Gibbins (online application, Notification 110/23); KPMG Cambodia 2025–2026 updates.
 *  - NSSF (enterprise.nssf.gov.kh / NSSF Enterprise App): register a new employee within 3 days of
 *    the start date (or declare one who already has a card); occupational-risk + health-care
 *    contributions due by the 15th of the following month; late interest charged;
 *    contributory wage KHR 600,000 – 1,500,000 from the Nov 2026 period (Prakas 234, Notif. 3135/26);
 *    registration and penalty rules revised 6 Nov 2026 (Prakas 274/26, 275/26).
 *    Sources: nssf.gov.kh "Contribution payment"; DFDL / ASEAN Briefing Nov 2026; KPMG Cambodia Nov 2026; PwC tax summaries.
 */
export const GOV_JOBS = "gov_agent_jobs";
export const PORTAL_KEYS = ["lacms", "fwcms", "nssf"] as const;
export type PortalKey = (typeof PORTAL_KEYS)[number];

/** What a command sends: people picked from our own HR data. */
export type ItemSource = "none" | "new_hires" | "leavers" | "foreign" | "foreign_new" | "nssf_all" | "headcount";

export type Command = {
  key: string; en: string; km: string; zh: string;
  what: string;          // one line: what the agent does on the portal
  items: ItemSource;
  confirm?: boolean;     // our research could not confirm this form — "to confirm"
  declares?: boolean;    // a done run marks its people as declared for this command
};

export type Portal = {
  key: PortalKey; name: string; full: string; km: string; url: string; owner: string;
  commands: Command[]; rules: string[]; sources: { label: string; url: string }[];
};

export const PORTALS: Record<PortalKey, Portal> = {
  lacms: {
    key: "lacms", name: "LACMS", full: "Labour Automated Central Management System", km: "ប្រព័ន្ធគ្រប់គ្រងការងារ (LACMS)",
    url: "https://lacms.mlvt.gov.kh/", owner: "Ministry of Labour and Vocational Training (MLVT)",
    commands: [
      { key: "login", en: "Log in", km: "ចូលប្រព័ន្ធ", zh: "登录", what: "Opens LACMS in your Chrome and waits for you to sign in.", items: "none" },
      { key: "declare_new_hires", en: "Declare new hires (staff list)", km: "ប្រកាសបុគ្គលិកថ្មី", zh: "申报新员工", what: "Adds new contracts to the enterprise staff list — due within 7 days of signing.", items: "new_hires", declares: true },
      { key: "declare_leavers", en: "Declare leavers", km: "ប្រកាសបុគ្គលិកឈប់", zh: "申报离职员工", what: "Marks people who left in the staff list (staff movement).", items: "leavers", declares: true, confirm: true },
      { key: "self_declaration", en: "Half-year self-declaration", km: "ការប្រកាសដោយខ្លួនឯងប្រចាំឆមាស", zh: "半年度自我申报", what: "Fills the June / December online self-declaration with our headcount.", items: "headcount" },
      { key: "payroll_book", en: "Download payroll / enterprise book", km: "ទាញយកសៀវភៅបើកប្រាក់ខែ", zh: "下载工资簿/企业簿", what: "Downloads the new payroll book or enterprise book template (Prakas 113/25).", items: "none" },
      { key: "workbooks", en: "Apply worker workbooks", km: "ស្នើសុំសៀវភៅការងារ", zh: "申请劳工手册", what: "Requests workbooks for new workers who have none yet.", items: "new_hires", declares: true, confirm: true },
      { key: "internal_regulations", en: "Submit internal regulations", km: "ដាក់បទបញ្ជាផ្ទៃក្នុង", zh: "提交内部规章", what: "Uploads the company's internal work rules for approval.", items: "none", confirm: true },
      { key: "check_status", en: "Check application status", km: "ពិនិត្យស្ថានភាព", zh: "查询申请状态", what: "Reads the status of every open application.", items: "none" },
      { key: "download_receipts", en: "Download receipts", km: "ទាញយកបង្កាន់ដៃ", zh: "下载回执", what: "Saves the latest receipts and approval letters to YHR.", items: "none" },
      { key: "update_enterprise", en: "Update enterprise info", km: "កែប្រែព័ត៌មានសហគ្រាស", zh: "更新企业信息", what: "Updates address, owner and contact details.", items: "none", confirm: true },
    ],
    rules: [
      "Staff list: within 7 days of signing a contract (15 days for agriculture).",
      "Self-declaration: twice a year, June and December — no fee.",
      "Payroll and enterprise books: download the current template from LACMS (Prakas 113/25).",
    ],
    sources: [
      { label: "KPMG Cambodia — Labor compliance updates, July 2025", url: "https://kpmg.com/kh/en/insights/2025/07/cambodia-labor-compliance-updates-kpmg-july2025.html" },
      { label: "Andersen — Cambodia Labor Booklet 2025", url: "https://kh.andersen.com/wp-content/uploads/2025/04/Cambodia-Labor-Booklet-2025.pdf" },
      { label: "Tilleke & Gibbins — New requirements for enterprise payroll books", url: "https://www.tilleke.com/insights/cambodia-issues-new-requirements-for-enterprise-payroll-books/" },
    ],
  },
  fwcms: {
    key: "fwcms", name: "FWCMS", full: "Foreign Workforce Centralized Management System", km: "ប្រព័ន្ធគ្រប់គ្រងពលករបរទេស (FWCMS)",
    url: "https://fwcms.mlvt.gov.kh/", owner: "Ministry of Labour and Vocational Training (MLVT)",
    commands: [
      { key: "login", en: "Log in", km: "ចូលប្រព័ន្ធ", zh: "登录", what: "Opens FWCMS in your Chrome and waits for you to sign in.", items: "none" },
      { key: "quota_request", en: "Foreign manpower quota (next year)", km: "ស្នើសុំកូតាពលករបរទេស", zh: "申请外籍劳工配额", what: "Requests next year's quota for our foreign staff — window 1 Sep to 30 Nov.", items: "foreign" },
      { key: "new_work_permit", en: "New work permit + employment card", km: "ស្នើសុំប័ណ្ណការងារថ្មី", zh: "申请新工作许可证", what: "Applies for new arrivals (within 90 days): passport, patent tax certificate, medical form, 4×6 photo.", items: "foreign_new", declares: true },
      { key: "renew_permit", en: "Renew work permits / employment cards", km: "បន្តប័ណ្ណការងារ", zh: "续签工作许可证", what: "Renews every foreign worker's permit for the coming year — due by 31 March.", items: "foreign", declares: true },
      { key: "pay_fees", en: "Pay permit fees", km: "បង់ថ្លៃសេវា", zh: "缴纳许可费用", what: "Prepares the fee payment (about USD 100 per permit + USD 30 online fee). A person approves the payment.", items: "foreign" },
      { key: "check_status", en: "Check application status", km: "ពិនិត្យស្ថានភាព", zh: "查询申请状态", what: "Reads the status of quota and permit applications.", items: "none" },
      { key: "download_permits", en: "Download permits and cards", km: "ទាញយកប័ណ្ណការងារ", zh: "下载许可证", what: "Saves approved permits and employment cards to each person's documents.", items: "none" },
    ],
    rules: [
      "Quota first: no work permit without a valid Foreign Manpower Quota (2026 window was 1 Sep – 30 Nov 2025).",
      "New arrivals apply within 90 days; renewals are due by 31 March.",
      "Working without a valid permit can be fined about KHR 50.4 million (Joint Prakas 498).",
    ],
    sources: [
      { label: "Tilleke & Gibbins — Online application for work permits", url: "https://www.tilleke.com/insights/cambodia-new-online-application-foreigners-obtain-work-permits/" },
      { label: "KPMG Cambodia — 2026 Foreign Manpower Quota deadline", url: "https://kpmg.com/kh/en/home/insights/2025/09/deadline-approaching-apply-for-2026-foreign-manpower-quota-by-november.html" },
      { label: "ASEAN Briefing — New work permit rules", url: "https://aseanbriefing.com/news/new-work-permit-rules-for-foreign-employees-in-cambodia" },
    ],
  },
  nssf: {
    key: "nssf", name: "NSSF", full: "National Social Security Fund — Enterprise portal", km: "បេឡាជាតិរបបសន្តិសុខសង្គម (ប.ស.ស)",
    url: "https://enterprise.nssf.gov.kh/", owner: "National Social Security Fund",
    commands: [
      { key: "login", en: "Log in", km: "ចូលប្រព័ន្ធ", zh: "登录", what: "Opens the NSSF enterprise portal in your Chrome and waits for you to sign in.", items: "none" },
      { key: "register_employee", en: "Register new employees", km: "ចុះឈ្មោះបុគ្គលិកថ្មី", zh: "登记新员工", what: "Registers new staff (or declares those who already have an NSSF card) — within 3 days of starting.", items: "new_hires", declares: true },
      { key: "deregister_leaver", en: "Deregister leavers", km: "លុបឈ្មោះបុគ្គលិកឈប់", zh: "注销离职员工", what: "Ends NSSF cover for people who left.", items: "leavers", declares: true, confirm: true },
      { key: "monthly_declaration", en: "Monthly contribution declaration", km: "ប្រកាសភាគទានប្រចាំខែ", zh: "每月缴费申报", what: "Declares every insured worker's wage for the month and works out the contributions.", items: "nssf_all" },
      { key: "pay_contribution", en: "Pay contributions", km: "បង់ភាគទាន", zh: "缴纳社保费", what: "Prepares the payment — due by the 15th of the next month. A person approves the payment.", items: "none" },
      { key: "check_status", en: "Check status", km: "ពិនិត្យស្ថានភាព", zh: "查询状态", what: "Reads registrations, declarations and payments.", items: "none" },
      { key: "download_cards", en: "Download NSSF cards", km: "ទាញយកប័ណ្ណ ប.ស.ស", zh: "下载社保卡", what: "Saves new members' NSSF cards to their documents.", items: "new_hires" },
      { key: "work_injury", en: "Work-injury report", km: "របាយការណ៍គ្រោះថ្នាក់ការងារ", zh: "工伤报告", what: "Files a work-accident report from the HR incident record.", items: "none", confirm: true },
      { key: "maternity_claim", en: "Maternity / sickness claim", km: "ទាមទារប្រាក់មាតុភាព / ជំងឺ", zh: "产假/病假申领", what: "Files a maternity or sickness benefit claim.", items: "none", confirm: true },
    ],
    rules: [
      "Register new employees within 3 days of their start date; unregistered staff's work-injury costs fall on the employer.",
      "Occupational risk + health care contributions are due by the 15th of the following month; late payment carries interest.",
      "Contributory wage: KHR 600,000 – 1,500,000 a month from the November 2026 period (Prakas 234).",
    ],
    sources: [
      { label: "NSSF — Contribution payment", url: "https://www.nssf.gov.kh/?p=3267" },
      { label: "DFDL — New NSSF registration rules and fines (Prakas 274/26, 275/26)", url: "https://www.dfdl.com/insights/legal-and-tax-updates/nssf-registration-rules-and-fines-for-employers/" },
      { label: "KPMG Cambodia — New minimum and ceiling contributory wages, Nov 2026", url: "https://kpmg.com/kh/en/insights/2026/11/new-minimum-and-ceiling-contributory-wages-under-social-security.html" },
      { label: "PwC — Cambodia other taxes (social security)", url: "https://taxsummaries.pwc.com/cambodia/individual/other-taxes" },
    ],
  },
};

/** NSSF contribution rates used for the demo calculation — training figures, confirm with NSSF. */
export const NSSF_RATES = {
  khrPerUsd: 4100,
  wageMinKhr: 600_000,
  wageMaxKhr: 1_500_000,
  schemes: [
    { key: "occupational_risk", en: "Occupational risk", employer: 0.008, employee: 0, confirm: false },
    { key: "health_care", en: "Health care", employer: 0.026, employee: 0, confirm: true },
    { key: "pension", en: "Pension", employer: 0.02, employee: 0.02, confirm: true },
  ],
  note: "Occupational risk is paid by the employer only. Health care 2.6% and pension 2% + 2% are the commonly published rates — confirm with NSSF before filing; the pension rate is scheduled to rise in 2027.",
};

/** The simulated run: each step and how many seconds after Run it is reached. */
export const SIM_STEPS: { at: number; status: string; step: string }[] = [
  { at: 0, status: "queued", step: "Queued for the agent." },
  { at: 2, status: "login", step: "Opened the portal — waiting for your sign-in (demo: signed in)." },
  { at: 5, status: "filling", step: "Filling the form from YHR records." },
  { at: 9, status: "submitted", step: "Submitted — waiting for the portal's reply." },
  { at: 12, status: "done", step: "Done — receipt saved to YHR." },
];
