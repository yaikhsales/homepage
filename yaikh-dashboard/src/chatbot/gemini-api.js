// Gemini API Integration for Yaikh Dashboard
// IMPORTANT: Never hard-code API keys or tokens in frontend code.
const GEMINI_MODEL = "gemini-2.5-flash"; // Using gemini-2.5-flash model

/* Google Gemini was removed on 2026-09-29 — Yai runs on its own M1
 * (llm.ggmt.sg). No provider key belongs in browser code: anything reachable
 * here ships inside the public bundle. The direct-to-Google helpers below are
 * kept as stubs so their call sites keep compiling while they are unwired. */
const ASSISTANT_UNAVAILABLE =
  "The assistant is unavailable right now. Please try again in a moment.";

/* Retired. Kept only so the unreachable Google code below still resolves;
 * calling it is a bug, not a config problem. */
const getGeminiApiKey = () => {
  throw new Error("Google Gemini was removed from Yai — use the M1 route.");
};

/* The legacy Cloud Run agent was retired 2026-09-29 (endpoint returns 404).
 * No URL for it belongs in the bundle; callers get the unavailable text
 * immediately instead of waiting out a doomed fetch. */

/* ─── M1 local LLM (LM Studio via cloudflared tunnel + FastAPI guard) ───
 * The browser talks to the guard through yaikh-com's same-origin proxy
 * (/api/m1/<route>), which holds the bearer token server-side. Nothing
 * secret may live here: CRA compiles every REACT_APP_* value into the
 * public bundle, which is how the old token ended up readable on the web.
 * REACT_APP_M1_LLM_URL still overrides the proxy for local dev. */
const M1_LLM_URL   = process.env.REACT_APP_M1_LLM_URL   || "/api/m1";
const M1_LLM_TOKEN = "";   // sent by the proxy, never by the browser
const M1_LLM_MODEL = process.env.REACT_APP_M1_LLM_MODEL || "";  // server chooses when empty
const M1_LLM_TIMEOUT_MS = 58000;   // the M4 (Gemma) can take 5–50 s; the server answers within 55 s (2026-12-21)
const M1_COOLDOWN_MS    = 60000;   // if M1 fails, skip it for 60s
const PA_QUERY_TIMEOUT_MS = 58000; // pa/query waits for the M4 (proxy budget 55 s)

let m1SkipUntil = 0;

/* When the premium brain (Claude) is NOT the engine that answered — it is
 * down, out of credits, or over capacity and the guard served the weaker
 * Qwen fallback — the sales page must not show the degraded answer. Show a
 * calm, on-brand "busy, back shortly" line instead. Trilingual by the flag. */
const HOLDING_MESSAGE = {
  en: "Our training servers are under heavy load right now — give us a moment and we'll be right back with you.",
  km: "ម៉ាស៊ីនបម្រើបណ្តុះបណ្តាលរបស់យើងកំពុងដំណើរការធ្ងន់ខ្លាំងនៅពេលនេះ — សូមរង់ចាំបន្តិច យើងនឹងត្រឡប់មកវិញក្នុងពេលឆាប់ៗ។",
  zh: "我们的训练服务器当前负载较重 — 请稍等片刻，我们马上回来为您服务。",
};
const holdingMessage = () => {
  let lang = "en";
  try { lang = (localStorage.getItem("app-language") || "en").toLowerCase().slice(0, 2); } catch { /* private mode */ }
  return HOLDING_MESSAGE[lang] || HOLDING_MESSAGE.en;
};
// A response is "premium" only when Claude itself answered. Anything else
// (qwen-fallback, missing source) is the degraded path we mask.
const isClaude = (src) => src === "claude" || src === "claude-haiku-4-5";
// Since 2026-10-07 the PAs and Big Brain answer with local Qwen + exact records, never Claude per question
// (Gamini: runtime Claude is for real clients only). These are the guard's real answer sources; requiring
// "claude" here made every PA chat say "unavailable". Only an empty or failed answer is masked now.
const ANSWER_SOURCES = new Set(["claude", "claude-haiku-4-5", "qwen", "direct", "direct+qwen", "qwen+claude",
  "claude-backup", "qwen-fallback", "records-only", "busy"]);
