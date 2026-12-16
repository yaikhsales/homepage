/* /api/hr-cctv — HR Settings → Assign CCTV cameras (demo copy of Yai Cloud's).
 * A register only — no video link yet.
 *
 *   GET                       → { ok, items } (4 fake demo cameras on first use)
 *   POST { name, ... }        → new camera
 *   PATCH { id, ...fields }   → edit
 *   DELETE ?id=               → remove
 *
 * Camera: { id, name, area, nvr, url (rtsp:// or https://, never user:pass@),
 *           purposes [attendance|safety|production|security], departments [section],
 *           status active|off }
 * Mongo collection `hr_cctv`. Demo: open to everyone.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PURPOSES = ["attendance", "safety", "production", "security"];
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().slice(0, 60)))].slice(0, max) : [];

/** rtsp:// or https:// only, and never with a user name or password in it. */
function checkStream(url: string): string | null {
  if (!url) return null;
  const m = /^(rtsp|https):\/\/([^/\s?#]+)([/?#][^\s]*)?$/i.exec(url);
  if (!m) return "Stream address must start with rtsp:// or https://.";
  if (m[2].includes("@")) return "Don't put a user name or password in the address.";
  return null;
}

type Camera = { id: string; name: string; area: string; nvr: string; url: string; purposes: string[]; departments: string[]; status: string };

const SEED: Camera[] = [
  { id: "cam-gate", name: "Main gate cam", area: "Main gate", nvr: "01", url: "rtsp://192.168.20.11:554/Streaming/Channels/101", purposes: ["attendance", "security"], departments: [], status: "active" },
  { id: "cam-line-3", name: "Sewing line 3 cam", area: "Sewing · Line-3", nvr: "05", url: "rtsp://192.168.20.15:554/Streaming/Channels/501", purposes: ["production", "safety"], departments: ["Sewing"], status: "active" },
  { id: "cam-warehouse", name: "Warehouse cam", area: "Warehouse", nvr: "07", url: "rtsp://192.168.20.17:554/Streaming/Channels/701", purposes: ["security"], departments: [], status: "active" },
  { id: "cam-canteen", name: "Canteen cam", area: "Canteen", nvr: "09", url: "rtsp://192.168.20.19:554/Streaming/Channels/901", purposes: ["safety"], departments: [], status: "active" },
];

function clean(b: Record<string, unknown>, partial: boolean): Partial<Camera> | string {
  const out: Partial<Camera> = {};
  if (!partial || "name" in b) { out.name = str(b.name, 60); if (!out.name) return "Give the camera a name."; }
  if (!partial || "area" in b) out.area = str(b.area, 80);
  if (!partial || "nvr" in b) out.nvr = str(b.nvr, 10);
  if (!partial || "url" in b) { out.url = str(b.url, 300); const e = checkStream(out.url); if (e) return e; }
  if (!partial || "purposes" in b) out.purposes = PURPOSES.filter((p) => list(b.purposes, 4).includes(p));
  if (!partial || "departments" in b) out.departments = list(b.departments, 60);
  if (!partial || "status" in b) out.status = b.status === "off" ? "off" : "active";
  return out;
}

async function col() {
  const c = (await getDb()).collection<Camera & { demo?: boolean; createdAt?: Date; updatedAt?: Date }>("hr_cctv");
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
    const doc = { ...(m as Camera), id: `cam-${now.getTime().toString(36)}`, createdAt: now, updatedAt: now };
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
