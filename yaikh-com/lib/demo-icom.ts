/* Icom (department team chats + Big Brain's PA chats) for the demo, served from the demo snapshot when the M4 demo
 * service is not set (2026-12-21). Views: topics | chat | thread | post.
 *  • topics/chat/thread → the snapshot's simulated conversation (8–50 messages over the last 3 days, TEST FACTORY
 *    role codes only), dates kept current, plus this visitor's own posts.
 *  • post → stores the visitor's message (demo collection `icom_demo_posts`, 2-day window, per visitor) and adds a
 *    reply from that department's PA, worded by the M4 over the PA's own demo records; a short local reply otherwise.
 * Demo data only. */

import crypto from "crypto";
import { getDb } from "@/lib/mongo";
import { paQueryOnM4 } from "@/lib/ai-chat";
import { langOf } from "@/lib/ai-host";
import { snapshot, shifted, relabelMessages, timeLabel, dayLabelOf } from "@/lib/demo-snapshot";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Post = { vid: string; dept: string; topic_id: string | null; stage: string | null; at: Date; from_code: string; text: string; kind: string; mine: boolean; name_label?: string; level?: string; initials?: string };

const PA_OF_DEPT: Record<string, string> = { fc: "fc", finance: "accounting" };
const PA_LABEL: Record<string, string> = {
  "4dp": "4DP PA", ypi: "YPI PA", mrp: "MRP PA", fc: "FC PA", ce: "CE PA", production: "Production PA", qa: "QA PA", ytm: "YTM PA",
  hr: "HR PA", admin: "Admin PA", csr: "CSR PA", shipping: "Shipping PA", accounting: "Accounting PA", social: "Social PA",
};
const ACK: Record<"km" | "zh" | "en", (who: string) => string> = {
  en: (who) => `${who}: Noted — I'm checking it in Yai now and will update this thread.`,
  km: (who) => `${who}: បានទទួល — ខ្ញុំកំពុងពិនិត្យក្នុង Yai ហើយនឹងប្រាប់នៅក្នុងការសន្ទនានេះ។`,
  zh: (who) => `${who}：收到——我正在 Yai 里核对，稍后在这里更新。`,
};

export const visitorId = (req: Request) => {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  return crypto.createHash("sha256").update(`${ip}|${req.headers.get("user-agent") || ""}`).digest("hex").slice(0, 16);
};

async function postsFor(vid: string, dept: string, topicId: string | null, stage: string | null): Promise<Post[]> {
  try {
    const db = await getDb();
    const f: Record<string, unknown> = { vid, dept, at: { $gte: new Date(Date.now() - 2 * 864e5) } };
    if (topicId) f.topic_id = topicId;
    if (stage) f.stage = stage;
    return (await db.collection("icom_demo_posts").find(f).sort({ at: 1 }).limit(200).toArray()) as unknown as Post[];
  } catch {
    return [];
  }
}

const asMessage = (p: Post, i: number) => {
  const ms = new Date(p.at).getTime();
  return {
    id: `v-${ms}-${i}`, at: new Date(ms).toISOString(), time: timeLabel(ms), day_label: dayLabelOf(ms),
    from_code: p.from_code, name_label: p.name_label || p.from_code, level: p.level || (p.mine ? "manager" : "officer"),
    initials: p.initials || p.from_code.replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase(), text: p.text, kind: p.kind || "message",
    topic_id: p.topic_id, mine: p.mine, role: p.name_label,
  };
};

function baseView(dept: string, view: string, ident: string): Json | null {
  const s = snapshot();
  if (!s) return null;
  const v = s.icom[`${dept}|${view}|${ident}`] || (view === "thread" ? s.icom[`${dept}|chat|${ident}`] : null);
  return v ? shifted(v) : null;
}

export async function icomView(q: Record<string, Json>, vid: string): Promise<Json | null> {
  const view = String(q.view || "topics");
  const dept = String(q.dept || "").toLowerCase();
  const topicId = q.topic_id ? String(q.topic_id) : null;
  const stage = q.stage ? String(q.stage) : null;
  if (!dept) return null;

  if (view === "topics") {
    const v = baseView(dept, "topics", "all");
    if (!v) return null;
    // the visitor's latest post moves its topic's last line
    const mine = await postsFor(vid, dept, null, null);
    for (const p of mine) {
      const t = (v.topics || []).find((x: Json) => x.id === p.topic_id);
      if (t) { t.last_message = `${p.from_code}: ${p.text}`; t.last_at = new Date(p.at).toISOString(); t.messages_count = (t.messages_count || 0) + 1; }
    }
    return v;
  }

  if (view === "chat" || view === "thread") {
    const v = baseView(dept, view, topicId || stage || "all");
    if (!v) return null;
    const extra = (await postsFor(vid, dept, topicId, stage)).map(asMessage);
    const msgs = relabelMessages([...(v.messages || v.rows || []), ...extra]);
    if (v.messages) v.messages = msgs;
    if (view === "thread") v.rows = msgs;
    return v;
  }

  if (view === "post") {
    const text = String(q.text || "").trim().slice(0, 1000);
    if (!text) return { ok: false, error: "Empty message." };
    const base = baseView(dept, topicId ? (dept === "bigbrain" ? "thread" : "chat") : "chat", topicId || stage || "all");
    const me = String(q.from_code || base?.me || "Big Brain");
    const now = Date.now();
    const posts: Post[] = [{ vid, dept, topic_id: topicId, stage, at: new Date(now), from_code: me, text, kind: "message", mine: true, name_label: me }];

    // Which PA answers: Big Brain's direct thread → that PA; a department chat → the department's PA.
    const dm = topicId && /^bigbrain-dm-/.test(topicId) ? topicId.replace(/^bigbrain-dm-/, "") : null;
    const paSlug = dm || (dept !== "bigbrain" ? PA_OF_DEPT[dept] || dept : null);
    const who = paSlug ? PA_LABEL[paSlug] || `${paSlug.toUpperCase()} PA` : "Big Brain";
    let reply = "";
    if (paSlug) {
      try {
        const a = await paQueryOnM4(paSlug, text, [], 35000);
        if (a?.text) reply = a.text.trim();
      } catch { /* short reply below */ }
    }
    const lang = langOf(text);
    posts.push({
      vid, dept, topic_id: topicId, stage, at: new Date(now + 1000), from_code: who, kind: "message", mine: false,
      text: reply || ACK[lang](who).replace(/^[^:：]+[:：]\s*/, ""), name_label: who, level: "pa", initials: who.replace(/ PA$/, "").slice(0, 2).toUpperCase(),
    });
    try {
      const db = await getDb();
      await db.collection("icom_demo_posts").insertMany(posts);
    } catch (err) {
      console.error("[demo-icom] post not stored:", err instanceof Error ? err.message : String(err));
    }
    const after = await icomView({ ...q, view: dept === "bigbrain" ? "thread" : "chat" }, vid);
    if (after) return { ...after, ok: true, posted: true };
    return { ok: true, posted: true, messages: posts.map(asMessage), rows: posts.map(asMessage) };
  }
  return null;
}
