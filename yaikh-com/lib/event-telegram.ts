import "server-only";
/* Event sign-up confirmation on Telegram, sent from the TexLink company
 * account through the Telegram user API (MTProto, via gramjs) — not a bot.
 *
 * Goes to the @username or phone number the guest typed. A phone number is
 * looked up with contacts.importContacts: if it has Telegram, the person is
 * saved as a contact (by the name they registered with) and messaged; if not,
 * nothing is sent and the row records "no Telegram".
 *
 * A user account messaging people who are not yet contacts is exactly what
 * Telegram's spam guard watches, so this is slow on purpose: one message at a
 * time, at least GAP_MS apart, at most DAILY_CAP a day, and a PEER_FLOOD
 * answer stops all sending for PAUSE_H hours instead of retrying into a ban.
 *
 * Never throws. Returns what to record on the registration as
 * `confirmTelegram`. Off until TG_API_ID, TG_API_HASH and TG_SESSION_SENDER
 * are set (scripts/tg-sender-login.mjs makes the session).
 */
import { Api, TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";
import bigInt from "big-integer";
import { getDb } from "@/lib/mongo";

const GAP_MS = 25_000;
const DAILY_CAP = 40;
const PAUSE_H = 24;

export type TelegramResult =
  | { sentAt: Date; to: string }
  | { failedAt: Date; to: string; error: string };

let clientP: Promise<TelegramClient> | null = null;
let chain: Promise<unknown> = Promise.resolve();
let lastSent = 0;

export const telegramConfigured = () =>
  !!(process.env.TG_API_ID && process.env.TG_API_HASH && process.env.TG_SESSION_SENDER);

function client() {
  if (!clientP) {
    const c = new TelegramClient(
      new StringSession(process.env.TG_SESSION_SENDER!),
      Number(process.env.TG_API_ID),
      process.env.TG_API_HASH!,
      { connectionRetries: 3 }
    );
    c.setLogLevel("error" as never);
    clientP = c.connect().then(() => c).catch((e) => { clientP = null; throw e; });
  }
  return clientP;
}

async function paused() {
  const doc = await (await getDb()).collection("settings").findOne({ _id: "tg-sender" as never });
  return doc?.pausedUntil && new Date(doc.pausedUntil) > new Date() ? String(doc.pausedUntil) : "";
}

async function sentToday() {
  const since = new Date(Date.now() - 24 * 3600_000);
  const db = await getDb();
  const n = await Promise.all(["event_registrations", "exam_registrations", "exam_students"].map((c) => db.collection(c).countDocuments({ "confirmTelegram.sentAt": { $gte: since } })));
  return n.reduce((a, b) => a + b, 0);
}

async function resolve(c: TelegramClient, to: string, name: string) {
  if (to.startsWith("+")) {
    const r = await c.invoke(new Api.contacts.ImportContacts({
      contacts: [new Api.InputPhoneContact({
        clientId: bigInt(Date.now()), phone: to.slice(1), firstName: name.slice(0, 60) || to, lastName: "",
      })],
    }));
    return r.users[0] || null;
  }
  return c.getEntity(to.replace(/^@/, "")).catch(() => null);
}

async function sendNow(m: { to: string; name: string; text: string; linkPreview?: boolean }): Promise<TelegramResult> {
  const fail = (error: string): TelegramResult => ({ failedAt: new Date(), to: m.to, error });
  if (!telegramConfigured()) return fail("not_configured");
  const until = await paused();
  if (until) return fail(`paused_until_${until}`);
  if ((await sentToday()) >= DAILY_CAP) return fail("daily_cap");

  const wait = lastSent + GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  try {
    const c = await client();
    const peer = await resolve(c, m.to, m.name);
    if (!peer) return fail("no_telegram");
    await c.sendMessage(peer, { message: m.text, linkPreview: m.linkPreview === true });
    lastSent = Date.now();
    return { sentAt: new Date(), to: m.to };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/PEER_FLOOD/i.test(msg)) {
      await (await getDb()).collection("settings").updateOne(
        { _id: "tg-sender" as never },
        { $set: { pausedUntil: new Date(Date.now() + PAUSE_H * 3600_000), reason: "PEER_FLOOD" } },
        { upsert: true }
      );
      return fail("peer_flood_paused");
    }
    const flood = /FLOOD_WAIT_(\d+)|wait of (\d+) seconds/i.exec(msg);
    if (flood) return fail(`flood_wait_${flood[1] || flood[2]}s`);
    if (/USERNAME_(NOT_OCCUPIED|INVALID)|PRIVACY|USER_IS_BLOCKED/i.test(msg)) return fail(msg.slice(0, 60));
    if (/AUTH_KEY|SESSION_REVOKED/i.test(msg)) { clientP = null; return fail("session_ended"); }
    return fail(msg.slice(0, 80));
  }
}

/** Any short text from the TexLink account. Queued one after another so the gap holds across all sign-ups. */
export function sendTexlinkTelegram(m: { to: string; name: string; text: string; linkPreview?: boolean }): Promise<TelegramResult> {
  const p = chain.then(() => sendNow(m)).catch((e) => ({ failedAt: new Date(), to: m.to, error: String(e).slice(0, 80) }));
  chain = p;
  return p;
}

/** Hang up once the queue is empty: during a deploy two servers run, and one login used by both is ended by Telegram. */
export function closeTelegram(): Promise<unknown> {
  const p = chain.then(async () => {
    const open = clientP;
    clientP = null;
    await (await open)?.destroy();
  }).catch(() => undefined);
  chain = p;
  return p;
}
