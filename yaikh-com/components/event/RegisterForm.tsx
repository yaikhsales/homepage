"use client";

/* Sign-up form on the public event page — what a scanned QR leads to.
 *
 *   Name           [            ]
 *   Confirm — we may contact you by   ☐ Email  ☐ Phone  ☐ Telegram
 *   (a box opens for each one ticked)
 *   [ Submit ]
 *
 * Only the details for ticked channels are sent: we do not keep a phone
 * number someone typed and then said we may not use.
 */

import { useState } from "react";
import { createPortal } from "react-dom";
import { evT, evDayShort, type EvLang } from "./strings";
import { AttendanceCard } from "./AttendanceCard";
import { dayIsOver, sessionPlatform } from "@/lib/event-sessions";
import type { EventViewData } from "./EventView";

const FIELD =
  "w-full min-w-0 rounded-lg border border-white bg-white px-3 py-2.5 text-[15px] text-yai-blue-deep " +
  "placeholder-yai-blue-deep/40 focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent " +
  "disabled:opacity-60";
const CHANNELS = [
  { value: "email", type: "email", max: 200, ph: "emailPh", hint: "emailHint" },
  { value: "phone", type: "tel", max: 40, ph: "phonePh", hint: "phoneHint" },
  { value: "telegram", type: "text", max: 80, ph: "telegramPh", hint: "telegramHint" },
] as const;
type Channel = (typeof CHANNELS)[number]["value"];

