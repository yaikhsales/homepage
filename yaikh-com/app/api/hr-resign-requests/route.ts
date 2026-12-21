/* /api/hr-resign-requests — YHR My Resignation (employee self-service, Gamini 2026-12-21). Demo TEST FACTORY CO LTD, fake people.
 *
 *   GET ?employee_no=EMP-…   → { ok, today, items } that person's requests (newest first)
 *   GET ?inbox=1             → { ok, today, items } every request still waiting (supervisor or HR), oldest first
 *   GET                      → { ok, today, items } all requests (HR Resign page)
 *   POST  { employee_no, reason, note?, notice_date, last_day, notice_days, handover?, letter?: { name, size } }
 *         → RQ-YYYY-NNN, status pending_supervisor (one open request per person)
 *   PATCH { no, action: "approve"|"reject"|"cancel", by?, note? }
 *         pending_supervisor → approve → pending_hr → approve → approved; reject at either step; the employee cancels while pending.
 *         HR approval adds the person to the Resign list (hr_resignations, type "resigned", scheduled: true) with the
 *         requested last day. Demo: the person stays active (workforce / contract untouched) — the leaving date is in the future.
 * Mongo: hr_resign_requests (new collection — nothing existing is changed until HR approves, and then only one new RS record).
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";
import { RESIGNS, REASON_KEYS, tenureDays } from "@/lib/hr-resign";
import { supervisorFor } from "@/lib/hr-leave";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COL = "hr_resign_requests";
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMP = /^[A-Z]{2,5}-\d{4}-\d{3,5}$/;
const PROJ = { _id: 0, no: 1, name_en: 1, name_kh: 1, sex: 1, section: 1, line: 1, position: 1, hire_date: 1, status: 1 };
type Person = { no: string; name_en?: string; name_kh?: string; sex?: string; section?: string; line?: string | null; position?: string; hire_date?: string; status?: string };

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const emp = sp.get("employee_no");
    const q: Record<string, unknown> = {};
    if (emp) { if (!EMP.test(emp)) return bad("bad employee_no"); q.employee_no = emp; }
    if (sp.get("inbox")) q.status = { $in: ["pending_supervisor", "pending_hr"] };
    const items = await db.collection(COL).find(q, { projection: { _id: 0 } }).sort({ createdAt: sp.get("inbox") ? 1 : -1 }).limit(500).toArray();
    return NextResponse.json({ ok: true, today: todayPP(), items });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const employee_no = str(b.employee_no, 20);
    const reason = str(b.reason, 30); const note = str(b.note, 600); const handover = str(b.handover, 1000);
    const notice_date = str(b.notice_date, 10); const last_day = str(b.last_day, 10);
    const notice_days = Math.max(0, Math.min(120, Number(b.notice_days) || 0));
    if (!EMP.test(employee_no)) return bad("Pick who is resigning.");
    if (!REASON_KEYS.includes(reason)) return bad("Pick a reason.");
    if (!DAY.test(notice_date) || !DAY.test(last_day)) return bad("Give the notice date and the last working day.");
    if (b.declared !== true) return bad("Tick the declaration first.");
    const today = todayPP();
    if (notice_date < today) return bad("The notice date cannot be in the past.");
    if (last_day < notice_date) return bad("The last working day must be after the notice date.");
    const db = await getDb();
    await db.collection(COL).createIndex({ no: 1 }, { unique: true }).catch(() => undefined);
    const wf = db.collection<Person>("workforce_master");
    const p = (await wf.findOne({ no: employee_no }, { projection: PROJ })) as Person | null;
    if (!p) return bad("That person is not in the workforce list.", 404);
    if (p.status && p.status !== "active") return bad("This person has already left.");
    const open = await db.collection(COL).findOne({ employee_no, status: { $in: ["pending_supervisor", "pending_hr", "approved"] } });
    if (open) return bad(`There is already a resignation request ${open.no} (${String(open.status).replace("_", " ")}).`, 409);
    if (await db.collection(RESIGNS).findOne({ employee_no })) return bad("This person is already on the resign list.", 409);
    const all = (await wf.find({ status: "active", section: p.section }, { projection: PROJ }).toArray()) as Person[];
    const gm = (await wf.find({ status: "active", position: /general manager/i }, { projection: PROJ }).limit(1).toArray()) as Person[];
    const year = today.slice(0, 4);
    const nextNo = async () => {
      const last = await db.collection(COL).find({ no: new RegExp(`^RQ-${year}-`) }).sort({ no: -1 }).limit(1).toArray();
      return `RQ-${year}-${String(last.length ? Number(String(last[0].no).split("-")[2]) + 1 : 1).padStart(3, "0")}`;
    };
    const no = await nextNo();
    const now = new Date();
    const letter = b.letter && typeof b.letter === "object" && str(b.letter.name, 120) ? { name: str(b.letter.name, 120), size: Number(b.letter.size) || 0 } : null;
    const item = {
      no, employee_no, name_en: p.name_en || "", name_kh: p.name_kh || "", department: p.section || "Other", line: p.line || null, position: p.position || "",
      join_date: p.hire_date || null, reason, note, handover, notice_date, last_day, notice_days, letter,
      declared: b.declared === true, signature: b.signature === "on_file" ? "on_file" : "none",
      tenure_days: tenureDays(p.hire_date, last_day), status: "pending_supervisor",
      supervisor: supervisorFor(p as never, [...all, ...gm] as never),
      chain: [{ step: "employee", role: "Employee", by: p.name_en, at: now.toISOString(), action: "submitted" }],
      demo: true, createdAt: now, updatedAt: now,
    };
    for (let tries = 0; ; tries += 1) { // two people sending at the same moment can pick the same number: take the next one
      try { await db.collection(COL).insertOne({ ...item }); break; } catch (e) {
        if (tries >= 4 || (e as { code?: number })?.code !== 11000) throw e;
        item.no = await nextNo();
      }
    }
    return NextResponse.json({ ok: true, item });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    const no = str(b.no, 20); const action = str(b.action, 10); const note = str(b.note, 300);
    if (!/^RQ-\d{4}-\d{3,5}$/.test(no)) return bad("bad request no");
    const db = await getDb();
    const col = db.collection(COL);
    const it = await col.findOne({ no });
    if (!it) return bad("not found", 404);
    const now = new Date(); const at = now.toISOString();
    let status: string; let step: Record<string, unknown>;
    if (action === "cancel") {
      if (!String(it.status).startsWith("pending")) return bad(`cannot cancel a ${it.status} request`);
      status = "cancelled"; step = { step: "employee", role: "Employee", by: it.name_en, at, action: "cancelled", note };
    } else if (action === "approve" || action === "reject") {
      if (action === "reject" && !note) return bad("give a reason for rejecting");
      if (it.status === "pending_supervisor") { status = action === "approve" ? "pending_hr" : "rejected"; step = { step: "supervisor", role: "Supervisor / head", by: str(b.by, 80) || it.supervisor?.name || "Supervisor", at, action: action === "approve" ? "approved" : "rejected", note }; }
      else if (it.status === "pending_hr") { status = action === "approve" ? "approved" : "rejected"; step = { step: "hr", role: "HR", by: str(b.by, 80) || "HR officer", at, action: action === "approve" ? "approved" : "rejected", note }; }
      else return bad(`already ${it.status}`);
    } else return bad("action must be approve, reject or cancel");
    let rs: string | null = null;
    if (status === "approved" && !(await db.collection(RESIGNS).findOne({ employee_no: it.employee_no }))) {
      const year = String(it.last_day).slice(0, 4);
      const last = await db.collection(RESIGNS).find({ no: new RegExp(`^RS-${year}-`) }).sort({ no: -1 }).limit(1).toArray();
      rs = `RS-${year}-${String(last.length ? Number(String(last[0].no).split("-")[2]) + 1 : 1).padStart(3, "0")}`;
      const p = (await db.collection<Person>("workforce_master").findOne({ no: it.employee_no }, { projection: PROJ })) as Person | null;
      await db.collection(RESIGNS).insertOne({
        no: rs, employee_no: it.employee_no, name_en: it.name_en, name_kh: it.name_kh, sex: p?.sex || "", department: it.department, line: it.line, position: it.position,
        join_date: it.join_date, last_day: it.last_day, type: "resigned", reason: it.reason, confidential: it.reason === "harassment", note: it.note || "", province: "",
        exit_notes: it.handover ? `Handover: ${it.handover}` : "", notice_given: true, tenure_days: it.tenure_days, final_pay: { status: "pending" },
        by: "HR (self-service request)", request_no: no, scheduled: true, demo: true, createdAt: now, updatedAt: now,
      });
    }
    await col.updateOne({ no }, { $set: { status, updatedAt: now, ...(rs ? { resign_no: rs } : {}) }, $push: { chain: step } } as never);
    return NextResponse.json({ ok: true, item: await col.findOne({ no }, { projection: { _id: 0 } }) });
  } catch (e) {
    return fail(e);
  }
}
