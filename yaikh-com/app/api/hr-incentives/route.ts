/* /api/hr-incentives — YHR Incentive (production earned-hours incentive + indirect special allowances).
 *
 *   GET ?rates=1                 → { ok, rates, labels }            (HR Settings → Pay & benefits)
 *   PUT { rates, by }            → save the rates
 *   GET ?payroll=YYYY-MM         → { ok, ym, items: [{ employee_no, line_usd, special_usd, incentive_usd, entries }] }
 *                                  released + paid entries whose pay month is ym (line week = month of its Saturday,
 *                                  special entry = month of its date). Payroll adds incentive_usd as the "Incentive" line.
 *   GET ?kind=special[&from=&to=] → { ok, items } driver / maintenance / waste entries (default: last 5 weeks)
 *   POST { action: "load", week: "YYYY-MM-DD" (Monday), people: [{ no, name, dept, sub, team }] }
 *        → { ok, week, items } one line doc per person (made with DEMO earned hours when missing)
 *   POST { action: "release" | "pay", ids: [], by } → pending → released → paid (who / when / amount kept)
 *   POST { action: "add", kind: "driver"|"maintenance"|"waste", employee_no, name, date, …, by } → new entry (pending)
 *       driver: { route, km, passenger: staff|VIP|customer|goods } · maintenance: { hours, when: holiday|offpeak, meal, reason }
 *       waste: { task, tasks, hazardous }
 * Mongo hr_incentives (kind "line" | "driver" | "maintenance" | "waste") and hr_incentive_rates.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import {
  INCENTIVES, INCENTIVE_RATES, DAYS, DEFAULT_RATES, RATE_LABELS, type Rates, type Kind,
  lineRate, driverAmount, maintenanceAmount, wasteAmount, mondayOf, addDays, payMonthOfWeek, demoEarned, hash, r2,
} from "@/lib/hr-incentives";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // Phnom Penh
type Doc = Record<string, unknown> & { id: string; kind: Kind; status: string; amount: number };

async function rates(): Promise<Rates> {
  const db = await getDb();
  const r = await db.collection(INCENTIVE_RATES).findOne({ _id: "rates" as never }, { projection: { _id: 0 } });
  return { ...DEFAULT_RATES, ...(r || {}), line: { ...DEFAULT_RATES.line, ...((r?.line as object) || {}) } } as Rates;
}

/* DEMO status by week age: weeks ended > 9 days ago are paid, last week mixed released / pending, this week pending. */
function demoStatus(no: string, week: string, now: string) {
  const sat = addDays(week, 5);
  if (sat >= now) return { status: "pending" };
  const by = "HR (demo)";
  if (addDays(sat, 9) < now) return { status: "paid", released_by: by, released_at: `${addDays(sat, 2)}T09:00:00+07:00`, paid_by: "Accounting (demo)", paid_at: `${addDays(sat, 6)}T10:00:00+07:00` };
  return hash(no + week) % 3 === 0 ? { status: "pending" } : { status: "released", released_by: by, released_at: `${addDays(sat, 2)}T09:00:00+07:00` };
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const col = db.collection<Doc>(INCENTIVES);
    if (sp.get("rates")) return NextResponse.json({ ok: true, rates: await rates(), labels: RATE_LABELS });

    const ym = sp.get("payroll") || "";
    if (ym) {
      if (!YM.test(ym)) return bad("Pick a month.");
      const prev = `${ym}-01`;
      const docs = await col.find({ status: { $in: ["released", "paid"] }, $or: [
        { kind: "line", week: { $gte: addDays(prev, -6), $lte: `${ym}-31` } },
        { kind: { $in: ["driver", "maintenance", "waste"] }, date: { $gte: prev, $lte: `${ym}-31` } },
      ] }, { projection: { _id: 0, employee_no: 1, kind: 1, week: 1, date: 1, amount: 1 } }).toArray();
      // nobody earns before they start: drop entries dated before the person's hire date (week = its Saturday)
      const hires = new Map((await db.collection("workforce_master").find({ no: { $in: [...new Set(docs.map((d) => String(d.employee_no)))] } }, { projection: { _id: 0, no: 1, hire_date: 1 } }).toArray()).map((w) => [String(w.no), String(w.hire_date || "")]));
      const m = new Map<string, { employee_no: string; line_usd: number; special_usd: number; incentive_usd: number; entries: number }>();
      for (const d of docs) {
        const month = d.kind === "line" ? payMonthOfWeek(String(d.week)) : String(d.date).slice(0, 7);
        if (month !== ym) continue;
        const hire = hires.get(String(d.employee_no));
        if (hire && hire > (d.kind === "line" ? addDays(String(d.week), 5) : String(d.date))) continue;
        const k = String(d.employee_no);
        const x = m.get(k) || { employee_no: k, line_usd: 0, special_usd: 0, incentive_usd: 0, entries: 0 };
        if (d.kind === "line") x.line_usd = r2(x.line_usd + d.amount); else x.special_usd = r2(x.special_usd + d.amount);
        x.incentive_usd = r2(x.line_usd + x.special_usd);
        x.entries++;
        m.set(k, x);
      }
      return NextResponse.json({ ok: true, ym, key: "incentive", items: [...m.values()] });
    }

    if (sp.get("kind") === "special") {
      await seedSpecial();
      const to = DATE.test(sp.get("to") || "") ? sp.get("to")! : today();
      const from = DATE.test(sp.get("from") || "") ? sp.get("from")! : addDays(mondayOf(to), -28);
      const items = await col.find({ kind: { $in: ["driver", "maintenance", "waste"] }, date: { $gte: from, $lte: to } }, { projection: { _id: 0 } }).sort({ date: -1, id: -1 }).limit(2000).toArray();
      return NextResponse.json({ ok: true, from, to, items });
    }
    return bad("Ask for ?rates=1, ?payroll=YYYY-MM or ?kind=special.");
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const r = b?.rates;
    if (!r || typeof r !== "object") return bad("Send the rates.");
    const num = (v: unknown, max = 1000) => Math.max(0, Math.min(max, Number(v) || 0));
    const overrides: Record<string, number> = {};
    Object.entries(r.line?.overrides || {}).slice(0, 200).forEach(([k, v]) => { const key = str(k, 80); if (key) overrides[key] = num(v, 10); });
    const clean: Rates = {
      line: { default: num(r.line?.default, 10), overrides },
      driver: { long_km: num(r.driver?.long_km, 2000), long_flat: num(r.driver?.long_flat), per_km_over: num(r.driver?.per_km_over, 10), vip: num(r.driver?.vip), customer: num(r.driver?.customer) },
      maintenance: { holiday_hour: num(r.maintenance?.holiday_hour, 100), offpeak_hour: num(r.maintenance?.offpeak_hour, 100), meal: num(r.maintenance?.meal, 100) },
      waste: { per_task: num(r.waste?.per_task, 100), hazardous_extra: num(r.waste?.hazardous_extra, 100) },
    };
    const db = await getDb();
    await db.collection(INCENTIVE_RATES).updateOne({ _id: "rates" as never }, { $set: { ...clean, by: str(b.by, 60) || "HR", updatedAt: new Date().toISOString() } }, { upsert: true });
    return NextResponse.json({ ok: true, rates: clean });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const db = await getDb();
    const col = db.collection<Doc>(INCENTIVES);
    const by = str(b.by, 60) || "HR";
    const now = today();

    if (b.action === "load") {
      const week = str(b.week, 10);
      if (!DATE.test(week) || mondayOf(week) !== week) return bad("week must be a Monday (YYYY-MM-DD).");
      if (week > now) return bad("That week has not started.");
      const people = (Array.isArray(b.people) ? b.people : []).slice(0, 3000)
        .map((p: Record<string, unknown>) => ({ no: str(p.no, 20), name: str(p.name, 80), dept: str(p.dept, 40), sub: str(p.sub, 40), team: str(p.team, 30) }))
        .filter((p: { no: string }) => p.no);
      if (!people.length) return NextResponse.json({ ok: true, week, items: [] });
      const R = await rates();
      const have = new Map((await col.find({ kind: "line", week, employee_no: { $in: people.map((p: { no: string }) => p.no) } }, { projection: { _id: 0 } }).toArray()).map((d) => [String(d.employee_no), d]));
      const hireOf = new Map((await db.collection("workforce_master").find({ no: { $in: people.map((p: { no: string }) => p.no) } }, { projection: { _id: 0, no: 1, hire_date: 1 } }).toArray()).map((w) => [String(w.no), String(w.hire_date || "")]));
      const ops: object[] = [];
      for (const p of people) {
        const hire = hireOf.get(p.no) || "";
        const rate = lineRate(R, p.dept, p.team, p.sub);
        const d = have.get(p.no);
        if (d && d.status !== "pending") continue;
        // pending: keep hours already entered, fill the demo days that have passed, and use today's rate
        const days: Record<string, number | null> = {};
        DAYS.forEach((k, i) => {
          const day = addDays(week, i);
          const old = (d?.days as Record<string, number | null> | undefined)?.[k];
          days[k] = old ?? (d && !d.demo ? null : hire && day < hire ? 0 : demoEarned(p.no, day, now)); // no demo hours before the start date
        });
        const hours = r2(Object.values(days).reduce((s: number, v) => s + (Number(v) || 0), 0));
        const set = { kind: "line", id: `L-${week}-${p.no}`, employee_no: p.no, name: p.name, dept: p.dept, sub: p.sub, team: p.team, week, days, hours, rate, amount: r2(hours * rate), updatedAt: new Date().toISOString() };
        if (d) ops.push({ updateOne: { filter: { id: set.id }, update: { $set: set } } });
        else ops.push({ insertOne: { document: { ...set, ...demoStatus(p.no, week, now), amount: set.amount, demo: true, history: [] } } });
      }
      if (ops.length) await col.bulkWrite(ops as never, { ordered: false });
      const items = await col.find({ kind: "line", week, employee_no: { $in: people.map((p: { no: string }) => p.no) } }, { projection: { _id: 0 } }).toArray();
      return NextResponse.json({ ok: true, week, rateDefault: R.line.default, items });
    }

    if (b.action === "release" || b.action === "pay") {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => str(x, 60)).filter(Boolean).slice(0, 3000);
      if (!ids.length) return bad("Pick at least one.");
      const from = b.action === "release" ? "pending" : "released";
      const at = new Date().toISOString();
      const docs = await col.find({ id: { $in: ids }, status: from }, { projection: { _id: 0, id: 1, amount: 1 } }).toArray();
      if (!docs.length) return bad(b.action === "release" ? "Nothing pending in that selection." : "Nothing released in that selection.");
      await col.bulkWrite(docs.map((d) => ({ updateOne: { filter: { id: d.id, status: from }, update: {
        $set: b.action === "release" ? { status: "released", released_by: by, released_at: at } : { status: "paid", paid_by: by, paid_at: at },
        $push: { history: { step: b.action === "release" ? "released" : "paid", by, at, amount: d.amount, batch: docs.length > 1 ? docs.length : undefined } },
      } } })) as never);
      return NextResponse.json({ ok: true, count: docs.length, amount: r2(docs.reduce((s, d) => s + Number(d.amount || 0), 0)) });
    }

    if (b.action === "add") {
      const kind = str(b.kind, 20) as Kind;
      if (!["driver", "maintenance", "waste"].includes(kind)) return bad("Driver, maintenance or waste?");
      const date = str(b.date, 10), no = str(b.employee_no, 20), name = str(b.name, 80);
      if (!DATE.test(date) || !no) return bad("Who and which date?");
      const doc = await special(kind, { no, name, date, ...b }, await rates(), "pending", by);
      if ("error" in doc) return bad(String(doc.error));
      await col.insertOne(doc as never);
      const { _id, ...out } = doc as Record<string, unknown>;
      void _id;
      return NextResponse.json({ ok: true, item: out });
    }
    return bad("Unknown action.");
  } catch (e) {
    return fail(e);
  }
}

