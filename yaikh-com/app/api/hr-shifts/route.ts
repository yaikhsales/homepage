/* /api/hr-shifts — HR Settings → Shifts (demo copy of Yai Cloud's Shifts).
 *
 *   GET                                   → { ok, items }
 *   POST { standard: true }               → add the 3 standard shifts (skips ones already there)
 *   POST { names, start, end, ... }       → new shift
 *   PATCH { id, ...fields }               → edit a shift
 *   DELETE ?id=                           → remove a shift
 *
 * Shift: { id, en, km, zh, start "HH:MM", end "HH:MM", night, breaks [{from,to}] ≤4,
 *          days ["mon".."sun"], departments [section], people [EMP no] }
 * Rule: one shift per department and per person — giving a shift moves them
 * off any other shift (enforced here). A person's own shift beats their
 * department's (applied by the reader). Mongo collection `hr_shifts`.
 * Demo: open to everyone; on Yai Cloud only the unit admin / HR Settings holders.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const MON_SAT = DAYS.slice(0, 6);
const STANDARD = [
  { id: "day", en: "Day shift", km: "វេនថ្ងៃ", zh: "白班", start: "07:00", end: "16:00", night: false, breaks: [{ from: "11:00", to: "12:00" }] },
  { id: "office", en: "Office hours", km: "ម៉ោងការិយាល័យ", zh: "办公时间", start: "08:00", end: "17:00", night: false, breaks: [{ from: "12:00", to: "13:00" }] },
  { id: "night", en: "Night shift", km: "វេនយប់", zh: "夜班", start: "19:00", end: "04:00", night: true, breaks: [{ from: "23:00", to: "00:00" }] },
];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().slice(0, 60)))].slice(0, max) : [];

type Shift = { id: string; en: string; km: string; zh: string; start: string; end: string; night: boolean; breaks: { from: string; to: string }[]; days: string[]; departments: string[]; people: string[] };

/** Clean a body into shift fields; returns an error string when invalid. */
function clean(b: Record<string, unknown>, partial: boolean): Partial<Shift> | string {
  const out: Partial<Shift> = {};
  for (const k of ["en", "km", "zh"] as const) if (!partial || k in b) out[k] = str(b[k], k === "en" ? 60 : 80);
  if (!partial && !out.en) return "Give the shift a name.";
  for (const k of ["start", "end"] as const)
    if (!partial || k in b) {
      const v = str(b[k], 5);
      if (!HHMM.test(v)) return "Times must be HH:MM.";
      out[k] = v;
    }
  if (!partial || "night" in b) out.night = b.night === true;
  if (!partial || "breaks" in b) {
    const br = Array.isArray(b.breaks) ? b.breaks.slice(0, 4) : [];
    const ok = br.every((x) => x && HHMM.test(String((x as Record<string, unknown>).from)) && HHMM.test(String((x as Record<string, unknown>).to)));
    if (!ok) return "Break times must be HH:MM.";
    out.breaks = br.map((x) => ({ from: String((x as Record<string, unknown>).from), to: String((x as Record<string, unknown>).to) }));
  }
  if (!partial || "days" in b) out.days = DAYS.filter((d) => list(b.days, 7).includes(d));
  if (!partial || "departments" in b) out.departments = list(b.departments, 60);
  if (!partial || "people" in b) out.people = list(b.people, 2000);
  return out;
}

async function col() {
  return (await getDb()).collection<Shift & { createdAt?: Date; updatedAt?: Date }>("hr_shifts");
}

/** One shift per department / person: take them off every other shift. */
async function moveOff(c: Awaited<ReturnType<typeof col>>, id: string, s: Partial<Shift>) {
  const pull: Record<string, unknown> = {};
  if (s.departments?.length) pull.departments = { $in: s.departments };
  if (s.people?.length) pull.people = { $in: s.people };
  if (Object.keys(pull).length) await c.updateMany({ id: { $ne: id } }, { $pull: pull } as never);
}

const fail = (err: unknown) => NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });

export async function GET() {
  try {
    const items = await (await col()).find({}, { projection: { _id: 0 } }).sort({ start: 1, createdAt: 1 }).toArray();
    return NextResponse.json({ ok: true, items });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  try {
    const c = await col();
    const now = new Date();
    if (b.standard === true) {
      let added = 0;
      for (const s of STANDARD) {
        const r = await c.updateOne({ id: s.id }, { $setOnInsert: { ...s, days: MON_SAT, departments: [], people: [], createdAt: now, updatedAt: now } }, { upsert: true });
        added += r.upsertedCount;
      }
      return NextResponse.json({ ok: true, added });
    }
    const s = clean(b, false);
    if (typeof s === "string") return NextResponse.json({ ok: false, error: s }, { status: 400 });
    const id = `sh-${now.getTime().toString(36)}`;
    await moveOff(c, id, s);
    const doc = { ...(s as Shift), id, createdAt: now, updatedAt: now };
    await c.insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (err) { return fail(err); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  const id = str(b.id, 40);
  if (!id) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  const s = clean(b, true);
  if (typeof s === "string") return NextResponse.json({ ok: false, error: s }, { status: 400 });
  if ("en" in s && !s.en) return NextResponse.json({ ok: false, error: "Give the shift a name." }, { status: 400 });
  try {
    const c = await col();
    await moveOff(c, id, s);
    const r = await c.updateOne({ id }, { $set: { ...s, updatedAt: new Date() } });
    return NextResponse.json({ ok: r.matchedCount === 1 });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: Request) {
  const id = str(new URL(req.url).searchParams.get("id"), 40);
  if (!id) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  try {
    const r = await (await col()).deleteOne({ id });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (err) { return fail(err); }
}
