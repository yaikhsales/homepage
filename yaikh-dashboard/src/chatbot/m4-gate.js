/* One door to the Yai Mac (M4) for every PA, Big Brain and the general assistant (2026-12-23).
 *
 * The M4 runs one job at a time, and a job we stop waiting for still runs to its end. Every reworded answer used to
 * send one, so eleven of our own rewording jobs made a simple question wait 75 s. The rules now:
 *  • a question the records answer is never sent: our own template, in the person's language, is the answer;
 *  • one job at a time per visitor (all tabs): no new one while one is unanswered, or for 30 s after a job was lost (2 s when the server
 *    answered from the records: it stops the M4 job itself, so nothing is still running);
 *  • only the latest question goes — no chat history;
 *  • a general question ("capital of France") goes with a short prompt and no factory records (general: true).
 */
import { langOf6 } from "./pa-skill-kit";

const API = (process.env.REACT_APP_M1_LLM_URL || "/api/m1").replace(/\/$/, "");
const KEY = "yai-m4-busy-until"; // shared by this visitor's tabs; always a time, so a closed tab can never lock it for good
const MAX_MS = 60e3; // the server answers within 55 s
const AFTER_GIVE_UP = 30e3; // no answer came back: the M4 may still be finishing that job
const AFTER_RECORDS = 2e3; // the guard gave up, stopped the M4 job and answered from the records
let until = 0;
const stored = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch (e) { return 0; } };
const hold = (t) => { until = t; try { if (t) localStorage.setItem(KEY, String(t)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };
export const m4Busy = () => { const now = Date.now(); const s = stored(); return until > now || (s > now && s <= now + MAX_MS); };

const BUSY_TEXT = /busy|រវល់|很忙|正忙|繁忙|đang bận|abala|sibuk/i;
/** Send one job. → the JSON reply, or null: another job is unanswered, it took longer than `ms`, or it failed. */
export async function m4Job(path, body, ms) {
  if (m4Busy()) return null;
  hold(Date.now() + MAX_MS);
  const ctl = new AbortController(); const stop = setTimeout(() => ctl.abort(), MAX_MS);
  // Not aborted at `ms`: the M4 would go on anyway, and the door must stay shut until this job is really answered.
  const job = fetch(`${API}/${path}`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, history: [] }) })
    .then(async (r) => (r.ok && /json/i.test(r.headers.get("content-type") || "") ? r.json() : null)).catch(() => null)
    .then((j) => { clearTimeout(stop); const gaveUp = !j || j.fallback || /^(busy|records-only)$/.test(j.source || ""); hold(gaveUp ? Date.now() + (j?.source === "records-only" ? AFTER_RECORDS : AFTER_GIVE_UP) : 0); return j; });
  return Promise.race([job, new Promise((r) => setTimeout(() => r(null), ms))]);
}

/** A PA's own figures (FACTS) and a question none of its skills covers → the M4's words, or null. */
export async function m4Words({ pa, page, question, facts, lang, ms = 9000 }) {
  const j = await m4Job("pa/query", { pa, question, lang, facts, page: typeof page === "string" ? { page } : page }, ms);
  const a = typeof j?.answer === "string" ? j.answer.trim() : "";
  return a && !BUSY_TEXT.test(a.slice(0, 120)) && !/busy|records-only/.test(j?.source || "") ? a : null;
}

