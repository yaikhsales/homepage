import "server-only";
/* Messages to people who signed up: they wait in Mongo `messages` and go out about an hour later, by Telegram from the
 * TexLink account and by email from ecom@yaikh.com. The Messages tab of /task shows and steers them.
 *
 *   waiting → sending → sent | failed      stopped = by the team, or the event day is over
 *
 * In Mongo, not in a timer, so a deploy loses nothing. instrumentation.ts calls runOutbox() once a minute; a lease
 * keeps it to one server at a time, because one Telegram login used from two servers at once is killed by Telegram.
 * A message is claimed before it is sent and never sent again by itself: after a crash it stays "sending" for the team
 * to look at, rather than reaching the person twice.
 */
import { randomUUID } from "crypto";
import { ObjectId } from "mongodb";
import { eventMessage, startsAt, type MessageEvent } from "@/lib/event-message";
import { closeTelegram, sendTexlinkTelegram, telegramConfigured } from "@/lib/event-telegram";
import { dayIsOver } from "@/lib/event-sessions";
import { ecomSignedIn } from "@/lib/ecom-account";
import { getDb } from "@/lib/mongo";
import { IntegrationUnavailableError, MicrosoftGraphError, sendEcomMail } from "@/lib/subscription-email";

export type Channel = "telegram" | "email";
export type Status = "waiting" | "sending" | "sent" | "failed" | "stopped";
export type Message = {
  _id: ObjectId;
  key: string; // one per person, sign-up and channel
  source: "event" | "certification";
  channel: Channel; to: string; name: string;
  /** Event messages are written when they go out, so a changed meeting link is the new one. */
  event?: { id: string; regId: string; day: string; code: string };
  subject: string; text: string; html?: string;
  status: Status; error?: string; byHand?: string;
  dueAt: Date; createdAt: Date; updatedAt: Date; sentAt?: Date;
};
export type OutboxSettings = { on: boolean; delayMinutes: number };

const MIN = 60_000;
const LEASE_MS = 3 * MIN;
/** Older than this is not sent by itself: switching on after a week must not write to everyone from last week. */
const STALE_MS = 24 * 60 * MIN;
/** A meeting this close needs its link now, not in an hour. */
const SOON_MS = 3 * 60 * MIN;
/** Not a refusal, only "later": a daily limit or a pause. */
const LATER = /^(daily_cap|paused_until|peer_flood_paused|flood_wait|429)/;

const EMAIL_KEYS = ["MICROSOFT_TENANT_ID", "MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"];
const TELEGRAM_KEYS = ["TG_API_ID", "TG_API_HASH", "TG_SESSION_SENDER"];
/** Names of what is missing, never values. Email also needs the one-time sign-in (lib/ecom-account.ts). */
export async function channelState() {
  const email = EMAIL_KEYS.filter((k) => !process.env[k]);
  const telegram = TELEGRAM_KEYS.filter((k) => !process.env[k]);
  return {
    email: { missing: email, ready: !email.length && (await ecomSignedIn()) },
    telegram: { missing: telegram, ready: !telegram.length },
  };
}

let ready: Promise<unknown> | null = null;
export async function outbox() {
  const col = (await getDb()).collection<Message>("messages");
  ready ??= Promise.all([col.createIndex({ key: 1 }, { unique: true }), col.createIndex({ status: 1, dueAt: 1 })])
    .catch((e) => { ready = null; throw e; });
  await ready;
  return col;
}
type SettingsDoc = Partial<OutboxSettings> & { _id: string; until?: Date; holder?: string; by?: string; updatedAt?: Date };
const settingsCol = async () => (await getDb()).collection<SettingsDoc>("settings");

export async function outboxSettings(): Promise<OutboxSettings> {
  const s = await (await settingsCol()).findOne({ _id: "messages" });
  return { on: s?.on === true, delayMinutes: typeof s?.delayMinutes === "number" ? s.delayMinutes : 60 };
}
export async function saveOutboxSettings(set: Partial<OutboxSettings>, by: string) {
  await (await settingsCol()).updateOne({ _id: "messages" }, { $set: { ...set, by, updatedAt: new Date() } }, { upsert: true });
}

type NewMessage = Pick<Message, "key" | "source" | "channel" | "to" | "name" | "subject" | "text"> & Partial<Pick<Message, "html" | "event">> & { soon?: boolean };
/** The same key twice is one message. */
export async function queueMessage({ soon, ...m }: NewMessage) {
  const now = new Date();
  const { delayMinutes } = await outboxSettings();
  await (await outbox()).updateOne(
    { key: m.key },
    { $setOnInsert: { ...m, status: "waiting" as const, dueAt: new Date(now.getTime() + (soon ? 0 : delayMinutes * MIN)), createdAt: now, updatedAt: now } },
    { upsert: true },
  );
}

export async function queueEventMessages(r: { regId: string; eventId: string; event: MessageEvent; name: string; code: string; day: string; email?: string; telegram?: string }) {
  const { subject, text } = eventMessage(r);
  const soon = startsAt(r.event, r.day) - Date.now() < SOON_MS;
  const to: [Channel, string | undefined][] = [["telegram", r.telegram], ["email", r.email]];
  await Promise.all(to.filter(([, v]) => v).map(([channel, v]) => queueMessage({
    key: `event:${r.regId}:${channel}`, source: "event", channel, to: v!, name: r.name, subject, text, soon,
    event: { id: r.eventId, regId: r.regId, day: r.day, code: r.code },
  })));
}

