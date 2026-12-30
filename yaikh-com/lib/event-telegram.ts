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

type Session = {
  date: string; endDate?: string; mode?: string; venue?: string; mapUrl?: string;
  time?: string; startTime?: string; endTime?: string;
  join?: { link?: string; meetingId?: string; passcode?: string };
};
type Ev = {
  title?: string; titleEn?: string; titleKm?: string; titleZh?: string; slug?: string;
  venue?: string; mapUrl?: string; time?: string; startTime?: string; endTime?: string;
  sessions?: Session[];
};
export type TelegramConfirmation = {
  to: string; // "@name" or "+855…"
  name: string;
  code: string;
  day: string; // YYYY-MM-DD
  event: Ev;
};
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

function dayLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso
    : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function buildTelegramText(c: TelegramConfirmation) {
  const ev = c.event;
  const s = (ev.sessions || []).find((x) => x.date <= c.day && c.day <= (x.endDate || x.date));
  const time = s?.time || [s?.startTime, s?.endTime].filter(Boolean).join("–") || ev.time
    || [ev.startTime, ev.endTime].filter(Boolean).join("–");
  const online = s?.mode === "online";
  const page = `https://yaikh.com/${ev.slug || "event001"}`;
  const lines = [
    "✅ អ្នកបានចុះឈ្មោះរួចហើយ · You are registered · 您已报名成功",
    "",
    ev.titleKm || "",
    ev.titleEn || ev.title || "",
    "",
    `📅 ${dayLabel(c.day)}${time ? `  🕘 ${time}` : ""}`,
    online ? `💻 ${s?.venue || "Online"}` : `📍 ${s?.venue || ev.venue || ""}${(s?.mapUrl || ev.mapUrl) ? `\n${s?.mapUrl || ev.mapUrl}` : ""}`,
  ];
  if (online && s?.join?.link) {
    // Same two ways to join as on the card.
    const app = /teams\.(microsoft|live)\.com/i.test(s.join.link) ? "Teams" : /zoom\.us/i.test(s.join.link) ? "Zoom" : "Teams";
    lines.push("", "① ចូលតាមតំណ · Join by link · 通过链接加入", s.join.link);
    if (s.join.meetingId || s.join.passcode) {
      lines.push(
        "",
        "② ចូលដោយប្រើ ID · Join by ID · 用会议 ID 加入",
        `Google “join ${app} by ID” → ស្វែងរក ហើយធ្វើតាមការណែនាំ · follow the steps · 按提示操作`,
        ...(s.join.meetingId ? [`Meeting ID: ${s.join.meetingId}`] : []),
        ...(s.join.passcode ? [`Passcode · លេខសម្ងាត់ · 密码: ${s.join.passcode}`] : []),
      );
    }
  }
  lines.push("", `${c.name} · ${c.code}`, `Card · កាត · 出席卡: ${page}`, "", "TexLink · YAI — AI for factories");
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").trim();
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

async function sendNow(m: { to: string; name: string; text: string }): Promise<TelegramResult> {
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
    await c.sendMessage(peer, { message: m.text, linkPreview: false });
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
export function sendTexlinkTelegram(m: { to: string; name: string; text: string }): Promise<TelegramResult> {
  const p = chain.then(() => sendNow(m)).catch((e) => ({ failedAt: new Date(), to: m.to, error: String(e).slice(0, 80) }));
  chain = p;
  return p;
}

export function sendEventTelegram(m: TelegramConfirmation): Promise<TelegramResult> {
  return sendTexlinkTelegram({ to: m.to, name: m.name, text: buildTelegramText(m) });
}