// "m4/…" = answered on the Mac mini M4 (Gemma 4 12B or Apple on-device), since 2026-12-16.
const isAnswerSource = (src) => !src || ANSWER_SOURCES.has(String(src)) || String(src).startsWith("m4/");

/* ─── Big Brain / PA skills: Alerts · Reminders · Forecasts ─────────────
 * POST /api/m1/pa/skills {pa}. pa:"all" = Big Brain (every dept merged, each
 * item carries "dept"); pa:"<slug>" = one department. Pure structured data —
 * NO Claude. Until the M1 route is live it 404s, so we fall back to a sample
 * (all data is simulated:true anyway) so the UI renders. */
// the sample's reminders are always dated today (local), so "Today" never lists stale dates
const STUB_TODAY = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const SKILLS_STUB = (pa = "all") => ({
  ok: true, pa, as_of: new Date().toISOString(), simulated: true, badge: 2,
  alerts: [
    { id: "4dp-ypi-YAIAA7", dept: "4dp", label: "YAIAA7 — sample rejected, cutting may slip 7 days", count: 1, severity: "red", refs: ["YAIAA7"], link: "/dashboard/4dp/master-plan" },
    { id: "qa-aql-YAIBB2", dept: "qa", label: "YAIBB2 — AQL 2.5 fail on final, 1 lot held", count: 1, severity: "red", refs: ["YAIBB2"], link: "/dashboard/yqms/dashboard" },
    { id: "ytm-pm-L05", dept: "ytm", label: "Line 5 — PM overdue 2 days", count: 1, severity: "amber", refs: ["L05"], link: "/dashboard/ytm" },
  ],
  reminders: [
    { id: "4dp-ppm-YAIAA3", dept: "4dp", type: "meeting", title: "PP meeting — YAIAA3", when: STUB_TODAY(), time: "morning", from: null, refs: ["YAIAA3"], link: "/dashboard/4dp/line-plan-ta" },
    { id: "hr-train-wrap", dept: "hr", type: "training", title: "WRAP refresher — cutting team", when: STUB_TODAY(), time: "afternoon", from: null, refs: [], link: "/dashboard/yhr" },
    { id: "mrp-q-ypi", dept: "mrp", type: "question", title: "YPI asks: fabric ETA for YAICC1?", when: STUB_TODAY(), time: null, from: "ypi", refs: ["YAICC1"], link: "/dashboard/mrp/board" },
  ],
  forecasts: [
    { id: "4dp-late-starts", dept: "4dp", metric: "Orders likely to start late", value: 3, unit: "orders", trend: "up", text: "3 orders may start late: YAIAA7 (+7d), YAIAA34 (+4d), YAIAA15 (+1d).", chart: { type: "bar", x: ["YAIAA7", "YAIAA34", "YAIAA15"], y: [7, 4, 1], unit: "days" }, link: "/dashboard/4dp/master-plan" },
    { id: "ce-eff-week", dept: "ce", metric: "Line efficiency trend", value: 78, unit: "%", trend: "down", text: "Average line efficiency drifting down this week; Line 5 the biggest drag.", chart: { type: "line", x: ["Mon", "Tue", "Wed", "Thu"], y: [82, 80, 79, 78], unit: "%" }, link: "/dashboard/ce" },
  ],
});

