/* /api/hr-compliance-hub — YHR › HR Compliance Hub (Gamini 2026-12-23). PROTOTYPE, demo factory TEST FACTORY CO LTD.
 *
 *   GET                         → { ok, today, items, seed_version }   every record (legal docs, deadlines, expiry rows)
 *   POST { kind, ...fields }    → { ok, item }                         new record
 *   POST { action: "reset" }    → { ok, items, backup }                copies every record to hr_compliance_hub_backups,
 *                                                                       removes uploaded files, puts the sample data back
 *   PATCH { id, ...fields }     → { ok, item }                         edit a record
 *   DELETE ?id=                 → { ok }                               remove a record (and its uploaded file)
 *
 * Kinds:
 *   doc      — legal document: title, number, date, system (FWCMS · LACMS · SICMS · Internal · Other), file_id?, file_name?, note?
 *   deadline — title, system, due, owner?, note?, done
 *   expiry   — employee_name, employee_no?, doc_type (passport · visa · work_permit · contract), doc_ref?, expiry
 *
 * SAMPLE DATA ONLY: every seeded row has sample: true, fake people, generic titles ("Sample …") and numbers
 * SAMPLE-001…; no real law, Prakas number or official deadline. Dates are relative to the seed day.
 * Mongo collection `hr_compliance_hub` (new). Files: /api/hr-compliance-hub/file (GridFS bucket hr_compliance_files).
 * Demo: open to everyone, like the other YHR demo APIs. A real system needs login, roles and an audit log —
 * see docs/hr-compliance-hub-dev-notes.md.
 */
