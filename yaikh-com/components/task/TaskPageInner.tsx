"use client";

/* Client wrapper for /task.
 *
 * Owns:
 *   - logout button (POSTs /api/auth/logout → router.refresh → back to gate)
 *   - 1-min inactivity auto-logout (mouse / key / scroll / touch resets the
 *     timer); countdown shown next to the Log out button
 *
 * Takes the server-resolved viewer + events so the server component stays
 * a thin shell.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TaskCalendar, type TaskEvent } from "./TaskCalendar";
import { TeamTaskList } from "./TeamTaskList";
import { TaskFilterBar, keyOf, type MonthKey } from "./TaskFilterBar";
import { YaiEventsPanel } from "./YaiEventsPanel";
import { ParticipantsPanel } from "./ParticipantsPanel";
import { ClaudeStudentsPanel } from "./ClaudeStudentsPanel";
import { MessagesPanel } from "./MessagesPanel";

const IDLE_MS = 5 * 60_000; // 5 minutes

export function TaskPageInner({ viewer, events: initialEvents, teamOptions }: {
  viewer: string;
  events: TaskEvent[];
  teamOptions: string[];
}) {
  const router = useRouter();
  const [events, setEvents] = useState<TaskEvent[]>(initialEvents);
  const [feedState, setFeedState] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [filesReady, setFilesReady] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(IDLE_MS / 1000);
  const loggingOut = useRef(false);

  // Filter / cursor state. cursorMonth is the middle of the 3-month strip.
  // selectedMonth + selectedSource scope what the list below shows.
  const today = useMemo(() => new Date(), []);
  const [cursorMonth, setCursorMonth] = useState<MonthKey>(
    () => keyOf(today.getFullYear(), today.getMonth())
  );
  const [selectedMonth, setSelectedMonth] = useState<MonthKey | null>(null);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);

  // Two halves of this page do different jobs: triaging what the scout
  // found, and running our own events. They were stacked on one scroll and
  // got in each other's way, so they are tabs.
  const [tab, setTab] = useState<"task" | "events" | "participants" | "claude" | "messages">("task");

  /* Back from the ecom@yaikh.com sign-in: straight to the tab it started from. */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("email")) setTab("messages");
  }, []);

  const shiftCursor = useCallback((delta: number) => {
    setCursorMonth((mk) => {
      const [y, m] = mk.split("-").map(Number);
      const total = y * 12 + (m - 1) + delta;
      const ny = Math.floor(total / 12);
      const nm = ((total % 12) + 12) % 12;
      return `${ny}-${String(nm + 1).padStart(2, "0")}`;
    });
    // When the strip shifts, drop any month selection that leaves the view.
    setSelectedMonth(null);
  }, []);

  // Per-event local overrides (go / skip / later / assignee) — survive
  // interactions within the session, persist back to Mongo later.
  const [overrides, setOverrides] = useState<Record<string, { status?: "proposed" | "go" | "skip" | "later"; assignee?: string }>>({});
  const setStatus = useCallback((id: string, status: "proposed" | "go" | "skip" | "later") => {
    setOverrides((o) => ({ ...o, [id]: { ...(o[id] || {}), status } }));
  }, []);
  const setAssignee = useCallback((id: string, assignee: string) => {
    setOverrides((o) => ({ ...o, [id]: { ...(o[id] || {}), assignee } }));
  }, []);

  // A newly created event is folded into the same list the feed produced,
  // kept in date order. The filter bar derives its organiser chips from
  // this list, so a new organiser appears as a chip with no extra wiring.
  const addEvent = useCallback((created: TaskEvent) => {
    setEvents((prev) =>
      [...prev, created].sort((a, b) => a.date.localeCompare(b.date))
    );
  }, []);

  const ourCount = useMemo(
    () => events.filter((e) => e.origin === "manual").length,
    [events]
  );

  // The Task tab shows everything: the outside feed (Telegram / Facebook
  // scout) and our own events, since our events are internal work too. The
  // Yai events tab narrows to ours only.
  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (selectedMonth && e.date.slice(0, 7) !== selectedMonth) return false;
      if (selectedSource && e.sourceSlug !== selectedSource) return false;
      return true;
    });
  }, [events, selectedMonth, selectedSource]);

  // Pull live events from /api/events once on mount; keeps initialEvents
  // as a safe fallback if the API is down.
  useEffect(() => {
    let cancelled = false;
    setFeedState("loading");
    fetch("/api/events", { credentials: "same-origin" })
      .then((r) => r.ok ? r.json() : Promise.reject(r.statusText))
      .then((d) => {
        if (cancelled) return;
        if (d?.ok && Array.isArray(d.events)) {
          setEvents(d.events);
          setFilesReady(Boolean(d.filesReady));
          setFeedState("ok");
        } else {
          setFeedState("err");
        }
      })
      .catch(() => { if (!cancelled) setFeedState("err"); });
    return () => { cancelled = true; };
  }, []);

  const logout = useCallback(async () => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.refresh();
    }
  }, [router]);

  useEffect(() => {
    let expireAt = Date.now() + IDLE_MS;
    const kick = () => { expireAt = Date.now() + IDLE_MS; };

    const activityEvents = ["mousemove", "keydown", "mousedown", "scroll", "touchstart"];
    for (const e of activityEvents) {
      window.addEventListener(e, kick, { passive: true });
    }

    const tick = window.setInterval(() => {
      const remainMs = expireAt - Date.now();
      const remainSec = Math.max(0, Math.ceil(remainMs / 1000));
      setSecondsLeft(remainSec);
      if (remainMs <= 0) {
        window.clearInterval(tick);
        logout();
      }
    }, 500);

    return () => {
      window.clearInterval(tick);
      for (const e of activityEvents) {
        window.removeEventListener(e, kick);
      }
    };
  }, [logout]);

  return (
    <main className={`min-h-screen bg-[#f3f0e8] px-4 ${tab === "claude" ? "py-4" : "py-8 sm:px-8 sm:py-12"}`}>
      <div className={`mx-auto ${tab === "claude" ? "max-w-[1840px]" : "max-w-7xl"}`}>
        <div className="mb-3 flex items-center justify-end gap-3">
          <div
            className={`text-[10px] ${secondsLeft <= 15 ? "text-rose-600 font-semibold" : "text-gray-500"}`}
            title="You will be signed out after 1 minute of inactivity"
          >
            auto-logout in {secondsLeft}s
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded border border-gray-400 bg-white hover:bg-gray-100 text-gray-700"
          >
            Log out
          </button>
        </div>

        <div className="mb-4 inline-flex max-w-full flex-wrap rounded-lg bg-[#e4dfd0] p-1">
          {([
            ["task", "Task"],
            ["events", "Yai events"],
            ["participants", "Participants"],
            ["claude", "Claude certification"],
            ["messages", "Messages"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              aria-pressed={tab === value}
              className={`rounded-md px-4 py-1.5 text-[12px] font-bold uppercase tracking-wider transition ${
                tab === value
                  ? "bg-white text-yai-navy shadow-sm"
                  : "text-gray-500 hover:text-yai-navy"
              }`}
            >
              {label}
              {value === "events" && ourCount > 0 && (
                <span className="ml-1.5 font-normal text-gray-400">{ourCount}</span>
              )}
            </button>
          ))}
        </div>

        {tab === "task" && (
          <>
            <TaskCalendar
              events={filteredEvents}
              cursorMonth={cursorMonth}
              overrides={overrides}
              onSetStatus={setStatus}
            />

            <TaskFilterBar
              cursorMonth={cursorMonth}
              onShift={shiftCursor}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              selectedSource={selectedSource}
              onSelectSource={setSelectedSource}
              events={events}
            />

            <TeamTaskList
              events={filteredEvents}
              teamOptions={teamOptions}
              overrides={overrides}
              onSetStatus={setStatus}
              onSetAssignee={setAssignee}
            />
          </>
        )}

        {tab === "events" && (
          <YaiEventsPanel
            events={events}
            onCreated={addEvent}
            filesReady={filesReady}
            onUpdated={(id, patch) =>
              setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)))
            }
          />
        )}

        {tab === "claude" && <ClaudeStudentsPanel />}

        {tab === "participants" && (
          <ParticipantsPanel
            events={events
              .filter((e) => e.origin === "manual")
              .map((e) => ({
                id: e.id,
                title: e.title,
                titleKm: e.titleKm,
                titleZh: e.titleZh,
                venue: e.venue,
                mapUrl: e.mapUrl,
                time: e.time,
                slug: e.slug,
                sessions: e.sessions,
              }))}
          />
        )}

        {tab === "messages" && <MessagesPanel />}
      </div>
    </main>
  );
}