export const getSkills = async (pa = "all") => {
  if (!M1_LLM_URL) return SKILLS_STUB(pa);
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/pa/skills`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pa }),
    });
    clearTimeout(timer);
    if (!r.ok) return SKILLS_STUB(pa); // route not live yet → sample
    const data = await r.json();
    return data && data.ok ? data : SKILLS_STUB(pa);
  } catch {
    return SKILLS_STUB(pa);
  }
};

/**
 * Call the M1 Mac mini's LM Studio via the FastAPI guard on cloudflared.
 * Returns null on any failure (network, non-200, bad payload) so the caller
 * can transparently fall through to Gemini.
 */
export const generateM1LocalResponse = async (
  userMessage,
  botName = "Yai",
  botContext = "",
  chatHistory = [],
) => {
  if (!M1_LLM_URL) return null;
  if (Date.now() < m1SkipUntil) return null;
  try {
    const systemMsg = botContext && botContext.length > 500
      ? botContext
      : `You are ${botName}, an AI assistant for the Yaikh platform.${botContext ? " Your specific role: " + botContext : ""} Keep responses SHORT and CONCISE (2-4 sentences unless asked). Be direct.`;
    const messages = [{ role: "system", content: systemMsg }];
    // OpenAI-format history conversion
    chatHistory.slice(-10).forEach((msg) => {
      messages.push({
        role: msg.from === "user" ? "user" : "assistant",
        content: typeof msg.text === "string" ? msg.text : String(msg.text ?? ""),
      });
    });
    messages.push({ role: "user", content: String(userMessage ?? "") });

    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), M1_LLM_TIMEOUT_MS);
    const response = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/v1/chat/completions`, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(M1_LLM_MODEL ? { model: M1_LLM_MODEL } : {}),
        messages,
        temperature: 0.7,
        max_tokens: 512,
      }),
    });
    clearTimeout(timer);
    if (!response.ok) {
      console.warn("M1 LLM non-200:", response.status);
      m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
      return null;
    }
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) {
      console.warn("M1 LLM empty payload");
      m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
      return null;
    }
    return text.trim();
  } catch (err) {
    console.warn("M1 LLM error, falling back to Gemini:", err?.message || err);
    m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
    return null;
  }
};

/**
 * Preferred router — tries the M1 local model first, falls back to Gemini
 * on any failure. Callers get the same signature as generateDirectGeminiResponse.
 */
export const generateChatResponse = async (
  userMessage,
  botName = "Yai 2",
  botContext = "",
  chatHistory = [],
) => {
  const local = await generateM1LocalResponse(userMessage, botName, botContext, chatHistory);
  if (local != null) return local;
  return generateDirectGeminiResponse(userMessage, botName, botContext, chatHistory);
};

