/* /api/sales — Sales module (demo TEST FACTORY CO LTD). Fake data seeded on first use from lib/sales.ts.
 *
 *   GET                      → { ok, today, team, clients, customers, requests, meetings, followups, deals,
 *                                templates, contracts, products, packages, invoices, expenses }
 *   POST  { kind, item }     → create a record (number given here, e.g. SR-2026-012) → { ok, item }
 *   PATCH { kind, no, set }  → update allowed fields of one record → { ok, item }
 *   PATCH { kind: "invoices", no, pay: { amount, date, method } } → record a payment
 * Demo site: open like the other demo APIs. Field lists are whitelisted per kind.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { SALES_COLLECTIONS, SALES_SEED_VERSION, NUMBER_PREFIX, SALES_TEAM, seedSales, type SalesKind, REQUEST_STATUSES, MEETING_STATUSES, FOLLOWUP_STATUSES, DEAL_STAGES, EXPENSE_CATEGORIES } from "@/lib/sales";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
type Db = Awaited<ReturnType<typeof getDb>>;

// Fields a demo visitor may set, per kind (anything else is dropped).
const FIELDS: Partial<Record<SalesKind, Record<string, "s" | "n" | "d" | "o">>> = {
  customers: { client: "s", title: "s", contact: "s", name: "s", phone: "s", type: "s", category: "s", email: "s", vat_tin: "s", terms_days: "n" },
  requests: { client: "s", product: "s", facility: "s", qty: "n", target_price: "n", amount: "n", priority: "s", assigned: "s", date: "d", status: "s" },
  meetings: { client: "s", agenda: "s", date: "d", time: "s", duration_h: "n", type: "s", attendees: "n", host: "s", outcome: "s", status: "s" },
  followups: { client: "s", due: "d", method: "s", assigned: "s", related: "s", notes: "s", status: "s" },
  deals: { client: "s", title: "s", stage: "s", qty: "n", price_pc: "n", value: "n", start: "d", end: "d", delivery: "d", owner: "s" },
  contracts: { client: "s", template: "s", type: "s", date: "d", deal: "s", status: "s", values: "o" },
  expenses: { date: "d", category: "s", description: "s", client: "s", amount: "n", status: "s", by: "s" },
  products: { name: "s", category: "s", price_pc: "n", unit: "s", note: "s" },
  packages: { name: "s", client: "s", price_pc: "n", note: "s" },
};
const ENUMS: Record<string, string[]> = {
  "requests.status": REQUEST_STATUSES, "meetings.status": MEETING_STATUSES, "followups.status": FOLLOWUP_STATUSES, "deals.stage": DEAL_STAGES,
  "expenses.category": EXPENSE_CATEGORIES, "expenses.status": ["paid", "pending"], "contracts.status": ["draft", "signed", "cancelled"],
  "requests.priority": ["high", "medium", "low"], "customers.type": ["income", "expense", "both"],
};

function clean(kind: SalesKind, src: Record<string, unknown>): Record<string, unknown> | string {
  const spec = FIELDS[kind];
  if (!spec) return "This list cannot be changed here.";
  const out: Record<string, unknown> = {};
  for (const [k, t] of Object.entries(spec)) {
    if (!(k in src)) continue;
    const v = src[k];
    if (t === "s") out[k] = typeof v === "string" ? v.trim().slice(0, 300) : "";
    else if (t === "n") { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 1e9) return `${k} must be a number.`; out[k] = n; }
    else if (t === "d") { if (v && !(typeof v === "string" && DAY.test(v))) return `${k} must be a date.`; out[k] = v || ""; }
    else if (t === "o") { if (v && typeof v === "object" && !Array.isArray(v)) out[k] = Object.fromEntries(Object.entries(v as Record<string, unknown>).slice(0, 40).map(([a, b]) => [a.slice(0, 40), String(b ?? "").slice(0, 300)])); }
    const allowed = ENUMS[`${kind}.${k}`];
    if (allowed && out[k] !== undefined && !allowed.includes(String(out[k]))) return `${k} is not one of: ${allowed.join(", ")}.`;
  }
  return out;
}

/* Seed on first use. When SALES_SEED_VERSION goes up, the old sales_* data is first copied to
 * sales_bak_v<old>_<kind>, then the new seed replaces it (2026-12-17 v2: realistic $25k/month, 35 clients). */
