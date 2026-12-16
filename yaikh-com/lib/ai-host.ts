/* Yai's AI on the Mac mini M4 (Gamini, 2026-12-16).
 *
 * The M4 runs Gemma 4 12B (Khmer, English, Chinese) and Apple's on-device
 * model (fast, no Khmer). It opens no port: it pulls jobs from Yai Cloud
 * (mac.tl.yaikh.com). yaikh.com hands a question to Yai Cloud's ask API and
 * waits for the M4's answer.
 *
 * What goes to the M4: chat with a system prompt + data block
 * (v1/chat/completions, and the server-side PA chat in lib/ai-chat.ts).
 * What stays on the M1 guard: pa/query (its pa_docs retrieval lives there),
 * Big Brain (boss/*, v1/chat/claude) and the data routes (sim/view,
 * pa/skills). If the M4 is unset, slow or down, the M1 answers as before.
 *
 * Env (server-only):
 *   AI_LLM_URL     Yai Cloud ask endpoint, e.g. https://mac.tl.yaikh.com/api/ai/ask
 *   AI_LLM_TOKEN   = YAIKH_AI_TOKEN on Yai Cloud
 *   AI_LLM_TIMEOUT_MS  how long to wait for the M4 (default 50 s)
 */

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };
export type M4Answer = { text: string; model: string; source: string; ms?: number };

const URL_ = (process.env.AI_LLM_URL || "").replace(/\/$/, "");
const TOKEN = process.env.AI_LLM_TOKEN || "";
const TIMEOUT_MS = Number(process.env.AI_LLM_TIMEOUT_MS || 50000);

// Gemma on the M4 runs with an 8k-token window (prompt + answer). Keep the
// whole prompt well inside it; Khmer costs about 3x the tokens of English.
const MAX_PROMPT_CHARS = 14000;

export const m4Configured = () => !!(URL_ && TOKEN);

export function langOf(text: string): "km" | "zh" | "en" {
  if (/[ក-៿]/.test(text)) return "km";
  if (/[一-鿿]/.test(text)) return "zh";
  return "en";
}

/** Trim the longest system message so the whole prompt fits the M4's window. */
function fit(messages: AiMessage[]): AiMessage[] {
  const total = () => messages.reduce((n, m) => n + m.content.length, 0);
  if (total() <= MAX_PROMPT_CHARS) return messages;
  const out = messages.map((m) => ({ ...m }));
  const sys = out.filter((m) => m.role === "system").sort((a, b) => b.content.length - a.content.length)[0];
  if (sys) {
    const over = out.reduce((n, m) => n + m.content.length, 0) - MAX_PROMPT_CHARS;
    sys.content = sys.content.slice(0, Math.max(2000, sys.content.length - over - 40)) + "\n…(data trimmed)";
  }
  // Still too long: drop the oldest history turns, keep the first system and the last user message.
  while (out.reduce((n, m) => n + m.content.length, 0) > MAX_PROMPT_CHARS && out.length > 2) out.splice(1, 1);
  return out;
}

/** Ask the M4. Returns null on any failure so the caller can fall back to the M1. */
export async function askM4(messages: AiMessage[], budgetMs = TIMEOUT_MS): Promise<M4Answer | null> {
  if (!m4Configured()) return null;
  const msgs = fit(messages);
  const lastUser = [...msgs].reverse().find((m) => m.role === "user")?.content || "";
  const lang = langOf(lastUser);
  const size = msgs.reduce((n, m) => n + m.content.length, 0);
  // Short English/Chinese questions go to Apple (~1.5 s); everything else to Gemma.
  const engine = lang !== "km" && size < 3000 ? "apple" : undefined;
  try {
    const res = await fetch(URL_, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(Math.min(budgetMs, TIMEOUT_MS)),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ messages: msgs, lang, ...(engine ? { engine } : {}) }),
    });
    if (!res.ok) {
      console.error(`[ai-host] M4 ask → ${res.status}`);
      return null;
    }
    const d = (await res.json()) as { text?: string; model?: string; source?: string; ms?: number };
    const text = typeof d?.text === "string" ? d.text.trim() : "";
    if (!text) return null;
    return { text, model: d.model || "m4", source: `m4/${d.source || d.model || "local"}`, ms: d.ms };
  } catch (err) {
    console.error("[ai-host] M4 ask failed:", err instanceof Error ? err.message : String(err));
    return null;
  }
}
