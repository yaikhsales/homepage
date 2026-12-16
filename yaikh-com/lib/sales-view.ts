/* One set of Sales data (Gamini 2026-12-17): the Sales Force records (sales_sf_*) are the single source for
 * companies, meetings, follow-ups, invoices/payments and contracts. /api/sales (Overview, Reports, the sales desk,
 * the calendar and the Sales PA) shows a VIEW of the same records via salesView(), so every figure agrees:
 *   clients   = the 35 Sales Force companies (paying → active, test → pending, earlier → prospect) + 2026–2029 forecast
 *   invoices  = the IEWS invoices (receipt → payment)     meetings / followups = Sales Force meetings + follow-ups
 *   deals     = one per company (stage mapped)            contracts = NDAs + system sales contracts
 *   customers = paying + test-stage companies (billing accounts) + vendors kept in sales_customers
 * Writes from the desk pages are turned into Sales Force writes in /api/sales (see the route). */
import type { Db, Document } from "mongodb";
import { SF_COLLECTIONS, SF_SEED_VERSION, seedSalesForce, type SfKind } from "@/lib/sales-force";

export async function ensureSalesForce(db: Db) {
  const meta = db.collection("sales_meta");
  const cur = (await meta.findOne({ _id: "sf-seed" as unknown as never })) as { version?: number } | null;
  const have = await db.collection(SF_COLLECTIONS.companies).estimatedDocumentCount();
  if (have && (cur?.version || 0) >= SF_SEED_VERSION) return;
  try {
    await meta.insertOne({ _id: `sf-lock-v${SF_SEED_VERSION}` as unknown as never, at: new Date() });
  } catch {
    for (let i = 0; i < 30; i++) {
      const m = (await meta.findOne({ _id: "sf-seed" as unknown as never })) as { version?: number } | null;
      if ((m?.version || 0) >= SF_SEED_VERSION) return;
      await new Promise((r) => setTimeout(r, 300));
    }
    return;
  }
  if (have) {
    for (const [kind, coll] of Object.entries(SF_COLLECTIONS)) {
      const docs = await db.collection(coll).find({}).toArray();
      const bak = db.collection(`sales_bak_sf_v${cur?.version || 0}_${kind}`);
      await bak.deleteMany({});
      if (docs.length) await bak.insertMany(docs);
    }
  }
  const data = seedSalesForce();
  for (const [kind, coll] of Object.entries(SF_COLLECTIONS)) {
    const docs = data[kind as SfKind] as Record<string, unknown>[];
    await db.collection(coll).deleteMany({});
    if (docs.length) await db.collection(coll).insertMany(docs.map((d) => ({ ...d })));
  }
  await meta.updateOne({ _id: "sf-seed" as unknown as never }, { $set: { version: SF_SEED_VERSION, at: new Date() } }, { upsert: true });
}

export async function loadSalesForce(db: Db) {
  await ensureSalesForce(db);
  const out: Record<string, Document[]> = {};
  await Promise.all(Object.entries(SF_COLLECTIONS).map(async ([k, c]) => { out[k] = await db.collection(c).find({}, { projection: { _id: 0, "audio.key": 0 } }).toArray(); }));
  return out as { companies: Document[]; meetings: Document[]; invoices: Document[]; contracts: Document[]; institutional: Document[] };
}

/* ───────── the view ───────── */
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const YEARS = [2026, 2027, 2028, 2029];
export const STAGE_TO_DEAL: Record<string, string> = { contact: "lead", presentation: "quotation", demo: "sampling", test: "negotiation", billing: "won" };
export const DEAL_TO_STAGE: Record<string, string> = { lead: "contact", quotation: "presentation", sampling: "demo", negotiation: "test", won: "billing" };
const PROB: Record<string, number> = { contact: 10, presentation: 25, demo: 45, test: 70, billing: 100 };
const CT_SHORT: Record<string, string> = { direct: "Direct", intermediary: "Partner", custom: "Custom" };
const CT_TPL: Record<string, string> = { direct: "TPL-002", intermediary: "TPL-002", custom: "TPL-003" };
const shortName = (n: string) => n.replace(/\s*(Co\.,? Ltd\.?|Ltd\.?|Limited|Holdings)\s*$/i, "").replace(/,\s*$/, "").trim();
const initials = (n: string) => shortName(n).replace(/[()]/g, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 3).map((w) => w[0].toUpperCase()).join("");
const FEE_GUESS = 2200; // typical plan for prospects

/** Quarterly forecast 2026–2029. Paying clients: their fee for the months they bill (2026 = what IEWS invoiced),
 *  +4 % a year from 2028. Pipeline companies: their quoted fee × the chance of closing, from the quarter they could start. */
