/* The Claude certification program sold on /claude-exam: who it is for and what it costs. One place for every price.
 * Prices from Gamini (2026-12-30). Exam facts: Anthropic's CCAR-F exam guide v1.1 (November 2026) and Pearson's exam
 * page (10 December 2026), linked on the plan page. */
export const TRACKS = ["cambodia", "international"] as const;
export type Track = (typeof TRACKS)[number];
export const isTrack = (v: unknown): v is Track => TRACKS.includes(v as Track);

/** The four certificates a student can choose. */
export const PATHS = ["Architect Foundations", "Architect Professional", "Developer Foundations", "Developer Professional"] as const;
export type Path = (typeof PATHS)[number];
/** The first enrolments say only "Architect" or "Developer": both start with Foundations. */
export const asPath = (v: unknown) => PATHS.find((p) => p === v || p === `${v} Foundations`);

export const PARTNER_EMAIL_USD = 12;
export const TRAINING_USD: Record<Track, number> = { cambodia: 0, international: 120 }; // a year
export const EXAM_FEE_USD = 125; // Architect Foundations list price, never paid to us. Charged by Pearson for Anthropic; the pages say only Anthropic (Gamini, 2026-12-30)
export const EXAM_FEE_PAID_USD = 132; // what Gamini really paid at Pearson (2026-12-30)

/** The short vertical film on each card, e.g. "/assets/claude-exam/khmer-3.mp4" with its first picture beside it as .jpg.
 *  A card without one shows no film. A changed film needs a new name: Cloudflare keeps the old answer for 4 hours. */
export const TRACK_VIDEO: Partial<Record<Track, string>> = { cambodia: "/assets/claude-exam/khmer-3.mp4", international: "/assets/claude-exam/international-3.mp4" };

/** Changes whenever the rules a student ticks change; stored with their agreement. */
export const RULES_VERSION = "2026-12-30b";

export const EXAM_GUIDE = "https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf";
/** Where a student with a yaikh.com email registers; it goes on to Pearson for the payment. Needs a sign-in. */
export const PARTNER_ACADEMY = "https://anthropic-partners.skilljar.com/claude-certified-architect-foundations-certification";

export const STATUSES = ["started", "new", "contacted", "accepted", "declined"] as const;
export type Status = (typeof STATUSES)[number];

/** One try at Anthropic's exam: the student has paid the exam fee, and later the result. The team marks both by hand. */
export type ExamTry = { paidAt: Date | string; paidBy: string; result?: "pass" | "fail"; at?: Date | string; by?: string };
export const EXAM_MARKS = ["paid", "pass", "fail", "undo"] as const;
export type ExamMark = (typeof EXAM_MARKS)[number];
/** The tries after a mark, or null when it does not fit: a result needs a paid try, a new try needs a failed one before it. */
export function markExam(tries: ExamTry[] = [], mark: ExamMark, by: string, now: Date | string): ExamTry[] | null {
  const last = tries[tries.length - 1], before = tries.slice(0, -1), waiting = !!last && !last.result;
  if (mark === "paid") return !last || last.result === "fail" ? [...tries, { paidAt: now, paidBy: by }] : null;
  if (mark === "undo") return !last ? null : waiting ? before : [...before, { paidAt: last.paidAt, paidBy: last.paidBy }];
  return waiting ? [...before, { ...last, result: mark, at: now, by }] : null;
}