/* ─── /pa/query — grounded PA answer over Mongo pa_docs ────────────── */
export const generatePAResponse = async (pa, userMessage, chatHistory = [], visitor = "") => {
  if (!M1_LLM_URL) return holdingMessage();
  if (Date.now() < m1SkipUntil) return holdingMessage();
  try {
    const ctl = new AbortController();
    // The M4 (Gemma) answers a PA question in 5–50 s; the old 12 s cut-off showed "heavy load" for every PA.
    const timer = setTimeout(() => ctl.abort(), PA_QUERY_TIMEOUT_MS);
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/pa/query`, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pa: String(pa || "").toLowerCase(),
        question: String(userMessage ?? ""),
        history: (chatHistory || []).slice(-6).map((m) => ({
          from: m.from === "user" ? "user" : "bot",
          text: typeof m.text === "string" ? m.text : String(m.text ?? ""),
        })),
        visitor: visitor || undefined,
      }),
    });
    clearTimeout(timer);
    if (!r.ok) { m1SkipUntil = Date.now() + M1_COOLDOWN_MS; return holdingMessage(); }
    const data = await r.json();
    // Any real answer from the guard ships (exact records, or Qwen worded and number-checked).
    if (!isAnswerSource(data?.source)) return holdingMessage();
    return typeof data?.answer === "string" ? data.answer.trim() : holdingMessage();
  } catch (err) {
    console.warn("PA query error:", err?.message || err);
    m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
    return holdingMessage();
  }
};

/**
 * Convenience wrapper for the 13 PA bots. Tries /pa/query first (Mongo-grounded
 * answer), falls back to generic /v1/chat/completions on M1, then Gemini.
 * `paIdOrSlug` accepts either the botId ("accounting-bot") or the raw slug
 * ("accounting"). Returns a string reply.
 */
export const generatePAOrChat = async (
  paIdOrSlug,
  userMessage,
  botName = "PA",
  botContext = "",
  chatHistory = [],
  visitor = "",
) => {
  const slug = String(paIdOrSlug || "").toLowerCase().replace(/-bot$/, "");
  const grounded = await generatePAResponse(slug, userMessage, chatHistory, visitor);
  if (grounded != null) return grounded;
  return generateChatResponse(userMessage, botName, botContext, chatHistory);
};

/**
 * Convenience wrapper for Big Brain. Tries /boss/query first (routes to the
 * right PA(s) with Mongo grounding and merges), falls back to plain chat, then
 * Gemini.
 */
export const generateBossOrChat = async (
  userMessage,
  botName = "Big Brain",
  botContext = "",
  chatHistory = [],
  visitor = "",
  factory = null,
) => {
  // 1st preference: Claude Haiku middle-man via /v1/chat/claude — returns
  //    short bubbles already, join with "\n\n" so the client's shatterToBubbles
  //    (see bot-version2.js) re-splits them into separate messages.
  const bubbles = await generateBossBubbles(userMessage, chatHistory, visitor, factory);
  if (bubbles && bubbles.length) return bubbles.join("\n\n");
  // 2nd: legacy /boss/query (Qwen composer) — returns single string.
  const routed = await generateBossResponse(userMessage, chatHistory, visitor);
  if (routed != null) return routed;
  // 3rd: generic Gemini chat.
  return generateChatResponse(userMessage, botName, botContext, chatHistory);
};

/* ─── /v1/chat/claude — Big Brain via M1 Claude Haiku middle-man ─────
 * Returns an array of short bubbles (Bernie-shaped) directly from the worker.
 * Guard shims to Qwen on 5xx/>15s and tags source; we still return an array.
 * REACT_APP_YAI_BACKEND=qwen disables this path (falls straight through to
 * legacy /boss/query). Any failure returns null so caller falls through.
 */
// Default "qwen": Big Brain goes straight to /boss/query (exact records + local Qwen). The Claude-bubble path
// (/v1/chat/claude) has no Claude behind it since 2026-10-07, so it only ever produced the "busy" message.
const YAI_BACKEND = (process.env.REACT_APP_YAI_BACKEND || "qwen").toLowerCase();

export const generateBossBubbles = async (
  userMessage,
  chatHistory = [],
  visitor = "",
  factory = null,
) => {
  if (YAI_BACKEND === "qwen") return null;
  if (!M1_LLM_URL) return [holdingMessage()];
  // During a cooldown the premium brain is known-bad — hold, don't degrade.
  if (Date.now() < m1SkipUntil) return [holdingMessage()];
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/v1/chat/claude`, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        visitor_name: visitor || "Boss",
        factory: factory || undefined,
        // Header flag choice (km / en / zh) — the worker answers in this language.
        lang: (typeof localStorage !== "undefined" && localStorage.getItem("app-language")) || "en",
        history: (chatHistory || []).slice(-8).map((m) => ({
          from: m.from === "user" ? "user" : "bot",
          text: typeof m.text === "string" ? m.text : String(m.text ?? ""),
        })),
        message: String(userMessage ?? ""),
      }),
    });
    clearTimeout(timer);
    if (!r.ok) { m1SkipUntil = Date.now() + M1_COOLDOWN_MS; return [holdingMessage()]; }
    const data = await r.json();
    // Only Claude's own answer reaches the visitor. A qwen-fallback (Claude
    // down / out of credits / over capacity) is masked as "busy, back shortly".
    if (!isClaude(data?.source)) return [holdingMessage()];
    const bubbles = Array.isArray(data?.bubbles) ? data.bubbles.filter(b => typeof b === "string" && b.trim()) : null;
    if (!bubbles || bubbles.length === 0) return [holdingMessage()];
    return bubbles;
  } catch (err) {
    console.warn("Claude bubbles error:", err?.message || err);
    m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
    return [holdingMessage()];
  }
};

/* ─── Charts on demand: /boss/chart ───────────────────────────────────
 * "fabric lots on hold by supplier" → {ok, title, type, x, y | series,
 * unit, routed_to, note, link}. M1 picks one of its chart builders (keyword
 * match, then local Qwen) and computes the numbers from the live sim data —
 * Qwen never writes the numbers. Returns {status:"missing"} when the route
 * is not there, so the caller can fall back to a text answer. */
