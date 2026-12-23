/* /api/hr-compliance-hub/file — the uploaded file for YHR › HR Compliance Hub › Legal Documents (the record
 * lives in hr_compliance_hub, kind "doc", with `file_id` pointing here). GET ?id=&dl=1 downloads it.
 *   POST multipart { file }  → { ok, file: { id, name, type, size, url } }   PDF · DOCX · XLSX · JPG · PNG, ≤ 10 MB
 *   GET ?id=                 → the file (inline, sandboxed)
 *   DELETE ?id=              → { ok }
 * Mongo GridFS bucket `hr_compliance_files`. Demo: open to everyone (simulated factory). */
import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "stream";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX = 10 * 1024 * 1024;
const noStore = { "Cache-Control": "no-store" };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: noStore });
const bucket = async () => new GridFSBucket(await getDb(), { bucketName: "hr_compliance_files" });

function fileType(b: Buffer, name: string) {
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b[0] === 0x50 && b[1] === 0x4b) { // zip container: Office Open XML
    if (/\.docx$/i.test(name)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (/\.xlsx$/i.test(name)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  return null;
}

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > MAX + 65536) return bad("Use a file no larger than 10 MB.", 413);
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX) return bad("Select a file no larger than 10 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const name = file.name.replace(/[^\p{L}\p{N}._ ()\-]/gu, "_").slice(0, 160) || "document";
    const type = fileType(bytes, name);
    if (!type) return bad("Use a PDF, DOCX, XLSX, JPG or PNG file.");
    const up = (await bucket()).openUploadStream(name, { metadata: { at: new Date(), contentType: type, scope: "demo", page: "hr-compliance-hub" } });
    await new Promise<void>((resolve, reject) => { up.on("finish", () => resolve()); up.on("error", reject); up.end(bytes); });
    return NextResponse.json({ ok: true, file: { id: String(up.id), name, type, size: file.size, url: `/api/hr-compliance-hub/file?id=${up.id}` } }, { status: 201, headers: noStore });
  } catch { return bad("The file could not be stored. Try again.", 503); }
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("id") || "";
  const disp = q.get("dl") === "1" ? "attachment" : "inline";
  if (!ObjectId.isValid(id)) return bad("File not found.", 404);
  try {
    const b = await bucket();
    const f = await b.find({ _id: new ObjectId(id) }).next();
    if (!f) return bad("File not found.", 404);
    return new Response(Readable.toWeb(b.openDownloadStream(f._id)) as ReadableStream, {
      headers: { ...noStore, "Content-Type": f.metadata?.contentType || "application/octet-stream", "Content-Disposition": `${disp}; filename="${encodeURIComponent(f.filename)}"`, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'" },
    });
  } catch { return bad("The file is unavailable. Try again.", 503); }
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!ObjectId.isValid(id)) return bad("File not found.", 404);
  try { await (await bucket()).delete(new ObjectId(id)); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ ok: true }); }
}
