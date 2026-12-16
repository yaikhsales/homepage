/* /api/sales/force — Sales Force (5 stages) + Contracting & Subscriptions. Demo data (TEST FACTORY CO LTD) seeded
 * on first use from lib/sales-force.ts; when SF_SEED_VERSION goes up the old data is copied to sales_bak_sf_v<n>_*.
 *
 *   GET → { ok, today, team, stages, companies, meetings, invoices, contracts, institutional }
 *   POST  { kind:"companies", item }      → new prospect at stage 1 (first contact)
 *   POST  { kind:"meetings", item }       → schedule a presentation / demo meeting
 *   POST  { kind:"contracts"|"institutional", item }
 *   PATCH { kind:"companies", no, set }   → first_contact / nda / domain / owner fields
 *   PATCH { kind:"companies", no, advance:true } → move to the next stage (marks the current one complete)
 *   PATCH { kind:"meetings", no, set }    → date / time / place / status / notes
 *   PATCH { kind:"meetings", no, followup:{task,owner,due} } → add a follow-up
 *   PATCH { kind:"meetings", no, fno, fstatus:"open"|"complete" }
 *   PATCH { kind:"invoices", no, pay:{date,amount,method} } → Accounting records the payment → receipt
 *   PATCH { kind:"contracts"|"institutional", no, set }
 * Test domains are records only — no DNS is created.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { SALES_TEAM } from "@/lib/sales";
import {
  SF_COLLECTIONS, SF_SEED_VERSION, SF_STAGES, seedSalesForce, type SfKind, SF_SOURCES, DOMAIN_STATUSES, CONTRACT_TYPES, CONTRACT_STATUSES,
  NDA_STATUSES, INST_TYPES, INST_STATUSES, MEETING_KINDS,
} from "@/lib/sales-force";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
type Db = Awaited<ReturnType<typeof getDb>>;
const str = (v: unknown, n = 300) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) ? v : "");
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e9 ? n : 0; };
const oneOf = (v: unknown, list: readonly string[], d: string) => (list.includes(String(v)) ? String(v) : d);

async function ensureSeed(db: Db) {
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

export async function GET() {
  try {
    const db = await getDb();
    await ensureSeed(db);
    const out: Record<string, unknown> = { ok: true, today: todayPP(), team: SALES_TEAM, stages: SF_STAGES };
    for (const [kind, coll] of Object.entries(SF_COLLECTIONS)) {
      out[kind] = await db.collection(coll).find({}, { projection: { _id: 0, "audio.key": 0 } }).toArray();
    }
    return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return fail(e);
  }
}

async function nextNo(db: Db, kind: SfKind, prefix: string, withYear: boolean) {
  const year = todayPP().slice(0, 4);
  const base = withYear ? `${prefix}-${year}-` : `${prefix}-`;
  const last = await db.collection(SF_COLLECTIONS[kind]).find({ [kind === "companies" ? "code" : "no"]: { $regex: `^${base}` } }).sort({ [kind === "companies" ? "code" : "no"]: -1 }).limit(1).toArray();
  const n = last.length ? Number(String(last[0][kind === "companies" ? "code" : "no"]).slice(base.length)) + 1 : 1;
  return `${base}${String(n).padStart(3, "0")}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const kind = body?.kind as SfKind;
    const it = (body?.item || {}) as Record<string, unknown>;
    const db = await getDb();
    await ensureSeed(db);
    const today = todayPP();
    let doc: Record<string, unknown>;
    if (kind === "companies") {
      const name = str(it.name, 120);
      if (!name) return bad("Company name is required.");
      const sub = (str(it.sub, 40) || name.toLowerCase().replace(/(co\.?|ltd\.?|limited|company|group|,|\.)/g, "")).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
      const src = oneOf(it.source_kind, SF_SOURCES, "direct");
      const referrer = src === "referral" ? str(it.referrer, 20) || null : null;
      const ref = referrer ? await db.collection(SF_COLLECTIONS.companies).findOne({ code: referrer }) : null;
      doc = {
        code: await nextNo(db, "companies", "SF", false), name, industry: str(it.industry, 80), city: str(it.city, 60), country: "Cambodia", workers: num(it.workers),
        owner: str(it.owner, 60), stage: "contact", created: day(it.date) || today,
        contact: { name: str(it.person, 80), role: str(it.role, 60), phone: str(it.phone, 40), email: str(it.email, 80) },
        source: { kind: src, detail: src === "referral" ? (ref ? `Referred by ${ref.name}` : "Referral") : str(it.source_detail, 120), referrer },
        first_contact: { date: day(it.date) || today, channel: str(it.channel, 40), person: str(it.person, 80), owner: str(it.owner, 60), notes: str(it.notes, 600), next_step: str(it.next_step, 200) },
        nda: { status: "none", date: null }, domain: null, plan: null, sub_hint: sub,
        stage_done: { contact: false, presentation: false, demo: false, test: false, billing: false },
      };
    } else if (kind === "meetings") {
      const company = str(it.company, 20);
      if (!(await db.collection(SF_COLLECTIONS.companies).findOne({ code: company }))) return bad("Pick a company.");
      doc = {
        no: await nextNo(db, "meetings", "SFM", true), company, kind: oneOf(it.kind, MEETING_KINDS, "presentation"), demo: true,
        date: day(it.date) || today, time: str(it.time, 10) || "10:00", duration_h: num(it.duration_h) || 1, place: str(it.place, 120), online: !!it.online,
        attendees: str(it.attendees, 300).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12), status: "scheduled",
        transcript: null, notes: "", followups: [], audio: null, ai: null,
      };
    } else if (kind === "contracts") {
      const company = str(it.company, 20);
      const co = await db.collection(SF_COLLECTIONS.companies).findOne({ code: company });
      if (!co) return bad("Pick a company.");
      const type = oneOf(it.type, CONTRACT_TYPES, "direct");
      doc = {
        no: await nextNo(db, "contracts", "CT", true), company, type, nda: co.nda || { status: "none", date: null }, sent: null, signed: null,
        start: day(it.start) || null, end: day(it.end) || null, fee_mo: num(it.fee_mo), value: num(it.value), setup_fee: num(it.setup_fee),
        payment_terms: str(it.payment_terms, 40) || "Net 30", status: "draft", doc: null, notes: str(it.notes, 600), sub_clients: [],
      };
    } else if (kind === "institutional") {
      const party = str(it.party, 120);
      if (!party) return bad("Party is required.");
      doc = {
        no: await nextNo(db, "institutional", "INS", false), party, type: oneOf(it.type, INST_TYPES, "MOU"), signed: day(it.signed) || null,
        expiry: day(it.expiry) || null, renewal_due: day(it.renewal_due) || null, owner: str(it.owner, 60), status: "draft", value: str(it.value, 80), notes: str(it.notes, 600),
      };
    } else return bad("This list cannot be added to here.");
    await db.collection(SF_COLLECTIONS[kind]).insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const kind = body?.kind as SfKind;
    const no = str(body?.no, 30);
    if (!kind || !SF_COLLECTIONS[kind] || !no) return bad("Bad request.");
    const db = await getDb();
    const col = db.collection(SF_COLLECTIONS[kind]);
    const key = kind === "companies" ? "code" : "no";
    const cur = await col.findOne({ [key]: no });
    if (!cur) return bad("Not found.", 404);
    const today = todayPP();
    const set: Record<string, unknown> = {};
    const s = (body?.set || {}) as Record<string, unknown>;

    if (kind === "companies") {
      if (body.advance) {
        const i = SF_STAGES.indexOf(cur.stage);
        if (i < 0 || i >= SF_STAGES.length - 1) return bad("Already at the last stage.");
        set.stage = SF_STAGES[i + 1];
        set[`stage_done.${SF_STAGES[i]}`] = true;
        if (SF_STAGES[i + 1] === "test" && !cur.domain) {
          const sub = String(cur.sub_hint || cur.name).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
          set.domain = { sub, domain: `${sub}.yaikh.com`, requested: today, issued: null, status: "requested", test_from: null, test_to: null, users_invited: 0, notes: [] };
        }
      }
      if (s.owner !== undefined) set.owner = str(s.owner, 60);
      if (s.first_contact && typeof s.first_contact === "object") {
        const f = s.first_contact as Record<string, unknown>;
        for (const k of ["channel", "person", "owner", "notes", "next_step"]) if (f[k] !== undefined) set[`first_contact.${k}`] = str(f[k], 600);
        if (f.date !== undefined && day(f.date)) set["first_contact.date"] = day(f.date);
      }
      if (s.nda_status !== undefined) {
        set.nda = { status: oneOf(s.nda_status, NDA_STATUSES, "none"), date: s.nda_status === "none" ? null : day(s.nda_date) || today };
        await db.collection(SF_COLLECTIONS.contracts).updateMany({ company: no }, { $set: { nda: set.nda } });
      }
      if (s.domain && typeof s.domain === "object" && cur.domain) {
        const d = s.domain as Record<string, unknown>;
        if (d.status !== undefined) {
          const st = oneOf(d.status, DOMAIN_STATUSES, cur.domain.status);
          set["domain.status"] = st;
          if (st === "issued" && !cur.domain.issued) { set["domain.issued"] = today; set["domain.test_from"] = today; set["domain.test_to"] = new Date(Date.parse(`${today}T00:00:00Z`) + 30 * 864e5).toISOString().slice(0, 10); }
        }
        if (d.users_invited !== undefined) set["domain.users_invited"] = num(d.users_invited);
        if (d.test_to !== undefined && day(d.test_to)) set["domain.test_to"] = day(d.test_to);
        if (d.note) await col.updateOne({ code: no }, { $push: { "domain.notes": str(d.note, 400) } as never });
      }
    } else if (kind === "meetings") {
      for (const k of ["time", "place", "notes"]) if (s[k] !== undefined) set[k] = str(s[k], 1000);
      if (s.date !== undefined && day(s.date)) set.date = day(s.date);
      if (s.status !== undefined) set.status = oneOf(s.status, ["scheduled", "done", "cancelled"], cur.status);
      if (body.followup) {
        const f = body.followup as Record<string, unknown>;
        if (!str(f.task)) return bad("Write the follow-up task.");
        const all = (await col.find({}, { projection: { followups: 1 } }).toArray()).flatMap((m) => m.followups || []);
        const max = all.reduce((a: number, x: { no?: string }) => Math.max(a, Number(String(x.no || "").split("-").pop()) || 0), 0);
        await col.updateOne({ no }, { $push: { followups: { no: `SFF-${today.slice(0, 4)}-${String(max + 1).padStart(3, "0")}`, task: str(f.task), owner: str(f.owner, 60), due: day(f.due) || today, status: "open", done_on: null } } as never });
      }
      if (body.fno) {
        const st = oneOf(body.fstatus, ["open", "complete"], "complete");
        await col.updateOne({ no, "followups.no": str(body.fno, 30) }, { $set: { "followups.$.status": st, "followups.$.done_on": st === "complete" ? today : null } });
      }
    } else if (kind === "invoices") {
      if (body.pay) {
        if (cur.status === "paid") return bad("This invoice is already paid.");
        const p = body.pay as Record<string, unknown>;
        const last = await col.find({ "receipt.no": { $regex: `^RC-${today.slice(0, 4)}-` } }).sort({ "receipt.no": -1 }).limit(1).toArray();
        const n = last.length ? Number(String(last[0].receipt.no).split("-").pop()) + 1 : 1;
        set.status = "paid";
        set.receipt = { no: `RC-${today.slice(0, 4)}-${String(n).padStart(4, "0")}`, date: day(p.date) || today, amount: num(p.amount) || cur.amount, method: str(p.method, 60) || "Bank transfer", by: "Accounting (IEWS)" };
        await db.collection(SF_COLLECTIONS.companies).updateOne({ code: cur.company }, { $set: { "stage_done.billing": true } });
      } else return bad("Invoices come from IEWS; only a payment can be recorded here.");
    } else if (kind === "contracts") {
      if (s.status !== undefined) {
        const st = oneOf(s.status, CONTRACT_STATUSES, cur.status);
        set.status = st;
        if (st === "sent" && !cur.sent) set.sent = today;
        if (st === "signed" && !cur.signed) set.signed = today;
      }
      for (const k of ["start", "end"]) if (s[k] !== undefined && day(s[k])) set[k] = day(s[k]);
      for (const k of ["fee_mo", "value"]) if (s[k] !== undefined) set[k] = num(s[k]);
      if (s.notes !== undefined) set.notes = str(s.notes, 600);
    } else if (kind === "institutional") {
      if (s.status !== undefined) set.status = oneOf(s.status, INST_STATUSES, cur.status);
      for (const k of ["signed", "expiry", "renewal_due"]) if (s[k] !== undefined && day(s[k])) set[k] = day(s[k]);
      for (const k of ["owner", "notes", "value"]) if (s[k] !== undefined) set[k] = str(s[k], 600);
    }
    if (Object.keys(set).length) await col.updateOne({ [key]: no }, { $set: set });
    const item = await col.findOne({ [key]: no }, { projection: { _id: 0, "audio.key": 0 } });
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return fail(e);
  }
}
