/* Chat helper for the Yai PA agents — runs on our own M1 (llm.ggmt.sg).
 *
 * Flow:
 *   1. Caller passes paSlug + user message (+ optional chat history).
 *   2. We look up the PA's config (collections it owns + system prompt).
 *   3. Fetch the most recent N docs from each owned collection. Attachments
 *      are stripped (base64 images would blow the token budget).
 *   4. Ask the M1 guard, in order:
 *        a. POST /pa/query          — the PA-aware, Mongo-grounded route.
 *        b. POST /v1/chat/completions — generic chat, with the PA system
 *           prompt + the data block as the system message.
 *      Whichever answers first wins. There is no third-party fallback: if
 *      the M1 is down the caller gets an error and shows "unavailable".
 *
 * Google Gemini was removed on 2026-09-29 — Yai runs its own models.
 *
 * Env (server-only, never REACT_APP_/NEXT_PUBLIC_):
 *   M1_LLM_URL    e.g. https://llm.ggmt.sg
 *   M1_LLM_TOKEN  bearer token for the FastAPI guard
 *   M1_LLM_MODEL  optional, defaults to qwen2.5-3b-instruct
 */

import { getDb } from "@/lib/mongo";
import { getPaConfig, type PaConfig } from "@/lib/pa-mapping";
import { askM4, m4Configured, langOf } from "@/lib/ai-host";
import { packRecords, type PaRecords } from "@/lib/pa-context";

/* Demo-data honesty: some retrieval rows are static sample facts frozen on
 * 2026-09-06 (machine downtime, day plans, YTD costs…). The PAs must never
 * present them as live figures, and must never name real client brands. */
const DATA_HONESTY_GUARD =
  "IMPORTANT: Any dated operational figures in your reference data (e.g. from 2026-09-06) are STATIC SAMPLE DATA for demonstration, not live readings — when you cite one, say it is sample data, never call it today's number. " +
  "Never name real customer or buyer brands in answers; say 'a buyer' or 'a client brand' instead. " +
  // Gamini 2026-12-16: the demo company every PA works for.
  "The factory you work for is TEST FACTORY CO LTD; use that name whenever you refer to the company.";

const M1_URL = (process.env.M1_LLM_URL || "").replace(/\/$/, "");
const M1_TOKEN = process.env.M1_LLM_TOKEN || "";
const M1_MODEL = process.env.M1_LLM_MODEL || "qwen2.5-3b-instruct";
// 32s: /pa/query worst case is ~15s Claude wait + ~5s Qwen fallback + network.
const M1_TIMEOUT_MS = Number(process.env.M1_LLM_TIMEOUT_MS || 32000);
const MAX_OUTPUT_TOKENS = 1024;

export type ChatMessage = {
  role: "user" | "model";
  text: string;
};

export type ChatRequest = {
  paSlug: string;
  message: string;
  history?: ChatMessage[];
};

export type ChatResult = {
  ok: true;
  reply: string;
  model: string;
  /** Which engine actually answered on the M1: "claude" | "qwen-fallback" |
   *  "v1-completions" — passed through so the Claude claim stays checkable. */
  source?: string;
  contextStats: {
    collection: string;
    count: number;
  }[];
  usage?: {
    promptTokens?: number;
    candidatesTokens?: number;
    totalTokens?: number;
  };
};

/** Thrown when the M1 cannot answer. The route turns this into a neutral
 *  "assistant unavailable" for the browser — provider detail stays in the log. */
export class AssistantUnavailableError extends Error {
  constructor(public readonly detail: string) {
    super("assistant-unavailable");
    this.name = "AssistantUnavailableError";
  }
}

function requireM1(): void {
  if ((!M1_URL || !M1_TOKEN) && !m4Configured()) {
    throw new AssistantUnavailableError(
      "M1_LLM_URL / M1_LLM_TOKEN are not set (Railway → yaikh-com → Variables)."
    );
  }
}