async function special(kind: Kind, x: Record<string, unknown>, R: Rates, status: string, by: string, extra: object = {}) {
  const base = { kind, id: `S-${String(x.date).replace(/-/g, "")}-${String(x.no).slice(-4)}-${hash(JSON.stringify(x) + Date.now()).toString(36).slice(0, 5)}`, employee_no: x.no, name: x.name, date: x.date, approver: by, status, history: [], createdAt: new Date().toISOString(), ...extra };
  if (kind === "driver") {
    const km = Math.max(0, Math.min(3000, Number(x.km) || 0));
    const passenger = ["VIP", "customer", "goods"].includes(String(x.passenger)) ? String(x.passenger) : "staff";
    const route = str(x.route, 120);
    if (!route) return { error: "Give the route." };
    return { ...base, route, km, passenger, amount: driverAmount(R, { km, passenger: passenger as never }) };
  }
  if (kind === "maintenance") {
    const hours = Math.max(0, Math.min(24, Number(x.hours) || 0));
    const when = x.when === "holiday" ? "holiday" : "offpeak";
    if (!hours) return { error: "How many hours?" };
    return { ...base, hours, when, meal: x.meal !== false, reason: str(x.reason, 160), amount: maintenanceAmount(R, { hours, when, meal: x.meal !== false }) };
  }
  const tasks = Math.max(1, Math.min(20, Number(x.tasks) || 1));
  return { ...base, task: str(x.task, 160) || "Waste handling", tasks, hazardous: x.hazardous === true, amount: wasteAmount(R, { tasks, hazardous: x.hazardous === true }) };
}