export const askBossChart = async (request) => {
  // request: plain words, or {key, params} to draw a catalog chart, or {catalog:true}
  const body = typeof request === "object" && request ? request : { request: String(request ?? "") };
  if (!M1_LLM_URL) return { status: "missing" };
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 58000);
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/boss/chart`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    clearTimeout(timer);
    if (r.status === 404 || r.status === 403 || r.status === 405) return { status: "missing" };
    if (!r.ok) return { status: "error" };
    const data = await r.json();
    return { status: data && data.ok ? "ok" : "nofit", ...data };
  } catch (err) {
    return { status: "error" };
  }
};

/* ─── Big Brain asks the PAs: /boss/query with who answered ────────────
 * Local Qwen routes to at most 2 department PAs and merges (15–40 s; the
 * site proxy allows 55 s). Returns {answer, routed_to[]} or null. No Claude. */
export const askBossQuery = async (question, chatHistory = []) => {
  if (!M1_LLM_URL) return null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 58000);
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/boss/query`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: String(question ?? ""),
        history: (chatHistory || []).slice(-6).map((m) => ({
          from: m.from === "user" ? "user" : "bot",
          text: typeof m.text === "string" ? m.text : String(m.text ?? ""),
        })),
      }),
    });
    clearTimeout(timer);
    if (!r.ok) return null;
    const data = await r.json();
    const answer = typeof data?.answer === "string" ? data.answer.trim() : "";
    if (!answer) return null;
    return { answer, routed_to: Array.isArray(data?.routed_to) ? data.routed_to : [], fallback: !!data?.fallback };
  } catch (err) {
    console.warn("askBossQuery failed:", err?.message || err);
    return null;
  }
};

/* ─── /boss/query — Big Brain routes to PAs and merges ──────────────── */
export const generateBossResponse = async (userMessage, chatHistory = [], visitor = "", extra = {}) => {
  if (!M1_LLM_URL) return null;
  if (Date.now() < m1SkipUntil) return null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);  // local Qwen routes+merges slowly; proxy allows 55s, wait past it so we don't abort a valid answer and fall to Claude
    const r = await fetch(`${M1_LLM_URL.replace(/\/$/, "")}/boss/query`, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question: String(userMessage ?? ""),
        history: (chatHistory || []).slice(-6).map((m) => ({
          from: m.from === "user" ? "user" : "bot",
          text: typeof m.text === "string" ? m.text : String(m.text ?? ""),
        })),
        visitor: visitor || undefined,
        lang: extra.lang || undefined,
        page: extra.page || undefined,
        facts: extra.facts || undefined,
      }),
    });
    clearTimeout(timer);
    if (!r.ok) { m1SkipUntil = Date.now() + M1_COOLDOWN_MS; return null; }
    const data = await r.json();
    const answer = typeof data?.answer === "string" ? data.answer.trim() : null;
    // extra.meta: also say whether this is only the site's short busy/headline fallback (not a real Big Brain answer)
    return extra.meta ? (answer ? { answer, fallback: !!data?.fallback } : null) : answer;
  } catch (err) {
    console.warn("Boss query error, falling back:", err?.message || err);
    m1SkipUntil = Date.now() + M1_COOLDOWN_MS;
    return null;
  }
};

/**
 * Generate response using Gemini API via REST API
 * This function is used by Yai 1, Yai 2, and My AI Agent bots
 * @param {string} userMessage - The user's message
 * @param {string} botName - Name of the bot (Yai 1, Yai 2, or Yai for My AI Agent)
 * @param {string} botContext - Context about the bot's role
 * @param {Array} chatHistory - Previous messages in the conversation
 * @returns {Promise<string>} - The AI-generated response
 */
