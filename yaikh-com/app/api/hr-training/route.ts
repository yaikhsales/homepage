/* /api/hr-training — YHR Training Record (Gamini 2026-12-16).
 * HR keeps who attended which program; the materials live in the Training module.
 *
 *   GET                → { ok, today, programs, sessions, people }  (seeds demo data on first call)
 *   POST { action: "session", program, date, start?, end?, place?, trainer?, capacity?, employee_nos[] }
 *                      → TS-YYYY-NNN, status planned, attendees invited
 *   POST { action: "program", en, km?, zh?, category?, mandatory?, refresh_months?, hours?, trainer? }
 *   PATCH { no, attendees?: [{ employee_no, attended, result, score? }], status?, add?: [employee_no] }
 *                      → marking a session done gives every pass a certificate no and an expiry
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { PROGRAMS, SESSIONS, DEFAULT_PROGRAMS, appliesTo, addMonths, type Program } from "@/lib/hr-training";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Db = Awaited<ReturnType<typeof getDb>>;
type Person = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string; skill_grade?: string; hire_date?: string; status?: string };
type Att = { employee_no: string; name_en: string; name_kh: string; section: string; line: string | null; position: string; attended: boolean | null; result: "pass" | "fail" | null; score: number | null; cert_no: string | null; expires: string | null };
type Session = { no: string; program: string; date: string; start: string; end: string; place: string; trainer: string; capacity: number; status: "planned" | "done" | "cancelled"; attendees: Att[]; demo: boolean; createdAt: Date; updatedAt: Date };

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;

/** Stable 0..1 number from a string, so the demo history is the same every seed. */
function rnd(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

const att = (p: Person): Att => ({
  employee_no: p.no, name_en: p.name_en || "", name_kh: p.name_kh || "", section: p.section || "Other", line: p.line || null,
  position: p.position || p.skill_grade || "", attended: null, result: null, score: null, cert_no: null, expires: null,
});

function closeOut(s: Session, prog: Program | undefined): Session {
  let n = 0;
  s.attendees = s.attendees.map((a) => {
    if (a.attended !== true) return { ...a, attended: a.attended === null ? false : a.attended, result: null, cert_no: null, expires: null };
    const result = a.result || "pass";
    if (result !== "pass") return { ...a, result, cert_no: null, expires: null };
    n++;
    const months = prog?.refresh_months || 0;
    return { ...a, result, cert_no: `TC-${s.no.slice(3)}-${String(n).padStart(3, "0")}`, expires: months ? addMonths(s.date, months) : null };
  });
  s.status = "done";
  return s;
}

async function seed(db: Db, today: string) {
  const progs = db.collection<Program>(PROGRAMS);
  if (!(await progs.countDocuments())) await progs.insertMany(DEFAULT_PROGRAMS.map((p) => ({ ...p })));
  const col = db.collection<Session>(SESSIONS);
  if (await col.countDocuments()) return;
  const programs = await progs.find({}, { projection: { _id: 0 } }).toArray();
  const P = new Map(programs.map((p) => [p.key, p]));
  const people = await db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0 } }).toArray();
  const now = new Date();
  const sessions: Session[] = [];
  const add = (program: string, date: string, who: Person[], o: { start?: string; end?: string; place?: string; trainer?: string; rate?: number } = {}) => {
    const prog = P.get(program);
    if (!prog || !who.length) return;
    const s: Session = {
      no: "", program, date, start: o.start || "08:00", end: o.end || (prog.hours >= 6 ? "16:00" : `${String(8 + Math.ceil(prog.hours)).padStart(2, "0")}:00`),
      place: o.place || (prog.category === "Safety" ? "Training room A" : "Training room B"), trainer: o.trainer || prog.trainer,
      capacity: Math.max(who.length, 20), status: "planned", attendees: who.map(att), demo: true, createdAt: now, updatedAt: now,
    };
    if (date < today) {
      const rate = o.rate ?? 0.93;
      s.attendees = s.attendees.map((a) => {
        const r = rnd(`${a.employee_no}|${program}|${date}`);
        const came = r < rate;
        const pass = came && rnd(`${date}|${a.employee_no}`) > 0.04;
        return { ...a, attended: came, result: came ? (pass ? "pass" : "fail") : null, score: came ? Math.round(pass ? 72 + rnd(a.employee_no + date) * 28 : 45 + rnd(date + a.employee_no) * 20) : null };
      });
      closeOut(s, prog);
    }
    sessions.push(s);
  };
  const hiredBy = (d: string) => people.filter((p) => !p.hire_date || p.hire_date <= d);
  const forProg = (key: string, d: string) => hiredBy(d).filter((p) => appliesTo({ key }, p.section));

  // Induction: one session per start week (on the last start day of that week), newest two years only.
  const byWeek = new Map<string, Person[]>();
  const weekOf = (d: string) => { const t = Date.parse(`${d}T00:00:00Z`); const dow = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - dow * 864e5).toISOString().slice(0, 10); };
  people.forEach((p) => { const d = p.hire_date || ""; if (d >= "2025-01-01") { const w = weekOf(d); byWeek.set(w, [...(byWeek.get(w) || []), p]); } });
  [...byWeek.values()].forEach((who) => add("induction", who.map((p) => p.hire_date || "").sort().pop() || "", who, { place: "HR office", trainer: "HR team", rate: 1 }));
  // Older staff: their induction is on file as one catch-up record.
  const older = people.filter((p) => !p.hire_date || p.hire_date < "2025-01-01");
  if (older.length) add("induction", "2024-12-18", older, { place: "HR office", trainer: "HR team", rate: 1 });

  for (const d of ["2025-01-15", "2026-01-14"]) add("health_safety", d, hiredBy(d));
  add("health_safety", "2025-07-16", people.filter((p) => p.hire_date && p.hire_date > "2025-01-15" && p.hire_date <= "2025-07-16"));
  add("health_safety", "2026-07-15", people.filter((p) => p.hire_date && p.hire_date > "2026-01-14" && p.hire_date <= "2026-07-15"));
  for (const d of ["2025-03-20", "2025-09-18", "2026-03-19", "2026-09-17"]) add("fire_drill", d, hiredBy(d), { place: "Factory yard", end: "09:00", rate: 0.96 });
  for (const d of ["2025-05-14", "2026-05-13"]) add("code_of_conduct", d, hiredBy(d));
  add("anti_harassment", "2025-06-11", hiredBy("2025-06-11"));
  add("anti_harassment", "2026-06-10", hiredBy("2026-06-10"), { rate: 0.8 });
  for (const d of ["2025-02-12", "2026-02-11"]) add("machine_safety", d, forProg("machine_safety", d), { place: "Sewing floor" });
  for (const d of ["2025-04-09", "2026-04-08"]) add("chemical", d, forProg("chemical", d));
  const pick = (list: Person[], n: number, salt: string) => [...list].sort((a, b) => rnd(a.no + salt) - rnd(b.no + salt)).slice(0, n);
  add("first_aid", "2025-08-13", pick(hiredBy("2025-08-13"), 12, "fa1"), { place: "Factory clinic" });
  add("first_aid", "2026-11-11", pick(hiredBy("2026-11-11"), 12, "fa2"), { place: "Factory clinic" });
  add("supervisor_leadership", "2026-10-14", pick(hiredBy("2026-10-14").filter((p) => ["Sewing", "Finishing", "QC", "Cutting"].includes(p.section || "")), 10, "sl"), { place: "Meeting room 2" });
  add("quality_basics", "2026-08-12", forProg("quality_basics", "2026-08-12").filter((p) => p.section === "QC" || rnd(p.no + "qb") < 0.15));
  add("forklift", "2026-03-25", forProg("forklift", "2026-03-25").slice(0, 4), { place: "Warehouse" });

  // New-joiner catch-up (9 Dec 2026): everyone already working who has not passed a mandatory refresher yet.
  for (const key of ["health_safety", "fire_drill", "code_of_conduct", "machine_safety", "chemical"]) {
    const ok = new Set(sessions.filter((s) => s.program === key && s.status === "done").flatMap((s) => s.attendees.filter((a) => a.result === "pass").map((a) => a.employee_no)));
    add(key, "2026-12-09", forProg(key, "2026-11-30").filter((p) => !ok.has(p.no)), { place: "Training room A", rate: 0.9 });
  }

  // Coming up (planned): make-up classes for the gaps, the January refreshers, the next first-aid group.
  const passed = (program: string) => new Set(sessions.filter((s) => s.program === program && s.status === "done").flatMap((s) => s.attendees.filter((a) => a.result === "pass").map((a) => a.employee_no)));
  const ah = passed("anti_harassment");
  add("anti_harassment", "2026-12-22", people.filter((p) => !ah.has(p.no)), { place: "Training room B" });
  add("health_safety", "2027-01-13", people);
  add("first_aid", "2027-01-20", pick(people, 12, "fa3"), { place: "Factory clinic" });
  add("fire_drill", "2027-02-17", people, { place: "Factory yard", end: "09:00" });

  sessions.sort((a, b) => a.date.localeCompare(b.date));
  const seqByYear: Record<string, number> = {};
  sessions.forEach((s) => {
    const y = s.date.slice(0, 4); seqByYear[y] = (seqByYear[y] || 0) + 1;
    s.no = `TS-${y}-${String(seqByYear[y]).padStart(3, "0")}`;
    let n = 0;
    s.attendees = s.attendees.map((a) => (a.cert_no ? { ...a, cert_no: `TC-${s.no.slice(3)}-${String(++n).padStart(3, "0")}` } : a));
  });
  if (sessions.length) await col.insertMany(sessions);
}

