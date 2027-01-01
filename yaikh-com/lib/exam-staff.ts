import "server-only";
/* Who on the team may open the student list (birth dates, phone numbers, logins): an own email and password, not the
 * calendar code. The three calendar codes are written in this public repository (lib/codes.ts), so they protect
 * nothing private (Gamini, 2026-12-31: "it should be [my email] and then [a password] to login").
 *
 * The owner comes from Railway: YAI_STUDENT_OWNER = <email>|<hash of a first password>, the hash made by hashPassword().
 * The first sign-in must choose an own password. Forgotten? Put the hash of a new first password there: it opens the list
 * once, closes the old sessions and asks for an own password again. The owner adds the other people in the team calendar, tab "Claude
 * certification"; they also choose their own password first. Rows live in `exam_staff`; passwords only as scrypt hashes. */
import type { Collection } from "mongodb";
import type { NextResponse } from "next/server";
import { findCode, loadCodes } from "@/lib/codes";
import { hashPassword, hashToken, newToken, passwordOk } from "@/lib/exam-students";
import { getDb } from "@/lib/mongo";
import { goodPassword } from "@/lib/password-rule";

export const STAFF_COOKIE = "yai_student_staff";
const HOURS = 12;

type Staff = { email: string; password: string; /** Has to choose an own password first. */ first: boolean; /** Owner: the hash from Railway that was used last. Each one works only once. */ seed?: string; sessions: { hash: string; until: Date }[]; addedBy: string; addedAt: Date };
type Jar = { get(name: string): { value: string } | undefined };

let ready: Promise<unknown> | null = null;
async function staff(): Promise<Collection<Staff>> {
  const col = (await getDb()).collection<Staff>("exam_staff");
  ready ??= col.createIndex({ email: 1 }, { unique: true }).catch((e) => { ready = null; throw e; });
  await ready;
  return col;
}

function owner() {
  const [email, hash] = (process.env.YAI_STUDENT_OWNER || "").split("|").map((x) => x.trim());
  return email && hash ? { email: email.toLowerCase(), hash } : null;
}
export const isOwner = (email: string) => owner()?.email === email;

/** Why a password cannot be used, or "" when it is fine. A calendar code with something added is refused too. */
export function badPassword(p: unknown): "" | "short" | "public" {
  if (typeof p !== "string") return "short";
  if (findCode(p) || loadCodes().some((c) => c.code.length >= 6 && p.toUpperCase().includes(c.code))) return "public";
  return goodPassword(p) ? "" : "short";
}

export async function signIn(email: string, password: string): Promise<{ token: string; first: boolean } | null> {
  const col = await staff(), own = owner();
  if (own && email === own.email) {
    await col.updateOne({ email }, { $setOnInsert: { email, password: own.hash, first: true, seed: own.hash, sessions: [], addedBy: "Railway", addedAt: new Date() } }, { upsert: true });
    // Only the right new first password starts again; until then the owner's own password stays as it is.
    if (await col.findOne({ email, seed: { $ne: own.hash } }) && (await passwordOk(password, own.hash))) await col.updateOne({ email, seed: { $ne: own.hash } }, { $set: { password: own.hash, first: true, seed: own.hash, sessions: [] } });
  }
  const row = email ? await col.findOne({ email }) : null;
  if (!(await passwordOk(password, row?.password)) || !row) return null;
  const token = newToken();
  await col.updateOne({ email }, { $push: { sessions: { $each: [{ hash: hashToken(token), until: new Date(Date.now() + HOURS * 3600e3) }], $slice: -5 } } });
  return { token, first: row.first };
}

/** The signed-in person, or why the student list stays closed. */
export async function studentStaff(cookies: Jar): Promise<{ viewer: string; owner: boolean } | { error: "sign in" | "first" }> {
  const token = cookies.get(STAFF_COOKIE)?.value;
  const row = token ? await (await staff()).findOne({ sessions: { $elemMatch: { hash: hashToken(token), until: { $gt: new Date() } } } }) : null;
  if (!row) return { error: "sign in" };
  return row.first ? { error: "first" } : { viewer: row.email, owner: isOwner(row.email) };
}

export async function signOut(cookies: Jar) {
  const token = cookies.get(STAFF_COOKIE)?.value;
  if (token) await (await staff()).updateOne({ "sessions.hash": hashToken(token) }, { $pull: { sessions: { hash: hashToken(token) } } });
}

/** A new own password; everyone else signed in with this account is out. Who just came in with a first password does not
 *  type it again: with two password boxes on that page a browser filled the same password into both (2026-12-31). */
export async function changePassword(cookies: Jar, old: string, next: string): Promise<"" | "wrong" | "same"> {
  const token = cookies.get(STAFF_COOKIE)?.value, col = await staff();
  const row = token ? await col.findOne({ sessions: { $elemMatch: { hash: hashToken(token), until: { $gt: new Date() } } } }) : null;
  if (!row || (!row.first && !(await passwordOk(old, row.password)))) return "wrong";
  if (await passwordOk(next, row.password)) return "same";
  await col.updateOne({ email: row.email }, { $set: { password: await hashPassword(next), first: false, sessions: row.sessions.filter((s) => s.hash === hashToken(token!)) } });
  return "";
}

export const people = async () => (await (await staff()).find({}, { projection: { _id: 0, email: 1, first: 1 } }).sort({ addedAt: 1 }).toArray()).map((p) => ({ email: p.email, first: p.first, owner: isOwner(p.email) }));
/** Adds a person, or gives an existing one a new first password. */
export async function addPerson(email: string, password: string, by: string) {
  await (await staff()).updateOne({ email }, { $set: { password: await hashPassword(password), first: true, sessions: [] }, $setOnInsert: { addedBy: by, addedAt: new Date() } }, { upsert: true });
}
export const removePerson = async (email: string) => { await (await staff()).deleteOne({ email }); };

export function setStaffCookie(res: NextResponse, token: string) {
  res.cookies.set({ name: STAFF_COOKIE, value: token, httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/api", ...(token ? {} : { maxAge: 0 }) });
}
