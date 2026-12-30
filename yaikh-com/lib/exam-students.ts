import "server-only";
/* Students of the Claude certification program (enrolment on /claude-exam/<track>).
 *
 * Rows live in `exam_students`, CC-YYYY-NNNN. Step 1 of the form (email + Telegram) already saves a row as "started",
 * so the team can reach someone who stopped half way. Finishing the form makes it "new" = waiting for Texlink.
 *
 * Passwords are kept only as scrypt hashes. A signed-in student holds a random token; the row keeps its SHA-256, so
 * nothing here depends on a shared signing key.
 */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "crypto";
import type { Collection } from "mongodb";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { findCode } from "@/lib/codes";
import { getDb } from "@/lib/mongo";
import { asPath, type Path, type Status, type Track } from "@/lib/exam-program";
import type { MockResult, MockSet } from "@/lib/exam-training";

export const STUDENT_COOKIE = "yai_student";
export const STUDENT_DAYS = 30;

export type Student = {
  no: string; track: Track; status: Status; email: string; telegram: string; lang: string;
  name?: string; birthDate?: string; school?: string; subject?: string; country?: string; path?: Path;
  password?: string;
  agreed?: { version: string; at: Date; partnerEmailUsd: number; trainingUsd: number };
  draft?: { hash: string; until: Date };
  sessions?: { hash: string; until: Date }[];
  note?: string;
  /** The yaikh.com address, once Texlink has made it. */
  partnerEmail?: string;
  /** Finished parts of the training, keys from lib/exam-training.ts. */
  training?: string[];
  mockOpen?: { set: MockSet; at: Date };
  mocks?: MockResult[];
  passedAt?: Date; internAt?: Date;
  log?: { at: Date; by: string; status: Status }[];
  createdAt: Date; submittedAt?: Date; updatedAt: Date;
};

let ready: Promise<unknown> | null = null;
export async function students(): Promise<Collection<Student>> {
  const col = (await getDb()).collection<Student>("exam_students");
  ready ??= Promise.all([col.createIndex({ email: 1 }, { unique: true }), col.createIndex({ no: 1 }, { unique: true })])
    .catch((e) => { ready = null; throw e; });
  await ready;
  return col;
}

/** A whole class enrols in the same minute, so the number comes from an atomic counter. */
export async function nextStudentNo(): Promise<string> {
  const year = new Date(Date.now() + 7 * 3600e3).getUTCFullYear(); // Phnom Penh year
  const c = await (await getDb()).collection<{ _id: string; n: number }>("counters")
    .findOneAndUpdate({ _id: `exam_students-${year}` }, { $inc: { n: 1 } }, { upsert: true, returnDocument: "after" });
  return `CC-${year}-${String(c!.n).padStart(4, "0")}`;
}

/* ── secrets ── */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(password, salt)).toString("base64")}`;
}
/** Takes the same time whether or not the email is known. */
export async function passwordOk(password: string, stored?: string) {
  const [salt, key] = (stored || `${Buffer.alloc(16).toString("base64")}.${Buffer.alloc(64).toString("base64")}`).split(".").map((p) => Buffer.from(p, "base64"));
  return timingSafeEqual(await derive(password, salt), key) && !!stored;
}

export async function openSession(no: string): Promise<string> {
  const token = newToken();
  const until = new Date(Date.now() + STUDENT_DAYS * 86400e3);
  await (await students()).updateOne({ no }, { $push: { sessions: { $each: [{ hash: hashToken(token), until }], $slice: -5 } } });
  return token;
}
export async function studentByCookie(value?: string): Promise<Student | null> {
  if (!value) return null;
  return (await students()).findOne({ sessions: { $elemMatch: { hash: hashToken(value), until: { $gt: new Date() } } } });
}

/** What a student sees about themselves. */
export const ownView = (s: Student) => ({
  no: s.no, track: s.track, status: s.status, email: s.email, telegram: s.telegram,
  name: s.name, birthDate: s.birthDate, school: s.school, subject: s.subject, country: s.country, path: asPath(s.path),
  partnerEmail: s.partnerEmail || "", training: s.training || [], mocks: s.mocks || [], passed: !!s.passedAt, intern: !!s.internAt,
});
export type OwnView = ReturnType<typeof ownView>;

/** The training and the mock exams are for students Texlink has accepted. */
export async function acceptedStudent(cookies: { get(name: string): { value: string } | undefined }) {
  const s = await studentByCookie(cookies.get(STUDENT_COOKIE)?.value);
  return s?.status === "accepted" ? s : null;
}

/** Who on the team may read students' birth dates and contacts. Stricter than the calendar: three access codes are
 *  written in this public repository (lib/codes.ts), and without YAI_COOKIE_SECRET anyone can forge the team cookie.
 *  So it takes that secret plus a code from YAI_ACCESS_CODES whose name ends in "team", e.g. `<code>:Texlink team`. */
export function studentStaff(cookies: { get(name: string): { value: string } | undefined }): { viewer: string } | { error: "unauthorized" } | { error: "locked"; signedInAs: string; teamCode: boolean } {
  const viewer = verifySession(cookies.get(COOKIE_NAME)?.value);
  if (!viewer) return { error: "unauthorized" };
  const teamCode = / team$/i.test(viewer);
  if (!process.env.YAI_COOKIE_SECRET || !teamCode) return { error: "locked", signedInAs: findCode(viewer) ? "a code without a name" : viewer, teamCode }; // a code added without a name is its own label
  return { viewer };
}
