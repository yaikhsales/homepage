/* Sales Force meeting recordings → M4 notes. Same pipeline as the YHR interview (lib/interview-ai.ts):
 * browser mic (Opus ~24 kbps) → site file store under sales/meetings/ → the M4 fetches a 1-hour signed URL and
 * returns the transcript in km/en/zh. Same switch (INTERVIEW_AI_ENABLED=1), URL and token; demo meetings only
 * for visitors, with the interview's rate limits (guardM4Job).
 * Stored on the meeting: audio {key,type,size,at}, ai {id,status,progress,at}, transcript {status:"ready",
 * summary:[{km,en,zh}], sections?} — the summary is the point-by-point list the Sales Force page shows. */
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

const secret = () => process.env.YAI_COOKIE_SECRET || "dev-only-secret-change-in-production";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://yaikh.com";
const mac = (no: string, exp: number) => createHmac("sha256", secret()).update(`sales-meeting-audio:${no}:${exp}`).digest("hex");

export const SF_MEETING_NO = /^SFM-\d{4}-\d{3,5}$/;

export function signedMeetingAudioUrl(no: string, ttlSec = 3600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  return `${SITE}/api/sales/force/audio?no=${encodeURIComponent(no)}&exp=${exp}&sig=${mac(no, exp)}`;
}
export function meetingSigOk(no: string, exp: string | null, sig: string | null) {
  const e = Number(exp);
  if (!sig || !e || e < Date.now() / 1000) return false;
  const a = Buffer.from(sig, "hex"), b = Buffer.from(mac(no, e), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

const aiUrl = () => (process.env.INTERVIEW_AI_URL || "https://mac.tl.yaikh.com/api/ai/interview").replace(/\/$/, "");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_LLM_TOKEN}` });

export async function queueMeetingOnM4(no: string, kind: string, company: string): Promise<{ id: string } | { error: string }> {
  try {
    const r = await fetch(aiUrl(), {
      method: "POST",
      headers: headers(),
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ interviewId: no, kind: "sales-meeting", audioUrl: signedMeetingAudioUrl(no), role: `Sales ${kind} meeting with ${company}`, langs: ["km", "en", "zh"] }),
    });
    const j = await r.json().catch(() => null);
    if ((r.status === 202 || r.ok) && j?.id) return { id: String(j.id) };
    return { error: `status:${r.status}` };
  } catch (e) {
    return { error: (e as Error).name === "TimeoutError" ? "timeout" : "offline" };
  }
}

type L3 = { km: string; en: string; zh: string };
const l3 = (v: unknown): L3 => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = (k: string) => String(o[k] ?? "").slice(0, 600);
  return { km: s("km"), en: s("en"), zh: s("zh") };
};
/** M4 answer → point-by-point summary. Accepts {summary:[l3]} or the interview shape {sections:[{points:[{q,a}]}]}. */
export function meetingTranscript(v: unknown) {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  let summary: L3[] = Array.isArray(o.summary) ? o.summary.slice(0, 20).map(l3) : [];
  if (!summary.length && Array.isArray(o.sections)) {
    summary = o.sections.flatMap((x) => {
      const pts = (x && typeof x === "object" && Array.isArray((x as Record<string, unknown>).points) ? (x as Record<string, unknown>).points : []) as unknown[];
      return pts.map((p) => l3((p as Record<string, unknown>)?.a ?? p));
    }).filter((p) => p.en || p.km || p.zh).slice(0, 20);
  }
  return { status: "ready", source: "m4", summary, at: new Date() };
}
