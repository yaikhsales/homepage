/* Interview audio + co-pilot notes (YHR → Interview → Notes).
 *
 *   Audio: browser mic, Opus mono ~24 kbps (audio/webm;codecs=opus), uploaded
 *   to /api/interviews/audio and kept in the site file store (lib/r2.ts) under
 *   interviews/audio/ — never inside Mongo. Staff-only (demo records open).
 *   The interview keeps `audio {key, type, size, at, by, consent}` and
 *   `audioDeleteAfter` (90 days after the pass / fail decision).
 *
 *   Signed URL: /api/interviews/audio?no=…&exp=…&sig=… works for 1 hour
 *   without a session, so the M4 can fetch the audio.
 *
 *   M4 transcription (off until INTERVIEW_AI_ENABLED=1):
 *     POST {INTERVIEW_AI_URL} {interviewId, audioUrl, role, langs} → 202 {id}
 *     GET  {INTERVIEW_AI_URL}/:id → {status, progress, transcript}
 *   Bearer AI_LLM_TOKEN (the same Yai Cloud token as /api/ai/ask).
 *   Status on the interview: `ai {id, status: queued|transcribing|summarising|
 *   done|failed, progress, at}`; when done, `transcript` is stored:
 *     {status:"pending"|"ready", sections:[{key:"intro"|"background"|"job"|
 *      "applicant", title:{km,en,zh}, points:[{q:{km,en,zh}, a:{km,en,zh}}]}]}
 */
import { getDb } from "@/lib/mongo";
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import type { Collection, Document } from "mongodb";
import { rateOk } from "@/lib/join-server";

const secret = () => process.env.YAI_COOKIE_SECRET || "dev-only-secret-change-in-production";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://yaikh.com";

export const AUDIO_MAX = 15 * 1024 * 1024; // the Record button (24 kbps) makes ~6 MB for 35 min
export const MAX_MINUTES = 35; // the Record button stops itself at 35 min
export const AI_STEPS = ["queued", "transcribing", "summarising", "done", "failed"];

const mac = (no: string, exp: number) => createHmac("sha256", secret()).update(`interview-audio:${no}:${exp}`).digest("hex");

export function signedAudioUrl(no: string, ttlSec = 3600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  return `${SITE}/api/interviews/audio?no=${encodeURIComponent(no)}&exp=${exp}&sig=${mac(no, exp)}`;
}

export function audioSigOk(no: string, exp: string | null, sig: string | null) {
  const e = Number(exp);
  if (!sig || !e || e < Date.now() / 1000) return false;
  const a = Buffer.from(sig, "hex"), b = Buffer.from(mac(no, e), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export const aiEnabled = () => process.env.INTERVIEW_AI_ENABLED === "1" && !!process.env.AI_LLM_TOKEN;
const aiUrl = () => (process.env.INTERVIEW_AI_URL || "https://mac.tl.yaikh.com/api/ai/interview").replace(/\/$/, "");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_LLM_TOKEN}` });

/** The demo company's own job titles and departments, so the M4 notes use HR's
 *  words in km/zh (M4 glossary, up to 200 rows each). Empty on any error. */
async function glossary() {
  try {
    const db = await getDb();
    const row = (d: Document) => [String(d.en || d.name || ""), String(d.km || ""), String(d.zh || "")];
    const ok = (r: string[]) => r[0] && (r[1] || r[2]);
    const titles = (await db.collection("job_titles").find({ active: { $ne: false } }, { projection: { _id: 0, en: 1, km: 1, zh: 1 } }).limit(200).toArray()).map(row).filter(ok);
    const depts = (await db.collection("hr_departments").find({}, { projection: { _id: 0, name: 1, km: 1, zh: 1 } }).limit(200).toArray()).map(row).filter(ok);
    return { titles, depts };
  } catch {
    return undefined;
  }
}

/** Queue an interview's audio on the M4. Returns the job id, or an error. */
export async function queueOnM4(no: string, role: string | null): Promise<{ id: string } | { error: string }> {
  try {
    const r = await fetch(aiUrl(), {
      method: "POST",
      headers: headers(),
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ interviewId: no, audioUrl: signedAudioUrl(no), role: role || "", langs: ["km", "en", "zh"], glossary: await glossary() }),
    });
    const j = await r.json().catch(() => null);
    if ((r.status === 202 || r.ok) && j?.id) return { id: String(j.id) };
    return { error: `status:${r.status}` };
  } catch (e) {
    return { error: (e as Error).name === "TimeoutError" ? "timeout" : "offline" };
  }
}

export async function pollM4(id: string): Promise<{ status: string; progress?: number; transcript?: unknown } | null> {
  try {
    const r = await fetch(`${aiUrl()}/${encodeURIComponent(id)}`, { headers: headers(), signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    return (await r.json()) as { status: string; progress?: number; transcript?: unknown };
  } catch {
    return null;
  }
}

type L = { km: string; en: string; zh: string };
const l3 = (v: unknown): L => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = (k: string) => String(o[k] ?? "").slice(0, 600);
  return { km: s("km"), en: s("en"), zh: s("zh") };
};
const KEYS = ["intro", "background", "job", "applicant"];

/** Keep only the agreed transcript shape (from the M4 or a seed). */
export function cleanTranscript(v: unknown) {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const secs = Array.isArray(o.sections) ? o.sections : [];
  return {
    status: "ready",
    sections: secs
      .filter((x) => x && typeof x === "object" && KEYS.includes(String((x as Record<string, unknown>).key)))
      .slice(0, 4)
      .map((x) => {
        const s = x as Record<string, unknown>;
        return {
          key: String(s.key),
          title: l3(s.title),
          points: (Array.isArray(s.points) ? s.points : []).slice(0, 12).map((p) => ({ q: l3((p as Record<string, unknown>)?.q), a: l3((p as Record<string, unknown>)?.a) })),
        };
      }),
    at: new Date(),
  };
}


/* ───────── abuse guard ─────────
 * /experience is public (visitors play with the demo), so recordings and M4
 * jobs are open only on interviews marked demo; real ones need a staff
 * session. Per-IP and global caps keep one visitor from filling the M4 queue. */
const BUSY_STEPS = ["queued", "transcribing", "summarising"];
const IP_MAX = 5, IP_WINDOW = 3600e3, GLOBAL_MAX = 10;

export async function guardM4Job(
  req: Request,
  col: Collection<Document>,
  doc: Document,
  staff: boolean,
): Promise<{ error: string; status: number } | null> {
  const iv = doc as { demo?: boolean; ai?: { status?: string } | null };
  if (!iv.demo && !staff) return { error: "Sign in as staff to record a real interview. The demo interviews are open to everyone.", status: 401 };
  if (iv.ai?.status && BUSY_STEPS.includes(String(iv.ai.status)))
    return { error: "The M4 is already making notes for this interview. Wait for it to finish.", status: 409 };
  if (!staff && !rateOk(req, "interview-m4", IP_MAX, IP_WINDOW))
    return { error: "Too many recordings from this device. Try again in an hour.", status: 429 };
  const waiting = await col.countDocuments({ "ai.status": { $in: BUSY_STEPS }, "ai.at": { $gt: new Date(Date.now() - 2 * 3600e3) } });
  if (waiting >= GLOBAL_MAX) return { error: "The M4 notes queue is full right now. Try again in a few minutes.", status: 503 };
  return null;
}
