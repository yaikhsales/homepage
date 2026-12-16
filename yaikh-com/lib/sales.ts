/* Sales module (Gamini 2026-12-17): demo data for TEST FACTORY CO LTD.
 *
 * Structure follows the real system's Sales (17 topics in 5 groups), adapted to a garment factory:
 *   Dashboards      — Sales Overview (KPIs + 4-year quarterly forecast) · Sales Reports (income / sales costs / net by month)
 *   Clients         — Customers (billing accounts, contact persons, bank) · Main clients · Group clients (divisions / facilities)
 *   Sales Pipeline  — Sale requests (RFQ) · Meetings · Follow-ups · Sales process (deal timeline)
 *   Contracts & Packages — Customer contracts · Generate contract · Contract templates · Services & packages
 *   Billing & Finance    — Sales records (collected) · Invoices · Invoice reminders · Sales expenses
 *   + Sales calendar (every dated item above).
 *
 * FAKE clients and people only — never a real brand, buyer or employee. Everything is generated from a fixed
 * seed so the demo looks the same after every reseed. Stored in Mongo collections prefixed `sales_`.
 */

export const SALES_COLLECTIONS = {
  clients: "sales_clients", // main (kind "main") + group (kind "group") clients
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

// Prefix + year-less counter for new records made in the demo.
export const SALES_SEED_VERSION = 2; // v2 2026-12-17: realistic scale (~$25k/month, ~35 client accounts)
export const NUMBER_PREFIX: Partial<Record<SalesKind, string>> = {
  customers: "CUS", requests: "SR", meetings: "SM", followups: "FU", deals: "DL", contracts: "CC", products: "SV", packages: "PK", expenses: "EX", invoices: "INV",
};

export const REQUEST_STATUSES = ["new", "reviewing", "approved", "rejected", "closed"];
export const MEETING_STATUSES = ["scheduled", "completed", "rescheduled", "cancelled"];
export const FOLLOWUP_STATUSES = ["pending", "done", "skipped"]; // "overdue" = pending and past due (computed)
export const DEAL_STAGES = ["lead", "quotation", "sampling", "negotiation", "won", "lost"];
export const EXPENSE_CATEGORIES = ["Samples & courier", "Travel & visits", "Trade fairs", "Agent commission", "Lab testing", "Marketing & catalogues", "Client entertainment", "Software & tools", "Other"];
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

const STAFF = ["Sok Dara", "Chan Rachana", "Lim Vibol", "Heng Sreypov", "Kim Sopheak", "Mao Vanna"]; // fake sales / merchandising team
const ROLES: Record<string, string> = {
  "Sok Dara": "Sales Manager", "Chan Rachana": "Senior Merchandiser", "Lim Vibol": "Merchandiser",
  "Heng Sreypov": "Merchandiser", "Kim Sopheak": "Sales Coordinator", "Mao Vanna": "Costing & Quotation",
};
export const SALES_TEAM = STAFF.map((name) => ({ name, role: ROLES[name] }));

// ---------------------------------------------------------------- clients (all invented names)
type Main = {
  code: string; short: string; name: string; legal: string; country: string; city: string; product: string; terms: number;
  incoterm: string; contact: [string, string, string]; base: number; growth: number; start?: string; end?: string; status?: string;
  groups?: [string, string, string, number][]; // [code suffix, name, scope, share]
};
const MAINS: Main[] = [
  { code: "IND-001", short: "NWA", name: "Northwind Apparel", legal: "NORTHWIND APPAREL GROUP INC.", country: "USA", city: "Los Angeles, USA", product: "Knit tops, fleece & kidswear", terms: 45, incoterm: "FOB", contact: ["Ms.", "Laura Bennett", "Sourcing Director"], base: 10500, growth: 0.11,
    groups: [["01", "Northwind Kids", "Kidswear · knits", 0.45], ["02", "Northwind Active", "Activewear · fleece", 0.35], ["03", "Northwind Basics", "Basic tees & polos", 0.2]] },
  { code: "IND-002", short: "BHK", name: "Blue Harbor Kids", legal: "BLUE HARBOR KIDS LTD.", country: "Canada", city: "Toronto, Canada", product: "Babywear & kids sets", terms: 30, incoterm: "FOB", contact: ["Mr.", "Daniel Ortiz", "Head of Sourcing"], base: 4200, growth: 0.1,
    groups: [["01", "Blue Harbor Baby", "Babywear 0–24 months", 1]] },
  { code: "IND-003", short: "SVT", name: "Silverholt Trading", legal: "SILVERHOLT TRADING (HK) LIMITED", country: "Hong Kong", city: "Kowloon, Hong Kong", product: "Buying agent · home & outdoor", terms: 60, incoterm: "CMT", contact: ["Ms.", "Mei Lin Chow", "Merchandising Manager"], base: 5200, growth: 0.09,
    groups: [["01", "Silverholt Home", "Loungewear & home textiles", 0.55], ["02", "Silverholt Outdoor", "Outerwear & shells", 0.45]] },
  { code: "IND-004", short: "MCS", name: "Maplecrest Sportswear", legal: "MAPLECREST SPORTSWEAR CORP.", country: "Canada", city: "Vancouver, Canada", product: "Teamwear & yoga", terms: 45, incoterm: "FOB", contact: ["Mr.", "Ryan Whitfield", "VP Production"], base: 6000, growth: 0.14,
    groups: [["01", "Maplecrest Team", "Teamwear · sublimation", 0.6], ["02", "Maplecrest Yoga", "Yoga & leggings", 0.4]] },
  { code: "IND-005", short: "ORM", name: "Orchidmere Fashion", legal: "ORCHIDMERE FASHION LTD.", country: "United Kingdom", city: "Manchester, UK", product: "Women's woven & knit", terms: 60, incoterm: "FOB", contact: ["Ms.", "Hannah Price", "Buying Manager"], base: 3200, growth: 0.08 },
  { code: "IND-006", short: "BMW", name: "Brightmoor Workwear", legal: "BRIGHTMOOR WORKWEAR PTY LTD", country: "Australia", city: "Melbourne, Australia", product: "Workwear & uniforms", terms: 30, incoterm: "FOB", contact: ["Mr.", "Tom Gallagher", "Product Manager"], base: 4800, growth: 0.11,
    groups: [["01", "Brightmoor Safety", "Hi-vis & safety", 0.6], ["02", "Brightmoor Hospitality", "Hotel & catering uniforms", 0.4]] },
  { code: "IND-007", short: "TMD", name: "Tidemark Denim", legal: "TIDEMARK DENIM CO.", country: "USA", city: "Dallas, USA", product: "Denim bottoms (with washing)", terms: 45, incoterm: "FOB", contact: ["Mr.", "Marcus Hale", "Sourcing Lead"], base: 7000, growth: 0.1,
    groups: [["01", "Tidemark Wash Program", "Denim + laundry", 1]] },
  { code: "IND-008", short: "ALR", name: "Amberlyn Retail", legal: "AMBERLYN RETAIL GROUP B.V.", country: "Netherlands", city: "Rotterdam, Netherlands", product: "Fashion basics · 3 divisions", terms: 60, incoterm: "FOB", contact: ["Ms.", "Sanne de Wit", "Category Buyer"], base: 9000, growth: 0.09,
    groups: [["01", "Amberlyn Women", "Women's basics", 0.45], ["02", "Amberlyn Men", "Men's tees & polos", 0.35], ["03", "Amberlyn Teens", "Teen knits", 0.2]] },
  { code: "IND-009", short: "PVO", name: "Pinvale Outfitters", legal: "PINVALE OUTFITTERS LLC", country: "USA", city: "Denver, USA", product: "Outdoor fleece & hoodies", terms: 45, incoterm: "FOB", contact: ["Mr.", "Kevin Morrow", "Production Director"], base: 3000, growth: 0.15,
    groups: [["01", "Pinvale Trail", "Trail fleece & hoodies", 1]] },
  { code: "IND-010", short: "LUM", name: "Lumora Loungewear", legal: "LUMORA LOUNGEWEAR K.K.", country: "Japan", city: "Osaka, Japan", product: "Loungewear & sleepwear", terms: 30, incoterm: "CMT", contact: ["Ms.", "Aiko Tanabe", "Production Manager"], base: 2400, growth: 0.08 },
  { code: "IND-011", short: "CRW", name: "Coralwick Swim", legal: "CORALWICK SWIM PTY LTD", country: "Australia", city: "Sydney, Australia", product: "Swim & rash guards", terms: 30, incoterm: "FOB", contact: ["Ms.", "Jess Romano", "Head of Product"], base: 1800, growth: 0.16, start: "2027-10-01", status: "pending" },
  { code: "IND-012", short: "FHB", name: "Fernhollow Basics", legal: "FERNHOLLOW BASICS GMBH", country: "Germany", city: "Hamburg, Germany", product: "Organic basics (GOTS)", terms: 60, incoterm: "FOB", contact: ["Mr.", "Jonas Keller", "Sourcing Manager"], base: 2800, growth: 0.05, end: "2028-06-30" },
  { code: "IND-013", short: "QBU", name: "Quillbrook Uniforms", legal: "QUILLBROOK UNIFORMS PTE. LTD.", country: "Singapore", city: "Singapore", product: "School uniforms", terms: 30, incoterm: "FOB", contact: ["Ms.", "Rachel Tan", "Operations Manager"], base: 3600, growth: 0.1 },
  { code: "IND-014", short: "HGG", name: "Harrowgate Golf", legal: "HARROWGATE GOLF LTD.", country: "United Kingdom", city: "Leeds, UK", product: "Golf polos", terms: 45, incoterm: "FOB", contact: ["Mr.", "Oliver Grant", "Buyer"], base: 2600, growth: 0.12 },
  { code: "IND-015", short: "SRK", name: "Sunreach Kids", legal: "SUNREACH KIDS SDN. BHD.", country: "Malaysia", city: "Kuala Lumpur, Malaysia", product: "Kids tees & shorts", terms: 30, incoterm: "CMT", contact: ["Ms.", "Nur Aisyah", "Sourcing Executive"], base: 2200, growth: 0.12 },
  { code: "IND-016", short: "VMW", name: "Velmont Medical Wear", legal: "VELMONT MEDICAL WEAR INC.", country: "USA", city: "Columbus, USA", product: "Scrubs & lab coats", terms: 45, incoterm: "FOB", contact: ["Mr.", "Brian Foster", "Supply Manager"], base: 3400, growth: 0.14 },
  { code: "IND-017", short: "KRC", name: "Kestrel Run Club", legal: "KESTREL RUN CLUB LTD.", country: "New Zealand", city: "Auckland, New Zealand", product: "Running tees & singlets", terms: 30, incoterm: "FOB", contact: ["Ms.", "Emma Walsh", "Founder"], base: 1800, growth: 0.16 },
  { code: "IND-018", short: "OKH", name: "Oakhaven Home", legal: "OAKHAVEN HOME SARL", country: "France", city: "Lyon, France", product: "Pyjamas & home textiles", terms: 60, incoterm: "FOB", contact: ["Mme", "Claire Moreau", "Product Manager"], base: 2400, growth: 0.09 },
  { code: "IND-019", short: "DSC", name: "Driftwood Surf Co", legal: "DRIFTWOOD SURF CO PTY LTD", country: "Australia", city: "Gold Coast, Australia", product: "Boardshorts & surf tees", terms: 30, incoterm: "FOB", contact: ["Mr.", "Jake Ellison", "Owner"], base: 1600, growth: 0.16, start: "2027-01-01", status: "prospect" },
  { code: "IND-020", short: "MLF", name: "Marlow & Finch", legal: "MARLOW & FINCH LIMITED", country: "Ireland", city: "Dublin, Ireland", product: "Women's knit tops", terms: 45, incoterm: "FOB", contact: ["Ms.", "Siobhan Kelly", "Buying Director"], base: 1500, growth: 0.12, start: "2028-01-01", status: "pending" },

];

const YEARS = [2026, 2027, 2028, 2029];
const QUARTERS = YEARS.flatMap((y) => [1, 2, 3, 4].map((q) => `${y}Q${q}`));
const qStart = (q: string) => `${q.slice(0, 4)}-${pad((Number(q[5]) - 1) * 3 + 1, 2)}-01`;

export function seedSales() {
  const R = rng(20261217);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const between = (lo: number, hi: number) => lo + R() * (hi - lo);

  // ---- main + group clients with the 2026–2029 quarterly forecast (USD)
  const clients: Record<string, unknown>[] = [];
  let g = 0;
  MAINS.forEach((m, i) => {
    const forecast: Record<string, number> = {};
    QUARTERS.forEach((q, qi) => {
      const yr = Math.floor(qi / 4);
      const season = [0.9, 1.05, 1.15, 0.9][qi % 4];
      const on = (!m.start || qStart(q) >= m.start) && (!m.end || qStart(q) <= m.end);
      forecast[q] = on ? Math.round((m.base * Math.pow(1 + m.growth, yr) * season * between(0.93, 1.07)) / 50) * 50 : 0;
    });
    const merch = STAFF[1 + (i % 4)];
    const groups = m.groups || [];
    clients.push({
      kind: "main", code: m.code, short: m.short, name: m.name, legal: m.legal, contact: { title: m.contact[0], name: m.contact[1], role: m.contact[2] },
      location: m.city, country: m.country, industry: m.product, incoterm: m.incoterm, payment_terms: m.terms, merchandiser: merch,
      status: m.status || "active", since: m.start || `20${pad(18 + (i % 7), 2)}-${pad(1 + (i % 12), 2)}-01`, end: m.end || null,
      groups: groups.length, pricing_mo: Math.round(forecast["2026Q4"] / 3), forecast,
    });
    groups.forEach(([sfx, name, scope, share]) => {
      g += 1;
      clients.push({
        kind: "group", code: `GRP-${pad(g)}`, short: `${m.short}-${sfx}`, parent: m.code, name, legal: `${name.toUpperCase()} (division of ${m.legal})`,
        scope: scope.split(" · "), facilities: 1, contact: null, industry: scope, share, status: "active", merchandiser: merch,
        pricing_mo: Math.round((forecast["2026Q4"] * share) / 3),
      });
    });
  });

  // ---- billing customers (income) + a few cost vendors (expense)
  const tin = () => `K0${Math.floor(between(10, 99))}-90${Math.floor(between(1000000, 9999999))}`;
  const customers = MAINS.map((m, i) => ({
    no: `CUS-${pad(i + 1)}`, client: m.code, title: m.contact[0], contact: m.contact[1], name: m.legal, phone: `+${pick(["1", "44", "61", "852", "49", "81"])} ${Math.floor(between(200, 999))} ${Math.floor(between(1000, 9999))}`,
    type: "income", category: m.incoterm === "CMT" && m.short === "SVT" ? "Buying agent" : "Buyer", email: `ap@${m.name.toLowerCase().replace(/[^a-z]/g, "")}.example`, vat_tin: tin(),
    persons: [
      { name: `${m.contact[0]} ${m.contact[1]}`, role: m.contact[2], email: `${m.contact[1].split(" ")[0].toLowerCase()}@${m.name.toLowerCase().replace(/[^a-z]/g, "")}.example` },
      { name: pick(["Ms. Grace Lee", "Mr. Paul Novak", "Ms. Ana Ruiz", "Mr. Chris Dunn", "Ms. Priya Nair", "Mr. Leo Brandt"]), role: "Accounts payable", email: `ap@${m.name.toLowerCase().replace(/[^a-z]/g, "")}.example` },
    ],
    bank: { bank: pick(["Harbor Commerce Bank", "First Meridian Bank", "Pacific Union Bank", "Northgate Trust"]), account_name: m.legal, account_no: `•••• ${Math.floor(between(1000, 9999))}`, swift: `${m.short}XUS33` },
    terms_days: m.terms,
  }));
  [["Swiftline Courier Co., Ltd.", "Courier (samples)"], ["Mekong Textile Testing Lab", "Lab testing"], ["Asia Apparel Expo Organisers", "Trade fairs"]].forEach(([name, cat], i) => {
    customers.push({
      no: `CUS-${pad(MAINS.length + 1 + i)}`, client: "", title: "Mr.", contact: pick(["Vann Rithy", "Seng Bora", "Ouk Pisey"]), name, phone: `0${Math.floor(between(10, 99))} ${Math.floor(between(100, 999))} ${Math.floor(between(100, 999))}`,
      type: "expense", category: cat, email: `billing@${name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14)}.example`, vat_tin: tin(), persons: [], bank: { bank: "ABA Bank", account_name: name, account_no: `•••• ${Math.floor(between(1000, 9999))}`, swift: "ABAAKHPP" }, terms_days: 30,
    });
  });

  // ---- invoices 2026: each active main client ships every few months (bigger clients more often, ~$2–6k a shipment);
  //      the year's total follows its forecast. Whole factory ≈ 6–10 invoices and ≈ $25k a month.
  const today = "2026-12-17";
  const invoices: Record<string, unknown>[] = [];
  const mains = clients.filter((c) => c.kind === "main") as { code: string; legal: string; forecast: Record<string, number>; payment_terms: number; status: string; incoterm: string; industry: string }[];
  const rows: { date: string; c: (typeof mains)[number]; amount: number; m: number }[] = [];
  const SEASON = [0.9, 1.05, 1.15, 0.9];
  mains.forEach((c) => {
    const year = [1, 2, 3, 4].reduce((a, q) => a + (c.forecast[`2026Q${q}`] || 0), 0);
    if (!year) return;
    const k = Math.max(2, Math.min(12, Math.round(year / 3600)));
    const off = R();
    const months = [...new Set(Array.from({ length: k }, (_, j) => 1 + Math.floor(((j + off) * 12) / k)))];
    months.forEach((m) => {
      rows.push({ date: `2026-${pad(m, 2)}-${pad(1 + Math.floor(R() * 26), 2)}`, c, amount: r2((year / months.length) * SEASON[Math.ceil(m / 3) - 1] * between(0.88, 1.12)), m });
    });
  });
  rows.sort((a, b) => a.date.localeCompare(b.date)).forEach((r, i) => {
    const due = addDays(r.date, r.c.payment_terms);
    const late = R();
    let status = "paid"; let paid = r.amount; let paid_on: string | null = addDays(due, Math.floor(between(-6, 9)));
    if (paid_on > today) { paid_on = null; paid = 0; status = due < today ? "overdue" : "issued"; }
    if (status === "paid" && r.m >= 9 && r.m <= 11 && late < 0.45) { status = "overdue"; paid = 0; paid_on = null; }
    if (status === "issued" && late < 0.25) { status = "partial"; paid = r2(r.amount * 0.4); }
    if (status === "overdue" && late < 0.05) { status = "partial"; paid = r2(r.amount * 0.5); }
    const ship = Math.round(r.amount / between(2.6, 4.2));
    invoices.push({
      no: `INV-2026-${pad(i + 1, 4)}`, date: r.date, due, client: r.c.code, customer: r.c.legal, category: "Export (VAT 0%)", items: 1 + Math.floor(R() * 3),
      description: `${r.c.incoterm} shipment · ${r.c.industry.split(" · ")[0].split(" (")[0]} · ${ship.toLocaleString("en-US")} pcs`,
      amount: r.amount, paid, balance: r2(r.amount - paid), status,
      payments: paid ? [{ date: paid_on || addDays(r.date, 20), amount: paid, method: "Bank transfer (TT)" }] : [],
    });
  });

  // ---- sales costs 2026 (feed net in Sales Reports)
  const expenses: Record<string, unknown>[] = [];
  const EXP: [string, number, number, string[]][] = [
    ["Samples & courier", 120, 420, ["Courier of fit samples", "PP samples to buyer office", "Salesman samples courier"]],
    ["Travel & visits", 350, 1700, ["Buyer office visit", "Sourcing trip", "Factory audit visit hosting"]],
    ["Trade fairs", 2200, 4800, ["Apparel sourcing fair booth", "Textile expo booth"]],
    ["Agent commission", 300, 1200, ["Buying agent commission"]],
    ["Lab testing", 150, 600, ["Shrinkage & colour-fastness tests", "Pre-shipment lab tests"]],
    ["Marketing & catalogues", 120, 600, ["Capability catalogue print", "Website & photos"]],
    ["Client entertainment", 60, 280, ["Buyer dinner", "Visit lunch"]],
    ["Software & tools", 50, 180, ["PLM / costing tool licence", "Video calls licence"]],
  ];
  let e = 0;
  for (let m = 1; m <= 12; m++) {
    const n = 3 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const [cat, lo, hi, what] = pick(EXP);
      if (cat === "Trade fairs" && ![3, 9].includes(m)) continue;
      e += 1;
      const date = `2026-${pad(m, 2)}-${pad(1 + Math.floor(R() * 27), 2)}`;
      expenses.push({
        no: `EX-2026-${pad(e)}`, date, category: cat, description: pick(what), client: R() < 0.6 ? pick(MAINS).code : "",
        amount: r2(between(lo, hi)), currency: "USD", status: date < "2026-12-01" ? "paid" : pick(["paid", "pending"]), by: pick(STAFF),
      });
    }
  }

  // ---- pipeline: requests, meetings, follow-ups, deals
  const STYLES = ["Kids jersey tee", "Fleece hoodie", "Pique polo", "5-pocket denim", "Yoga legging", "Hi-vis vest", "Rash guard", "Pyjama set", "Organic crew tee", "Zip track jacket", "Baby bodysuit 3-pack", "Chef jacket"];
  const groupsOf = (code: string) => clients.filter((c) => c.parent === code).map((c) => c.name as string);
  const requests = Array.from({ length: 11 }, (_, i) => {
    const m = pick(MAINS);
    const qty = Math.round(between(5, 18)) * 100;
    const price = r2(between(1.6, 4.5));
    const date = addDays(today, -Math.floor(between(0, 75)));
    return {
      no: `SR-2026-${pad(i + 1)}`, client: m.code, product: `${pick(STYLES)} · ${pick(["SS27", "AW27", "Core", "Holiday 27"])}`, facility: pick(groupsOf(m.code).length ? groupsOf(m.code) : [m.name]),
      qty, target_price: price, amount: r2(qty * price), priority: pick(["high", "medium", "medium", "low"]), assigned: pick(STAFF.slice(1)), date,
      status: i < 3 ? "new" : i < 6 ? "reviewing" : i < 8 ? "approved" : i < 9 ? "rejected" : "closed",
    };
  });
  const AGENDA = ["Capability presentation", "SS27 costing review", "Fit sample comments", "Production capacity booking", "Compliance & audit plan", "Price negotiation", "Season kick-off", "Factory tour"];
  const meetings = Array.from({ length: 10 }, (_, i) => {
    const m = pick(MAINS);
    const date = addDays(today, Math.floor(between(-40, 30)));
    const past = date < today;
    return {
      no: `SM-2026-${pad(i + 1)}`, client: m.code, agenda: pick(AGENDA), date, time: pick(["09:00", "10:30", "14:00", "15:30", "20:00"]), duration_h: pick([1, 1, 1.5, 2, 3]),
      type: pick(["Online", "Online", "Factory visit", "Buyer office"]), attendees: 2 + Math.floor(R() * 5), host: pick(STAFF),
      outcome: past ? pick(["Asked for revised quote", "Fit approved with comments", "Capacity booked for Q2", "Follow-up visit agreed", "Price accepted"]) : "",
      status: past ? (R() < 0.15 ? "cancelled" : "completed") : R() < 0.2 ? "rescheduled" : "scheduled",
    };
  });
  const followups = Array.from({ length: 12 }, (_, i) => {
    const m = pick(MAINS);
    const due = addDays(today, Math.floor(between(-12, 20)));
    return {
      no: `FU-2026-${pad(i + 1)}`, client: m.code, due, method: pick(["Call", "Email", "Visit", "Video call"]), assigned: pick(STAFF.slice(1)),
      related: R() < 0.5 ? pick(requests).no : pick(meetings).no,
      notes: pick(["Send revised costing", "Chase fit sample comments", "Confirm PO quantities", "Share capacity plan", "Send lab test report", "Ask for payment date"]),
      status: due < addDays(today, -6) ? pick(["done", "done", "skipped", "pending"]) : R() < 0.2 ? "done" : "pending",
    };
  });
  const stages = ["lead", "lead", "lead", "lead", "quotation", "quotation", "quotation", "quotation", "quotation", "sampling", "sampling", "sampling", "sampling", "sampling", "negotiation", "negotiation", "negotiation", "negotiation",
    "won", "won", "won", "won", "won", "won", "won", "won", "won", "lost", "lost", "lost"];
  const deals = stages.map((stage, i) => {
    const m = MAINS[i % MAINS.length];
    const qty = Math.round(between(5, 18)) * 100;
    const price = r2(between(1.8, 4.5));
    const start = addDays("2026-01-05", Math.floor(between(0, 340)));
    const value = r2(qty * price);
    const tl: Record<string, unknown[]> = {
      presentations: [{ date: start, type: pick(["Online", "Factory visit", "Buyer office"]), notes: pick(["Capability deck", "Costing walk-through", "Line tour"]) }],
      samples: ["sampling", "negotiation", "won"].includes(stage) ? [{ date: addDays(start, 14), kind: "Proto / fit", status: "approved" }, { date: addDays(start, 30), kind: "PP sample", status: stage === "won" ? "approved" : "waiting" }] : [],
      items: [{ name: `${STYLES[i % STYLES.length]} · ${["SS27", "AW27", "Core", "Holiday 27"][i % 4]}`, type: m.incoterm, price, qty }],
      invoices: [], payments: [], contracts: [],
      notes: [],
    };
    if (stage === "won") {
      const inv = invoices.filter((v) => v.client === m.code).slice(-2) as { no: string; amount: number; status: string; paid: number; payments: { date: string; amount: number; method: string }[] }[];
      tl.invoices = inv.map((v) => ({ no: v.no, amount: v.amount, status: v.status }));
      tl.payments = inv.flatMap((v) => v.payments.map((p) => ({ ...p, invoice: v.no })));
      tl.contracts = [{ date: addDays(start, 45), template: "Manufacturing Supply Agreement" }];
    }
    if (stage === "lost") tl.notes = [{ date: addDays(start, 40), text: pick(["Lost on price to another country", "Buyer moved program to an existing vendor", "Lead time too long for the season"]) }];
    return {
      no: `DL-2026-${pad(i + 1)}`, client: m.code, title: `${m.name} · ${STYLES[i % STYLES.length]}`, stage, qty, price_pc: price, value,
      probability: { lead: 10, quotation: 25, sampling: 45, negotiation: 70, won: 100, lost: 0 }[stage], start, end: addDays(start, 365),
      delivery: addDays(start, 120), owner: STAFF[i % STAFF.length], timeline: tl,
    };
  });

  // ---- contracts & packages
  const F = (key: string, label: string, type = "text") => ({ key, label, type });
  const templates = [
    { no: "TPL-001", name: "Non-Disclosure Agreement", short: "NDA", version: 3, fields: [F("client", "Client company"), F("client_address", "Client address"), F("signatory", "Client signatory"), F("signatory_title", "Signatory title"), F("effective", "Effective date", "date"), F("term_years", "Term (years)", "number"), F("purpose", "Purpose of disclosure"), F("governing_law", "Governing law")],
      body: "This Non-Disclosure Agreement is made on {{effective}} between TEST FACTORY CO LTD and {{client}} of {{client_address}}. Both parties will keep confidential all designs, costings and technical packs shared for {{purpose}} for {{term_years}} years. Governing law: {{governing_law}}. Signed for the client by {{signatory}}, {{signatory_title}}." },
    { no: "TPL-002", name: "Manufacturing Supply Agreement", short: "MSA", version: 2, fields: [F("client", "Client company"), F("signatory", "Client signatory"), F("effective", "Start date", "date"), F("end", "End date", "date"), F("incoterm", "Incoterm (CMT / FOB)"), F("payment_terms", "Payment terms (days)", "number"), F("capacity", "Booked capacity (pcs / month)", "number"), F("currency", "Currency"), F("compliance", "Compliance standard"), F("penalty", "Late delivery penalty (% / week)", "number")],
      body: "TEST FACTORY CO LTD will manufacture garments for {{client}} from {{effective}} to {{end}} on {{incoterm}} terms, with {{capacity}} pieces per month booked. Payment {{payment_terms}} days from invoice in {{currency}}. Production follows {{compliance}}. Late delivery penalty: {{penalty}}% per week. Signed for the client by {{signatory}}." },
    { no: "TPL-003", name: "Purchase Order Terms", short: "PO", version: 1, fields: [F("client", "Client company"), F("po_no", "Client PO number"), F("style", "Style / program"), F("qty", "Quantity (pcs)", "number"), F("price", "Price per piece (USD)", "number"), F("delivery", "Ex-factory date", "date"), F("destination", "Destination port")],
      body: "Order {{po_no}} from {{client}}: {{qty}} pcs of {{style}} at USD {{price}} per piece, ex-factory {{delivery}}, shipping to {{destination}}." },
  ];
  const contracts = deals.filter((d) => d.stage === "won").slice(0, 7).map((d, i) => ({
    no: `CC-2026-${pad(i + 1)}`, client: d.client, template: i % 3 === 0 ? "TPL-001" : "TPL-002", type: i % 3 === 0 ? "NDA" : "MSA", date: addDays(d.start, 45), deal: d.no,
    status: i === 6 ? "draft" : "signed", values: { client: (MAINS.find((m) => m.code === d.client) as Main).legal, effective: addDays(d.start, 45), end: d.end },
  }));
  const products = [
    ["Cutting (auto cutter)", "Cutting", 0.06], ["Sewing · basic tee", "Sewing CMT", 0.48], ["Sewing · polo", "Sewing CMT", 0.92], ["Sewing · hoodie / fleece", "Sewing CMT", 1.75], ["Sewing · 5-pocket denim", "Sewing CMT", 2.05],
    ["Garment washing", "Laundry", 0.32], ["Screen printing", "Decoration", 0.12], ["Embroidery", "Decoration", 0.22], ["Heat transfer / labels", "Decoration", 0.05], ["Finishing & packing", "Finishing", 0.07], ["Pre-shipment inspection", "Quality", 0.02], ["Fabric & trims sourcing (FOB)", "Sourcing", 0],
  ].map(([name, cat, price], i) => ({ no: `SV-${pad(i + 1)}`, name, category: cat, price_pc: price, unit: "per piece", note: price ? "" : "Quoted per order" }));
  const packages = [
    { no: "PK-001", name: "CMT Basic", client: "", items: ["SV-001", "SV-002", "SV-010"], price_pc: 0.58, note: "Cut, make, trim — buyer supplies fabric" },
    { no: "PK-002", name: "CMT + Wash", client: "IND-007", items: ["SV-001", "SV-005", "SV-006", "SV-010"], price_pc: 2.38, note: "Denim program with laundry" },
    { no: "PK-003", name: "Full package FOB", client: "", items: ["SV-012", "SV-001", "SV-004", "SV-007", "SV-010", "SV-011"], price_pc: 6.9, note: "Fabric sourcing to shipment" },
    { no: "PK-004", name: "Kids program", client: "IND-002", items: ["SV-001", "SV-002", "SV-009", "SV-010", "SV-011"], price_pc: 0.66, note: "Babywear sets, extra safety checks" },
  ];

  return { clients, customers, requests, meetings, followups, deals, templates, contracts, products, packages, invoices, expenses };
}
