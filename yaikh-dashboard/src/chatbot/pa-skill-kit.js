/* PA skill kit (2026-12-22) — shared by the PA skill layers (HR-PA/hr-skills.js; CSR and others add their own
 * <PA>-PA/<pa>-skills.js on top of this). Small, exact helpers only: cached GETs of our own /api routes,
 * date / money formatting, the 6-language detector, month / line parsing and the "Open →" deep link that
 * bot-modules.js renders as an in-app link. No outside AI is called from here. */

import { phrases, clean } from "./pa-words";
import { translateSiteText } from "../translate/siteText";
import TITLE_TR from "../translate/siteTranslationsTITLE.json";
export const BASE = "/experience/dashboard";
const cache = new Map();
/* Reads that failed twice. An answer built while one failed says so (readsNote): "0 overdue" must not come from a lost read. */
let misses = 0;
export const missedReads = () => misses;
const MISSED = {
  en: "Some records did not load just now, so a figure here may be too low. Please ask again in a moment.",
  km: "កំណត់ត្រាខ្លះមិនទាន់ផ្ទុកបានទេ ដូច្នេះតួលេខខ្លះអាចទាបជាងការពិត។ សូមសួរម្តងទៀតបន្តិចក្រោយ។",
  zh: "刚才有部分记录没有加载成功，这里的数字可能偏低。请稍后再问一次。",
  vi: "Một số hồ sơ vừa chưa tải được nên con số ở đây có thể thấp hơn thực tế. Vui lòng hỏi lại sau giây lát.",
  tl: "May ilang rekord na hindi na-load ngayon, kaya maaaring mas mababa ang bilang dito. Pakitanong muli maya-maya.",
  ms: "Sebahagian rekod tidak dapat dimuatkan sebentar tadi, jadi angka di sini mungkin terlalu rendah. Sila tanya semula sebentar lagi.",
};
/** The language to answer in: the script / words of the question, else the PA's language switch. */
export const answerLang = (msg, ui) => { const l = langOf6(msg); return l !== "en" ? l : ({ kh: "km", km: "km", ch: "zh", zh: "zh", vi: "vi", vn: "vi", tl: "tl", ph: "tl", ms: "ms", my: "ms" }[String(ui || "")] || "en"); };
export const readsNote = (r, before, lang) => (r && r.text && misses > before && (r.source === "records" || r.source === "template") ? { ...r, text: `⚠️ ${MISSED[lang] || MISSED.en}\n\n${r.text}` } : r);
/** GET one of our /api routes with a short cache (a PA conversation asks many questions in a row). */
export const getJ = (u, ttl = 60e3) => {
  const hit = cache.get(u);
  if (hit && Date.now() - hit.at < ttl) return hit.p;
  // 7 s cap and one retry: a slow or failed read must not turn into a "0" answer.
  const once = () => { const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 7000); return fetch(u, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(tm)); };
  const p = once().then((v) => v || once()).then((v) => { if (!v) misses += 1; return v; });
  cache.set(u, { at: Date.now(), p });
  p.then((v) => { if (!v) cache.delete(u); });
  return p;
};
export const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T00:00:00Z`)) / 864e5);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const ymName = (ym) => `${MONTH[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const dShort = (d) => (d ? `${Number(String(d).slice(8, 10))} ${MON[Number(String(d).slice(5, 7)) - 1]} ${String(d).slice(0, 4)}` : "—");
export const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const usd0 = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
export const pct = (a, b) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "0%");
export const list = (xs, n = 8) => (xs.length ? xs.slice(0, n).join("\n") + (xs.length > n ? `\n• … and ${xs.length - n} more` : "") : "• none");
export const countBy = (xs, f) => { const m = {}; xs.forEach((x) => { const k = f(x); if (k != null && k !== "") m[k] = (m[k] || 0) + 1; }); return m; };
export const topCounts = (m, n = 8) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(" · ") || "none";
/** ID numbers in a chat bubble: last 3 characters only (same rule as the Employee Profile). */
export const maskId = (v) => { const s = String(v || ""); return s ? `•••••${s.slice(-3)}` : "—"; };
/** "Open →" deep link; bot-modules.js renders [label](/experience/…) as an in-app link (no page reload). */
export const openLink = (path, label) => `\n\n[Open → ${label}](${BASE}${path})`;
const OPEN_WORD = { km: "បើក", zh: "打开", vi: "Mở", tl: "Buksan", ms: "Buka" };
/** A page's name as the site shows it in the person's language ("Audit Program · CAP" part by part). */
export const siteName = (lang, label) => (!lang || lang === "en" ? label : String(label).split(" · ").map((x) => { const y = translateSiteText(lang, x); return y === x ? clean(phrases(x, lang)) : y; }).join(" · "));
/** The "Open → page" links of an answer in the person's language. */
export const linksIn = (text, lang) => (OPEN_WORD[lang] ? String(text || "").replace(/\[Open → ([^\]]+)\]\(/g, (_, x) => `[${OPEN_WORD[lang]} → ${siteName(lang, x)}](`) : text);
export const weekStart = (today) => { const d = new Date(`${today}T00:00:00Z`); return addDays(today, -((d.getUTCDay() + 6) % 7)); };

/* ---------------- language: EN · KM · ZH · VI · TL · MS ---------------- */
const VI_RE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const TL_RE = /\b(ilan|sino|ngayon|mga|empleyado|manggagawa|kailan|saan|bakit|sahod|liban|ilang|ang mga|ng|katayuan|gawain|kulang|walang|mayroon)\b/i;
const MS_RE = /\b(berapa|siapa|hari ini|pekerja|kakitangan|cuti|gaji|bulan ini|minggu ini|tidak hadir|kehadiran|senaraikan|tugas|kementerian|permohonan|tarikh akhir|dokumen|pematuhan|kedudukan|bagaimana|adakah)\b/i;
export function langOf6(s) {
  const x = String(s || "");
  if (/[\u1780-\u17FF]/.test(x)) return "km";
  if (/[\u4E00-\u9FFF]/.test(x)) return "zh";
  if (VI_RE.test(x)) return "vi";
  if (MS_RE.test(x)) return "ms";
  if (TL_RE.test(x)) return "tl";
  return "en";
}
export const LANG_NAME = { en: "English", km: "Khmer", zh: "Chinese", vi: "Vietnamese", tl: "Filipino", ms: "Malay" };
/** Shown above English figures when the M4 could not word the answer in time (never a bare "busy"). */
export const FIGURES_HEAD = {
  km: "ម៉ាស៊ីន Yai កំពុងរវល់ — នេះជាតួលេខពីកំណត់ត្រា (ជាភាសាអង់គ្លេស)៖",
  zh: "Yai Mac 正忙 — 以下是记录中的数据（英文）：",
  vi: "Yai Mac đang bận — đây là số liệu từ hồ sơ (bằng tiếng Anh):",
  tl: "Abala ang Yai Mac — narito ang mga numero mula sa mga talaan (sa Ingles):",
  ms: "Yai Mac sedang sibuk — ini angka daripada rekod (dalam bahasa Inggeris):",
};

/* ---------------- month / line in the question ---------------- */
const MONTH_EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_KM = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
/** YYYY-MM named in the question (this / last / next month, a month name in EN or KM, "12月", "tháng 12"), else null. */
export function monthIn(t, today) {
  const ym = today.slice(0, 7);
  const shift = (n) => { const d = new Date(`${ym}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  if (/last month|previous month|ខែមុន|上个月|上月|tháng trước|nakaraang buwan|bulan lepas/.test(t)) return shift(-1);
  if (/next month|ខែក្រោយ|下个月|下月|tháng sau|susunod na buwan|bulan depan/.test(t)) return shift(1);
  if (/this month|ខែនេះ|本月|这个月|tháng này|ngayong buwan|bulan ini/.test(t)) return ym;
  let m = MONTH_EN.findIndex((x) => (x === "may" ? /\bmay 20\d\d\b|\bin may\b/.test(t) : new RegExp(`\\b${x}(uary|ruary|ch|il|e|y|ust|tember|ober|ember)?\\b`).test(t)));
  if (m < 0) m = MONTH_KM.findIndex((x) => t.includes(x));
  if (m < 0) { const z = t.match(/(\d{1,2})\s*月/) || t.match(/tháng\s*(\d{1,2})/); if (z) m = Number(z[1]) - 1; }
  if (m < 0 || m > 11) return null;
  const yr = (t.match(/\b(20\d\d)\b/) || [])[1];
  let y = Number(yr || today.slice(0, 4));
  if (!yr && m + 1 > Number(today.slice(5, 7)) + 1) y -= 1;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}
/** "Line 3", "ខ្សែ 3", "3号线", "dây chuyền 3", "linya 3", "barisan 3" → "Line-3". */
export function lineOf(t) {
  const m = String(t).match(/(?:\bline|ខ្សែ(?:សង្វាក់)?|dây chuyền|linya|barisan|talian)\s*[-#]?\s*(\d{1,2})\b/i) || String(t).match(/(\d{1,2})\s*(?:号线|号拉)/) || String(t).match(/(?:线|拉)\s*(\d{1,2})/);
  return m ? `Line-${Number(m[1])}` : null;
}

/* ---------------- labels in the asker's language (our own translations, for FACTS sent to the M4) ----------------
   The M4 copies English labels it sees ("Present:"), so the figures go to it with the labels already translated. */
const LBL_KEYS = ["renewal pending", "expiring soon", "left early", "on leave", "whole day", "by department", "by type", "this week", "this month", "waiting for approval",
  "present", "late", "absent", "staff", "people", "active", "female", "male", "foreign", "approved", "pending", "rejected", "expired", "ending", "contracts",
  "overdue", "due", "hours", "net", "gross", "total", "headcount", "attendance", "status", "days", "certificates", "certificate", "audits", "audit", "owner"];
const LBL = {
  km: ["រង់ចាំបន្ត", "ជិតផុតកំណត់", "ចេញមុនម៉ោង", "ឈប់សម្រាក", "ពេញមួយថ្ងៃ", "តាមផ្នែក", "តាមប្រភេទ", "សប្តាហ៍នេះ", "ខែនេះ", "រង់ចាំការអនុម័ត",
    "មានវត្តមាន", "មកយឺត", "អវត្តមាន", "បុគ្គលិក", "នាក់", "សកម្ម", "ស្រី", "ប្រុស", "បរទេស", "បានអនុម័ត", "កំពុងរង់ចាំ", "បានបដិសេធ", "ផុតកំណត់", "ផុតកំណត់", "កិច្ចសន្យា",
    "ហួសកំណត់", "ដល់កំណត់", "ម៉ោង", "សុទ្ធ", "សរុបមុនកាត់", "សរុប", "ចំនួនបុគ្គលិក", "វត្តមាន", "ស្ថានភាព", "ថ្ងៃ", "វិញ្ញាបនបត្រ", "វិញ្ញាបនបត្រ", "សវនកម្ម", "សវនកម្ម", "អ្នកទទួលខុសត្រូវ"],
  zh: ["待续签", "即将到期", "早退", "请假", "全天", "按部门", "按类型", "本周", "本月", "待审批",
    "出勤", "迟到", "缺勤", "员工", "人", "在职", "女", "男", "外籍", "已批准", "待处理", "已拒绝", "已过期", "到期", "合同",
    "逾期", "到期", "小时", "实发", "应发", "合计", "人数", "考勤", "状态", "天", "证书", "证书", "审核", "审核", "负责人"],
  vi: ["chờ gia hạn", "sắp hết hạn", "về sớm", "nghỉ phép", "cả ngày", "theo bộ phận", "theo loại", "tuần này", "tháng này", "chờ duyệt",
    "có mặt", "đi muộn", "vắng mặt", "nhân viên", "người", "đang làm", "nữ", "nam", "nước ngoài", "đã duyệt", "đang chờ", "bị từ chối", "đã hết hạn", "hết hạn", "hợp đồng",
    "quá hạn", "đến hạn", "giờ", "thực lĩnh", "tổng thu nhập", "tổng", "số nhân viên", "chấm công", "trạng thái", "ngày", "chứng chỉ", "chứng chỉ", "đánh giá", "đánh giá", "người phụ trách"],
  tl: ["naghihintay ng renewal", "malapit nang mapaso", "umalis nang maaga", "naka-leave", "buong araw", "ayon sa departamento", "ayon sa uri", "ngayong linggo", "ngayong buwan", "naghihintay ng pag-apruba",
    "pumasok", "huli", "liban", "empleyado", "tao", "aktibo", "babae", "lalaki", "dayuhan", "aprubado", "nakabinbin", "tinanggihan", "paso na", "matatapos", "kontrata",
    "atrasado", "takdang petsa", "oras", "neto", "kabuuang kita", "kabuuan", "bilang ng empleyado", "pagdalo", "katayuan", "araw", "sertipiko", "sertipiko", "audit", "audit", "responsable"],
  ms: ["menunggu pembaharuan", "hampir tamat", "balik awal", "bercuti", "sepanjang hari", "mengikut jabatan", "mengikut jenis", "minggu ini", "bulan ini", "menunggu kelulusan",
    "hadir", "lewat", "tidak hadir", "kakitangan", "orang", "aktif", "perempuan", "lelaki", "asing", "diluluskan", "belum selesai", "ditolak", "tamat tempoh", "tamat", "kontrak",
    "tertunggak", "tarikh akhir", "jam", "bersih", "kasar", "jumlah", "bilangan pekerja", "kehadiran", "status", "hari", "sijil", "sijil", "audit", "audit", "penanggungjawab"],
};
/* More words of the template detail lines (leave types, statuses, units): our own translations, km · zh · vi · tl · ms. */
const LBL_MORE = {
  "in all": ["សរុប", "合计", "tổng cộng", "lahat", "kesemuanya"],
  "within": ["ក្នុងរយៈពេល", "以内", "trong vòng", "sa loob ng", "dalam tempoh"],
  "today": ["ថ្ងៃនេះ", "今天", "hôm nay", "ngayon", "hari ini"],
  "yesterday": ["ម្សិលមិញ", "昨天", "hôm qua", "kahapon", "semalam"],
  "maternity": ["លំហែមាតុភាព", "产假", "thai sản", "panganganak", "bersalin"],
  "annual": ["ប្រចាំឆ្នាំ", "年假", "phép năm", "taunang", "tahunan"],
  "sick": ["ឈឺ", "病假", "ốm", "may sakit", "sakit"],
  "special": ["ពិសេស", "特别假", "đặc biệt", "espesyal", "khas"],
  "unpaid": ["គ្មានប្រាក់ឈ្នួល", "无薪", "không lương", "walang bayad", "tanpa gaji"],
  "min": ["នាទី", "分钟", "phút", "minuto", "minit"],
  "minutes": ["នាទី", "分钟", "phút", "minuto", "minit"],
  "waiting": ["កំពុងរង់ចាំ", "等待", "đang chờ", "naghihintay", "menunggu"],
  "supervisor": ["អ្នកគ្រប់គ្រងផ្នែក", "主管", "giám sát", "superbisor", "penyelia"],
  "manager": ["អ្នកគ្រប់គ្រង", "经理", "quản lý", "tagapamahala", "pengurus"],
  "valid": ["មានសុពលភាព", "有效", "còn hiệu lực", "balido", "sah"],
  "missing": ["ខ្វះ", "缺少", "thiếu", "kulang", "tiada"],
  "paid": ["បានបង់", "已支付", "đã trả", "bayad na", "dibayar"],
  "submitted": ["បានដាក់ស្នើ", "已提交", "đã nộp", "naisumite", "dihantar"],
  "draft": ["សេចក្តីព្រាង", "草稿", "bản nháp", "borador", "draf"],
  "settlement": ["ការទូទាត់ចុងក្រោយ", "结算", "quyết toán", "huling bayad", "penyelesaian"],
  "payments": ["ការទូទាត់", "付款", "các khoản thanh toán", "mga bayad", "bayaran"],
  "payment": ["ការទូទាត់", "付款", "thanh toán", "bayad", "bayaran"],
  "advance": ["ប្រាក់បើកមុន", "预支", "tạm ứng", "paunang bayad", "pendahuluan"],
  "available": ["នៅសល់", "可用", "còn lại", "natitira", "baki"],
  "taken": ["បានប្រើ", "已休", "đã nghỉ", "nagamit", "diambil"],
  "accrued": ["បានសន្សំ", "已累计", "đã tích lũy", "naipon", "terkumpul"],
  "entitled": ["មានសិទ្ធិ", "应享", "được hưởng", "karapatan", "layak"],
  "month": ["ខែ", "月", "tháng", "buwan", "bulan"],
  "week": ["សប្តាហ៍", "周", "tuần", "linggo", "minggu"],
  "day": ["ថ្ងៃ", "天", "ngày", "araw", "hari"],
  "more": ["ទៀត", "更多", "nữa", "pa", "lagi"],
  "ends": ["ផុតកំណត់", "到期", "hết hạn", "matatapos", "tamat"],
  "started": ["ចាប់ផ្តើម", "入职", "bắt đầu", "nagsimula", "mula"],
  "renewals": ["ការបន្ត", "续签", "gia hạn", "pag-renew", "pembaharuan"],
  "renewal": ["ការបន្ត", "续签", "gia hạn", "pag-renew", "pembaharuan"],
  "approval": ["ការអនុម័ត", "审批", "phê duyệt", "pag-apruba", "kelulusan"],
  "requests": ["សំណើ", "申请", "yêu cầu", "mga kahilingan", "permohonan"],
  "requested": ["បានស្នើ", "已申请", "đã yêu cầu", "hiniling", "dipohon"],
  "permits": ["លិខិតអនុញ្ញាត", "许可证", "giấy phép", "mga permit", "permit"],
  "permit": ["លិខិតអនុញ្ញាត", "许可证", "giấy phép", "permit", "permit"],
  "without": ["គ្មាន", "没有", "không có", "walang", "tanpa"],
  "departments": ["ផ្នែក", "部门", "bộ phận", "mga departamento", "jabatan"],
  "department": ["ផ្នែក", "部门", "bộ phận", "departamento", "jabatan"],
  "cost": ["ថ្លៃ", "费用", "chi phí", "gastos", "kos"],
  "salary": ["ប្រាក់ខែ", "工资", "lương", "sahod", "gaji"],
  "tax": ["ពន្ធ", "税", "thuế", "buwis", "cukai"],
  "public holiday": ["ថ្ងៃឈប់សម្រាកសាធារណៈ", "公共假日", "ngày lễ", "pista opisyal", "cuti umum"],
  "holiday": ["ថ្ងៃឈប់សម្រាក", "假日", "ngày lễ", "pista opisyal", "cuti umum"],
  "new": ["ថ្មី", "新", "mới", "bago", "baru"],
  "next": ["បន្ទាប់", "下次", "tiếp theo", "susunod", "seterusnya"],
  "type": ["ប្រភេទ", "类型", "loại", "uri", "jenis"],
  "issued": ["បានចេញ", "已发放", "đã cấp", "naibigay", "dikeluarkan"],
  "printed": ["បានបោះពុម្ព", "已打印", "đã in", "naimprenta", "dicetak"],
  "hired": ["បានជ្រើសរើស", "已录用", "đã tuyển", "natanggap", "diambil bekerja"],
  "candidates": ["បេក្ខជន", "候选人", "ứng viên", "mga kandidato", "calon"],
  "missed scans": ["ស្កេនខកខាន", "漏打卡", "quên chấm công", "hindi na-scan", "imbasan tertinggal"],
  "gate": ["ច្រកទ្វារ", "大门", "cổng", "tarangkahan", "pintu pagar"],
  "quarterly": ["ប្រចាំត្រីមាស", "季度", "hàng quý", "kada quarter", "suku tahunan"],
  "monthly": ["ប្រចាំខែ", "每月", "hàng tháng", "buwanan", "bulanan"],
  "direct": ["ផ្ទាល់", "直接", "trực tiếp", "direkta", "langsung"],
  "indirect": ["មិនផ្ទាល់", "间接", "gián tiếp", "hindi direkta", "tidak langsung"],
  "returning": ["ត្រឡប់មកវិញ", "返岗", "trở lại", "babalik", "kembali"],
  "not": ["មិន", "未", "không", "hindi", "tidak"],
  "and": ["និង", "和", "và", "at", "dan"],
  "with": ["ជាមួយ", "与", "với", "kasama", "dengan"],
  "for": ["សម្រាប់", "用于", "cho", "para sa", "untuk"],
  "from": ["ពី", "从", "từ", "mula", "dari"],
  "open": ["បើក", "未完成", "đang mở", "bukas", "terbuka"],
  "closed": ["បានបិទ", "已关闭", "đã đóng", "sarado", "ditutup"],
  "done": ["រួចរាល់", "已完成", "đã xong", "tapos na", "selesai"],
  "in progress": ["កំពុងដំណើរការ", "进行中", "đang thực hiện", "isinasagawa", "dalam proses"],
  "expires": ["ផុតកំណត់", "到期", "hết hạn", "mapapaso", "tamat"],
  "expiring": ["ជិតផុតកំណត់", "即将到期", "sắp hết hạn", "mapapaso", "hampir tamat"],
  "next due": ["ដល់កំណត់បន្ទាប់", "下次到期", "hạn tiếp theo", "susunod na takdang petsa", "tarikh akhir seterusnya"],
  // Attendance / leave lines (HR absent + attendance answers) — our own words
  "on approved leave": ["ឈប់សម្រាកមានការអនុម័ត", "已批准请假", "nghỉ phép đã duyệt", "naka-leave na aprubado", "bercuti yang diluluskan"],
  "without leave": ["គ្មានច្បាប់ឈប់", "未请假", "không phép", "walang paalam", "tanpa cuti"],
  "not at work": ["មិននៅកន្លែងការងារ", "未到岗", "không đi làm", "wala sa trabaho", "tidak bekerja"],
  "at work": ["នៅកន្លែងការងារ", "在岗", "đi làm", "nasa trabaho", "bekerja"],
  "scheduled": ["តាមកាលវិភាគ", "应到", "theo lịch", "naka-iskedyul", "dijadualkan"],
  "of": ["ក្នុងចំណោម", "/", "trên", "sa", "daripada"],
  "on": ["នៅ", "于", "ngày", "noong", "pada"],
  "daily report": ["របាយការណ៍ប្រចាំថ្ងៃ", "日报", "báo cáo ngày", "pang-araw-araw na ulat", "laporan harian"],
  "leave": ["ច្បាប់ឈប់សម្រាក", "请假", "nghỉ phép", "bakasyon", "cuti"],
  "gate scans": ["ការស្កេនច្រកទ្វារ", "门禁扫描", "quét cổng", "scan sa tarangkahan", "imbasan pintu pagar"],
  "scans": ["ការស្កេន", "扫描", "lượt quét", "scan", "imbasan"],
  "early": ["មុនម៉ោង", "早", "sớm", "maaga", "awal"],
  "arrival": ["ការមកដល់", "到岗", "giờ đến", "pagdating", "ketibaan"],
  "with the supervisor": ["នៅប្រធានក្រុម", "在主管处", "ở giám sát", "nasa superbisor", "pada penyelia"],
  // Compliance overview (Yai Agent snapshot)
  "overview": ["ទិដ្ឋភាពទូទៅ", "概览", "tổng quan", "pangkalahatang-tanaw", "gambaran keseluruhan"],
  "in the next": ["ក្នុងរយៈពេល", "未来", "trong", "sa susunod na", "dalam tempoh"],
  "in": ["ក្នុង", "在", "trong", "sa", "dalam"],
  "security": ["សន្តិសុខ", "安全", "an ninh", "seguridad", "keselamatan"],
  "open findings": ["បញ្ហារកឃើញមិនទាន់បិទ", "未关闭问题", "phát hiện còn mở", "bukas na natuklasan", "penemuan terbuka"],
  "findings": ["បញ្ហារកឃើញ", "问题项", "phát hiện", "natuklasan", "penemuan"],
  "awaiting verification": ["រង់ចាំការផ្ទៀងផ្ទាត់", "待验证", "chờ xác minh", "naghihintay ng beripikasyon", "menunggu pengesahan"],
  "needing action": ["ត្រូវការចាត់វិធានការ", "需处理", "cần xử lý", "kailangang aksyunan", "perlu tindakan"],
  "inspections": ["ការត្រួតពិនិត្យ", "检查", "kiểm tra", "inspeksyon", "pemeriksaan"],
  "plans": ["ផែនការ", "计划", "kế hoạch", "plano", "pelan"],
  "failed items": ["ចំណុចមិនជាប់", "不合格项", "mục không đạt", "bagsak na item", "item gagal"],
  // Other HR detail words
  "last": ["ចុងក្រោយ", "最近", "cuối", "huling", "terakhir"],
  "latest": ["ចុងក្រោយបំផុត", "最新", "mới nhất", "pinakabago", "terkini"],
  "probation": ["សាកល្បងការងារ", "试用期", "thử việc", "probasyon", "percubaan"],
  "closes": ["បិទ", "截止", "đóng", "magsasara", "ditutup"],
  "full": ["ពេញ", "全额", "đủ", "buo", "penuh"],
  "partly": ["មួយផ្នែក", "部分", "một phần", "bahagya", "sebahagian"],
  "bill": ["វិក្កយបត្រ", "账单", "hóa đơn", "singil", "bil"],
  "bills": ["វិក្កយបត្រ", "账单", "hóa đơn", "singil", "bil"],
  "receipt": ["បង្កាន់ដៃ", "收据", "biên lai", "resibo", "resit"],
  "employer": ["និយោជក", "雇主", "chủ sử dụng lao động", "amo", "majikan"],
  "employee": ["និយោជិត", "员工", "người lao động", "empleyado", "pekerja"],
  "worker": ["កម្មករ", "工人", "công nhân", "manggagawa", "pekerja"],
  "contract": ["កិច្ចសន្យា", "合同", "hợp đồng", "kontrata", "kontrak"],
  "payroll": ["ប្រាក់បៀវត្ស", "工资", "bảng lương", "sahod", "gaji"],
  "card": ["កាត", "卡", "thẻ", "kard", "kad"],
  "cards": ["កាត", "卡", "thẻ", "kard", "kad"],
  "new joiners": ["បុគ្គលិកថ្មី", "新员工", "nhân viên mới", "bagong empleyado", "pekerja baharu"],
  "joiners": ["បុគ្គលិកថ្មី", "新员工", "nhân viên mới", "bagong empleyado", "pekerja baharu"],
  "overtime": ["ម៉ោងបន្ថែម", "加班", "tăng ca", "overtime", "kerja lebih masa"],
  "daily cap": ["កំណត់ប្រចាំថ្ងៃ", "每日上限", "giới hạn ngày", "arawang limit", "had harian"],
  "checked": ["បានពិនិត្យ", "已核对", "đã kiểm tra", "nasuri", "disemak"],
  "sent": ["បានផ្ញើ", "已发送", "đã gửi", "naipadala", "dihantar"],
  "received": ["បានទទួល", "已收到", "đã nhận", "natanggap", "diterima"],
  "recorded": ["បានកត់ត្រា", "已记录", "đã ghi", "naitala", "direkodkan"],
  "months": ["ខែ", "个月", "tháng", "buwan", "bulan"],
  "year": ["ឆ្នាំ", "年", "năm", "taon", "tahun"],
  "rates": ["អត្រា", "费率", "mức", "rate", "kadar"],
  "pension": ["សោធននិវត្តន៍", "养老金", "hưu trí", "pensiyon", "pencen"],
  "occupational risk": ["ហានិភ័យការងារ", "职业风险", "rủi ro nghề nghiệp", "panganib sa trabaho", "risiko pekerjaan"],
  "health": ["សុខភាព", "医疗", "y tế", "kalusugan", "kesihatan"],
  "wage base": ["មូលដ្ឋានប្រាក់ឈ្នួល", "工资基数", "mức lương đóng", "batayang sahod", "asas gaji"],
  "interview": ["សម្ភាសន៍", "面试", "phỏng vấn", "interbyu", "temu duga"],
  "interviews": ["សម្ភាសន៍", "面试", "phỏng vấn", "interbyu", "temu duga"],
  "onboarding": ["ការចូលធ្វើការ", "入职", "nhận việc", "onboarding", "kemasukan"],
  "job posts": ["ការប្រកាសការងារ", "招聘岗位", "tin tuyển dụng", "job post", "iklan jawatan"],
  "to print": ["ត្រូវបោះពុម្ព", "待打印", "cần in", "ipi-print", "untuk dicetak"],
  "damaged": ["ខូច", "损坏", "hư hỏng", "sira", "rosak"],
  "lost": ["បាត់", "遗失", "mất", "nawala", "hilang"],
  "mandatory": ["ចាំបាច់", "必修", "bắt buộc", "sapilitan", "wajib"],
  "training": ["វគ្គបណ្តុះបណ្តាល", "培训", "đào tạo", "pagsasanay", "latihan"],
  "trainings": ["វគ្គបណ្តុះបណ្តាល", "培训", "đào tạo", "pagsasanay", "latihan"],
  "trained": ["បានបណ្តុះបណ្តាល", "已培训", "đã đào tạo", "nasanay", "dilatih"],
  "sessions": ["វគ្គ", "场次", "buổi", "sesyon", "sesi"],
  "programs": ["កម្មវិធី", "项目", "chương trình", "programa", "program"],
  "resignations": ["ការលាឈប់", "离职", "nghỉ việc", "pagbibitiw", "peletakan jawatan"],
  "resigning": ["កំពុងលាឈប់", "即将离职", "sắp nghỉ việc", "magbibitiw", "akan berhenti"],
  "renewed": ["បានបន្ត", "已续签", "đã gia hạn", "na-renew", "diperbaharui"],
  "visa": ["ទិដ្ឋាការ", "签证", "thị thực", "visa", "visa"],
  "visas": ["ទិដ្ឋាការ", "签证", "thị thực", "visa", "visa"],
  "benefits": ["អត្ថប្រយោជន៍", "福利", "phúc lợi", "benepisyo", "faedah"],
  "holidays": ["ថ្ងៃឈប់សម្រាក", "假日", "ngày lễ", "pista opisyal", "hari cuti"],
  "report": ["របាយការណ៍", "报表", "báo cáo", "ulat", "laporan"],
  "reports": ["របាយការណ៍", "报表", "báo cáo", "ulat", "laporan"],
  "team": ["ក្រុម", "团队", "nhóm", "koponan", "pasukan"],
  "turnover": ["អត្រាចេញពីការងារ", "流失率", "tỷ lệ nghỉ việc", "turnover", "pusing ganti"],
  "seniority": ["អតីតភាព", "工龄", "thâm niên", "seniority", "kekananan"],
  "indemnity": ["សំណង", "补偿金", "trợ cấp", "indemnity", "pampasan"],
  "shifts": ["វេន", "班次", "ca", "shift", "syif"],
  "transport": ["ការដឹកជញ្ជូន", "交通", "đi lại", "transportasyon", "pengangkutan"],
  "meal": ["អាហារ", "餐", "bữa ăn", "pagkain", "makan"],
  "incentive": ["ប្រាក់លើកទឹកចិត្ត", "奖金", "thưởng", "insentibo", "insentif"],
  "evaluations": ["ការវាយតម្លៃ", "评估", "đánh giá", "pagsusuri", "penilaian"],
  "review": ["ការវាយតម្លៃ", "评估", "đánh giá", "pagsusuri", "penilaian"],
  "score": ["ពិន្ទុ", "得分", "điểm", "iskor", "skor"],
  "average": ["មធ្យម", "平均", "trung bình", "average", "purata"],
  "safety": ["សុវត្ថិភាព", "安全", "an toàn", "kaligtasan", "keselamatan"],
  "fire drill": ["សមយុទ្ធអគ្គិភ័យ", "消防演习", "diễn tập PCCC", "fire drill", "latihan kebakaran"],
  "minimum": ["អប្បបរមា", "最低", "tối thiểu", "minimum", "minimum"],
  "none": ["គ្មាន", "无", "không có", "wala", "tiada"],
  "cancelled": ["បានលុបចោល", "已取消", "đã hủy", "kinansela", "dibatalkan"],
  "archived": ["បានរក្សាទុក", "已归档", "đã lưu trữ", "naka-archive", "diarkibkan"],
  "applied": ["បានដាក់ពាក្យ", "已申请", "đã nộp", "nag-apply", "telah memohon"],
  "returned": ["បានប្រគល់វិញ", "已归还", "đã trả", "naibalik", "dipulangkan"],
};
const LBL_MAP = {}; // English (lower case) → [km, zh, vi, tl, ms]
LBL_KEYS.forEach((k, i) => { LBL_MAP[k] = ["km", "zh", "vi", "tl", "ms"].map((l) => LBL[l][i]); });
Object.assign(LBL_MAP, LBL_MORE);
const LBL_LI = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
const LBL_RE = new RegExp(`\\b(${Object.keys(LBL_MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/ /g, "\\s+")).join("|")})\\b`, "gi");
/** "present 346 · late 22" → "hadir 346 · lewat 22" for the M4 (figures, names and codes untouched). */
/* Department names: the org chart's own map (siteTranslationsTITLE.json, [km, zh, vi, tl, ms]), plus the three
   workforce section names it does not have (our own words). */
const DEPTS = ["Accounting", "Admin", "Compliance", "Cutting", "HR", "IT", "Maintenance", "Management", "Mechanic Office", "Merchandising", "Packing & Finishing",
  "Packing Office", "Planning", "Production", "Production Office", "Quality", "Security", "Sewing", "Shipping", "Warehouse", "Warehouse Office", "Factory management"];
const DEPT_MAP = { Finishing: ["ផ្នែកបញ្ចប់", "后整部", "Hoàn thiện", "Finishing", "Kemasan"], QC: ["ផ្នែកត្រួតពិនិត្យគុណភាព", "质检部", "QC", "QC", "QC"], Office: ["ការិយាល័យ", "办公室", "Văn phòng", "Opisina", "Pejabat"] };
DEPTS.forEach((k) => { if (Array.isArray(TITLE_TR[k])) DEPT_MAP[k] = TITLE_TR[k]; });
for (const [k, tl] of [["Warehouse", "Bodega"], ["Warehouse Office", "Opisina ng Bodega"]]) if (DEPT_MAP[k]) DEPT_MAP[k] = DEPT_MAP[k].map((v, i) => (i === 3 ? tl : v)); // Tagalog, our own word
const DEPT_RE = new RegExp(`\\b(${Object.keys(DEPT_MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[&]/g, "\\&").replace(/ /g, "\\s")).join("|")})\\b`, "g");
/** "Sewing Line-3 · Warehouse" → "ផ្នែកដេរ Line-3 · ឃ្លាំង"; titles such as "Leave Management" stay whole. */
export function localizeDepts(text, lang) {
  const li = LBL_LI[lang];
  if (li === undefined) return String(text || "");
  return String(text || "").replace(DEPT_RE, (m, _g, at, all) => {
    if (/[A-Za-z]\s?$/.test(all.slice(Math.max(0, at - 2), at)) || /^\s?(Management|Hub|Center|Report|Officer|Manager)\b/.test(all.slice(at + m.length, at + m.length + 12))) return m;
    if (/[/\w-]/.test(all[at - 1] || "") || all.slice(at + m.length, at + m.length + 2) === " →") return m;
    return DEPT_MAP[m][li] || m;
  });
}
/** True when a km/zh reply is not really in that language (the M4's "translation busy" note, or English figures). */
export function untranslated(answer, lang) {
  const a = String(answer || "");
  if (/翻译暂时繁忙|翻译.{0,4}忙|ការបកប្រែ.{0,6}រវល់|translation (is )?busy/i.test(a)) return true;
  const re = lang === "km" ? /[\u1780-\u17FF]/g : lang === "zh" ? /[\u4E00-\u9FFF]/g : null;
  if (!re) return false;
  const own = (a.match(re) || []).length;
  const lat = (a.replace(/\[[^\]]*\]\([^)]*\)/g, "").match(/[A-Za-z]/g) || []).length;
  return own < lat * (lang === "zh" ? 0.25 : 0.5);
}
export function localizeLabels(text, lang) {
  const li = LBL_LI[lang];
  if (li === undefined) return String(text || "");
  // markdown links ("[Open → Leave Management](…)") stay as they are; only the text around them is translated
  return clean(String(text || "").split(/(\[[^\]]*\]\([^)]*\))/).map((part, i) => (i % 2 ? part : localizeText(phrases(part, lang), li, lang))).join(""));
}
function localizeText(text, li, lang) {
  return localizeDepts(text, lang).replace(LBL_RE, (m, _g, at, all) => {
    if (/[/\w-]/.test(all[at - 1] || "") || /[-/_]/.test(all[at + m.length] || "") || all.slice(at + m.length, at + m.length + 2) === " →") return m; // links, codes, "Open →"
    const tr = LBL_MAP[m.toLowerCase().replace(/\s+/g, " ")];
    return tr ? tr[li] : m;
  });
}
