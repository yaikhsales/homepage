/* Sales module (Gamini 2026-12-17): demo data for the Yaikh Sales desk on TEST FACTORY CO LTD's /experience.
 *
 * ONE set of Sales data (v3, 2026-12-17): the 35 companies, their meetings, follow-ups, IEWS invoices and contracts
 * live in the Sales Force collections (lib/sales-force.ts, sales_sf_*). /api/sales shows them through
 * lib/sales-view.ts, so Overview, Reports, the desk pages and the Sales PA all read the same figures.
 * This file only seeds what the Sales Force does not have:
 *   requests  — quote / module requests from pipeline companies
 *   expenses  — sales costs (feed net in Sales Reports)
 *   customers — cost vendors (the income accounts come from the Sales Force companies)
 *   templates · products (modules) · packages (plans)
 * clients / meetings / followups / deals / contracts / invoices start empty here: only rows a visitor adds go there.
 * v1/v2 (garment-buyer demo) were copied to sales_bak_v1_* / sales_bak_v2_* before the reseed.
 *
 * FAKE companies and people only — never a real brand, organisation or employee. Fixed seed → same demo every reseed.
 */
import { seedSalesForce } from "@/lib/sales-force";

export const SALES_COLLECTIONS = {
  clients: "sales_clients",
  customers: "sales_customers",
  requests: "sales_requests",
  meetings: "sales_meetings",
  followups: "sales_followups",
  deals: "sales_deals",
  templates: "sales_templates",
  contracts: "sales_contracts",
  products: "sales_products",
  packages: "sales_packages",
  invoices: "sales_invoices",
  expenses: "sales_expenses",
} as const;
export type SalesKind = keyof typeof SALES_COLLECTIONS;

export const SALES_SEED_VERSION = 3; // v3 2026-12-17: one data set with the Sales Force (35 companies, IEWS invoices)
export const NUMBER_PREFIX: Partial<Record<SalesKind, string>> = {
  customers: "CUS", requests: "SR", meetings: "SM", followups: "FU", deals: "DL", contracts: "CC", products: "SV", packages: "PK", expenses: "EX", invoices: "INV",
};

export const REQUEST_STATUSES = ["new", "reviewing", "approved", "rejected", "closed"];
export const MEETING_STATUSES = ["scheduled", "completed", "rescheduled", "cancelled"];
export const FOLLOWUP_STATUSES = ["pending", "done", "skipped"]; // "overdue" = pending and past due (computed)
export const DEAL_STAGES = ["lead", "quotation", "sampling", "negotiation", "won", "lost"];
export const EXPENSE_CATEGORIES = ["Demo visits & travel", "Test domains & hosting", "Events & expos", "Partner commission", "Marketing & content", "Client entertainment", "Software & tools", "Other"];
export const INVOICE_STATUSES = ["issued", "partial", "paid", "overdue", "cancelled"];

// ---------------------------------------------------------------- deterministic random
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
const r2 = (n: number) => Math.round(n * 100) / 100;

const STAFF = ["Sok Dara", "Chan Rachana", "Lim Vibol", "Heng Sreypov", "Kim Sopheak", "Mao Vanna"]; // fake sales team (= SF_STAFF)
const ROLES: Record<string, string> = {
  "Sok Dara": "Sales Manager", "Chan Rachana": "Senior Account Manager", "Lim Vibol": "Account Manager",
  "Heng Sreypov": "Account Manager", "Kim Sopheak": "Sales Coordinator", "Mao Vanna": "Pricing & Contracts",
};
export const SALES_TEAM = STAFF.map((name) => ({ name, role: ROLES[name] }));

