/* Which machine answers Yai's AI questions.
 *
 * 2026-12-16, Gamini: the AI service moves to the Mac mini M4 (Apple
 * Intelligence + Gemini). The M1 guard keeps everything that is data, not
 * AI — sim/view (the simulated factory screens) and pa/skills (alerts) —
 * and stays as the automatic backup for the AI routes until the M4 has
 * proved itself.
 *
 * Env (server-only):
 *   AI_LLM_URL / AI_LLM_TOKEN   the M4 (unset = everything stays on the M1)
 *   AI_LLM_TIMEOUT_MS           how long the M4 gets before the M1 is tried (25 s)
 *   M1_LLM_URL / M1_LLM_TOKEN   the M1 guard, as before
 */

export const AI_PATHS = new Set(["pa/query", "boss/query", "boss/chart", "v1/chat/claude", "v1/chat/completions"]);

type Host = { name: "m4" | "m1"; url: string; token: string };

const clean = (u?: string) => (u || "").replace(/\/$/, "");

export function m4Host(): Host | null {
  const url = clean(process.env.AI_LLM_URL), token = process.env.AI_LLM_TOKEN || "";
  return url && token ? { name: "m4", url, token } : null;
}
export function m1Host(): Host | null {
  const url = clean(process.env.M1_LLM_URL), token = process.env.M1_LLM_TOKEN || "";
  return url && token ? { name: "m1", url, token } : null;
}

/** Hosts to try for a path, in order. AI paths: M4 first, then M1. Data paths: M1 only. */
export function hostsFor(path: string): Host[] {
  const p = path.replace(/^\//, "");
  const m1 = m1Host();
  if (!AI_PATHS.has(p)) return m1 ? [m1] : [];
  return [m4Host(), m1].filter((h): h is Host => !!h);
}

export const M4_TIMEOUT_MS = Number(process.env.AI_LLM_TIMEOUT_MS || 25000);

/** POST to the first host that answers OK. Returns the response and which host gave it,
 * or the last failure. `budgetMs` is the whole time allowed across hosts. */
export async function postAi(
  path: string,
  body: string,
  budgetMs: number
): Promise<{ res: Response | null; host: Host["name"] | null; error?: string }> {
  const hosts = hostsFor(path);
  const p = path.replace(/^\//, "");
  const started = Date.now();
  let last: { res: Response | null; host: Host["name"] | null; error?: string } = { res: null, host: null, error: "no host configured" };
  for (let i = 0; i < hosts.length; i++) {
    const h = hosts[i];
    const left = budgetMs - (Date.now() - started);
    if (left < 2000) break;
    const isLast = i === hosts.length - 1;
    const ms = isLast ? left : Math.min(M4_TIMEOUT_MS, left);
    try {
      const res = await fetch(`${h.url}/${p}`, {
        method: "POST",
        signal: AbortSignal.timeout(ms),
        cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${h.token}` },
        body,
      });
      if (res.ok || isLast) return { res, host: h.name };
      console.error(`[ai-host] ${h.name} ${p} → ${res.status}, trying next`);
      last = { res, host: h.name, error: `status ${res.status}` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[ai-host] ${h.name} ${p} failed: ${msg}${isLast ? "" : ", trying next"}`);
      last = { res: null, host: h.name, error: msg };
    }
  }
  return last;
}
