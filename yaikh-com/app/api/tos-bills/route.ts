/* /api/tos-bills — YHR TOS (Tax on Salary) bill: ONE bill a month for the whole company (Direct + Indirect),
 * Gamini 2026-12-17, demo TEST FACTORY CO LTD.
 *
 * The figures come from Payroll (the final payment of each group: direct:p2, indirect:m — approved lines), so the TOS
 * bill matches Payroll to the cent. The page works them out; this API keeps the bill and its journey:
 *   Draft → Sent to Accounting (i Accounting → Tax & Accounting → Tax Request, TX-YYYY-NNN in `accounting_requests`)
 *         → Accounting verified / approved → Booked in IEWS (demo) → Filed on GDT (demo).
 * Demo: IEWS and GDT are NOT called — those two steps are only recorded here and labelled "demo".
 *
 * Mongo `tos_bills`: { no: TOS-YYYY-MM, ym, status: draft|sent, totals (frozen when sent), rate, due, tx_no, sent_by, sent_at,
 *   iews: { ref, at, by } | null, gdt: { ref, at, by } | null, history: [{ at, by, step, note }] }
 *
 *   GET ?ym=YYYY-MM   → { ok, ym, today, due, item | null, acct: { no, status, updatedAt } | null }
 *   POST { ym, action: "send", by, totals }  → creates TX request; refused if already sent (unless Accounting rejected it)
 *   POST { ym, action: "iews" | "gdt", by }  → demo steps (IEWS after Accounting verified; GDT after IEWS)
 */
import { NextResponse } from "next/server";
import type { Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import { todayPP } from "@/lib/contracts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BILLS = "tos_bills";
const REQS = "accounting_requests";
const YM = /^\d{4}-\d{2}$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const fail = (e: unknown) => NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const str = (v: unknown, n = 80) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : 0);
const label = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
/** Monthly TOS is declared and paid by the 25th of the next month. */
function dueOf(ym: string) {
  const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  return m === 12 ? `${y + 1}-01-25` : `${y}-${String(m + 1).padStart(2, "0")}-25`;
}
const ACCT_OK = new Set(["verified", "approved", "paid"]);

async function state(db: Awaited<ReturnType<typeof getDb>>, ym: string) {
  const item = await db.collection(BILLS).findOne({ ym }, { projection: { _id: 0 } });
  const acct = item?.tx_no ? await db.collection(REQS).findOne({ no: item.tx_no }, { projection: { _id: 0, no: 1, status: 1, updatedAt: 1 } }) : null;
  return { item, acct };
}

export async function GET(req: Request) {
  try {
    const ym = new URL(req.url).searchParams.get("ym") || "";
    if (!YM.test(ym)) return bad("ym=YYYY-MM is required");
    const db = await getDb();
    const { item, acct } = await state(db, ym);
    return NextResponse.json({ ok: true, ym, today: todayPP(), due: dueOf(ym), item, acct });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return bad("JSON body required");
    const ym = str(b.ym, 7), action = str(b.action, 10), by = str(b.by, 60) || "Payroll clerk";
    if (!YM.test(ym)) return bad("ym=YYYY-MM is required");
    const db = await getDb();
    const col = db.collection(BILLS);
    const now = new Date();
    const { item, acct } = await state(db, ym);

    if (action === "send") {
      if (item?.status === "sent" && acct?.status !== "rejected") return bad(`Already sent to Accounting as ${item.tx_no}.`, 409);
      const t = (b.totals || {}) as Document;
      const totals = {
        people: Math.max(0, Math.round(num(t.people))), payers: Math.max(0, Math.round(num(t.payers))),
        gross: num(t.gross), base_khr: Math.round(num(t.base_khr)), tos_khr: Math.round(num(t.tos_khr)), tos: num(t.tos),
        direct_tos: num(t.direct_tos), indirect_tos: num(t.indirect_tos), rate: num(t.rate) || 4100,
      };
      if (!totals.people) return bad("No payroll lines to bill.");
      const year = now.getFullYear();
      const last = await db.collection(REQS).find({ no: { $regex: `^TX-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
      const n = parseInt(String(last[0]?.no || "").match(/(\d+)$/)?.[1] ?? "0", 10) + 1;
      const tx = `TX-${year}-${String(n).padStart(3, "0")}`;
      const due = dueOf(ym);
      await db.collection(REQS).insertOne({
        no: tx, topic: "tax", kind: "Tax on Salary", requester: "HR · Payroll", dept: "HR",
        description: `Tax on Salary (TOS) ${label(ym)} — ${totals.payers} of ${totals.people} staff pay TOS · KHR ${totals.tos_khr.toLocaleString("en-US")} at ${totals.rate} ៛/$ · due ${due} · → IEWS accounting (demo) → GDT filing (demo)`,
        amount: totals.tos, currency: "USD", amount_khr: totals.tos_khr, status: "submitted", tos_no: `TOS-${ym}`, ym,
        date: now.toISOString().slice(0, 10), createdAt: now, updatedAt: now, demo: true,
      });
      const hist = { at: now, by, step: "sent", note: `${tx} · KHR ${totals.tos_khr.toLocaleString("en-US")}` };
      await col.updateOne({ ym }, {
        $set: { no: `TOS-${ym}`, ym, status: "sent", totals, rate: totals.rate, due, tx_no: tx, sent_by: by, sent_at: now, iews: null, gdt: null, updatedAt: now },
        $setOnInsert: { createdAt: now }, $push: { history: hist } as never,
      }, { upsert: true });
      return NextResponse.json({ ok: true, ...(await state(db, ym)) });
    }

    if (action === "iews" || action === "gdt") {
      if (!item || item.status !== "sent") return bad("Send the TOS bill to Accounting first.");
      if (action === "iews") {
        if (!acct || !ACCT_OK.has(String(acct.status))) return bad("Accounting has not verified the Tax Request yet.");
        if (item.iews) return bad("Already booked in IEWS.", 409);
      } else {
        if (!item.iews) return bad("Book it in IEWS first.");
        if (item.gdt) return bad("Already filed.", 409);
      }
      const ref = action === "iews" ? `IEWS-DEMO-P-TOS-${ym.replace("-", "")}` : `GDT-DEMO-${ym.replace("-", "")}-${String(Math.abs(hash(item.tx_no))).slice(0, 6)}`;
      const step = { ref, at: now, by, demo: true };
      await col.updateOne({ ym }, { $set: { [action]: step, updatedAt: now }, $push: { history: { at: now, by, step: action, note: `${ref} (demo — nothing sent)` } } as never });
      return NextResponse.json({ ok: true, ...(await state(db, ym)) });
    }
    return bad("unknown action");
  } catch (e) { return fail(e); }
}

function hash(s: string) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
