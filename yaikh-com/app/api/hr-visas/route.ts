/* /api/hr-visas — YHR Visa and Work Permit (demo: TEST FACTORY CO LTD, open like the other YHR demo APIs).
 *
 *   Names follow mac.tl: permit status none|applied|approved|issued|renewing|cancelled, visa types EB/EG/ER/ES/E/K/T/other, batches PB-YYYY-NN.
 *   GET → { ok, today, settings, items, batches, headcount: { cambodian, foreign }, quota, sources, nationalities, quotaCats }
 *         items: each foreigner with `visa` (current: type, from, to, months, days_left, submit_by, state),
 *         `permit` (this year's card + next year's renewal), passport `holder` (from open batches), `alerts`.
 *   POST { action: "renew",  employee_no, months, from? }      → add the next visa extension (renewal done)
 *   POST { action: "submit", employee_no, batch? }             → renewal submitted to immigration today
 *   POST { action: "permit", employee_no, year }               → employment card renewal applied for `year`
 *   POST { action: "batch",  collect_date, submit_date, employee_nos[], note? } → PB-YYYY-NNN
 *   PATCH { batch, employee_no, step: "collected"|"handed"|"returned", value: boolean }
 *   PATCH { settings: { submit_days_before } }
 *
 * The FWCMS agent reads foreigners + work permits from GET (items[].workPermits, items[].permit).
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import {
  FOREIGNERS, BATCHES, SETTINGS, NATIONALITY, QUOTA_CATS, QUOTA_SOURCES, VISA_FEE, PERMIT_FEE,
  ensureVisaSeed, alignVisaNames, PERMIT_STATUSES, VISA_TYPES, addDays, addMonths, daysBetween, holderOf, type Foreigner, type Visa,
} from "@/lib/hr-visas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
type Batch = { no: string; collect_date: string; submit_date: string; status: string; note?: string; people: { employee_no: string; collected: boolean; handed: boolean; returned: boolean }[] };
type Settings = { submit_days_before: number; quota: Record<string, unknown>[] };

const batchStatus = (b: Batch) =>
  b.people.every((p) => p.returned) ? "returned" : b.people.some((p) => p.handed) ? "with immigration" : b.people.some((p) => p.collected) ? "collecting" : "planned";

export async function GET() {
  try {
    const db = await getDb();
    const today = todayPP();
    await ensureVisaSeed(db, today);
    await alignVisaNames(db);
    const settings = ((await db.collection(SETTINGS).findOne({ _id: "settings" as unknown as never }, { projection: { _id: 0 } })) || { submit_days_before: 21, quota: [] }) as unknown as Settings;
    const before = Number(settings.submit_days_before) || 21;
    const docs = (await db.collection(FOREIGNERS).find({}, { projection: { _id: 0 } }).sort({ join_date: 1 }).toArray()) as unknown as Foreigner[];
    const batches = (await db.collection(BATCHES).find({}, { projection: { _id: 0 } }).sort({ submit_date: -1 }).toArray()) as unknown as Batch[];
    const year = Number(today.slice(0, 4));
    const openHolder = new Map<string, { holder: string; batch: string }>();
    for (const b of [...batches].reverse()) for (const p of b.people) if (!p.returned && (p.collected || p.handed)) openHolder.set(p.employee_no, { holder: holderOf(p), batch: b.no });
    const inBatch = new Map<string, string>();
    for (const b of batches) if (batchStatus(b) !== "returned") for (const p of b.people) if (!inBatch.has(p.employee_no)) inBatch.set(p.employee_no, b.no);

    const items = docs.map((f) => {
      const cur = f.visas[f.visas.length - 1];
      const left = daysBetween(today, cur.to);
      const submit_by = addDays(cur.to, -before);
      const submitted = f.renewal?.status === "submitted";
      const state = left < 0 ? "expired" : submitted ? "submitted" : left <= 30 ? "expiring" : "valid";
      const thisYear = f.workPermits.find((w) => w.year === year);
      const nextYear = f.workPermits.find((w) => w.year === year + 1);
      const permitState = !thisYear || thisYear.status === "none" || thisYear.status === "cancelled" ? "missing" : thisYear.status === "applied" || thisYear.status === "approved" ? "applied" : daysBetween(today, thisYear.to) < 0 ? "expired" : daysBetween(today, thisYear.to) <= 30 ? "expiring" : "valid";
      const ppLeft = daysBetween(today, f.passport.expiry);
      const h = openHolder.get(f.employee_no);
      const alerts: { level: "red" | "amber"; text: string }[] = [];
      if (left < 0) alerts.push({ level: "red", text: `Visa expired ${-left} days ago` });
      else if (left <= 30 && !submitted) alerts.push({ level: "red", text: `Visa ends in ${left} days — not submitted (submit by ${submit_by})` });
      if (ppLeft <= 183) alerts.push({ level: ppLeft <= 60 ? "red" : "amber", text: `Passport expires ${f.passport.expiry} (${ppLeft} days) — renew at the embassy before the next visa` });
      if (permitState === "missing" || permitState === "expired") alerts.push({ level: "red", text: `No valid ${year} work permit` });
      else if (permitState === "applied") alerts.push({ level: "amber", text: `${year} work permit applied ${thisYear?.applied_on || ""} — card not issued yet` });
      if (!nextYear && daysBetween(today, `${year}-12-31`) <= 31) alerts.push({ level: "amber", text: `${year + 1} work permit renewal not applied yet` });
      return {
        ...f,
        nationality_name: NATIONALITY[f.nationality]?.en || f.nationality,
        flag: NATIONALITY[f.nationality]?.flag || "",
        extensions: f.visas.length - 1,
        visa: { type: cur.type, label: cur.label, from: cur.from, to: cur.to, months: cur.months, days_left: left, submit_by, state },
        permit: { this_year: thisYear || null, next_year: nextYear || null, state: permitState },
        passport: { ...f.passport, days_left: ppLeft, holder: h?.holder || (submitted ? "Immigration agent" : "Employee"), batch: h?.batch || inBatch.get(f.employee_no) || null },
        alerts,
      };
    });

    const wf = db.collection("workforce_master");
    const active = await wf.find({ status: "active" }, { projection: { _id: 0, nationality: 1 } }).toArray();
    const cambodian = active.filter((p) => !p.nationality || p.nationality === "KH").length;
    const foreign = active.length - cambodian;
    const cap = Math.floor(cambodian * 0.1);
    const used = { office: 0, skilled: 0, unskilled: 0 } as Record<string, number>;
    items.forEach((f) => { used[f.quota_cat] = (used[f.quota_cat] || 0) + 1; });
    const capBy = Object.fromEntries(Object.entries(QUOTA_CATS).map(([k, v]) => [k, Math.floor((cambodian * v.pct) / 100)]));
    return NextResponse.json({
      ok: true, today, settings: { ...settings, submit_days_before: before },
      items, batches: batches.map((b) => ({ ...b, status: batchStatus(b) })),
      headcount: { cambodian, foreign, total: active.length },
      quota: { cap, capBy, used, usedTotal: items.length, rule: "Foreign staff ≤ 10% of Cambodian staff (office 3% · skilled 6% · unskilled 1%), Prakas 196 MLVT (2014). Extra quota needs a justified request. Yearly request window: 1 Sep – 30 Nov for the next year." },
      sources: QUOTA_SOURCES, permitStatuses: PERMIT_STATUSES, visaTypes: VISA_TYPES, nationalities: NATIONALITY, quotaCats: QUOTA_CATS, fees: { visa: VISA_FEE, permit: PERMIT_FEE, note: "Demo figures — confirm current immigration fees." },
    });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    const today = todayPP();
    const col = db.collection(FOREIGNERS);
    const action = String(b.action || "");
    if (action === "batch") {
      const nos = Array.isArray(b.employee_nos) ? b.employee_nos.map(String).filter((n) => EMP.test(n)).slice(0, 60) : [];
      const collect_date = String(b.collect_date || ""), submit_date = String(b.submit_date || "");
      if (!nos.length || !DAY.test(collect_date) || !DAY.test(submit_date)) return bad("Pick people, a collection date and a submission date.");
      const yr = submit_date.slice(0, 4);
      const nums = (await db.collection(BATCHES).find({ no: { $regex: `^PB-${yr}-` } }, { projection: { no: 1 } }).toArray()).map((x) => Number(String(x.no).split("-")[2]) || 0);
      const no = `PB-${yr}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(2, "0")}`;
      await db.collection(BATCHES).insertOne({
        no, collect_date, submit_date, note: String(b.note || "").slice(0, 300), demo: true, createdAt: new Date(),
        people: nos.map((employee_no) => ({ employee_no, collected: false, handed: false, returned: false })),
      });
      return NextResponse.json({ ok: true, no });
    }
    const employee_no = String(b.employee_no || "");
    if (!EMP.test(employee_no)) return bad("Unknown person.");
    const f = (await col.findOne({ employee_no })) as unknown as Foreigner | null;
    if (!f) return bad("Not on the foreigners list.", 404);
    if (action === "renew") {
      const months = Number(b.months);
      if (![1, 3, 6, 12].includes(months)) return bad("Months must be 1, 3, 6 or 12.");
      const cur = f.visas[f.visas.length - 1];
      const from = DAY.test(String(b.from || "")) ? String(b.from) : addDays(cur.to, 1);
      const v: Visa = { n: f.visas.length + 1, type: "EB", label: `EB extension ${f.visas.length}`, from, to: addDays(addMonths(from, months), -1), months, fee: VISA_FEE[months] };
      await col.updateOne({ employee_no }, { $push: { visas: v } as never, $set: { renewal: { status: "none" }, updatedAt: new Date() } });
      return NextResponse.json({ ok: true, visa: v });
    }
    if (action === "submit") {
      await col.updateOne({ employee_no }, { $set: { renewal: { status: "submitted", submitted_on: today, batch: String(b.batch || "") || undefined }, updatedAt: new Date() } });
      return NextResponse.json({ ok: true });
    }
    if (action === "permit") {
      const year = Number(b.year);
      if (!year || year < 2020 || year > 2100) return bad("Bad year.");
      if (f.workPermits.some((w) => w.year === year)) return bad("Already on file for that year.", 409);
      await col.updateOne({ employee_no }, { $push: { workPermits: { year, card_no: "", from: `${year}-01-01`, to: `${year}-12-31`, status: "applied", fee: PERMIT_FEE, applied_on: today } } as never, $set: { updatedAt: new Date() } });
      return NextResponse.json({ ok: true });
    }
    return bad("Unknown action.");
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    if (b.settings && typeof b.settings === "object") {
      const d = Number((b.settings as Record<string, unknown>).submit_days_before);
      if (!(d >= 7 && d <= 60)) return bad("Submit 7–60 days before expiry.");
      await db.collection(SETTINGS).updateOne({ _id: "settings" as unknown as never }, { $set: { submit_days_before: d } }, { upsert: true });
      return NextResponse.json({ ok: true });
    }
    const batch = String(b.batch || ""), employee_no = String(b.employee_no || ""), step = String(b.step || "");
    if (!/^PB-\d{4}-\d{2,3}$/.test(batch) || !EMP.test(employee_no) || !["collected", "handed", "returned"].includes(step) || typeof b.value !== "boolean") return bad("Bad request.");
    const set: Record<string, boolean> = { [`people.$.${step}`]: b.value };
    if (b.value && step === "handed") set["people.$.collected"] = true;
    if (b.value && step === "returned") { set["people.$.collected"] = true; set["people.$.handed"] = true; }
    const r = await db.collection(BATCHES).updateOne({ no: batch, "people.employee_no": employee_no }, { $set: set });
    if (b.value && step === "handed") await db.collection(FOREIGNERS).updateOne({ employee_no, "renewal.status": { $ne: "submitted" } }, { $set: { renewal: { status: "submitted", submitted_on: todayPP(), batch } } });
    return NextResponse.json({ ok: r.matchedCount === 1 });
  } catch (e) {
    return fail(e);
  }
}