export function RegisterForm({ ev, days, lang = "en" }: { ev: EventViewData; days: string[]; lang?: EvLang }) {
  const eventId = ev.id;
  const t = (k: Parameters<typeof evT>[1]) => evT(lang, k);
  const [name, setName] = useState("");
  const [via, setVia] = useState<Channel[]>([]);
  const [detail, setDetail] = useState<Record<Channel, string>>({ email: "", phone: "", telegram: "" });
  // A one-day event needs no choice; a multi-day one asks which ONE day —
  // a registration is for a single day's seat.
  const multiDay = days.length > 1;
  // Finished days stay on the list, stamped, but cannot be picked.
  const open = days.filter((d) => !dayIsOver(d, ev));
  const [attend, setAttend] = useState<string>(open.length === 1 ? open[0] : multiDay ? "" : days[0] || "");
  const [website, setWebsite] = useState(""); // honeypot
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; day: string; name: string; recovered: boolean; token: string } | null>(null);
  // New sign-up, or getting back the card of an earlier one.
  const [mode, setMode] = useState<"new" | "recover">("new");
  // A new sign-up that looks like an earlier one: ask once before saving.
  const [ask, setAsk] = useState(false);

  const toggle = (c: Channel) =>
    setVia((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]));

  const submit = async (e: React.FormEvent | null, confirm?: "new") => {
    e?.preventDefault();
    if (saving) return;
    if (multiDay && !attend) {
      setError(t("tickDay"));
      return;
    }
    if (via.length === 0) {
      setError(t("tickOne"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: via.includes("email") ? detail.email : "",
          phone: via.includes("phone") ? detail.phone : "",
          telegram: via.includes("telegram") ? detail.telegram : "",
          contactVia: via,
          attendDays: attend ? [attend] : [],
          website,
          mode,
          ...(confirm ? { confirm } : {}),
        }),
      });
      const data = await res.json();
      if (data?.maybeRegistered) {
        setAsk(true);
        return;
      }
      setAsk(false);
      if (data?.notFound) {
        setError(t("notFound"));
        return;
      }
      if (data?.dayOver) {
        setAttend("");
        setError(t("dayOver"));
        return;
      }
      if (!res.ok || !data?.ok) {
        // Server messages are English; in another language show our own wording.
        setError(lang === "en" && data?.error ? data.error : t("failed"));
        return;
      }
      setDone({
        code: String(data.checkInCode || ""),
        day: (data.attendDays && data.attendDays[0]) || attend || days[0],
        name: String(data.name || name).trim(),
        recovered: Boolean(data.recovered),
        token: String(data.cardToken || ""),
      });
    } catch {
      setError(t("network"));
    } finally {
      setSaving(false);
    }
  };

  if (done && done.code) {
    return <AttendanceCard ev={ev} name={done.name} code={done.code} day={done.day} lang={lang} recovered={done.recovered} token={done.token} />;
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-white bg-white/10 p-8 text-center backdrop-blur-md">
        <p className="text-2xl font-bold text-white">{t("doneTitle")}</p>
        <p className="mt-2 text-white/75">{t("doneBody")}</p>
        <a href="/" className="mt-6 inline-block text-sm font-semibold text-white/80 underline hover:text-white">
          {t("home")}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-white bg-white/10 p-6 backdrop-blur-md sm:p-8">
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-white p-1">
        {([
          ["new", t("modeNew")],
          ["recover", t("modeRecover")],
        ] as const).map(([v, label]) => (
          <button key={v} type="button" disabled={saving} aria-pressed={mode === v}
            onClick={() => { setMode(v); setError(null); }}
            className={`rounded-lg px-3 py-2.5 text-base font-bold transition ${
              mode === v ? "bg-white text-yai-blue-deep" : "text-white hover:bg-white/15"
            }`}>
            {label}
          </button>
        ))}
      </div>
      {mode === "recover" && <p className="mb-4 text-sm text-white/85">{t("recoverHelp")}</p>}

      <div className="mb-4">
        <label className="sr-only" htmlFor="rg-name">{t("name")}</label>
        <input id="rg-name" required minLength={2} maxLength={120} value={name}
          disabled={saving} onChange={(e) => setName(e.target.value)}
          className={FIELD} placeholder={t("name")} />
      </div>

      {multiDay && (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-semibold text-white">{t("attend")}</legend>
          {Array.from(new Set(days.map((d) => d.slice(0, 4)))).map((year) => (
            <div key={year} className="mb-3 last:mb-0">
              <div className="mb-2 flex items-center gap-2 text-base font-bold tracking-widest text-white">
                <span>{year}</span>
                <span className="h-px flex-1 bg-white" />
              </div>
              <div className="flex flex-col gap-3">
                {days.filter((d) => d.startsWith(year)).map((d) => {
                  const on = attend === d;
                  const s = ev.sessions?.find((x) => d >= x.date && d <= (x.endDate || x.date));
                  const online = s?.mode === "online";
                  const platform = sessionPlatform(s?.join?.link);
                  const venueName = (s?.venue || ev.venue || "").split("·")[0].trim();
                  const place = online
                    ? `${evT(lang, "onlineWord")}${platform ? ` · ${platform}` : ""}`
                    : venueName;
                  const isCgti = /\bCGTI\b/i.test(s?.venue || ev.venue || "");
                  const time = s?.time || ev.time;
                  const over = !open.includes(d);
                  return (
                    <label key={d} aria-disabled={over || undefined}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2.5 text-xl transition focus-within:ring-2 focus-within:ring-yai-orange ${
                        over ? "cursor-not-allowed border-white bg-white/5 text-white" : on ? "cursor-pointer" : "day-glow cursor-pointer"
                      } ${
                        over ? "" : on ? "border-white bg-white text-yai-blue-deep" : "border-white bg-white/5 text-white hover:bg-white/15"
                      }`}>
                      <input type="radio" name="rg-day" className="sr-only" checked={on && !over} disabled={saving || over}
                        onChange={() => setAttend(d)} />
                      <span className={`flex shrink-0 items-center gap-1.5 text-2xl leading-none ${over ? "opacity-60" : ""}`} aria-hidden="true">
                        {online ? (
                          <>💻{platform === "Teams" && <TeamsIcon />}</>
                        ) : isCgti ? (
                          <>💻<img src="/cgti-icon.png" alt="" className="h-7 w-7 rounded-full" /></>
                        ) : "📍"}
                      </span>
                      <span className={`font-semibold ${over ? "opacity-60" : ""}`}>{evDayShort(lang, d, false)}</span>
                      {time && <span className={`font-medium ${over ? "opacity-60" : ""}`}>{time}</span>}
                      {place && <span className="sr-only">{place}</span>}
                      {over && (
                        <span className={`ml-auto inline-block -rotate-3 whitespace-nowrap rounded-md border-2 border-emerald-300 px-2.5 py-1 text-sm font-extrabold leading-snug text-emerald-300 ${
                          lang === "en" ? "uppercase tracking-wide" : ""
                        }`}>
                          ✓ {t("dayDone")}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </fieldset>
      )}

      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-semibold text-white">{t("consent")}</legend>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((c) => {
            const on = via.includes(c.value);
            return (
              <label key={c.value}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-3 text-lg font-semibold transition ${
                  on ? "border-white bg-white text-yai-blue-deep" : "border-white bg-white/5 text-white hover:bg-white/15"
                }`}>
                <input type="checkbox" className="h-6 w-6 accent-yai-orange" checked={on}
                  disabled={saving} onChange={() => toggle(c.value)} />
                {t(c.value)}
              </label>
            );
          })}
        </div>
      </fieldset>

      {CHANNELS.filter((c) => via.includes(c.value)).map((c) => (
        <div key={c.value} className="mb-3">
          <label className="sr-only" htmlFor={`rg-${c.value}`}>{t(c.value)}</label>
          <input id={`rg-${c.value}`} type={c.type} required maxLength={c.max}
            value={detail[c.value]} disabled={saving} placeholder={t(c.ph)}
            aria-describedby={`rg-${c.value}-hint`}
            inputMode={c.value === "phone" ? "tel" : c.value === "email" ? "email" : undefined}
            onChange={(e) => setDetail((d) => ({ ...d, [c.value]: e.target.value }))}
            className={FIELD} />
          <p id={`rg-${c.value}-hint`} className="mt-1 px-1 text-xs text-white/70">{t(c.hint)}</p>
        </div>
      ))}

      {/* Honeypot — hidden from people, irresistible to bots. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="rg-website">Website</label>
        <input id="rg-website" tabIndex={-1} autoComplete="off" value={website}
          onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {error && <p className="mb-4 mt-2 text-sm font-semibold text-rose-200">{error}</p>}

      <button type="submit" disabled={saving}
        className="mt-3 w-full rounded-lg bg-white py-3 font-bold text-yai-blue transition hover:bg-white/95 disabled:opacity-50">
        {saving ? t("submitting") : mode === "recover" ? t("modeRecover") : t("submit")}
      </button>

      {/* On the page body: the form's backdrop blur would otherwise trap a
          fixed pop-up inside the form box. */}
      {ask && createPortal(
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white bg-[#1E2A6B] p-6 text-white shadow-2xl">
            <p className="text-xl font-bold">{t("dupTitle")}</p>
            <p className="mt-3 text-[15px] text-white/90">{t("dupBody")}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" disabled={saving}
                onClick={() => { setAsk(false); setMode("recover"); setError(null); }}
                className="rounded-full bg-yai-orange px-5 py-3 text-base font-bold text-white disabled:opacity-50">
                {t("dupYes")}
              </button>
              <button type="button" disabled={saving} onClick={() => submit(null, "new")}
                className="rounded-full border border-white px-5 py-3 text-base font-bold text-white disabled:opacity-50">
                {t("dupNo")}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </form>
  );
}

function TeamsIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-7 w-7" aria-hidden="true">
      <rect x="1" y="3" width="13" height="14" rx="2.5" fill="#5059C9" />
      <circle cx="16" cy="6" r="2.5" fill="#7B83EB" />
      <rect x="12" y="9" width="7" height="7" rx="2" fill="#7B83EB" />
      <path d="M4.5 7h6v1.6H8.4V14H6.6V8.6H4.5z" fill="#fff" />
    </svg>
  );
}