/* ---------- general questions: nothing to do with this factory ---------- */
/* Any of these words means the question may be about the factory, its people or its records, so it is NOT general. */
const FACTORY = new RegExp([
  "\\b(we|our|us|my|mine|me|your?|yai|yaikh|big brain|texlink|clients?|contracts?|factory|company|compan(y|ies)'s|boss|buyers?|customers?|suppliers?|vendors?|orders?|styles?|lines?|shifts?|depart?ments?|buildings?|floors?|warehouse|stock|invoices?|bills?|payments?|budget|costs?|staff|workers?|employees?|operators?|supervisors?|managers?|mechanics?)\\b",
  "\\b(tasks?|approv\\w*|pending|waiting|overdue|due|late|urgent|alerts?|reminders?|forecasts?|status|reports?|records?|documents?|plans?|schedules?|meetings?|today|yesterday|tomorrow|tonight|this (week|month|year|page)|next (week|month|year)|last (week|month|year)|target|output|efficiency|summary|summari[sz]e|attention|problems?|open|missing|expir\\w*)\\b",
  "រោងចក្រ|ក្រុមហ៊ុន|យើង|ខ្ញុំ|អ្នកទិញ|អតិថិជន|អ្នកផ្គត់ផ្គង់|បញ្ជាទិញ|ខ្សែ|ផ្នែក|អគារ|ឃ្លាំង|ស្តុក|វិក្កយបត្រ|បុគ្គលិក|កម្មករ|កិច្ចការ|អនុម័ត|រង់ចាំ|ហួស|យឺត|បន្ទាន់|របាយការណ៍|ឯកសារ|ផែនការ|ប្រជុំ|ថ្ងៃនេះ|ម្សិលមិញ|ស្អែក|សប្តាហ៍|ខែនេះ|ខែមុន|ឆ្នាំនេះ|ស្ថានភាព|សង្ខេប|បញ្ហា|ខ្វះ|ផុតកំណត់",
  "工厂|公司|我们|我的|我|买家|客户|供应商|订单|款式|产线|车间|部门|仓库|库存|发票|账单|付款|员工|工人|主管|经理|任务|审批|待办|待处理|逾期|到期|过期|紧急|预警|提醒|报告|记录|文件|计划|会议|今天|昨天|明天|本周|本月|下周|下月|上周|上月|今年|状态|概况|总结|问题|缺少",
  "nhà máy|công ty|chúng (tôi|ta)|của tôi|đơn hàng|khách hàng|nhà cung cấp|nhân viên|công nhân|hôm nay|tuần này|tháng này|báo cáo|kế hoạch|đang chờ|quá hạn",
  "\\b(pabrika|kumpanya|kami|namin|natin|akin|manggagawa|empleyado|ngayon|ngayong|ulat|plano|naghihintay|kilang|syarikat|kami|kita|saya|pekerja|kakitangan|hari ini|minggu ini|bulan ini|laporan|pelan|menunggu|pesanan|pembekal)\\b",
].join("|"), "i");
/* Writing and language help: the subject words ("supplier", "meeting") do not make it a records question. */
const HELP_ME = /^(please )?(can you |could you )?(help me )?(write|draft|translate|how (do|can|should) (i|we|you) (write|say|word|reply|answer|spell|translate)|what (does|is the meaning of) .*(mean|word)|what does)\b|^(សូម)?(សរសេរ|បកប្រែ)|^(请)?(帮我)?(写|翻译)|怎么(写|说)|^(viết|dịch)\b|^(isulat|isalin)\b|^(tulis|terjemah)/i;
/* School science about water ("at what temperature does water boil?") is not the factory's water record. */
const SCIENCE = /\bwater\b.{0,12}\b(boil|freeze|evaporate)s?\b|\b(boiling|freezing|melting) (point|temperature)\b|ទឹក(ពុះ|កក|រំពុះ)|水.{0,6}(沸腾|烧开|结冰)|沸点|冰点|nước.{0,8}(sôi|đóng băng)|\b(kumukulo|nagyeyelo)\b.{0,12}\btubig\b|\btubig\b.{0,12}\b(kumukulo|nagyeyelo)\b|\bair\b.{0,8}\b(mendidih|membeku)\b/i;
export const isHelpMe = (raw) => HELP_ME.test(String(raw || "").trim()) || SCIENCE.test(String(raw || ""));
const CODE = /\b[A-Z]{2,}[-\s]?[A-Z]*-?\d{2,}/; // an order, style, ticket or employee code
/** Is this a complete question that has nothing to do with the factory? When in doubt: no. */
export function isGeneral(raw) {
  const t = String(raw || "").replace(/^\[Topic: [^\]]+\]\s*/, "").trim();
  if (!t || CODE.test(t) || /^\[Topic:/.test(String(raw))) return false;
  if (PRIVATE.test(t.toLowerCase()) || MONEY.test(t.toLowerCase())) return false; // never sent as a general question
  const whole = /[\u1780-\u17FF\u4E00-\u9FFF]/.test(t) ? t.length >= 6 : t.split(/\s+/).length >= 3;
  if (!whole) return false;
  if (SCIENCE.test(t)) return true;
  return HELP_ME.test(t) ? !/\b(list|everyone|all (the )?(staff|workers|employees))\b/i.test(t) : !FACTORY.test(t);
}

