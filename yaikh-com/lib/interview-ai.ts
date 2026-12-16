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
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

const secret = () => process.env.YAI_COOKIE_SECRET || "dev-only-secret-change-in-production";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://yaikh.com";

export const AUDIO_MAX = 40 * 1024 * 1024; // ~3.5 h at 24 kbps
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

/** Queue an interview's audio on the M4. Returns the job id, or an error. */
export async function queueOnM4(no: string, role: string | null): Promise<{ id: string } | { error: string }> {
  try {
    const r = await fetch(aiUrl(), {
      method: "POST",
      headers: headers(),
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ interviewId: no, audioUrl: signedAudioUrl(no), role: role || "", langs: ["km", "en", "zh"] }),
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
