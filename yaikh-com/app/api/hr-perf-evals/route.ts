/* /api/hr-perf-evals — YHR Performance Evaluation, two parts (keys shared with mac.tl; see lib/hr-perf.ts).
 *
 *   GET           → { ok, today, items, due, people, heads, criteria_sets, levels, tasks, ratings, recommendations, types }
 *       people = active staff with part (office|operation), level, level_history — the career ladder.
 *       due    = calendar from 30 days back to 60 days ahead:
 *                probation (both parts: contract end, or hire + 3 months for a trainee), annual (office: hire
 *                anniversary), quarterly (operation: every 3 months from hire), contract (FDC end).
 *                done = the PE no that covers it (same type, ±45 days).
 *   GET ?no=PE-…  → { ok, item }
 *   POST { part?, employee_no | candidate: { no?, name_en, name_kh?, sex?, phone? }, interview_no?, type, review_date,
 *          scores, score_comments?, recommendation?, increase?: { mode: usd|pct|new, value, old },
 *          proposed_level?, proposed_title?, result?: pass|fail, start_level?, comments?, by }
 *        → PE-YYYY-NNN. Entry types (entry_interview, entry_skill_test) are "recorded"; the rest start "pending_head".
 *   POST { action: "gate_batch", task: sewing|cutting|packing, evaluator, review_date, dept, line?,
 *          candidates: [{ name_en, name_kh?, sex?, phone?, scores, score_comments?, result, start_level?, note? }] }
 *        → batch GT-YYYY-NNN with one entry_skill_test PE per candidate (one evaluator, one screen).
 *   PATCH { no, action: "head_approve" | "hr_approve" | "return" | "resubmit" | "ack", … }
 *        hr_approve: an increase writes { field: "basic", old, new, reason: "Performance" } into hr_benefit_overrides
 *        (Benefit Profile history → Payroll + Payslip); a proposed_level writes workforce_master.level + level_history.
 *        a proposed_title writes workforce_master.position + title_history (Wrap sheet promotions timeline).
 *        ack { comment? } = the employee acknowledges (once) → ack { at, comment }.
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { CONTRACTS, HEADS, todayPP } from "@/lib/contracts";
import {
  PERF_EVALS, CRITERIA_SETS, criteriaFor, RATINGS, RECOMMENDATIONS, REC_KEYS, EVAL_TYPES, TYPE_KEYS, LEVELS, LEVEL_KEYS,
  TASKS, TASK_KEYS, PARTS, partOf, EMP, DAY, money, ratingOf,
} from "@/lib/hr-perf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => bad(e instanceof Error ? e.message : String(e), 500);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const DAYMS = 864e5;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAYMS).toISOString().slice(0, 10);
const addMonths = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10); };
const diff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAYMS);
const ENTRY = ["entry_interview", "entry_skill_test"];

type Person = { no: string; name_en?: string; name_kh?: string; section?: string; line?: string | null; position?: string; hire_date?: string; status?: string; skill_grade?: string | null; role?: string | null; level?: string | null; level_history?: unknown[] };
type Increase = { mode: "usd" | "pct" | "new"; value: number; old: number; new: number; effective?: string } | null;
type Eval = {
  no: string; part: string; employee_no: string | null; candidate?: Record<string, string> | null; interview_no?: string | null;
  batch?: string | null; task?: string | null; evaluator?: string;
  name_en?: string; name_kh?: string; dept: string; title?: string; line?: string | null; level?: string | null;
  proposed_level?: string | null; proposed_title?: string | null; result?: string | null; start_level?: string | null;
  type: string; period: string; review_date: string; scores: Record<string, number>; score_comments?: Record<string, string>;
  average: number; rating: string; recommendation: string; increase: Increase; comments: string; status: string;
  supervisor?: { by: string; at: Date }; head?: { by: string; at: Date; note?: string }; hr?: { by: string; at: Date; note?: string };
  returned?: { by: string; at: Date; note: string; stage: string } | null; ack?: { at: Date; comment: string } | null;
  applied?: { field: string; old: number; new: number; effective: string; at: Date } | null;
  level_applied?: { from: string | null; to: string; effective: string; at: Date } | null;
  demo?: boolean; createdAt: Date; updatedAt: Date;
};

function readScores(v: unknown, keys: string[]): Record<string, number> | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const k of keys) {
    const n = Number(o[k]);
    if (!Number.isInteger(n) || n < 1 || n > 5) return null;
    out[k] = n;
  }
  return out;
}
function readNotes(v: unknown, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (!v || typeof v !== "object") return out;
  const o = v as Record<string, unknown>;
  for (const k of keys) { const t = str(o[k], 200); if (t) out[k] = t; }
  return out;
}
const newBasic = (mode: string, value: number, old: number) => money(mode === "pct" ? old * (1 + value / 100) : mode === "new" ? value : old + value);
function readIncrease(v: unknown, rec: string): Increase | "bad" {
  if (rec !== "increase" && rec !== "promotion") return null;
  if (!v || typeof v !== "object") return rec === "increase" ? "bad" : null;
  const o = v as Record<string, unknown>;
  const mode = o.mode === "pct" ? "pct" : o.mode === "new" ? "new" : "usd";
  const value = Number(o.value), old = Number(o.old);
  if (!Number.isFinite(old) || old < 0 || old > 1e6) return "bad";
  if (!Number.isFinite(value) || value <= 0 || (mode === "pct" ? value > 50 : mode === "usd" ? value > 2000 : value > 1e5)) return "bad";
  return { mode, value: money(value), old: money(old), new: newBasic(mode, value, old) };
}
const avgOf = (s: Record<string, number>) => { const v = Object.values(s); return v.length ? money(v.reduce((t, n) => t + n, 0) / v.length) : 0; };
const level = (v: unknown) => (LEVEL_KEYS.includes(String(v)) ? String(v) : null);
const nextMonthStart = (today: string) => { const [y, m] = today.split("-").map(Number); return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`; };

async function lastSeq(col: { find: (q: object) => { sort: (s: object) => { limit: (n: number) => { toArray: () => Promise<Record<string, unknown>[]> } } } }, prefix: string, field: string, year: string) {
  const last = await col.find({ [field]: new RegExp(`^${prefix}-${year}-`) }).sort({ [field]: -1 }).limit(1).toArray();
  return last[0] ? Number(String(last[0][field]).split("-")[2]) : 0;
}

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
      col.find({}, { projection: { _id: 0 } }).sort({ no: -1 }).limit(5000).toArray(),
      db.collection<Person>("workforce_master").find({ status: "active" }, { projection: { _id: 0, no: 1, name_en: 1, name_kh: 1, section: 1, line: 1, position: 1, hire_date: 1, skill_grade: 1, role: 1, level: 1, level_history: 1 } }).toArray(),
      db.collection(CONTRACTS).find({}, { projection: { _id: 0, employee_no: 1, type: 1, end: 1, department: 1, last_action: 1 } }).toArray(),
      db.collection(HEADS).find({}, { projection: { _id: 0 } }).toArray(),
    ]);
    const from = addDays(today, -30), to = addDays(today, 60);
    const byPerson = new Map<string, Eval[]>();
    for (const e of items) if (e.employee_no) { const l = byPerson.get(e.employee_no) || []; l.push(e); byPerson.set(e.employee_no, l); }
    const ppl = people.map((p) => ({ ...p, part: partOf(p) }));
    const pmap = new Map(ppl.map((p) => [p.no, p]));
    const due: Record<string, unknown>[] = [];
    const seen = new Set<string>();
    const push = (p: (typeof ppl)[number], type: string, date: string) => {
      if (date < from || date > to || seen.has(`${p.no}|${type}`)) return;
      seen.add(`${p.no}|${type}`);
      const done = (byPerson.get(p.no) || []).find((e) => e.type === type && Math.abs(diff(e.review_date, date)) <= 45);
      due.push({ employee_no: p.no, name_en: p.name_en, name_kh: p.name_kh, dept: p.section || "Other", line: p.line || "", title: p.position || "", part: p.part, level: p.level || null, type, due: date, days: diff(today, date), done: done ? done.no : null, done_status: done ? done.status : null });
    };
    const probationEnd = new Set<string>();
    for (const c of contracts) {
      const p = pmap.get(String(c.employee_no));
      if (!p || !c.end || c.last_action === "not_renewed" || c.last_action === "left") continue;
      if (c.type === "probation") { probationEnd.add(p.no); push(p, "probation", String(c.end)); }
      else push(p, "contract", String(c.end));
    }
    for (const p of ppl) {
      if (!p.hire_date || !DAY.test(p.hire_date) || p.hire_date > today) continue;
      if (p.part === "operation") {
        if (!probationEnd.has(p.no) && (p.level === "trainee" || diff(p.hire_date, today) < 100)) push(p, "probation", addDays(addMonths(p.hire_date, 3), -1));
        for (let k = 2; k <= 200; k++) {
          const d = addMonths(p.hire_date, 3 * k);
          if (d > to) break;
          if (d >= from) { push(p, "quarterly", d); break; }
        }
      } else if (p.hire_date <= addDays(today, -300)) {
        const md = p.hire_date.slice(5);
        for (const y of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) push(p, "annual", md === "02-29" ? `${y}-02-28` : `${y}-${md}`);
      }
    }
    due.sort((a, b) => String(a.due).localeCompare(String(b.due)));
    return NextResponse.json({
      ok: true, today, items, due, heads,
      people: ppl.map((p) => ({ no: p.no, name_en: p.name_en, name_kh: p.name_kh, dept: p.section || "Other", line: p.line || "", title: p.position || "", hire_date: p.hire_date || "", part: p.part, level: p.level || null, level_history: p.level_history || [] })),
      criteria_sets: CRITERIA_SETS, levels: LEVELS, tasks: TASKS, ratings: RATINGS, recommendations: RECOMMENDATIONS, types: EVAL_TYPES,
    });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  if (b.action === "gate_batch") return gateBatch(b);
  const type = TYPE_KEYS.includes(String(b.type)) ? String(b.type) : "";
  if (!type) return bad("Pick the review type.");
  const review_date = DAY.test(String(b.review_date)) ? String(b.review_date) : todayPP();
  const by = str(b.by, 60) || "Supervisor";
  try {
    const db = await getDb();
    const col = db.collection<Eval>(PERF_EVALS);
    const employee_no = str(b.employee_no, 40);
    let p: Person | null = null;
    let candidate: Record<string, string> | null = null;
    if (employee_no) {
      if (!EMP.test(employee_no)) return bad("Pick a person.");
      p = await db.collection<Person>("workforce_master").findOne({ no: employee_no }, { projection: { _id: 0 } });
      if (!p) return bad("Person not found.", 404);
    } else if (ENTRY.includes(type) && b.candidate && typeof b.candidate === "object") {
      const c = b.candidate as Record<string, unknown>;
      candidate = { no: str(c.no, 30), name_en: str(c.name_en, 80), name_kh: str(c.name_kh, 80), sex: str(c.sex, 1), phone: str(c.phone, 30) };
      if (!candidate.name_en) return bad("Give the candidate's name.");
    } else return bad("Pick a person.");
    const part = PARTS.includes(b.part as never) ? String(b.part) : p ? partOf(p) : type === "entry_skill_test" ? "operation" : "office";
    const crit = criteriaFor(part, type).map((c) => c.key);
    const scores = readScores(b.scores, crit);
    if (!scores) return bad(`Score every line from 1 to 5 (${crit.length} lines).`);
    const recommendation = REC_KEYS.includes(String(b.recommendation)) ? String(b.recommendation) : "none";
    const increase = readIncrease(b.increase, recommendation);
    if (increase === "bad") return bad("Give the salary change ($, % or the new salary) and the current basic.");
    if (p && !ENTRY.includes(type)) {
      const open = await col.findOne({ employee_no: p.no, type, status: { $in: ["pending_head", "pending_hr", "returned"] } });
      if (open) return bad(`${open.no} is still open for this person — finish it first.`, 409);
    }
    const year = review_date.slice(0, 4);
    const no = `PE-${year}-${String((await lastSeq(col as never, "PE", "no", year)) + 1).padStart(3, "0")}`;
    const average = avgOf(scores);
    const now = new Date();
    const entry = ENTRY.includes(type);
    const result = b.result === "pass" || b.result === "fail" ? String(b.result) : entry ? (average >= 3 ? "pass" : "fail") : null;
    const doc: Eval = {
      no, part, employee_no: p ? p.no : null, candidate, interview_no: str(b.interview_no, 30) || null,
      batch: null, task: TASK_KEYS.includes(String(b.task)) ? String(b.task) : null, evaluator: by,
      name_en: p?.name_en || candidate?.name_en, name_kh: p?.name_kh || candidate?.name_kh,
      dept: str(b.dept, 60) || p?.section || "Other", title: str(b.title, 80) || p?.position || "", line: p?.line || str(b.line, 30) || "",
      level: p?.level || null, proposed_level: level(b.proposed_level), proposed_title: str(b.proposed_title, 80) || null,
      result, start_level: level(b.start_level),
      type, period: str(b.period, 20) || (type === "annual" ? year : review_date.slice(0, 7)), review_date,
      scores, score_comments: readNotes(b.score_comments, crit), average, rating: ratingOf(average), recommendation, increase,
      comments: str(b.comments, 1000), status: entry ? "recorded" : "pending_head", supervisor: { by, at: now },
      returned: null, ack: null, applied: null, level_applied: null,
      ...(b.demo === true ? { demo: true } : {}), createdAt: now, updatedAt: now,
    };
    await col.insertOne(doc);
    return NextResponse.json({ ok: true, no });
  } catch (e) { return fail(e); }
}

async function gateBatch(b: Record<string, unknown>) {
  const task = TASK_KEYS.includes(String(b.task)) ? String(b.task) : "";
  if (!task) return bad("Pick the task: sewing / cutting / packing.");
  const evaluator = str(b.evaluator, 60);
  if (!evaluator) return bad("Who is the evaluator (supervisor)?");
  const review_date = DAY.test(String(b.review_date)) ? String(b.review_date) : todayPP();
  const list = Array.isArray(b.candidates) ? (b.candidates as Record<string, unknown>[]) : [];
  if (!list.length || list.length > 60) return bad("Add the candidates (1–60).");
  const crit = criteriaFor("operation", "entry_skill_test").map((c) => c.key);
  const rows: { c: Record<string, unknown>; scores: Record<string, number> }[] = [];
  for (const [i, c] of list.entries()) {
    if (!str(c.name_en, 80)) return bad(`Row ${i + 1}: give the name.`);
    const scores = readScores(c.scores, crit);
    if (!scores) return bad(`Row ${i + 1}: score all ${crit.length} lines 1–5.`);
    rows.push({ c, scores });
  }
  try {
    const db = await getDb();
    const col = db.collection<Eval>(PERF_EVALS);
    const year = review_date.slice(0, 4);
    const batch = `GT-${year}-${String((await lastSeq(col as never, "GT", "batch", year)) + 1).padStart(3, "0")}`;
    let seq = await lastSeq(col as never, "PE", "no", year);
    const now = new Date();
    const dept = str(b.dept, 60) || (task === "cutting" ? "Cutting" : task === "packing" ? "Finishing" : "Sewing");
    const docs: Eval[] = rows.map(({ c, scores }) => {
      const average = avgOf(scores);
      const result = c.result === "pass" || c.result === "fail" ? String(c.result) : average >= 3 ? "pass" : "fail";
      return {
        no: `PE-${year}-${String(++seq).padStart(3, "0")}`, part: "operation", employee_no: null,
        candidate: { no: str(c.no, 30), name_en: str(c.name_en, 80), name_kh: str(c.name_kh, 80), sex: str(c.sex, 1), phone: str(c.phone, 30) },
        interview_no: null, batch, task, evaluator, name_en: str(c.name_en, 80), name_kh: str(c.name_kh, 80),
        dept, title: "", line: str(b.line, 30), level: null, proposed_level: null, proposed_title: null,
        result, start_level: result === "pass" ? level(c.start_level) || "trainee" : null,
        type: "entry_skill_test", period: review_date.slice(0, 7), review_date, scores, score_comments: readNotes(c.score_comments, crit),
        average, rating: ratingOf(average), recommendation: "none", increase: null, comments: str(c.note, 300),
        status: "recorded", supervisor: { by: evaluator, at: now }, returned: null, ack: null, applied: null, level_applied: null,
        ...(b.demo === true ? { demo: true } : {}), createdAt: now, updatedAt: now,
      };
    });
    await col.insertMany(docs);
    return NextResponse.json({ ok: true, batch, created: docs.map((d) => d.no), passed: docs.filter((d) => d.result === "pass").length });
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
    if (action === "ack") {
      if (e.ack) return bad("Already acknowledged.");
      if (!e.employee_no) return bad("Candidates acknowledge after they join.");
      if (e.status === "returned") return bad("This evaluation was sent back — wait for the new version.");
      await col.updateOne({ no }, { $set: { ack: { at: now, comment: str(b.comment, 500) }, updatedAt: now } });
      return NextResponse.json({ ok: true });
    }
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
      const crit = criteriaFor(e.part || "office", e.type).map((c) => c.key);
      const scores = readScores(b.scores, crit);
      if (!scores) return bad("Score every line from 1 to 5.");
      const recommendation = REC_KEYS.includes(String(b.recommendation)) ? String(b.recommendation) : e.recommendation;
      const increase = readIncrease(b.increase, recommendation);
      if (increase === "bad") return bad("Give the salary change and the current basic.");
      const average = avgOf(scores);
      await col.updateOne({ no }, { $set: {
        scores, score_comments: readNotes(b.score_comments, crit), average, rating: ratingOf(average), recommendation, increase,
        proposed_level: level(b.proposed_level), proposed_title: str(b.proposed_title, 80) || null,
        comments: str(b.comments, 1000) || e.comments, status: "pending_head", supervisor: { by: by || e.supervisor?.by || "Supervisor", at: now }, updatedAt: now,
      } });
      return NextResponse.json({ ok: true, status: "pending_head" });
    }
    if (action === "hr_approve") {
      if (e.status !== "pending_hr") return bad("This evaluation is not waiting for HR.");
      const set: Record<string, unknown> = { status: "approved", hr: { by: by || "HR", at: now, note }, updatedAt: now };
      const effective = DAY.test(String(b.effective)) ? String(b.effective) : e.increase?.effective && DAY.test(e.increase.effective) ? e.increase.effective : nextMonthStart(todayPP());
      if (e.employee_no && e.increase && !e.applied) {
        // Same write as /api/hr-benefit-people PATCH (field "basic", reason "Performance").
        const ov = db.collection<{ employee_no: string; values?: Record<string, unknown> }>("hr_benefit_overrides");
        const cur = await ov.findOne({ employee_no: e.employee_no });
        const personal = Number(cur?.values?.basic);
        const old = Number.isFinite(personal) && personal > 0 ? personal : e.increase.old;
        const nw = newBasic(e.increase.mode, e.increase.value, old);
        const hist = { field: "basic", label: "Basic salary", old, new: nw, reason: "Performance", effective, by: by || "HR", at: now, ref: no };
        await ov.updateOne({ employee_no: e.employee_no }, { $set: { "values.basic": nw, updatedAt: now }, $push: { history: hist } } as never, { upsert: true });
        set.applied = { field: "basic", old, new: nw, effective, at: now };
        set.increase = { ...e.increase, old, new: nw, effective };
      }
      if (e.employee_no && e.proposed_level && !e.level_applied) {
        const wf = db.collection<Person>("workforce_master");
        const p = await wf.findOne({ no: e.employee_no }, { projection: { level: 1 } });
        const from = p?.level || null;
        await wf.updateOne({ no: e.employee_no }, { $set: { level: e.proposed_level, updatedAt: now }, $push: { level_history: { level: e.proposed_level, from, effective, ref: no, at: now } } } as never);
        set.level_applied = { from, to: e.proposed_level, effective, at: now };
      }
      if (e.employee_no && e.proposed_title && !(e as { title_applied?: unknown }).title_applied) {
        // Promotion to a new job title → the person's position + title_history (Wrap sheet timeline; Payroll reads the new title's basic).
        const wf = db.collection<Person>("workforce_master");
        const p = await wf.findOne({ no: e.employee_no }, { projection: { position: 1 } });
        const from = p?.position || e.title || null;
        await wf.updateOne({ no: e.employee_no }, { $set: { position: e.proposed_title, updatedAt: now }, $push: { title_history: { from, to: e.proposed_title, effective, ref: no, by: by || "HR", at: now } } } as never);
        set.title_applied = { from, to: e.proposed_title, effective, at: now };
      }
      await col.updateOne({ no }, { $set: set });
      return NextResponse.json({ ok: true, status: "approved", applied: set.applied || null, level_applied: set.level_applied || null });
    }
    return bad("Unknown action.");
  } catch (err) { return fail(err); }
}
