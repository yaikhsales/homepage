"use client";

/* Messages tab: the thank-you that goes to everyone who signs up, by Telegram from the TexLink account and by email
 * from ecom@yaikh.com. Shows whether each channel is connected, the words, and what is waiting, sent or failed.
 * The queue itself: lib/outbox.ts. */

import { useCallback, useEffect, useState } from "react";
import { eventMessage } from "@/lib/event-message";
import { SAMPLE } from "@/lib/event-message-sample";

type Channel = "telegram" | "email";
type Status = "waiting" | "sending" | "sent" | "failed" | "stopped";
type Row = {
  id: string; source: "event" | "certification"; channel: Channel; to: string; name: string; day?: string; subject: string; text: string;
  status: Status; error?: string; byHand?: string; dueAt: string; createdAt: string; sentAt?: string;
};
type Data = {
  locked: boolean;
  channels: Record<Channel, { missing: string[]; ready: boolean }>;
  settings?: { on: boolean; delayMinutes: number };
  messages?: Row[];
};

const CHANNELS: [Channel, string, string][] = [
  ["telegram", "Telegram", "TexLink Technologies account"],
  ["email", "Email", "ecom@yaikh.com"],
];
const STATUS: Record<Status, [string, string]> = {
  waiting: ["Waiting", "bg-amber-50 text-amber-800"],
  sending: ["Sending", "bg-sky-50 text-sky-800"],
  sent: ["Sent", "bg-green-100 text-green-800"],
  failed: ["Not sent", "bg-red-50 text-red-700"],
  stopped: ["Stopped", "bg-gray-100 text-gray-600"],
};
const WHY: Record<string, string> = {
  not_configured: "channel not connected", no_telegram: "no Telegram on this number or name", day_over: "the event day is over",
  event_deleted: "the event was deleted", daily_cap: "40 a day reached, tries again later", session_ended: "Telegram login ended, sign in again",
  peer_flood_paused: "Telegram asked us to slow down, paused 24 hours",
};
const why = (e?: string) => (!e ? "" : WHY[e] || (e.startsWith("paused_until") ? "paused by Telegram's limit" : e.startsWith("flood_wait") ? "Telegram asked us to wait" : e));
const at = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });
/** What the Microsoft sign-in came back with (?email=…). */
const SIGN_IN: Record<string, string> = {
  connected: "ecom@yaikh.com is signed in. Send a test to ourselves to check it.",
  wrong_account: "That was another account. Please sign in as ecom@yaikh.com.",
  refused: "Microsoft did not allow the sign-in. Your Microsoft 365 admin may have to approve the app first.",
  expired: "The sign-in took too long. Please try again.",
  signed_out: "You were signed out of this page meanwhile. Please try again.",
};
const btn = "rounded border border-gray-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-yai-navy hover:border-yai-orange disabled:opacity-50";

function Bubble({ text }: { text: string }) {
  return (
    <div className="max-w-md whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#3d6eb0] px-4 py-3 text-[13px] leading-relaxed text-white">
      {text.split(/(https:\/\/\S+)/).map((p, i) => (i % 2 ? <span key={i} className="underline">{p}</span> : p))}
    </div>
  );
}

