/* /api/m1/<path> — the demo's same-origin AI route (name kept from the M1 days so the bundle needs no change).
 *
 * 2026-12-21 (Gamini: "either way PAs and Big Brain must work"; llm.ggmt.sg / the M1 guard is retired):
 *  • Chat and PA answers with FACTS → the M4 (Apple + Gemma) via AI_LLM_URL (lib/ai-host.ts).
 *  • Big Brain (boss/query, boss/chart), sim/view, pa/skills, v1/chat/claude and PA questions without FACTS →
 *    the M4's demo service on mac.tl.yaikh.com (DEMO_AI_BASE, e.g. https://mac.tl.yaikh.com/api/yaikh-demo),
 *    which reads ONLY the demo factory db — never a mac.tl unit or Yai Training.
 *  • Never stuck: every answer route retries once and then replies with a short, honest answer
 *    (figures from FACTS when the page sent them, or "the Yai Mac is busy"), in km / en / zh, inside 60 s.
 *    There is no fallback to the M1 any more.
 *
 * Env (server-only):
 *   AI_LLM_URL / AI_LLM_TOKEN   the M4 ask endpoint (chat + FACTS answers)
 *   DEMO_AI_BASE                the M4 demo service base URL (unset → those routes use the fallbacks below)
 *   DEMO_AI_TOKEN               bearer for DEMO_AI_BASE (falls back to AI_LLM_TOKEN, the same YAIKH_AI_TOKEN)
 *
 * Only the routes the app uses are accepted; anything else is a 404, so this is not an open relay.
 */

import { NextResponse } from "next/server";
import { askM4, langOf6, m4Configured, type AiMessage } from "@/lib/ai-host";
import { localSkills, localTaskAction } from "@/lib/pa-skills-local";
import { simView, snapSkills, snapChart, forecastChart, bigBrainFacts, chartCatalog, chartByKey } from "@/lib/demo-snapshot";
import { icomView, visitorId } from "@/lib/demo-icom";
import { remapBuildings } from "@/lib/buildings";
import { getDb } from "@/lib/mongo";
import { complianceFacts, withComplianceAlerts, COMPLIANCE_Q } from "@/lib/compliance-facts";
import { withResignTasks } from "@/lib/resign-requests";
import { withHrTasks } from "@/lib/hr-tasks";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const DEMO_BASE = (process.env.DEMO_AI_BASE || "").replace(/\/$/, "");
const DEMO_TOKEN = process.env.DEMO_AI_TOKEN || process.env.AI_LLM_TOKEN || "";
const BUDGET_MS = 55000; // whole request, inside the 60 s function limit

const ALLOWED = new Set([
  "pa/query",
  "boss/query",
  "boss/chart",
  "v1/chat/claude",
  "v1/chat/completions",
  "sim/view", // read-only screens over the simulated factory
  "pa/skills", // read-only: each PA's tasks, alerts, reminders and forecasts ("all" for Big Brain)
]);

const PA_NAME: Record<string, string> = {
  hr: "HR PA", accounting: "Accounting PA", admin: "Admin PA", sales: "Sales PA", csr: "CSR PA", shipping: "Shipping PA", egov: "E-Government Agent", mrp: "MRP PA",
  qa: "QA PA", production: "Production PA", ce: "CE PA", ytm: "YTM PA", "4dp": "4DP PA", ypi: "YPI PA", social: "Social PA",
};
const LANG_NAME: Record<string, string> = { km: "Khmer", zh: "Chinese", en: "English", vi: "Vietnamese", tl: "Filipino (Tagalog)", ms: "Malay" };
type Lang = "km" | "zh" | "en" | "vi" | "tl" | "ms";
/** The PA Task feed plus what the demo's own records add: resignations and one task per YHR module. */
const hrFeed = async (v: Record<string, any>, pa: string) => withHrTasks(await withResignTasks(v, pa), pa); // eslint-disable-line @typescript-eslint/no-explicit-any

const BUSY: Record<Lang, string> = {
  en: "The Yai Mac is busy right now, so I could not finish this answer. Please send it again in a moment.",
  km: "ម៉ាស៊ីន Yai កំពុងរវល់ពេលនេះ ខ្ញុំមិនទាន់អាចបញ្ចប់ចម្លើយនេះបានទេ។ សូមផ្ញើម្តងទៀតបន្តិចទៀត។",
  zh: "Yai Mac 现在很忙，这个回答没能完成。请稍后再发一次。",
  vi: "Yai Mac đang bận nên chưa hoàn thành câu trả lời này. Vui lòng gửi lại sau giây lát.",
  tl: "Abala ang Yai Mac kaya hindi ko natapos ang sagot na ito. Pakipadala ulit maya-maya.",
  ms: "Yai Mac sedang sibuk, jadi jawapan ini belum siap. Sila hantar semula sebentar lagi.",
};
const FIGURES: Record<Lang, string> = {
  en: "The Yai Mac is busy, so here are the figures from the records as they are:",
  km: "ម៉ាស៊ីន Yai កំពុងរវល់ — នេះជាតួលេខពីកំណត់ត្រា (ជាភាសាអង់គ្លេស)៖",
  zh: "Yai Mac 正忙 — 以下是记录中的原始数据（英文）：",
  vi: "Yai Mac đang bận — đây là số liệu từ hồ sơ (bằng tiếng Anh):",
  tl: "Abala ang Yai Mac — narito ang mga numero mula sa mga talaan (sa Ingles):",
  ms: "Yai Mac sedang sibuk — ini angka daripada rekod (dalam bahasa Inggeris):",
};
const NO_CHART: Record<Lang, string> = {
  en: "I could not draw that chart right now — the Yai Mac is busy. Please ask again in a moment.",
  km: "ខ្ញុំមិនអាចគូសតារាងនោះបានទេពេលនេះ — ម៉ាស៊ីន Yai កំពុងរវល់។ សូមសួរម្តងទៀតបន្តិចទៀត។",
  zh: "现在画不了这张图 — Yai Mac 正忙。请稍后再问。",
  vi: "Hiện tôi chưa vẽ được biểu đồ đó — Yai Mac đang bận. Vui lòng hỏi lại sau giây lát.",
  tl: "Hindi ko maiguhit ang chart na iyon ngayon — abala ang Yai Mac. Pakitanong ulit maya-maya.",
  ms: "Saya tidak dapat melukis carta itu sekarang — Yai Mac sedang sibuk. Sila tanya semula sebentar lagi.",
};

