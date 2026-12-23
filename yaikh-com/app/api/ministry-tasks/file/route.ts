/* /api/ministry-tasks/file — documents of an employee, the company or one request. Authorised HR only: every other caller gets 403.
 *   POST multipart { file, doc, record?, employee?, expires_on? }  → { ok }   PDF · JPG · PNG · DOCX · XLSX, ≤ 5 MB (the LACMS limit).
 *        The document is stored once. A new upload becomes the current version and the older versions are kept.
 *   GET ?id=…&dl=1                                                 → the file
 * The page tells people not to upload real personal documents to this demo. */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { PERMITS } from "@/lib/hr-permits";
import { MENU, MT, MT_FILES, WORKFORCE, ensureMinistry, roleOf, type FileRow, type FileVersion } from "@/lib/ministry-tasks";
import { dropBytes, putBytes, streamOf } from "@/lib/ministry-files";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX = 5 * 1024 * 1024, KEEP = 10;
const noStore = { "Cache-Control": "no-store", Vary: "x-demo-role" };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: noStore });
const HR_ONLY = "Only authorised HR can open or add files.";

function fileType(b: Buffer, name: string) {
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b[0] === 0x50 && b[1] === 0x4b) {
    if (/\.docx$/i.test(name)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (/\.xlsx$/i.test(name)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  return null;
}

export async function POST(req: Request) {
  if (roleOf(req) !== "hr") return bad(HR_ONLY, 403);
  if (Number(req.headers.get("content-length") || 0) > MAX + 65536) return bad("Use a file no larger than 5 MB.", 413);
  try {
    const form = await req.formData();
    const s = (k: string) => String(form.get(k) || "").trim().slice(0, 60);
    const doc = s("doc"), def = Object.prototype.hasOwnProperty.call(MENU.docs, doc) ? MENU.docs[doc] : null;
    if (!def) return bad("Pick the document.");
    const expires = def.from ? "" : s("expires_on"); // from: the date is kept on the foreigner / contract record
    if (expires && (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || Number.isNaN(Date.parse(expires)))) return bad("Enter a correct expiry date.");
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX) return bad("Pick a file no larger than 5 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const name = file.name.replace(/[^\p{L}\p{M}\p{N}._ ()\-]/gu, "_").slice(0, 120) || "document";
    const type = fileType(bytes, name);
    if (!type) return bad("Use a PDF, JPG, PNG, DOCX or XLSX file.");
    const db = await getDb();
    await ensureMinistry(db);
    const owner = def.scope === "company" ? "company" : def.scope === "employee" ? s("employee") : s("record");
    const exists = def.scope === "company" || (def.scope === "employee" ? await db.collection(WORKFORCE).findOne({ no: owner }) : (await db.collection(MT).findOne({ id: owner })) || (await db.collection(PERMITS).findOne({ no: owner })));
    if (!owner || !exists) return bad(def.scope === "employee" ? "Pick the employee first." : "Save the request first, then add the file.");
    const v: FileVersion = { file_id: await putBytes(db, bytes, name, type), name, type, size: bytes.length, at: todayPP(), by: "HR", expires_on: expires || null };
    const col = db.collection(MT_FILES), key = { kind: def.scope, owner, doc };
    await col.updateOne(key, { $push: { versions: v } as never, $set: { sample: false } }, { upsert: true });
    const row = (await col.findOne(key)) as unknown as FileRow;
    // Keep the newest 10 versions.
    const old = row.versions.slice(0, -KEEP);
    if (old.length) { await col.updateOne(key, { $set: { versions: row.versions.slice(-KEEP) } }); for (const x of old) await dropBytes(db, x.file_id); }
    return NextResponse.json({ ok: true, version: row.versions.length }, { status: 201, headers: noStore });
  } catch { return bad("The file could not be stored. Try again.", 503); }
}

export async function GET(req: Request) {
  if (roleOf(req) !== "hr") return bad(HR_ONLY, 403);
  const q = new URL(req.url).searchParams, id = q.get("id") || "";
  try {
    const db = await getDb();
    const row = (await db.collection(MT_FILES).findOne({ "versions.file_id": id })) as unknown as FileRow | null;
    const v = row?.versions.find((x) => x.file_id === id);
    const body = v && (await streamOf(db, id));
    if (!v || !body) return bad("File not found.", 404);
    return new Response(body, { headers: { ...noStore, "Content-Type": v.type, "Content-Disposition": `${q.get("dl") === "1" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(v.name)}`, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'" } });
  } catch { return bad("The file is unavailable. Try again.", 503); }
}
