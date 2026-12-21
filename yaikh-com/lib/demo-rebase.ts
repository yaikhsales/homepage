/* Demo seed dates → today (audit 2026-12-21).
 *
 * Meeting-room and car bookings were seeded on 2026-06-20/21, so the screens said "Today 0" and showed
 * 6-month-old trips still "in progress". Seeded rows (created before SEED_CUTOFF) are shown with their
 * dates moved forward so the seed's first day is today in Phnom Penh; rows people add later keep their
 * real dates. Nothing is written back to the database.
 */

const SEED_DAY0 = "2026-06-20";
const SEED_CUTOFF = "2026-06-22";
const DAY = 86_400_000;

export function todayPP(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function seedOffsetDays(): number {
  return Math.round((Date.parse(todayPP()) - Date.parse(SEED_DAY0)) / DAY);
}

export function shiftDay(d: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return new Date(Date.parse(d) + days * DAY).toISOString().slice(0, 10);
}

function isSeed(doc: Record<string, unknown>): boolean {
  const c = doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt || "");
  return !!c && c < SEED_CUTOFF;
}

/** Move the seeded rows' `date` field so the seed's first day lands on today. */
export function rebaseSeedDates<T extends Record<string, unknown>>(docs: T[], field = "date"): T[] {
  const off = seedOffsetDays();
  if (off <= 0) return docs;
  return docs.map((d) => (isSeed(d) && typeof d[field] === "string" ? { ...d, [field]: shiftDay(d[field] as string, off) } : d));
}

/** A `date=` query asked for a shown day: match both real rows on that day and seeded rows shown on it. */
export function dateQuery(date: string): { $in: string[] } {
  return { $in: [date, shiftDay(date, -seedOffsetDays())] };
}