const pickLang = (text: string, hint?: string): Lang => {
  const h = String(hint || "").toLowerCase();
  if (h === "km" || h === "kh") return "km";
  if (h === "zh" || h === "ch") return "zh";
  if (h === "vi" || h === "tl" || h === "ms") return h;
  return langOf6(text);
};
const left = (t0: number) => BUDGET_MS - (Date.now() - t0);

/** The figures a PA page sent, without the instruction header, short enough to read in a chat bubble. */
function figuresFromFacts(facts: string): string {
  const lines = String(facts)
    .split("\n")
    .filter((l) => !/^(ANSWER FROM THE RECORDS|FACTS\b|QUESTION\b|RULES\b|PA:|COMPANY:)/i.test(l.trim()))
    .map((l) => l.replace(/^(PAGE|ON SCREEN|OPEN ITEMS PER TOPIC):\s*/i, ""))
    .join("\n")
    .trim();
  return lines.length > 1800 ? `${lines.slice(0, 1800)}\n…` : lines;
}

/** System + history + "FACTS … QUESTION" — the same prompt shape mac.tl sends to its M4 worker. */
function factsMessages(q: { pa?: string; question?: string; facts?: string; lang?: string; page?: { page?: string; month?: string | null }; history?: { from?: string; text?: string }[] }): AiMessage[] {
  const pa = PA_NAME[String(q.pa).toLowerCase()] || "PA";
  const lang = LANG_NAME[String(q.lang || "en")] || "English";
  const sys =
    `You are the ${pa} of TEST FACTORY CO LTD, a demo garment factory in Cambodia (all people and figures are fake demo data). ` +
    `The person is on the page "${String(q.page?.page || "dashboard").slice(0, 60)}".\n` +
    `RULES: answer ONLY from FACTS. Use the figures exactly as written — never round, change or invent numbers, names or dates. ` +
    `Never calculate new totals: no multiplying a daily figure into a month, no projecting, no adding lists that may overlap — ` +
    `if FACTS give the period asked, quote it; if not, quote the figure FACTS have and its period. When FACTS show one count ` +
    `for a thing (e.g. a chip "Repair queue 3"), give that count. ` +
    `If FACTS do not cover the question (or FACTS are empty), say the figure is not available here in one line and name the page ` +
    `that has it — never make up a number, date, name or audit. Short: 2–8 lines, bullets welcome. ` +
    `Reply ONLY in ${lang}${lang === "English" ? "" : ` — every word in ${lang}, including machine, process and department terms; keep only names, order codes, numbers and $ amounts as written`}.`;
  const history: AiMessage[] = (q.history || []).slice(-6).map((h) => ({ role: h.from === "user" ? "user" : "assistant", content: String(h.text || "").slice(0, 600) }));
  return [
    { role: "system", content: sys },
    ...history,
    { role: "user", content: `FACTS:\n${String(q.facts).slice(0, 9000)}\n\nQUESTION (${lang}): ${String(q.question).slice(0, 800)}` },
  ];
}

/** Big Brain without its data service: the M4 answers what it can and never makes up a figure. */
function bigBrainMessages(question: string, history: { from?: string; text?: string }[], lang: Lang, facts = bigBrainFacts()): AiMessage[] {
  const sys =
    "You are Big Brain, the boss-level assistant of the Yai platform, shown on the demo factory TEST FACTORY CO LTD " +
    "(a simulated garment factory in Cambodia; all people and figures are fake demo data). Departments each have a PA: " +
    "HR, Accounting, Admin, Sales, CSR, Shipping, MRP, QA, Production, CE, YTM, 4DP, YPI and Social.\n" +
    (facts
      ? "RULES: answer from FACTS below. Use the figures, codes and dates exactly as written — never invent or round. " +
        "If FACTS do not cover it, say which department PA has it in one line. "
      : "RULES: you have NO live figures right now. Never write a number, date, order code, name or amount as if it were a record. " +
        "For a figure, say which department PA or page has it (e.g. 'open the HR PA — Attendance') in one line. ") +
    "Short: 2–8 lines, bullets welcome. " +
    `Reply ONLY in ${LANG_NAME[lang]}${lang === "en" ? "" : ` — translate every word, including machine, process and department terms, into ${LANG_NAME[lang]}; keep only order codes, numbers and $ amounts as written`}.` +
    (facts ? `\n\nFACTS:\n${facts}` : "");
  return [
    { role: "system", content: sys },
    ...history.slice(-6).map((h) => ({ role: (h.from === "user" ? "user" : "assistant") as "user" | "assistant", content: String(h.text || "").slice(0, 600) })),
    { role: "user", content: question.slice(0, 1200) },
  ];
}