import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COL = "hr_compliance_hub";
const BACKUPS = "hr_compliance_hub_backups";
const BUCKET = "hr_compliance_files";
const SEED_VERSION = 1;
const KINDS = ["doc", "deadline", "expiry"] as const;
const SYSTEMS = ["FWCMS", "LACMS", "SICMS", "Internal", "Other"];
const DOC_TYPES = ["passport", "visa", "work_permit", "contract"];
type Kind = (typeof KINDS)[number];
type Rec = Record<string, unknown> & { id: string; kind: Kind };

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
/** Today in Phnom Penh (UTC+7). */
const todayPP = () => ymd(new Date(Date.now() + 7 * 3600_000));
const addDays = (day: string, n: number) => ymd(new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5));
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const noStore = { "Cache-Control": "no-store" };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: noStore });
const fail = () => bad("The records are unavailable right now. Try again.", 503);
const newId = (kind: string) => `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function seed(today: string): Rec[] {
  const d = (n: number) => addDays(today, n);
  const docs = [
    { title: "Sample internal policy – leave", number: "SAMPLE-001", date: d(-120), system: "Internal" },
    { title: "Sample notice – staff meeting", number: "SAMPLE-002", date: d(-30), system: "Internal" },
    { title: "Sample foreign staff list (template)", number: "SAMPLE-003", date: d(-60), system: "FWCMS" },
    { title: "Sample work permit receipt (template)", number: "SAMPLE-004", date: d(-14), system: "FWCMS" },
    { title: "Sample labour services submission (template)", number: "SAMPLE-005", date: d(-45), system: "LACMS" },
    { title: "Sample self-declaration checklist (template)", number: "SAMPLE-006", date: d(-20), system: "SICMS" },
    { title: "Sample employment contract (template)", number: "SAMPLE-007", date: d(-200), system: "Internal" },
    { title: "Sample letter from a ministry office (placeholder)", number: "SAMPLE-008", date: d(-7), system: "Other" },
  ].map((x, i) => ({ id: `doc-s${i + 1}`, kind: "doc" as Kind, ...x, sample: true }));
  const deadlines = [
    { title: "Sample: update the foreign staff list", system: "FWCMS", due: d(-4), owner: "HR officer (sample)" },
    { title: "Sample: send work permit renewal batch", system: "FWCMS", due: d(9), owner: "HR officer (sample)" },
    { title: "Sample: review staff movement in LACMS", system: "LACMS", due: d(17), owner: "HR assistant (sample)" },
    { title: "Sample: prepare self-declaration answers", system: "SICMS", due: d(26), owner: "Compliance lead (sample)" },
    { title: "Sample: internal policy review", system: "Internal", due: d(44), owner: "HR manager (sample)" },
    { title: "Sample: contract renewals check", system: "Internal", due: d(73), owner: "HR officer (sample)" },
    { title: "Sample: training record update", system: "Internal", due: d(-12), owner: "HR assistant (sample)", done: true },
  ].map((x, i) => ({ id: `deadline-s${i + 1}`, kind: "deadline" as Kind, note: "", done: false, ...x, sample: true }));
  const expiries = [
    ["Chen Wei (sample)", "SAMPLE-E01", "passport", -6],
    ["Nguyen Thi Lan (sample)", "SAMPLE-E02", "visa", 12],
    ["Rahul Mehta (sample)", "SAMPLE-E03", "work_permit", 24],
    ["Sok Dara (sample)", "SAMPLE-E04", "contract", 41],
    ["Li Na (sample)", "SAMPLE-E05", "visa", 55],
    ["Kim Bora (sample)", "SAMPLE-E06", "contract", 68],
    ["Tran Van Minh (sample)", "SAMPLE-E07", "passport", 84],
    ["Maria Santos (sample)", "SAMPLE-E08", "work_permit", 130],
    ["Chea Sreypov (sample)", "SAMPLE-E09", "contract", 200],
    ["Wang Jun (sample)", "SAMPLE-E10", "work_permit", -20],
    ["Ahmad Faiz (sample)", "SAMPLE-E11", "visa", 88],
    ["Ly Kanha (sample)", "SAMPLE-E12", "contract", 29],
  ].map(([name, no, type, days], i) => ({
    id: `expiry-s${i + 1}`, kind: "expiry" as Kind, employee_name: name, employee_no: no, doc_type: type,
    doc_ref: `SAMPLE-****${String(1000 + i * 37).slice(-4)}`, expiry: d(Number(days)), sample: true,
  }));
  return [...docs, ...deadlines, ...expiries];
}

async function ensureSeed() {
  const db = await getDb();
  const col = db.collection(COL);
  const meta = await col.findOne({ id: "__meta" });
  if (!meta) {
    const today = todayPP();
    await col.insertMany(seed(today).map((r) => ({ ...r, seeded_on: today })));
    await col.updateOne({ id: "__meta" }, { $set: { id: "__meta", seed_version: SEED_VERSION, seeded_on: today } }, { upsert: true });
  }
  return { db, col };
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Clean the editable fields of one kind. Returns an error string when a required field is missing or wrong. */
function clean(kind: Kind, b: Record<string, unknown>, partial: boolean): { fields?: Record<string, unknown>; error?: string } {
  const f: Record<string, unknown> = {};
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  if (kind === "doc") {
    if (!partial || has("title")) { f.title = str(b.title); if (!f.title) return { error: "Enter the document title." }; }
    if (!partial || has("number")) f.number = str(b.number, 80);
    if (!partial || has("date")) { f.date = str(b.date, 10); if (!DAY.test(String(f.date))) return { error: "Pick the document date." }; }
    if (!partial || has("system")) { f.system = str(b.system, 20); if (!SYSTEMS.includes(String(f.system))) return { error: "Pick the system." }; }
    if (has("file_id")) { const id = str(b.file_id, 40); if (id && !ObjectId.isValid(id)) return { error: "The file is not valid." }; f.file_id = id || null; }
    if (has("file_name")) f.file_name = str(b.file_name, 160);
    if (has("note")) f.note = str(b.note, 500);
  } else if (kind === "deadline") {
    if (!partial || has("title")) { f.title = str(b.title); if (!f.title) return { error: "Enter what is due." }; }
    if (!partial || has("system")) { f.system = str(b.system, 20) || "Internal"; if (!SYSTEMS.includes(String(f.system))) return { error: "Pick the system." }; }
    if (!partial || has("due")) { f.due = str(b.due, 10); if (!DAY.test(String(f.due))) return { error: "Pick the due date." }; }
    if (!partial || has("owner")) f.owner = str(b.owner, 120);
    if (!partial || has("note")) f.note = str(b.note, 500);
    if (!partial || has("done")) f.done = b.done === true;
  } else {
    if (!partial || has("employee_name")) { f.employee_name = str(b.employee_name, 120); if (!f.employee_name) return { error: "Enter the employee name." }; }
    if (!partial || has("employee_no")) f.employee_no = str(b.employee_no, 40);
    if (!partial || has("doc_type")) { f.doc_type = str(b.doc_type, 20); if (!DOC_TYPES.includes(String(f.doc_type))) return { error: "Pick the document type." }; }
    if (!partial || has("doc_ref")) f.doc_ref = str(b.doc_ref, 60);
    if (!partial || has("expiry")) { f.expiry = str(b.expiry, 10); if (!DAY.test(String(f.expiry))) return { error: "Pick the expiry date." }; }
  }
  return { fields: f };
}

const strip = (r: Record<string, unknown>) => { const { _id, seeded_on, ...rest } = r; void _id; void seeded_on; return rest; };

export async function GET() {
  try {
    const { col } = await ensureSeed();
    const items = (await col.find({ id: { $ne: "__meta" } }).toArray()).map(strip);
    return NextResponse.json({ ok: true, today: todayPP(), seed_version: SEED_VERSION, items }, { headers: noStore });
  } catch { return fail(); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Send the details as JSON."); }
  try {
    const { db, col } = await ensureSeed();
    if (b.action === "reset") {
      const all = await col.find({ id: { $ne: "__meta" } }).toArray();
      const at = new Date();
      if (all.length) await db.collection(BACKUPS).insertOne({ at, count: all.length, items: all.map(strip) });
      const bucket = new GridFSBucket(db, { bucketName: BUCKET });
      for (const r of all) {
        const fid = String(r.file_id || "");
        if (fid && ObjectId.isValid(fid)) await bucket.delete(new ObjectId(fid)).catch(() => {});
      }
      await col.deleteMany({});
      const today = todayPP();
      await col.insertMany(seed(today).map((r) => ({ ...r, seeded_on: today })));
      await col.updateOne({ id: "__meta" }, { $set: { id: "__meta", seed_version: SEED_VERSION, seeded_on: today } }, { upsert: true });
      const items = (await col.find({ id: { $ne: "__meta" } }).toArray()).map(strip);
      return NextResponse.json({ ok: true, items, backup: { at, count: all.length } }, { headers: noStore });
    }
    const kind = String(b.kind || "") as Kind;
    if (!KINDS.includes(kind)) return bad("Unknown record type.");
    const { fields, error } = clean(kind, b, false);
    if (error) return bad(error);
    const item = { id: newId(kind), kind, ...fields, sample: false, created_at: new Date().toISOString() };
    await col.insertOne({ ...item });
    return NextResponse.json({ ok: true, item }, { status: 201, headers: noStore });
  } catch { return fail(); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Send the details as JSON."); }
  const id = str(b.id, 80);
  if (!id || id === "__meta") return bad("Record not found.", 404);
  try {
    const { col } = await ensureSeed();
    const cur = await col.findOne({ id });
    if (!cur) return bad("Record not found.", 404);
    const { fields, error } = clean(cur.kind as Kind, b, true);
    if (error) return bad(error);
    await col.updateOne({ id }, { $set: { ...fields, updated_at: new Date().toISOString() } });
    const item = strip((await col.findOne({ id })) as Record<string, unknown>);
    return NextResponse.json({ ok: true, item }, { headers: noStore });
  } catch { return fail(); }
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id || id === "__meta") return bad("Record not found.", 404);
  try {
    const { db, col } = await ensureSeed();
    const cur = await col.findOne({ id });
    if (!cur) return NextResponse.json({ ok: true }, { headers: noStore });
    const fid = String(cur.file_id || "");
    if (fid && ObjectId.isValid(fid)) await new GridFSBucket(db, { bucketName: BUCKET }).delete(new ObjectId(fid)).catch(() => {});
    await col.deleteOne({ id });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch { return fail(); }
}