/** The words as they would go out now, or why it should not go out at all. */
async function finalText(m: Message): Promise<{ subject: string; text: string; html?: string } | { stop: string }> {
  if (!m.event) return m;
  const ev = ObjectId.isValid(m.event.id) ? await (await getDb()).collection("task_events").findOne({ _id: new ObjectId(m.event.id) }) : null;
  if (!ev) return { stop: "event_deleted" };
  if (dayIsOver(m.event.day, ev as never)) return { stop: "day_over" };
  return eventMessage({ name: m.name, code: m.event.code, day: m.event.day, event: ev as MessageEvent });
}

async function deliver(m: Message, t: { subject: string; text: string; html?: string }): Promise<string> {
  if (m.channel === "telegram") {
    const r = await sendTexlinkTelegram({ to: m.to, name: m.name, text: t.text, linkPreview: true });
    return "error" in r ? r.error : "";
  }
  try {
    await sendEcomMail({ to: m.to, subject: t.subject, text: t.text, html: t.html || `<pre style="font:15px sans-serif;white-space:pre-wrap">${t.text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`, idempotencyKey: `messages-${m._id}` });
    return "";
  } catch (e) {
    return e instanceof IntegrationUnavailableError ? "not_configured" : e instanceof MicrosoftGraphError ? `${e.status}:${e.code}` : "error";
  }
}

async function sendOne(m: Message) {
  const col = await outbox();
  const now = new Date();
  const t = await finalText(m);
  if ("stop" in t) return col.updateOne({ _id: m._id, status: "waiting" }, { $set: { status: "stopped", error: t.stop, updatedAt: now } });
  const claimed = await col.updateOne({ _id: m._id, status: "waiting" }, { $set: { status: "sending", subject: t.subject, text: t.text, updatedAt: now }, $unset: { error: "" } });
  if (!claimed.modifiedCount) return;
  const error = await deliver(m, t);
  const at = new Date();
  await col.updateOne({ _id: m._id }, {
    $set: !error ? { status: "sent", sentAt: at, updatedAt: at }
      : LATER.test(error) ? { status: "waiting", error, dueAt: new Date(at.getTime() + 60 * MIN), updatedAt: at }
      : { status: "failed", error, updatedAt: at },
  });
  /* The Participants tab reads these, and the 40-a-day Telegram limit counts them. */
  if (m.event && !LATER.test(error)) {
    const field = m.channel === "telegram" ? "confirmTelegram" : "confirmEmail";
    await (await getDb()).collection("event_registrations").updateOne({ _id: new ObjectId(m.event.regId) }, { $set: { [field]: error ? { failedAt: at, to: m.to, error } : { sentAt: at, to: m.to } } });
  }
}

async function takeLease(holder: string) {
  const now = new Date();
  try {
    const r = await (await settingsCol()).updateOne(
      { _id: "messages-lease", $or: [{ holder }, { until: { $lt: now } }] },
      { $set: { holder, until: new Date(now.getTime() + LEASE_MS) } }, { upsert: true });
    return r.matchedCount + r.upsertedCount > 0;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return false; // another server holds it
    throw e;
  }
}

/** One round: every due email up to 10, and one Telegram message, which keeps those a minute apart. */
export async function runOutbox() {
  const state = await channelState();
  const channels = (["telegram", "email"] as const).filter((c) => state[c].ready);
  if (!channels.length) return { sent: 0 };
  const now = new Date();
  const { on } = await outboxSettings();
  const col = await outbox();
  /* Switched off, only what a person pressed "Send now" on goes out. */
  const due = (channel: Channel) => ({
    channel, status: "waiting" as const, dueAt: { $lte: now },
    ...(on ? { $or: [{ dueAt: { $gt: new Date(now.getTime() - STALE_MS) } }, { byHand: { $exists: true } }] } : { byHand: { $exists: true } }),
  });
  const batch = (await Promise.all(channels.map((c) => col.find(due(c)).sort({ dueAt: 1 }).limit(c === "telegram" ? 1 : 10).toArray()))).flat();
  if (!batch.length) return { sent: 0 };
  const holder = randomUUID();
  if (!(await takeLease(holder))) return { sent: 0 };
  try {
    for (const m of batch) {
      if (!(await takeLease(holder))) break;
      await sendOne(m);
    }
  } finally {
    await closeTelegram();
    await (await settingsCol()).updateOne({ _id: "messages-lease", holder }, { $set: { until: new Date(0) } });
  }
  return { sent: batch.length };
}

/** A sample to ourselves only: Telegram "Saved Messages" of the TexLink account, or the ecom mailbox. */
export async function sendSample(channel: Channel, t: { subject: string; text: string; html: string }): Promise<string> {
  if (channel === "telegram" && !telegramConfigured()) return "not_configured";
  const holder = randomUUID();
  if (!(await takeLease(holder))) return "busy";
  try {
    return await deliver({ _id: new ObjectId(), channel, to: channel === "telegram" ? "@me" : process.env.MICROSOFT_SENDER_EMAIL || "ecom@yaikh.com", name: "Test" } as Message, t);
  } finally {
    await closeTelegram();
    await (await settingsCol()).updateOne({ _id: "messages-lease", holder }, { $set: { until: new Date(0) } });
  }
}