/* One door for every READ of the factory's data on the M4 (sim/view screens and the PAs' task feeds), 2026-12-23.
 * At 19:36 many screens were asked at once, the M4 (about 90 calls a minute at most) answered in 17–55 s, and every
 * caller gave up at 9 s and asked again. Now, for all visitors, pages, PAs and Big Brain together:
 *  • one call per screen at a time: whoever asks for the same screen meanwhile gets the same answer;
 *  • a good reading serves for a short time (freshFor), then the last one of the SAME DAY is shown with its time
 *    (x-yai-read-at) while a new one is read behind it (the simulation is seeded per day, so yesterday's never is);
 *  • after a failure that screen is not asked again for 30–40 s, and after 3 failures in a row nothing is, except one try;
 *  • at most 4 calls run at once; the others wait their turn, and a full queue is refused instead of growing.
 * A failed read is a 503 or the stored copy, never an empty screen. Kept in Mongo too: a deploy empties the memory. */
const ppDay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const liveKey = (q: Record<string, unknown>) => JSON.stringify(Object.keys(q).sort().filter((k) => q[k] !== undefined && q[k] !== null && q[k] !== "").map((k) => [k, q[k]]));
type Reading = { day: string; at: number; v: Record<string, unknown> };
const READINGS = new Map<string, Reading>();
const READING_NOW = new Map<string, Promise<Reading | null>>();
const READING_SAVED = new Map<string, number>(); // when a screen was last written to Mongo
const READING_COL = "sim_chat_readings";
const READ_WAIT = new Map<string, number>(); // a screen that failed: not before this time
const M4_READS = { running: 0, line: [] as (() => void)[], failed: 0, downUntil: 0 };
const spread = () => 30_000 + Math.floor(Math.random() * 10_000);
/** How long a reading serves as it is. The sewing-line screens move during the day; a fast-forward demo (speed) asks every few seconds. */
const freshFor = (q: Record<string, unknown>) => (q.speed ? 2_000 : q.module === "icom" ? 5_000 : ["line-live", "ywip-flow", "floor"].includes(String(q.view || "")) ? 30_000 : 60_000);
async function keptReading(key: string): Promise<Reading | null> {
  const m = READINGS.get(key);
  if (m) return m.day === ppDay() ? m : null;
  try {
    const x = await (await getDb()).collection<{ _id: string; day: string; at: number; v: string }>(READING_COL).findOne({ _id: key }, { maxTimeMS: 1200 });
    if (!x || x.day !== ppDay()) return null;
    const r = { day: x.day, at: x.at, v: JSON.parse(x.v) };
    if (!READINGS.has(key)) READINGS.set(key, r);
    return r;
  } catch { return null; }
}
function keepReading(key: string, r: Reading, save: boolean) {
  READINGS.delete(key); READINGS.set(key, r);
  if (READINGS.size > 200) for (const k of READINGS.keys()) { if (READINGS.size <= 160) break; READINGS.delete(k); } // the oldest go first
  if (!save || Date.now() - (READING_SAVED.get(key) || 0) < 300_000) return;
  READING_SAVED.set(key, Date.now());
  void getDb().then((db) => db.collection<{ _id: string }>(READING_COL).updateOne({ _id: key }, { $set: { day: r.day, at: r.at, v: JSON.stringify(r.v) } }, { upsert: true })).catch(() => {});
}
/** One read from the M4, shared. null at once while the screen (or the M4) is resting after a failure. */
function liveReading(key: string, path: string, q: Record<string, unknown>): Promise<Reading | null> {
  const now = READING_NOW.get(key);
  if (now) return now;
  const t = Date.now();
  if (t < (READ_WAIT.get(key) || 0) || t < M4_READS.downUntil || M4_READS.line.length >= 40) return Promise.resolve(null);
  const probe = M4_READS.failed >= 3; // resting is over: this one call finds out if the M4 is back
  if (probe) M4_READS.downUntil = t + spread();
  const p = (async () => {
    const asked = Date.now();
    if (M4_READS.running >= 4) await new Promise<void>((go) => M4_READS.line.push(go)); else M4_READS.running++; // a finished call hands its place on
    try {
      if (Date.now() - asked > 20_000 || (!probe && Date.now() < M4_READS.downUntil)) return null; // nobody waits for it any more, or the M4 is resting
      const d = await demoCall(path, JSON.stringify(q), Date.now(), 25000, 1);
      const v = d ? remapBuildings(JSON.parse(d.text)) : null;
      if (!v || typeof v !== "object") throw new Error("no answer");
      M4_READS.failed = 0; M4_READS.downUntil = 0; READ_WAIT.delete(key);
      if (v.ok === false) return null; // the M4 is well, this screen has no such record
      const r: Reading = { day: ppDay(), at: Date.now(), v };
      keepReading(key, r, path === "sim/view" && !q.speed && q.module !== "icom");
      return r;
    } catch {
      if (READ_WAIT.size > 500) READ_WAIT.clear();
      READ_WAIT.set(key, Date.now() + spread());
      if (++M4_READS.failed >= 3) M4_READS.downUntil = Date.now() + spread();
      return null;
    } finally {
      const next = M4_READS.line.shift();
      if (next) next(); else M4_READS.running--;
    }
  })().finally(() => READING_NOW.delete(key));
  READING_NOW.set(key, p);
  return p;
}
const within = <T,>(p: Promise<T | null>, ms: number): Promise<T | null> => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
/** What a page or a PA gets: a fresh reading, else the last one of today (a new one is read behind it), else up to waitMs for the first. */
async function readData(path: string, q: Record<string, unknown>, waitMs: number): Promise<Reading | null> {
  const key = (path === "sim/view" ? "" : `${path} `) + liveKey(q);
  const kept = await keptReading(key);
  if (kept && Date.now() - kept.at < freshFor(q)) return kept;
  const live = liveReading(key, path, q);
  if (!kept) return within(live, waitMs);
  return (await within(live, 700)) || kept;
}
/** Somebody decided a task or wrote in Icom: those screens are read again. */
const forget = (word: string) => { for (const k of READINGS.keys()) if (k.includes(word)) READINGS.delete(k); };
/** Opening a chat reads the sewing-line screens ahead, at most once in 10 minutes for all visitors together. */
let warmedAt = 0;
function warmReadings() {
  if (Date.now() - warmedAt < 600_000) return;
  warmedAt = Date.now();
  void (async () => {
    const list: Record<string, unknown>[] = [{ module: "fc", view: "ywip-flow" }, ...["L01", "L02", "L03", "L04", "L05", "L06", "L07"].map((line) => ({ module: "4dp", view: "line-live", line }))];
    for (const x of list) { const k = await keptReading(liveKey(x)); if (!k || Date.now() - k.at > 600_000) await liveReading(liveKey(x), "sim/view", x); } // one at a time: gentle on the M4
  })().catch(() => {});
}

