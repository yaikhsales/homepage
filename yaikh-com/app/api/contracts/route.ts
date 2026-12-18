/* /api/contracts — YHR Contract Management (Onboarding → Contract Management tab).
 *
 *   GET                         → { items (with status, days_left), heads, notifications, today }
 *   GET ?employee_no=EMP-…      → one contract with history
 *   POST { action: "hr_submit", employee_nos[], decision: "renew"|"not_renew",
 *          new_type?, new_months?, reason?, by? }
 *        → HR confirms; each person goes to their department head (dept_heads) + a notification
 *   POST { action: "head_decide", employee_nos[], approve: bool, head_no?, note? }
 *        → head approves (→ back to HR) or sends back (renewal cleared, note kept)
 *   POST { action: "finalise", employee_nos[], by? }
 *        → approved renewals: new contract dates written (history kept); not-renew: closed
 *   POST { action: "sign", employee_nos[] }  → a draft contract (issued at onboarding) is signed
 *   POST { action: "read", id }  → mark a notification read
 * Demo site (TEST FACTORY CO LTD): open like the other YHR demo APIs.
 */
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";
import { CONTRACTS, DEFAULT_MONTHS, HEADS, NOTIFS, TYPES, addMonths, daysLeft, nextDay, statusOf, todayPP } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EMP = /^EMP-\d{4}-\d{3,5}$/;
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

