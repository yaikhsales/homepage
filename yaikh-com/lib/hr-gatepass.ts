/* YHR Gate Pass (Gamini 2026-12-17), demo TEST FACTORY CO LTD, fake people only.
 *
 * Anyone going out of the gate during working hours asks for a pass first (My Attendance → Gate pass).
 * Mongo `hr_gate_passes`:
 *   { no: GP-YYYY-NNNN, employee_no, name_en, name_kh, dept, group, line, position, level,
 *     date, time_out "HH:MM", returning: bool, time_back "HH:MM" | null, reason, reason_other, note, attachment,
 *     paid: bool (from the reason), status: pending | approved | rejected | cancelled,
 *     steps: [{ role, no, name, title, status: waiting | approved | rejected, at, note }], step (index waiting),
 *     approver_no (who must act now), gate: { out_at, out_source, back_at, back_source } | null,
 *     demo, createdAt, updatedAt }
 * Approvers (lib/hr-org gatePassApprovers): worker/staff → supervisor → department manager; supervisor → manager →
 * Factory Manager; manager → General Manager. No HR step; HR sees everything read-only in the Attendance Hub.
 * The gate: an approved pass is a GP number + QR the guard scans; the CCTV gate camera's out / back events are
 * matched to the pass. Leaving early without a pass is flagged in the Attendance Hub.
 * Possible deduction (HR to confirm before payroll uses it): late minutes, early-out minutes without a pass or with a
 * not-paid reason, time out on a not-paid returning pass, absent days × shift hours.
 */
export const PASSES = "hr_gate_passes";
export const CONFIRMS = "hr_attendance_confirms";
export const GATE_SEEDED = "hr_gate_seeded";

export type Reason = { key: string; en: string; km: string; paid: boolean; note?: string };
export const GP_REASONS: Reason[] = [
  { key: "personal", en: "Personal", km: "ផ្ទាល់ខ្លួន", paid: false },
  { key: "doctor", en: "Doctor / clinic", km: "ទៅពេទ្យ / គ្លីនិក", paid: true, note: "paid with a medical slip" },
  { key: "family_emergency", en: "Family emergency", km: "បន្ទាន់គ្រួសារ", paid: false },
  { key: "emergency", en: "Emergency (other)", km: "បន្ទាន់ (ផ្សេងៗ)", paid: false },
  { key: "training", en: "Training (outside)", km: "វគ្គបណ្តុះបណ្តាល (ខាងក្រៅ)", paid: true },
  { key: "government", en: "Government office / documents", km: "ការិយាល័យរដ្ឋ / ឯកសារ", paid: false },
  { key: "bank", en: "Bank", km: "ធនាគារ", paid: false },
  { key: "child_school", en: "Child's school", km: "សាលារៀនកូន", paid: false },
  { key: "work_errand", en: "Work errand (official)", km: "បេសកកម្មការងារ (ផ្លូវការ)", paid: true },
  { key: "sick_home", en: "Sick (sent home)", km: "ឈឺ (ឲ្យត្រឡប់ទៅផ្ទះ)", paid: true },
  { key: "other", en: "Other", km: "ផ្សេងៗ", paid: false },
];
export const REASON_KEYS = GP_REASONS.map((r) => r.key);
export const isPaidReason = (k: string) => !!GP_REASONS.find((r) => r.key === k)?.paid;

export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const toHHMM = (m: number) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/** Gate camera names: in at the entrance camera, out at the exit camera (same names as the face machines). */
export const cctv = (machine: string | null | undefined) => (machine ? `CCTV · ${machine}` : null);

/* ---------------- server helpers (Mongo) ---------------- */
import type { Db } from "mongodb";
import { gatePassApprovers, RANK, type Org, type OrgPerson, type Approver } from "@/lib/hr-org";

const addDays = (s: string, n: number) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export function nowPPMin(): number { const d = new Date(Date.now() + 7 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); }

export async function nextPassNo(db: Db, y: string, bump = 0): Promise<number> {
  const last = await db.collection(PASSES).find({ no: new RegExp(`^GP-${y}-`) }, { projection: { no: 1 } }).sort({ no: -1 }).limit(1).toArray();
  return (last[0] ? Number(String(last[0].no).slice(8)) : 0) + 1 + bump;
}
export const passNo = (y: string, n: number) => `GP-${y}-${String(n).padStart(4, "0")}`;