/** A question that has nothing to do with the factory: a short prompt, no records, no history (2026-12-23 — the capital
 *  of France used to carry 9,230 characters of factory figures). The page only sends general:true after its privacy
 *  rules passed, and this prompt holds no data, so there is nothing here a wrong flag could give away. */
function generalMessages(question: string, lang: Lang, prev = ""): AiMessage[] {
  return [
    { role: "system", content:
      `You are Yai, a helpful assistant. Reply ONLY in ${LANG_NAME[lang]}. Answer the question directly in 1 to 4 short sentences; ` +
      `if asked to write or translate something, write it. If you are not sure, say so. You have no records of any company or person here: ` +
      `if asked for those, say you do not have them and never make them up.` },
    { role: "user", content: prev ? `The question before was: "${prev}"\nNow answer this follow-up to it: ${question.slice(0, 200)}` : question.slice(0, 800) },
  ];
}
const inScript = (text: string, lang: Lang) => (lang === "km" ? /[\u1780-\u17FF]/.test(text) : lang === "zh" ? /[\u4E00-\u9FFF]/.test(text) : true);

/** POST to the M4 demo service; one retry on a failed call, never after a timeout (the M4 is still on that job, and it
 *  runs one at a time: a second one only makes everybody wait longer). null = not set or no good answer. */
async function demoCall(path: string, body: string, t0: number, firstMs = 30000, tries = 2): Promise<{ text: string; type: string } | null> {
  if (!DEMO_BASE) return null;
  for (let attempt = 0; attempt < tries; attempt++) {
    const ms = Math.min(attempt === 0 ? firstMs : 15000, left(t0) - 3000);
    if (ms < 3000) return null;
    try {
      const r = await fetch(`${DEMO_BASE}/${path}`, {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(ms),
        headers: { "Content-Type": "application/json", ...(DEMO_TOKEN ? { Authorization: `Bearer ${DEMO_TOKEN}` } : {}) },
        body,
      });
      const text = await r.text();
      if (r.ok) return { text, type: r.headers.get("content-type") || "application/json" };
      console.error(`[api/m1/${path}] demo service ${r.status} (try ${attempt + 1}): ${text.slice(0, 200)}`);
      if (r.status === 503 && /offline/i.test(text)) return null; // the Yai Mac is offline: go straight to the fallback
    } catch (err) {
      console.error(`[api/m1/${path}] demo service failed (try ${attempt + 1}):`, err instanceof Error ? err.message : String(err));
      if (err instanceof Error && err.name === "TimeoutError") return null;
    }
    if (attempt + 1 < tries) await new Promise((res) => setTimeout(res, 800));
  }
  return null;
}

/* ── Icom team chat: a teammate answers, worded on the M4 (Apple for short EN/ZH, Gemma for Khmer).
 *  Gamini 2026-12-22: "this conversation need to work via M4 apple + gemma". The demo service stores the
 *  post; we ask the M4 for one in-character reply from a team member and post it back as that member.
 *  House rule for the wording (yai-icom-content-discipline): data and status are read IN YAI — nobody is
 *  sent to "go and check"; walking over is only for meetings, machines, physical work, defects, final calls. */