async function postM1(path: string, body: unknown): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), M1_TIMEOUT_MS);
  try {
    return await fetch(`${M1_URL}${path}`, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${M1_TOKEN}`,
      },
      body: JSON.stringify(body),
    });
  } finally {
    clearTimeout(timer);
  }
}

/** The whole prompt, persona included: about what Gemma on the M4 answers in 20–30 s (see lib/pa-context.ts). */
const PROMPT_CHARS = 6200;
const MIN_BLOCK_CHARS = 2200;

/** Earlier turns, short: enough to follow "and last month?". */
const shortHistory = (h: ChatMessage[] | undefined) => (h || []).slice(-4).map((m) => ({ ...m, text: m.text.slice(0, 300) }));

async function buildMongoContext(
  cfg: PaConfig,
  req: Pick<ChatRequest, "message" | "history">
): Promise<{ block: string; stats: { collection: string; count: number }[] }> {
  const db = await getDb();
  const sets: PaRecords[] = await Promise.all(cfg.collections.map(async (name) => {
    const [docs, total] = await Promise.all([
      db.collection(name).find({}).sort({ date: -1, no: -1, createdAt: -1 }).limit(cfg.contextLimitPerCollection).toArray(),
      db.collection(name).estimatedDocumentCount(),
    ]);
    return { name, docs, total: Math.max(total, docs.length) };
  }));
  const used = cfg.systemPrompt.length + DATA_HONESTY_GUARD.length + req.message.length
    + shortHistory(req.history).reduce((n, m) => n + m.text.length, 0);
  return {
    block: packRecords(sets, req.message, Math.max(MIN_BLOCK_CHARS, PROMPT_CHARS - used)),
    stats: sets.map((s) => ({ collection: s.name, count: s.docs.length })),
  };
}

/** a. /pa/query — the guard's PA-aware route (grounded on rag_index.pa_docs). */
async function askPaQuery(
  paSlug: string,
  req: ChatRequest
): Promise<{ reply: string; model: string; source?: string } | null> {
  try {
    const r = await postM1("/pa/query", {
      pa: paSlug,
      question: req.message,
      history: (req.history || []).slice(-6).map((m) => ({
        from: m.role === "user" ? "user" : "bot",
        text: m.text,
      })),
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { answer?: string; model?: string; source?: string };
    const answer = typeof data?.answer === "string" ? data.answer.trim() : "";
    return answer
      ? { reply: answer, model: data.model || "m1/pa-query", source: data.source }
      : null;
  } catch {
    return null;
  }
}

/** b. /v1/chat/completions — generic chat with the PA prompt + data block. */
async function askCompletions(
  cfg: PaConfig,
  block: string,
  req: ChatRequest
): Promise<{ reply: string; model: string; usage?: ChatResult["usage"] }> {
  const messages = [
    { role: "system", content: `${cfg.systemPrompt}\n\n${DATA_HONESTY_GUARD}\n\n${block}` },
    ...(req.history || []).slice(-10).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: req.message },
  ];

  const r = await postM1("/v1/chat/completions", {
    model: M1_MODEL,
    messages,
    temperature: 0.4,
    max_tokens: MAX_OUTPUT_TOKENS,
  });

  if (!r.ok) {
    throw new AssistantUnavailableError(`M1 /v1/chat/completions returned ${r.status}`);
  }

  const data = (await r.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };
  const reply = data?.choices?.[0]?.message?.content?.trim() ?? "";
  if (!reply) {
    throw new AssistantUnavailableError("M1 returned an empty completion");
  }
  return {
    reply,
    model: data.model || M1_MODEL,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          candidatesTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
  };
}

async function askPaOnM4(cfg: PaConfig, block: string, req: ChatRequest, budgetMs?: number) {
  return askM4([
    { role: "system", content: `${cfg.systemPrompt}\n\n${DATA_HONESTY_GUARD}\n\n${block}` },
    ...shortHistory(req.history).map((m) => ({
      role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
      content: m.text,
    })),
    { role: "user", content: req.message },
  ], budgetMs);
}

/** For the /api/m1/pa/query proxy: answer a PA question on the M4 from that
 * PA's Mongo data. null = unknown PA or the M4 did not answer (use the M1). */
export async function paQueryOnM4(paSlug: string, question: string, history: ChatMessage[], budgetMs?: number) {
  const cfg = getPaConfig(paSlug);
  if (!cfg || !m4Configured()) return null;
  const { block } = await buildMongoContext(cfg, { message: question, history });
  return askPaOnM4(cfg, block, { paSlug, message: question, history }, budgetMs);
}

export async function runChat(req: ChatRequest): Promise<ChatResult> {
  const cfg = getPaConfig(req.paSlug);
  if (!cfg) {
    throw new Error(`Unknown PA slug: ${req.paSlug}`);
  }

  requireM1();
  const { block, stats } = await buildMongoContext(cfg, req);

  // The M4 only (the M1 is retired), then a short reply in the asker's language. Never an error: the chat box must
  // stay usable. A second try only after a call that failed at once: after a timeout the M4 is still working on the
  // first question, and it answers one at a time, so asking again only makes both late.
  const t0 = Date.now();
  let a = await askPaOnM4(cfg, block, req, 50000);
  if (!a && Date.now() - t0 < 8000) a = await askPaOnM4(cfg, block, req, 40000);
  if (a) return { ok: true, reply: a.text, model: a.model, source: a.source, contextStats: stats };
  if (!M1_URL || !M1_TOKEN || /m1-guard|llm\.ggmt\.sg/.test(M1_URL)) {
    const l = langOf(req.message);
    const busy = l === "km" ? "ម៉ាស៊ីន Yai កំពុងរវល់ពេលនេះ។ សូមផ្ញើសំណួរម្តងទៀតបន្តិចទៀត។" : l === "zh" ? "Yai Mac 现在很忙，请稍后再问一次。" : "The Yai Mac is busy right now. Please ask again in a moment.";
    return { ok: true, reply: busy, model: "none", source: "busy", contextStats: stats };
  }

  const grounded = await askPaQuery(req.paSlug, req);
  if (grounded) {
    return { ok: true, reply: grounded.reply, model: grounded.model, source: grounded.source, contextStats: stats };
  }

  const completion = await askCompletions(cfg, block, req);
  return {
    ok: true,
    reply: completion.reply,
    source: "v1-completions",
    model: completion.model,
    contextStats: stats,
    usage: completion.usage,
  };
}
