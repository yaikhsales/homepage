/* /api/accounting/queue — i Accounting's view of the department bills.
 *
 *   GET ?summary=1               → { counts: { pr: {verify, approve, pay, history}, …, shop: {verify, history} } }
 *   GET ?topic=pr&step=verify[&kind=…] → { items: [row, …] }   (topic shop: step verify|history)
 *
 *   POST { topic, id, action, by?, method?, ref?, note? }
 *        action verify | approve | pay | reject   (pay needs method cash|bank)
 *        action delivered (topic shop, result ok|short) — the receiving check
 *   POST { create: true, topic: sr|tax|voucher, kind, who, dept?, description, amount }
 *        → raises a request that has no department module yet
 *
 * See lib/accounting-queue.ts for how each topic maps onto its collection.
 */

import { NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import { getDb } from "@/lib/mongo";
import {
  TOPICS, STEPS, REQUEST_PREFIX, VOUCHER_KINDS, TAX_KINDS,
  stageOf, rowOf, type Step,
} from "@/lib/accounting-queue";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SHOP_STATUSES = ["finance_approved", "paid"];
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const clean = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams;
    const db = await getDb();

    if (q.get("summary")) {
      const counts: Record<string, Record<string, number>> = {};
      for (const t of Object.values(TOPICS)) {
        const docs = await db.collection(t.collection)
          .find(t.filter ?? {}, { projection: { status: 1, acct: 1, kind: 1 } }).limit(2000).toArray();
        const blank = () => ({ verify: 0, approve: 0, pay: 0, history: 0 } as Record<string, number>);
        counts[t.key] = blank();
        for (const d of docs) {
          const st = stageOf(t, d);
          counts[t.key][st]++;
          // Vouchers are shown per kind, so count each kind too.
          if (t.key === "voucher" && d.kind) (counts[`voucher:${d.kind}`] ??= blank())[st]++;
        }
      }
      const shop = await db.collection("purchase_requests")
        .find({ status: { $in: SHOP_STATUSES } }, { projection: { acct: 1 } }).limit(2000).toArray();
      counts.shop = {
        verify: shop.filter((d) => !d.acct?.delivery).length,
        history: shop.filter((d) => d.acct?.delivery).length,
      };
      return NextResponse.json({ ok: true, counts });
    }

    const topicKey = q.get("topic") || "";
    const step = (q.get("step") || "verify") as Step;
    if (!STEPS.includes(step)) return bad("unknown step");

    if (topicKey === "shop") {
      const docs = await db.collection("purchase_requests")
        .find({ status: { $in: SHOP_STATUSES }, "acct.delivery": { $exists: step === "history" } })
        .sort({ date: -1, createdAt: -1 }).limit(200).toArray();
      return NextResponse.json({ ok: true, items: docs.map((d) => rowOf(TOPICS.pr, d)) });
    }

    const t = TOPICS[topicKey];
    if (!t) return bad("unknown topic");
    const kind = clean(q.get("kind"), 60);
    const docs = await db.collection(t.collection)
      .find({ ...(t.filter ?? {}), ...(kind ? { kind } : {}) }).sort({ date: -1, createdAt: -1 }).limit(500).toArray();
    const items = docs.filter((d) => stageOf(t, d) === step).slice(0, 200).map((d) => rowOf(t, d));
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return bad(err instanceof Error ? err.message : String(err), 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const db = await getDb();
    const now = new Date();
    const by = clean(body.by, 80) || "Accountant";

    // Raise a new request (Service Request, Tax & Accounting, Voucher).
    if (body.create) {
      const topic = clean(body.topic, 20);
      const prefix = REQUEST_PREFIX[topic];
      if (!prefix) return bad("unknown topic");
      const kind = clean(body.kind, 60);
      if (topic === "voucher" && !VOUCHER_KINDS.includes(kind)) return bad("unknown voucher kind");
      if (topic === "tax" && !TAX_KINDS.includes(kind)) return bad("unknown request kind");
      const who = clean(body.who, 80);
      const description = clean(body.description, 400);
      const amount = Number(body.amount);
      if (!who || !description || !Number.isFinite(amount) || amount < 0) {
        return bad("who, description and amount are required");
      }
      const col = db.collection("accounting_requests");
      const year = now.getFullYear();
      const last = await col.find({ no: { $regex: `^${prefix}-${year}-` } }).sort({ no: -1 }).limit(1).toArray();
      const n = parseInt(last[0]?.no?.match(/(\d+)$/)?.[1] ?? "0", 10) + 1;
      const doc = {
        no: `${prefix}-${year}-${String(n).padStart(3, "0")}`,
        topic, kind, requester: who, dept: clean(body.dept, 40), description,
        amount, currency: "USD", status: "submitted",
        date: now.toISOString().slice(0, 10), createdAt: now, updatedAt: now,
      };
      const r = await col.insertOne(doc);
      return NextResponse.json({ ok: true, id: r.insertedId, item: rowOf(TOPICS[topic], { ...doc, _id: r.insertedId }) });
    }

    const topicKey = clean(body.topic, 20);
    const action = clean(body.action, 20);
    if (!ObjectId.isValid(String(body.id))) return bad("bad id");
    const _id = new ObjectId(String(body.id));

    // Shop Request: the accountant's receiving check on a purchase.
    if (topicKey === "shop") {
      if (action !== "delivered") return bad("unknown action");
      const result = body.result === "short" ? "short" : "ok";
      const r = await db.collection("purchase_requests").updateOne(
        { _id, status: { $in: SHOP_STATUSES }, "acct.delivery": { $exists: false } },
        { $set: { "acct.delivery": { result, by, at: now, note: clean(body.note, 300) }, updatedAt: now } },
      );
      if (!r.matchedCount) return bad("already checked or not found", 409);
      return NextResponse.json({ ok: true });
    }

    const t = TOPICS[topicKey];
    if (!t) return bad("unknown topic");
    const col = db.collection(t.collection);
    const doc = await col.findOne({ _id, ...(t.filter ?? {}) });
    if (!doc) return bad("not found", 404);
    const stage = stageOf(t, doc);

    const next: Record<string, { from: Step[]; to: Step }> = {
      verify: { from: ["verify"], to: "approve" },
      approve: { from: ["approve"], to: "pay" },
      pay: { from: ["pay"], to: "history" },
      reject: { from: ["verify", "approve", "pay"], to: "history" },
    };
    const move = next[action];
    if (!move) return bad("unknown action");
    if (!move.from.includes(stage)) return bad(`this request is at ${stage}, not ${action}`, 409);

    const set: Document = {
      "acct.stage": move.to,
      status: t.statusAfter[action as keyof typeof t.statusAfter],
      updatedAt: now,
      [`acct.${action}`]: { by, at: now, note: clean(body.note, 300) },
    };
    if (action === "pay") {
      const method = body.method === "bank" ? "bank" : body.method === "cash" ? "cash" : "";
      if (!method) return bad("choose Cashier payout or Bank transfer");
      set["acct.pay"] = { by, at: now, method, ref: clean(body.ref, 80), note: clean(body.note, 300) };
      if (t.key === "hr") set.paidVia = method === "bank" ? "Bank Transfer" : "Cash";
    }
    // Only move it if nobody else moved it first.
    const r = await col.updateOne({ _id, updatedAt: doc.updatedAt }, { $set: set });
    if (!r.matchedCount) return bad("changed by someone else, reload", 409);
    return NextResponse.json({ ok: true, stage: move.to });
  } catch (err) {
    return bad(err instanceof Error ? err.message : String(err), 500);
  }
}