export function seedSales() {
  const R = rng(20261217);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const between = (lo: number, hi: number) => lo + R() * (hi - lo);
  const today = "2026-12-17";
  const sf = seedSalesForce();
  const cos = sf.companies as { code: string; name: string; stage: string; workers: number; plan?: { fee_mo: number } | null }[];
  const paying = cos.filter((c) => c.stage === "billing");
  const pipeline = cos.filter((c) => ["presentation", "demo", "test"].includes(c.stage));
  const westgate = cos.find((c) => /westgate/i.test(c.name));

  // ---- cost vendors (income accounts come from the Sales Force companies)
  const tin = () => `K0${Math.floor(between(10, 99))}-90${Math.floor(between(1000000, 9999999))}`;
  const customers = [["Cloud Rack Hosting (demo)", "Hosting"], ["Swift Print & Media (demo)", "Marketing"], ["Expo Events Organiser (demo)", "Events"], ["City Ride Transport (demo)", "Travel"]].map(([name, cat], i) => ({
    no: `CUS-${pad(101 + i)}`, client: "", title: "Mr.", contact: pick(["Vann Rithy", "Seng Bora", "Ouk Pisey", "Keo Dina"]), name, phone: `0${Math.floor(between(10, 99))} ${Math.floor(between(100, 999))} ${Math.floor(between(100, 999))}`,
    type: "expense", category: cat, email: `billing@${name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14)}.example`, vat_tin: tin(), persons: [],
    bank: { bank: "ABA Bank", account_name: name, account_no: `•••• ${Math.floor(between(1000, 9999))}`, swift: "" }, terms_days: 30,
  }));

  // ---- sales costs 2026 (about 10 % of the subscription income)
  const expenses: Record<string, unknown>[] = [];
  const EXP: [string, number, number, string[]][] = [
    ["Demo visits & travel", 60, 320, ["Demo visit · factory floor", "Province trip for presentations", "Test-domain onboarding visit"]],
    ["Test domains & hosting", 450, 900, ["Test domains hosting (month)", "Backup storage for test domains"]],
    ["Events & expos", 900, 2400, ["Factory tech expo booth", "Industry association seminar stand"]],
    ["Partner commission", 250, 700, ["Referral fee · conglomerate partner", "Partner commission · signed factory"]],
    ["Marketing & content", 80, 450, ["Demo videos (Khmer)", "Brochures & price list print", "Social media boost"]],
    ["Client entertainment", 30, 160, ["Lunch after demo", "Client dinner"]],
    ["Software & tools", 40, 140, ["Video calls licence", "E-signature tool"]],
  ];
  let e = 0;
  for (let m = 1; m <= 12; m++) {
    const n = 4 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const [cat, lo, hi, what] = k === 0 ? EXP[1] : pick(EXP);
      if (cat === "Events & expos" && ![3, 9].includes(m)) continue;
      e += 1;
      const date = `2026-${pad(m, 2)}-${pad(1 + Math.floor(R() * 27), 2)}`;
      expenses.push({
        no: `EX-2026-${pad(e)}`, date, category: cat, description: pick(what), client: R() < 0.5 ? pick([...paying, ...pipeline]).code : "",
        amount: r2(between(lo, hi)), currency: "USD", status: date < "2026-12-01" ? "paid" : pick(["paid", "pending"]), by: pick(STAFF),
      });
    }
  }

  // ---- quote / module requests from companies in the pipeline (qty = months, target_price = USD a month)
  const ASK = ["Factory plan · HR, attendance, payroll", "Starter plan · attendance + payslips", "Group plan · 2 factories", "Add production tracking module", "Accounting link to IEWS", "Custom report pack + training"];
  const requests = Array.from({ length: 11 }, (_, i) => {
    const c = pipeline[i % pipeline.length] || cos[i];
    const fee = pick([1500, 1500, 2200, 2200, 3200]);
    const months = pick([12, 12, 24]);
    return {
      no: `SR-2026-${pad(i + 1)}`, client: c.code, product: pick(ASK), facility: `${c.workers.toLocaleString("en-US")} workers`,
      qty: months, target_price: fee, amount: fee * months, priority: pick(["high", "medium", "medium", "low"]), assigned: pick(STAFF.slice(1)),
      date: addDays(today, -Math.floor(between(0, 75))),
      status: i < 3 ? "new" : i < 6 ? "reviewing" : i < 8 ? "approved" : i < 9 ? "rejected" : "closed",
    };
  });

  // ---- contract templates · modules · plans
  const F = (key: string, label: string, type = "text") => ({ key, label, type });
  const templates = [
    { no: "TPL-001", name: "Non-Disclosure Agreement", short: "NDA", version: 3, fields: [F("client", "Client company"), F("client_address", "Client address"), F("signatory", "Client signatory"), F("signatory_title", "Signatory title"), F("effective", "Effective date", "date"), F("term_years", "Term (years)", "number"), F("purpose", "Purpose of disclosure"), F("governing_law", "Governing law")],
      body: "This Non-Disclosure Agreement is made on {{effective}} between Yaikh and {{client}} of {{client_address}}. Both parties keep confidential all system screens, prices and factory data shared for {{purpose}} for {{term_years}} years. Governing law: {{governing_law}}. Signed for the client by {{signatory}}, {{signatory_title}}." },
    { no: "TPL-002", name: "System Sales Contract (subscription)", short: "SSC", version: 2, fields: [F("client", "Client company"), F("signatory", "Client signatory"), F("effective", "Start date", "date"), F("end", "End date", "date"), F("plan", "Plan"), F("fee_mo", "Monthly fee (USD)", "number"), F("payment_terms", "Payment terms"), F("currency", "Currency"), F("domain", "Client domain (<company>.yaikh.com)")],
      body: "Yaikh provides the {{plan}} plan to {{client}} on {{domain}} from {{effective}} to {{end}} for {{currency}} {{fee_mo}} a month, invoiced monthly from IEWS, payment {{payment_terms}}. Signed for the client by {{signatory}}." },
    { no: "TPL-003", name: "Custom System + Maintenance", short: "CSM", version: 1, fields: [F("client", "Client company"), F("signatory", "Client signatory"), F("effective", "Start date", "date"), F("scope", "System scope"), F("setup_fee", "Build fee (USD)", "number"), F("fee_mo", "Maintenance per month (USD)", "number"), F("end", "Maintenance until", "date")],
      body: "Yaikh builds {{scope}} for {{client}} for a build fee of USD {{setup_fee}}; the client owns the system. From {{effective}} to {{end}} Yaikh maintains it for USD {{fee_mo}} a month. Signed for the client by {{signatory}}." },
  ];
  const products = [
    ["HR & attendance", "Module", 600], ["Payroll & payslips", "Module", 400], ["Production tracking", "Module", 700], ["Accounting link (IEWS)", "Module", 500],
    ["Sales & contracts", "Module", 300], ["Quality & audits", "Module", 300], ["Sales PA / agents", "AI", 250], ["Training day (on site)", "Service", 250],
    ["Data migration", "Service", 0], ["Custom module build", "Custom", 0],
  ].map(([name, cat, price], i) => ({ no: `SV-${pad(i + 1)}`, name, category: cat, price_pc: price, unit: cat === "Service" ? "one-off" : "per month", note: price ? "" : "Quoted per project" }));
  const packages = [
    { no: "PK-001", name: "Starter", client: "", items: ["SV-001", "SV-002", "SV-007"], price_pc: 1500, note: "One factory up to 800 workers: attendance, payroll, PA" },
    { no: "PK-002", name: "Factory", client: "", items: ["SV-001", "SV-002", "SV-003", "SV-007"], price_pc: 2200, note: "Adds production tracking" },
    { no: "PK-003", name: "Group", client: "", items: ["SV-001", "SV-002", "SV-003", "SV-004", "SV-005", "SV-007"], price_pc: 3200, note: "Several factories, accounting link" },
    { no: "PK-004", name: "Custom system · maintenance", client: westgate?.code || "", items: ["SV-010", "SV-008"], price_pc: 2600, note: "Client-owned build + monthly maintenance" },
  ];

  return { clients: [], customers, requests, meetings: [], followups: [], deals: [], templates, contracts: [], products, packages, invoices: [], expenses };
}
