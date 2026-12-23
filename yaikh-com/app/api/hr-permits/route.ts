/* /api/hr-permits — YHR Permit Management (demo: TEST FACTORY CO LTD, open like the other YHR demo APIs).
 *
 *   GET                         → { ok, today, items (with live_status, days_left), types, depts, statuses,
 *                                   counts { active, expiring30, expired, pending }, ot_today, links { visa, lacms, nssf } }
 *   GET ?ot=1&date=YYYY-MM-DD&dept=Sewing&line=Line-1[&kind=holiday]
 *                               → { ok, valid: boolean, permit: { no, title, from, to, departments, lines, headcount } | null, reason }
 *       Payroll uses this: OT is only legal on a day an approved OT permit covers that department / line.
 *   POST  { as, type, title, authority?, ref_no?, applied_on?, valid_from?, valid_to?, fee?, responsible?, notes?, scope? }
 *         → new permit PM-YYYY-NNN (status draft, or applied when applied_on is given)
 *   PATCH { as, no, action: "apply"|"approve"|"reject"|"renew"|"edit", …fields }
 *   `as` = the department acting. Only the owning department may change its permits; others are read-only.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { FOREIGNERS } from "@/lib/hr-visas";
import {
  PERMITS, PERMIT_TYPES, PERMIT_DEPTS, STATUSES, ensurePermitSeed, liveStatus, coverFor, daysBetween,
  type Permit, type PermitType,
} from "@/lib/hr-permits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) ? v : null);

function scopeOf(v: unknown) {
  if (!v || typeof v !== "object") return undefined;
  const s = v as Record<string, unknown>;
  const from = day(s.from), to = day(s.to);
  if (!from || !to) return undefined;
  const list = (x: unknown) => (Array.isArray(x) ? x.map((y) => str(y, 40)).filter(Boolean).slice(0, 40) : []);
  return { from, to, departments: list(s.departments), lines: list(s.lines), headcount: Math.max(0, Math.min(100000, Number(s.headcount) || 0)), note: str(s.note, 200) };
}

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const today = todayPP();
    await ensurePermitSeed(db);
    const items = (await db.collection(PERMITS).find({}, { projection: { _id: 0, mt: 0, via: 0 } }).sort({ no: -1 }).toArray()) as unknown as Permit[];

    if (sp.get("ot")) {
      const date = day(sp.get("date")) || today;
      const dept = str(sp.get("dept"), 40), line = str(sp.get("line"), 40);
      const kind = sp.get("kind") === "holiday" ? "holiday" : "ot";
      const p = coverFor(items, kind, date, dept, line);
      const label = kind === "ot" ? "OT" : "Holiday work";
      return NextResponse.json({
        ok: true, date, dept, line, kind, valid: !!p,
        permit: p ? { no: p.no, title: p.title, from: p.scope!.from, to: p.scope!.to, departments: p.scope!.departments, lines: p.scope!.lines, headcount: p.scope!.headcount } : null,
        reason: p ? `${label} covered by ${p.no} (${p.scope!.from} → ${p.scope!.to})` : `No approved ${label} permit covers ${dept || "this department"}${line ? ` ${line}` : ""} on ${date}`,
      });
    }

    const types = (await db.collection(PERMIT_TYPES).find({}, { projection: { _id: 0 } }).sort({ order: 1 }).toArray()) as unknown as PermitType[];
    const rows = items.map((p) => ({ ...p, live_status: liveStatus(p, today), days_left: p.valid_to ? daysBetween(today, p.valid_to) : null }));
    const counts = {
      active: rows.filter((r) => r.live_status === "approved" || r.live_status === "expiring").length,
      expiring30: rows.filter((r) => r.live_status === "expiring" && (r.days_left ?? 99) <= 30).length,
      expired: rows.filter((r) => r.live_status === "expired").length,
      pending: rows.filter((r) => r.live_status === "applied").length,
    };
    // OT today, per department that has ever had an OT permit
    const otDepts = [...new Set(items.filter((p) => p.type === "ot" && p.scope).flatMap((p) => p.scope!.departments))].sort();
    const ot_today = otDepts.map((d) => { const p = coverFor(items, "ot", today, d, ""); return { dept: d, valid: !!p, no: p?.no || null, to: p?.scope?.to || null }; });
    // Visa & Work Permit summary (no duplication: counts only, details live on that page)
    const fs = await db.collection(FOREIGNERS).find({}, { projection: { _id: 0, workPermits: 1 } }).toArray();
    const nextYear = Number(today.slice(0, 4)) + 1;
    const applied = fs.filter((f) => (f.workPermits || []).some((w: { year: number; status: string }) => w.year === nextYear && ["applied", "approved", "issued", "renewing"].includes(w.status))).length;
    return NextResponse.json({
      ok: true, today, items: rows, types, depts: PERMIT_DEPTS, statuses: STATUSES, counts, ot_today,
      links: {
        visa: { to: "/dashboard/visa-work-permit", foreigners: fs.length, next_year: nextYear, permits_applied: applied },
        lacms: { to: "/dashboard/hr-compliance-hub?ministry=lacms" }, nssf: { to: "/dashboard/gov-agent/nssf" },
      },
    });
  } catch (e) {
    return fail(e);
  }
}

async function nextNo(db: Awaited<ReturnType<typeof getDb>>, yr: string) {
  const nums = (await db.collection(PERMITS).find({ no: { $regex: `^PM-${yr}-` } }, { projection: { no: 1 } }).toArray()).map((x) => Number(String(x.no).split("-")[2]) || 0);
  return `PM-${yr}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0")}`;
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    const today = todayPP();
    const as = str(b.as, 30);
    const t = (await db.collection(PERMIT_TYPES).findOne({ key: str(b.type, 40) })) as unknown as PermitType | null;
    if (!t) return bad("Pick a permit type.");
    if (as !== t.dept) return bad(`Only ${t.dept} applies for ${t.en}.`, 403);
    const title = str(b.title, 160) || t.en;
    const applied_on = day(b.applied_on);
    const no = await nextNo(db, today.slice(0, 4));
    const doc: Permit & { createdAt: Date; updatedAt: Date } = {
      no, type: t.key, dept: t.dept, authority: str(b.authority, 80) || t.authority, title, ref_no: str(b.ref_no, 60),
      applied_on, approved_on: null, valid_from: day(b.valid_from), valid_to: day(b.valid_to),
      fee: Math.max(0, Number(b.fee ?? t.fee) || 0), status: applied_on ? "applied" : "draft",
      responsible: str(b.responsible, 80), notes: str(b.notes, 600), scope: scopeOf(b.scope),
      documents: [], history: [{ at: today, by: str(b.responsible, 80) || as, action: applied_on ? "applied" : "draft created" }],
      demo: true, createdAt: new Date(), updatedAt: new Date(),
    };
    if ((t.kind === "ot" || t.kind === "holiday") && !doc.scope) return bad("OT / holiday permits need the period, departments and headcount.");
    await db.collection(PERMITS).insertOne(doc);
    return NextResponse.json({ ok: true, no });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    const today = todayPP();
    const col = db.collection(PERMITS);
    const no = str(b.no, 20);
    const p = (await col.findOne({ no })) as unknown as Permit | null;
    if (!p) return bad("Permit not found.", 404);
    if (str(b.as, 30) !== p.dept) return bad(`Read-only: ${p.dept} owns this permit.`, 403);
    const by = p.responsible || p.dept;
    const action = str(b.action, 20);
    const set: Record<string, unknown> = { updatedAt: new Date() };
    let note = "";
    if (action === "apply") {
      if (p.status !== "draft" && p.status !== "rejected") return bad("Only a draft can be applied.");
      set.status = "applied"; set.applied_on = day(b.applied_on) || today;
    } else if (action === "approve") {
      const vf = day(b.valid_from) || p.valid_from || today, vt = day(b.valid_to) || p.valid_to;
      if (p.status !== "applied") return bad("Only an applied permit can be approved.");
      set.status = "approved"; set.approved_on = day(b.approved_on) || today; set.valid_from = vf; set.valid_to = vt; set.ref_no = str(b.ref_no, 60) || p.ref_no;
      if (p.scope && vt) set.scope = { ...p.scope, from: vf, to: vt };
    } else if (action === "reject") {
      if (p.status !== "applied") return bad("Only an applied permit can be rejected.");
      set.status = "rejected"; note = str(b.note, 300);
    } else if (action === "renew") {
      if (p.status !== "approved") return bad("Only an approved permit can be renewed.");
      const t = (await db.collection(PERMIT_TYPES).findOne({ key: p.type })) as unknown as PermitType | null;
      const months = t?.months || 12;
      const from = p.valid_to ? new Date(new Date(`${p.valid_to}T00:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10) : today;
      const toD = new Date(`${from}T00:00:00Z`); toD.setUTCMonth(toD.getUTCMonth() + months); toD.setUTCDate(toD.getUTCDate() - 1);
      const to = toD.toISOString().slice(0, 10);
      const newNo = await nextNo(db, today.slice(0, 4));
      await col.insertOne({
        no: newNo, type: p.type, dept: p.dept, authority: p.authority, title: `${p.title} (renewal)`, ref_no: "",
        applied_on: null, approved_on: null, valid_from: from, valid_to: to, fee: p.fee, status: "draft", responsible: p.responsible,
        notes: "", scope: p.scope ? { ...p.scope, from, to } : undefined, documents: [], renewal_of: p.no,
        history: [{ at: today, by, action: "draft created", note: `renewal of ${p.no}` }], demo: true, createdAt: new Date(), updatedAt: new Date(),
      });
      set.renewed_by = newNo;
      await col.updateOne({ no }, { $set: set, $push: { history: { at: today, by, action: "renewal started", note: newNo } } as never });
      return NextResponse.json({ ok: true, no: newNo });
    } else if (action === "edit") {
      for (const k of ["title", "ref_no", "responsible", "notes", "authority"]) if (typeof b[k] === "string") set[k] = str(b[k], k === "notes" ? 600 : 160);
      for (const k of ["applied_on", "approved_on", "valid_from", "valid_to"]) if (k in b) set[k] = day(b[k]);
      if ("fee" in b) set.fee = Math.max(0, Number(b.fee) || 0);
      if ("scope" in b) set.scope = scopeOf(b.scope);
    } else return bad("Unknown action.");
    await col.updateOne({ no }, { $set: set, $push: { history: { at: today, by, action: action === "edit" ? "edited" : `${action === "apply" ? "applied" : action + "d"}`, ...(note ? { note } : {}) } } as never });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