type Contract = {
  employee_no: string; name_en?: string; name_kh?: string; department: string; line?: string | null; role?: string; cls: string;
  position?: string; type: string; start: string; end: string | null; last_action?: string; last_action_at?: Date;
  renewal?: Record<string, unknown> | null; history?: Record<string, unknown>[]; demo?: boolean;
};

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const db = await getDb();
    const today = todayPP();
    const one = sp.get("employee_no");
    if (one) {
      const c = await db.collection<Contract>(CONTRACTS).findOne({ employee_no: one }, { projection: { _id: 0 } });
      return c ? NextResponse.json({ ok: true, item: { ...c, status: statusOf(c, today), days_left: daysLeft(c.end, today) } }) : bad("Not found.", 404);
    }
    const docs = await db.collection<Contract>(CONTRACTS).find({}, { projection: { _id: 0, history: 0 } }).toArray();
    const items = docs.map((c) => ({ ...c, status: statusOf(c, today), days_left: daysLeft(c.end, today) }));
    const heads = await db.collection(HEADS).find({}, { projection: { _id: 0 } }).toArray();
    const notifications = (await db.collection(NOTIFS).find({}).sort({ at: -1 }).limit(40).toArray()).map((n) => ({ ...n, id: String(n._id), _id: undefined }));
    return NextResponse.json({ ok: true, today, items, heads, notifications });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  try {
    const db = await getDb();
    const col = db.collection<Contract>(CONTRACTS);
    const now = new Date();
    const action = String(b.action || "");

    if (action === "read") {
      const id = String(b.id || "");
      if (!ObjectId.isValid(id)) return bad("Bad id.");
      await db.collection(NOTIFS).updateOne({ _id: new ObjectId(id) }, { $set: { read: true } });
      return NextResponse.json({ ok: true });
    }

    const nos = Array.isArray(b.employee_nos) ? (b.employee_nos as unknown[]).map(String).filter((x) => EMP.test(x)).slice(0, 300) : [];
    if (!nos.length) return bad("Tick at least one person.");
    const people = await col.find({ employee_no: { $in: nos } }).toArray();

    if (action === "sign") {
      let n = 0;
      for (const c of people) {
        if ((c as { sign_state?: string }).sign_state !== "draft") continue;
        await col.updateOne({ employee_no: c.employee_no }, {
          $set: { sign_state: "signed", signed_at: now },
          $push: { history: { action: "signed", type: c.type, start: c.start, end: c.end, at: now, by: str(b.by, 80) || "HR", note: "Contract signed" } } as never,
        });
        n++;
      }
      return NextResponse.json({ ok: true, count: n });
    }

    if (action === "hr_submit") {
      const decision = b.decision === "not_renew" ? "not_renew" : "renew";
      const reason = str(b.reason, 300);
      if (decision === "not_renew" && !reason) return bad("Give a reason for not renewing.");
      const newType = TYPES.includes(String(b.new_type) as never) ? String(b.new_type) : null;
      const newMonths = Number(b.new_months) > 0 && Number(b.new_months) <= 60 ? Math.round(Number(b.new_months)) : null;
      const heads = new Map((await db.collection(HEADS).find({}).toArray()).map((h) => [String(h.department), h]));
      const byHead = new Map<string, { head: Record<string, unknown> | undefined; names: string[]; nos: string[] }>();
      for (const c of people) {
        if (c.renewal?.state) continue;
        const h = heads.get(c.department) || heads.get("Management");
        await col.updateOne({ employee_no: c.employee_no }, {
          $set: {
            renewal: {
              state: "head", decision, new_type: decision === "renew" ? newType || c.type : null,
              new_months: decision === "renew" ? newMonths || DEFAULT_MONTHS[c.cls] || 6 : null, reason: reason || null,
              hr_by: str(b.by, 80) || "HR", hr_at: now, head_no: h?.head_no || null, head_name: h?.head_name || "Department head", head_title: h?.title || null,
            },
          },
        });
        const k = String(h?.head_no || "none");
        if (!byHead.has(k)) byHead.set(k, { head: h as Record<string, unknown> | undefined, names: [], nos: [] });
        byHead.get(k)!.names.push(c.name_en || c.employee_no);
        byHead.get(k)!.nos.push(c.employee_no);
      }
      for (const { head, names, nos: list } of byHead.values()) {
        await db.collection(NOTIFS).insertOne({
          to_no: head?.head_no || null, to_name: head?.head_name || "Department head", to_title: head?.title || null,
          kind: "contract_approval", text: `${list.length} contract ${decision === "renew" ? "renewal" : "end"}${list.length > 1 ? "s" : ""} to confirm: ${names.slice(0, 4).join(", ")}${names.length > 4 ? "…" : ""}`,
          employee_nos: list, at: now, read: false,
        });
      }
      return NextResponse.json({ ok: true, sent: [...byHead.values()].map((x) => ({ head: x.head?.head_name, count: x.nos.length })) });
    }

    if (action === "head_decide") {
      const approve = b.approve !== false;
      const note = str(b.note, 300) || null;
      let n = 0;
      for (const c of people) {
        if (c.renewal?.state !== "head") continue;
        if (approve) {
          await col.updateOne({ employee_no: c.employee_no }, { $set: { "renewal.state": "approved", "renewal.head_at": now, "renewal.head_note": note } });
        } else {
          await col.updateOne({ employee_no: c.employee_no }, {
            $set: { renewal: null },
            $push: { history: { action: "sent_back", type: c.type, start: c.start, end: c.end, at: now, by: c.renewal?.head_name || "Head", note } } as never,
          });
        }
        n++;
      }
      await db.collection(NOTIFS).insertOne({
        to_no: null, to_name: "HR", kind: "contract_head_decision",
        text: `${people[0]?.renewal?.head_name || "Head"} ${approve ? "approved" : "sent back"} ${n} contract${n === 1 ? "" : "s"}${approve ? " — ready to finalise" : ""}`,
        employee_nos: nos, at: now, read: false,
      });
      return NextResponse.json({ ok: true, count: n });
    }

    if (action === "finalise") {
      let n = 0;
      for (const c of people) {
        const r = c.renewal as Record<string, unknown> | null | undefined;
        if (r?.state !== "approved") continue;
        if (r.decision === "renew") {
          const type = String(r.new_type || c.type);
          const start = c.end ? nextDay(c.end) : todayPP();
          const end = type === "udc" ? null : addMonths(start, Number(r.new_months) || DEFAULT_MONTHS[c.cls] || 6);
          await col.updateOne({ employee_no: c.employee_no }, {
            $set: { type, start, end, renewal: null, last_action: "renewed", last_action_at: now },
            $push: { history: { action: "renewed", type, start, end, at: now, by: str(b.by, 80) || "HR", note: `HR ✓ ${r.hr_by || ""} · Head ✓ ${r.head_name || ""}` } } as never,
          });
          await db.collection("workforce_master").updateOne({ no: c.employee_no }, { $set: { contract_type: type === "fdc" ? "fixed" : type === "udc" ? "undefined" : type, updatedAt: now } });
        } else {
          await col.updateOne({ employee_no: c.employee_no }, {
            $set: { renewal: null, last_action: "not_renewed", last_action_at: now },
            $push: { history: { action: "not_renewed", type: c.type, start: c.start, end: c.end, at: now, by: str(b.by, 80) || "HR", note: String(r.reason || "") } } as never,
          });
        }
        n++;
      }
      return NextResponse.json({ ok: true, count: n });
    }
    return bad("Unknown action.");
  } catch (e) {
    return fail(e);
  }
}
