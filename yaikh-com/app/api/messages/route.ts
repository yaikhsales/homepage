/* /api/messages — the Messages tab of the team calendar.
 *
 * GET  → { channels, locked } and, for the private team login only (lib/private-staff.ts), { settings, messages }
 * POST { action: "settings", on?, delayMinutes? } | { action: "send" | "stop", id } | { action: "sample", channel } */
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { eventMessage } from "@/lib/event-message";
import { SAMPLE } from "@/lib/event-message-sample";
import { channelState, outbox, outboxSettings, runOutbox, saveOutboxSettings, sendSample } from "@/lib/outbox";
import { privateStaff } from "@/lib/private-staff";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const failed = (e: unknown) => {
  console.error("[messages]", e instanceof Error ? e.message : e);
  return reply({ ok: false, error: "server" }, 503);
};

export async function GET() {
  const staff = privateStaff();
  if (!staff) return reply({ ok: false, error: "unauthorized" }, 401);
  if (!staff.open) return reply({ ok: true, locked: true, channels: await channelState() });
  try {
    const [channels, settings, rows] = await Promise.all([
      channelState(),
      outboxSettings(),
      (await outbox()).find({}, { projection: { html: 0, key: 0 } }).sort({ createdAt: -1 }).limit(500).toArray(),
    ]);
    return reply({ ok: true, locked: false, channels, settings, messages: rows.map(({ _id, event, ...m }) => ({ id: String(_id), day: event?.day, ...m })) });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(request: Request) {
  const staff = privateStaff();
  if (!staff) return reply({ ok: false, error: "unauthorized" }, 401);
  if (!staff.open) return reply({ ok: false, error: "locked" }, 403);
  const body = await request.json().catch(() => null);
  try {
    if (body?.action === "settings") {
      const { on, delayMinutes: d } = body;
      const set = { ...(typeof on === "boolean" ? { on } : {}), ...(Number.isInteger(d) && d >= 0 && d <= 1440 ? { delayMinutes: d as number } : {}) };
      if (!Object.keys(set).length) return reply({ ok: false, error: "nothing to change" }, 400);
      await saveOutboxSettings(set, staff.viewer);
      return reply({ ok: true, settings: await outboxSettings() });
    }
    if (body?.action === "sample" && (body.channel === "telegram" || body.channel === "email")) {
      const error = await sendSample(body.channel, eventMessage(SAMPLE));
      return reply({ ok: !error, error });
    }
    if ((body?.action === "send" || body?.action === "stop") && ObjectId.isValid(String(body.id))) {
      const now = new Date();
      const col = await outbox();
      const _id = new ObjectId(String(body.id));
      const r = body.action === "send"
        ? await col.updateOne({ _id, status: { $in: ["waiting", "failed", "stopped"] } }, { $set: { status: "waiting", byHand: staff.viewer, dueAt: now, updatedAt: now }, $unset: { error: "" } })
        : await col.updateOne({ _id, status: "waiting" }, { $set: { status: "stopped", error: `by ${staff.viewer}`, updatedAt: now }, $unset: { byHand: "" } });
      if (!r.matchedCount) return reply({ ok: false, error: "already sent" }, 409);
      if (body.action === "send") void runOutbox().catch((e) => console.error("[messages]", e instanceof Error ? e.message : e));
      return reply({ ok: true });
    }
    return reply({ ok: false, error: "bad request" }, 400);
  } catch (e) {
    return failed(e);
  }
}
