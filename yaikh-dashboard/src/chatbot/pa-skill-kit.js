/* PA skill kit (2026-12-22) — shared by the PA skill layers (HR-PA/hr-skills.js; CSR and others add their own
 * <PA>-PA/<pa>-skills.js on top of this). Small, exact helpers only: cached GETs of our own /api routes,
 * date / money formatting, the 6-language detector, month / line parsing and the "Open →" deep link that
 * bot-modules.js renders as an in-app link. No outside AI is called from here. */

export const BASE = "/experience/dashboard";
const cache = new Map();
/** GET one of our /api routes with a short cache (a PA conversation asks many questions in a row). */
export const getJ = (u, ttl = 60e3) => {
  const hit = cache.get(u);
  if (hit && Date.now() - hit.at < ttl) return hit.p;
  // 12 s cap and one retry: a slow or failed read must not turn into a "0" answer.
  const once = () => { const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000); return fetch(u, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(tm)); };
  const p = once().then((v) => v || once());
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
export const weekStart = (today) => { const d = new Date(`${today}T00:00:00Z`); return addDays(today, -((d.getUTCDay() + 6) % 7)); };

/* ---------------- language: EN · KM · ZH · VI · TL · MS ---------------- */
const VI_RE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const TL_RE = /\b(ilan|sino|ngayon|mga|empleyado|manggagawa|kailan|saan|bakit|sahod|liban|ilang|ang mga)\b/i;
const MS_RE = /\b(berapa|siapa|hari ini|pekerja|kakitangan|cuti|gaji|bulan ini|minggu ini|tidak hadir|kehadiran|senaraikan)\b/i;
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
const LBL_RE = new RegExp(`\\b(${LBL_KEYS.map((k) => k.replace(/ /g, "\\s+")).join("|")})\\b`, "gi");
/** "present 346 · late 22" → "hadir 346 · lewat 22" for the M4 (figures, names and codes untouched). */
export function localizeLabels(text, lang) {
  const tr = LBL[lang];
  if (!tr) return String(text || "");
  return String(text || "").replace(LBL_RE, (m, _g, at, all) => { if (/[/\w-]/.test(all[at - 1] || "") || /[-/_]/.test(all[at + m.length] || "")) return m; const i = LBL_KEYS.indexOf(m.toLowerCase().replace(/\s+/g, " ")); return i >= 0 ? tr[i] : m; });
}
