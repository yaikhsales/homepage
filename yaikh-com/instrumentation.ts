/* Server start (Next 14 instrumentation hook): warm the routes a demo visitor hits first, so the first request after
 * a deploy is not the one paying for route compile + Mongo connect + seeding (Payroll Management feed ~9 s cold). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Names only, never values: which optional services are off on this server, readable in the Railway log.
  const off = ["YAI_COOKIE_SECRET", "TEXLINK_TG_BOT_TOKEN", "TEXLINK_TG_CHAT_ID", "TG_API_ID", "TG_API_HASH", "TG_SESSION_SENDER", "MICROSOFT_TENANT_ID", "MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"].filter((k) => !process.env[k]);
  if (off.length) console.warn("[config] not set:", off.join(", "));
  const port = process.env.PORT || "3000";
  const ym = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7); // Phnom Penh month
  const urls = ["/api/payroll-runs?feed=1", `/api/payroll-runs?ym=${ym}`, `/api/hr-attendance?payroll=${ym}`, "/api/workforce-master?status=active", "/api/hr-pay-profiles"];
  setTimeout(() => {
    urls.forEach((u, i) => setTimeout(() => { fetch(`http://127.0.0.1:${port}${u}`).catch(() => undefined); }, i * 1500));
  }, 5000);
  /* The message queue (lib/outbox.ts), once a minute. The key exists only inside this running server. */
  const key = (process.env.YAI_RUN_KEY = crypto.randomUUID());
  setInterval(() => { fetch(`http://127.0.0.1:${port}/api/messages/run`, { method: "POST", headers: { "x-run-key": key } }).catch(() => undefined); }, 60_000);
}