async function ensureSeed(db: Db) {
  const meta = db.collection("sales_meta");
  const cur = (await meta.findOne({ _id: "seed" as unknown as never })) as { version?: number } | null;
  const have = await db.collection(SALES_COLLECTIONS.clients).estimatedDocumentCount();
  if (have && (cur?.version || 1) >= SALES_SEED_VERSION) return;
  try {
    await meta.insertOne({ _id: `lock-v${SALES_SEED_VERSION}` as unknown as never, at: new Date() });
  } catch {
    // another request is (re)seeding: wait for it briefly
    for (let i = 0; i < 30; i++) {
      const m = (await meta.findOne({ _id: "seed" as unknown as never })) as { version?: number } | null;
      if ((m?.version || 0) >= SALES_SEED_VERSION && (await db.collection(SALES_COLLECTIONS.clients).estimatedDocumentCount())) return;
      await new Promise((r) => setTimeout(r, 300));
    }
    return;
  }
  if (have) {
    const old = cur?.version || 1;
    for (const [kind, coll] of Object.entries(SALES_COLLECTIONS)) {
      const docs = await db.collection(coll).find({}).toArray();
      const bak = db.collection(`sales_bak_v${old}_${kind}`);
      await bak.deleteMany({});
      if (docs.length) await bak.insertMany(docs);
    }
  }
  const data = seedSales();
  for (const [kind, coll] of Object.entries(SALES_COLLECTIONS)) {
    const docs = data[kind as SalesKind] as Record<string, unknown>[];
    await db.collection(coll).deleteMany({});
    if (docs.length) await db.collection(coll).insertMany(docs.map((d) => ({ ...d })));
  }
  await db.collection(SALES_COLLECTIONS.clients).createIndex({ code: 1 }).catch(() => {});
  await meta.updateOne({ _id: "seed" as unknown as never }, { $set: { version: SALES_SEED_VERSION, at: new Date() } }, { upsert: true });
}

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeed(db);
    const out: Record<string, unknown> = { ok: true, today: todayPP(), team: SALES_TEAM };
    await Promise.all(Object.entries(SALES_COLLECTIONS).map(async ([kind, coll]) => {
      out[kind] = await db.collection(coll).find({}, { projection: { _id: 0 } }).limit(5000).toArray();
    }));
    return NextResponse.json(out);
  } catch (e) { return fail(e); }
}

async function nextNo(db: Db, kind: SalesKind) {
  const prefix = NUMBER_PREFIX[kind] || "REC";
  const yearly = !["customers", "products", "packages"].includes(kind);
  const head = yearly ? `${prefix}-${todayPP().slice(0, 4)}-` : `${prefix}-`;
  const rows = await db.collection(SALES_COLLECTIONS[kind]).find({ no: { $regex: `^${head}` } }, { projection: { no: 1 } }).toArray();
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.no).slice(head.length)) || 0), 0);
  return `${head}${String(max + 1).padStart(3, "0")}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const kind = body?.kind as SalesKind;
    if (!kind || !(kind in SALES_COLLECTIONS) || kind === "invoices" || kind === "clients" || kind === "templates") return bad("Unknown list.");
    const item = clean(kind, body?.item || {});
    if (typeof item === "string") return bad(item);
    const db = await getDb();
    await ensureSeed(db);
    const base: Record<string, unknown> = { ...item, no: await nextNo(db, kind), created_at: new Date().toISOString() };
    if (kind === "deals") base.timeline = { presentations: [], samples: [], items: [], invoices: [], payments: [], contracts: [], notes: [] };
    if (kind === "deals" && !base.stage) base.stage = "lead";
    if (kind === "requests" && !base.status) base.status = "new";
    if (kind === "meetings" && !base.status) base.status = "scheduled";
    if (kind === "followups" && !base.status) base.status = "pending";
    if (kind === "customers") { base.persons = []; base.bank = null; }
    if (kind === "packages") base.items = Array.isArray(body?.item?.items) ? body.item.items.filter((x: unknown) => typeof x === "string").slice(0, 20) : [];
    await db.collection(SALES_COLLECTIONS[kind]).insertOne({ ...base });
    return NextResponse.json({ ok: true, item: base });
  } catch (e) { return fail(e); }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const kind = body?.kind as SalesKind;
    const no = typeof body?.no === "string" ? body.no : "";
    if (!kind || !(kind in SALES_COLLECTIONS) || !no) return bad("Say which record to change.");
    const db = await getDb();
    const coll = db.collection(SALES_COLLECTIONS[kind]);
    const doc = await coll.findOne({ no });
    if (!doc) return bad("Record not found.", 404);

    if (kind === "invoices") {
      const pay = body?.pay;
      const amount = Number(pay?.amount);
      const date = typeof pay?.date === "string" && DAY.test(pay.date) ? pay.date : todayPP();
      const balance = Number(doc.balance) || 0;
      if (!Number.isFinite(amount) || amount <= 0 || amount > balance + 0.005) return bad(`Payment must be between 0 and the balance ${balance.toFixed(2)}.`);
      const paid = Math.round((Number(doc.paid || 0) + amount) * 100) / 100;
      const left = Math.round((Number(doc.amount) - paid) * 100) / 100;
      const status = left <= 0.005 ? "paid" : "partial";
      const p = { date, amount, method: String(pay?.method || "Bank transfer (TT)").slice(0, 60) };
      await coll.updateOne({ no }, { $set: { paid, balance: Math.max(0, left), status }, $push: { payments: p } as never });
      return NextResponse.json({ ok: true, item: { ...doc, _id: undefined, paid, balance: Math.max(0, left), status, payments: [...((doc.payments as unknown[]) || []), p] } });
    }

    if (kind === "deals" && body?.note && typeof body.note === "string") {
      const n = { date: todayPP(), text: body.note.trim().slice(0, 300) };
      await coll.updateOne({ no }, { $push: { "timeline.notes": n } as never });
    }
    const set = clean(kind, body?.set || {});
    if (typeof set === "string") return bad(set);
    if (Object.keys(set).length) await coll.updateOne({ no }, { $set: { ...set, updated_at: new Date().toISOString() } });
    const item = await coll.findOne({ no }, { projection: { _id: 0 } });
    return NextResponse.json({ ok: true, item });
  } catch (e) { return fail(e); }
}
