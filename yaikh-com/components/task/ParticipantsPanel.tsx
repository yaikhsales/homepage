"use client";

/* Participants tab — a flat list of everyone who has signed up for any of
 * our events. Separate from the calendar, since what matters here is the
 * person and their contact, not the day.
 *
 * Reads both /api/events (to resolve the event name) and
 * /api/registrations (the roster). Comments and social links are left as
 * a TODO — a later tab will grow them in.
 */

import { useEffect, useMemo, useState } from "react";
import { eventMessage, type MessageEvent } from "@/lib/event-message";
import { dayIsOver } from "@/lib/event-sessions";

type Registration = {
  id: string;
  eventId: string;
  name: string;
  email?: string;
  phone?: string;
  telegram?: string;
  contactMethod?: string;
  contactVia?: string[];
  checkInCode?: string;
  emailStatus?: string;
  telegramStatus?: string;
  attendDays?: string[];
  chosenDate?: string;
  createdAt?: string;
};

type EventLite = Omit<MessageEvent, "title" | "sessions"> & {
  id: string;
  title: string;
  sessions?: {
    no?: number;
    date: string;
    endDate?: string;
    mode?: "online" | "onsite";
    venue?: string;
    time?: string;
  }[];
};

type Channel = "email" | "telegram";

/** Where the thank-you can go: the same rule as the automatic queue in the sign-up route. */
function addressOf(r: Registration, c: Channel): string {
  if (c === "email") return r.email || "";
  return r.telegram || (r.contactVia?.includes("phone") ? r.phone || "" : "");
}

/** Outlook or Telegram with the person and the words filled in. A person there presses Send. */
function composeLink(c: Channel, to: string, m: { subject: string; text: string }): string {
  const q = encodeURIComponent;
  return c === "email"
    ? `https://outlook.office.com/mail/deeplink/compose?to=${q(to)}&subject=${q(m.subject)}&body=${q(m.text)}`
    : `https://t.me/${to.replace(/^@/, "")}?text=${q(m.text)}`;
}

function longDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function ParticipantsPanel({ events }: { events: EventLite[] }) {
  const [regs, setRegs] = useState<Registration[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [problem, setProblem] = useState("");

  const markSent = async (r: Registration, channel: Channel) => {
    setProblem("");
    const d = await fetch("/api/registrations", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: r.id, channel }),
    }).then((x) => x.json()).catch(() => null);
    if (!d?.ok) { setProblem(`Could not mark ${r.name} as sent. Please try again.`); return; }
    setRegs((all) => all.map((x) => (x.id === r.id ? { ...x, [channel === "email" ? "emailStatus" : "telegramStatus"]: "sent" } : x)));
    setOpened((o) => ({ ...o, [`${r.id}:${channel}`]: false }));
  };

  useEffect(() => {
    setState("loading");
    fetch("/api/registrations", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.statusText)))
      .then((d) => {
        if (d?.ok && Array.isArray(d.registrations)) { setRegs(d.registrations); setState("ok"); }
        else setState("err");
      })
      .catch(() => setState("err"));
  }, []);

  const eventById = useMemo(() => {
    const m = new Map<string, EventLite>();
    for (const e of events) m.set(e.id, e);
    return m;
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return regs;
    return regs.filter((r) =>
      [r.name, r.email, r.phone, r.telegram, r.checkInCode].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [regs, query]);

  // Resolve the mode (online / onsite) for a given registration by looking
  // up the session whose date matches the day they chose. Falls back to
  // the session's venue text, then to "—" when nothing fits.
  const sessionForReg = (r: Registration) => {
    const ev = eventById.get(r.eventId);
    if (!ev || !ev.sessions || ev.sessions.length === 0) return undefined;
    const days = (r.attendDays && r.attendDays.length) ? r.attendDays : r.chosenDate ? [r.chosenDate] : [];
    const day = days[0];
    if (!day) return undefined;
    return ev.sessions.find((s) => {
      const end = s.endDate || s.date;
      return day >= s.date && day <= end;
    });
  };

  // Sort by the day they signed up to attend (earliest first), then by
  // event title, then by sign-up time. That groups "who's coming on
  // 18 Dec" together — the view the user actually works from.
  const rows = useMemo(() => {
    const dayOf = (r: Registration) =>
      (r.attendDays && r.attendDays[0]) || r.chosenDate || "9999-12-31";
    const titleOf = (r: Registration) => eventById.get(r.eventId)?.title || "";
    return [...filtered].sort((a, b) => {
      const d = dayOf(a).localeCompare(dayOf(b));
      if (d !== 0) return d;
      const t = titleOf(a).localeCompare(titleOf(b));
      if (t !== 0) return t;
      return (a.createdAt || "").localeCompare(b.createdAt || "");
    });
  }, [filtered, eventById]);

  return (
    <section className="rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-4 sm:p-5">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-700">
            Participants · {regs.length}
          </div>
          <p className="mt-1 text-[11px] text-gray-500">
            Everyone who signed up for one of our events. Send opens Outlook or Telegram with the message ready: check it, press Send there, then press Mark as sent here. Use the ecom@yaikh.com mailbox and the TexLink Telegram.
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email, phone, Telegram, code…"
          className="w-64 rounded border border-gray-300 bg-white px-3 py-1.5 text-[12px] outline-none focus:border-yai-orange"
        />
      </header>

      {problem && <p role="alert" className="mb-2 text-[12px] text-rose-600">{problem}</p>}
      {state === "loading" && <p className="text-[12px] text-gray-500">Loading…</p>}
      {state === "err" && <p className="text-[12px] text-rose-600">Could not load participants.</p>}

      {state === "ok" && rows.length === 0 && (
        <p className="text-[12px] text-gray-500">Nobody yet.</p>
      )}

      {state === "ok" && rows.length > 0 && (
        <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-[10px] uppercase tracking-wider text-gray-500">
                <th className="py-2 px-3 font-bold">Code</th>
                <th className="py-2 px-3 font-bold">Name</th>
                <th className="py-2 px-3 font-bold">Contact</th>
                <th className="py-2 px-3 font-bold">Event</th>
                <th className="py-2 px-3 font-bold">Day</th>
                <th className="py-2 px-3 font-bold">Mode</th>
                <th className="py-2 px-3 font-bold">Signed up</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const ev = eventById.get(r.eventId);
                const via = r.contactVia && r.contactVia.length ? r.contactVia : (r.contactMethod ? [r.contactMethod] : []);
                const detail: Record<string, string> = {
                  email: r.email || "", phone: r.phone || "", telegram: r.telegram ? (r.telegram.startsWith("+") ? r.telegram : `@${r.telegram}`) : "",
                };
                const dayIso = r.attendDays?.[0] || r.chosenDate || "";
                const days = (r.attendDays && r.attendDays.length ? r.attendDays : r.chosenDate ? [r.chosenDate] : [])
                  .map(longDate).join(" + ");
                const session = sessionForReg(r);
                const mode = session?.mode;
                return (
                  <tr key={r.id} className="border-b border-gray-100 align-top last:border-0">
                    <td className="py-2 px-3 font-mono font-bold tracking-wider text-yai-orange">{r.checkInCode || "—"}</td>
                    <td className="py-2 px-3 font-semibold text-yai-navy">{r.name}</td>
                    <td className="py-2 px-3 text-gray-700">
                      {via.length === 0 ? "—" : via.map((v) => (
                        <div key={v}>
                          <span className="text-gray-500">{v.charAt(0).toUpperCase() + v.slice(1)}:</span>{" "}
                          {detail[v] || "—"}
                        </div>
                      ))}
                      {(r.emailStatus || r.telegramStatus) && (
                        <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
                          {[["✉", r.emailStatus], ["✈", r.telegramStatus]].filter(([, st]) => st).map(([icon, st]) => (
                            <span key={icon} title={st}
                              className={`rounded px-1.5 py-0.5 ${st === "sent" ? "bg-green-100 text-green-800" : "bg-red-50 text-red-700"}`}>
                              {icon} {st === "sent" ? "sent" : st === "not_configured" ? "not set up" : st === "no_telegram" ? "no Telegram" : "failed"}
                            </span>
                          ))}
                        </div>
                      )}
                      {ev && days && !dayIsOver(dayIso, ev) && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {(["telegram", "email"] as const).map((c) => {
                            const to = addressOf(r, c);
                            if (!to) return null;
                            const key = `${r.id}:${c}`;
                            const sent = (c === "email" ? r.emailStatus : r.telegramStatus) === "sent";
                            return (
                              <span key={c} className="flex gap-1">
                                <a href={composeLink(c, to, eventMessage({ name: r.name, code: r.checkInCode || "", day: dayIso, event: ev }))}
                                  target="_blank" rel="noopener noreferrer" onClick={() => setOpened((o) => ({ ...o, [key]: true }))}
                                  className="whitespace-nowrap rounded border border-gray-300 bg-white px-2 py-1 text-[11px] font-semibold text-yai-navy hover:border-yai-orange">
                                  {sent ? (c === "email" ? "Email again" : "Telegram again") : c === "email" ? "Send email" : "Send Telegram"}
                                </a>
                                {opened[key] && (
                                  <button type="button" onClick={() => void markSent(r, c)}
                                    className="whitespace-nowrap rounded bg-green-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-green-800">
                                    Mark as sent
                                  </button>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 text-gray-700">
                      {ev ? (
                        <a href={ev.slug ? `/${ev.slug}` : `/e/${ev.id}`}
                          className="text-yai-navy underline decoration-gray-300 hover:decoration-yai-orange">
                          {ev.title}
                        </a>
                      ) : <span className="text-gray-400">unknown event</span>}
                    </td>
                    <td className="py-2 px-3 text-gray-700">{days || "—"}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {mode === "online" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 ring-1 ring-sky-200">
                          💻 Online
                        </span>
                      ) : mode === "onsite" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                          📍 On-site
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-gray-500 whitespace-nowrap">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
