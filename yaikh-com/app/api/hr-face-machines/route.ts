/* /api/hr-face-machines — HR Settings → Assign face scan machines (demo copy
 * of Yai Cloud's). A register only — the machines aren't linked yet.
 *
 *   GET                       → { ok, items } (4 fake demo machines on first use)
 *   POST { name, ... }        → new machine
 *   PATCH { id, ...fields }   → edit
 *   DELETE ?id=               → remove
 *
 * Machine: { id, name, place, sn, ip (IPv4), direction in|out|both,
 *            status active|off, departments [section], people [EMP no] }
 * Mongo collection `hr_face_machines`. Demo: open to everyone.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().slice(0, 60)))].slice(0, max) : [];
const IPV4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const DIRS = ["in", "out", "both"];

type Machine = { id: string; name: string; place: string; sn: string; ip: string; direction: string; status: string; departments: string[]; people: string[] };

const PRODUCTION = ["Sewing", "Cutting", "QC", "Production"];
const SEED: Machine[] = [
  { id: "fm-gate-1", name: "Main gate 1", place: "Main gate, left lane", sn: "TF-FS-2401", ip: "192.168.10.21", direction: "in", status: "active", departments: PRODUCTION, people: [] },
  { id: "fm-gate-2", name: "Main gate 2", place: "Main gate, right lane", sn: "TF-FS-2402", ip: "192.168.10.22", direction: "out", status: "active", departments: PRODUCTION, people: [] },
  { id: "fm-canteen", name: "Canteen", place: "Canteen entrance", sn: "TF-FS-2403", ip: "192.168.10.23", direction: "both", status: "active", departments: PRODUCTION, people: [] },
  { id: "fm-office", name: "Office", place: "Admin office door, 1st floor", sn: "TF-FS-2404", ip: "192.168.10.24", direction: "both", status: "active", departments: ["HR"], people: [] },
];

function clean(b: Record<string, unknown>, partial: boolean): Partial<Machine> | string {
  const out: Partial<Machine> = {};
  if (!partial || "name" in b) { out.name = str(b.name, 60); if (!out.name) return "Give the machine a name."; }
  if (!partial || "place" in b) out.place = str(b.place, 80);
  if (!partial || "sn" in b) out.sn = str(b.sn, 40);
  if (!partial || "ip" in b) { out.ip = str(b.ip, 15); if (out.ip && !IPV4.test(out.ip)) return "IP must look like 192.168.1.20."; }
  if (!partial || "direction" in b) out.direction = DIRS.includes(String(b.direction)) ? String(b.direction) : "both";
  if (!partial || "status" in b) out.status = b.status === "off" ? "off" : "active";
  if (!partial || "departments" in b) out.departments = list(b.departments, 60);
  if (!partial || "people" in b) out.people = list(b.people, 2000);
  return out;
}

async function col() {
  const c = (await getDb()).collection<Machine & { demo?: boolean; createdAt?: Date; updatedAt?: Date }>("hr_face_machines");
  if ((await c.estimatedDocumentCount()) === 0) {
    const now = new Date();
    await c.bulkWrite(SEED.map((m) => ({ updateOne: { filter: { id: m.id }, update: { $setOnInsert: { ...m, demo: true, createdAt: now, updatedAt: now } }, upsert: true } })));
  }
  return c;
}
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (err: unknown) => bad(err instanceof Error ? err.message : String(err), 500);

export async function GET() {
  try {
    const items = await (await col()).find({}, { projection: { _id: 0 } }).sort({ createdAt: 1, name: 1 }).toArray();
    return NextResponse.json({ ok: true, items });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const m = clean(b, false);
  if (typeof m === "string") return bad(m);
  try {
    const now = new Date();
    const doc = { ...(m as Machine), id: `fm-${now.getTime().toString(36)}`, createdAt: now, updatedAt: now };
    await (await col()).insertOne({ ...doc });
    return NextResponse.json({ ok: true, item: doc });
  } catch (err) { return fail(err); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const id = str(b.id, 40);
  if (!id) return bad("Bad request.");
  const m = clean(b, true);
  if (typeof m === "string") return bad(m);
  try {
    const r = await (await col()).updateOne({ id }, { $set: { ...m, updatedAt: new Date() } });
    return NextResponse.json({ ok: r.matchedCount === 1 });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: Request) {
  const id = str(new URL(req.url).searchParams.get("id"), 40);
  if (!id) return bad("Bad request.");
  try {
    const r = await (await col()).deleteOne({ id });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (err) { return fail(err); }
}
