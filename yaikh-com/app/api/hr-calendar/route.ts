/* /api/hr-calendar — YHR HR Calendar: the general factory calendar for everyone (Gamini 2026-12-16).
 * Mongo `hr_calendar_events` holds what HR adds; two kinds are added automatically:
 *   - public holidays from lib/hr-holidays.ts (the one list YHR uses; lunar / 2027 dates "to confirm")
 *   - training sessions from hr_training_sessions (fire-drill sessions show as fire drills)
 *
 *   GET ?from=YYYY-MM-DD&to=YYYY-MM-DD → { ok, today, types, events }   (seeds demo events on first call)
 *   POST  { type, title_en, title_km?, date, end_date?, start?, end?, place?, depts?, notes?, pinned? } → EV-YYYY-NNN
 *   PATCH { id, …same fields }   DELETE ?id=EV-…   (only HR-added events; holidays and trainings are read-only here)
 * Demo site (TEST FACTORY CO LTD): everyone can add and edit, like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { HR_HOLIDAYS } from "@/lib/hr-holidays";
import { SESSIONS, PROGRAMS } from "@/lib/hr-training";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EVENTS = "hr_calendar_events";
const TYPES = [
  { key: "announcement", en: "Announcement", km: "សេចក្តីជូនដំណឹង", zh: "公告" },
  { key: "public_holiday", en: "Public holiday", km: "ថ្ងៃឈប់សម្រាកសាធារណៈ", zh: "公共假日" },
  { key: "company_holiday", en: "Company holiday", km: "ថ្ងៃឈប់សម្រាករបស់ក្រុមហ៊ុន", zh: "公司假日" },
  { key: "fire_drill", en: "Fire drill", km: "សមយុទ្ធអគ្គិភ័យ", zh: "消防演习" },
  { key: "training", en: "Training", km: "វគ្គបណ្តុះបណ្តាល", zh: "培训" },
  { key: "factory_training", en: "Factory training", km: "ការបណ្តុះបណ្តាលក្នុងរោងចក្រ", zh: "工厂培训" },
  { key: "buyer_visit", en: "Buyer visit", km: "ការមកទស្សនារបស់អ្នកទិញ", zh: "客户来访" },
  { key: "audit", en: "Audit", km: "សវនកម្ម", zh: "审核" },
  { key: "gov_inspection", en: "Government inspection", km: "អធិការកិច្ចរដ្ឋាភិបាល", zh: "政府检查" },
  { key: "meeting", en: "Meeting", km: "កិច្ចប្រជុំ", zh: "会议" },
  { key: "payday", en: "Payday", km: "ថ្ងៃបើកប្រាក់ខែ", zh: "发薪日" },
] as const;
const TYPE_KEYS: string[] = TYPES.map((t) => t.key);
const ADDABLE = TYPE_KEYS.filter((k) => k !== "public_holiday" && k !== "training");

type Ev = {
  id: string; type: string; title_en: string; title_km: string; date: string; end_date: string | null;
  start: string | null; end: string | null; place: string; depts: string[]; notes: string; pinned: boolean;
  source: "hr" | "holiday" | "training"; ref?: string; to_confirm?: boolean; status?: string; people?: number;
  by?: string; demo?: boolean; createdAt?: Date; updatedAt?: Date;
};

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

function fields(b: Record<string, unknown>, partial: boolean): Partial<Ev> {
  const o: Partial<Ev> = {};
  if (!partial || b.type !== undefined) { const v = str(b.type, 30); if (!ADDABLE.includes(v)) throw new Error("Pick an event type."); o.type = v; }
  if (!partial || b.title_en !== undefined) { const v = str(b.title_en, 120); if (!v && !str(b.title_km, 160)) throw new Error("Give a title."); o.title_en = v; }
  if (b.title_km !== undefined) o.title_km = str(b.title_km, 160);
  if (!partial || b.date !== undefined) { const v = str(b.date, 10); if (!DAY.test(v)) throw new Error("Pick the date."); o.date = v; }
  if (b.end_date !== undefined) { const v = str(b.end_date, 10); o.end_date = DAY.test(v) ? v : null; }
  if (b.start !== undefined) { const v = str(b.start, 5); o.start = TIME.test(v) ? v : null; }
  if (b.end !== undefined) { const v = str(b.end, 5); o.end = TIME.test(v) ? v : null; }
  if (b.place !== undefined) o.place = str(b.place, 120);
  if (b.notes !== undefined) o.notes = str(b.notes, 2000);
  if (b.pinned !== undefined) o.pinned = b.pinned === true;
  if (b.depts !== undefined) o.depts = Array.isArray(b.depts) ? [...new Set(b.depts.map((d) => str(d, 40)).filter(Boolean))].slice(0, 40) : [];
  if (o.end_date && o.date && o.end_date < o.date) throw new Error("The end date is before the start.");
  if (o.start && o.end && o.end <= o.start) throw new Error("The end time must be after the start.");
  return o;
}

async function seed(db: Awaited<ReturnType<typeof getDb>>) {
  const col = db.collection<Ev>(EVENTS);
  if (await col.countDocuments()) return;
  const now = new Date();
  const e = (type: string, title_en: string, title_km: string, date: string, x: Partial<Ev> = {}): Ev => ({
    id: "", type, title_en, title_km, date, end_date: null, start: null, end: null, place: "", depts: [], notes: "", pinned: false,
    source: "hr", by: "HR", demo: true, createdAt: now, updatedAt: now, ...x,
  });
  const list: Ev[] = [
    e("announcement", "Year-end bonus and holiday schedule", "ប្រាក់រង្វាន់ចុងឆ្នាំ និងកាលវិភាគថ្ងៃឈប់សម្រាក", "2026-12-18", { pinned: true, notes: "Year-end bonus is paid with the December salary on 10 January. The factory closes on 31 December and 1 January." }),
    e("meeting", "Shop stewards meeting", "កិច្ចប្រជុំជាមួយតំណាងបុគ្គលិក", "2026-12-21", { start: "14:00", end: "15:00", place: "Meeting room 2" }),
    e("company_holiday", "Year-end day off", "ថ្ងៃឈប់សម្រាកចុងឆ្នាំ", "2026-12-31", { notes: "Paid day off for everyone." }),
    e("meeting", "Monthly line leaders meeting", "កិច្ចប្រជុំប្រចាំខែរបស់ប្រធានខ្សែ", "2027-01-05", { start: "16:00", end: "17:00", place: "Meeting room 1", depts: ["Sewing", "Finishing", "Cutting", "QC"] }),
    e("buyer_visit", "Buyer visit — Northwind Apparel (fake buyer)", "ការមកទស្សនារបស់អ្នកទិញ — Northwind Apparel", "2027-01-19", { start: "09:00", end: "15:00", place: "Showroom, sewing floor, warehouse", depts: ["Merchandising", "QC", "Sewing", "Management"], notes: "Spring 2027 order review and line walk. Clean the lines the day before." }),
    e("factory_training", "New sewing machine operation", "ការប្រើប្រាស់ម៉ាស៊ីនដេរថ្មី", "2027-01-26", { start: "13:00", end: "16:00", place: "Sewing floor, Line-1", depts: ["Sewing", "Maintenance"] }),
    e("audit", "Social compliance audit (third party)", "សវនកម្មអនុលោមភាពសង្គម (ភាគីទីបី)", "2027-01-27", { end_date: "2027-01-28", start: "08:00", end: "17:00", place: "Whole factory", depts: ["HR", "Compliance", "Management"], notes: "Auditors interview workers and check time records, payroll and the dormitory." }),
    e("meeting", "Monthly line leaders meeting", "កិច្ចប្រជុំប្រចាំខែរបស់ប្រធានខ្សែ", "2027-02-02", { start: "16:00", end: "17:00", place: "Meeting room 1", depts: ["Sewing", "Finishing", "Cutting", "QC"] }),
    e("company_holiday", "Chinese New Year", "បុណ្យចូលឆ្នាំចិន", "2027-02-06", { end_date: "2027-02-08", notes: "Factory closed. Production restarts 9 February." }),
    e("meeting", "Khmer New Year planning committee", "គណៈកម្មការរៀបចំបុណ្យចូលឆ្នាំខ្មែរ", "2027-02-17", { start: "15:00", end: "16:00", place: "Meeting room 2", depts: ["HR", "Admin", "Management"] }),
    e("gov_inspection", "Labour inspection — Ministry of Labour", "អធិការកិច្ចការងារ — ក្រសួងការងារ", "2027-02-23", { start: "09:00", end: "12:00", place: "HR office", depts: ["HR", "Compliance"], notes: "Bring contracts, NSSF cards and the OT register." }),
    e("announcement", "Khmer New Year preparations — travel plan and leave requests", "ការរៀបចំបុណ្យចូលឆ្នាំខ្មែរ — ផែនការធ្វើដំណើរ និងសំណើច្បាប់", "2027-02-24", { pinned: true, notes: "Send leave requests for Khmer New Year (14–16 April) by 15 March. Company buses to Prey Veng, Takeo and Kampong Cham — sign up at HR." }),
  ];
  for (const m of ["2026-12", "2027-01", "2027-02"]) {
    list.push(e("payday", "Salary payday", "ថ្ងៃបើកប្រាក់ខែ", `${m}-10`, { start: "15:00", notes: "Previous month's salary." }));
    list.push(e("payday", "Advance payday (half month)", "ថ្ងៃបើកប្រាក់ខែពាក់កណ្តាលខែ", `${m}-25`, { start: "15:00" }));
  }
  list.sort((a, b) => a.date.localeCompare(b.date));
  const seq: Record<string, number> = {};
  list.forEach((x) => { const y = x.date.slice(0, 4); seq[y] = (seq[y] || 0) + 1; x.id = `EV-${y}-${String(seq[y]).padStart(3, "0")}`; });
  await col.insertMany(list);
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const today = todayPP();
    const from = DAY.test(sp.get("from") || "") ? String(sp.get("from")) : shift(today, -120);
    const to = DAY.test(sp.get("to") || "") ? String(sp.get("to")) : shift(today, 240);
    const db = await getDb();
    await seed(db);
    const stored = await db.collection<Ev>(EVENTS).find({ date: { $lte: to }, $or: [{ date: { $gte: from } }, { end_date: { $gte: from } }] }, { projection: { _id: 0, createdAt: 0 } }).toArray();
    const holidays: Ev[] = HR_HOLIDAYS.filter((h) => h.date >= from && h.date <= to).map((h) => ({
      id: `PH-${h.date}`, type: "public_holiday", title_en: h.en, title_km: h.km, date: h.date, end_date: null, start: null, end: null,
      place: "", depts: [], notes: h.to_confirm ? "Date to confirm when the government issues the official calendar." : "", pinned: false, source: "holiday", to_confirm: h.to_confirm,
    }));
    const programs = new Map((await db.collection(PROGRAMS).find({}, { projection: { _id: 0, key: 1, en: 1, km: 1 } }).toArray()).map((p) => [String(p.key), p]));
    const sessions = await db.collection(SESSIONS).find({ date: { $gte: from, $lte: to }, status: { $ne: "cancelled" } }, { projection: { _id: 0, no: 1, program: 1, date: 1, start: 1, end: 1, place: 1, trainer: 1, status: 1, "attendees.section": 1 } }).toArray();
    const trainings: Ev[] = sessions.map((s) => {
      const p = programs.get(String(s.program));
      const depts = [...new Set((s.attendees || []).map((a: { section?: string }) => a.section || "Other"))] as string[];
      return {
        id: `TR-${s.no}`, type: s.program === "fire_drill" ? "fire_drill" : "training", title_en: String(p?.en || s.program), title_km: String(p?.km || ""),
        date: String(s.date), end_date: null, start: s.start || null, end: s.end || null, place: String(s.place || ""), depts: depts.length > 8 ? [] : depts,
        notes: `Trainer: ${s.trainer || "—"}`, pinned: false, source: "training", ref: String(s.no), status: String(s.status), people: (s.attendees || []).length,
      };
    });
    const events = [...stored, ...holidays, ...trainings].sort((a, b) => a.date.localeCompare(b.date) || String(a.start || "").localeCompare(String(b.start || "")));
    return NextResponse.json({ ok: true, today, from, to, types: TYPES, events });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    let f: Partial<Ev>;
    try { f = fields(b, false); } catch (e) { return bad((e as Error).message); }
    const db = await getDb();
    const col = db.collection<Ev>(EVENTS);
    const y = String(f.date).slice(0, 4);
    const last = await col.find({ id: new RegExp(`^EV-${y}-`) }).sort({ id: -1 }).limit(1).toArray();
    const id = `EV-${y}-${String(last.length ? Number(String(last[0].id).split("-")[2]) + 1 : 1).padStart(3, "0")}`;
    const now = new Date();
    const ev: Ev = {
      id, type: "", title_en: "", title_km: "", date: "", end_date: null, start: null, end: null, place: "", depts: [], notes: "", pinned: false,
      ...f, source: "hr", by: str(b.by, 60) || "HR", demo: true, createdAt: now, updatedAt: now,
    } as Ev;
    await col.insertOne({ ...ev });
    return NextResponse.json({ ok: true, event: ev });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const id = str(b.id, 20);
    if (!/^EV-\d{4}-\d{3,4}$/.test(id)) return bad("Holidays and trainings are changed in their own pages.");
    let f: Partial<Ev>;
    try { f = fields(b, true); } catch (e) { return bad((e as Error).message); }
    if (!Object.keys(f).length) return bad("Nothing to change.");
    const r = await (await getDb()).collection<Ev>(EVENTS).updateOne({ id }, { $set: { ...f, updatedAt: new Date() } });
    if (!r.matchedCount) return bad("Not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request) {
  try {
    const id = str(new URL(req.url).searchParams.get("id"), 20);
    if (!/^EV-\d{4}-\d{3,4}$/.test(id)) return bad("Only events HR added can be deleted.");
    const r = await (await getDb()).collection<Ev>(EVENTS).deleteOne({ id });
    if (!r.deletedCount) return bad("Not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