export function newPass(p: OrgPerson, steps: Approver[], f: { date: string; time_out: string; returning: boolean; time_back: string | null; reason: string; reason_other?: string; note?: string; attachment?: unknown }, no: string, at: Date) {
  const st = steps.map((s) => ({ ...s, status: "waiting", at: null as string | null, note: "" }));
  return {
    no, employee_no: p.no, name_en: p.name_en, name_kh: p.name_kh || "", dept: p.dept, group: p.group, line: p.line || null, position: p.title, level: p.level,
    date: f.date, time_out: f.time_out, returning: f.returning, time_back: f.returning ? f.time_back : null,
    reason: f.reason, reason_other: f.reason_other || "", note: f.note || "", attachment: f.attachment || null, paid: isPaidReason(f.reason),
    status: st.length ? "pending" : "approved", steps: st, step: st.length ? 0 : -1, approver_no: st[0]?.no || null,
    auto: st.length ? undefined : "General Manager — no approval needed", gate: null as Record<string, string | null> | null,
    demo: true, createdAt: at, updatedAt: at,
  };
}

/** Gate camera match for approved passes whose time has come (demo: the exit camera sees them 1–6 minutes after time out). */
export async function matchGate(db: Db, today: string) {
  const now = nowPPMin();
  const open = await db.collection(PASSES).find({ status: "approved", gate: null, date: { $lte: today } }).limit(500).toArray();
  for (const g of open) {
    if (g.date === today && now < toMin(g.time_out) + 6) continue;
    const r = rng(`gate:${g.no}`);
    const out = toHHMM(toMin(g.time_out) + 1 + Math.floor(r() * 5));
    const gate: Record<string, string | null> = { out_at: out, out_source: "CCTV · Main gate 2", back_at: null, back_source: null };
    if (g.returning && g.time_back && (g.date < today || now > toMin(g.time_back) + 10)) { gate.back_at = toHHMM(toMin(g.time_back) - 5 + Math.floor(r() * 25)); gate.back_source = "CCTV · Main gate 1"; }
    await db.collection(PASSES).updateOne({ _id: g._id }, { $set: { gate } });
  }
}

const EARLY_REASONS = ["sick_home", "sick_home", "doctor", "family_emergency", "personal", "child_school", "government", "emergency"];
const OUT_REASONS = ["bank", "doctor", "government", "work_errand", "work_errand", "training", "personal", "child_school"];