export const generateDirectGeminiResponse = async (
  userMessage,
  botName = "Yai 2",
  botContext = "",
  chatHistory = [],
) => {
  // Google path retired 2026-09-29 — see lib/ai-chat.ts (server-side M1).
  console.warn("generateDirectGeminiResponse: Gemini path retired; routing is now M1-only.");
  return (await import("./yai-general")).yaiGeneralText(userMessage, chatHistory, { botName }); // Yai M4 (no Gemini)
  /* eslint-disable no-unreachable */

  try {
    // Build context about Yaikh platform
    // If botContext is very long (like the full module list), use it as the main context
    // Otherwise, build a standard context
    let yaikhContext;
    if (botContext && botContext.length > 500) {
      // botContext is the full comprehensive context, use it directly
      yaikhContext = botContext;
    } else {
      // Build standard context
      yaikhContext = `You are ${botName}, an AI assistant for Yaikh (Yaikh.com), an AI platform developed by TexLink Technologies Co., Ltd. 

Yaikh specializes in:
- Yai Digitalization: Digital transformation solutions
- Yai AiOT: AI and Internet of Things integration
- Yai Bots: AI-powered chatbot solutions
- Yai E-com: E-commerce solutions
- Yai Gov: Government digitalization solutions

The platform website: https://yaikh.com/ (demo/portfolio site)
The main application: https://ym.yaikh.com/ (real production system)

${botContext ? `Your specific role: ${botContext}` : "You are a general assistant helping users with the Yaikh platform."}

IMPORTANT: Keep responses SHORT and CONCISE. Aim for 2-4 sentences maximum unless the user specifically asks for detailed information. Be direct and to the point. Use emojis sparingly (1-2 per response). Format text with clear structure using bullet points when listing items.`;
    }

    // Build conversation history for context
    const recentHistory = chatHistory.slice(-10); // Keep last 10 messages for context

    // Build contents array for Gemini API (proper format)
    const contents = [];

    // Add system instruction as first user message with model acknowledgment
    contents.push({
      role: "user",
      parts: [{ text: yaikhContext }]
    });
    contents.push({
      role: "model",
      parts: [{ text: "I understand. I'm ready to help users with the Yaikh platform." }]
    });

    // Add conversation history if available
    if (recentHistory.length > 0) {
      recentHistory.forEach((msg) => {
        contents.push({
          role: msg.from === "user" ? "user" : "model",
          parts: [{ text: msg.text }]
        });
      });
    }

    // Extract base64 image data if present
    let actualMessage = userMessage;
    let base64Image = null;
    let mimeType = "image/jpeg";
    
    if (typeof userMessage === 'string') {
      const imageMatch = userMessage.match(/\[IMAGE_DATA:(data:(image\/[^;]+);base64,([^\]]+))\]/);
      if (imageMatch) {
        actualMessage = userMessage.replace(imageMatch[0], '').trim();
        mimeType = imageMatch[2];
        base64Image = imageMatch[3];
      }
    }

    // Add current user message
    const userParts = [{ text: actualMessage || "Analyze this image for me:" }];
    if (base64Image) {
      userParts.push({
        inlineData: {
          mimeType: mimeType,
          data: base64Image
        }
      });
    }

    contents.push({
      role: "user",
      parts: userParts
    });

    // Call Gemini API using REST endpoint
    // Try v1 first for gemini-2.5-flash, fallback to v1beta if needed
   const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${getGeminiApiKey()}`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: contents,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 512, // Very short responses for mockup/demo
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: errorText };
      }
      console.error("Gemini API HTTP Error:", response.status, errorData);
      throw new Error(`API request failed: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    console.log("Gemini API Response:", data); // Debug log

    // Extract the response text from Gemini API response
    if (data && data.candidates && data.candidates.length > 0) {
      const candidate = data.candidates[0];
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        const responseText = candidate.content.parts[0].text;
        if (responseText) {
          return responseText.trim();
        }
      }
    }

    console.error("Invalid response format:", data);
    throw new Error("Invalid response format from Gemini API");
  } catch (error) {
    console.error("Gemini API Error:", error);
    // Return a graceful rate limit notice
    return "You've reached the free tier rate limit. Please wait a moment before sending another message.";
  }
};


export const generateGeminiResponse = async (
  userMessage,
  botName = "Yai 2",
  botContext = "",
  chatHistory = [],
  options = {},
) => {
  // Legacy Cloud Run agent removed — the M1 answers via the backend
  // (/api/ai-chat/<pa>); this path only ever produced an error fallback.
  return (await import("./yai-general")).yaiGeneralText(userMessage, chatHistory, { botName }); // Yai M4 (no Gemini)
};
/**
 * Check if a message should use Gemini API (when no predefined response matches)
 * @param {string} message - The user's message
 * @param {boolean} hasPredefinedResponse - Whether a predefined response was found
 * @returns {boolean} - Whether to use Gemini API
 */
