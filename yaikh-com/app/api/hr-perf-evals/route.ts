/* /api/hr-perf-evals — YHR Performance Evaluation (keys aligned with mac.tl; see lib/hr-perf.ts).
 *
 *   GET                → { ok, today, items, criteria, ratings, recommendations, types, heads, due }
 *       due = review calendar: probation ends, contract (FDC) ends and annual (hire anniversary)
 *             reviews from 30 days back to 90 days ahead; `done` = the PE no that covers it.
 *   GET ?no=PE-…       → { ok, item }
 *   POST { employee_no, type, period?, review_date, scores: {quality…learning: 1–5}, recommendation,
 *          increase?: { mode: "usd"|"pct", value, old }, comments?, by }
 *        → PE-YYYY-NNN, status pending_head (the supervisor has scored)
 *   PATCH { no, action: "head_approve", by, note? }   pending_head → pending_hr
 *   PATCH { no, action: "hr_approve", by, note?, effective? }  pending_hr → approved;
 *        recommendation "increase" writes { field: "basic", old, new, reason: "Performance", effective }
 *        into hr_benefit_overrides (Benefit Profile history) → Payroll + Payslip.
 *   PATCH { no, action: "return", by, note }          back to the supervisor (status returned)
 *   PATCH { no, action: "resubmit", scores, score_comments?, recommendation, increase?, comments?, by }  returned → pending_head
 *   PATCH { no, action: "ack", comment? }   the employee acknowledges the evaluation (once) → ack { at, comment }
 * score_comments: { quality…learning: text } — one comment per scored line (optional).
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { CONTRACTS, HEADS, todayPP } from "@/lib/contracts";
import {
  PERF_EVALS, CRITERIA, CRITERIA_KEYS, RATINGS, RECOMMENDATIONS, REC_KEYS, EVAL_TYPES, TYPE_KEYS, EMP, DAY, money, ratingOf,
} from "@/lib/hr-perf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => bad(e instanceof Error ? e.message : String(e), 500);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const DAYMS = 864e5;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAYMS).toISOString().slice(0, 10);
const diff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAYMS);

type Person = { no: string; name_en?: string; name_kh?: string; section?: string; line?: string | null; position?: string; hire_date?: string; status?: string };
type Increase = { mode: "usd" | "pct"; value: number; old: number; new: number; effective?: string } | null;
type Eval = {
  no: string; employee_no: string; name_en?: string; name_kh?: string; dept: string; title?: string; line?: string | null;
  type: string; period: string; review_date: string; scores: Record<string, number>; average: number; rating: string;
  recommendation: string; increase: Increase; comments: string; status: string;
  score_comments?: Record<string, string>; ack?: { at: Date; comment: string } | null;
  supervisor?: { by: string; at: Date }; head?: { by: string; at: Date; note?: string }; hr?: { by: string; at: Date; note?: string };
  returned?: { by: string; at: Date; note: string; stage: string } | null;
  applied?: { field: string; old: number; new: number; effective: string; at: Date } | null;
  demo?: boolean; createdAt: Date; updatedAt: Date;
};

function readScores(v: unknown): Record<string, number> | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const k of CRITERIA_KEYS) {
    const n = Number(o[k]);
    if (!Number.isInteger(n) || n < 1 || n > 5) return null;
    out[k] = n;
  }
  return out;
}
function readIncrease(v: unknown, rec: string): Increase | "bad" {
  if (rec !== "increase" && rec !== "promotion") return null;
  if (!v || typeof v !== "object") return rec === "increase" ? "bad" : null;
  const o = v as Record<string, unknown>;
  const mode = o.mode === "pct" ? "pct" : "usd";
  const value = Number(o.value), old = Number(o.old);
  if (!Number.isFinite(value) || value <= 0 || (mode === "pct" ? value > 50 : value > 2000)) return "bad";
  if (!Number.isFinite(old) || old < 0 || old > 1e6) return "bad";
  return { mode, value: money(value), old: money(old), new: money(mode === "pct" ? old * (1 + value / 100) : old + value) };
}
function readNotes(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!v || typeof v !== "object") return out;
  const o = v as Record<string, unknown>;
  for (const k of CRITERIA_KEYS) { const t = str(o[k], 200); if (t) out[k] = t; }
  return out;
}
const avgOf = (s: Record<string, number>) => money(CRITERIA_KEYS.reduce((t, k) => t + s[k], 0) / CRITERIA_KEYS.length);

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const col = db.collection<Eval>(PERF_EVALS);
    const no = sp.get("no");
    if (no) {
      const item = await col.findOne({ no }, { projection: { _id: 0 } });
      return item ? NextResponse.json({ ok: true, item }) : bad("Not found.", 404);
    }
    const today = todayPP();
    const [items, people, contracts, heads] = await Promise.all([
      col.find({}, { projection: { _id: 0 } }).sort({ no: -1 }).limit(3000).toArray(),
      db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, section: 1, line: 1, position: 1, hire_date: 1 } }).toArray(),
      db.collection(CONTRACTS).find({}, { projection: { _id: 0, employee_no: 1, type: 1, end: 1, department: 1, last_action: 1 } }).toArray(),
      db.collection(HEADS).find({}, { projection: { _id: 0 } }).toArray(),
    ]);
    // Review calendar.
    const from = addDays(today, -30), to = addDays(today, 90);
    const byPerson = new Map<string, Eval[]>();
    for (const e of items) { const l = byPerson.get(e.employee_no) || []; l.push(e); byPerson.set(e.employee_no, l); }
    const pmap = new Map(people.map((p) => [p.no, p]));
    const due: Record<string, unknown>[] = [];
    const push = (p: Person, type: string, date: string, dept?: string) => {
      if (date < from || date > to) return;
      const done = (byPerson.get(p.no) || []).find((e) => (e.type === type || (type === "contract" && e.type === "probation")) && Math.abs(diff(e.review_date, date)) <= 60);
      due.push({ employee_no: p.no, name_en: p.name_en, name_kh: p.name_kh, dept: dept || p.section || "Other", line: p.line || "", title: p.position || "", type, due: date, days: diff(today, date), done: done ? done.no : null, done_status: done ? done.status : null });
    };
    for (const c of contracts) {
      const p = pmap.get(String(c.employee_no));
      if (!p || !c.end || c.last_action === "not_renewed" || c.last_action === "left") continue;
      push(p, c.type === "probation" ? "probation" : "contract", String(c.end), String(c.department || ""));
    }
    for (const p of people) {
      if (!p.hire_date || !DAY.test(p.hire_date) || p.hire_date > addDays(today, -365)) continue;
      const md = p.hire_date.slice(5);
      for (const y of [Number(today.slice(0, 4)) - 1, Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
        const d = md === "02-29" ? `${y}-02-28` : `${y}-${md}`;
        if (d > p.hire_date) push(p, "annual", d);
      }
    }
    due.sort((a, b) => String(a.due).localeCompare(String(b.due)));
    return NextResponse.json({
      ok: true, today, items, due, heads,
      criteria: CRITERIA, ratings: RATINGS, recommendations: RECOMMENDATIONS, types: EVAL_TYPES,
    });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const employee_no = str(b.employee_no, 40);
  if (!EMP.test(employee_no)) return bad("Pick a person.");
  const type = TYPE_KEYS.includes(String(b.type)) ? String(b.type) : "";
  if (!type) return bad("Pick the review type.");
  const review_date = DAY.test(String(b.review_date)) ? String(b.review_date) : todayPP();
  const scores = readScores(b.scores);
  if (!scores) return bad("Score every criterion from 1 to 5.");
  const recommendation = REC_KEYS.includes(String(b.recommendation)) ? String(b.recommendation) : "none";
  const increase = readIncrease(b.increase, recommendation);
  if (increase === "bad") return bad("Give the increase ($ or %) and the current basic.");
  const by = str(b.by, 60) || "Supervisor";
  try {
    const db = await getDb();
    const p = await db.collection<Person>("workforce_master").findOne({ no: employee_no }, { projection: { _id: 0 } });
    if (!p) return bad("Person not found.", 404);
    const col = db.collection<Eval>(PERF_EVALS);
    const open = await col.findOne({ employee_no, type, status: { $in: ["pending_head", "pending_hr", "returned"] } });
    if (open) return bad(`${open.no} is still open for this person — finish it first.`, 409);
    const year = review_date.slice(0, 4);
    const last = await col.find({ no: new RegExp(`^PE-${year}-`) }).sort({ no: -1 }).limit(1).toArray();
    const no = `PE-${year}-${String((last[0] ? Number(last[0].no.split("-")[2]) : 0) + 1).padStart(3, "0")}`;
    const average = avgOf(scores);
    const now = new Date();
    const doc: Eval = {
      no, employee_no, name_en: p.name_en, name_kh: p.name_kh, dept: str(b.dept, 60) || p.section || "Other", title: p.position || "", line: p.line || "",
      type, period: str(b.period, 20) || (type === "annual" ? year : review_date.slice(0, 7)), review_date,
      scores, score_comments: readNotes(b.score_comments), average, rating: ratingOf(average), recommendation, increase, comments: str(b.comments, 1000),
      status: "pending_head", ack: null, supervisor: { by, at: now }, returned: null, applied: null,
      ...(b.demo === true ? { demo: true } : {}), createdAt: now, updatedAt: now,
    };
    await col.insertOne(doc);
    return NextResponse.json({ ok: true, no });
  } catch (e) { return fail(e); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const no = str(b.no, 20), action = String(b.action || ""), by = str(b.by, 60), note = str(b.note, 500);
  if (!/^PE-\d{4}-\d{3,4}$/.test(no)) return bad("Bad record number.");
  try {
    const db = await getDb();
    const col = db.collection<Eval>(PERF_EVALS);
    const e = await col.findOne({ no });
    if (!e) return bad("Not found.", 404);
    const now = new Date();
    if (action === "head_approve") {
      if (e.status !== "pending_head") return bad("This evaluation is not waiting for the department head.");
      await col.updateOne({ no }, { $set: { status: "pending_hr", head: { by: by || "Department head", at: now, note }, updatedAt: now } });
      return NextResponse.json({ ok: true, status: "pending_hr" });
    }
    if (action === "return") {
      if (!["pending_head", "pending_hr"].includes(e.status)) return bad("Only an open evaluation can be sent back.");
      if (!note) return bad("Say why it goes back.");
      await col.updateOne({ no }, { $set: { status: "returned", returned: { by: by || "Reviewer", at: now, note, stage: e.status }, updatedAt: now } });
      return NextResponse.json({ ok: true, status: "returned" });
    }
    if (action === "resubmit") {
      if (e.status !== "returned") return bad("Only a returned evaluation can be resubmitted.");
      const scores = readScores(b.scores);
      if (!scores) return bad("Score every criterion from 1 to 5.");
      const recommendation = REC_KEYS.includes(String(b.recommendation)) ? String(b.recommendation) : e.recommendation;
      const increase = readIncrease(b.increase, recommendation);
      if (increase === "bad") return bad("Give the increase ($ or %) and the current basic.");
      const average = avgOf(scores);
      await col.updateOne({ no }, { $set: {
        scores, score_comments: readNotes(b.score_comments), average, rating: ratingOf(average), recommendation, increase, comments: str(b.comments, 1000) || e.comments,
        status: "pending_head", supervisor: { by: by || e.supervisor?.by || "Supervisor", at: now }, updatedAt: now,
      } });
      return NextResponse.json({ ok: true, status: "pending_head" });
    }
    if (action === "ack") {
      if (e.ack) return bad("Already acknowledged.");
      if (e.status === "returned") return bad("This evaluation was sent back — wait for the new version.");
      await col.updateOne({ no }, { $set: { ack: { at: now, comment: str(b.comment, 500) }, updatedAt: now } });
      return NextResponse.json({ ok: true });
    }
    if (action === "hr_approve") {
      if (e.status !== "pending_hr") return bad("This evaluation is not waiting for HR.");
      const set: Record<string, unknown> = { status: "approved", hr: { by: by || "HR", at: now, note }, updatedAt: now };
      if (e.increase && !e.applied) {
        const effective = DAY.test(String(b.effective)) ? String(b.effective) : e.increase.effective && DAY.test(e.increase.effective) ? e.increase.effective : nextMonthStart(todayPP());
        // Same write as /api/hr-benefit-people PATCH (field "basic", reason "Performance").
        const ov = db.collection<{ employee_no: string; values?: Record<string, unknown>; history?: unknown[] }>("hr_benefit_overrides");
        const cur = await ov.findOne({ employee_no: e.employee_no });
        const personal = Number(cur?.values?.basic);
        const old = Number.isFinite(personal) && personal > 0 ? personal : e.increase.old;
        const nw = money(e.increase.mode === "pct" ? old * (1 + e.increase.value / 100) : old + e.increase.value);
        const hist = { field: "basic", label: "Basic salary", old, new: nw, reason: "Performance", effective, by: by || "HR", at: now, ref: no };
        await ov.updateOne({ employee_no: e.employee_no }, { $set: { "values.basic": nw, updatedAt: now }, $push: { history: hist } } as never, { upsert: true });
        set.applied = { field: "basic", old, new: nw, effective, at: now };
        set.increase = { ...e.increase, old, new: nw, effective };
      }
      await col.updateOne({ no }, { $set: set });
      return NextResponse.json({ ok: true, status: "approved", applied: set.applied || null });
    }
    return bad("Unknown action.");
  } catch (err) { return fail(err); }
}

function nextMonthStart(today: string): string {
  const [y, m] = today.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}
