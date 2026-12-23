/* /api/ministry-tasks — YHR › HR Compliance Hub › Ministry Tasks (demo). See lib/ministry-tasks.ts for how the data fits together.
 *
 *   header x-demo-role: hr   = plays "Authorised HR". Anything else is "Other staff": no names, files, notes or receipts, and no changes.
 *                              A demonstration only: a real site must take the role from the company login.
 *   GET                      → { ok, today, role, menu, records, home { todo, missing, expiring }, people, files, runs }
 *   GET ?employee=EMP-…      → one employee profile with the documents (HR)
 *   GET ?find=text           → employees to pick from (HR)
 *   POST { action: "save", id?, task, ckey?, …fields }   new request or edit (HR). ckey = one per form, so a repeated save never makes a copy
 *   POST { action: "delete", id }                        remove a request made here (HR; a backup is kept)
 *   POST { action: "export", ids[] }                     → sheets for the Excel file; personal columns only for HR
 *   POST { action: "reset" }                             sample data back (a backup is kept)
 */
import { NextResponse } from "next/server";
import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import { CONTRACTS, todayPP } from "@/lib/contracts";
import { FOREIGNERS, type Foreigner } from "@/lib/hr-visas";
import { PERMITS } from "@/lib/hr-permits";
import {
  LIVE, MENU, MT, MT_BACKUPS, MT_FILES, STATUS, TASK, WORKFORCE, ensureMinistry, fileOf, foreignDates, homeOf, keepOriginal, loadAll, missingOf, nextId, permitFields, publicMenu,
  recOfPermit, resetMinistry, roleOf, stepText, systemOf, viewRec, type All, type FileRow, type PermitDoc, type Person, type Rec, type Role, type Status,
} from "@/lib/ministry-tasks";
import { dropBytes } from "@/lib/ministry-files";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store", Vary: "x-demo-role" };
const ok = (x: object, status = 200) => NextResponse.json({ ok: true, ...x }, { status, headers: noStore });
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: noStore });
const HR_ONLY = "Only authorised HR can do this.";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown, n = 200) => (typeof v === "string" ? v.replace(/[^\S\n]+/g, " ").trim().slice(0, n) : "");
const realDay = (v: string) => DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

function payload(a: All, role: Role) {
  const hr = role === "hr";
  const home = homeOf(a);
  return {
    today: a.today, role, menu: publicMenu(),
    records: a.recs.map((r) => viewRec(r, role)),
    home: hr ? home : { todo: home.todo, missing: home.missing.map((m) => ({ ...m, employee: m.employee ? "hidden" : null })), expiring: home.expiring.map((m) => ({ ...m, employee: m.employee ? "hidden" : null })) },
    people: hr ? a.people : [], dates: hr ? a.dates : [], files: hr ? a.files : [],
    runs: hr ? a.jobs.map((j) => ({ no: j.no, portal: j.portal, command: j.command, status: j.status, at: j.createdAt, receipt: j.result?.receipt || "", note: j.result?.error || j.result?.note || "", people: (j.items || []).length })) : [],
  };
}

