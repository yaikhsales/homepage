/* Sessions of one event: each is a day (or short run of days) held either
 * on-site at a venue or online with a join link. Staff enter them from the
 * calendar's Add / Edit forms; the server validates them here and derives
 * the event-level fields (date, endDate, dates, venue, time, mapUrl) that
 * the calendar, public list and older code read. */

export type SessionJoin = { link: string; meetingId?: string; passcode?: string };

export type EventSessionDoc = {
  no: number;
  date: string;
  endDate?: string;
  mode: "onsite" | "online";
  venue: string;
  mapUrl?: string;
  startTime?: string;
  endTime?: string;
  time: string;
  join?: SessionJoin;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^\d{2}:\d{2}$/;

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** Name of the meeting service behind a join link, for labels and icons. */
export function sessionPlatform(link?: string): "Teams" | "Zoom" | "Google Meet" | "" {
  if (!link) return "";
  if (/teams\.(microsoft|live)\.com/i.test(link)) return "Teams";
  if (/zoom\.us/i.test(link)) return "Zoom";
  if (/meet\.google\.com/i.test(link)) return "Google Meet";
  return "";
}

/** Validates what the form sent. Returns the cleaned sessions, sorted by
 *  date and numbered 1…n, or an error message for the staff member. */
export function parseSessions(input: unknown): { sessions: EventSessionDoc[] } | { error: string } {
  if (!Array.isArray(input) || input.length === 0) return { error: "Add at least one session." };
  if (input.length > 20) return { error: "At most 20 sessions." };
  const out: EventSessionDoc[] = [];
  for (const [i, raw] of input.entries()) {
    const r = (raw || {}) as Record<string, unknown>;
    const n = i + 1;
    const date = str(r.date, 10);
    if (!ISO.test(date) || Number.isNaN(Date.parse(date))) return { error: `Session ${n}: pick a date.` };
    let endDate = str(r.endDate, 10);
    if (!ISO.test(endDate) || endDate < date) endDate = date;
    if (daysBetween(date, endDate) > 6) return { error: `Session ${n}: a session runs at most 7 days.` };
    const startTime = HM.test(str(r.startTime, 5)) ? str(r.startTime, 5) : "";
    const endTime = HM.test(str(r.endTime, 5)) ? str(r.endTime, 5) : "";
    if (startTime && endTime && endTime <= startTime) return { error: `Session ${n}: end time must be after start time.` };
    const mode = r.mode === "online" ? "online" : "onsite";
    const s: EventSessionDoc = {
      no: n, date, mode, venue: "", startTime, endTime,
      time: startTime && endTime ? `${startTime}–${endTime}` : startTime,
    };
    if (endDate !== date) s.endDate = endDate;
    if (mode === "onsite") {
      s.venue = str(r.venue, 200);
      if (!s.venue) return { error: `Session ${n}: where is it held?` };
      const map = str(r.mapUrl, 500);
      if (map && !/^https:\/\//i.test(map)) return { error: `Session ${n}: the map link must start with https://` };
      if (map) s.mapUrl = map;
    } else {
      const j = (r.join || {}) as Record<string, unknown>;
      const link = str(j.link, 500);
      if (!/^https:\/\//i.test(link)) return { error: `Session ${n}: paste the meeting link (starts with https://).` };
      const platform = sessionPlatform(link);
      s.venue = platform ? `Online · ${platform === "Teams" ? "Microsoft Teams" : platform}` : "Online";
      s.join = { link };
      const meetingId = str(j.meetingId, 60);
      const passcode = str(j.passcode, 60);
      if (meetingId) s.join.meetingId = meetingId;
      if (passcode) s.join.passcode = passcode;
    }
    out.push(s);
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  out.forEach((s, i) => { s.no = i + 1; });
  return { sessions: out };
}

/** Event-level fields that follow from the sessions. */
export function deriveFromSessions(sessions: EventSessionDoc[]) {
  const dates: string[] = [];
  for (const s of sessions) {
    const d = new Date(`${s.date}T00:00:00Z`);
    const end = s.endDate || s.date;
    for (let i = 0; i < 8; i++) {
      const iso = d.toISOString().slice(0, 10);
      if (iso > end) break;
      if (!dates.includes(iso)) dates.push(iso);
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }
  dates.sort();
  const first = sessions[0];
  const onsite = sessions.find((s) => s.mode === "onsite");
  const times = new Set(sessions.map((s) => s.time).filter(Boolean));
  return {
    date: dates[0],
    endDate: dates[dates.length - 1],
    dates,
    // The headline place is the on-site venue; an online-only event says so.
    venue: onsite ? onsite.venue : first.venue,
    mapUrl: onsite?.mapUrl || "",
    startTime: times.size === 1 ? first.startTime || "" : "",
    endTime: times.size === 1 ? first.endTime || "" : "",
    time: times.size === 1 ? first.time : "",
  };
}

/** True once a day of an event has finished, on the Phnom Penh clock (UTC+7,
 *  no summer time). The finish is the last HH:MM in the session's own time,
 *  else the event's; with no time given the day runs to midnight. */
export function dayIsOver(
  day: string,
  ev: { time?: string; endTime?: string; sessions?: { date: string; endDate?: string; time?: string }[] | null },
  now: number = Date.now()
): boolean {
  const s = ev.sessions?.find((x) => day >= x.date && day <= (x.endDate || x.date));
  const times = (s?.time || ev.endTime || ev.time || "").match(/\d{1,2}:\d{2}/g);
  const end = times ? times[times.length - 1].padStart(5, "0") : "23:59";
  const at = Date.parse(`${day}T${end}:00+07:00`);
  return !Number.isNaN(at) && now >= at;
}
