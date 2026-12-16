/* Server helpers for JOIN Yai (public job applications).
 *
 *   - per-IP rate limits (in memory: yaikh-com runs as one Railway instance)
 *   - applicant profiles (applicant_profiles, AP-YYYY-NNN): found by phone,
 *     Telegram or email, never echoed back to the browser
 *   - uploaded files (join_files): CVs and photos in the site's file store
 *     (lib/r2.ts — R2 or the Railway volume)
 *   - CV reading: text out of PDF / DOCX, then the AI (M4 Gemma, M1 as backup)
 *     turns it into form fields. Any failure → the applicant fills by hand.
 */
import "server-only";
import { inflateRawSync, inflateSync } from "zlib";
import type { Db } from "mongodb";
import { askM4, type AiMessage } from "@/lib/ai-host";
import { CV_FIELDS, FORM_FIELDS, type Contact } from "@/lib/job-post";

/* ───────── rate limit ───────── */
const hits = new Map<string, number[]>();
export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for") || "";
  return xf.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}
/** true = allowed. `bucket` separates lookups, uploads and applications. */
export function rateOk(req: Request, bucket: string, max: number, windowMs: number): boolean {
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3600e3)) hits.delete(k);
  return true;
}

/* ───────── numbering ───────── */
export async function nextNo(db: Db, col: string, prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const last = await db.collection(col).find({ no: { $regex: `^${prefix}-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
  const n = Number(String(last[0]?.no || "").match(/(\d+)$/)?.[1] || 0) + 1;
  return `${prefix}-${year}-${String(n).padStart(3, "0")}`;
}

/* ───────── profiles ───────── */
export const PROFILES = "applicant_profiles";
export type Profile = {
  no: string;
  phone?: string | null;
  telegram?: string | null;
  email?: string | null;
  first_name?: string | null;
  name_en?: string | null;
  posts?: string[];
  demo?: boolean;
};

export async function findProfile(db: Db, c: Contact): Promise<Profile | null> {
  const or: Record<string, string>[] = [];
  if (c.phone) or.push({ phone: c.phone });
  if (c.telegram) or.push({ telegram: c.telegram });
  if (c.email) or.push({ email: c.email });
  if (!or.length) return null;
  // Phone wins over Telegram over email when they point at different people.
  const found = await db.collection(PROFILES).find({ $or: or }).limit(5).toArray();
  const by = (k: keyof Contact) => found.find((p) => c[k] && p[k] === c[k]);
  return ((by("phone") || by("telegram") || by("email")) as unknown as Profile) || null;
}

/** Add contact keys the profile lacks, unless another profile already uses them. */
export async function addContacts(db: Db, p: Profile, c: Contact): Promise<void> {
  const set: Record<string, string> = {};
  for (const k of ["phone", "telegram", "email"] as const) {
    if (!c[k] || p[k]) continue;
    const taken = await db.collection(PROFILES).findOne({ [k]: c[k], no: { $ne: p.no } }, { projection: { _id: 1 } });
    if (!taken) set[k] = c[k] as string;
  }
  await db.collection(PROFILES).updateOne({ no: p.no }, { $set: { ...set, last_seen_at: new Date(), updatedAt: new Date() } });
}

export async function createProfile(db: Db, c: Contact): Promise<Profile> {
  for (let i = 0; i < 4; i++) {
    const no = await nextNo(db, PROFILES, "AP");
    const now = new Date();
    const doc = { no, phone: c.phone || null, telegram: c.telegram || null, email: c.email || null, first_name: null, name_en: null, posts: [], last_seen_at: now, createdAt: now, updatedAt: now };
    try {
      await db.collection(PROFILES).insertOne(doc);
      return doc as Profile;
    } catch (e) {
      if (!String((e as Error).message).includes("E11000")) throw e;
    }
  }
  throw new Error("Could not create the profile. Please try again.");
}

/* ───────── files ───────── */
export const FILES = "join_files";
export const CV_MAX = 5 * 1024 * 1024;
export const PHOTO_MAX = 5 * 1024 * 1024;

export function sniff(b: Uint8Array): "pdf" | "docx" | "jpg" | "png" | null {
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "pdf";
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return "docx";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  return null;
}
export const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  png: "image/png",
} as const;

/* ───────── CV text ───────── */

/** word/document.xml out of a .docx (a zip), read with zlib only. */
function docxText(buf: Buffer): string {
  // Find the central directory entry for word/document.xml.
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return "";
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count && p + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    if (name !== "word/document.xml") continue;
    const lnlen = buf.readUInt16LE(local + 26);
    const lxlen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lnlen + lxlen;
    const raw = buf.subarray(start, start + csize);
    const xml = (method === 8 ? inflateRawSync(raw) : raw).toString("utf8");
    return xml
      .replace(/<\/w:p>/g, "\n")
      .replace(/<w:tab\/>/g, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
  }
  return "";
}

/** Rough PDF text: inflate the content streams and read the Tj / TJ strings.
 * Good enough for CVs saved from Word or Google Docs with plain fonts; PDFs
 * with embedded glyph-only fonts come back empty and the applicant types. */
function pdfText(buf: Buffer): string {
  const out: string[] = [];
  const s = buf.toString("latin1");
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) && out.join("").length < 20000) {
    const start = m.index + m[0].length;
    const end = s.indexOf("endstream", start);
    if (end < 0) break;
    const head = s.slice(Math.max(0, m.index - 300), m.index);
    let data = buf.subarray(start, end);
    if (/FlateDecode/.test(head)) {
      try {
        data = inflateSync(data);
      } catch {
        continue;
      }
    } else if (/\/Filter/.test(head)) continue;
    const t = data.toString("latin1");
    if (!/T[Jj]/.test(t)) continue;
    const lit = (x: string) =>
      x.replace(/\\([nrtbf()\\])/g, (_, c) => ({ n: "\n", r: "", t: " ", b: "", f: "", "(": "(", ")": ")", "\\": "\\" })[c as "n"] ?? c).replace(/\\\d{3}/g, "");
    for (const line of t.split(/\n/)) {
      if (/(?:Td|TD|T\*|')\s*$/.test(line)) out.push("\n");
      const tj = line.match(/\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ/g);
      if (!tj) continue;
      for (const part of tj) {
        const strs = part.match(/\((?:\\.|[^\\)])*\)/g) || [];
        out.push(strs.map((x) => lit(x.slice(1, -1))).join(""));
      }
      out.push(" ");
    }
  }
  return out.join("");
}

export function cvText(buf: Buffer, kind: "pdf" | "docx"): string {
  try {
    const t = kind === "docx" ? docxText(buf) : pdfText(buf);
    return t.replace(/[^\S\n]+/g, " ").replace(/\n\s*\n+/g, "\n").trim().slice(0, 6000);
  } catch {
    return "";
  }
}

/* ───────── CV → form fields via the AI ───────── */

function cvPrompt(text: string): AiMessage[] {
  const nat = FORM_FIELDS.find((f) => f.key === "nationality")?.options?.map((o) => o.value).join(", ");
  return [
    {
      role: "system",
      content:
        "You read a job applicant's CV and return ONLY a JSON object, no other text. Keys (leave a key out if the CV does not say it): " +
        'sex ("M" or "F"), name_en (full name in Latin letters), name_kh (full name in Khmer script, only if written in Khmer), ' +
        `nationality (one of: ${nat}), dob (YYYY-MM-DD), place_of_birth, address (present address). Do not guess.`,
    },
    { role: "user", content: `CV text:\n${text}` },
  ];
}

async function askM1(messages: AiMessage[]): Promise<string | null> {
  const url = (process.env.M1_LLM_URL || "").replace(/\/$/, "");
  const token = process.env.M1_LLM_TOKEN || "";
  if (!url || !token) return null;
  try {
    const r = await fetch(`${url}/v1/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(30000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ model: process.env.M1_LLM_MODEL || "qwen2.5-3b-instruct", messages, temperature: 0, max_tokens: 400 }),
    });
    if (!r.ok) return null;
    const d = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return d?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

/** Fields read from the CV, or null if no AI answered usefully. */
export async function cvToFields(text: string): Promise<{ fields: Record<string, string>; source: string } | null> {
  if (text.length < 40) return null;
  const msgs = cvPrompt(text);
  let answer = (await askM4(msgs, 35000))?.text || null;
  let source = "m4";
  if (!answer) {
    answer = await askM1(msgs);
    source = "m1";
  }
  if (!answer) return null;
  const json = answer.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  const fields: Record<string, string> = {};
  for (const k of CV_FIELDS) {
    const v = String(raw[k] ?? "").trim().slice(0, 200);
    if (!v || /^(null|none|n\/a|unknown)$/i.test(v)) continue;
    const def = FORM_FIELDS.find((f) => f.key === k);
    if (def?.options && !def.options.some((o) => o.value === v)) continue;
    if (k === "dob" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue;
    fields[k] = v;
  }
  return Object.keys(fields).length ? { fields, source } : null;
}
