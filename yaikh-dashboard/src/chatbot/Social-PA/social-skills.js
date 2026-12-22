/* Social PA skills (2026-12-22): answers from the same records as the Social PA's chips and Task view — the comment
 * lists per platform (/api/notifications/social/items, the chip counts) and the PA's feed (/api/m1/pa/skills: tasks,
 * posts to approve, alerts, content calendar, forecasts). Same shape as CSR-PA/csr-skills.js, 6 languages
 * (social-i18n.js). The Social PA has no page of its own, so "Open →" goes to the Agent Collective. Fake demo data. */
import { getJ, ppToday, dShort } from "../pa-skill-kit";
import { makePaAnswer, paFeed, bulletsOf } from "../pa-answer-runner";
import { tr } from "./social-i18n";

const bullets = bulletsOf(tr);
const clip = (s, n = 70) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const feed = () => paFeed("social");
const PLATS = ["TikTok", "Facebook", "YouTube", "Instagram", "LinkedIn"];
const comments = async (p) => { const d = await getJ(`/api/notifications/social/items?topic=${encodeURIComponent(`${p} comments`)}`, 30e3); if (!d?.ok || !Array.isArray(d.items)) throw new Error("records not read"); return d.items; }; // never a false "0"
const unreplied = (x) => Number((String(x.description || "").match(/(\d+)/) || [])[1] || 0);
const late = (x) => x.deadline && Date.parse(x.deadline) < Date.now();
const LINK = { fn: "Agent Collective · Social PA", path: "" };

function platformSkill(p) {
  return async (L) => {
    const xs = await comments(p);
    const lines = xs.map((x) => `${late(x) ? "⚠️ " : ""}${x.no} · ${clip(x.description, 70)} · ${x.dept || ""} · ${x.requester?.name || "—"} · ${x.status}${x.deadline ? ` · due ${String(x.deadline).slice(0, 10)}` : ""}`);
    return { text: `💬 **${tr(L, "platTitle", { p, n: xs.length, c: xs.reduce((s, x) => s + unreplied(x), 0), late: xs.filter(late).length })}**\n${bullets(L, lines, 10)}`, ...LINK };
  };
}
const SK = {
  tiktok: platformSkill("TikTok"), facebook: platformSkill("Facebook"), youtube: platformSkill("YouTube"), instagram: platformSkill("Instagram"), linkedin: platformSkill("LinkedIn"),
  async allComments(L) {
    const all = await Promise.all(PLATS.map(comments));
    const lines = PLATS.map((p, i) => `${p}: ${all[i].length} posts · ${all[i].reduce((s, x) => s + unreplied(x), 0)} unreplied comments`);
    return { text: `💬 **${tr(L, "allTitle", { n: all.flat().length, c: all.flat().reduce((s, x) => s + unreplied(x), 0) })}**\n${bullets(L, lines)}`, ...LINK };
  },
  async tasks(L) {
    const s = await feed(); const xs = s?.tasks || [];
    return { text: `✅ **${tr(L, "taskTitle", { n: xs.length, a: s?.approvals_count ?? xs.filter((x) => x.kind === "approval").length })}**\n${bullets(L, xs.map((x) => `${x.priority === "high" ? "⚠️ " : ""}${clip(x.title, 110)}${x.due ? ` · due ${x.due}` : ""}`), 10)}`, ...LINK };
  },
  async alerts(L) {
    const s = await feed(); const al = s?.alerts || [];
    return { text: `🚨 **${tr(L, "alertTitle", { n: al.length, r: al.filter((a) => a.severity === "red").length })}**\n${bullets(L, al.map((a) => `${a.severity === "red" ? "🔴" : "🟠"} ${clip(a.label, 110)}`), 10)}`, ...LINK };
  },
  async reminders(L) {
    const s = await feed(); const xs = s?.reminders || [];
    return { text: `📅 **${tr(L, "remTitle", { n: xs.length })}**\n${bullets(L, xs.map((r) => `${r.when}${r.time ? ` ${r.time}` : ""} · ${clip(r.title, 100)}`), 10)}`, ...LINK };
  },
  async forecasts(L) {
    const s = await feed(); const xs = s?.forecasts || [];
    return { text: `📈 **${tr(L, "fcTitle", { n: xs.length })}**\n${bullets(L, xs.map((f) => clip(f.text || `${f.metric}: ${f.value} ${f.unit || ""}`, 120)), 6)}`, ...LINK };
  },
  async overview(L) {
    const [all, s] = await Promise.all([Promise.all(PLATS.map(comments)), feed()]);
    const xs = s?.tasks || [];
    return { text: [
      `📣 **${tr(L, "ovTitle", { d: dShort(ppToday()) })}**`,
      `• ${tr(L, "ovCom", { n: all.flat().length, c: all.flat().reduce((t, x) => t + unreplied(x), 0) })}`,
      ...PLATS.map((p, i) => `• ${p}: ${all[i].length}`),
      `• ${tr(L, "ovTask", { n: xs.length, a: xs.filter((x) => x.kind === "approval").length, al: (s?.alerts || []).length })}`,
    ].join("\n"), ...LINK };
  },
};

/* Question → skill, in English, Khmer, Chinese, Vietnamese, Tagalog and Malay; the first match wins. */
const ROUTES = [
  ["tiktok", /tik ?tok|抖音/], ["facebook", /facebook|\bfb\b|ហ្វេសប៊ុក|脸书/], ["youtube", /you ?tube|យូធូប/], ["instagram", /instagram|\big\b/], ["linkedin", /linked ?in|领英/],
  ["tasks", /tasks?|approv|post(s)? to|កិច្ចការ|អនុម័ត|任务|审批|nhiệm vụ|phê duyệt|gawain|aprubahan|tugas|kelulusan|lulus/],
  ["alerts", /alerts?|urgent|warning|ការជូនដំណឹង|预警|cảnh báo|alerto|amaran/],
  ["reminders", /remind|calendar|schedule|plan|ការរំលឹក|ប្រតិទិន|提醒|日历|计划|nhắc|lịch|paalala|kalendaryo|peringatan|jadual|kalendar/],
  ["forecasts", /forecast|trend|predict|ព្យាករណ៍|预测|趋势|dự báo|pagtataya|ramalan/],
  ["allComments", /comment|reply|replies|unanswered|មតិ|ឆ្លើយ|评论|回复|bình luận|trả lời|komento|sagot|komen|balas/],
  ["overview", /overview|summary|status|social|សង្ខេប|ទិដ្ឋភាព|បណ្តាញសង្គម|概况|社交|tổng quan|mạng xã hội|buod|ringkasan|gambaran|media sosial/],
];
const route = (raw) => { const t = String(raw || "").toLowerCase().trim(); for (const [k, re] of ROUTES) if (re.test(t)) return [k, t]; return [null, t]; };

export const socialPa = makePaAnswer({
  pa: "social", pageName: "Social media — comments, posts to approve, content calendar", SK, route, tr,
  overview: "overview", factKeys: ["overview", "allComments", "tasks", "alerts", "reminders"],
});
if (typeof window !== "undefined") window.__yaiSocialPa = { ask: (q, ui = "en") => socialPa.answer(q, [], ui), route };
