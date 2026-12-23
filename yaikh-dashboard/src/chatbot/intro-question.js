/* The full-screen Big Brain's visitor intro (name · floor size · lines · product · worries · buyers).
 * Is what the visitor typed a question, or the answer to the intro's own question? A question is answered (through
 * records-first.js, with its privacy rules) and the intro then carries on; names and numbers are taken as before. */
import { pickPas } from "./records-first";
import { isGeneral, PRIVATE } from "./m4-gate";
import { ministryKind } from "./HR-PA/ministry-skill";

const MARK = /[?？]/;
const ASKS = new RegExp([
  "^(please )?(what|what's|which|why|how|when|where|who|whose|is|are|can|could|do|does|did|has|have|tell me|show|give me|list|check|find|explain)\\b",
  "ប៉ុន្មាន|អ្វី|ណាខ្លះ|នៅឯណា|អ្នកណា|ពេលណា|យ៉ាងណា|ហេតុអ្វី|^តើ|^បង្ហាញ|ឬទេ",
  "多少|哪|什么|怎么|为什么|谁|几个|几台|是否|吗|^(显示|列出|查)",
  "bao nhiêu|khi nào|ở đâu|tại sao|cái nào|\\bnào\\b|\\bgì\\b|^(ai|cho xem|liệt kê)\\b",
  "^(ano|anong|ilan|ilang|sino|alin|aling|kailan|saan|bakit|paano|ipakita|magkano)\\b",
  "^(apa|apakah|berapa|siapa|bila|kenapa|mengapa|bagaimana|tunjukkan|adakah|senaraikan)\\b|\\bmana\\b",
].join("|"), "i");
/* Words that only make sense about records ("mrsl status of our chemicals"), never in a name or a product. */
const RECORD = /\b(status|overdue|today|yesterday|this (week|month|year)|levels?|readings?|offline|within limits?|expir(ing|ed|y))\b|ស្ថានភាព|ហួស|ថ្ងៃនេះ|ខែនេះ|សប្តាហ៍នេះ|កម្រិត|ផុតកំណត់|状态|逾期|今天|本月|本周|液位|读数|到期|超标|离线|tình trạng|quá hạn|hôm nay|tháng này|sắp hết hạn|\b(katayuan|ngayon|ngayong|hari ini|bulan ini|minggu ini|tertunggak|tamat tempoh)\b/i;
export const NAME_LINE = /^(hi|hello|hey|hi there)?[,!. ]*(i am|i'm|im|my name|call me|this is|it's|name is|ខ្ញុំឈ្មោះ|ឈ្មោះ|ខ្ញុំជា|我叫|我是|我的名字|叫我|tôi tên|tên tôi|tôi là|mình là|ako si|ako po si|ang pangalan ko|nama saya|saya)(?=[\s,.:]|[^\x00-\x7F]|$)/i;
const CODE = /\b[A-Z]{2,}[-\s]?[A-Z]*-?\d{3,}/;
const SKIP = /^(skip|skip (it|this|intro|the intro)|រំលង|跳过|跳過|bỏ qua|laktawan|langkau)[.!។。]?$/i;

export const isSkip = (raw) => SKIP.test(String(raw || "").trim());
/** step: the intro step on screen (-3 subject · -2 name · -1 ready? · 0 workers · 1 lines · 2 product · 3 worries · 4 buyers). */
export function introQuestion(raw, step) {
  const t = String(raw || "").trim();
  if (!t || NAME_LINE.test(t)) return false;
  const asks = MARK.test(t) || ASKS.test(t);
  // "about 500 workers?" at the numbers steps is the answer, asked back
  if ((step === 0 || step === 1) && /\d|[០-៩]/.test(t) && !ASKS.test(t)) return false;
  const low = t.toLowerCase();
  const subject = pickPas(t).length > 0 || PRIVATE.test(low) || !!ministryKind(low) || CODE.test(t);
  if (asks) return subject || isGeneral(t);
  if (!subject) return false;
  return RECORD.test(t) || (CODE.test(t) && step !== 4);
}
const HINT = {
  en: "Back to your demo factory — or type \"skip\" to leave this and just ask me things.",
  km: "ត្រឡប់ទៅរោងចក្រសាកល្បងរបស់អ្នកវិញ — ឬវាយ «រំលង» ដើម្បីរំលងផ្នែកនេះ ហើយសួរខ្ញុំដោយសេរី។",
  zh: "继续设置您的演示工厂 — 或输入“跳过”，直接向我提问。",
  vi: "Quay lại nhà máy demo của bạn — hoặc gõ \"bỏ qua\" để bỏ phần này và hỏi tôi tự do.",
  tl: "Balik sa iyong demo na pabrika — o i-type ang \"laktawan\" para lampasan ito at magtanong na lang.",
  ms: "Kembali ke kilang demo anda — atau taip \"langkau\" untuk melangkau bahagian ini dan terus bertanya.",
};
const SKIPPED = {
  en: "No problem — ask me anything about the factory.", km: "មិនអីទេ — សូមសួរខ្ញុំអ្វីក៏បានអំពីរោងចក្រ។", zh: "没问题 — 关于工厂的事尽管问我。",
  vi: "Không sao — cứ hỏi tôi bất cứ điều gì về nhà máy.", tl: "Walang problema — magtanong ka lang tungkol sa pabrika.", ms: "Tiada masalah — tanya saya apa sahaja tentang kilang.",
};
export const introHint = (lang) => HINT[lang] || HINT.en;
export const introSkipped = (lang) => SKIPPED[lang] || SKIPPED.en;
