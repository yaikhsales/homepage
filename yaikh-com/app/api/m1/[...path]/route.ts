/* /api/m1/<path> — same-origin proxy to the M1 guard (llm.ggmt.sg).
 *
 * Why this exists: the /experience bundle used to call the guard directly,
 * which meant REACT_APP_M1_LLM_TOKEN was compiled into public JavaScript —
 * anyone reading the bundle could call the M1. The browser now calls this
 * route instead; the bearer token stays on the server.
 *
 * Env (server-only):
 *   M1_LLM_URL    e.g. https://llm.ggmt.sg
 *   M1_LLM_TOKEN  bearer token for the guard
 *
 * Since 2026-12-16 v1/chat/completions goes to the M4 first when
 * AI_LLM_URL / AI_LLM_TOKEN are set, with the M1 as backup — see lib/ai-host.ts.
 * Everything else stays on the M1.
 *
 * Only the guard routes the app actually uses are forwarded; anything else
 * gets a 404 so this cannot be used as an open relay.
 */

import { NextResponse } from "next/server";
import { askM4, m4Configured, type AiMessage } from "@/lib/ai-host";
import { paQueryOnM4 } from "@/lib/ai-chat";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const M1_URL = (process.env.M1_LLM_URL || "").replace(/\/$/, "");
const M1_TOKEN = process.env.M1_LLM_TOKEN || "";
const TIMEOUT_MS = Number(process.env.M1_LLM_TIMEOUT_MS || 20000);

const ALLOWED = new Set([
  "pa/query",
  "boss/query",
  "boss/chart",
  "v1/chat/claude",
  "v1/chat/completions",
  "sim/view", // read-only screens over the simulated factory (MRP sub-modules)
  "pa/skills", // read-only: each PA's alerts, reminders and forecasts ("all" for Big Brain)
]);

const PA_NAME: Record<string, string> = {
  hr: "HR PA", accounting: "Accounting PA", admin: "Admin PA", sales: "Sales PA", csr: "CSR PA", shipping: "Shipping PA", mrp: "MRP PA",
  qa: "QA PA", production: "Production PA", ce: "CE PA", ytm: "YTM PA", "4dp": "4DP PA", ypi: "YPI PA", social: "Social PA",
};
const LANG_NAME: Record<string, string> = { km: "Khmer", zh: "Chinese", en: "English" };

/** System + history + "FACTS … QUESTION" — the same prompt shape mac.tl sends to its M4 worker. */
function factsMessages(q: { pa?: string; question?: string; facts?: string; lang?: string; page?: { page?: string; month?: string | null }; history?: { from?: string; text?: string }[] }): AiMessage[] {
  const pa = PA_NAME[String(q.pa).toLowerCase()] || "PA";
  const lang = LANG_NAME[String(q.lang || "en")] || "English";
  const sys =
    `You are the ${pa} of TEST FACTORY CO LTD, a demo garment factory in Cambodia (all people and figures are fake demo data). ` +
    `The person is on the page "${String(q.page?.page || "dashboard").slice(0, 60)}".\n` +
    `RULES: answer ONLY from FACTS. Use the figures exactly as written — never round, change or invent numbers, names or dates. ` +
    `If FACTS do not cover the question, say so in one line and name the page that has it. Short: 2–8 lines, bullets welcome. ` +
    `Reply in ${lang}${lang === "Khmer" ? " (keep names, codes and $ amounts as written)" : ""}.`;
  const history: AiMessage[] = (q.history || []).slice(-6).map((h) => ({ role: h.from === "user" ? "user" : "assistant", content: String(h.text || "").slice(0, 600) }));
  return [
    { role: "system", content: sys },
    ...history,
    { role: "user", content: `FACTS:\n${String(q.facts).slice(0, 9000)}\n\nQUESTION (${lang}): ${String(q.question).slice(0, 800)}` },
  ];
}

