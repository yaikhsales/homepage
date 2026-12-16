/* Sales Force + Contracting & Subscriptions (Gamini 2026-12-17) — Yaikh selling its system to factories.
 * Demo company TEST FACTORY CO LTD; every company, person and partner below is invented.
 *
 * Sales Force: 5 stages per prospect company —
 *   1 contact       first contact (direct / event / referral by an existing client)
 *   2 presentation  first presentation / meeting (recorded → M4 point-by-point notes km/en/zh, follow-ups)
 *   3 demo          hands-on demo, meeting 3 (same as 2)
 *   4 test          test demo released on <company>.yaikh.com (a record only — no real DNS)
 *   5 billing       invoices from IEWS accounting (demo) → Accounting records the payment → "Payment received"
 * Contracting: NDA first, then the system sales contract (direct / intermediary / custom + maintenance);
 *   institutional agreements & MOUs (not sales); renewals 90/60/30 days; subscription fees.
 */

export const SF_SEED_VERSION = 1;
export const SF_COLLECTIONS = {
  companies: "sales_sf_companies",
  meetings: "sales_sf_meetings",
  invoices: "sales_sf_invoices",
  contracts: "sales_sf_contracts",
  institutional: "sales_sf_institutional",
} as const;
export type SfKind = keyof typeof SF_COLLECTIONS;
export const SF_STAGES = ["contact", "presentation", "demo", "test", "billing"] as const;
export const SF_SOURCES = ["direct", "event", "referral"];
export const SF_CHANNELS = ["Phone", "Email", "Telegram", "Walk-in visit", "Event booth", "Video call"];
export const DOMAIN_STATUSES = ["requested", "issued", "active", "expired"];
export const CONTRACT_TYPES = ["direct", "intermediary", "custom"];
export const CONTRACT_STATUSES = ["draft", "sent", "signed", "active", "expiring", "expired", "renewed"];
export const NDA_STATUSES = ["none", "sent", "signed"];
export const INST_TYPES = ["Partnership", "MOU", "Vendor", "Data centre"];
export const INST_STATUSES = ["draft", "active", "renewal due", "expired", "renewed"];
export const MEETING_KINDS = ["presentation", "demo"];
export const SF_TODAY = "2026-12-17";
// fake sales team (same people and order as SALES_TEAM in lib/sales.ts)
export const SF_STAFF = ["Sok Dara", "Chan Rachana", "Lim Vibol", "Heng Sreypov", "Kim Sopheak", "Mao Vanna"];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pad = (n: number, w = 3) => String(n).padStart(w, "0");
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const addMonths = (d: string, n: number) => {
  const [y, m] = d.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1, 2)}-${d.slice(8, 10)}`;
};
type L3 = { km: string; en: string; zh: string };
const L = (en: string, km: string, zh: string): L3 => ({ en, km, zh });

// [name, sub-domain, industry, city, workers, contact, role, plan fee/mo (billing only), billing start month (billing only)]
type Co = [string, string, string, string, number, string, string, number?, number?];
const STAGE_COMPANIES: Record<(typeof SF_STAGES)[number], Co[]> = {
  contact: [
    ["Golden Lotus Garment Co., Ltd.", "goldenlotus", "Knit garments", "Phnom Penh", 1400, "Mr. Chea Sovann", "General Manager"],
    ["Mekong Pearl Knitwear Ltd.", "mekongpearl", "Knitwear", "Kandal", 900, "Ms. Lim Sreyneang", "HR Manager"],
    ["Angkor Thread Works Co., Ltd.", "angkorthread", "Woven shirts", "Siem Reap", 650, "Mr. Wang Jun", "Factory Director"],
    ["Riverside Sewing Co., Ltd.", "riverside", "Sewing CMT", "Kampong Speu", 1100, "Ms. Keo Malis", "Admin Manager"],
    ["Sunrise Bag & Luggage Ltd.", "sunrisebag", "Bags & luggage", "Svay Rieng", 2100, "Mr. Chen Hao", "Operations Manager"],
    ["Kampot Shoe Factory Co., Ltd.", "kampotshoe", "Footwear", "Kampot", 1800, "Mr. Sam Rithy", "Deputy GM"],
    ["Bayon Uniform Co., Ltd.", "bayonuniform", "Uniforms", "Phnom Penh", 420, "Ms. Ouk Sophea", "Owner"],
  ],
  presentation: [
    ["Prey Nob Textile Co., Ltd.", "preynob", "Knit fabric & garments", "Sihanoukville", 2600, "Mr. Lin Wei", "General Manager"],
    ["Lotus Bloom Apparel Ltd.", "lotusbloom", "Ladies' wear", "Phnom Penh", 980, "Ms. Chan Dalin", "HR & Admin Manager"],
    ["Siem Reap Weaving House", "srweaving", "Silk weaving", "Siem Reap", 260, "Ms. Pen Sokunthea", "Owner"],
    ["Tonle Fashion Manufacturing Co., Ltd.", "tonlefashion", "Sportswear", "Kandal", 1650, "Mr. Huang Lei", "Factory Manager"],
    ["Phnom Denim Works Co., Ltd.", "phnomdenim", "Denim & laundry", "Kampong Chhnang", 1300, "Mr. Nhem Dara", "Production Director"],
    ["Jade Leaf Sportswear Ltd.", "jadeleaf", "Activewear", "Takeo", 750, "Ms. Zhou Min", "Finance Manager"],
  ],
  demo: [
    ["Orchid Knit Industries Co., Ltd.", "orchidknit", "Knitwear", "Phnom Penh", 1900, "Mr. Kong Vuthy", "General Manager"],
    ["Kep Coastal Apparel Ltd.", "kepcoastal", "Swim & beachwear", "Kep", 540, "Ms. Seng Leakhena", "Admin Manager"],
    ["Silver River Garments Co., Ltd.", "silverriver", "Kidswear", "Kandal", 1250, "Mr. Liu Yang", "Deputy GM"],
    ["Dragon Gate Footwear Co., Ltd.", "dragongate", "Footwear", "Svay Rieng", 3200, "Mr. Tan Kok Leong", "Operations Director"],
    ["Blue Mango Packaging Ltd.", "bluemango", "Garment packaging", "Phnom Penh", 380, "Ms. Heng Chanthou", "Owner"],
  ],
  test: [
    ["Starling Wovens Co., Ltd.", "starling", "Woven bottoms", "Kampong Speu", 1450, "Mr. Sok Piseth", "General Manager"],
    ["Crescent Moon Apparel Ltd.", "crescentmoon", "Sleepwear", "Phnom Penh", 820, "Ms. Yin Sreymom", "HR Manager"],
    ["Palmgrove Knitting Co., Ltd.", "palmgrove", "Sweater knitting", "Kandal", 2300, "Mr. Gao Feng", "Factory Director"],
    ["Evergreen Fashion Group", "evergreen", "Multi-factory group", "Phnom Penh", 5200, "Mr. Lay Chhunly", "Group COO"],
    ["Copperleaf Sewing Co., Ltd.", "copperleaf", "Sewing CMT", "Takeo", 690, "Ms. Prak Sreypich", "Owner"],
    ["Tigerlily Lingerie Ltd.", "tigerlily", "Lingerie", "Kampong Cham", 1150, "Ms. Ma Lin", "General Manager"],
  ],
  billing: [
    ["Apsara Garment Manufacturing Co., Ltd.", "apsara", "Knit garments", "Phnom Penh", 1600, "Mr. Touch Sambath", "General Manager", 2200, 1],
    ["Pacific Thread Cambodia Co., Ltd.", "pacificthread", "Sportswear", "Kandal", 2800, "Mr. Lee Chun Ho", "Factory Director", 3200, 1],
    ["Harmony Knitwear Ltd.", "harmonyknit", "Knitwear", "Kampong Speu", 700, "Ms. Chhorn Bopha", "HR Manager", 1500, 1],
    ["NorthStar Apparel (Cambodia) Ltd.", "northstar", "Outerwear", "Phnom Penh", 1500, "Mr. Xu Ming", "General Manager", 2200, 1],
    ["Lucky Seven Garments Co., Ltd.", "luckyseven", "Kidswear", "Takeo", 640, "Ms. Phan Sokha", "Owner", 1500, 1],
    ["Emerald Bay Textiles Co., Ltd.", "emeraldbay", "Woven shirts", "Sihanoukville", 1700, "Mr. Hun Visal", "Deputy GM", 2200, 1],
    ["Kingfisher Sportswear Ltd.", "kingfisher", "Activewear", "Kandal", 2900, "Mr. Ng Wai Kit", "Operations Director", 3200, 7],
    ["Sapphire Denim Co., Ltd.", "sapphire", "Denim", "Kampong Chhnang", 760, "Ms. Ros Chantrea", "Finance Manager", 1500, 1],
    ["Morning Glory Kids Ltd.", "morningglory", "Babywear", "Phnom Penh", 1050, "Ms. Duong Kanha", "Admin Manager", 2200, 9],
    ["Delta Systems Partners Co., Ltd.", "delta", "Software integrator (partner)", "Phnom Penh", 35, "Mr. Vong Sopheap", "Managing Director", 3800, 1],
    ["Westgate Group Holdings", "westgate", "Garment group (custom system)", "Phnom Penh", 6400, "Mr. Kwok Ka Ming", "Group CFO", 2600, 1],
  ],
};

const PRES_POINTS: L3[] = [
  L("Payroll and attendance are on Excel today; HR wants one system.", "បច្ចុប្បន្នប្រាក់បៀវត្សរ៍ និងវត្តមានធ្វើលើ Excel។ ផ្នែកធនធានមនុស្សចង់បានប្រព័ន្ធតែមួយ។", "目前工资和考勤用Excel，人事希望用一个系统。"),
  L("Main pain: line output is counted by hand at the end of each day.", "បញ្ហាចម្បង៖ ទិន្នផលខ្សែផលិតកម្មរាប់ដោយដៃនៅចុងថ្ងៃ។", "主要痛点：每天下班才手工统计产线产量。"),
  L("Buyer audits are coming; they need records ready in Khmer and English.", "សវនកម្មរបស់អ្នកទិញជិតមកដល់ ពួកគេត្រូវការឯកសារជាភាសាខ្មែរ និងអង់គ្លេស។", "买家审核将至，需要准备高棉语和英语记录。"),
  L("GM liked the PA agents and the Big Brain dashboard.", "អគ្គនាយកចូលចិត្តភ្នាក់ងារ PA និងផ្ទាំង Big Brain។", "总经理喜欢PA助手和Big Brain看板。"),
  L("IT team is small (2 people); they want Yaikh to host it.", "ក្រុម IT តូច (២ នាក់) ពួកគេចង់ឱ្យ Yaikh ជាអ្នកផ្ទុកប្រព័ន្ធ។", "IT团队很小（2人），希望由Yaikh托管。"),
  L("Budget decision needs the owner overseas.", "ការសម្រេចថវិកាត្រូវរង់ចាំម្ចាស់នៅក្រៅប្រទេស។", "预算需由海外老板决定。"),
  L("Asked for a hands-on demo with their own line data.", "បានស្នើសុំការបង្ហាញផ្ទាល់ដោយប្រើទិន្នន័យខ្សែផលិតកម្មរបស់ពួកគេ។", "要求用自己的产线数据做实操演示。"),
  L("Price question: a monthly fee per factory, not per user.", "សំណួរតម្លៃ៖ ថ្លៃប្រចាំខែតាមរោងចក្រ មិនមែនតាមអ្នកប្រើ។", "价格问题：按工厂月费，不按用户。"),
];
const DEMO_POINTS: L3[] = [
  L("Walked through YHR: attendance scan, leave and payslip with their sample data.", "បានបង្ហាញ YHR៖ ស្កេនវត្តមាន ច្បាប់ឈប់សម្រាក និងប័ណ្ណបើកប្រាក់ ជាមួយទិន្នន័យគំរូរបស់ពួកគេ។", "演示了YHR：用他们的样本数据做考勤扫描、请假和工资单。"),
  L("Production team tested line output on tablets; it worked offline and synced.", "ក្រុមផលិតកម្មបានសាកល្បងទិន្នផលខ្សែលើថេប្លេត ដំណើរការក្រៅបណ្តាញ ហើយធ្វើសមកាលកម្ម។", "生产团队在平板上测试产线产量，离线可用并能同步。"),
  L("QA manager wants YQMS defect photos in the buyer report.", "អ្នកគ្រប់គ្រង QA ចង់បានរូបភាពកំហុស YQMS ក្នុងរបាយការណ៍អ្នកទិញ។", "品质经理希望买家报告里有YQMS瑕疵照片。"),
  L("Agreed a 30-day test on their own domain with 15 users.", "បានយល់ព្រមសាកល្បង ៣០ ថ្ងៃលើដែនផ្ទាល់ខ្លួន ជាមួយអ្នកប្រើ ១៥ នាក់។", "同意在自有域名上试用30天，15个用户。"),
  L("Payroll rules for direct and indirect staff must be set before the test.", "ត្រូវកំណត់ច្បាប់ប្រាក់បៀវត្សរ៍សម្រាប់បុគ្គលិកផ្ទាល់ និងប្រយោល មុនការសាកល្បង។", "试用前需设好直接和间接员工的工资规则。"),
  L("Finance asked how invoices link to IEWS accounting.", "ផ្នែកហិរញ្ញវត្ថុបានសួរពីរបៀបភ្ជាប់វិក្កយបត្រទៅគណនេយ្យ IEWS។", "财务询问发票如何连接IEWS会计。"),
  L("Owner wants a quote for 2 factories before signing.", "ម្ចាស់ចង់បានសម្រង់តម្លៃសម្រាប់រោងចក្រ ២ មុនចុះហត្ថលេខា។", "老板签约前要两个工厂的报价。"),
  L("Training plan: 2 sessions for supervisors, 1 for HR.", "ផែនការបណ្តុះបណ្តាល៖ ២ វគ្គសម្រាប់អ្នកគ្រប់គ្រង ១ វគ្គសម្រាប់ HR។", "培训计划：主管2次，人事1次。"),
];
const TEST_NOTES = [
  "12 users active this week; HR uses attendance every day.",
  "Asked to add Chinese labels on the payslip.",
  "Line output entered for 3 lines; the numbers match their paper sheets.",
  "Waiting for the owner to sign the contract.",
  "Test extended 14 days to cover the payroll month-end.",
  "Supervisors trained (2 sessions); QA starts next week.",
];
const PRES_TASKS = ["Send the proposal and price", "Send the NDA for signature", "Book the demo date with the GM", "Collect a sample payroll file"];
const DEMO_TASKS = ["Set up the test domain", "Share demo logins (15 users)", "Send the contract draft", "Confirm training dates"];
const EVENTS = ["Phnom Penh Apparel Expo (demo)", "Factory HR Forum (demo)", "Garment Tech Day (demo)"];

export function seedSalesForce() {
  const R = rng(20261218);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const between = (lo: number, hi: number) => lo + R() * (hi - lo);
  const STAFF = SF_STAFF;
  const today = SF_TODAY;
  const companies: Record<string, unknown>[] = [];
  const meetings: Record<string, unknown>[] = [];
  const invoices: Record<string, unknown>[] = [];
  const contracts: Record<string, unknown>[] = [];
  let ci = 0, mi = 0, fi = 0, ii = 0, ri = 0, ki = 0;
  const billingCodes: string[] = [];

  const meeting = (company: string, kind: "presentation" | "demo", date: string, done: boolean, owner: string, contact: string, openFollowups: boolean) => {
    mi += 1;
    const pool = kind === "presentation" ? PRES_POINTS : DEMO_POINTS;
    const tasks = kind === "presentation" ? PRES_TASKS : DEMO_TASKS;
    const pts = [...pool].sort(() => R() - 0.5).slice(0, 4 + Math.floor(R() * 2));
    const followups = done
      ? tasks.slice(0, 2 + Math.floor(R() * 2)).map((task, k) => {
          fi += 1;
          const due = addDays(date, 3 + k * 4);
          return { no: `SFF-2026-${pad(fi)}`, task, owner: k === 0 ? owner : pick(STAFF), due, status: openFollowups && (k > 0 || R() < 0.5) ? "open" : "complete", done_on: openFollowups && (k > 0 || R() < 0.5) ? null : addDays(due, -1) };
        })
      : [];
    const online = R() < 0.4;
    return {
      no: `SFM-2026-${pad(mi)}`, company, kind, demo: true, date, time: pick(["09:00", "10:00", "14:00", "15:30"]), duration_h: kind === "demo" ? 2 : 1,
      place: online ? "Online (video call)" : kind === "demo" ? "Client factory — training room" : pick(["Client factory office", "Yaikh office, Phnom Penh"]), online,
      attendees: [contact, owner, ...(kind === "demo" ? [pick(STAFF)] : [])],
      status: done ? "done" : "scheduled",
      transcript: done ? { status: "ready", source: "seed", summary: pts } : null,
      notes: "", followups, audio: null, ai: null,
    };
  };

  (Object.keys(STAGE_COMPANIES) as (typeof SF_STAGES)[number][]).forEach((stage, si) => {
    STAGE_COMPANIES[stage].forEach(([name, sub, industry, city, workers, contact, role, fee, startM], k) => {
      ci += 1;
      const code = `SF-${pad(ci)}`;
      const owner = STAFF[(ci + 1) % STAFF.length];
      // first contact: later stages started earlier
      const back = [20, 45, 75, 110, 330][si] + Math.floor(between(0, 30));
      const contactDate = stage === "billing" ? `2025-${pad(3 + (k % 9), 2)}-${pad(5 + k, 2)}` : addDays(today, -back);
      const srcKind = R() < 0.4 ? "referral" : R() < 0.5 ? "event" : "direct";
      const company: Record<string, unknown> = {
        code, name, industry, city, country: "Cambodia", workers, owner, stage, created: contactDate,
        contact: { name: contact, role, phone: `0${Math.floor(between(10, 99))} ${Math.floor(between(100, 999))} ${Math.floor(between(100, 999))}`, email: `${contact.split(" ").slice(-1)[0].toLowerCase()}@${sub}.example` },
        source: { kind: srcKind, detail: srcKind === "event" ? pick(EVENTS) : srcKind === "referral" ? "" : pick(["Cold call", "Website enquiry", "Walk-in"]), referrer: null as string | null },
        first_contact: {
          date: contactDate, channel: srcKind === "event" ? "Event booth" : pick(SF_CHANNELS), person: contact, owner,
          notes: pick(["Interested in HR + payroll first, production later.", "Asked for a price list and a short video.", "Wants to see attendance scan and payslip.", "Owner heard about Yaikh from another factory."]),
          next_step: stage === "contact" ? pick(["Book the first presentation", "Send the company profile", "Call back next week"]) : "Done — presentation booked",
        },
        nda: { status: si >= 3 ? "signed" : si === 2 ? (k < 3 ? "signed" : "sent") : si === 1 ? (k < 3 ? "sent" : "none") : "none", date: null as string | null },
        domain: null as Record<string, unknown> | null,
        plan: null as Record<string, unknown> | null,
        stage_done: { contact: si > 0, presentation: si > 1, demo: si > 2, test: si > 3, billing: false },
      };
      const nda = company.nda as { status: string; date: string | null };
      if (nda.status !== "none") nda.date = addDays(contactDate, 20 + Math.floor(between(0, 15)));

      // meetings
      if (si === 1) {
        const done = k >= 3;
        meetings.push(meeting(code, "presentation", done ? addDays(today, -Math.floor(between(2, 12))) : addDays(today, Math.floor(between(1, 9))), done, owner, contact, true));
      } else if (si >= 2) {
        const pDate = si === 4 ? addDays(contactDate, 14) : addDays(today, -Math.floor(between(25, 60)));
        meetings.push(meeting(code, "presentation", pDate, true, owner, contact, false));
        if (si === 2) {
          const done = k >= 2;
          meetings.push(meeting(code, "demo", done ? addDays(today, -Math.floor(between(2, 10))) : addDays(today, Math.floor(between(2, 12))), done, owner, contact, true));
        } else {
          meetings.push(meeting(code, "demo", addDays(pDate, 21), true, owner, contact, false));
        }
      }

      // test domain (stage 4; billing clients keep a live domain)
      if (si === 3) {
        const st = ["active", "active", "issued", "expired", "active", "requested"][k];
        const issued = st === "requested" ? null : addDays(today, -[18, 9, 2, 40, 25, 0][k]);
        company.domain = {
          sub, domain: `${sub}.yaikh.com`, requested: addDays(issued || today, -3), issued, status: st,
          test_from: issued, test_to: issued ? addDays(issued, 30) : null, users_invited: st === "requested" ? 0 : [15, 12, 8, 15, 10, 0][k],
          notes: [...TEST_NOTES].sort(() => R() - 0.5).slice(0, st === "requested" ? 1 : 3),
        };
      } else if (si === 4) {
        const live = addDays(`2026-${pad(startM || 1, 2)}-01`, -35);
        company.domain = { sub, domain: `${sub}.yaikh.com`, requested: addDays(live, -3), issued: live, status: "active", test_from: live, test_to: addDays(live, 30), users_invited: 15, notes: ["Test passed; moved to the paid plan."], live: true };
      }

      // plan, contract, invoices (billing)
      const type = sub === "delta" ? "intermediary" : sub === "westgate" || sub === "evergreen" ? "custom" : "direct";
      if (si === 4 && fee) {
        billingCodes.push(code);
        const planName = type === "intermediary" ? "Partner platform" : type === "custom" ? "Custom system · maintenance" : fee >= 3200 ? "Group" : fee >= 2200 ? "Factory" : "Starter";
        company.plan = { name: planName, fee_mo: fee, cycle: "monthly", since: `2026-${pad(startM || 1, 2)}-01` };
        // invoices Jan–Dec 2026 from the start month; Net 30
        for (let m = startM || 1; m <= 12; m++) {
          ii += 1;
          const date = `2026-${pad(m, 2)}-01`;
          const due = addDays(date, 30);
          const late = R();
          let status = "paid";
          if (due >= today) status = "unpaid";
          else if (m >= 10 && late < 0.22) status = "overdue";
          let receipt: Record<string, unknown> | null = null;
          if (status === "paid") {
            ri += 1;
            receipt = { no: `RC-2026-${pad(ri, 4)}`, date: addDays(due, Math.floor(between(-12, 6))), amount: fee, method: pick(["Bank transfer (ABA)", "Bank transfer (ACLEDA)", "Bank transfer (TT)"]), by: "Accounting (IEWS)" };
            if ((receipt.date as string) > today) receipt.date = today;
          }
          invoices.push({
            no: `IEWS-INV-2026-${pad(ii, 4)}`, company: code, date, due, period: date.slice(0, 7), amount: fee, currency: "USD",
            description: `${planName} subscription · ${date.slice(0, 7)}`, status, source: "IEWS (demo)", receipt,
          });
        }
        company.stage_done = { contact: true, presentation: true, demo: true, test: true, billing: invoices.some((v) => v.company === code && v.status === "paid") };
      }

      // contracts (NDA first, then the system sales contract)
      const ndaDate = nda.date || addDays(contactDate, 25);
      if (si === 4) {
        ki += 1;
        const term = type === "custom" ? 24 : 12;
        const start = `${startM && startM > 1 ? 2026 : 2025}-${pad(startM && startM > 1 ? startM : 1 + (k % 12), 2)}-01`;
        let end = addDays(addMonths(start, term), -1);
        // Harmony: an older contract, renewed for 2026
        if (sub === "harmonyknit") {
          contracts.push({ no: `CT-2025-${pad(ki)}`, company: code, type, nda: { status: "signed", date: ndaDate }, sent: addDays("2025-01-01", -20), signed: addDays("2025-01-01", -10), start: "2025-01-01", end: "2025-12-31", fee_mo: 1300, value: 1300 * 12, payment_terms: "Net 30", status: "renewed", doc: null, notes: "Renewed for 2026 at the new Starter price.", sub_clients: [] });
          ki += 1;
          end = "2026-12-31";
        }
        let status = end < today ? "expired" : end <= addDays(today, 90) ? "expiring" : "active";
        if (end < today) { end = addDays(addMonths(end, 12), 0); status = end <= addDays(today, 90) ? "expiring" : "active"; }
        const subs = type === "intermediary" ? [
          { name: "Riverbend Apparel (via Delta)", domain: "riverbend.yaikh.com", since: "2026-02-01", fee_mo: 1100, status: "active" },
          { name: "Hillside Knits (via Delta)", domain: "hillside.yaikh.com", since: "2026-05-01", fee_mo: 1100, status: "active" },
          { name: "Moonstone Garments (via Delta)", domain: "moonstone.yaikh.com", since: "2026-11-01", fee_mo: 1100, status: "test" },
        ] : [];
        contracts.push({
          no: `CT-${start.slice(0, 4)}-${pad(ki)}`, company: code, type, nda: { status: "signed", date: ndaDate },
          sent: addDays(start, -18), signed: addDays(start, -8), start, end, fee_mo: fee, value: (fee || 0) * term,
          setup_fee: type === "custom" ? 18000 : 0, payment_terms: "Net 30", status, doc: null,
          notes: type === "intermediary" ? "Partner builds its modules on the Yaikh foundation and brings its own clients." : type === "custom" ? "System built for the client, who owns it; Yaikh maintains it (monthly maintenance fee)." : "Direct customer · factory plan.",
          sub_clients: subs,
        });
      } else if (si === 3) {
        ki += 1;
        const cst = ["sent", "draft", "sent", "draft", "signed", "sent"][k];
        const start = cst === "signed" ? "2027-01-01" : null;
        const feeT = type === "custom" ? 2900 : [2200, 1500, 3200, 2900, 1500, 2200][k];
        contracts.push({
          no: `CT-2026-${pad(ki)}`, company: code, type, nda: { status: "signed", date: ndaDate }, sent: cst === "draft" ? null : addDays(today, -[6, 0, 4, 0, 15, 2][k]),
          signed: cst === "signed" ? addDays(today, -5) : null, start, end: start ? "2027-12-31" : null, fee_mo: feeT, value: feeT * (type === "custom" ? 24 : 12),
          setup_fee: type === "custom" ? 24000 : 0, payment_terms: "Net 30", status: cst, doc: null,
          notes: type === "custom" ? "Custom group system + maintenance; scope review with their IT." : "Contract follows the test on the client's own domain.", sub_clients: [],
        });
      }
      companies.push(company);
    });
  });

  // referrals point at paying clients
  companies.forEach((c) => {
    const s = c.source as { kind: string; detail: string; referrer: string | null };
    if (s.kind === "referral") {
      const ref = billingCodes.filter((b) => b !== c.code);
      s.referrer = ref[Math.floor(R() * ref.length)] || null;
      const rc = companies.find((x) => x.code === s.referrer);
      s.detail = rc ? `Referred by ${rc.name}` : "Referral";
    }
  });

  const institutional = [
    { no: "INS-001", party: "AI Model Provider (demo)", type: "Vendor", signed: "2026-03-01", expiry: "2027-02-28", renewal_due: "2027-01-29", owner: "Sok Dara", status: "active", value: "Usage-based (demo)", notes: "Model access for the PA agents. Renew before the expiry; check usage tier." },
    { no: "INS-002", party: "Ministry Partner A (demo MOU)", type: "MOU", signed: "2025-11-15", expiry: "2027-11-14", renewal_due: "2027-08-16", owner: "Sok Dara", status: "active", value: "—", notes: "MOU on digital factory records (demo). Quarterly progress note." },
    { no: "INS-003", party: "Ministry Partner B (demo MOU)", type: "MOU", signed: "2026-06-01", expiry: "2027-05-31", renewal_due: "2027-03-02", owner: "Chan Rachana", status: "active", value: "—", notes: "MOU on export-sector training (demo)." },
    { no: "INS-004", party: "Conglomerate Partner (demo)", type: "Partnership", signed: "2026-02-10", expiry: "2028-02-09", renewal_due: "2027-11-11", owner: "Sok Dara", status: "active", value: "Revenue share (demo)", notes: "Introduces Yaikh to the group's factories; referral fee per signed factory." },
    { no: "INS-005", party: "Data Centre Partner (demo)", type: "Data centre", signed: "2026-02-01", expiry: "2027-01-31", renewal_due: "2026-12-31", owner: "Lim Vibol", status: "renewal due", value: "$1,450 / month (demo)", notes: "Rack + backup storage for client domains. Renewal quote requested." },
    { no: "INS-006", party: "University Partner (demo MOU)", type: "MOU", signed: "2025-12-01", expiry: "2026-11-30", renewal_due: "2026-10-01", owner: "Chan Rachana", status: "expired", value: "—", notes: "Internship MOU expired 30 Nov; renewal draft not sent yet." },
  ];

  return { companies, meetings, invoices, contracts, institutional };
}