/* Personal matters: only ever answered by the HR PA (its rules decide what this person may see). */
export const PRIVATE = /pay ?slips?|payroll|salar(y|ies)|\bwages?\b|net pay|\bbonus|\bearns?\b|\bpaid\b|health (check|record|file|cert|problem|condition)|medical|\bsick|pregnan|maternity|injur|passport|\bid (card|number)|phone number|home address|bank account|date of birth|disciplin|warning letter|personal file|សុខភាព|ពេទ្យ|ឈឺ|មានផ្ទៃពោះ|លិខិតឆ្លងដែន|អត្តសញ្ញាណ|ប្រាក់ខែ|បៀវត្ស|ប្រាក់ឈ្នួល|体检|健康|病|怀孕|护照|身份证|工资|薪|奖金|银行账|lương|sức khỏe|y tế|mang thai|hộ chiếu|căn cước|sahod|suweldo|kalusugan|buntis|pasaporte|\bgaji\b|kesihatan|perubatan|hamil|pasport/;
/* Company money: a worker's question about it stops at the PAs too (the Accounting PA refuses it the same way). */
export const MONEY = /\bpay\b|labou?r costs?|\bcash\b|\bbank\b|profit|revenue|financ|turnover|ចំណាយ|ចំណូល|ប្រាក់ចំណេញ|ហិរញ្ញវត្ថុ|成本|利润|收入|银行|现金|财务|lợi nhuận|doanh thu|chi phí|tài chính|kita ng|gastos|pananalapi|untung|hasil|kewangan/;

const BUSY_LINE = {
  en: "Yai is still busy with an earlier question. Please ask this one again in a minute.",
  km: "Yai កំពុងរវល់ឆ្លើយសំណួរមុន។ សូមសួរសំណួរនេះម្តងទៀតក្នុងរយៈពេលមួយនាទី។",
  zh: "Yai 还在处理之前的问题，请一分钟后再问一次。",
  vi: "Yai vẫn đang xử lý câu hỏi trước. Vui lòng hỏi lại sau một phút.",
  tl: "Abala pa si Yai sa naunang tanong. Pakitanong ulit pagkalipas ng isang minuto.",
  ms: "Yai masih menjawab soalan sebelum ini. Sila tanya semula dalam satu minit.",
};
export const m4BusyLine = (lang) => BUSY_LINE[lang] || BUSY_LINE.en;
/* A short follow-up to a general question ("And of Japan?"): the ONE question before it goes along, nothing else of the chat. */
const FOLLOW = /^(and|or|also|what about|how about|same for)\b|^(ចុះ|និង|ហើយ)|^(那|还有)|呢[？?]?$|^(còn|thế còn|và|vậy còn) |^(at|eh|e|paano naman|ano naman) |^(dan|bagaimana pula|macam mana pula|bagaimana dengan) /i;
const said = (m) => (m && [m.from, m.sender, m.role, m.type].includes("user") ? String(m.text || m.content || "").trim() : "");
/** The question before `raw` when `raw` only makes sense with it and both are general; else "". Private and factory questions are never passed on. */
export function followOf(raw, history) {
  const t = String(raw || "").trim(), low = t.toLowerCase();
  if (!FOLLOW.test(t) || (/[\u1780-\u17FF\u4E00-\u9FFF]/.test(t) ? t.length > 24 : t.split(/\s+/).length > 7)) return "";
  if (CODE.test(t) || PRIVATE.test(low) || MONEY.test(low) || FACTORY.test(t)) return "";
  const asked = (Array.isArray(history) ? history : []).map(said).filter(Boolean);
  if (asked[asked.length - 1] === t) asked.pop();
  const prev = asked[asked.length - 1] || "";
  return prev.length <= 200 && isGeneral(prev) ? prev : "";
}
/** Answer a general question: short prompt, no records, in the asked language (`prev`: see followOf). Never null. */
export async function generalAnswer(question, lang, prev = "") {
  const l = lang || langOf6(question);
  const j = await m4Job("boss/query", { question: String(question).slice(0, 800), lang: l, general: true, ...(prev ? { prev } : {}) }, 40e3);
  const a = typeof j?.answer === "string" && !j.fallback ? j.answer.trim() : "";
  return a ? { text: a, source: "m4", general: true } : { text: m4BusyLine(l), source: "busy", general: true };
}
/** For a PA whose skills do not cover the question: the general answer, or null when it is (or may be) about the factory or a person in it. */
export async function generalReply(question, lang, history) {
  const prev = followOf(question, history);
  if (!prev && !isGeneral(question)) return null;
  const { personNamed } = await import("./HR-PA/demo-records");
  const person = await Promise.race([Promise.resolve().then(() => personNamed(question)).catch(() => null), new Promise((r) => setTimeout(() => r(null), 4000))]);
  return person ? null : generalAnswer(question, lang, prev);
}
