/* Ministry Tasks (HR Compliance Hub), demo factory TEST FACTORY CO LTD. One section, three tabs: LACMS, FWCMS, SICMS.
 * Nothing here signs in to, calls or submits anything to a ministry system.
 *
 * ONE RECORD PER TASK, ONE EMPLOYEE, ONE DATE, ONE FILE
 *   lib/ministry-menu.json  the menu: tasks, steps, documents, fees, times, each with its official source (or none = "Needs checking")
 *   hr_permits              requests that are permits (overtime, holiday, internal rules …) STAY here; the task reads and writes that
 *                           record. Only what a permit has no field for is added, under `mt`. Payroll's ?ot=1 check is not affected.
 *   ministry_tasks          every other request
 *   workforce_master        the only employee list; a request keeps employee numbers, never names
 *   ministry_file_index     one row per document of one employee / the company / one request, with all its versions
 *   hr_foreigners, contracts  passport, visa, work permit card and contract dates of foreign workers are READ from there (Visa and Work Permit
 *                           page, Contracts page). They are never typed again here.
 *   gov_agent_jobs          the old simulated agent runs, shown as history of the matching task (read only)
 *   Deadline Calendar and Expiry Tracker rows are worked out from the task on every read (linkedRows), never stored.
 *
 * ROLE: this public demo has no sign-in. The caller says which role it plays (header x-demo-role: hr). Without it the caller is
 * "staff" and gets no names, files, notes or receipts. It shows how the rule works; it is NOT real access control. A real site must
 * take the role from the company's login.
 */
import type { Db } from "mongodb";
import menuJson from "@/lib/ministry-menu.json";
import lawsJson from "@/lib/hr-legal-docs.json";
import { PERMITS, addDays, daysBetween, type Permit } from "@/lib/hr-permits";
import { CONTRACTS, todayPP } from "@/lib/contracts";
import { FOREIGNERS, ensureVisaSeed, type Foreigner } from "@/lib/hr-visas";
import { dropBytes, putBytes } from "@/lib/ministry-files";

export type Src = string | null;
export type DateKind = "passport" | "visa" | "work_permit" | "contract";
export type Fact = { text: string; src: Src } | null;
export type TaskDef = {
  key: string; group: string; km: string; en: string; src: Src; steps: [string, Src][]; docs: [string, Src][]; no_docs?: Fact;
  fee: Fact; time: Fact; valid: Fact; deadline: Fact; laws: string[]; permit_type?: string; permits?: string[]; people?: "all" | "khmer" | "foreign";
  health?: boolean; scope_form?: boolean; km_src?: Src; agent?: string[];
};
export type DocDef = { scope: "employee" | "company" | "task"; km: string; en: string; health?: boolean; expires?: boolean; optional?: boolean; from?: DateKind }; // from: the expiry date is read from the foreigner / contract record
type Menu = {
  checked: string; live: string[]; sources: Record<string, { label: string; url: string; checked: string }>;
  systems: Record<string, { url: string; km: string; en: string }>; docs: Record<string, DocDef>; steps: Record<string, string>;
  groups: { key: string; system: string; km: string; en: string; src: Src }[]; tasks: TaskDef[]; permit_map: Record<string, string>;
};
export const MENU = menuJson as unknown as Menu;
export const LIVE = MENU.live;
const SYSTEM_OF = Object.fromEntries(MENU.groups.map((g) => [g.key, g.system]));
export const systemOf = (t: TaskDef) => SYSTEM_OF[t.group];
export const TASKS = MENU.tasks.filter((t) => LIVE.includes(SYSTEM_OF[t.group]));
export const TASK = Object.fromEntries(TASKS.map((t) => [t.key, t]));
export const stepText = (s: string) => MENU.steps[s] || s;

export const MT = "ministry_tasks";
export const MT_FILES = "ministry_file_index";
export const MT_META = "ministry_meta";
export const MT_BACKUPS = "ministry_backups";
const HUB = "hr_compliance_hub";
export const WORKFORCE = "workforce_master";
export const STATUS = ["Not started", "Preparing", "Submitted", "Approved", "Rejected", "Expired"] as const;
export type Status = (typeof STATUS)[number];
const OPEN: Status[] = ["Not started", "Preparing", "Rejected"];

export type Role = "hr" | "staff";
export const roleOf = (req: Request): Role => (req.headers.get("x-demo-role") === "hr" ? "hr" : "staff");

