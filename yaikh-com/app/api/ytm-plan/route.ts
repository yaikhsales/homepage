/* /api/ytm-plan — the YTM machine plan's decision board, saved per demo factory (Gamini 2026-12-23).
 *
 *   GET                                  → { ok, doc: { day, dec, prop, hist, sub } | null }
 *   PUT    { day, dec, prop, sub, hist }  → replaces the board state (hist: the newest 200 entries)
 *   DELETE                               → "Reset demo": the current doc is copied to ytm_plan_backups, then cleared
 *
 * dec / prop: { <machine sub>: { internal, borrow, rent, buy, at, by?, via? } } — decisions and the YTM PA's proposals.
 * hist: [{ at, who: "you" | "pa", via: "chat" | "board", k: [key, vars][] }] — the decision history.
 * sub: { at, pr, rr, moves, groups } — what "Submit all" raised from the chat (PR / RR ids, move orders).
 * Demo site (TEST FACTORY CO LTD, simulated factory, fake data only): open like the other demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COL = "ytm_plan";
const BACKUP = "ytm_plan_backups";
const ID = "TEST-FACTORY";
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SUB = /^[A-Z]{2,4}-[A-Z0-9]{1,6}$/;
const n = (v: unknown) => Math.max(0, Math.min(999, Math.round(Number(v) || 0)));

type Split = { internal: number; borrow: number; rent: number; buy: number; at: number; by?: string; via?: string };
function splits(v: unknown): Record<string, Split> {
  const out: Record<string, Split> = {};
  if (!v || typeof v !== "object") return out;
  Object.entries(v as Record<string, Record<string, unknown>>).slice(0, 60).forEach(([k, x]) => {
    if (!SUB.test(k) || !x || typeof x !== "object") return;
    out[k] = { internal: n(x.internal), borrow: n(x.borrow), rent: n(x.rent), buy: n(x.buy), at: Number(x.at) || Date.now() };
    if (typeof x.by === "string") out[k].by = x.by.slice(0, 20);
    if (typeof x.via === "string") out[k].via = x.via.slice(0, 10);
  });
  return out;
}
// history entries are small template records; keep them bounded and plain
function hist(v: unknown) {
  if (!Array.isArray(v)) return [];
  return v.slice(-200).filter((h) => h && typeof h === "object").map((h: Record<string, unknown>) => ({
    at: Number(h.at) || Date.now(),
    who: h.who === "pa" ? "pa" : "you",
    via: h.via === "board" ? "board" : "chat",
    k: JSON.parse(JSON.stringify(h.k ?? []).slice(0, 2000) || "[]"),
  }));
}

export async function GET() {
  try {
    const doc = await (await getDb()).collection(COL).findOne({ _id: ID as never });
    return NextResponse.json({ ok: true, doc: doc ? { day: doc.day, dec: doc.dec || {}, prop: doc.prop || {}, hist: doc.hist || [], sub: doc.sub || null, at: doc.at } : null });
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const day = typeof b.day === "string" && DAY.test(b.day) ? b.day : "";
  if (!day) return bad("Bad day.");
  let h;
  try { h = hist(b.hist); } catch { return bad("Bad history."); }
  const sub = b.sub && typeof b.sub === "object" ? JSON.parse(JSON.stringify(b.sub).slice(0, 4000)) : null;
  try {
    await (await getDb()).collection(COL).updateOne(
      { _id: ID as never },
      { $set: { day, dec: splits(b.dec), prop: splits(b.prop), hist: h, sub, at: new Date() } },
      { upsert: true },
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE() {
  try {
    const db = await getDb();
    const doc = await db.collection(COL).findOne({ _id: ID as never });
    if (doc) { const { _id, ...rest } = doc; await db.collection(BACKUP).insertOne({ ...rest, factory: String(_id), backed_up_at: new Date() }); }
    await db.collection(COL).deleteOne({ _id: ID as never });
    return NextResponse.json({ ok: true, backedUp: !!doc });
  } catch (e) {
    return fail(e);
  }
}
