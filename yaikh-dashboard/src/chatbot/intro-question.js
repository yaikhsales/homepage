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
const RECORD = /\b(status|overdue|today|yesterday|this (week|month|year)|levels?|readings?|offline|within limits?|expir(ing|ed|y))\b|ស្ថានភាព|ហួស|ថ្ងៃនេះ|ខែនេះ|សប្តាហ៍នេះ|កម្រិត|ផុតកំណត់|状态|逾期|今天|本月|本周|液位|读数|到期|超标|离线|trạng thái|tình trạng|quá hạn|hôm nay|tháng này|sắp hết hạn|\b(katayuan|kedudukan|ngayon|ngayong|hari ini|bulan ini|minggu ini|tertunggak|tamat tempoh)\b/i;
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
/* The setup steps' "which number?" lines. */
const NUM = {
  noWorkers: {
    en: "I couldn't catch a number there. Roughly how big is the floor — a hundred? A thousand? More? Just a rough count is fine.",
    km: "ខ្ញុំមិនទាន់ឃើញចំនួនទេ។ កន្លែងផលិតមានប្រហែលប៉ុន្មាននាក់ — មួយរយ? មួយពាន់? ឬច្រើនជាងនេះ? ប្រាប់ប្រហែលក៏បាន។",
    zh: "我没看到数字。车间大概多少人 — 一百？一千？还是更多？大概的数就行。",
    vi: "Tôi chưa thấy con số nào. Xưởng khoảng bao nhiêu người — một trăm? Một nghìn? Hơn nữa? Con số ước chừng là được.",
    tl: "Wala akong nakitang numero. Mga ilan ang tao sa floor — isang daan? Isang libo? Higit pa? Tantiya lang ay ayos na.",
    ms: "Saya tidak nampak nombor. Lebih kurang berapa orang di lantai pengeluaran — seratus? Seribu? Lebih? Anggaran pun boleh.",
  },
  twoWorkers: {
    en: (a, b, t) => `You mentioned ${a} and ${b} — is ${a} your office staff and ${b} your floor? Or should I take the total as ~${t}? One number is all I need.`,
    km: (a, b, t) => `អ្នកបាននិយាយ ${a} និង ${b} — តើ ${a} ជាបុគ្គលិកការិយាល័យ ហើយ ${b} ជាកម្មករផលិតមែនទេ? ឬយកសរុបប្រហែល ${t}? ខ្ញុំត្រូវការតែចំនួនមួយ។`,
    zh: (a, b, t) => `您提到 ${a} 和 ${b} — ${a} 是办公室人员、${b} 是车间工人吗？还是按总数约 ${t} 算？给我一个数字就行。`,
    vi: (a, b, t) => `Bạn nói ${a} và ${b} — ${a} là nhân viên văn phòng và ${b} là công nhân xưởng? Hay lấy tổng khoảng ${t}? Tôi chỉ cần một con số.`,
    tl: (a, b, t) => `Nabanggit mo ang ${a} at ${b} — ${a} ba ang nasa opisina at ${b} ang nasa floor? O kunin ko ang kabuuang ~${t}? Isang numero lang ang kailangan ko.`,
    ms: (a, b, t) => `Anda sebut ${a} dan ${b} — adakah ${a} staf pejabat dan ${b} pekerja lantai? Atau ambil jumlah ~${t}? Saya perlukan satu nombor sahaja.`,
  },
  noLines: {
    en: "How many lines is that in numbers — two? three? more? One number is all I need.",
    km: "គិតជាលេខ មានប៉ុន្មានខ្សែ — ពីរ? បី? ឬច្រើនជាងនេះ? ខ្ញុំត្រូវការតែចំនួនមួយ។",
    zh: "具体是几条线 — 两条？三条？还是更多？给我一个数字就行。",
    vi: "Tính bằng số thì bao nhiêu chuyền — hai? ba? hơn nữa? Tôi chỉ cần một con số.",
    tl: "Ilang linya iyon sa numero — dalawa? tatlo? higit pa? Isang numero lang ang kailangan ko.",
    ms: "Berapa barisan dalam angka — dua? tiga? lebih? Saya perlukan satu nombor sahaja.",
  },
  twoLines: {
    en: (a, b) => `You said ${a} and ${b} — how many lines are actually moving most days? One number is all I need.`,
    km: (a, b) => `អ្នកបាននិយាយ ${a} និង ${b} — តាមធម្មតាមានខ្សែប៉ុន្មានដំណើរការ? ខ្ញុំត្រូវការតែចំនួនមួយ។`,
    zh: (a, b) => `您说了 ${a} 和 ${b} — 平时实际开几条线？给我一个数字就行。`,
    vi: (a, b) => `Bạn nói ${a} và ${b} — thường ngày thực tế chạy bao nhiêu chuyền? Tôi chỉ cần một con số.`,
    tl: (a, b) => `Sinabi mong ${a} at ${b} — ilang linya ang talagang tumatakbo sa karaniwang araw? Isang numero lang ang kailangan ko.`,
    ms: (a, b) => `Anda kata ${a} dan ${b} — berapa barisan yang benar-benar berjalan pada hari biasa? Saya perlukan satu nombor sahaja.`,
  },
};
export const introNumber = (k, lang, ...v) => { const x = NUM[k][lang] || NUM[k].en; return typeof x === "function" ? x(...v) : x; };