export type Rec = {
  id: string; task: string; system: string; label: string; status: Status; submitted_on: string | null; start_on: string | null; expiry_on: string | null;
  due_on: string | null; due_auto?: boolean; responsible: string; receipt_no: string; notes: string; steps_done: string[]; people: string[];
  permit_no?: string; scope?: Permit["scope"]; renewed_by?: string; period_only?: boolean; history: { at: string; by: string; action: string; note?: string }[]; sample?: boolean;
};
export type FileVersion = { file_id: string; name: string; type: string; size: number; at: string; by: string; expires_on: string | null };
export type FileRow = { kind: "employee" | "company" | "task"; owner: string; doc: string; versions: FileVersion[]; sample?: boolean };
export type Person = { no: string; name_en: string; name_kh: string; position: string; section: string; line: string; nationality: string; status: string; hire_date: string; sex: string };

/** Working days here are Monday to Saturday; public holidays are not taken off. */
export function workingDaysBefore(day: string, n: number) {
  let d = day, left = n;
  while (left > 0) { d = addDays(d, -1); if (new Date(`${d}T00:00:00Z`).getUTCDay() !== 0) left -= 1; }
  return d;
}

/* ---------------------------------------------------------------- permits as tasks ---------------------------------------------------------------- */

export function taskOfPermit(p: Pick<Permit, "no" | "type"> & { renewal_of?: string; mt?: { task?: string } }): string | null {
  if (p.mt?.task && TASK[p.mt.task]) return p.mt.task;
  const byNo = (no?: string) => (no ? TASKS.find((t) => t.permits?.includes(no))?.key || (TASK[MENU.permit_map[no]] ? MENU.permit_map[no] : null) : null);
  return byNo(p.no) || TASKS.find((t) => t.permit_type === p.type)?.key || byNo(p.renewal_of);
}
type MtPart = { task?: string; due_on?: string | null; steps_done?: string[]; people?: string[]; receipt_no?: string; preparing?: boolean };
export type PermitDoc = Permit & { mt?: MtPart };

const live = (s: Status, expiry: string | null, today: string): Status => (s === "Approved" && expiry && expiry < today ? "Expired" : s);

export function recOfPermit(p: PermitDoc, today: string): Rec | null {
  const key = taskOfPermit(p);
  if (!key) return null;
  const t = TASK[key], m = p.mt || {};
  const st: Status = p.status === "applied" ? "Submitted" : p.status === "rejected" ? "Rejected" : p.status === "draft" ? (m.preparing ? "Preparing" : "Not started") : "Approved";
  // Overtime and holiday requests: Prakas 112/25 asks for 3 working days before the start.
  const auto = t.scope_form && !m.due_on && p.valid_from ? workingDaysBefore(p.valid_from, 3) : null;
  return {
    id: p.no, permit_no: p.no, task: key, system: systemOf(t), label: p.title, status: live(st, p.valid_to, today), submitted_on: p.applied_on, start_on: p.valid_from,
    expiry_on: p.valid_to, due_on: m.due_on || auto, due_auto: !!auto, responsible: p.responsible, receipt_no: m.receipt_no || p.ref_no || "", notes: p.notes || "",
    steps_done: m.steps_done || [], people: m.people || [], scope: p.scope, renewed_by: p.renewed_by, period_only: !!t.scope_form, history: p.history || [], sample: !!p.demo,
  };
}
const permitStatus = (s: Status) => (s === "Submitted" ? "applied" : s === "Approved" || s === "Expired" ? "approved" : s === "Rejected" ? "rejected" : "draft");
/** The permit fields for an edited task record. */
export function permitFields(p: PermitDoc, r: Rec): Record<string, unknown> {
  const f: Record<string, unknown> = {
    title: r.label || p.title, status: p.status === "renewed" ? "renewed" : permitStatus(r.status), applied_on: r.submitted_on, valid_from: r.start_on, valid_to: r.expiry_on,
    responsible: r.responsible, notes: r.notes, updatedAt: new Date(),
    mt: { ...(p.mt || {}), task: r.task, due_on: r.due_auto ? null : r.due_on, steps_done: r.steps_done, people: r.people, receipt_no: r.receipt_no, preparing: r.status === "Preparing" },
  };
  if (r.status === "Approved" && !p.approved_on) f.approved_on = todayPP();
  if (r.scope && r.start_on && r.expiry_on) f.scope = { ...r.scope, from: r.start_on, to: r.expiry_on };
  return f;
}

