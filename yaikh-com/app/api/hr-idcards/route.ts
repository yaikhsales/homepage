/* /api/hr-idcards — YHR ID Card Hub (keys aligned with mac.tl; see lib/hr-perf.ts).
 *
 *   GET            → { ok, today, items, reasons, people: [{ no, name_en, name_kh, dept, line, title, hire_date, has_card }] }
 *   POST { employee_no | employee_nos[], reason: new|lost|damaged|update, note?, by }
 *        → IDC-YYYY-NNN per person, status requested (one open request per person)
 *   PATCH { no | nos[], action: "print"|"issue"|"cancel", by }
 *        requested → printed (HR prints) → issued (collected by the person); cancel any open one.
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { IDCARDS, CARD_REASONS, CARD_REASON_KEYS, EMP } from "@/lib/hr-perf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => bad(e instanceof Error ? e.message : String(e), 500);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const NO = /^IDC-\d{4}-\d{3,4}$/;

type Person = { no: string; name_en?: string; name_kh?: string; section?: string; line?: string | null; position?: string; hire_date?: string };
type Card = {
  no: string; employee_no: string; name_en?: string; name_kh?: string; dept: string; title?: string; line?: string | null; hire_date?: string;
  reason: string; note: string; status: string; copies: number;
  requested: { by: string; at: Date }; printed?: { by: string; at: Date }; issued?: { by: string; at: Date }; cancelled?: { by: string; at: Date };
  demo?: boolean; createdAt: Date; updatedAt: Date;
};

export async function GET() {
  try {
    const db = await getDb();
    const [items, people] = await Promise.all([
      db.collection<Card>(IDCARDS).find({}, { projection: { _id: 0 } }).sort({ no: -1 }).limit(3000).toArray(),
      db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, section: 1, line: 1, position: 1, hire_date: 1 } }).sort({ section: 1, line: 1, name_en: 1 }).toArray(),
    ]);
    const issued = new Set(items.filter((c) => c.status === "issued").map((c) => c.employee_no));
    return NextResponse.json({
      ok: true, today: todayPP(), items, reasons: CARD_REASONS,
      people: people.map((p) => ({ no: p.no, name_en: p.name_en, name_kh: p.name_kh, dept: p.section || "Other", line: p.line || "", title: p.position || "", hire_date: p.hire_date || "", has_card: issued.has(p.no) })),
    });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const nos = (Array.isArray(b.employee_nos) ? (b.employee_nos as unknown[]) : [b.employee_no]).map((x) => str(x, 40)).filter((x) => EMP.test(x));
  if (!nos.length || nos.length > 500) return bad("Pick a person.");
  const reason = CARD_REASON_KEYS.includes(String(b.reason)) ? String(b.reason) : "";
  if (!reason) return bad("Pick the reason: new / lost / damaged / update.");
  const by = str(b.by, 60) || "HR", note = str(b.note, 300);
  try {
    const db = await getDb();
    const col = db.collection<Card>(IDCARDS);
    const people = await db.collection<Person>("workforce_master").find({ no: { $in: nos } }, { projection: { _id: 0 } }).toArray();
    const open = new Set((await col.find({ employee_no: { $in: nos }, status: { $in: ["requested", "printed"] } }, { projection: { employee_no: 1 } }).toArray()).map((c) => c.employee_no));
    const pick = people.filter((p) => !open.has(p.no));
    if (!pick.length) return bad(nos.length === 1 ? "This person already has an open card request." : "Everyone picked already has an open request.", 409);
    const year = todayPP().slice(0, 4);
    const last = await col.find({ no: new RegExp(`^IDC-${year}-`) }).sort({ no: -1 }).limit(1).toArray();
    let seq = last[0] ? Number(last[0].no.split("-")[2]) : 0;
    const now = new Date();
    const docs: Card[] = pick.map((p) => ({
      no: `IDC-${year}-${String(++seq).padStart(3, "0")}`, employee_no: p.no, name_en: p.name_en, name_kh: p.name_kh,
      dept: p.section || "Other", title: p.position || "", line: p.line || "", hire_date: p.hire_date || "",
      reason, note, status: "requested", copies: 0, requested: { by, at: now },
      ...(b.demo === true ? { demo: true } : {}), createdAt: now, updatedAt: now,
    }));
    await col.insertMany(docs);
    return NextResponse.json({ ok: true, created: docs.map((d) => d.no), skipped: nos.length - docs.length });
  } catch (e) { return fail(e); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const nos = (Array.isArray(b.nos) ? (b.nos as unknown[]) : [b.no]).map((x) => str(x, 20)).filter((x) => NO.test(x));
  if (!nos.length || nos.length > 500) return bad("Bad record number.");
  const action = String(b.action || ""), by = str(b.by, 60) || "HR";
  const step: Record<string, { from: string[]; to: string; stamp: string }> = {
    print: { from: ["requested", "printed"], to: "printed", stamp: "printed" },
    issue: { from: ["printed"], to: "issued", stamp: "issued" },
    cancel: { from: ["requested", "printed"], to: "cancelled", stamp: "cancelled" },
  };
  const s = step[action];
  if (!s) return bad("Unknown action.");
  try {
    const db = await getDb();
    const now = new Date();
    const update: Record<string, unknown> = { $set: { status: s.to, [s.stamp]: { by, at: now }, updatedAt: now } };
    if (action === "print") update.$inc = { copies: 1 };
    const r = await db.collection<Card>(IDCARDS).updateMany({ no: { $in: nos }, status: { $in: s.from } }, update);
    if (!r.matchedCount) return bad(action === "issue" ? "Print the card before handing it over." : "Nothing to change.", 409);
    return NextResponse.json({ ok: true, changed: r.modifiedCount });
  } catch (e) { return fail(e); }
}
