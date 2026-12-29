import "server-only";
/* The Texlink team's Telegram group, through the bot. Used by the chat form and the exam registration form.
 *
 * Needs two server-side variables on Railway. Neither belongs in the repo, and nothing here echoes them back:
 *
 *   TEXLINK_TG_BOT_TOKEN   from @BotFather, looks like 1234567890:AA...
 *   TEXLINK_TG_CHAT_ID     the numeric id of the group the bot was added to
 */
const TELEGRAM_API = "https://api.telegram.org";

/* Telegram parse_mode HTML understands only these three. */
export const escapeTelegram = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function relayToTelegram(text: string) {
  const token = process.env.TEXLINK_TG_BOT_TOKEN;
  const chatId = process.env.TEXLINK_TG_CHAT_ID;
  if (!token || !chatId) return { delivered: false, reason: "not configured" };

  try {
    const response = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.ok) {
      // Telegram puts the real reason in `description` — keep it in the server
      // log, never in the reply to the browser.
      console.error("[texlink-telegram] refused:", body?.description || response.status);
      return { delivered: false, reason: "telegram error" };
    }
    return { delivered: true, messageId: body.result?.message_id as number | undefined };
  } catch (error) {
    // The error text can carry the request URL, and the URL carries the token: log the name only.
    console.error("[texlink-telegram] unreachable:", error instanceof Error ? error.name : "error");
    return { delivered: false, reason: "telegram unreachable" };
  }
}