/* ---------------------------------------------------------------- samples and merge ---------------------------------------------------------------- */

/** A one-page PDF that only says it is a sample. No real number, name or photo in it. */
export function samplePdf(lines: string[]): Buffer {
  const esc = (s: string) => s.replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&");
  const body = `BT /F1 26 Tf 60 740 Td (SAMPLE - NOT A REAL DOCUMENT) Tj /F1 13 Tf ${lines.map((l) => `0 -30 Td (${esc(l)}) Tj`).join(" ")} ET`;
  const objs = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>", `<</Length ${body.length}>>\nstream\n${body}\nendstream`];
  let out = "%PDF-1.4\n"; const at: number[] = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

const HR1 = "Sok Dara (HR Officer)", HR2 = "Chea Malis (HR Manager)";
type SeedRec = Partial<Rec> & { task: string; pick?: number[]; files?: string[]; done?: number };
const SAMPLES: Record<string, { hub: string[]; dues: number[]; expiries?: boolean; permits?: Record<string, MtPart & { next_cards?: boolean }>; pool: "KH" | "foreign"; recs: (today: string) => SeedRec[]; people: [number, string, number | null][]; company: string[] }> = {
  LACMS: {
    hub: ["LACMS"], dues: [17], pool: "KH",
    company: ["patent", "steward_letter", "steward_minutes"],
    // [person in the pool, document, days until it expires]
    people: [[0, "id_card", null], [0, "photo", null], [0, "medical_cert", 24], [1, "id_card", null], [1, "job_letter", null], [2, "id_card", null], [3, "medical_cert", 61], [3, "id_card", null], [4, "id_card", null], [4, "job_letter", null]],
    recs: (t) => {
      const ym = (n: number) => { const d = new Date(`${t.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
      return [
        { task: "lacms-book", label: "", status: "Approved", submitted_on: addDays(t, -210), responsible: HR2, done: 99 },
        { task: "lacms-labour-book", label: "New workers (sample)", status: "Preparing", due_on: addDays(t, 5), responsible: HR1, pick: [0, 1, 2], done: 2 },
        { task: "lacms-payroll-book", label: "", status: "Approved", submitted_on: addDays(t, -320), responsible: HR2, done: 99, files: ["request_form", "payroll_list"] },
        { task: "lacms-payroll-data", label: ym(-1), status: "Submitted", submitted_on: `${ym(0)}-14` <= t ? `${ym(0)}-14` : t, due_on: `${ym(0)}-20`, responsible: HR1, done: 2, files: ["payroll_list"] },
        { task: "lacms-payroll-data", label: ym(0), status: "Not started", due_on: `${ym(1)}-20`, responsible: HR1 },
        { task: "lacms-health", label: "New workers (sample)", status: "Preparing", due_on: addDays(t, 2), responsible: HR1, pick: [1, 2, 4], done: 1 },
        { task: "lacms-dayoff", label: "Two Sundays, packing (sample)", status: "Rejected", submitted_on: addDays(t, -9), start_on: addDays(t, 18), expiry_on: addDays(t, 25), due_on: addDays(t, 14), responsible: HR1, notes: "Sample: the consent letter was missing.", done: 3, files: ["request_form"] },
      ];
    },
  },
  FWCMS: {
    // The 12 made-up expiry rows are replaced by the dates of the demo's own foreign workers.
    hub: ["FWCMS"], dues: [-4, 9], expiries: true, pool: "foreign", company: [],
    permits: { "PM-2026-025": { task: "fwcms-quota", due_on: "2026-11-30" }, "PM-2026-026": { task: "fwcms-permit", next_cards: true } },
    people: [[0, "foreign_contract", null], [0, "passport", null], [1, "passport", null], [2, "foreign_contract", null], [2, "passport", null], [2, "photo", null], [3, "passport", null]],
    recs: (t) => [
      { task: "fwcms-employer", label: "", status: "Approved", submitted_on: addDays(t, -160), responsible: HR2, done: 99 },
      { task: "fwcms-contract", label: "New foreign workers (sample)", status: "Preparing", due_on: addDays(t, 6), responsible: HR1, pick: [0, 1, 2], done: 2 },
      { task: "fwcms-card", label: "Lost card (sample)", status: "Submitted", submitted_on: addDays(t, -5), responsible: HR1, pick: [2], done: 3 },
      { task: "fwcms-staff", label: "", status: "Not started", responsible: HR1 },
    ],
  },
  SICMS: {
    hub: ["SICMS"], dues: [26], pool: "KH", company: [], people: [],
    recs: (t) => {
      // The half-year that is open now closes on 30 June or 31 December; the one before it is finished.
      const y = Number(t.slice(0, 4)), first = t.slice(5, 7) <= "06";
      const now = first ? `June ${y}` : `December ${y}`, last = first ? `December ${y - 1}` : `June ${y}`, sent = first ? `${y - 1}-12-22` : `${y}-06-24`;
      return [
        { task: "sicms-declare", label: now, status: "Preparing", due_on: first ? `${y}-06-30` : `${y}-12-31`, responsible: HR2, done: 2 },
        { task: "sicms-declare", label: last, status: "Approved", submitted_on: sent, responsible: HR2, done: 99, files: ["signed_report"] },
        { task: "sicms-results", label: last, status: "Approved", submitted_on: sent, responsible: HR2, done: 99, files: ["result_report"] },
        { task: "sicms-fix", label: now, status: "Not started", responsible: HR2 },
        { task: "sicms-fix", label: last, status: "Approved", submitted_on: addDays(sent, 21), responsible: HR1, done: 99, files: ["fix_proof"] },
        { task: "sicms-receipt", label: "Inspection fee (sample)", status: "Approved", submitted_on: addDays(sent, 2), responsible: HR1, done: 99, files: ["receipt"] },
      ];
    },
  },
};

const strip = <T extends object>(r: T) => { const { _id, ...x } = r as Record<string, unknown>; void _id; return x as unknown as T; };
const personDoc = { _id: 0, no: 1, name_en: 1, name_kh: 1, position: 1, section: 1, line: 1, nationality: 1, status: 1, hire_date: 1, sex: 1 };

export async function nextId(db: Db, year: string) {
  const ids = (await db.collection(MT).find({ id: { $regex: `^MT-${year}-` } }, { projection: { id: 1 } }).toArray()).map((x) => Number(String(x.id).split("-")[2]) || 0);
  return `MT-${year}-${String((ids.length ? Math.max(...ids) : 0) + 1).padStart(3, "0")}`;
}

async function putSample(db: Db, kind: FileRow["kind"], owner: string, doc: string, today: string, expires_on: string | null) {
  const bytes = samplePdf([MENU.docs[doc].en, "TEST FACTORY CO LTD (demo)", kind === "employee" ? `Employee ${owner}` : kind === "task" ? `Request ${owner}` : "Company document"]);
  const name = `Sample ${doc.replace(/_/g, " ")}.pdf`;
  const file_id = await putBytes(db, bytes, name, "application/pdf");
  const v: FileVersion = { file_id, name, type: "application/pdf", size: bytes.length, at: today, by: "Sample data", expires_on };
  await db.collection(MT_FILES).insertOne({ kind, owner, doc, versions: [v], sample: true } as FileRow);
}

/** First visit after a tab goes live: back up, move the overlapping sample dates into the tasks, add the sample requests. Runs once per tab. */
async function openTab(db: Db, system: string, today: string) {
  const s = SAMPLES[system];
  if (!s) return;
  const hub = db.collection(HUB);
  const before = await hub.find({ kind: { $in: ["deadline", "expiry"] } }).toArray();
  const permits = (await db.collection(PERMITS).find({}).toArray()) as unknown as PermitDoc[];
  // The sample deadlines of this ministry system are now task dates. HR's own rows (sample: false) and edited ones stay.
  const moved = before.filter((r) => r.kind === "deadline" && r.sample && !r.updated_at && s.hub.includes(String(r.system)));
  const swapped = s.expiries ? before.filter((r) => r.kind === "expiry" && r.sample && !r.updated_at) : [];
  await db.collection(MT_BACKUPS).insertOne({ at: new Date(), reason: `${system} tab opened`, hub: before.map(strip), permits: permits.map(strip), counts: { hub: before.length, permits: permits.length, moved: moved.length, replaced: swapped.length } });
  if (system === "LACMS") await db.collection("hr_permit_types").updateOne({ key: "worker-reg" }, { $set: { link: { label: "Ministry Tasks", to: "/dashboard/hr-compliance-hub?ministry=lacms" } } });
  if (system === "FWCMS") {
    await db.collection("hr_permit_types").updateMany({ key: { $in: ["foreign-quota", "work-permits"] } }, { $set: { link: { label: "Ministry Tasks", to: "/dashboard/hr-compliance-hub?ministry=fwcms" } } });
    await ensureVisaSeed(db, today);
  }
  const gone = [...moved, ...swapped].map((r) => r.id);
  if (gone.length) await hub.deleteMany({ id: { $in: gone } });
  await seedTab(db, system, today, moved.length === s.dues.length ? moved.map((r) => String(r.due)).sort() : s.dues.map((n) => addDays(today, n)));
}

async function seedTab(db: Db, system: string, today: string, dues: string[]) {
  const s = SAMPLES[system];
  if (!s) return;
  const q = s.pool === "KH" ? { status: "active", nationality: "KH" } : { status: "active", nationality: { $ne: "KH" } };
  const pool = (await db.collection(WORKFORCE).find(q, { projection: personDoc }).sort({ hire_date: -1, no: 1 }).limit(40).toArray()).map((p) => String(p.no));
  for (const r of s.recs(today)) {
    const { pick, files, done, ...rest } = r;
    const t = TASK[r.task];
    const doc: Rec = {
      id: "", system, label: "", status: "Not started", submitted_on: null, start_on: null, expiry_on: null, due_on: null, responsible: HR1, receipt_no: "", notes: "",
      people: (pick || []).map((i) => pool[i]).filter(Boolean), ...rest, ...(r.task === "fwcms-staff" || (r.task === "sicms-fix" && r.status === "Not started") ? { due_on: dues[0] || null } : {}), steps_done: t.steps.slice(0, done || 0).map(([x]) => stepText(x)),
      history: [{ at: today, by: "Sample data", action: "added" }], sample: true,
    };
    for (let i = 0; !doc.id && i < 5; i += 1) {
      const id = await nextId(db, today.slice(0, 4));
      try { await db.collection(MT).insertOne({ ...doc, id, createdAt: new Date() }); doc.id = id; } catch (e) { if ((e as { code?: number }).code !== 11000) throw e; } // HR saved at the same moment
    }
    for (const f of files || []) await putSample(db, "task", doc.id, f, today, null);
  }
  for (const [i, doc, days] of s.people) {
    if (pool[i] && !(await db.collection(MT_FILES).findOne({ kind: "employee", owner: pool[i], doc }))) await putSample(db, "employee", pool[i], doc, today, days === null ? null : addDays(today, days));
  }
  for (const doc of s.company) if (!(await db.collection(MT_FILES).findOne({ kind: "company", owner: "company", doc }))) await putSample(db, "company", "company", doc, today, null);
  // The moved LACMS sample deadline becomes the date of the open hire / leave declaration.
  if (system === "LACMS" && dues[0]) {
    const p = (await db.collection(PERMITS).find({ type: "worker-reg", status: "draft" }).toArray())[0] as unknown as PermitDoc | undefined;
    if (p && !p.mt?.due_on) { await keepOriginal(db, p); await db.collection(PERMITS).updateOne({ no: p.no }, { $set: { mt: { ...(p.mt || {}), task: "lacms-staff", due_on: dues[0] } } }); }
  }
  // The permits of this tab get their date and their people; the permit record itself stays where it is.
  for (const [no, { next_cards, ...part }] of Object.entries(s.permits || {})) {
    const p = (await db.collection(PERMITS).findOne({ no })) as unknown as PermitDoc | null;
    if (!p || p.mt) continue;
    const year = Number(today.slice(0, 4)) + 1;
    const who = next_cards ? (await db.collection(FOREIGNERS).find({ "workPermits.year": year }, { projection: { employee_no: 1 } }).toArray()).map((f) => String(f.employee_no)) : null;
    await keepOriginal(db, p);
    await db.collection(PERMITS).updateOne({ no }, { $set: { mt: { ...part, ...(who ? { people: who, due_on: dues[1] || null } : {}) } } });
  }
}

/** The first time a task edits a permit, its first state is kept, so "Reset demo" can put it back. */
export async function keepOriginal(db: Db, p: PermitDoc) {
  await db.collection("ministry_permit_originals").updateOne({ no: p.no }, { $setOnInsert: { no: p.no, at: new Date(), doc: strip(p) } }, { upsert: true });
}

export async function ensureMinistry(db: Db) {
  const meta = db.collection(MT_META);
  const today = todayPP();
  for (const system of LIVE) {
    const m = await meta.findOne({ key: system });
    if (m?.ready) continue;
    const now = Date.now();
    if (!m) {
      // One request does the work (unique key); the others carry on with what is there.
      await meta.createIndex({ key: 1 }, { unique: true });
      await db.collection(MT).createIndex({ id: 1 }, { unique: true });
      await db.collection(MT_FILES).createIndex({ kind: 1, owner: 1, doc: 1 }, { unique: true });
      try { await meta.insertOne({ key: system, started: now }); } catch { return; } // the other request also opens the next tab
    } else {
      const again = await meta.updateOne({ key: system, ready: { $ne: true }, started: { $lt: now - 120_000 } }, { $set: { started: now } });
      if (!again.modifiedCount) return;
      await db.collection(MT).deleteMany({ system, sample: true });
    }
    await openTab(db, system, today);
    await meta.updateOne({ key: system }, { $set: { ready: true, on: today } });
  }
}

/** Reset demo: back up, then put the sample requests, sample files and the first state of every edited permit back. */
export async function resetMinistry(db: Db) {
  await ensureMinistry(db);
  const today = todayPP();
  const [recs, files, orig, made] = await Promise.all([
    db.collection(MT).find({}).toArray(), db.collection(MT_FILES).find({}).toArray(),
    db.collection("ministry_permit_originals").find({}).toArray(), db.collection(PERMITS).find({ via: "ministry" }).toArray(),
  ]);
  const edited = await db.collection(PERMITS).find({ no: { $in: orig.map((o) => o.no) } }).toArray();
  await db.collection(MT_BACKUPS).insertOne({ at: new Date(), reason: "reset demo", tasks: recs.map(strip), files: files.map(strip), permits: [...edited, ...made].map(strip) });
  for (const f of files) for (const v of (f as unknown as FileRow).versions) await dropBytes(db, v.file_id);
  await db.collection(MT).deleteMany({});
  await db.collection(MT_FILES).deleteMany({});
  await db.collection(PERMITS).deleteMany({ via: "ministry" });
  for (const o of orig) await db.collection(PERMITS).replaceOne({ no: o.no }, o.doc);
  await db.collection("ministry_permit_originals").deleteMany({});
  for (const system of LIVE) await seedTab(db, system, today, (SAMPLES[system]?.dues || []).map((n) => addDays(today, n))); // the dates the moved sample deadlines had
}

/* ---------------------------------------------------------------- reading ---------------------------------------------------------------- */

export type PersonDate = { no: string; kind: DateKind; on: string };
/** Passport, visa, work permit card and contract end of each foreign worker: read from the records HR already keeps. */
export function foreignDates(list: Foreigner[], contracts: { employee_no: string; end: string | null }[]): PersonDate[] {
  return list.flatMap((f) => {
    const card = [...(f.workPermits || [])].filter((w) => w.status === "issued" || w.status === "renewing").sort((x, y) => x.year - y.year).pop();
    const end = contracts.find((c) => c.employee_no === f.employee_no)?.end;
    const all: [DateKind, string | null | undefined][] = [["passport", f.passport?.expiry], ["visa", f.visas?.[f.visas.length - 1]?.to], ["work_permit", card?.to], ["contract", end]];
    return all.filter(([, on]) => on).map(([kind, on]) => ({ no: f.employee_no, kind, on: String(on).slice(0, 10) }));
  });
}
const DATE_TASK: Record<DateKind, string> = { passport: "fwcms-permit", visa: "fwcms-permit", work_permit: "fwcms-permit", contract: "fwcms-contract" };

export async function loadAll(db: Db) {
  await ensureMinistry(db);
  const today = todayPP();
  const foreign = LIVE.includes("FWCMS");
  const [own, permits, files, jobs, abroad, contracts] = await Promise.all([
    db.collection(MT).find({}).toArray(), db.collection(PERMITS).find({}).toArray(), db.collection(MT_FILES).find({}).toArray(),
    db.collection("gov_agent_jobs").find({ portal: { $in: LIVE.map((x) => x.toLowerCase()) } }).sort({ createdAt: -1 }).limit(60).toArray(),
    foreign ? db.collection(FOREIGNERS).find({}).toArray() : [], foreign ? db.collection(CONTRACTS).find({}, { projection: { employee_no: 1, end: 1 } }).toArray() : [],
  ]);
  const dates = foreignDates(abroad as unknown as Foreigner[], contracts as unknown as { employee_no: string; end: string | null }[]);
  const recs: Rec[] = [
    ...own.filter((r) => TASK[String(r.task)]).map((r) => { const x = strip(r) as unknown as Rec & { createdAt?: unknown; ckey?: unknown }; delete x.createdAt; delete x.ckey; return { ...x, status: live(x.status, x.expiry_on, today), period_only: x.task === "lacms-dayoff" }; }),
    ...permits.map((p) => recOfPermit(p as unknown as PermitDoc, today)).filter(Boolean) as Rec[],
  ];
  const nos = new Set<string>([...recs.flatMap((r) => r.people), ...files.filter((f) => f.kind === "employee").map((f) => String(f.owner)), ...dates.map((d) => d.no)]);
  const people = (await db.collection(WORKFORCE).find({ no: { $in: [...nos] } }, { projection: personDoc }).toArray()) as unknown as Person[];
  return { today, recs, files: files.map((f) => strip(f)) as unknown as FileRow[], people, jobs, dates };
}
export type All = Awaited<ReturnType<typeof loadAll>>;

const current = (f?: FileRow) => (f && f.versions.length ? f.versions[f.versions.length - 1] : null);
export const fileOf = (files: FileRow[], doc: string, recId: string, emp?: string) => {
  const scope = MENU.docs[doc].scope;
  const owner = scope === "employee" ? emp : scope === "company" ? "company" : recId;
  return files.find((f) => f.kind === scope && f.owner === owner && f.doc === doc);
};
/** Taken over by a renewal, or a period that is simply over: nothing to renew. */
const closed = (r: Rec) => !!r.renewed_by || (!!r.period_only && r.status === "Expired");

export function missingOf(r: Rec, a: All) {
  if (!OPEN.includes(r.status)) return [] as { record: string; task: string; doc: string; employee: string | null; expired: boolean }[];
  return TASK[r.task].docs.filter(([d]) => !MENU.docs[d].optional).flatMap(([d]) => {
    const who: (string | undefined)[] = MENU.docs[d].scope === "employee" ? r.people : [undefined];
    return who.map((emp) => {
      const v = current(fileOf(a.files, d, r.id, emp));
      const kind = MENU.docs[d].from;
      const until = kind ? a.dates.find((x) => x.no === emp && x.kind === kind)?.on : v?.expires_on;
      const expired = !!v && !!until && until < a.today;
      return !v || expired ? { record: r.id, task: r.task, doc: d, employee: emp || null, expired } : null;
    }).filter(Boolean) as { record: string; task: string; doc: string; employee: string | null; expired: boolean }[];
  });
}
/** Documents of employees and the company that carry an expiry date (health certificates …). */
export function fileExpiries(a: All) {
  return a.files.filter((f) => f.kind !== "task" && !MENU.docs[f.doc]?.from).map((f) => ({ f, v: current(f)! })).filter((x) => x.v?.expires_on).map(({ f, v }) => {
    const task = TASKS.find((t) => t.docs.some(([d]) => d === f.doc) && (f.kind !== "employee" || t.people))?.key || TASKS[0].key;
    return { doc: f.doc, employee: f.kind === "employee" ? f.owner : null, expiry_on: v.expires_on!, task };
  });
}
export function homeOf(a: All) {
  const week = addDays(a.today, 7), far = addDays(a.today, 90);
  const todo = a.recs.filter((r) => OPEN.includes(r.status) && r.due_on && r.due_on <= week).map((r) => ({ record: r.id, task: r.task, due_on: r.due_on!, days: daysBetween(a.today, r.due_on!) })).sort((x, y) => x.days - y.days);
  const missing = a.recs.flatMap((r) => missingOf(r, a));
  const expiring = [
    ...a.recs.filter((r) => r.status === "Approved" && !closed(r) && r.expiry_on && r.expiry_on >= a.today && r.expiry_on <= far).map((r) => ({ record: r.id as string | null, task: r.task, doc: null as string | null, employee: null as string | null, expiry_on: r.expiry_on! })),
    ...fileExpiries(a).filter((x) => x.expiry_on >= a.today && x.expiry_on <= far).map((x) => ({ record: null, ...x })),
    ...a.dates.filter((x) => x.on >= a.today && x.on <= far).map((x) => ({ record: null, task: DATE_TASK[x.kind], doc: null, kind: x.kind, employee: x.no, expiry_on: x.on })),
  ].map((x) => ({ ...x, days: daysBetween(a.today, x.expiry_on) })).sort((x, y) => x.days - y.days);
  return { todo, missing, expiring };
}

const HIDDEN = "Employee (HR only)";
/** Deadline Calendar and Expiry Tracker rows. They are read from the task, so an edit or a delete changes them at once. */
export function linkedRows(a: All, role: Role) {
  const name = (no: string | null) => { const p = a.people.find((x) => x.no === no); return role === "hr" ? p?.name_en || no || "" : HIDDEN; };
  const deadlines = a.recs.filter((r) => r.due_on && r.status !== "Expired").map((r) => ({
    id: `task:${r.id}`, kind: "deadline", linked: { record: r.id, task: r.task }, title: TASK[r.task].en, title_km: TASK[r.task].km, sub: r.label, system: r.system, due: r.due_on, owner: r.responsible,
    note: "", done: !OPEN.includes(r.status), sample: !!r.sample,
  }));
  const permits = a.recs.filter((r) => (r.status === "Approved" || r.status === "Expired") && r.expiry_on && !closed(r)).map((r) => ({
    id: `task:${r.id}`, kind: "expiry", linked: { record: r.id, task: r.task }, employee_name: TASK[r.task].en, employee_no: r.label, company: true, doc_type: "approval", doc_ref: "", expiry: r.expiry_on, sample: !!r.sample,
  }));
  const docs = fileExpiries(a).map((x) => ({
    id: `file:${x.doc}:${role === "hr" ? x.employee : a.files.findIndex((f) => f.owner === x.employee && f.doc === x.doc)}`, kind: "expiry", linked: { task: x.task, employee: role === "hr" ? x.employee : null }, employee_name: name(x.employee), employee_no: role === "hr" ? x.employee || "" : "",
    doc_type: x.doc, doc_ref: "", expiry: x.expiry_on, sample: true,
  }));
  const own = a.dates.map((x, i) => ({
    id: `person:${x.kind}:${role === "hr" ? x.no : i}`, kind: "expiry", linked: { task: DATE_TASK[x.kind], employee: role === "hr" ? x.no : null }, employee_name: name(x.no), employee_no: role === "hr" ? x.no : "",
    doc_type: x.kind, doc_ref: "", expiry: x.on, sample: true,
  }));
  return [...deadlines, ...permits, ...docs, ...own];
}

/** What one role may see of a record. */
export function viewRec(r: Rec, role: Role) {
  if (role === "hr") return { ...r, people_count: r.people.length };
  return { ...r, people: [], people_count: r.people.length, notes: "", receipt_no: "", history: [], hidden: true };
}

/** Sources used by the live tasks: legal documents and official pages, with the day they were checked. */
export function sourcesUsed() {
  const laws = lawsJson as unknown as { id: string; title: string; title_km?: string; number?: string; source_url?: string; checked?: string }[];
  const ids = new Set<string>();
  for (const t of TASKS) { [t.src, ...t.steps.map((s) => s[1]), ...t.docs.map((d) => d[1]), t.no_docs?.src, t.fee?.src, t.time?.src, t.valid?.src, t.deadline?.src, ...t.laws].forEach((s) => s && ids.add(s)); }
  MENU.groups.forEach((g) => g.src && LIVE.includes(g.system) && ids.add(g.src));
  return Object.fromEntries([...ids].map((id) => {
    const s = MENU.sources[id];
    if (s) return [id, { label: s.label, url: s.url, checked: s.checked }];
    const l = laws.find((x) => x.id === id);
    return [id, l ? { label: l.title, km: l.title_km || "", number: l.number || "", url: l.source_url || "", checked: MENU.checked, law: true } : { label: id, url: "", checked: "" }];
  }));
}
export function publicMenu() {
  return {
    checked: MENU.checked, live: LIVE, systems: MENU.systems, docs: MENU.docs, statuses: STATUS, sources: sourcesUsed(),
    groups: MENU.groups.filter((g) => LIVE.includes(g.system)),
    tasks: TASKS.map((t) => ({ ...t, system: systemOf(t), steps: t.steps.map(([s, src]) => [stepText(s), src]) })),
  };
}
