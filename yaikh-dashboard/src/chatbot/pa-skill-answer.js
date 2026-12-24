/* PA skill answer flow (2026-12-22) — the HR / CSR method, shared by the YTM, QA, CE and Shipping PAs
 * (YTM-PA/ytm-skills.js, QA-PA/qa-skills.js, CE-PA/ce-skills.js, Shipping-PA/shipping-skills.js).
 *  • A skill computes its answer from the SAME data the page uses, so the figures match the screen.
 *  • The headline of every answer is our own template in six languages (en · km · zh · vi · tl · ms);
 *    the detail lines keep record names / codes and get their words translated (pa-skill-kit localizeLabels
 *    plus the PA's own word list).
 *  • English: the exact answer at once. Other languages: the M4 words the exact answer ("ANSWER FROM THE
 *    RECORDS", /api/m1/pa/query) within 4 s; its wording is kept only when every headline figure is in it and it
 *    adds no figure of its own — otherwise our own template in that language.
 *  • No skill for the question: the PA's figures go to the M4 as FACTS; if it is busy, the PA's overview answers.
 * No outside AI is called. All data is fake demo data. */
import { BASE, localizeLabels, siteName } from "./pa-skill-kit";
import { phrases } from "./pa-words";
import { m4Words, generalReply } from "./m4-gate";

export const LANGS6 = ["en", "km", "zh", "vi", "tl", "ms"];
const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/;
const MS = /\b(berapa|bila|apakah|bulan ini|hari ini|minggu ini|yang|senarai|senaraikan|tunjukkan|adakah|mesin|rosak|baiki|jarum|alat ganti|pemeriksaan|kecacatan|penghantaran|kontena|kastam|pesanan|pembaikan|penyelenggaraan|pembelian|barisan|talian|gaya|kos|minit)\b/;
const TL = /\b(ilan|ilang|hiling|naghihintay|nasaan|magkano|ano|anong|kailan|mga|susunod|ngayong|ngayon|ipakita|alin|sino|makina|sira|ayos|karayom|piyesa|inspeksyon|depekto|padala|kargamento|lalagyan|aduana|linya|estilo|gastos|minuto|pagkukumpuni|pagbili)\b/;
/** The person's language: script / words of the question first, then the PA's language switch. */
export function lang6(raw, uiLang) {
  const s = String(raw || "");
  if (/[\u1780-\u17FF]/.test(s)) return "km";
  if (/[\u4E00-\u9FFF]/.test(s)) return "zh";
  const t = s.toLowerCase();
  if (VI.test(t) || /\b(bao nhiêu|nào|những|khi nào)\b/.test(t)) return "vi";
  if (MS.test(t)) return "ms";
  if (TL.test(t)) return "tl";
  const u = String(uiLang || "en").toLowerCase();
  return u === "kh" || u === "km" ? "km" : u === "ch" || u === "zh" ? "zh" : LANGS6.includes(u) ? u : "en";
}