type IcomMember = { code: string; role?: string; level?: string; online?: boolean; name_label?: string };
type IcomMsg = { from_code?: string; name_label?: string; text?: string; mine?: boolean; kind?: string };
async function icomTeamReply(q: Record<string, unknown>, view: Record<string, unknown>, t0: number): Promise<string | null> {
  const text = String(q.text || "").trim();
  if (!text || !m4Configured() || left(t0) < 8000) return null;
  const me = String(view.me || q.from_code || "");
  const members = ((view.members as IcomMember[]) || []).filter((m) => m && m.code && m.code !== me);
  const msgs = ((view.messages as IcomMsg[]) || (view.rows as IcomMsg[]) || []).filter((m) => m && m.text && m.kind !== "assign" && m.kind !== "status");
  if (!members.length) return null;
  // Who answers: someone named in the message → someone already talking here → an online officer.
  const named = members.find((m) => new RegExp(`\\b${m.code.replace(/[-]/g, "\\-")}\\b`, "i").test(text));
  const recent = [...msgs].reverse().find((m) => !m.mine && m.from_code && m.from_code !== me && members.some((x) => x.code === m.from_code));
  const who = named || (recent && members.find((x) => x.code === recent.from_code)) || members.find((m) => m.online && m.level !== "manager") || members[0];
  const role = who.role || who.level || "team member";
  const dept = String(q.dept || "").toUpperCase();
  const lang = langOf6(text);
  const history = msgs.slice(-8).map((m) => `${m.mine ? "Manager" : m.name_label || m.from_code}: ${m.text}`).join("\n");
  const system = [
    `You are ${role} (${who.code}) in the ${dept} team of a garment factory. This is the team's group chat in Yai (a simulated demo factory).`,
    `Reply to the last message as ${who.code}: one or two short sentences, plain words, like a work chat. No greeting, no signature, no emoji.`,
    `Reply ONLY in ${({ km: "Khmer (ខ្មែរ script)", zh: "Simplified Chinese", vi: "Vietnamese", tl: "Filipino", ms: "Malay", en: "English" } as Record<string, string>)[lang] || "English"} — the language of the last message.`,
    `Rules: figures, status, plans and records are all in Yai — say you checked or updated it in Yai; never invent exact numbers.`,
    `Only go somewhere in person for a meeting, a machine or technical problem, physical work, a defect to inspect, or a final decision on the spot.`,
    `Never name real companies or real people.`,
  ].join(" ");
  const ask = async (extra = "") => (await askM4([
    { role: "system", content: system + extra },
    { role: "user", content: `Recent chat:\n${history}\n\nLast message (from the manager): ${text}` },
  ], Math.min(45000, left(t0) - 6000), lang))?.text?.replace(/^["“]|["”]$/g, "").replace(new RegExp(`^${who.code}\\s*[:：]\\s*`), "").trim().slice(0, 500) || "";
  // Gemma sometimes slips Thai words into Khmer (e.g. "จันทร์" for ចន្ទ): fix the weekdays, retry once for anything else.
  const THAI = /[\u0E00-\u0E7F]/;
  const TH_KM: [RegExp, string][] = [[/จันทร์/g, "ចន្ទ"], [/อังคาร/g, "អង្គារ"], [/พุธ/g, "ពុធ"], [/พฤหัส(บดี)?/g, "ព្រហស្បតិ៍"], [/ศุกร์/g, "សុក្រ"], [/เสาร์/g, "សៅរ៍"], [/อาทิตย์/g, "អាទិត្យ"]];
  const clean = (r: string) => (lang === "km" ? TH_KM.reduce((x, [re, km]) => x.replace(re, km), r) : r);
  // The reply must be in the asker's script: Khmer letters for Khmer (no Thai), Chinese characters for Chinese.
  const wrong = (r: string) => !r || (lang === "km" && (THAI.test(r) || !/[\u1780-\u17FF]/.test(r))) || (lang === "zh" && !/[\u4E00-\u9FFF]/.test(r));
  let reply = clean(await ask());
  if (wrong(reply) && left(t0) > 15000) reply = clean(await ask(lang === "km" ? " Write only in Khmer script — no Thai letters, no English." : lang === "zh" ? " 只用简体中文回答，不要用英文。" : ""));
  if (wrong(reply)) { console.error(`[icom-m4] ${lang} reply rejected (${who.code}): ${JSON.stringify(reply).slice(0, 300)}`); return null; }
  reply = reply.replace(/^(?:[A-Z]{1,3}-?\d{2,4}\b[\s,:：]*)+/, "").trim();
  if (!reply) return null;
  const back = await demoCall("sim/view", JSON.stringify({ module: "icom", view: "post", dept: q.dept, text: reply, from_code: who.code,
    ...(q.topic_id ? { topic_id: q.topic_id } : {}), ...(q.stage ? { stage: q.stage } : {}) }), t0, 12000, 1);
  return back?.text || null;
}

