/* /api/qc-notes — comments pinned on tech-pack sheets (YQMS → QC File pad → Tech-pack).
 *
 *   GET    ?order=YAIAA46            → { items } newest first
 *   POST   { order, sheet, x, y, quote?, text, by?, role?, notify? }
 *          → saves the note (Mongo `qc_notes`); notify → a QA PA task (pa_tasks, pill
 *            "Tech-pack comments") so QC / merchandiser see it in the QA PA.
 *   DELETE ?id=…                     → removes a note (and its open task)
 * x / y are in A4 sheet pixels (794 × 1123), so markers stay on the same spot at any zoom.
 * Demo site (TEST FACTORY CO LTD, simulated factory): open like the other YQMS demo APIs.
 */
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NOTES = "qc_notes";
const ORDER = /^[A-Z]{2,6}\d{1,4}$/;
const SHEETS: Record<string, string> = { spec: "Specification Sheet", qty: "Order Colour & Size Qty", chart: "Measurement Chart", measure: "Measurement Spec" };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const view = (n: Record<string, unknown>) => ({ ...n, id: String(n._id), _id: undefined });

export async function GET(req: Request) {
  const order = new URL(req.url).searchParams.get("order") || "";
  if (!ORDER.test(order)) return bad("Bad order number.");
  try {
    const items = await (await getDb()).collection(NOTES).find({ order }).sort({ at: -1 }).limit(200).toArray();
    return NextResponse.json({ ok: true, items: items.map(view) });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const order = str(b.order, 20);
  const sheet = str(b.sheet, 20);
  const text = str(b.text, 600);
  if (!ORDER.test(order) || !SHEETS[sheet]) return bad("Bad order or sheet.");
  if (!text) return bad("Write the comment first.");
  const x = Math.max(0, Math.min(2000, Number(b.x) || 0));
  const y = Math.max(0, Math.min(4000, Number(b.y) || 0));
  const by = str(b.by, 60) || "QC inspector";
  const role = str(b.role, 40) || "QC";
  const notify = b.notify === true;
  try {
    const db = await getDb();
    const now = new Date();
    const doc: Record<string, unknown> = { order, sheet, sheet_name: SHEETS[sheet], x, y, quote: str(b.quote, 300) || null, text, by, role, notify, at: now, task_id: null };
    const r = await db.collection(NOTES).insertOne(doc);
    if (notify) {
      const t = await db.collection("pa_tasks").insertOne({
        pa: "qa", pill: "Tech-pack comments", item_id: `${order} · ${SHEETS[sheet]}`, origin_pa: "yqms",
        requester: by, summary: text.slice(0, 160), status: "pending", order, note_id: String(r.insertedId),
        to: "QC leader · Merchandiser", created_at: now, deadline: new Date(now.getTime() + 2 * 864e5),
      });
      doc.task_id = String(t.insertedId);
      await db.collection(NOTES).updateOne({ _id: r.insertedId }, { $set: { task_id: doc.task_id } });
    }
    return NextResponse.json({ ok: true, item: view({ ...doc, _id: r.insertedId }) });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!ObjectId.isValid(id)) return bad("Bad id.");
  try {
    const db = await getDb();
    const note = await db.collection(NOTES).findOne({ _id: new ObjectId(id) });
    await db.collection(NOTES).deleteOne({ _id: new ObjectId(id) });
    if (note?.task_id && ObjectId.isValid(String(note.task_id))) await db.collection("pa_tasks").deleteOne({ _id: new ObjectId(String(note.task_id)), status: "pending" });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
