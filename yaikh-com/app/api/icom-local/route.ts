/* /api/icom-local — the demo team chat's own layer on top of the simulated Icom (Gamini 2026-12-22: "clean up the
 * group chat — show each request and its conversation").
 *
 * The simulated conversation (topics + messages) comes from the M4 demo service through /api/m1/sim/view and is
 * read-only there except for posting a message. This route keeps what the demo visitor changes themselves:
 *   • status changes on any topic (open → in progress → closed), shown as a system line in the thread;
 *   • new requests they open ("+ New request": title, type, linked person/line, priority);
 *   • messages in their own new requests.
 * Per visitor: the browser's own id (header x-icom-vid, kept in localStorage — the forwarded IP changes between
 * requests behind the proxy), else the Icom demo visitorId. 7-day window, collection `icom_local`. Demo data only.
 *
 *   GET  ?dept=hr                       → { ok, status: { [topic_id]: { status, at, by } }, topics: [...], messages: [...] }
 *   POST { action: "status", dept, topic_id, status, by }
 *   POST { action: "new", dept, title, type, ref, priority, by, text? }
 *   POST { action: "post", dept, topic_id, text, by }      (only for topics created here: id starts with "loc-")
 */
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { visitorId } from "@/lib/demo-icom";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COL = "icom_local";
const WINDOW = 7 * 864e5;
const STATUSES = new Set(["open", "in progress", "closed"]);
const PRIORITIES = new Set(["high", "normal", "low"]);
const vidOf = (req: Request) => { const h = (req.headers.get("x-icom-vid") || "").trim(); return /^[a-z0-9]{12,40}$/i.test(h) ? `b-${h}` : visitorId(req); };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const clip = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const code = (v: unknown) => clip(v, 24).replace(/[^\w .·-]/g, "") || "Me";

type Row = { vid: string; dept: string; kind: "status" | "topic" | "message"; topic_id: string; at: Date; by: string; status?: string; title?: string; type?: string; ref?: string; priority?: string; text?: string };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const dept = clip(u.searchParams.get("dept"), 20).toLowerCase();
  if (!dept) return bad("dept is required");
  const vid = vidOf(req);
  try {
    const db = await getDb();
    const rows = (await db.collection(COL).find({ vid, dept, at: { $gte: new Date(Date.now() - WINDOW) } }).sort({ at: 1 }).limit(500).toArray()) as unknown as Row[];
    const status: Record<string, { status: string; at: string; by: string }> = {};
    const topics: Record<string, unknown>[] = [];
    const messages: Record<string, unknown>[] = [];
    for (const r of rows) {
      const at = new Date(r.at).toISOString();
      if (r.kind === "status") {
        status[r.topic_id] = { status: r.status || "open", at, by: r.by };
        messages.push({ id: `ls-${r.topic_id}-${+new Date(r.at)}`, topic_id: r.topic_id, at, from_code: r.by, kind: "status", text: `Status: ${r.status}.`, local: true });
      } else if (r.kind === "topic") {
        topics.push({ id: r.topic_id, title: r.title, type: r.type, ref: r.ref || "", priority: r.priority || "normal", opened_by: r.by, opened_at: at, assigned_to: [], status: "open", last_at: at, last_message: "", unread: 0, messages_count: 0, local: true });
      } else if (r.kind === "message") {
        messages.push({ id: `lm-${r.topic_id}-${+new Date(r.at)}`, topic_id: r.topic_id, at, from_code: r.by, kind: "message", text: r.text, mine: true, local: true });
      }
    }
    for (const t of topics) {
      const mine = messages.filter((m) => m.topic_id === t.id && m.kind === "message");
      const last = mine[mine.length - 1];
      if (last) { t.last_at = last.at; t.last_message = `${last.from_code}: ${last.text}`; }
      t.messages_count = mine.length;
      if (status[String(t.id)]) t.status = status[String(t.id)].status;
    }
    return NextResponse.json({ ok: true, dept, status, topics, messages });
  } catch (e) {
    return NextResponse.json({ ok: true, dept, status: {}, topics: [], messages: [], note: e instanceof Error ? e.message : "store unavailable" });
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("invalid JSON"); }
  const dept = clip(b.dept, 20).toLowerCase();
  const action = clip(b.action, 10);
  if (!dept) return bad("dept is required");
  const vid = vidOf(req);
  const by = code(b.by);
  const now = new Date();
  let row: Row;
  if (action === "status") {
    const st = clip(b.status, 20).toLowerCase();
    const tid = clip(b.topic_id, 60);
    if (!tid || !STATUSES.has(st)) return bad("topic_id and a valid status are required");
    row = { vid, dept, kind: "status", topic_id: tid, at: now, by, status: st };
  } else if (action === "new") {
    const title = clip(b.title, 120);
    if (!title) return bad("title is required");
    const pr = clip(b.priority, 10).toLowerCase();
    row = { vid, dept, kind: "topic", topic_id: `loc-${dept}-${now.getTime()}`, at: now, by, title, type: clip(b.type, 40), ref: clip(b.ref, 40), priority: PRIORITIES.has(pr) ? pr : "normal" };
  } else if (action === "post") {
    const tid = clip(b.topic_id, 60);
    const text = String(b.text ?? "").trim().slice(0, 1000);
    if (!tid.startsWith("loc-") || !text) return bad("a local topic_id and text are required");
    row = { vid, dept, kind: "message", topic_id: tid, at: now, by, text };
  } else {
    return bad("unknown action");
  }
  try {
    const db = await getDb();
    await db.collection(COL).insertOne(row);
    if (action === "new") {
      const first = String(b.text ?? "").trim().slice(0, 1000);
      if (first) await db.collection(COL).insertOne({ vid, dept, kind: "message", topic_id: row.topic_id, at: new Date(now.getTime() + 1), by, text: first });
    }
    return NextResponse.json({ ok: true, topic_id: row.topic_id });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "store unavailable", 503);
  }
}
