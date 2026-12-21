/* pa/skills from the demo's own records (2026-12-21) — used when the M4 demo service (DEMO_AI_BASE) is not set or
 * does not answer, so a PA's Task view never says "the task feed is not reachable".
 * Source: the yaikh-com Mongo `pa_tasks` collection (the same records the PA pills count), demo data only.
 * Shape = the guard's /pa/skills: { ok, pa, as_of, simulated, badge, tasks[], tasks_count, approvals_count,
 * alerts[], reminders[], forecasts[] }; pa "all" = Big Brain (every department, each item carries dept). */

import { getDb } from "@/lib/mongo";

type T = { _id: unknown; pa?: string; pill?: string; item_id?: string; summary?: string; origin_pa?: string; requester?: string; status?: string; created_at?: Date | string; deadline?: Date | string };

const ymd = (d?: Date | string) => {
  if (!d) return null;
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? null : x.toISOString().slice(0, 10);
};

/** Accounting / HR / Admin / CSR keep their work in their own collections: read it through their own
 * /api/notifications routes (counts per topic, then the open items) and turn it into pa_tasks-shaped rows. */
async function staticRows(pa: string, origin: string): Promise<T[]> {
  const get = async (u: string) => {
    try { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; }
  };
  const c = await get(`${origin}/api/notifications/${pa}`);
  const topics = Object.entries((c?.counts || {}) as Record<string, number>).filter(([, n]) => Number(n) > 0).map(([k]) => k);
  const lists = await Promise.all(topics.map((t) => get(`${origin}/api/notifications/${pa}/items?topic=${encodeURIComponent(t)}`)));
  const out: T[] = [];
  lists.forEach((l, i) => (l?.items || []).slice(0, 10).forEach((x: Record<string, any>, j: number) => out.push({
    _id: x._id || `${pa}-${i}-${j}`, pa, pill: topics[i], item_id: x.no || x.title || "",
    summary: String(x.description || x.note || x.purpose || x.summary || x.subject || "").slice(0, 120),
    origin_pa: x.dept || pa, requester: x.requester?.name || x.requester || "", status: x.status || "pending",
    created_at: x.created_at || x.date, deadline: x.deadline || x.due || x.date,
  })));
  return out;
}

export async function localSkills(paRaw: string, origin = "") {
  const pa = String(paRaw || "all").toLowerCase();
  const now = Date.now();
  const empty = { ok: true, pa, as_of: new Date().toISOString(), simulated: true, source: "records", badge: 0, tasks: [], tasks_count: 0, approvals_count: 0, alerts: [], reminders: [], forecasts: [] };
  let rows: T[] = [];
  try {
    const db = await getDb();
    rows = (await db
      .collection("pa_tasks")
      .find({ ...(pa === "all" ? {} : { pa }), status: { $in: ["pending", "in_progress"] } })
      .sort({ deadline: 1, created_at: 1 })
      .limit(pa === "all" ? 120 : 60)
      .toArray()) as unknown as T[];
  } catch (err) {
    console.error("[pa-skills-local]", err instanceof Error ? err.message : String(err));
    return empty;
  }
  if (!rows.length && origin && ["accounting", "hr", "admin", "csr"].includes(pa)) rows = await staticRows(pa, origin);
  if (!rows.length) return empty;

  const link = (p?: string) => `/dashboard/${p || pa}`;
  const tasks = rows.map((t) => {
    const due = ymd(t.deadline);
    const late = t.deadline ? new Date(t.deadline).getTime() < now : false;
    return {
      id: String(t._id),
      dept: t.pa,
      title: `${t.pill || "Task"} — ${t.item_id || ""}${t.summary ? `: ${t.summary}` : ""}`.trim(),
      due,
      priority: late ? "high" : "normal",
      status: t.status,
      from: t.origin_pa || null,
      requester: t.requester || null,
      refs: t.item_id ? [t.item_id] : [],
      link: link(t.pa),
    };
  });
  const overdue = rows.filter((t) => t.deadline && new Date(t.deadline).getTime() < now);
  const alerts = overdue.slice(0, 12).map((t) => {
    const days = Math.max(1, Math.round((now - new Date(t.deadline as Date).getTime()) / 864e5));
    return { id: `late-${String(t._id)}`, dept: t.pa, label: `${t.item_id || t.pill} — ${t.pill || "task"} overdue ${days} day${days > 1 ? "s" : ""}`, count: 1, severity: days > 3 ? "red" : "amber", refs: t.item_id ? [t.item_id] : [], link: link(t.pa) };
  });
  const week = now + 7 * 864e5;
  const reminders = rows
    .filter((t) => t.deadline && new Date(t.deadline).getTime() >= now && new Date(t.deadline).getTime() <= week)
    .slice(0, 12)
    .map((t) => ({ id: `due-${String(t._id)}`, dept: t.pa, type: "deadline", title: `${t.pill || "Task"} — ${t.item_id || ""}`.trim(), when: ymd(t.deadline), time: null, from: t.origin_pa || null, refs: t.item_id ? [t.item_id] : [], link: link(t.pa) }));
  const byPill: Record<string, number> = {};
  rows.forEach((t) => { const k = pa === "all" ? String(t.pa || "other").toUpperCase() : t.pill || "Other"; byPill[k] = (byPill[k] || 0) + 1; });
  const keys = Object.keys(byPill).sort((a, b) => byPill[b] - byPill[a]).slice(0, 8);
  const forecasts = [{
    id: `${pa}-open-work`, dept: pa === "all" ? null : pa, metric: "Open work", value: rows.length, unit: "items", trend: "flat",
    text: `${rows.length} open item${rows.length > 1 ? "s" : ""}${overdue.length ? `, ${overdue.length} overdue` : ""} — most in ${keys[0]} (${byPill[keys[0]]}).`,
    chart: { type: "bar", x: keys, y: keys.map((k) => byPill[k]), unit: "items" }, link: link(),
  }];
  return { ...empty, badge: alerts.filter((a) => a.severity === "red").length, tasks, tasks_count: tasks.length, approvals_count: tasks.filter((t) => /approv/i.test(t.title)).length, alerts, reminders, forecasts };
}

/** A head's decision on one demo task (approve / reject / done) — marks the pa_tasks record so the Task view updates. */
export async function localTaskAction(taskId: string, action: string, by?: string) {
  const { ObjectId } = await import("mongodb");
  const act = String(action || "").toLowerCase();
  if (!["approve", "reject", "done"].includes(act) || !ObjectId.isValid(String(taskId))) return { ok: false, error: "Unknown task or action." };
  try {
    const db = await getDb();
    const r = await db.collection("pa_tasks").updateOne(
      { _id: new ObjectId(String(taskId)) },
      { $set: { status: "done", decision: act, decided_by: by || "boss", decided_at: new Date() } },
    );
    return { ok: r.matchedCount > 0, action: act };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
