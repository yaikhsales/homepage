"use client";

/* Rows of sessions for one event: each a date with times, held on-site
 * (venue + map link) or online (meeting link, ID, passcode). Used by the
 * Add event form and by "Edit sessions" on a saved event. */

export type SessionDraft = {
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  mode: "onsite" | "online";
  venue: string;
  mapUrl: string;
  link: string;
  meetingId: string;
  passcode: string;
};

type SavedSession = {
  date: string;
  endDate?: string;
  mode?: "onsite" | "online";
  venue?: string;
  mapUrl?: string;
  time?: string;
  startTime?: string;
  endTime?: string;
  join?: { link: string; meetingId?: string; passcode?: string };
};

const FIELD =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-[13px] text-yai-navy " +
  "focus:outline-none focus:ring-2 focus:ring-yai-orange/40 focus:border-yai-orange disabled:opacity-60";
const LABEL = "block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1";

export function blankSession(prev?: SessionDraft): SessionDraft {
  return {
    date: "",
    endDate: "",
    startTime: prev?.startTime || "09:00",
    endTime: prev?.endTime || "12:00",
    mode: prev?.mode || "onsite",
    venue: prev?.mode === "onsite" ? prev.venue : "",
    mapUrl: prev?.mode === "onsite" ? prev.mapUrl : "",
    link: "",
    meetingId: "",
    passcode: "",
  };
}

/** A saved event's sessions, as editable rows. Older rows kept the map link
 *  on the event, not the session, so on-site rows fall back to it. */
export function draftsFrom(saved: SavedSession[] | undefined, eventMapUrl = ""): SessionDraft[] {
  return (saved || []).map((s) => {
    const [st, et] = (s.time || "").split(/[–-]/).map((x) => x.trim());
    return {
      date: s.date,
      endDate: s.endDate && s.endDate > s.date ? s.endDate : "",
      startTime: s.startTime || st || "",
      endTime: s.endTime || et || "",
      mode: s.mode === "online" ? "online" : "onsite",
      venue: s.mode === "online" ? "" : s.venue || "",
      mapUrl: s.mapUrl || (s.mode === "online" ? "" : eventMapUrl),
      link: s.join?.link || "",
      meetingId: s.join?.meetingId || "",
      passcode: s.join?.passcode || "",
    };
  });
}

/** What the API takes. */
export function toPayload(rows: SessionDraft[]) {
  return rows.map((r) => ({
    date: r.date,
    ...(r.endDate && r.endDate > r.date ? { endDate: r.endDate } : {}),
    startTime: r.startTime,
    endTime: r.endTime,
    mode: r.mode,
    ...(r.mode === "onsite"
      ? { venue: r.venue, mapUrl: r.mapUrl }
      : { join: { link: r.link, meetingId: r.meetingId, passcode: r.passcode } }),
  }));
}

export function SessionsEditor({
  rows,
  onChange,
  disabled,
}: {
  rows: SessionDraft[];
  onChange: (rows: SessionDraft[]) => void;
  disabled?: boolean;
}) {
  const set = (i: number, patch: Partial<SessionDraft>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="rounded-md border border-gray-300 bg-white p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-yai-navy">Session {i + 1}</span>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md bg-[#e4dfd0] p-0.5">
                {([
                  ["onsite", "📍 On-site"],
                  ["online", "💻 Online"],
                ] as const).map(([v, label]) => (
                  <button key={v} type="button" disabled={disabled} aria-pressed={r.mode === v}
                    onClick={() => set(i, { mode: v })}
                    className={`rounded px-2.5 py-0.5 text-[11px] font-bold transition ${
                      r.mode === v ? "bg-white text-yai-navy shadow-sm" : "text-gray-500 hover:text-yai-navy"
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
              {rows.length > 1 && (
                <button type="button" disabled={disabled} title="Remove this session"
                  onClick={() => onChange(rows.filter((_, j) => j !== i))}
                  className="rounded px-1.5 text-[14px] font-bold text-gray-400 hover:text-rose-600">×</button>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label className={LABEL}>Date</label>
              <input type="date" required value={r.date} disabled={disabled}
                onChange={(e) => set(i, { date: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>Until <span className="font-normal normal-case">(if 2+ days)</span></label>
              <input type="date" min={r.date || undefined} value={r.endDate} disabled={disabled}
                onChange={(e) => set(i, { endDate: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>Starts</label>
              <input type="time" required value={r.startTime} disabled={disabled}
                onChange={(e) => set(i, { startTime: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>Ends</label>
              <input type="time" required value={r.endTime} disabled={disabled}
                onChange={(e) => set(i, { endTime: e.target.value })} className={FIELD} />
            </div>

            {r.mode === "onsite" ? (
              <>
                <div>
                  <label className={LABEL}>Venue</label>
                  <input type="text" required maxLength={200} placeholder="CGTI · Phnom Penh SEZ" value={r.venue}
                    disabled={disabled} onChange={(e) => set(i, { venue: e.target.value })} className={FIELD} />
                </div>
                <div className="sm:col-span-3">
                  <label className={LABEL}>Google Maps link <span className="font-normal normal-case">(optional)</span></label>
                  <input type="url" maxLength={500} placeholder="https://maps.app.goo.gl/..." value={r.mapUrl}
                    disabled={disabled} onChange={(e) => set(i, { mapUrl: e.target.value })} className={FIELD} />
                </div>
              </>
            ) : (
              <>
                <div className="sm:col-span-2">
                  <label className={LABEL}>Meeting link <span className="font-normal normal-case">(Teams, Zoom or Google Meet — printed on the attendance card)</span></label>
                  <input type="url" required maxLength={500} placeholder="https://teams.microsoft.com/meet/..." value={r.link}
                    disabled={disabled} onChange={(e) => set(i, { link: e.target.value })} className={FIELD} />
                </div>
                <div>
                  <label className={LABEL}>Meeting ID</label>
                  <input type="text" maxLength={60} placeholder="422 968 043 277 096" value={r.meetingId}
                    disabled={disabled} onChange={(e) => set(i, { meetingId: e.target.value })} className={FIELD} />
                </div>
                <div>
                  <label className={LABEL}>Passcode</label>
                  <input type="text" maxLength={60} value={r.passcode}
                    disabled={disabled} onChange={(e) => set(i, { passcode: e.target.value })} className={FIELD} />
                </div>
              </>
            )}
          </div>
        </div>
      ))}

      <button type="button" disabled={disabled || rows.length >= 20}
        onClick={() => onChange([...rows, blankSession(rows[rows.length - 1])])}
        className="rounded-full border border-dashed border-yai-navy/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-yai-navy hover:bg-white">
        + Add session
      </button>
    </div>
  );
}
