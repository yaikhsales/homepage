/* /api/induction/doc — files on the Onboarding form (Documents checklist, photo, signature).
 *
 *   POST multipart { no: IND-…, doc: <DOC_KEYS>, file (PDF / JPG / PNG ≤ 10 MB) }
 *        → site file store induction/<no>/<doc>-<uuid>.<ext>; sets documents.<doc> on the record
 *   GET  ?no=…&doc=…  → the file (signed-in staff; demo records open)
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { getDb } from "@/lib/mongo";
import { r2Configured, r2Get, r2Put } from "@/lib/r2";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { MIME, sniff } from "@/lib/join-server";
import { DOC_KEYS, INDUCTIONS } from "@/lib/induction";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IND = /^IND-\d{4}-\d{3,5}$/;
const MAX = 10 * 1024 * 1024;
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  let form: FormData;
  try { form = await req.formData(); } catch { return bad("Bad upload."); }
  const no = String(form.get("no") || "");
  const doc = String(form.get("doc") || "");
  const file = form.get("file");
  if (!IND.test(no) || !(DOC_KEYS as readonly string[]).includes(doc) || !(file instanceof Blob)) return bad("Bad upload.");
  if (file.size > MAX) return bad("File is over 10 MB.", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(new Uint8Array(buf.subarray(0, 8)));
  const ok = doc === "photo" || doc === "signature" ? ["jpg", "png"] : ["pdf", "jpg", "png"];
  if (!type || !ok.includes(type)) return bad(doc === "photo" || doc === "signature" ? "Please choose a JPG or PNG." : "Please choose a PDF, JPG or PNG.", 415);
  if (!r2Configured()) return bad("File storage is not available right now.", 503);
  const db = await getDb();
  const col = db.collection(INDUCTIONS);
  if (!(await col.findOne({ no }, { projection: { _id: 1 } }))) return bad("Save the form first.", 404);
  const key = `induction/${no}/${doc}-${randomUUID()}.${type}`;
  await r2Put(key, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, MIME[type]);
  const meta = { key, type: MIME[type], size: buf.length, name: String((file as File).name || doc).replace(/[^\w.\- ]+/g, "_").slice(0, 80), at: new Date() };
  await col.updateOne({ no }, { $set: { [`documents.${doc}`]: meta, updatedAt: new Date() } });
  return NextResponse.json({ ok: true, doc, file: { ...meta, key: undefined } });
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const no = sp.get("no") || "";
  const doc = sp.get("doc") || "";
  if (!IND.test(no) || !(DOC_KEYS as readonly string[]).includes(doc)) return bad("Not found.", 404);
  const d = await (await getDb()).collection(INDUCTIONS).findOne({ no }, { projection: { documents: 1, demo: 1 } });
  const meta = d?.documents?.[doc];
  if (!meta?.key) return bad("Not found.", 404);
  const staff = verifySession(cookies().get(COOKIE_NAME)?.value);
  if (!staff && !d?.demo) return bad("Sign in to open onboarding documents.", 401);
  const r = await r2Get(meta.key);
  if (!r.ok) return bad("Not found.", 404);
  return new NextResponse(r.body, { headers: { "Content-Type": meta.type, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff", "Content-Disposition": `inline; filename="${meta.name}"` } });
}