/** Demo passes behind the attendance already on record: most early exits got a pass, a few went without; some returning passes. */
export async function seedPasses(db: Db, org: Org, days: Record<string, unknown>[], today: string) {
  const from = addDays(today, -62);
  const dates = [...new Set(days.map((d) => String(d.date)))].filter((d) => d < today && d >= from);
  if (!dates.length) return;
  await db.collection(GATE_SEEDED).createIndex({ date: 1 }, { unique: true }).catch(() => undefined);
  const done = new Set((await db.collection(GATE_SEEDED).find({ date: { $in: dates } }).toArray()).map((x) => String(x.date)));
  const todo = new Set<string>();
  for (const d of dates.filter((x) => !done.has(x))) {
    // claim the date first, so two requests at once never seed it twice
    const ok = await db.collection(GATE_SEEDED).insertOne({ date: d }).then(() => true, () => false);
    if (ok) todo.add(d);
  }
  if (!todo.size) return;
  const docs: Record<string, unknown>[] = [];
  const byY: Record<string, number> = {};
  const take = async (y: string) => { if (byY[y] == null) byY[y] = await nextPassNo(db, y); return passNo(y, byY[y]++); };
  for (const d of days) {
    const date = String(d.date);
    if (!todo.has(date)) continue;
    const p = org.byNo.get(String(d.employee_no)); if (!p) continue;
    const r = rng(`gp:${p.no}:${date}`);
    const steps = gatePassApprovers(org, p);
    const approve = (at: string) => steps.map((s, i) => ({ ...s, status: "approved", at: `${date}T${toHHMM(toMin(at) - 40 + i * 15)}:00+07:00`, note: "" }));
    let pass: ReturnType<typeof newPass> | null = null;
    if (Number(d.early_min) >= 30 && d.out && r() < 0.65) {
      const reason = EARLY_REASONS[Math.floor(r() * EARLY_REASONS.length)];
      const t = toHHMM(toMin(String(d.out)) - 2 - Math.floor(r() * 8));
      pass = newPass(p, steps, { date, time_out: t, returning: false, time_back: null, reason, note: reason === "sick_home" ? "Line leader sent home with fever" : "" }, await take(date.slice(0, 4)), new Date(`${date}T${toHHMM(toMin(t) - 60)}:00+07:00`));
      pass.status = "approved"; pass.steps = approve(t); pass.step = -1; pass.approver_no = null;
      pass.gate = { out_at: String(d.out), out_source: `CCTV · ${d.out_machine || "Main gate 2"}`, back_at: null, back_source: null };
    } else if ((d.status === "present" || d.status === "late") && d.in && d.out && r() < 0.0045 + (RANK[p.level] >= 1 ? 0.004 : 0)) {
      const reason = OUT_REASONS[Math.floor(r() * OUT_REASONS.length)];
      const t = toHHMM(9 * 60 + 30 + Math.floor(r() * 240)); const back = toHHMM(toMin(t) + 60 + Math.floor(r() * 90));
      pass = newPass(p, steps, { date, time_out: t, returning: true, time_back: back, reason }, await take(date.slice(0, 4)), new Date(`${date}T${toHHMM(toMin(t) - 90)}:00+07:00`));
      if (r() < 0.1 && steps.length) {
        pass.status = "rejected"; pass.steps = steps.map((s, i) => ({ ...s, status: i === 0 ? "rejected" : "waiting", at: i === 0 ? `${date}T${toHHMM(toMin(t) - 30)}:00+07:00` : null, note: i === 0 ? "Peak output today — go after work" : "" })); pass.step = -1; pass.approver_no = null;
      } else {
        pass.status = "approved"; pass.steps = approve(t); pass.step = -1; pass.approver_no = null;
        pass.gate = { out_at: toHHMM(toMin(t) + 2 + Math.floor(r() * 4)), out_source: "CCTV · Main gate 2", back_at: toHHMM(toMin(back) - 5 + Math.floor(r() * 25)), back_source: "CCTV · Main gate 1" };
      }
    }
    if (pass) docs.push(pass);
  }
  if (docs.length) await db.collection(PASSES).insertMany(docs, { ordered: false }).catch(() => undefined);
}

/** A handful of passes waiting for approval today and tomorrow, so the inbox has work (once). */
export async function ensurePendingSeed(db: Db, org: Org, today: string) {
  await db.collection(GATE_SEEDED).createIndex({ date: 1 }, { unique: true }).catch(() => undefined);
  if (!(await db.collection(GATE_SEEDED).insertOne({ date: "pending-seed" }).then(() => true, () => false))) return;
  const r = rng(`pending:${today}`);
  const pick = (f: (p: OrgPerson) => boolean) => { const xs = org.people.filter(f); return xs.length ? xs[Math.floor(r() * xs.length)] : null; };
  const who = [
    pick((p) => p.group === "direct" && p.level === "worker"), pick((p) => p.group === "direct" && p.level === "worker"), pick((p) => p.group === "direct" && p.level === "leader"),
    pick((p) => p.level === "supervisory"), pick((p) => p.group === "indirect" && p.level === "staff"), pick((p) => p.level === "management"),
    pick((p) => p.group === "direct" && p.level === "worker"), pick((p) => p.group === "indirect" && p.level === "staff"),
  ].filter((p, i, a): p is OrgPerson => !!p && a.findIndex((q) => q?.no === p.no) === i);
  const y = today.slice(0, 4); let n = await nextPassNo(db, y);
  const docs = who.map((p, i) => {
    const date = i % 3 === 2 ? addDays(today, 1) : today;
    const returning = i % 2 === 0;
    const t = toHHMM((returning ? 9 * 60 + 30 : 14 * 60) + Math.floor(r() * 120));
    const reason = (returning ? OUT_REASONS : EARLY_REASONS)[Math.floor(r() * 8)];
    const g = newPass(p, gatePassApprovers(org, p), { date, time_out: t, returning, time_back: returning ? toHHMM(toMin(t) + 90) : null, reason, note: "" }, passNo(y, n++), new Date());
    if (i % 3 === 1 && g.steps.length > 1) { g.steps[0] = { ...g.steps[0], status: "approved", at: new Date().toISOString(), note: "" }; g.step = 1; g.approver_no = g.steps[1].no; }
    return g;
  });
  if (docs.length) await db.collection(PASSES).insertMany(docs, { ordered: false }).catch(() => undefined);
}