/* DEMO special allowances for the last 4 weeks (once): ~10 driver trips, maintenance holiday / off-peak work,
 * cleaners' waste handling — fake people only, statuses mixed by age. */
async function seedSpecial() {
  const db = await getDb();
  const col = db.collection(INCENTIVES);
  if (await col.countDocuments({ kind: { $in: ["driver", "maintenance", "waste"] } }, { limit: 1 })) return;
  const wf = await db.collection("workforce_master").find({ status: "active", position: { $regex: /driver|mechanic|electrician|cleaner/i } }, { projection: { _id: 0, no: 1, name_en: 1, position: 1 } }).toArray();
  const drivers = wf.filter((p) => /driver/i.test(p.position)), fixers = wf.filter((p) => /mechanic|electrician/i.test(p.position) && !/manager|supervisor/i.test(p.position)), cleaners = wf.filter((p) => /cleaner/i.test(p.position));
  const R = await rates();
  const now = today();
  const start = addDays(mondayOf(now), -28);
  const stat = (date: string, i: number) => {
    if (addDays(date, 14) < now) return { s: "paid", extra: { released_by: "HR (demo)", released_at: `${addDays(date, 2)}T09:00:00+07:00`, paid_by: "Accounting (demo)", paid_at: `${addDays(date, 9)}T10:00:00+07:00` } };
    if (addDays(date, 4) < now && i % 2 === 0) return { s: "released", extra: { released_by: "HR (demo)", released_at: `${addDays(date, 2)}T09:00:00+07:00` } };
    return { s: "pending", extra: {} };
  };
  const docs: object[] = [];
  const trips = [
    ["Factory → Phnom Penh airport (buyer visit)", 38, "customer"], ["Factory → Sihanoukville port (export docs)", 236, "goods"], ["Factory → Phnom Penh hotel (VIP auditor)", 42, "VIP"],
    ["Factory → Kampong Speu fabric mill", 96, "staff"], ["Airport → factory (brand QA team)", 40, "customer"], ["Factory → Bavet border (samples)", 168, "goods"],
    ["Factory → Siem Reap (owner, 2 days)", 318, "VIP"], ["Factory → Ministry of Labour (documents)", 30, "staff"], ["Factory → Takhmao (customer showroom)", 54, "customer"],
    ["Factory → Kampot accessories supplier", 152, "staff"], ["Hotel → factory (VIP buyer)", 44, "VIP"],
  ] as const;
  for (let i = 0; i < trips.length && drivers.length; i++) {
    const p = drivers[i % drivers.length], date = addDays(start, 2 + i * 3);
    if (date > now) break;
    const st = stat(date, i);
    docs.push(await special("driver", { no: p.no, name: p.name_en, date, route: trips[i][0], km: trips[i][1], passenger: trips[i][2] }, R, st.s, "Admin Supervisor (demo)", { ...st.extra, demo: true }));
  }
  const works = [["holiday", 6, "Boiler service on the public holiday"], ["offpeak", 3, "Rewire Sewing Line 12 after shift"], ["offpeak", 4, "Compressor repair at night"], ["holiday", 8, "Generator check, Sunday"], ["offpeak", 2.5, "Replace lights, Cutting"], ["holiday", 5, "Steam iron line overhaul"], ["offpeak", 3, "Emergency pump repair"], ["offpeak", 4, "Install new sewing machines, Line 21"]] as const;
  for (let i = 0; i < works.length && fixers.length; i++) {
    const p = fixers[(i * 3) % fixers.length], date = addDays(start, 1 + i * 3);
    if (date > now) break;
    const st = stat(date, i);
    docs.push(await special("maintenance", { no: p.no, name: p.name_en, date, hours: works[i][1], when: works[i][0], meal: true, reason: works[i][2] }, R, st.s, "Maintenance Supervisor (demo)", { ...st.extra, demo: true }));
  }
  const tasks = [["Fabric waste to the collection point", 2, false], ["Clean chemical drums area", 1, true], ["Canteen food waste", 1, false], ["Oil rags from maintenance (hazardous)", 1, true], ["Carton and plastic waste, Packing", 2, false]] as const;
  for (let w = 0; w < 4; w++) for (let i = 0; i < cleaners.length; i++) {
    const t = tasks[(w + i) % tasks.length], date = addDays(start, w * 7 + 1 + i);
    if (date > now) continue;
    const st = stat(date, w + i);
    docs.push(await special("waste", { no: cleaners[i].no, name: cleaners[i].name_en, date, task: t[0], tasks: t[1], hazardous: t[2] }, R, st.s, "Admin Supervisor (demo)", { ...st.extra, demo: true }));
  }
  if (docs.length) await col.insertMany(docs as never);
}