export function MessagesPanel() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(() => SIGN_IN[new URLSearchParams(window.location.search).get("email") || ""] || "");
  const [open, setOpen] = useState("");
  const [show, setShow] = useState<Status | "all">("all");

  const load = useCallback(async () => {
    try {
      const d = await fetch("/api/messages", { credentials: "same-origin" }).then((r) => r.json());
      if (!d?.ok) throw new Error(d?.error === "unauthorized" ? "Please sign in again." : "Could not load the messages.");
      setData(d);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the messages.");
    }
  }, []);
  useEffect(() => {
    void load();
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 20_000);
    return () => window.clearInterval(t);
  }, [load]);

  const act = async (key: string, body: object, done: string) => {
    setBusy(key);
    setNote("");
    try {
      const d = await fetch("/api/messages", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
      setNote(d?.ok ? done : `Did not work: ${why(d?.error) || "please try again"}.`);
      await load();
    } catch {
      setNote("Did not work: please try again.");
    } finally {
      setBusy("");
    }
  };

  if (error && !data) return <p className="text-[13px] text-rose-600">{error}</p>;
  if (!data) return <p className="text-[13px] text-gray-500">Loading…</p>;

  const { settings } = data;
  const all = data.messages || [];
  /* Same rules as runOutbox(): what is not connected, switched off or a day late does not go out by itself. */
  const waiting = (m: Row) =>
    !data.channels[m.channel].ready ? `waits until ${m.channel === "telegram" ? "Telegram" : "email"} is connected`
      : !m.byHand && (!settings?.on || Date.now() - Date.parse(m.dueAt) > 86400e3) ? "waits for you"
      : Date.parse(m.dueAt) <= Date.now() ? "next in line" : `goes out ${at(m.dueAt)}`;
  const rows = show === "all" ? all : all.filter((m) => m.status === show);

  return (
    <section className="mb-20 space-y-4 rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-4 sm:p-5">
      <header>
        <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-700">Messages</h2>
        <p className="mt-1 text-[13px] text-gray-600">A thank-you with the topic, date and joining link, to everyone who signs up.</p>
      </header>

      {data.locked && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          Names and conversations are hidden until this page has its own private login. In Railway, set YAI_COOKIE_SECRET, and in
          YAI_ACCESS_CODES a new code whose name ends in “team”.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {CHANNELS.map(([c, label, from]) => {
          const { missing, ready } = data.channels[c];
          return (
            <div key={c} className="rounded-md border border-gray-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[14px] font-bold text-yai-navy">{label}</div>
                  <div className="text-[12px] text-gray-500">{from}</div>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${ready ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                  {ready ? "Connected" : "Not connected"}
                </span>
              </div>
              {missing.length > 0 && <p className="mt-2 break-words text-[12px] text-gray-500">Missing in Railway: {missing.join(", ")}</p>}
              {c === "email" && !ready && !missing.length && !data.locked && (
                <>
                  <a href="/api/messages/microsoft" className="mt-2 inline-block rounded bg-yai-navy px-3 py-1.5 text-[13px] font-semibold text-white hover:opacity-90">Sign in as ecom@yaikh.com</a>
                  <p className="mt-2 text-[12px] text-gray-500">Once. The password is typed on Microsoft’s page, this site never sees it.</p>
                </>
              )}
              {!data.locked && ready && (
                <button type="button" className={`${btn} mt-2`} disabled={!!busy} onClick={() => act(`sample-${c}`, { action: "sample", channel: c }, "Test sent to ourselves.")}>
                  {busy === `sample-${c}` ? "Sending…" : "Send a test to ourselves"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {settings && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-gray-200 bg-white p-3">
          <button type="button" role="switch" aria-checked={settings.on} aria-label="Automatic sending" disabled={!!busy}
            onClick={() => act("on", { action: "settings", on: !settings.on }, settings.on ? "Automatic sending is off." : "Automatic sending is on.")}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${settings.on ? "bg-green-600" : "bg-gray-300"}`}>
            <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition ${settings.on ? "translate-x-5" : ""}`} />
          </button>
          <span className="text-[13px] text-yai-navy">
            <b>Automatic sending is {settings.on ? "on" : "off"}.</b>{" "}
            {settings.on ? "" : "Messages wait here until you press Send now."}
          </span>
          <label className="flex items-center gap-2 text-[13px] text-gray-700">
            Send after
            <select value={settings.delayMinutes} disabled={!!busy} className="rounded border border-gray-300 bg-white px-2 py-1"
              onChange={(e) => act("delay", { action: "settings", delayMinutes: Number(e.target.value) }, "Saved. It applies to new sign-ups.")}>
              {Array.from(new Set([0, 15, 30, 60, 120, settings.delayMinutes])).sort((a, b) => a - b).map((m) => (
                <option key={m} value={m}>{m === 0 ? "right away" : m % 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {(note || error) && <p role="status" className="text-[13px] text-yai-navy">{note || error}</p>}

      <details open={all.length === 0} className="rounded-md border border-gray-200 bg-white p-3">
        <summary className="cursor-pointer text-[13px] font-bold text-yai-navy">What people receive (sample)</summary>
        <div className="mt-3 rounded-md bg-[#0f171e] p-4"><Bubble text={eventMessage(SAMPLE).text} /></div>
        <p className="mt-2 text-[12px] text-gray-500">On-site days show the place, map and check-in code instead of the link. If the event starts within 3 hours, it goes out right away.</p>
      </details>

      {!data.locked && (
        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(["all", "waiting", "sent", "failed", "stopped"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={show === s} onClick={() => setShow(s)}
                className={`rounded-full px-3 py-1 text-[12px] font-semibold ${show === s ? "bg-yai-navy text-white" : "bg-white text-gray-600 hover:text-yai-navy"}`}>
                {s === "all" ? "All" : STATUS[s][0]} {s === "all" ? all.length : all.filter((m) => m.status === s).length}
              </button>
            ))}
          </div>
          {rows.length === 0 && <p className="text-[13px] text-gray-500">Nothing here yet. New sign-ups appear by themselves.</p>}
          <ul className="space-y-2">
            {rows.map((m) => (
              <li key={m.id} className="rounded-md border border-gray-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className={`rounded px-2 py-0.5 text-[12px] font-semibold ${STATUS[m.status][1]}`}>{STATUS[m.status][0]}</span>
                  <span className="text-[13px] font-semibold text-yai-navy">{m.name}</span>
                  <span className="break-all text-[13px] text-gray-600">{m.channel === "telegram" ? "Telegram" : "Email"} · {m.to}</span>
                  <span className="text-[12px] text-gray-500">
                    {m.status === "sent" && m.sentAt ? at(m.sentAt)
                      : m.status === "waiting" ? waiting(m)
                      : m.status === "sending" ? "check the chat before sending again" : ""}
                    {m.error ? ` ${why(m.error)}` : ""}
                  </span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" className={btn} aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? "" : m.id)}>{open === m.id ? "Hide" : "Read"}</button>
                    {m.status === "waiting" && <button type="button" className={btn} disabled={!!busy} onClick={() => act(m.id, { action: "stop", id: m.id }, "Stopped.")}>Stop</button>}
                    {["waiting", "failed", "stopped"].includes(m.status) && data.channels[m.channel].ready && (
                      <button type="button" className={btn} disabled={!!busy} onClick={() => act(m.id, { action: "send", id: m.id }, "On its way, within a minute or two.")}>Send now</button>
                    )}
                  </span>
                </div>
                {open === m.id && <div className="mt-3 rounded-md bg-[#0f171e] p-4"><Bubble text={m.text} /></div>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
