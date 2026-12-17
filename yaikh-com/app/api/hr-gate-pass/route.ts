/* /api/hr-gate-pass — YHR Gate Pass (demo TEST FACTORY CO LTD, fake people). Spec in lib/hr-gatepass.ts.
 *
 *   GET ?employee_no=EMP-…            → { ok, today, person, approvers, items (their passes, newest first), reasons }
 *   GET ?inbox=1[&approver=EMP-…]      → { ok, items } waiting; each has approver_no (who must act) and steps
 *   GET ?from=YYYY-MM-DD&to=YYYY-MM-DD → { ok, items } every pass in the range (Attendance Hub, read-only for HR)
 *   GET ?no=GP-YYYY-NNNN               → { ok, item } (the guard's QR check)
 *   POST  { employee_no, date, time_out, returning, time_back?, reason, reason_other?, note?, attachment? }
 *   PATCH { no, action: approve | reject | cancel, by_no?, note? }
 *         approve/reject only by the step's approver (by_no must match approver_no when given); reject needs a note.
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { loadOrg, gatePassApprovers } from "@/lib/hr-org";
import { PASSES, GP_REASONS, REASON_KEYS, newPass, nextPassNo, passNo, matchGate, ensurePendingSeed, nowPPMin, toMin } from "@/lib/hr-gatepass";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
const P = { projection: { _id: 0 } };

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const today = todayPP();
    const col = db.collection(PASSES);
    await col.createIndex({ no: 1 }, { unique: true }).catch(() => undefined);
    await matchGate(db, today);

    const no = sp.get("no");
    if (no) { const item = await col.findOne({ no }, P); return item ? NextResponse.json({ ok: true, item }) : bad("not found", 404); }

    if (sp.get("inbox")) {
      const org = await loadOrg(db);
      await ensurePendingSeed(db, org, today);
      const q: Record<string, unknown> = { status: "pending" };
      const ap = sp.get("approver"); if (ap) q.approver_no = ap;
      const items = await col.find(q, P).sort({ date: 1, time_out: 1 }).limit(500).toArray();
      return NextResponse.json({ ok: true, today, items });
    }

    const from = sp.get("from"); const to = sp.get("to");
    if (from && to) {
      if (!DAY.test(from) || !DAY.test(to)) return bad("from/to must be YYYY-MM-DD");
      const items = await col.find({ date: { $gte: from, $lte: to } }, P).sort({ date: 1, time_out: 1 }).limit(5000).toArray();
      return NextResponse.json({ ok: true, today, items });
    }

    const emp = sp.get("employee_no");
    if (emp) {
      if (!EMP.test(emp)) return bad("bad employee_no");
      const org = await loadOrg(db);
      const person = org.byNo.get(emp);
      if (!person) return bad("person not found", 404);
      const items = await col.find({ employee_no: emp }, P).sort({ date: -1, time_out: -1 }).limit(200).toArray();
      return NextResponse.json({ ok: true, today, person, approvers: gatePassApprovers(org, person), items, reasons: GP_REASONS });
    }
    return NextResponse.json({ ok: true, today, reasons: GP_REASONS });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const employee_no = str(b.employee_no, 20); const date = str(b.date, 10); const time_out = str(b.time_out, 5);
    const returning = b.returning !== false; const time_back = returning ? str(b.time_back, 5) : null;
    const reason = str(b.reason, 30); const reason_other = str(b.reason_other, 200); const note = str(b.note, 500);
    if (!EMP.test(employee_no)) return bad("bad employee_no");
    if (!DAY.test(date)) return bad("pick the date");
    if (!HM.test(time_out)) return bad("enter the time out as HH:MM");
    if (returning && (!time_back || !HM.test(time_back) || toMin(time_back) <= toMin(time_out))) return bad("time back must be after time out (or tick 'not returning')");
    if (!REASON_KEYS.includes(reason)) return bad("choose a reason");
    if (reason === "other" && !reason_other) return bad("say what the other reason is");
    const today = todayPP();
    if (date < today) return bad("a gate pass is asked before going out — pick today or later");
    if (date === today && toMin(time_out) < nowPPMin() - 15) return bad("that time has passed — pick a time from now");
    const db = await getDb();
    const org = await loadOrg(db);
    const p = org.byNo.get(employee_no);
    if (!p) return bad("person not found", 404);
    const clash = await db.collection(PASSES).findOne({ employee_no, date, status: { $in: ["pending", "approved"] }, time_out });
    if (clash) return bad(`already asked: ${clash.no}`);
    const y = date.slice(0, 4);
    const att = b.attachment && typeof b.attachment === "object" && str(b.attachment.name, 120) ? { name: str(b.attachment.name, 120), size: Number(b.attachment.size) || 0 } : null;
    for (let i = 0; i < 3; i++) {
      const item = newPass(p, gatePassApprovers(org, p), { date, time_out, returning, time_back, reason, reason_other, note, attachment: att }, passNo(y, await nextPassNo(db, y, i)), new Date());
      const ok = await db.collection(PASSES).insertOne({ ...item }).then(() => true, () => false);
      if (ok) return NextResponse.json({ ok: true, item });
    }
    return bad("could not number the pass — try again", 409);
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const no = str(b.no, 20); const action = str(b.action, 10); const note = str(b.note, 300); const by_no = str(b.by_no, 20);
    if (!/^GP-\d{4}-\d{4,6}$/.test(no)) return bad("bad pass no");
    const db = await getDb();
    const col = db.collection(PASSES);
    const g = await col.findOne({ no });
    if (!g) return bad("not found", 404);
    const at = new Date().toISOString();
    if (action === "cancel") {
      if (!["pending", "approved"].includes(g.status) || g.gate?.out_at) return bad(`cannot cancel — ${g.gate?.out_at ? "already out of the gate" : g.status}`);
      await col.updateOne({ no }, { $set: { status: "cancelled", approver_no: null, step: -1, updatedAt: new Date(), cancel_note: note } });
    } else if (action === "approve" || action === "reject") {
      if (g.status !== "pending") return bad(`already ${g.status}`);
      if (by_no && by_no !== g.approver_no) return bad(`only ${g.steps[g.step]?.name} (${g.steps[g.step]?.role}) can act on this step`);
      if (action === "reject" && !note) return bad("give a reason for rejecting");
      const steps = [...g.steps]; const i = g.step;
      steps[i] = { ...steps[i], status: action === "approve" ? "approved" : "rejected", at, note };
      const last = i >= steps.length - 1;
      const set: Record<string, unknown> = { steps, updatedAt: new Date() };
      if (action === "reject") Object.assign(set, { status: "rejected", step: -1, approver_no: null });
      else if (last) Object.assign(set, { status: "approved", step: -1, approver_no: null });
      else Object.assign(set, { step: i + 1, approver_no: steps[i + 1].no });
      await col.updateOne({ no }, { $set: set });
      if (set.status === "approved") await matchGate(db, todayPP());
    } else return bad("action must be approve, reject or cancel");
    return NextResponse.json({ ok: true, item: await col.findOne({ no }, P) });
  } catch (e) {
    return fail(e);
  }
}