export async function POST(req: Request, { params }: { params: { path: string[] } }) {
  const path = (params.path || []).join("/");

  if (!ALLOWED.has(path)) {
    return NextResponse.json({ ok: false, error: "Unknown route." }, { status: 404 });
  }
  const body = await req.text();

  // Generic chat: the M4 first, the M1 as backup. Reply in the OpenAI shape the chat expects.
  if (path === "v1/chat/completions" && m4Configured()) {
    let messages: AiMessage[] = [];
    try {
      const parsed = JSON.parse(body) as { messages?: AiMessage[] };
      messages = (parsed.messages || []).filter((m) => m && typeof m.content === "string");
    } catch {}
    const a = messages.length ? await askM4(messages, 30000) : null;
    if (a) {
      return NextResponse.json(
        { choices: [{ message: { role: "assistant", content: a.text } }], model: a.model, source: a.source },
        { headers: { "x-yai-host": "m4" } }
      );
    }
  }

  // M4 method (mac.tl, 2026-12-17): the PA sends a FACTS block built from its module's own records and the page
  // the person is on; the M4 only words the answer from those facts. No FACTS → the older paths below.
  if (path === "pa/query" && m4Configured()) {
    try {
      const q = JSON.parse(body) as { pa?: string; question?: string; facts?: string; lang?: string; page?: { page?: string; month?: string | null }; history?: { from?: string; text?: string }[] };
      if (q.facts && q.question && q.pa) {
        const a = await askM4(factsMessages(q), 55000);
        if (a) return NextResponse.json({ answer: a.text, model: a.model, source: a.source }, { headers: { "x-yai-host": "m4" } });
        return NextResponse.json({ ok: false, error: "The Yai Mac is busy." }, { status: 503 });
      }
    } catch (err) {
      console.error("[api/m1/pa/query] facts path failed:", err instanceof Error ? err.message : String(err));
    }
  }

  // PA questions: the M4 answers from the PA's own Mongo data; the M1 (pa_docs retrieval) is the backup.
  if (path === "pa/query" && m4Configured()) {
    try {
      const q = JSON.parse(body) as { pa?: string; question?: string; history?: { from?: string; text?: string }[] };
      const history = (q.history || []).map((h) => ({ role: h.from === "user" ? "user" : "model", text: String(h.text || "") }) as const);
      const a = q.pa && q.question ? await paQueryOnM4(String(q.pa).toLowerCase(), String(q.question), history) : null;
      if (a) return NextResponse.json({ answer: a.text, model: a.model, source: a.source }, { headers: { "x-yai-host": "m4" } });
    } catch (err) {
      console.error("[api/m1/pa/query] M4 path failed:", err instanceof Error ? err.message : String(err));
    }
  }

  if (!M1_URL || !M1_TOKEN) {
    console.error("[api/m1] M1_LLM_URL / M1_LLM_TOKEN are not set");
    return NextResponse.json(
      { ok: false, error: "The assistant is unavailable right now. Please try again in a moment." },
      { status: 503 }
    );
  }

  // One silent retry on a failed read. The screens that draw the simulated
  // factory (YWIP, FC, HR, 4DP …) render whatever comes back, so a single
  // blip — a guard restart, a dropped tunnel — used to paint a page of zeros
  // in front of whoever was watching. Reads are idempotent, so trying again
  // after a short pause costs nothing and removes almost all of them.
  // Anything that generates an answer is NOT retried: it is slow, it costs
  // model time, and a second identical question is not free.
  const RETRYABLE = path === "sim/view" || path === "pa/skills";

  const ctl = new AbortController();
  // Big Brain's boss/query runs entirely on the local Qwen model (route, answer per PA, merge), which takes
  // longer than a single PA answer; give it up to 55 s inside the 60 s function limit. pa/query is local Qwen
  // only since 2026-10-07 (no Claude per question), so it gets the same room.
  const slow = path === "boss/query" || path === "boss/chart" || path === "pa/query";
  const timer = setTimeout(() => ctl.abort(), slow ? Math.max(TIMEOUT_MS, 55000) : TIMEOUT_MS);
  try {
    const call = () =>
      fetch(`${M1_URL}/${path}`, {
        method: "POST",
        signal: ctl.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${M1_TOKEN}`,
        },
        body,
      });

    let upstream = await call();
    let text = await upstream.text();

    if (!upstream.ok && RETRYABLE) {
      console.error(`[api/m1/${path}] upstream ${upstream.status}, retrying once: ${text.slice(0, 200)}`);
      await new Promise((r) => setTimeout(r, 1200));
      upstream = await call();
      text = await upstream.text();
    }

    if (!upstream.ok) {
      // Upstream detail is for us, not for the visitor.
      console.error(`[api/m1/${path}] upstream ${upstream.status}: ${text.slice(0, 300)}`);
      return NextResponse.json(
        { ok: false, error: "The assistant is unavailable right now. Please try again in a moment." },
        { status: 503 }
      );
    }
    return new NextResponse(text, {
      status: 200,
      headers: { "Content-Type": upstream.headers.get("content-type") || "application/json" },
    });
  } catch (err) {
    console.error(`[api/m1/${path}]`, err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { ok: false, error: "The assistant is unavailable right now. Please try again in a moment." },
      { status: 503 }
    );
  } finally {
    clearTimeout(timer);
  }
}