function forecastFor(c: Document, inv: Document[], ct: Document | undefined) {
  const f: Record<string, number> = {};
  const fee = Number(c.plan?.fee_mo || ct?.fee_mo || FEE_GUESS);
  YEARS.forEach((y) => [1, 2, 3, 4].forEach((q) => {
    const key = `${y}Q${q}`;
    let v = 0;
    if (c.stage === "billing") {
      if (y === 2026) v = inv.filter((x) => x.date.startsWith("2026") && Math.ceil(Number(x.date.slice(5, 7)) / 3) === q).reduce((a, x) => a + Number(x.amount), 0);
      else v = fee * 3 * Math.pow(1.04, Math.max(0, y - 2027));
    } else {
      // [first quarter it could bill, chance]
      const plan: Record<string, [string, number]> = {
        test: [ct?.status === "signed" ? "2027Q1" : ct?.status === "sent" ? "2027Q2" : "2027Q3", ct?.status === "signed" ? 1 : ct?.status === "sent" ? 0.55 : 0.4],
        demo: ["2027Q4", 0.25], presentation: ["2028Q2", 0.1], contact: ["2029Q1", 0.05],
      };
      const [from, p] = plan[c.stage] || ["2099Q1", 0];
      if (key >= from) v = fee * 3 * p;
    }
    f[key] = Math.round(v / 50) * 50;
  }));
  return f;
}