/* words every PA answer uses */
const COMMON = {
  en: { open: "Open", none: "none", more: "… and {n} more", busy: "Here is the overview from the records:" },
  km: { open: "បើក", none: "គ្មាន", more: "… និង {n} ទៀត", busy: "នេះជាទិដ្ឋភាពទូទៅពីកំណត់ត្រា៖" },
  zh: { open: "打开", none: "无", more: "… 还有 {n} 项", busy: "以下是记录中的概况：" },
  vi: { open: "Mở", none: "không có", more: "… và {n} mục nữa", busy: "Đây là tổng quan từ hồ sơ:" },
  tl: { open: "Buksan", none: "wala", more: "… at {n} pa", busy: "Narito ang buod mula sa mga talaan:" },
  ms: { open: "Buka", none: "tiada", more: "… dan {n} lagi", busy: "Ini gambaran keseluruhan daripada rekod:" },
};
/** tr(lang, key, vars) over a PA's own dictionary { en:{…}, km:{…}, … } (English when a key is missing). */
export const makeTr = (D) => (lang, key, vars = {}) => {
  const s = (D[lang] && D[lang][key]) || (COMMON[lang] && COMMON[lang][key]) || D.en[key] || COMMON.en[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? "—" : String(vars[k])));
};
const IDX = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
/** A PA's own word list { "waiting repair": [km, zh, vi, tl, ms], … } applied before the shared labels. */
export function makeVocab(map) {
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  if (!keys.length) return (s) => String(s || "");
  const re = new RegExp(`(^|[^\\w/-])(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")).join("|")})(?=$|[^\\w/-])`, "gi");
  return (text, lang) => {
    const li = IDX[lang];
    if (li === undefined) return String(text || "");
    return String(text || "").replace(re, (m, pre, w) => { const tr = map[w.toLowerCase().replace(/\s+/g, " ")]; return tr ? pre + tr[li] : m; });
  };
}
/** Bullets in the asker's language ("• none", "… and 3 more"). */
export const bulletsOf = (T) => (lang, xs, n = 8) => (xs.length ? xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n${T(lang, "more", { n: xs.length - n })}` : "") : `• ${T(lang, "none")}`);
export const clip = (s, n = 80) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
export const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 }) : v == null || v === "" ? "—" : String(v));
export const linkOf = (T, lang, label, path) => `\n\n[${T(lang, "open")} → ${siteName(lang, label)}](${BASE}${path})`;

/**
 * One PA's answer flow.
 *  cfg = { pa, T, vocab, route(t, lang) → key | null, skills: { key: async (lang, t, raw) → { text, fn, path } },
 *          overview: key, factsKeys: [keys], pageName }
 * Returns { text, source } or null (greetings and the task list stay with the shared PA path).
 */
/* "Summarize this page" (a chip on every page) is the PA's overview: the records have it, no M4 job (2026-12-24: it waited 12 s and then said "busy"). */
const PAGE_Q = /summari[sz]e|this page|what page|which page|ទំព័រនេះ|这个页面|本页|trang này|pahinang ito|halaman ini/i;
export async function skillAnswer(cfg, message, history = [], uiLang = "en", opts = {}) { // opts: see records-first.js
  const raw = String(message || "").trim().replace(/^\[Topic: ([^\]]+)\]\s*/, (m, t) => `${t} `).trim();
  if (!raw || /^(tasks? and alerts|my tasks?|tasks?)$|\bto approve\b|\bmy approvals?\b|កិច្ចការ|任务|nhiệm vụ|gawain|tugas/i.test(raw)) return null;
  const lang = lang6(raw, uiLang);
  const loc = (s) => localizeLabels(cfg.vocab ? cfg.vocab(phrases(s, lang), lang) : s, lang);
  const t = raw.toLowerCase();
  const key = cfg.route(t, lang, raw) || (PAGE_Q.test(raw) ? cfg.overview : null);
  if (key && cfg.skills[key]) {
    const sk = await cfg.skills[key](lang, t, raw).catch((e) => { if (typeof console !== "undefined") console.warn("PA skill", cfg.pa, key, e); return null; });
    if (sk) {
      const link = sk.path ? linkOf(cfg.T, lang, sk.fn, sk.path) : "";
      if (lang === "en") return { text: sk.text + link, source: "records", skill: key };
      return { text: loc(sk.text) + link, source: "template", skill: key }; // our own words: no M4 job for what the records answer
    }
  }
  if (opts.skillOnly) return null;
  const gen = await generalReply(raw, lang, history);
  if (gen) return gen;
  // no skill for it: every figure of this PA goes to the M4; the overview in the asker's language if it is busy
  const parts = await Promise.all((cfg.factsKeys || []).map((k) => cfg.skills[k]("en", "", "").catch(() => null)));
  const facts = `ANSWER FROM THE RECORDS (${cfg.pageName || cfg.pa} of TEST FACTORY CO LTD, demo data; answer the question from these only):\n${parts.filter(Boolean).map((p) => p.text.replace(/\*\*/g, "")).join("\n\n").slice(0, 8500)}`;
  const w = await m4Words({ pa: cfg.pa, page: cfg.pageName || cfg.pa, question: raw, facts: lang === "en" ? facts : loc(facts), lang });
  if (w) return { text: w, source: "m4", skill: null };
  const o = await cfg.skills[cfg.overview](lang, "", "").catch(() => null);
  if (!o) return null;
  return { text: `${cfg.T(lang, "busy")}\n\n${lang === "en" ? o.text : loc(o.text)}${o.path ? linkOf(cfg.T, lang, o.fn, o.path) : ""}`, source: "template", skill: cfg.overview };
}

/* ───────────── a PA chip topic (/api/notifications/<slug> items), the same count as the chip badge ───────────── */
const TOPIC_HEAD = {
  en: "{topic}: {n} open", km: "{topic}៖ {n} កំពុងបើក", zh: "{topic}：{n} 项未完成", vi: "{topic}: {n} mục đang mở", tl: "{topic}: {n} bukas", ms: "{topic}: {n} terbuka",
};
const getJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export async function topicSkill(slug, topic, lang, T, icon = "📌") {
  const [c, it] = await Promise.all([getJson(`/api/notifications/${slug}`), getJson(`/api/notifications/${slug}/items?topic=${encodeURIComponent(topic)}`)]);
  const xs = it?.ok ? it.items || [] : [];
  const n = c?.counts?.[topic] ?? xs.length;
  const line = (x) => [x.no || x.title, clip(x.description || x.note || x.title, 90), x.requester?.name, x.status, x.deadline ? `due ${String(x.deadline).slice(0, 10)}` : ""].filter(Boolean).join(" · ");
  return { text: `${icon} **${(TOPIC_HEAD[lang] || TOPIC_HEAD.en).replace("{topic}", topic).replace("{n}", n)}**\n${bulletsOf(T)(lang, xs.map(line), 10)}` };
}
