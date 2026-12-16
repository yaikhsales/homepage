/* /api/hr-pay-profiles — HR Settings → Pay & benefits (one profile per job title).
 *
 *   GET                 → { ok, items: PayProfile+title names, allowances, lawNotes, sources, lastChecked }
 *                         (every active job title has a profile; defaults are made on first use)
 *   GET ?title=key      → { ok, item }          (e.g. onboarding Contract tab prefill;
 *                                                item.group = "direct" | "indirect" from the department = induction worker type default)
 *   PUT { key, ...PayProfile fields } → save the title's profile
 *   POST { action: "reset", key }     → back to the demo default
 *
 * Mongo `hr_pay_profiles`. Personal changes never write here — they live in
 * hr_benefit_overrides (/api/hr-benefit-people). TRAINING FIGURES.
 */
import { NextResponse } from "next/server";
import { DEFAULT_DEPARTMENTS } from "@/lib/hr-departments";
import { getDb } from "@/lib/mongo";
import { ALLOWANCES, LAST_CHECKED, LAW_NOTES, LEVELS, SOURCES, defaultProfile, monthlyTotal, type Allowance, type PayProfile } from "@/lib/hr-pay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (err: unknown) => bad(err instanceof Error ? err.message : String(err), 500);
const num = (v: unknown, d = 0) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e9 ? Math.round(n * 100) / 100 : d; };
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

type Title = { key: string; en: string; km: string; zh: string; dept: string; level?: string; active?: boolean };

async function load() {
  const db = await getDb();
  const titles = (await db.collection<Title>("job_titles").find({ active: { $ne: false } }, { projection: { _id: 0 } }).sort({ custom: 1, order: 1 }).toArray()) as Title[];
  const c = db.collection<PayProfile & { updatedAt?: Date; demo?: boolean }>("hr_pay_profiles");
  const have = new Set((await c.find({}, { projection: { key: 1 } }).toArray()).map((d) => d.key));
  const missing = titles.filter((t) => !have.has(t.key));
  if (missing.length) {
    const now = new Date();
    await c.bulkWrite(missing.map((t) => ({
      updateOne: { filter: { key: t.key }, update: { $setOnInsert: { ...defaultProfile(t.key, t.level), demo: true, updatedAt: now } }, upsert: true },
    })));
  }
  const profiles = new Map((await c.find({}, { projection: { _id: 0 } }).toArray()).map((p) => [p.key, p]));
  return { titles, profiles, c };
}

function cleanAllowances(v: unknown): Allowance[] {
  if (!Array.isArray(v)) return [];
  const base = new Map(ALLOWANCES.map((a) => [a.key, a]));
  return v.slice(0, 40).map((x: Record<string, unknown>) => {
    const key = str(x.key, 40) || `own-${Math.random().toString(36).slice(2, 8)}`;
    const b = base.get(key);
    const unit = ["month", "day", "ot_day", "year", "auto"].includes(String(x.unit)) ? (x.unit as Allowance["unit"]) : "month";
    return {
      key, en: str(x.en, 60) || b?.en || key, km: str(x.km, 80) || b?.km || "", zh: str(x.zh, 60) || b?.zh || "",
      amount: num(x.amount), unit: b ? b.unit : unit, basis: b ? b.basis : "policy",
      rule: str(x.rule, 300) || b?.rule || "", on: x.on === true, ...(b ? {} : { custom: true }),
    };
  });
}

export async function GET(req: Request) {
  try {
    const { titles, profiles } = await load();
    const deptGroup = new Map<string, string>(DEFAULT_DEPARTMENTS.map((d) => [d.name, d.group]));
    (await (await getDb()).collection("hr_departments").find({}, { projection: { _id: 0, name: 1, group: 1 } }).toArray()).forEach((d) => deptGroup.set(String(d.name), String(d.group)));
    const want = str(new URL(req.url).searchParams.get("title"), 100);
    const items = titles.map((t) => {
      const p = profiles.get(t.key) || defaultProfile(t.key, t.level);
      return { ...p, en: t.en, km: t.km, zh: t.zh, dept: t.dept, group: deptGroup.get(t.dept) || "direct", total: monthlyTotal(p) };
    });
    if (want) {
      const item = items.find((i) => i.key === want);
      return item ? NextResponse.json({ ok: true, item }) : bad("No such job title.", 404);
    }
    return NextResponse.json({ ok: true, items, allowances: ALLOWANCES, lawNotes: LAW_NOTES, sources: SOURCES, lastChecked: LAST_CHECKED, note: "Training figures — confirm with HR / tax agent." });
  } catch (err) { return fail(err); }
}

export async function PUT(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const key = str(b.key, 100);
  if (!key) return bad("Bad request.");
  try {
    const { titles, profiles, c } = await load();
    if (!titles.some((t) => t.key === key)) return bad("No such job title.", 404);
    const cur = profiles.get(key) || defaultProfile(key);
    const ot = (b.ot || {}) as Record<string, unknown>, night = (b.night || {}) as Record<string, unknown>;
    const reportsTo = str(b.reportsTo, 100);
    if (reportsTo === key) return bad("A title cannot report to itself.");
    const next: PayProfile = {
      key,
      level: (LEVELS as readonly string[]).includes(String(b.level)) ? String(b.level) : cur.level,
      reportsTo: reportsTo && titles.some((t) => t.key === reportsTo) ? reportsTo : reportsTo ? cur.reportsTo : "",
      basic: num(b.basic, cur.basic),
      currency: b.currency === "KHR" ? "KHR" : "USD",
      ot: { eligible: ot.eligible === true, normal: num(ot.normal, 150), night: num(ot.night, 200), restDay: num(ot.restDay, 200) },
      night: { eligible: night.eligible === true, premium: num(night.premium, 130) },
      shiftAllowance: num(b.shiftAllowance),
      allowances: "allowances" in b ? cleanAllowances(b.allowances) : cur.allowances,
    };
    await c.updateOne({ key }, { $set: { ...next, demo: false, updatedAt: new Date() } }, { upsert: true });
    return NextResponse.json({ ok: true, item: { ...next, total: monthlyTotal(next) } });
  } catch (err) { return fail(err); }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  const key = str(b.key, 100);
  if (b.action !== "reset" || !key) return bad("Bad request.");
  try {
    const { titles, c } = await load();
    const t = titles.find((x) => x.key === key);
    if (!t) return bad("No such job title.", 404);
    const d = defaultProfile(key, t.level);
    await c.updateOne({ key }, { $set: { ...d, demo: true, updatedAt: new Date() } }, { upsert: true });
    return NextResponse.json({ ok: true, item: { ...d, total: monthlyTotal(d) } });
  } catch (err) { return fail(err); }
}
