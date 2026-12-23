/* PA answer runner (2026-12-22, Gamini: "this skill must be available in all PAs in the demo factory").
 * The CSR PA's answer method (CSR-PA/csr-skills.js), made reusable for the Sales, Accounting, Admin and Social PAs:
 *  • a skill computes the answer from the same records the page uses; the headline is written from our own template
 *    in the person's language (en · km · zh · vi · tl · ms), detail lines get our own label translations;
 *  • English: at once. Other languages: the M4 words the exact answer ("ANSWER FROM THE RECORDS", /api/m1/pa/query)
 *    for up to 4 s and is kept only when every headline figure is in it and it adds none of its own — else our template;
 *  • no skill for the question: every figure of the PA goes to the M4 as FACTS (9 s); the PA's overview if it is busy.
 * Every answer ends with an "Open →" link. No outside AI; all data is fake demo data. */
import { BASE, langOf6, localizeLabels } from "./pa-skill-kit";
import { getPaPageContext } from "./page-context";

/* ---------- language: the kit's detector plus the words people use with these PAs ---------- */
const TL_MORE = /\b(magkano|ilan|sino|alin|kailan|mga|ngayong|bayarin|singil|kontrata|kliyente|pulong|tiket|sasakyan|komento|benta|hiling|aprubahan|naghihintay|listahan|ipakita)\b/i;
const MS_MORE = /\b(berapa|siapa|bila|senarai|tunjukkan|tuntutan|invois|bil gaji|bil|kontrak|pelanggan|mesyuarat|tiket|kereta|komen|jualan|permohonan|lulus|menunggu|yang|bulan ini|minggu ini)\b/i;
export function langOfQ(raw, uiLang) {
  const l = langOf6(raw);
  if (l !== "en") return l;
  if (MS_MORE.test(raw)) return "ms";
  if (TL_MORE.test(raw)) return "tl";
  return uiLang === "kh" || uiLang === "km" ? "km" : uiLang === "ch" || uiLang === "zh" ? "zh" : ["vi", "tl", "ms"].includes(uiLang) ? uiLang : "en";
}

/* ---------- our own translations of the detail-line words these PAs use (the kit covers the common ones) ---------- */
const MORE = {
  // [km, zh, vi, tl, ms]
  invoices: ["វិក្កយបត្រ", "发票", "hóa đơn", "mga invoice", "invois"],
  invoice: ["វិក្កយបត្រ", "发票", "hóa đơn", "invoice", "invois"],
  claims: ["ការទាមទារ", "报销", "đề nghị thanh toán", "mga claim", "tuntutan"],
  claim: ["ការទាមទារ", "报销", "đề nghị thanh toán", "claim", "tuntutan"],
  bills: ["វិក្កយបត្រ", "账单", "hóa đơn", "mga bayarin", "bil"],
  bill: ["វិក្កយបត្រ", "账单", "hóa đơn", "bayarin", "bil"],
  requester: ["អ្នកស្នើ", "申请人", "người đề nghị", "humiling", "pemohon"],
  "to collect": ["ត្រូវប្រមូល", "待收", "cần thu", "kokolektahin", "untuk dikutip"],
  late: ["យឺត", "逾期", "trễ", "huli", "lewat"],
  "days late": ["ថ្ងៃយឺត", "天逾期", "ngày trễ", "araw na huli", "hari lewat"],
  "days left": ["ថ្ងៃនៅសល់", "天剩余", "ngày còn lại", "araw na natitira", "hari lagi"],
  "days ago": ["ថ្ងៃមុន", "天前", "ngày trước", "araw na nakalipas", "hari lalu"],
  "not sent": ["មិនទាន់ផ្ញើ", "未发送", "chưa gửi", "hindi pa naipadala", "belum dihantar"],
  sent: ["បានផ្ញើ", "已发送", "đã gửi", "naipadala", "dihantar"],
  online: ["អនឡាញ", "线上", "trực tuyến", "online", "dalam talian"],
  host: ["ម្ចាស់ផ្ទះ", "接待人", "chủ trì", "host", "hos"],
  owner: ["អ្នកទទួលខុសត្រូវ", "负责人", "người phụ trách", "responsable", "penanggungjawab"],
  vendor: ["អ្នកលក់", "供应商", "nhà cung cấp", "vendor", "vendor"],
  submitted: ["បានដាក់ស្នើ", "已提交", "đã nộp", "naisumite", "dihantar"],
  "manager approved": ["អ្នកគ្រប់គ្រងបានអនុម័ត", "经理已批准", "quản lý đã duyệt", "aprubado ng manager", "diluluskan pengurus"],
  "accounting verified": ["គណនេយ្យបានផ្ទៀងផ្ទាត់", "会计已核实", "kế toán đã xác minh", "beripikado ng accounting", "disahkan perakaunan"],
  "accounting review": ["គណនេយ្យកំពុងពិនិត្យ", "会计审核中", "kế toán đang xem xét", "sinusuri ng accounting", "semakan perakaunan"],
  "finance approved": ["ហិរញ្ញវត្ថុបានអនុម័ត", "财务已批准", "tài chính đã duyệt", "aprubado ng finance", "diluluskan kewangan"],
  reimbursed: ["បានសងវិញ", "已报销", "đã hoàn tiền", "naibalik na", "dibayar balik"],
  "waiting for approval": ["រង់ចាំការអនុម័ត", "待审批", "chờ duyệt", "naghihintay ng pag-apruba", "menunggu kelulusan"],
  confirmed: ["បានបញ្ជាក់", "已确认", "đã xác nhận", "kumpirmado", "disahkan"],
  tomorrow: ["ថ្ងៃស្អែក", "明天", "ngày mai", "bukas", "esok"],
  vehicle: ["រថយន្ត", "车辆", "xe", "sasakyan", "kenderaan"],
  driver: ["អ្នកបើកបរ", "司机", "tài xế", "drayber", "pemandu"],
  items: ["មុខទំនិញ", "项", "mặt hàng", "mga item", "item"],
  unreplied: ["មិនទាន់ឆ្លើយ", "未回复", "chưa trả lời", "hindi pa nasasagot", "belum dibalas"],
  comments: ["មតិយោបល់", "评论", "bình luận", "mga komento", "komen"],
  posts: ["ការបង្ហោះ", "帖子", "bài đăng", "mga post", "hantaran"],
  post: ["ការបង្ហោះ", "帖子", "bài đăng", "post", "hantaran"],
};
const LI = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
const MORE_RE = new RegExp(`\\b(${Object.keys(MORE).sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, "\\s+")).join("|")})\\b`, "gi");
/** The kit's label translation plus the words of these PAs (figures, names and codes untouched). */
export function localize(text, lang) {
  const li = LI[lang];
  if (li === undefined) return String(text || "");
  const s = String(text || "").replace(MORE_RE, (m, _g, at, all) => {
    if (/[/\w-]/.test(all[at - 1] || "") || /[-/_]/.test(all[at + m.length] || "")) return m;
    const tr = MORE[m.toLowerCase().replace(/\s+/g, " ")];
    return tr ? tr[li] : m;
  });
  return localizeLabels(s, lang);
}