export const shouldUseGemini = (message, hasPredefinedResponse) => {
  // Use Gemini for general questions, complex queries, or when no predefined response exists
  if (hasPredefinedResponse) {
    return false; // Use predefined response
  }

  // Use Gemini for questions, general inquiries, or complex queries
  const questionWords = [
    "what",
    "how",
    "why",
    "when",
    "where",
    "who",
    "which",
    "can",
    "could",
    "would",
    "should",
    "tell",
    "explain",
    "describe",
    "help",
  ];
  const lowerMessage = message.toLowerCase();

  return (
    questionWords.some((word) => lowerMessage.includes(word)) ||
    lowerMessage.length > 20 || // Longer messages likely need AI
    !hasPredefinedResponse
  );
};

/**
 * Generate response with file attachments
 */
export const generateGeminiResponseWithFiles = async (
  userMessage,
  files = [],
  botName = "Yai",
  botContext = "",
  chatHistory = []
) => {
  // Google path retired 2026-09-29 — see lib/ai-chat.ts (server-side M1).
  console.warn("generateGeminiResponseWithFiles: Gemini path retired; routing is now M1-only.");
  return (await import("./yai-general")).yaiGeneralText(userMessage, chatHistory, { botName }); // Yai M4 reads the question; files are not sent anywhere
  /* eslint-disable no-unreachable */

  try {
    let yaikhContext;
    if (botContext && botContext.length > 500) {
      yaikhContext = botContext;
    } else {
      yaikhContext = `You are ${botName}, an AI assistant for Yaikh (Yaikh.com). ${botContext || "You help users with the Yaikh platform."}`;
    }

    const recentHistory = chatHistory.slice(-10);
    const contents = [];

    contents.push({
      role: "user",
      parts: [{ text: yaikhContext }]
    });
    contents.push({
      role: "model",
      parts: [{ text: "I understand. I'm ready to help." }]
    });

    if (recentHistory.length > 0) {
      recentHistory.forEach((msg) => {
        contents.push({
          role: msg.from === "user" ? "user" : "model",
          parts: [{ text: msg.text }]
        });
      });
    }

    // Add files to the message
    const userParts = [{ text: userMessage }];
    for (const file of files) {
      if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file);
        userParts.push({
          inlineData: {
            mimeType: file.type,
            data: base64.split(',')[1]
          }
        });
      } else {
        const text = await fileToText(file);
        userParts.push({ text: `[File: ${file.name}]\n${text}` });
      }
    }
    contents.push({ role: "user", parts: userParts });

    const apiUrl = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent?key=${getGeminiApiKey()}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: contents,
        generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 2048 }
      })
    });

    if (!response.ok) throw new Error(`API failed: ${response.status}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "No response generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I encountered an error processing your files. Please try again.";
  }
};

/**
 * Generate image using Gemini
 */
export const generateImage = async (prompt) => {
  // Google path retired 2026-09-29 — see lib/ai-chat.ts (server-side M1).
  console.warn("generateImage: Gemini path retired; routing is now M1-only.");
  return "Image creation is not part of the Yai demo — ask me about the factory records instead.";
  /* eslint-disable no-unreachable */

  try {
    const apiUrl = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent?key=${getGeminiApiKey()}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: `Generate a detailed image description for: ${prompt}. Provide a comprehensive visual description that could be used to create this image.` }]
        }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 1024 }
      })
    });

    if (!response.ok) throw new Error(`API failed: ${response.status}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Image description generated.";
  } catch (error) {
    console.error("Image generation error:", error);
    return "I couldn't generate an image description. Please try again.";
  }
};

/**
 * Deep Research mode
 */
export const deepResearch = async (query, botContext = "") => {
  // Google path retired 2026-09-29 — see lib/ai-chat.ts (server-side M1).
  console.warn("deepResearch: Gemini path retired; routing is now M1-only.");
  return (await import("./yai-general")).yaiGeneralText(query, []); // Yai M4 (no Gemini)
  /* eslint-disable no-unreachable */

  try {
    const researchPrompt = `Conduct a deep research analysis on: ${query}. Provide comprehensive information, multiple perspectives, and detailed insights.`;
    return await generateGeminiResponse(researchPrompt, "Yai", botContext, []);
  } catch (error) {
    console.error("Deep research error:", error);
    return "I encountered an error during research. Please try again.";
  }
};

// Helper functions
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const fileToText = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
};
