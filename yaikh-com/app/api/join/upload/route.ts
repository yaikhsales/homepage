/* POST /api/join/upload — a CV or a photo for a JOIN Yai application.
 *
 * multipart/form-data: kind = "cv" | "photo", file.
 *   cv    PDF, DOCX or image, up to 5 MB. PDF/DOCX text goes to the AI (M4
 *         Gemma, M1 as backup), which returns form fields. Images are kept
 *         but not read ("please fill by hand").
 *   photo JPEG or PNG, up to 5 MB.
 *
 * The file goes to the site's file store (lib/r2.ts) under join/; a
 * join_files record holds its key. The browser gets back only an id, which
 * the application form sends with the application. HR opens it through
 * /api/join/file (signed-in staff only).
 */
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getDb } from "@/lib/mongo";
import { r2Configured, r2Put } from "@/lib/r2";
import { CV_MAX, FILES, MIME, PHOTO_MAX, cvText, cvToFields, rateOk, sniff } from "@/lib/join-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MANUAL = "Please fill in the form by hand. · សូមបំពេញដោយដៃ";

export async function POST(req: Request) {
  if (!rateOk(req, "join-upload", 10, 10 * 60e3))
    return NextResponse.json({ ok: false, error: "Too many uploads. Please wait a few minutes." }, { status: 429 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  const kind = String(form.get("kind") || "");
  const file = form.get("file");
  if ((kind !== "cv" && kind !== "photo") || !(file instanceof Blob))
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  const max = kind === "cv" ? CV_MAX : PHOTO_MAX;
  if (file.size > max) return NextResponse.json({ ok: false, error: "The file is over 5 MB." }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  const okTypes = kind === "cv" ? ["pdf", "docx", "jpg", "png"] : ["jpg", "png"];
  if (!type || !okTypes.includes(type))
    return NextResponse.json(
      { ok: false, error: kind === "cv" ? "Please attach a PDF, Word (.docx) or photo of your CV." : "Please choose a JPG or PNG photo." },
      { status: 415 },
    );
  if (!r2Configured()) return NextResponse.json({ ok: false, error: "File upload is not available right now." }, { status: 503 });

  const id = randomUUID();
  const key = `join/${kind}/${id}.${type}`;
  try {
    await r2Put(key, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, MIME[type]);
    const db = await getDb();
    const name = String((file as File).name || `${kind}.${type}`).replace(/[^\w.\- ]+/g, "_").slice(0, 80);
    await db.collection(FILES).insertOne({ id, kind, key, type: MIME[type], size: buf.length, name, used_by: null, createdAt: new Date() });

    if (kind === "photo") return NextResponse.json({ ok: true, id });
    if (type !== "pdf" && type !== "docx") return NextResponse.json({ ok: true, id, fields: {}, note: MANUAL });
    const text = cvText(buf, type);
    const got = text ? await cvToFields(text) : null;
    if (!got) return NextResponse.json({ ok: true, id, fields: {}, note: MANUAL });
    return NextResponse.json({ ok: true, id, fields: got.fields, note: "Check the details we filled in. · សូមពិនិត្យព័ត៌មាន" });
  } catch (e) {
    console.error("[join/upload]", e);
    return NextResponse.json({ ok: false, error: "Could not save the file. Please try again." }, { status: 500 });
  }
}