/* ---------- small template helper: dict[lang][key] with {x} filled ---------- */
export const makeTr = (D) => (lang, key, vars = {}) => String((D[lang] && D[lang][key]) ?? D.en[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
export const bulletsOf = (tr) => (lang, xs, n = 8) => (xs.length ? xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n${tr(lang, "more", { n: xs.length - n })}` : "") : `• ${tr(lang, "none")}`);

/* ---------- M4 wording ---------- */
async function askM4(pa, pageName, question, facts, lang, history, ms) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch("/api/m1/pa/query", {
      method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pa, question, lang, facts, page: { page: pageName }, history: (history || []).slice(-6).map((m) => ({ from: m.from === "user" ? "user" : "bot", text: typeof m.text === "string" ? m.text.slice(0, 600) : "" })) }),
    });
    const j = r.ok ? await r.json() : null;
    const a = typeof j?.answer === "string" ? j.answer.trim() : "";
    return a && !/busy|រវល់|很忙|正忙|đang bận|abala|sibuk/i.test(a.slice(0, 120)) && !/busy|records-only/.test(j?.source || "") ? a : null;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}
const nums = (x) => (String(x).replace(/\[[^\]]*\]\([^)]*\)/g, "").match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, "").replace(/,/g, ""));
/** Keep the M4 wording only when it is in the asked language and its figures are the records' figures. */
function wordingOk(w, lang, headline, facts) {
  if (!w) return false;
  const script = lang === "km" ? /[\u1780-\u17FF]/ : lang === "zh" ? /[\u4E00-\u9FFF]/ : null;
  if (script && !script.test(w)) return false;
  if (lang !== "en" && ((w.match(/\b(the|and|of|is|are|which|days|due|overdue|waiting|open)\b/gi) || []).length >= 3)) return false;
  const head = nums(headline); const known = new Set(nums(facts)); const said = nums(w);
  const lead = nums((w.split("\n").find((x) => x.trim()) || "")); // the answer must open with the headline figure
  return head.every((n) => said.includes(n)) && said.every((n) => known.has(n)) && (!head.length || lead.includes(head[0]));
}

/**
 * Build one PA's answer function.
 *  pa: slug for /api/m1/pa/query · pageName: for the M4 · SK: { key: async (lang, t) → {text, fn, path} | null }
 *  route(raw, lang) → [key | null, t] · tr: the PA's template function (needs "open", "freeNote")
 *  overview: the skill key answered when the M4 is busy · factKeys: skills sent to the M4 for free questions
 *  guard(key) → a refusal {text, fn, path} for the viewer, or null.
 */
const READ_FAIL = {
  en: "I could not read the records just now. Please tap Retry or ask again in a moment.",
  km: "ខ្ញុំមិនអាចអានកំណត់ត្រាបានទេពេលនេះ។ សូមចុច Retry ឬសួរម្តងទៀតបន្តិចទៀត។",
  zh: "暂时无法读取记录。请点击 Retry 或稍后再问。",
  vi: "Tôi chưa đọc được hồ sơ lúc này. Vui lòng bấm Retry hoặc hỏi lại sau giây lát.",
  tl: "Hindi ko mabasa ang mga talaan ngayon. Pindutin ang Retry o magtanong ulit mamaya.",
  ms: "Saya tidak dapat membaca rekod sekarang. Sila tekan Retry atau tanya semula sebentar lagi.",
};
const PAGE_Q = /summari[sz]e|this page|what page|which page|ទំព័រនេះ|这个页面|本页|trang này|pahinang ito|halaman ini/i;
export function makePaAnswer({ pa, pageName, SK, route: route0, tr, overview, factKeys, guard, pageSkills = {} }) {
  // "Summarize this page": the skill of the page the person is on (else the PA's overview).
  const route = (raw, lang) => {
    if (PAGE_Q.test(raw)) { let k = null; try { k = pageSkills[getPaPageContext().key]; } catch (e) { /* no page */ } return [k || overview, String(raw).toLowerCase()]; }
    return route0(raw, lang);
  };
  const linkOf = (lang, a) => (a.path == null ? "" : `\n\n[${tr(lang, "open")} → ${a.fn}](${BASE}${a.path})`);
  async function run(key, lang, t) {
    const g = guard ? guard(key, lang) : null;
    if (g) return g;
    return SK[key](lang, t).catch(() => null);
  }
  async function routeSkill(raw, ctx = {}) {
    const lang = ctx.lang || langOfQ(raw, ctx.uiLang);
    const [key, t] = route(raw, lang);
    if (!key) return null;
    const a = (await run(key, lang, t)) || (await run(key, lang, t)); // one retry: a failed read is never a "0"
    if (!a) return { text: READ_FAIL[lang] || READ_FAIL.en, fn: "", link: "", skill: key, lang, t, failed: true };
    return { text: a.text, fn: a.fn, link: linkOf(lang, a), skill: key, lang, t };
  }
  async function allFacts() {
    const parts = await Promise.all(factKeys.map((k) => run(k, "en", "").catch(() => null)));
    return parts.filter(Boolean).map((p) => p.text.replace(/\*\*/g, "")).join("\n\n").slice(0, 8500);
  }
  /** One message → { text, source } (null for an empty message). */
  async function answer(message, history = [], uiLang = "en", opts = {}) { // opts: see records-first.js
    const raw = String(message || "").trim().replace(/^\[Topic: ([^\]]+)\]\s*/, (m, t) => `${t} `).trim();
    if (!raw) return null;
    const lang = langOfQ(raw, uiLang);
    const sk = await routeSkill(raw, { lang });
    if (sk) {
      if (sk.failed) return { text: sk.text, source: "busy", skill: sk.skill };
      if (lang === "en") return { text: sk.text + sk.link, source: "records", skill: sk.skill };
      if (opts.onFast) opts.onFast(localize(sk.text, lang) + sk.link);
      const en = await run(sk.skill, "en", sk.t);
      const facts = `ANSWER FROM THE RECORDS (${pageName} — use these figures, dates and names exactly, translate faithfully, keep codes):\n${localize((en || sk).text.replace(/\*\*/g, ""), lang)}`;
      const w = await askM4(pa, pageName, raw, facts, lang, history, 4000);
      const good = wordingOk(w, lang, sk.text.split("\n")[0], facts);
      return { text: (good ? w : localize(sk.text, lang)) + sk.link, source: good ? "m4" : "template", skill: sk.skill };
    }
    if (opts.skillOnly) return null;
    const facts = `ANSWER FROM THE RECORDS (${pageName} of TEST FACTORY CO LTD, demo data; answer the question from these only):\n${await allFacts()}`;
    const w = await askM4(pa, pageName, raw, facts, lang, history, 9000);
    if (w && (lang === "en" || wordingOk(w, lang, "", facts))) return { text: w, source: "m4", skill: null };
    const o = await run(overview, lang, "");
    return { text: `${tr(lang, "freeNote")}\n\n${localize(o?.text || "", lang)}${o ? linkOf(lang, o) : ""}`, source: "template", skill: overview };
  }
  return { answer, routeSkill };
}

/** The PA's task feed (/api/m1/pa/skills): the copy the intro and Task view already read (PaSkills.js), so the answer
 *  shows the same numbers; else its own read, 45 s cache. Throws when it cannot be read — never a false "0". */
const FEED = new Map();
export async function paFeed(pa) {
  const shown = typeof window !== "undefined" && window.__yaiPaFeed && window.__yaiPaFeed[pa];
  if (shown && Date.now() - shown.at < 90e3) return shown.v;
  const hit = FEED.get(pa);
  if (!hit || Date.now() - hit.at > 45e3) FEED.set(pa, { at: Date.now(), p: fetch("/api/m1/pa/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pa }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) });
  const v = await FEED.get(pa).p;
  if (!v?.ok) { FEED.delete(pa); throw new Error("feed not read"); }
  return v;
}

/** The demo viewer (no login): "worker" when the HR PA was switched to a worker, else management. */
export const viewerRole = () => { try { return localStorage.getItem("yai-pa-role") === "worker" ? "worker" : "manager"; } catch (e) { return "manager"; } };