export function salesView(sf: Awaited<ReturnType<typeof loadSalesForce>>, vendors: Document[]) {
  const byCo = <T extends Document>(list: T[]) => {
    const m: Record<string, T[]> = {};
    list.forEach((x) => { (m[x.company] = m[x.company] || []).push(x); });
    return m;
  };
  const invBy = byCo(sf.invoices), meetBy = byCo(sf.meetings), ctBy = byCo(sf.contracts);
  const mainCt = (code: string) => (ctBy[code] || []).filter((x) => x.status !== "renewed").sort((a, b) => String(b.end || "9").localeCompare(String(a.end || "9")))[0];

  const groups: Document[] = [];
  const clients: Document[] = sf.companies.map((c): Document => {
    const ct = mainCt(c.code);
    const forecast = forecastFor(c, invBy[c.code] || [], ct);
    const subs = (ct?.sub_clients || []) as Document[];
    subs.forEach((g, i) => groups.push({
      kind: "group", parent: c.code, code: `${c.code}-G${i + 1}`, name: g.name, scope: [String(g.domain), "via partner"], facilities: 1, merchandiser: c.owner,
      pricing_mo: Number(g.fee_mo || 0), share: Math.round((1 / subs.length) * 1000) / 1000, status: g.status === "active" ? "active" : "pending", since: g.since,
    }));
    return {
      kind: "main", code: c.code, short: initials(c.name), name: shortName(c.name), legal: c.name,
      contact: { title: "", name: c.contact?.name, role: c.contact?.role }, location: `${c.city}, Cambodia`, country: "Cambodia", industry: c.industry,
      incoterm: c.plan?.name ? `${c.plan.name} plan` : { test: "Test domain", demo: "Demo stage", presentation: "Presentation stage", contact: "First contact" }[String(c.stage)] || "",
      payment_terms: 30, merchandiser: c.owner, owner: c.owner, stage: c.stage,
      status: c.stage === "billing" ? "active" : c.stage === "test" ? "pending" : "prospect",
      since: c.plan?.since || c.created, end: ct?.end || null, groups: subs.length, workers: c.workers,
      pricing_mo: Number(c.plan?.fee_mo || 0), forecast, domain: c.domain?.domain || null,
    };
  }).concat(groups);

  const invoices = sf.invoices.map((v) => {
    const paid = v.receipt ? Number(v.receipt.amount || v.amount) : 0;
    return {
      no: v.no, date: v.date, due: v.due, client: v.company, customer: (sf.companies.find((c) => c.code === v.company) || {}).name || v.company,
      category: "Subscription", items: 1, description: v.description, amount: Number(v.amount), paid, balance: Math.max(0, Number(v.amount) - paid),
      status: v.status === "paid" ? "paid" : v.status === "overdue" ? "overdue" : "issued", source: v.source,
      payments: v.receipt ? [{ date: v.receipt.date, amount: paid, method: v.receipt.method, receipt: v.receipt.no }] : [],
    };
  });

  const meetings = sf.meetings.map((m) => ({
    no: m.no, client: m.company, agenda: m.kind === "demo" ? "Demo · hands-on (meeting 3)" : "First presentation", date: m.date, time: m.time, duration_h: m.duration_h,
    type: m.online ? "Online" : String(m.place || "").startsWith("Yaikh") ? "Yaikh office" : "Client factory", attendees: (m.attendees || []).length,
    host: (m.attendees || [])[1] || "", outcome: m.notes || m.transcript?.summary?.[0]?.en || "",
    status: m.status === "done" ? "completed" : m.status, kind: m.kind,
  }));

  const followups = sf.meetings.flatMap((m) => (m.followups || []).map((f: Document) => ({
    no: f.no, client: m.company, due: f.due, method: "Task", assigned: f.owner, related: m.no, notes: f.task,
    status: f.status === "complete" ? "done" : f.status === "skipped" ? "skipped" : "pending",
  })));

  const deals = sf.companies.map((c) => {
    const ct = mainCt(c.code);
    const fee = Number(c.plan?.fee_mo || ct?.fee_mo || FEE_GUESS);
    const ms = (meetBy[c.code] || []).sort((a, b) => a.date.localeCompare(b.date));
    const inv = (invBy[c.code] || []).sort((a, b) => a.date.localeCompare(b.date));
    return {
      no: c.code, client: c.code, title: `${shortName(c.name)} · ${c.plan?.name ? `${c.plan.name} plan` : "Yaikh system"}`, stage: STAGE_TO_DEAL[c.stage] || "lead",
      qty: 1, price_pc: fee, value: fee * 12, probability: PROB[c.stage] || 10, start: c.created, end: ct?.end || addDays(c.created, 365),
      delivery: c.domain?.test_to || null, owner: c.owner,
      timeline: {
        presentations: ms.filter((m) => m.kind === "presentation").map((m) => ({ date: m.date, type: m.online ? "Online" : "In person", notes: m.transcript?.summary?.[0]?.en || m.status })),
        samples: ms.filter((m) => m.kind === "demo").map((m) => ({ date: m.date, kind: "Demo / hands-on", status: m.status === "done" ? "approved" : "waiting" }))
          .concat(c.domain ? [{ date: c.domain.issued || c.domain.requested, kind: `Test domain ${c.domain.domain}`, status: c.domain.status }] : []),
        items: [{ name: c.plan?.name ? `${c.plan.name} plan` : "Yaikh system (quoted)", type: CT_SHORT[ct?.type] || "Direct", price: fee, qty: 1 }],
        invoices: inv.slice(-2).map((v) => ({ no: v.no, amount: v.amount, status: v.status === "unpaid" ? "issued" : v.status })),
        payments: inv.filter((v) => v.receipt).slice(-2).map((v) => ({ date: v.receipt.date, amount: v.receipt.amount, method: v.receipt.method, invoice: v.no })),
        contracts: (ctBy[c.code] || []).map((x) => ({ date: x.signed || x.sent || x.start, template: `${CT_SHORT[x.type]} contract · ${x.status}` })),
        notes: c.notes || [],
      },
    };
  });

  const contracts = [
    ...sf.companies.filter((c) => c.nda?.status && c.nda.status !== "none").map((c) => ({
      no: `NDA-${c.code}`, client: c.code, template: "TPL-001", type: "NDA", date: c.nda.date, deal: c.code, status: c.nda.status === "signed" ? "signed" : "draft",
      values: { client: c.name, effective: c.nda.date, signatory: c.contact?.name, signatory_title: c.contact?.role, term_years: "3", governing_law: "Kingdom of Cambodia", purpose: "Yaikh system evaluation" },
    })),
    ...sf.contracts.filter((x) => x.status !== "renewed").map((x) => {
      const c = sf.companies.find((y) => y.code === x.company);
      return {
        no: x.no, client: x.company, template: CT_TPL[x.type], type: CT_SHORT[x.type], date: x.signed || x.sent || x.start || "", deal: x.company,
        status: ["draft", "sent"].includes(x.status) ? "draft" : "signed",
        values: { client: c?.name, signatory: c?.contact?.name, effective: x.start || "", end: x.end || "", plan: c?.plan?.name || "", fee_mo: String(x.fee_mo || ""), payment_terms: x.payment_terms, currency: "USD", setup_fee: String(x.setup_fee || "") },
      };
    }),
  ];

  const customers = [
    ...sf.companies.filter((c) => ["test", "billing"].includes(c.stage)).map((c, i) => ({
      no: `CUS-${pad(i + 1, 3)}`, client: c.code, title: "", contact: c.contact?.name, name: c.name, phone: c.contact?.phone, type: "income",
      category: c.plan ? "Subscriber" : "Test client", email: c.contact?.email, vat_tin: `K0${10 + (i % 80)}-9000${String(100000 + i * 7919).slice(-6)}`,
      persons: [{ name: c.contact?.name, role: c.contact?.role, email: c.contact?.email }],
      bank: { bank: ["ABA Bank", "ACLEDA Bank", "Canadia Bank"][i % 3], account_name: c.name, account_no: `•••• ${1000 + ((i * 7331) % 9000)}`, swift: "" }, terms_days: 30,
    })),
    ...vendors,
  ];

  return { clients, invoices, meetings, followups, deals, contracts, customers };
}
