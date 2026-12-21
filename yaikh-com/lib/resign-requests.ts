/* Staff resignation requests (My Resignation, Gamini 2026-12-21) as HR approvals in the PA task feed (My Task Agent,
 * HR PA, Big Brain). Read-only here; the decision is made in Settings › Resign → Resignation requests. */
import { getDb } from "@/lib/mongo";

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function withResignTasks<T extends R>(skills: T, pa: string): Promise<T> {
  if (!skills || !["hr", "all"].includes(pa)) return skills;
  try {
    const db = await getDb();
    const items = await db.collection("hr_resign_requests").find({ status: { $in: ["pending_supervisor", "pending_hr"] } }, { projection: { _id: 0 } }).sort({ createdAt: 1 }).limit(50).toArray();
    if (!items.length) return skills;
    const extra = items.map((it) => ({
      id: `resign-${it.no}`, dept: "hr", kind: "approval",
      title: `Approve resignation — ${it.no}: ${it.name_en} (${it.department}${it.line ? ` · ${it.line}` : ""}), last day ${it.last_day} · ${it.status === "pending_supervisor" ? `waiting supervisor ${it.supervisor?.name || ""}`.trim() : "waiting HR"}`,
      due: it.last_day, priority: "high", status: "open", from: "self-service", requester: it.name_en, refs: [it.no, it.employee_no],
      link: "/dashboard/hr-resign?tab=requests",
    }));
    const have = new Set((skills.tasks || []).map((t: R) => t.id));
    const tasks = [...extra.filter((t) => !have.has(t.id)), ...(skills.tasks || [])];
    return { ...skills, tasks, tasks_count: tasks.length, approvals_count: (Number(skills.approvals_count) || 0) + extra.length };
  } catch {
    return skills;
  }
}