export async function GET() {
  try {
    const db = await getDb();
    const today = todayPP();
    await seed(db, today);
    const [programs, sessions, people] = await Promise.all([
      db.collection<Program>(PROGRAMS).find({}, { projection: { _id: 0 } }).sort({ order: 1 }).toArray(),
      db.collection<Session>(SESSIONS).find({}, { projection: { _id: 0, createdAt: 0, updatedAt: 0 } }).sort({ date: -1 }).limit(3000).toArray(),
      db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, skill_grade: 1, hire_date: 1 } }).sort({ section: 1, line: 1, name_en: 1 }).limit(5000).toArray(),
    ]);
    return NextResponse.json({ ok: true, today, programs, sessions, people });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    if (b.action === "program") {
      const en = str(b.en, 80);
      if (!en) return bad("Give the program name.");
      const key = en.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || `p_${Date.now()}`;
      const col = db.collection<Program>(PROGRAMS);
      if (await col.findOne({ key })) return bad("That program already exists.", 409);
      const count = await col.countDocuments();
      const prog: Program = {
        key, en, km: str(b.km, 120), zh: str(b.zh, 80), category: str(b.category, 30) || "Skills",
        mandatory: b.mandatory === true, refresh_months: Math.max(0, Math.min(60, Number(b.refresh_months) || 0)),
        trainer: str(b.trainer, 80) || "HR team", hours: Math.max(0.5, Math.min(40, Number(b.hours) || 2)), order: count, custom: true,
      };
      await col.insertOne({ ...prog });
      return NextResponse.json({ ok: true, program: prog });
    }
    if (b.action !== "session") return bad("Unknown action.");
    const program = str(b.program, 40);
    const prog = await db.collection<Program>(PROGRAMS).findOne({ key: program });
    if (!prog) return bad("Pick a program.");
    const date = str(b.date, 10);
    if (!DAY.test(date)) return bad("Pick the date.");
    const start = TIME.test(str(b.start, 5)) ? str(b.start, 5) : "08:00";
    const end = TIME.test(str(b.end, 5)) ? str(b.end, 5) : "10:00";
    if (end <= start) return bad("The end time must be after the start.");
    const nos = Array.isArray(b.employee_nos) ? [...new Set(b.employee_nos.map((x) => str(x, 30)).filter((x) => EMP.test(x)))].slice(0, 3000) : [];
    if (!nos.length) return bad("Invite at least one person.");
    const people = await db.collection<Person>("workforce_master").find({ no: { $in: nos }, status: "active" }, { projection: { _id: 0 } }).toArray();
    if (!people.length) return bad("Nobody invited is on the active staff list.");
    const capacity = Math.max(1, Math.min(3000, Number(b.capacity) || people.length));
    if (people.length > capacity) return bad(`${people.length} invited but the room takes ${capacity}. Split it into two sessions.`);
    const col = db.collection<Session>(SESSIONS);
    const y = date.slice(0, 4);
    const last = await col.find({ no: new RegExp(`^TS-${y}-`) }).sort({ no: -1 }).limit(1).toArray();
    const no = `TS-${y}-${String(last.length ? Number(String(last[0].no).split("-")[2]) + 1 : 1).padStart(3, "0")}`;
    const now = new Date();
    const s: Session = {
      no, program, date, start, end, place: str(b.place, 80) || "Training room A", trainer: str(b.trainer, 80) || prog.trainer,
      capacity, status: "planned", attendees: people.map(att), demo: true, createdAt: now, updatedAt: now,
    };
    await col.insertOne({ ...s });
    const { createdAt: _c, updatedAt: _u, ...out } = s;
    return NextResponse.json({ ok: true, session: out });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const no = str(b.no, 20);
    if (!/^TS-\d{4}-\d{3,4}$/.test(no)) return bad("Bad session number.");
    const db = await getDb();
    const col = db.collection<Session>(SESSIONS);
    const s = await col.findOne({ no }, { projection: { _id: 0 } });
    if (!s) return bad("Not found.", 404);
    const status = str(b.status, 12);
    if (s.status === "done" && status !== "reopen" && (Array.isArray(b.attendees) || Array.isArray(b.add))) return bad("This session is closed. Reopen it to change attendance.");
    if (status === "reopen") { s.status = "planned"; }
    if (Array.isArray(b.add) && b.add.length) {
      const have = new Set(s.attendees.map((a) => a.employee_no));
      const nos = b.add.map((x) => str(x, 30)).filter((x) => EMP.test(x) && !have.has(x)).slice(0, 3000);
      const people = await db.collection<Person>("workforce_master").find({ no: { $in: nos }, status: "active" }, { projection: { _id: 0 } }).toArray();
      s.attendees.push(...people.map(att));
    }
    if (Array.isArray(b.attendees)) {
      const ch = new Map((b.attendees as Record<string, unknown>[]).map((a) => [str(a.employee_no, 30), a]));
      s.attendees = s.attendees.map((a) => {
        const c = ch.get(a.employee_no);
        if (!c) return a;
        const attended = c.attended === true ? true : c.attended === false ? false : null;
        const result = attended && (c.result === "pass" || c.result === "fail") ? c.result : null;
        const sc = Number(c.score);
        return { ...a, attended, result, score: attended && Number.isFinite(sc) && c.score !== "" && c.score !== null ? Math.max(0, Math.min(100, Math.round(sc))) : null };
      });
    }
    if (status === "cancelled") s.status = "cancelled";
    if (status === "done") {
      if (s.date > todayPP()) return bad("This session has not happened yet.");
      const prog = await db.collection<Program>(PROGRAMS).findOne({ key: s.program }, { projection: { _id: 0 } });
      closeOut(s as Session, prog || undefined);
    }
    if (status === "reopen") s.attendees = s.attendees.map((a) => ({ ...a, cert_no: null, expires: null }));
    for (const k of ["place", "trainer"] as const) if (typeof b[k] === "string" && str(b[k], 80)) s[k] = str(b[k], 80);
    await col.updateOne({ no }, { $set: { status: s.status, attendees: s.attendees, place: s.place, trainer: s.trainer, updatedAt: new Date() } });
    return NextResponse.json({ ok: true, session: s });
  } catch (e) {
    return fail(e);
  }
}