/** A small model sometimes echoes the prompt: drop FACTS / PAGE / QUESTION / RULES lines and label prefixes. */
function cleanAnswer(t: string): string {
  return String(t || "")
    .split("\n")
    .filter((l) => !/^\s*(FACTS|PAGE|QUESTION|RULES|ON SCREEN|OPEN ITEMS PER TOPIC|ANSWER FROM THE RECORDS)\b[^:]*:?\s*$/i.test(l))
    .map((l) => l.replace(/^\s*(FACTS|PAGE|QUESTION|RULES|ANSWER)\s*(\([^)]*\))?:\s*/i, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const QUICK_MS = 5000; // a call that failed this fast was refused, not queued: the M4 has no job of ours running
/** The M4 ask. A second one only when the first was refused at once — never on top of a job that is still running. */
async function askM4Twice(messages: AiMessage[], t0: number, firstMs: number) {
  const at = Date.now();
  const first = await askM4(messages, Math.min(firstMs, left(t0) - 2000));
  const ms = Math.min(15000, left(t0) - 2000);
  const a = first || (Date.now() - at < QUICK_MS && ms >= 4000 ? await askM4(messages, ms) : null);
  if (!a) return null;
  const text = cleanAnswer(a.text);
  return text ? { ...a, text } : null;
}

const json = (v: unknown, status = 200, host = "m4") => NextResponse.json(v, { status, headers: { "x-yai-host": host } });
const passThrough = (r: { text: string; type: string }) =>
  new NextResponse(r.text, { status: 200, headers: { "Content-Type": r.type, "x-yai-host": "m4-demo" } });

/** A short factory headline in the asked language, from the PAs' own feeds (no raw data dump). */
function factoryHeadline(lang: Lang): string {
  const all = snapSkills("all");
  if (!all) return "";
  const tasks = all.tasks_count ?? (all.tasks || []).length;
  const appr = all.approvals_count ?? 0;
  const alerts = (all.alerts || []).length;
  const red = (all.alerts || []).filter((x: { severity?: string }) => x.severity === "red").length;
  if (lang === "km") return `ម៉ាស៊ីន Yai កំពុងរវល់ ដូច្នេះនេះជាសេចក្តីសង្ខេបខ្លី៖ កិច្ចការបើកចំហ ${tasks} (ត្រូវអនុម័ត ${appr}) · ការជូនដំណឹង ${alerts} (ក្រហម ${red})។ សូមសួរម្តងទៀតបន្តិចទៀតសម្រាប់ព័ត៌មានលម្អិត។`;
  if (lang === "zh") return `Yai Mac 正忙，先给您简要概况：未完成任务 ${tasks} 项（待审批 ${appr} 项）· 预警 ${alerts} 条（红色 ${red} 条）。稍后再问可获取详情。`;
  return `The Yai Mac is busy, so here is the short version: ${tasks} open tasks (${appr} approvals) · ${alerts} alerts (${red} red). Ask again in a moment for the details.`;
}

/** Snapshot tasks this visitor already approved / rejected / marked done (last 2 days). */
async function decidedIds(vid: string): Promise<Set<string>> {
  try {
    const db = await getDb();
    const rows = await db.collection("pa_snapshot_decisions").find({ vid, at: { $gte: new Date(Date.now() - 2 * 864e5) } }).project({ id: 1 }).toArray();
    return new Set(rows.map((r) => String(r.id)));
  } catch {
    return new Set();
  }
}

export async function POST(req: Request, { params }: { params: { path: string[] } }) {
  const t0 = Date.now();
  const path = (params.path || []).join("/");
  if (!ALLOWED.has(path)) return NextResponse.json({ ok: false, error: "Unknown route." }, { status: 404 });
  const body = await req.text();
  let q: Record<string, any> = {};
  try { q = JSON.parse(body || "{}"); } catch { q = {}; }

  // ── Generic chat (Agent Collective, My Task Agent, Yai chats): the M4, retried once, never an empty reply.
  if (path === "v1/chat/completions") {
    const messages: AiMessage[] = (Array.isArray(q.messages) ? q.messages : []).filter((m: AiMessage) => m && typeof m.content === "string");
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const a = messages.length && m4Configured() ? await askM4Twice(messages, t0, 35000) : null;
    const text = a ? a.text : BUSY[pickLang(lastUser)];
    return json({ choices: [{ message: { role: "assistant", content: text } }], model: a?.model || "none", source: a ? a.source : "busy" });
  }

  // ── PA question with the page's FACTS: the M4 words it; if it can't, show the figures themselves.
  if (path === "pa/query" && q.facts && q.question && q.pa) {
    const lang = pickLang(String(q.question), q.lang);
    // Khmer / Chinese: the demo service's exact-records path first (it words km/zh well), then the M4 on a shorter
    // budget; English: the M4 first. Either way a figures-only answer inside the 55 s budget, never a bare "busy".
    let a: { text: string; model: string; source: string } | null = null;
    // A page that already sent the exact answer ("ANSWER FROM THE RECORDS", e.g. the HR PA skills) only needs it
    // worded: the demo service would answer from its own snapshot instead (a headcount for a "late today" question).
    const exactSent = /ANSWER FROM THE RECORDS/i.test(String(q.facts));
    const ft = Date.now(); let asked = false;
    if ((lang === "km" || lang === "zh") && !exactSent && String(q.pa).toLowerCase() !== "sales" && !/Compliance records/i.test(String(q.facts))) {
      // The M4 demo service's km/zh path (translate → records → headline in that language) is capped at 46 s.
      const d = await demoCall(path, body, t0, 24000, 1);
      asked = !d && Date.now() - ft > QUICK_MS; // timed out: that job is still running, so no second one
      if (d) {
        // only an answer actually written in the asked language (the demo service still answers some km in English)
        const script = lang === "km" ? /[\u1780-\u17FF]/ : /[\u4E00-\u9FFF]/;
        try { const j = JSON.parse(d.text); if (typeof j?.answer === "string" && script.test(j.answer) && !/busy|offline/i.test(j.source || "")) return passThrough(d); } catch { /* next */ }
      }
    }
    // km/zh: one M4 try of 15 s (so the person has an answer in ~25 s), English: the M4 with one retry.
    if (m4Configured() && !asked) {
      if (lang === "en") a = await askM4Twice(factsMessages(q), t0, 35000);
      else if (left(t0) > 8000) { a = await askM4(factsMessages(q), left(t0) - 3000, lang); if (a) a = { ...a, text: cleanAnswer(a.text) }; }
    }
    if (a) return json({ answer: a.text, model: a.model, source: a.source });
    // Never a raw data dump: English gets the records answer only when the page sent one; km/zh get a short line.
    const exactPart = /ANSWER FROM THE RECORDS/i.test(String(q.facts)) ? figuresFromFacts(String(q.facts).split(/\n\n(?=[A-Z ]+:)/)[0]) : "";
    return json({ answer: lang === "en" && exactPart ? exactPart : BUSY[lang], model: "records", source: exactPart ? "records-only" : "busy" });
  }

  // ── PA question without FACTS: the demo service, then the M4 over the PA's own Mongo data, then a short reply.
  if (path === "pa/query") {
    const lang = pickLang(String(q.question || ""), q.lang);
    const d = await demoCall(path, body, t0, 30000);
    if (d) return passThrough(d);
    // No bare-chat fallback: without the demo records a model invents figures (e.g. "Material 1…5"). Busy line instead.
    return json({ answer: BUSY[lang], model: "none", source: "records-only" });
  }

  // ── Big Brain: the demo service (PAs + data), else the M4 without figures, else a short reply. Always 200.
  if (path === "boss/query") {
    const question = String(q.question || "");
    const lang = pickLang(question, q.lang);
    const hist = Array.isArray(q.history) ? q.history : [];
    if (q.general === true && question) {
      const a = m4Configured() ? await askM4(generalMessages(question, lang, typeof q.prev === "string" ? q.prev.slice(0, 200) : ""), 36000, lang) : null;
      const text = a ? cleanAnswer(a.text) : "";
      if (a && text && inScript(text, lang)) return json({ routed_to: [], answer: text, pa_answers: [], source: a.source, general: true });
      return json({ routed_to: [], answer: BUSY[lang], pa_answers: [], source: "busy", fallback: true, general: true });
    }
    const pageFacts = q.facts ? `THIS PAGE (${String(q.page || "").slice(0, 60)}):\n${String(q.facts).slice(0, 3000)}\n\n` : "";
    // Compliance questions (certificates, audits, CAP, inspections): the Compliance Module records go into FACTS
    // and the M4 answers first — the demo service does not have those records.
    // Khmer / Chinese: straight to the demo service's boss/query — its guard answers from the records and translates
    // the headline (≤8 s + mac.tl queue; 14 s cap). Never the M4 queue here: a busy Gemma slot made km/zh wait ~48 s for the busy line.
    if (lang === "km" || lang === "zh") {
      const d = question ? await demoCall(path, body, t0, 14000, 1) : null;
      if (d && /json/i.test(d.type)) return passThrough(d);
      return json({ routed_to: [], answer: factoryHeadline(lang) || BUSY[lang], pa_answers: [], source: "records-only", fallback: true });
    }
    // English and the other languages: one 18 s budget for the whole Big Brain answer (2026-12-22: demo service 25 s
    // + M4 queue 25 s left an English question hanging past 30 s while the Yai Mac was busy). The page already shows
    // the records snapshot; past 18 s the headline comes back flagged as fallback, so the snapshot stays on screen.
    const bt0 = Date.now() - (BUDGET_MS - 18000);
    const compQ = COMPLIANCE_Q.test(question);
    const compFacts = compQ ? await complianceFacts() : "";
    const msgs = () => bigBrainMessages(question, hist, lang, `${pageFacts}${compFacts ? `${compFacts}\n\n` : ""}${bigBrainFacts()}`);
    // The page's own figures or compliance records: the M4 with FACTS first (the demo service does not see them);
    // otherwise the demo service first.
    const m4First = !!pageFacts || lang !== "en" || !!compFacts;
    const bt1 = Date.now();
    let a = m4First && question && m4Configured() ? await askM4Twice(msgs(), bt0, 14000) : null;
    // One job per question: the other service is asked only when the first refused at once, not when it is still working.
    const at = Date.now();
    if (!a && (!m4First || at - bt1 < QUICK_MS)) {
      const d = await demoCall(path, body, bt0, 15000, 1);
      if (d && /json/i.test(d.type)) return passThrough(d);
    }
    if (!a && !m4First && Date.now() - at < QUICK_MS && question && m4Configured() && left(bt0) > 6000) a = await askM4Twice(msgs(), bt0, 25000);
    return json({ routed_to: [], answer: a ? a.text : factoryHeadline(lang) || BUSY[lang], pa_answers: [], source: a ? a.source : "records-only", ...(a ? {} : { fallback: true }) });
  }

  // ── The old Claude-bubble route (kept for any caller): the demo service, else the M4, as {reply, bubbles}.
  if (path === "v1/chat/claude") {
    const message = String(q.message || "");
    const lang = pickLang(message, q.lang);
    const d = await demoCall(path, body, t0, 30000);
    if (d) return passThrough(d);
    const a = message && m4Configured() ? await askM4Twice(bigBrainMessages(message, Array.isArray(q.history) ? q.history : [], lang), t0, 30000) : null;
    const reply = a ? a.text : BUSY[lang];
    return json({ reply, bubbles: reply.split(/\n\n+/).filter(Boolean), source: a ? a.source : "busy" });
  }

  // ── Charts: the demo service draws them from the demo factory; otherwise a clear "no chart" the UI can show.
  if (path === "boss/chart") {
    const d = await demoCall(path, body, t0, 30000, 1);
    if (d) {
      let okChart = true;
      try { const j = JSON.parse(d.text); okChart = !!(j && j.ok !== false && (q.catalog ? Array.isArray(j.charts) && j.charts.length : true)); } catch { okChart = false; }
      if (okChart) return passThrough(d);
    }
    const lang = pickLang(String(q.request || ""), q.lang);
    if (q.catalog) { const cat = chartCatalog(); if (cat) return json(cat, 200, "snapshot"); }
    if (q.key) { const k = chartByKey(String(q.key)); if (k) return json(k, 200, "snapshot"); }
    const c = snapChart(String(q.request || q.question || "")) || forecastChart(String(q.request || q.question || ""));
    if (c) return json(c, 200, "snapshot");
    return json({ ok: false, error: NO_CHART[lang], answer: NO_CHART[lang], source: "busy" }, 200, "none");
  }

  if (path === "sim/view" && q.warm === true) { warmReadings(); return json({ ok: true }, 200, "none"); }
  // ── Read-only data (sim/view screens, pa/skills): one shared reading (readData above). pa/skills then falls back to the
  //    demo's own pa_tasks records, so a PA's Task view always lists its work; sim/view gets a clear 503 for its screen.
  const icom = path === "sim/view" && String(q.module || "") === "icom";
  const post = (path === "sim/view" && q.view === "post") || (path === "pa/skills" && !!q.task_id); // writes are never shared
  if ((path === "sim/view" || path === "pa/skills") && !post) {
    const { chat, ...ask } = q;
    const r = await readData(path, ask, chat === true ? 25000 : 9000);
    if (r) {
      const old = Date.now() - r.at > 120_000, pa = String(q.pa || "all").toLowerCase();
      const v = path === "pa/skills" ? await hrFeed(await withComplianceAlerts(structuredClone(r.v), pa), pa) : chat === true ? { ...r.v, read_at: r.at } : r.v;
      return NextResponse.json(v, { headers: { "x-yai-host": old ? "m4-demo-last" : "m4-demo", "x-yai-read-at": String(r.at) } });
    }
    if (chat === true) return json({ ok: false, error: "no reading" }, 503, "none");
  }
  const d = post ? await demoCall(path, body, t0, q.view === "post" ? 40000 : 9000, 1) : null;
  if (post) forget(icom ? '"icom"' : "pa/skills ");
  if (d && (path === "sim/view" || path === "pa/skills")) {
    // F1–F4 → Buildings A–C (one factory): a safety net for any old F code in an M4 answer
    try {
      let v = remapBuildings(JSON.parse(d.text));
      if (icom && q.view === "post" && v && v.ok !== false) {
        // The teammate's reply is worded in the background: Gemma on Khmer can take 20–40 s, longer than this
        // request should keep the sender waiting. Icom re-reads the chat until the reply appears.
        void icomTeamReply(q, v, Date.now()).catch((err) => console.error("[icom-m4] reply failed:", err instanceof Error ? err.message : String(err)));
        v = { ...v, reply_pending: true };
      }
      return json(v, 200, "m4-demo");
    } catch { /* not JSON: pass it on */ }
  }
  if (d) return passThrough(d);
  if (path === "sim/view") {
    const vid = visitorId(req);
    const v = String(q.module || "") === "icom" ? await icomView(q, vid) : simView(q);
    if (v) return json(v, 200, "snapshot");
  }
  if (path === "pa/skills" && !q.task_id) {
    const pa = String(q.pa || "all").toLowerCase();
    const local = await localSkills(pa, `http://127.0.0.1:${process.env.PORT || 3000}`);
    if (local.tasks?.length) return json(await hrFeed(await withComplianceAlerts(local, pa), pa), 200, "records");
    const snap = snapSkills(pa);
    if (snap) {
      const done = await decidedIds(visitorId(req));
      if (done.size) {
        snap.tasks = (snap.tasks || []).filter((t: { id?: string }) => !done.has(String(t.id)));
        snap.tasks_count = snap.tasks.length;
        snap.approvals_count = snap.tasks.filter((t: { kind?: string }) => t.kind === "approval").length;
        snap.badge = Math.min(snap.badge || 0, snap.tasks_count);
      }
      return json(await hrFeed(await withComplianceAlerts(snap, pa), pa), 200, "snapshot");
    }
    return json(await hrFeed(await withComplianceAlerts(local, pa), pa), 200, "records");
  }
  if (path === "pa/skills" && q.task_id) {
    const r = await localTaskAction(String(q.task_id), String(q.action || ""), q.by);
    if (r.ok) return json(r, 200, "records");
    try {
      const db = await getDb();
      await db.collection("pa_snapshot_decisions").insertOne({ vid: visitorId(req), id: String(q.task_id), action: String(q.action || ""), at: new Date() });
      return json({ ok: true, action: String(q.action || "") }, 200, "snapshot");
    } catch {
      return json(r, 200, "records");
    }
  }
  return NextResponse.json(
    { ok: false, error: "This data is not available right now. Please try again in a moment." },
    { status: 503, headers: { "x-yai-host": DEMO_BASE ? "m4-demo-down" : "m4-demo-unset" } }
  );
}
