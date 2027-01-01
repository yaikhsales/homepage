/* POST /api/exam-students/practice — the live AI of our practices. One of:
 *   { kind: "open", text, lang }       warm-up, last step: the student asks what they already know → { ok, text }
 *   { kind: "answer", q, text, lang }  step "qa": is this typed answer right?   → { ok, right: true | false | null }
 *   { kind: "review", text, lang }     last step: what is clear in the student's own prompt, what is missing → { ok, text }
 *   { kind: "ask", text, lang }        practice 2, last step: the student asks the shop's helper → { ok, text }
 *   { kind: "rithy", text, lang }      practice 3: the student's own question to Rithy → { ok, text }
 *   { kind: "prompt", text, lang }     lesson 291895: the student's own prompt, answered as it is → { ok, text }
 * The M4 is one Mac mini that also answers the rest of yaikh.com. So one question runs at a time and each student has a
 * limit in an hour. Without an answer (null, "") the page goes on with prepared ones: the practice never waits for the AI.
 * The student's text is not stored. */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COFFEE } from "@/app/claude-exam/training/coffee-shop/content";
import { STUDY_LANGS } from "@/lib/exam-plan";
import { acceptedStudent } from "@/lib/exam-students";
import { coach, helperAnswer, openAnswer, promptAnswer, rithyAnswer, sameMeaning } from "@/lib/practice-coach";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const LIMIT = { answer: 20, review: 5, ask: 5, open: 5, rithy: 10, prompt: 6 } as const;
const QUESTIONS = COFFEE.steps.find((s) => s.id === "qa")!.questions!;

/* In memory: the site runs as one instance. */
const used = new Map<string, number[]>();
let running = false;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "", lang = STUDY_LANGS.find((l) => l === body?.lang);
  const kind = Object.keys(LIMIT).find((k) => k === body?.kind) as keyof typeof LIMIT | undefined;
  const question = Number.isInteger(body?.q) ? QUESTIONS[body.q] : undefined;
  if (!kind || !lang || text.length < (kind === "answer" ? 2 : 5) || text.length > { answer: 400, review: 800, ask: 300, open: 300, rithy: 200, prompt: 600 }[kind] || (kind === "answer" && !question)) return reply({ ok: false, error: "text" }, 400);
  const none = kind === "answer" ? { ok: true, right: null } : { ok: true, text: "" };
  try {
    const s = await acceptedStudent(cookies());
    if (!s) return reply({ ok: false, error: "unauthorized" }, 401);
    const key = `${kind} ${s.no}`, mine = (used.get(key) || []).filter((t) => Date.now() - t < 3600e3);
    if (running || mine.length >= LIMIT[kind]) return reply(none);
    running = true;
    try {
      if (used.size > 4000) used.clear();
      used.set(key, [...mine, Date.now()]);
      if (kind === "review") return reply({ ok: true, text: await coach(text, lang) });
      if (kind === "open") return reply({ ok: true, text: await openAnswer(text) });
      if (kind === "prompt") return reply({ ok: true, text: await promptAnswer(text) });
      if (kind === "rithy") return reply({ ok: true, text: await rithyAnswer(text) });
      if (kind === "ask") return reply({ ok: true, text: await helperAnswer(text) });
      return reply({ ok: true, right: await sameMeaning(question!.q[0], question!.a[question!.right][0], `${COFFEE.start.text[0]} Menu: ${COFFEE.menu.map((m) => m[0]).join(", ")}`, text, lang) });
    } finally { running = false; }
  } catch (e) {
    console.error("[practice]", e instanceof Error ? e.message : e);
    return reply({ ok: false, error: "server" }, 503);
  }
}
