"use client";

/* Monthly calendar grid for /task — matches the Nov 2026 look from the
 * IEWS screen: muted cells, day numbers in top-left, today bordered in
 * blue, event pills inside their cell. Prev / next month arrows in the
 * header. Events are a flat array the caller supplies. */

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HOLIDAY_BY_ISO } from "./cambodia-holidays";

const KIND_TAB_COLOR: Record<string, string> = {
  workshop: "bg-yai-orange",
  funding: "bg-emerald-500",
  expo: "bg-sky-500",
  meeting: "bg-amber-500",
  training: "bg-indigo-500",
  tender: "bg-rose-500",
  other: "bg-gray-400",
};

type DayEntry = { event: TaskEvent; isDeadline: boolean };

function EventTab({ entry, onIgnore, onKeep, onGo }: {
  entry: DayEntry;
  onIgnore: (id: string) => void;
  onKeep: (id: string) => void;
  onGo: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  // The pop-up is drawn on the page, not inside the day cell: the cell hides
  // its overflow, so a pop-up inside it was cut off at the cell's edge.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const { event: e, isDeadline } = entry;
  const color = KIND_TAB_COLOR[e.kind || "other"] || KIND_TAB_COLOR.other;

  useEffect(() => {
    if (!open) return;
    const onDoc = (ev: MouseEvent) => {
      const t = ev.target as Node;
      if (wrapRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const label = isDeadline ? "DL" : "";

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        title={`${isDeadline ? "⏰ Deadline — " : ""}${e.title} · ${e.source}`}
        onClick={(ev) => {
          ev.stopPropagation();
          const r = ev.currentTarget.getBoundingClientRect();
          setPos({ top: r.bottom + 4, left: Math.max(8, Math.min(r.left, window.innerWidth - 300)) });
          setOpen((o) => !o);
        }}
        className={`inline-flex items-center justify-center h-2.5 min-w-[8px] rounded-sm cursor-pointer transition hover:ring-2 hover:ring-yai-navy/40 ${color} ${
          isDeadline ? "ring-1 ring-rose-600/70 outline outline-1 outline-offset-0 outline-rose-700/40" : ""
        }`}
      >
        {label && (
          <span className="text-[7px] font-extrabold text-white leading-none px-0.5">{label}</span>
        )}
      </button>
      {open && pos && createPortal(
        <div ref={popRef} style={{ position: "fixed", top: pos.top, left: pos.left }}
          className="z-[500] w-64 sm:w-72 bg-white border border-gray-300 rounded-md shadow-xl p-3 text-left">
          <div className="flex items-start gap-2">
            {e.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={e.logo} alt="" className="w-6 h-6 rounded-full object-cover bg-gray-200 shrink-0" />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-yai-orange truncate">
                {e.source || "Unknown"}
              </div>
              <div className="mt-0.5 text-[12px] font-semibold text-yai-navy">
                {isDeadline && <span className="text-rose-600">⏰ Deadline — </span>}
                {e.title}
              </div>
            </div>
          </div>
          {e.venue && (
            <div className="mt-2 text-[11px] text-gray-600">📍 {e.venue}</div>
          )}
          {e.time && (
            <div className="mt-1 text-[11px] text-gray-600">🕒 {e.time}</div>
          )}
          {e.link && (
            <a href={e.link} target="_blank" rel="noreferrer" className="mt-1 block text-[11px] text-yai-blue hover:underline break-all">
              {e.link}
            </a>
          )}
          <div className="mt-3 flex items-center gap-1">
            <button
              type="button"
              onClick={() => { onGo(e.id); setOpen(false); }}
              className="flex-1 text-[11px] font-bold uppercase border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 rounded px-2 py-1"
            >
              Go
            </button>
            <button
              type="button"
              onClick={() => { onKeep(e.id); setOpen(false); }}
              className="flex-1 text-[11px] font-bold uppercase border border-amber-300 bg-white text-amber-700 hover:bg-amber-50 rounded px-2 py-1"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => { onIgnore(e.id); setOpen(false); }}
              className="flex-1 text-[11px] font-bold uppercase border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 rounded px-2 py-1"
            >
              Ignore
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export type TaskEvent = {
  id: string;
  date: string;               // ISO yyyy-mm-dd — event / posted-on date
  deadline?: string;          // ISO yyyy-mm-dd — optional deadline; renders a follow-up tab
  title: string;
  titleOriginal?: string;
  source?: string;
  sourceSlug?: string;
  logo?: string;              // "/task-logos/<slug>.jpg"
  dates?: string[];           // legacy: candidate dates
  endDate?: string;           // last day of a multi-day event (= date for one day)
  startTime?: string;         // "HH:MM"
  endTime?: string;           // "HH:MM"
  mapUrl?: string;            // Google Maps link shown on the public page
  catering?: string[];        // "morning" | "lunch" | "afternoon"
  eventNo?: number;           // running number of our own events
  titleKm?: string;           // Khmer title, shown above the English one
  titleZh?: string;           // Chinese title, shown when the page is in 中文
  files?: { id: string; kind: "handout" | "slides" | "photo"; name: string; size: number; type: string; day?: string }[];
  slug?: string;              // "event001" — the short public link
  origin?: string;            // "manual" = ours, "telegram" = scout-found
  kind?: "workshop" | "funding" | "expo" | "meeting" | "training" | "tender" | "other";
  status?: "proposed" | "go" | "skip" | "later";
  venue?: string;
  time?: string;
  link?: string;
  sessions?: {
    no?: number;
    date: string;
    endDate?: string;
    mode?: "online" | "onsite";
    venue?: string;
    mapUrl?: string;
    time?: string;
    startTime?: string;
    endTime?: string;
    join?: { link: string; meetingId?: string; passcode?: string };
  }[];
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_HEADERS = ["S", "M", "T", "W", "T", "F", "S"];

function fmtMonth(year: number, month: number): string {
  return `${MONTH_NAMES[month]} ${year}`;
}

function startOfMonthWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function isoDay(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isSameDay(a: Date, year: number, month: number, day: number): boolean {
  return a.getFullYear() === year && a.getMonth() === month && a.getDate() === day;
}

function MonthGrid({ year, month, byDay, today, onIgnore, onKeep, onGo, onSelectDay, selectedDay }: {
  year: number;
  month: number;
  byDay: Map<string, DayEntry[]>;
  today: Date;
  onIgnore: (id: string) => void;
  onKeep: (id: string) => void;
  onGo: (id: string) => void;
  // When given, a day with events becomes clickable — used by the Yai
  // events tab to open a day's detail below the calendar.
  onSelectDay?: (iso: string) => void;
  selectedDay?: string | null;
}) {
  const startOffset = startOfMonthWeekday(year, month);
  const totalDays = daysInMonth(year, month);
  const cells: Array<{ day: number | null }> = [];
  for (let i = 0; i < startOffset; i++) cells.push({ day: null });
  for (let d = 1; d <= totalDays; d++) cells.push({ day: d });
  while (cells.length % 7 !== 0) cells.push({ day: null });

  return (
    <div className="flex-1 min-w-0">
      <div className="text-center text-sm font-semibold text-yai-navy mb-2">
        {fmtMonth(year, month)}
      </div>
      <div className="grid grid-cols-7 gap-0.5 mb-0.5 text-[10px] uppercase tracking-wider text-gray-600 font-semibold">
        {DAY_HEADERS.map((d, i) => (
          <div key={i} className="text-center py-0.5">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((cell, i) => {
          if (cell.day === null) {
            return <div key={i} className="h-14 sm:h-16" />;
          }
          const day = cell.day;
          const iso = isoDay(year, month, day);
          const entries = byDay.get(iso) || [];
          const isToday = isSameDay(today, year, month, day);
          const holiday = HOLIDAY_BY_ISO.get(iso);
          const picked = selectedDay === iso;
          // A day of one of our own events is filled orange, the way a public
          // holiday is filled pink, so it stands out from the scout feed.
          const ourEvent = entries.find((en) => en.event.origin === "manual")?.event;
          const base = picked
            ? "border-2 border-yai-orange bg-orange-50"
            : isToday
              ? "border-2 border-yai-blue bg-white"
              : ourEvent
                ? "border border-orange-300 bg-orange-200/70"
                : holiday
                  ? "border border-rose-300 bg-rose-100/70"
                  : "border border-gray-300/70 bg-[#cfcbba]/60";
          const clickable = Boolean(onSelectDay) && entries.length > 0;
          const dayColor = isToday
            ? "text-yai-blue"
            : ourEvent ? "text-orange-700" : holiday ? "text-rose-700" : "text-gray-700";
          return (
            <div
              key={i}
              onClick={clickable ? () => onSelectDay!(picked ? "" : iso) : undefined}
              role={clickable ? "button" : undefined}
              tabIndex={clickable ? 0 : undefined}
              onKeyDown={
                clickable
                  ? (ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        onSelectDay!(picked ? "" : iso);
                      }
                    }
                  : undefined
              }
              className={`h-14 sm:h-16 rounded px-1 py-0.5 overflow-hidden ${base} ${
                clickable ? "cursor-pointer hover:ring-2 hover:ring-yai-orange/40" : ""
              }`}
            >
              <div className={`text-[10px] font-bold leading-none ${dayColor}`}>
                {day}
              </div>
              {holiday && (
                <div
                  title={holiday}
                  className="mt-0.5 truncate text-[8px] leading-tight font-semibold text-rose-700 uppercase tracking-wide"
                >
                  {holiday}
                </div>
              )}
              {ourEvent && !onSelectDay && (
                <div
                  title={ourEvent.title}
                  className="mt-0.5 truncate text-[8px] leading-tight font-semibold text-orange-700 uppercase tracking-wide"
                >
                  {ourEvent.title}
                </div>
              )}
              <div className="mt-0.5 flex flex-wrap gap-0.5">
                {onSelectDay
                  ? // Yai events tab: the day itself is the button. A plain
                    // labelled bar, no pop-up — the pop-up's triage actions
                    // belong to the Task tab, and inside a small cell it was
                    // clipped and hid the click that opens the day's detail.
                    entries.slice(0, 2).map((en, j) => (
                      <span
                        key={`${en.event.id}-${j}`}
                        className={`pointer-events-none block w-full truncate rounded-sm px-1 text-[8px] font-bold uppercase leading-[12px] text-white ${
                          KIND_TAB_COLOR[en.event.kind || "other"] || KIND_TAB_COLOR.other
                        }`}
                      >
                        {en.event.title}
                      </span>
                    ))
                  : entries.slice(0, 10).map((en, j) => (
                      <EventTab
                        key={`${en.event.id}-${en.isDeadline ? "d" : "e"}-${j}`}
                        entry={en}
                        onIgnore={onIgnore}
                        onKeep={onKeep}
                        onGo={onGo}
                      />
                    ))}
                {entries.length > 10 && (
                  <span className="text-[8px] text-gray-600 self-end">+{entries.length - 10}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function shiftMonth(y: number, m: number, delta: number): { y: number; m: number } {
  const total = y * 12 + m + delta;
  return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12 };
}

export function TaskCalendar({ events, cursorMonth, overrides, onSetStatus, onSelectDay, selectedDay, emptyNote }: {
  events: TaskEvent[];
  cursorMonth?: string;
  overrides?: Record<string, { status?: "proposed" | "go" | "skip" | "later" }>;
  onSetStatus?: (id: string, status: "proposed" | "go" | "skip" | "later") => void;
  onSelectDay?: (iso: string) => void;
  selectedDay?: string | null;
  emptyNote?: string;
}) {
  const today = useMemo(() => new Date(), []);
  // Cursor is the MIDDLE month of the three-month strip.
  const [internalCursor, setInternalCursor] = useState(() => ({
    y: today.getFullYear(),
    m: today.getMonth(),
  }));
  const cursor = cursorMonth
    ? (() => {
        const [y, m] = cursorMonth.split("-").map(Number);
        return { y, m: m - 1 };
      })()
    : internalCursor;
  const setCursor = setInternalCursor;

  const byDay = useMemo(() => {
    const m = new Map<string, DayEntry[]>();
    // Past sessions stay on the calendar: the day is a record of what ran,
    // not only a list of what is next. Upcoming vs past is a per-event
    // concern, judged separately against today.
    const push = (iso: string, entry: DayEntry) => {
      const arr = m.get(iso) || [];
      arr.push(entry);
      m.set(iso, arr);
    };
    for (const e of events) {
      // Hide events the viewer explicitly ignored — they vanish from both
      // calendar tabs and the follow-up tab on the deadline cell.
      if ((overrides?.[e.id]?.status ?? e.status) === "skip") continue;
      // Our own multi-session events carry a dates[] — one entry per session,
      // not necessarily contiguous (e.g. 18–19 Dec + 26 Dec + 15 Jan + 22 Jan).
      if (Array.isArray(e.dates) && e.dates.length > 1) {
        for (const iso of e.dates) push(iso, { event: e, isDeadline: false });
      } else {
        push(e.date, { event: e, isDeadline: false });
        // A multi-day event belongs on every day it runs, not just the first.
        if (e.endDate && e.endDate > e.date) {
          const d = new Date(`${e.date}T00:00:00`);
          for (let i = 0; i < 31; i++) {
            d.setDate(d.getDate() + 1);
            const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            if (iso > e.endDate) break;
            push(iso, { event: e, isDeadline: false });
          }
        }
      }
      if (e.deadline && e.deadline !== e.date) {
        push(e.deadline, { event: e, isDeadline: true });
      }
    }
    return m;
  }, [events, overrides]);

  const setStatus = onSetStatus || (() => {});
  const onIgnore = (id: string) => setStatus(id, "skip");
  const onKeep   = (id: string) => setStatus(id, "later");
  const onGo     = (id: string) => setStatus(id, "go");

  const upcomingCount = useMemo(() => {
    const cutoffIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    // An event counts as upcoming if ANY of its dates are still ahead: a
    // multi-session workshop stays in the count until its last session is
    // over, not when its first one passed.
    return events.filter((e) => {
      const dates = Array.isArray(e.dates) && e.dates.length ? e.dates : [e.date];
      if (dates.some((d) => d >= cutoffIso)) return true;
      return (e.endDate || e.date) >= cutoffIso;
    }).length;
  }, [events, today]);

  const prev = shiftMonth(cursor.y, cursor.m, -1);
  const next = shiftMonth(cursor.y, cursor.m, +1);
  const strip = [prev, cursor, next];

  const bump = (delta: number) => () => {
    setCursor((c) => shiftMonth(c.y, c.m, delta));
  };

  const controlled = Boolean(cursorMonth);

  return (
    <section className="rounded-lg border border-[#d9d3c1] bg-[#eceadf] p-4 sm:p-5">
      <header className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-700">
          Events · {upcomingCount} upcoming
        </div>
        {!controlled && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Shift earlier"
            onClick={bump(-1)}
            className="w-7 h-7 rounded-full border border-gray-400/60 bg-white/60 hover:bg-white text-gray-700 text-sm flex items-center justify-center"
          >
            ‹
          </button>
          <div className="text-xs font-semibold text-yai-navy">
            {fmtMonth(prev.y, prev.m)} — {fmtMonth(next.y, next.m)}
          </div>
          <button
            type="button"
            aria-label="Shift later"
            onClick={bump(+1)}
            className="w-7 h-7 rounded-full border border-gray-400/60 bg-white/60 hover:bg-white text-gray-700 text-sm flex items-center justify-center"
          >
            ›
          </button>
        </div>
        )}
      </header>

      <div className="flex flex-col lg:flex-row gap-4">
        {strip.map(({ y, m }) => (
          <MonthGrid
            key={`${y}-${m}`}
            year={y}
            month={m}
            byDay={byDay}
            today={today}
            onIgnore={onIgnore}
            onKeep={onKeep}
            onGo={onGo}
            onSelectDay={onSelectDay}
            selectedDay={selectedDay}
          />
        ))}
      </div>

      {events.length === 0 && (
        <p className="mt-3 text-[11px] text-gray-500 italic">
          {emptyNote || "Nothing booked yet. Events feed from the Telegram scout is pending."}
        </p>
      )}
    </section>
  );
}