export async function GET(req: Request) {
  const role = roleOf(req);
  const q = new URL(req.url).searchParams;
  try {
    const db = await getDb();
    const projection = { _id: 0, no: 1, name_en: 1, name_kh: 1, position: 1, section: 1, line: 1, nationality: 1, status: 1, hire_date: 1, sex: 1 };
    if (q.has("find")) {
      if (role !== "hr") return bad(HR_ONLY, 403);
      const t = str(q.get("find"), 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const who = q.get("who");
      const f: Record<string, unknown> = { status: "active", ...(who === "khmer" ? { nationality: "KH" } : who === "foreign" ? { nationality: { $ne: "KH" } } : {}) };
      if (t) f.$or = ["no", "name_en", "name_kh"].map((k) => ({ [k]: { $regex: t, $options: "i" } }));
      return ok({ people: await db.collection(WORKFORCE).find(f, { projection }).sort({ hire_date: -1, no: 1 }).limit(20).toArray() });
    }
    if (q.has("employee")) {
      if (role !== "hr") return bad(HR_ONLY, 403);
      const no = str(q.get("employee"), 40);
      const person = await db.collection(WORKFORCE).findOne({ no }, { projection });
      if (!person) return bad("Employee not found.", 404);
      await ensureMinistry(db);
      const files = await db.collection(MT_FILES).find({ kind: "employee", owner: no }, { projection: { _id: 0 } }).toArray();
      const dates = person.nationality === "KH" || !LIVE.includes("FWCMS") ? [] : foreignDates(
        (await db.collection(FOREIGNERS).find({ employee_no: no }).toArray()) as unknown as Foreigner[],
        (await db.collection(CONTRACTS).find({ employee_no: no }, { projection: { employee_no: 1, end: 1 } }).toArray()) as unknown as { employee_no: string; end: string | null }[]);
      return ok({ person, files, dates });
    }
    return ok(payload(await loadAll(db), role));
  } catch { return bad("Could not load the ministry tasks. Try again.", 503); }
}

/** Check the form. Returns the record to store, or a message. */
async function readForm(db: Db, b: Record<string, unknown>, old: Rec | null): Promise<{ rec?: Rec; error?: string }> {
  const t = TASK[old?.task || str(b.task, 60)];
  if (!t) return { error: "Pick the task." };
  const base: Rec = old || {
    id: "", task: t.key, system: systemOf(t), label: "", status: "Not started", submitted_on: null, start_on: null, expiry_on: null, due_on: null,
    responsible: "", receipt_no: "", notes: "", steps_done: [], people: [], history: [], sample: false,
  };
  const r: Rec = { ...base };
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  if (has("label")) r.label = str(b.label, 160);
  if (has("responsible")) r.responsible = str(b.responsible, 80);
  if (has("receipt_no")) r.receipt_no = str(b.receipt_no, 80);
  if (has("notes")) r.notes = str(b.notes, 600);
  if (has("status")) { if (!STATUS.includes(b.status as Status)) return { error: "Pick the status." }; r.status = b.status as Status; }
  for (const k of ["submitted_on", "start_on", "expiry_on", "due_on"] as const) if (has(k)) {
    const v = str(b[k], 10);
    if (v && !realDay(v)) return { error: "Enter a correct date." };
    if (k === "due_on" && v !== (r.due_on || "")) r.due_auto = false;
    r[k] = v || null;
  }
  if (has("steps_done")) { const all = t.steps.map(([s]) => stepText(s)); r.steps_done = (Array.isArray(b.steps_done) ? b.steps_done : []).map(String).filter((s, i, x) => all.includes(s) && x.indexOf(s) === i); }
  if (has("people")) {
    const nos = [...new Set((Array.isArray(b.people) ? b.people : []).map((x) => str(x, 40)).filter(Boolean))].slice(0, 100);
    if (nos.length && !t.people) return { error: "This task is for the company, not for one employee." };
    const found = (await db.collection(WORKFORCE).find({ no: { $in: nos } }, { projection: { _id: 0, no: 1, nationality: 1 } }).toArray()) as unknown as Person[];
    if (found.length !== nos.length) return { error: "An employee was not found in the employee list." };
    if (t.people === "khmer" && found.some((p) => p.nationality !== "KH")) return { error: "This task is for Khmer workers only." };
    if (t.people === "foreign" && found.some((p) => p.nationality === "KH")) return { error: "This task is for foreign workers only." };
    r.people = nos;
  }
  if (t.scope_form && has("scope")) {
    const s = (b.scope || {}) as Record<string, unknown>;
    const list = (x: unknown) => (Array.isArray(x) ? x.map((y) => str(y, 40)).filter(Boolean).slice(0, 40) : []);
    r.scope = { from: r.start_on || "", to: r.expiry_on || "", departments: list(s.departments), lines: list(s.lines), headcount: Math.max(0, Math.min(100000, Math.round(Number(s.headcount) || 0))) };
  }
  if (t.scope_form && (!r.start_on || !r.expiry_on || !r.scope?.departments.length)) return { error: "Enter the start date, the end date and at least one department." };
  if (r.start_on && r.expiry_on && r.expiry_on < r.start_on) return { error: "The end date is before the start date." };
  const today = todayPP();
  if (r.submitted_on && r.submitted_on > today) return { error: "The submission date cannot be in the future." };
  if (["Submitted", "Approved", "Expired"].includes(r.status) && !r.submitted_on) return { error: "Enter the date you submitted it on the ministry website." };
  if (r.status === "Expired" && !(r.expiry_on && r.expiry_on < today)) return { error: "For the status Expired, enter an expiry date in the past." };
  if (["Not started", "Preparing"].includes(r.status)) r.submitted_on = null;
  return { rec: r };
}

const what = (o: Rec | null, n: Rec) => (!o ? "added" : o.status !== n.status ? `status: ${o.status} → ${n.status}` : "edited");

async function save(db: Db, b: Record<string, unknown>) {
  const today = todayPP(), id = str(b.id, 40), ckey = str(b.ckey, 60);
  const permits = db.collection(PERMITS), own = db.collection(MT);
  if (id.startsWith("PM-")) {
    const p = (await permits.findOne({ no: id })) as unknown as PermitDoc | null;
    const old = p && recOfPermit(p, today);
    if (!p || !old) return bad("Request not found.", 404);
    const { rec, error } = await readForm(db, b, old);
    if (!rec) return bad(error!);
    await keepOriginal(db, p);
    await permits.updateOne({ no: id }, { $set: permitFields(p, rec), $push: { history: { at: today, by: rec.responsible || "HR", action: what(old, rec) } } as never });
    return ok({ id });
  }
  const oldDoc = id ? await own.findOne({ id }) : null;
  if (id && !oldDoc) return bad("Request not found.", 404);
  const { rec, error } = await readForm(db, b, oldDoc as unknown as Rec | null);
  if (!rec) return bad(error!);
  const t = TASK[rec.task];
  if (id) {
    const { id: _i, history: _h, ...set } = rec as Rec & { _id?: unknown }; void _i; void _h; delete (set as { _id?: unknown })._id;
    await own.updateOne({ id }, { $set: { ...set, updated_at: new Date() }, $push: { history: { at: today, by: rec.responsible || "HR", action: what(oldDoc as unknown as Rec, rec) } } as never });
    return ok({ id });
  }
  if (!ckey) return bad("Open the form again, then save.");
  // The same form saved twice gives the same request.
  const again = (await own.findOne({ ckey })) || (await permits.findOne({ "mt.ckey": ckey }));
  if (again) return ok({ id: String(again.id || again.no), repeated: true });
  if (t.permit_type) {
    // A permit: it is kept in Permit Management, where payroll checks the overtime days.
    const yr = today.slice(0, 4);
    const nums = (await permits.find({ no: { $regex: `^PM-${yr}-` } }, { projection: { no: 1 } }).toArray()).map((x) => Number(String(x.no).split("-")[2]) || 0);
    const no = `PM-${yr}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0")}`;
    const type = await db.collection("hr_permit_types").findOne({ key: t.permit_type });
    const blank = {
      no, type: t.permit_type, dept: "HR", authority: String(type?.authority || "MoLVT"), title: rec.label || t.en, ref_no: "", applied_on: null, approved_on: null, valid_from: null, valid_to: null,
      fee: 0, status: "draft", responsible: "", notes: "", documents: [], history: [{ at: today, by: rec.responsible || "HR", action: "added" }], demo: true, via: "ministry", createdAt: new Date(),
    };
    const f = permitFields(blank as unknown as PermitDoc, rec);
    await permits.insertOne({ ...blank, ...f, mt: { ...(f.mt as object), ckey } });
    return ok({ id: no }, 201);
  }
  for (let i = 0; i < 5; i += 1) {
    const newId = await nextId(db, today.slice(0, 4));
    try {
      await own.insertOne({ ...rec, id: newId, ckey, history: [{ at: today, by: rec.responsible || "HR", action: "added" }], createdAt: new Date() });
      return ok({ id: newId }, 201);
    } catch (e) { if ((e as { code?: number }).code !== 11000) throw e; }
  }
  return bad("Could not save. Try again.", 503);
}

async function remove(db: Db, id: string) {
  const own = await db.collection(MT).findOne({ id });
  const permit = own ? null : await db.collection(PERMITS).findOne({ no: id });
  if (!own && !permit) return bad("Request not found.", 404);
  if (permit && permit.via !== "ministry") return bad("This request is kept in Permit Management and cannot be deleted here.", 409);
  const files = (await db.collection(MT_FILES).find({ kind: "task", owner: id }).toArray()) as unknown as FileRow[];
  await db.collection(MT_BACKUPS).insertOne({ at: new Date(), reason: "request deleted", item: own || permit, files });
  if (own) await db.collection(MT).deleteOne({ id }); else await db.collection(PERMITS).deleteOne({ no: id });
  for (const f of files) for (const v of f.versions) await dropBytes(db, v.file_id);
  await db.collection(MT_FILES).deleteMany({ kind: "task", owner: id });
  return ok({ id });
}

/** A cell that Excel would read as a formula gets an apostrophe in front. */
const cell = (v: unknown) => { const s = v === null || v === undefined ? "" : typeof v === "number" ? v : String(v); return typeof s === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; };
function exportSheets(a: All, role: Role, ids: string[]) {
  const hr = role === "hr";
  const rows: (Rec | { blank: string })[] = ids.map((id) => (id.startsWith("new:") ? (TASK[id.slice(4)] ? { blank: id.slice(4) } : null) : a.recs.find((r) => r.id === id) || null)).filter(Boolean) as never;
  const name = (no: string) => { const p = a.people.find((x) => x.no === no); return p ? `${p.name_en} (${p.no})` : no; };
  const cols = ["System", "Task (Khmer)", "Task (English)", "Request", "Name of the request", "Status", "Prepare by", "Submission date", "Expiry date", "Person responsible", "Steps done", "Missing documents", "Number of employees", ...(hr ? ["Employees", "Receipt number", "Notes"] : [])];
  const tasks = rows.map((r) => {
    if ("blank" in r) { const t = TASK[r.blank]; return [systemOf(t), t.km, t.en, "", "", "Not started", "", "", "", "", `0/${t.steps.length}`, "", "", ...(hr ? ["", "", ""] : [])]; }
    const t = TASK[r.task];
    return [r.system, t.km, t.en, r.id, r.label, r.status, r.due_on, r.submitted_on, r.expiry_on, r.responsible, `${r.steps_done.length}/${t.steps.length}`, missingOf(r, a).length, r.people.length, ...(hr ? [r.people.map(name).join("; "), r.receipt_no, r.notes] : [])];
  });
  const sheets = [{ name: "Ministry Tasks", cols, rows: tasks }];
  if (hr) {
    const line = rows.flatMap((r) => ("blank" in r ? [] : r.people.map((no) => ({ r, p: a.people.find((x) => x.no === no) })).filter((x) => x.p)));
    if (line.length) {
      const docs = [...new Set(line.flatMap(({ r }) => TASK[r.task].docs.map(([d]) => d)))].filter((d) => MENU.docs[d].scope === "employee");
      sheets.push({
        name: "Employees", cols: ["Request", "Task (English)", "Employee number", "Name", "Name (Khmer)", "Position", "Department", "Line", ...docs.map((d) => MENU.docs[d].en)],
        rows: line.map(({ r, p }) => [r.id, TASK[r.task].en, p!.no, p!.name_en, p!.name_kh, p!.position, p!.section, p!.line, ...docs.map((d) => {
          if (!TASK[r.task].docs.some(([x]) => x === d)) return "";
          const f = fileOf(a.files, d, r.id, p!.no); const v = f?.versions[f.versions.length - 1];
          const kind = MENU.docs[d].from, until = kind ? a.dates.find((x) => x.no === p!.no && x.kind === kind)?.on : v?.expires_on;
          return v ? (until ? `On file, expires ${until}` : "On file") : "Missing";
        })]),
      });
    }
  }
  return sheets.map((s) => ({ ...s, cols: s.cols.map(cell), rows: s.rows.map((r) => r.map(cell)) }));
}

export async function POST(req: Request) {
  const role = roleOf(req);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Send the details as JSON."); }
  try {
    const db = await getDb();
    if (b.action === "export") {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map((x) => str(x, 60)).slice(0, 1000);
      return ok({ role, sheets: exportSheets(await loadAll(db), role, ids) });
    }
    if (role !== "hr") return bad(HR_ONLY, 403);
    await ensureMinistry(db);
    if (b.action === "reset") { await resetMinistry(db); return ok(payload(await loadAll(db), role)); }
    const res = b.action === "save" ? await save(db, b) : b.action === "delete" ? await remove(db, str(b.id, 40)) : bad("Unknown action.");
    if (!res.ok) return res;
    const done = await res.json();
    return ok({ ...payload(await loadAll(db), role), id: done.id, repeated: done.repeated });
  } catch { return bad("Could not save. Try again.", 503); }
}

