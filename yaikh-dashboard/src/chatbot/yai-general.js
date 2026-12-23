/* The general "Yai AI Agent" (floating Yai button · General Assistant) and every retired Gemini call site.
   Yai M4 only — no Gemini, no outside AI (2026-12-22):
   1. a department's own skills answer first, from the exact records (HR, CSR, then the other PAs by their words);
   2. otherwise Big Brain (/api/m1/boss/query: the M4 over every PA's records) — one call, 19 s cap (server 18 s);
   3. never a dead end: what Yai can answer, in the asker's language. */
import { langOf6, localizeLabels, untranslated } from "./pa-skill-kit";
import { recordsAnswer } from "./records-first";

const BOT_SLUG = {
  "HR PA": "hr", "Finance PA": "accounting", "Accounting PA": "accounting", "Admin PA": "admin", "CE Assistant": "ce", "CE PA": "ce",
  "YTM PA": "ytm", "CSR PA": "csr", "Shipping PA": "shipping", "MRP PA": "mrp", "QA PA": "qa", "Production PA": "production",
  "4DP PA": "4dp", "YPI PA": "ypi", "Social PA": "social", "Sales PA": "sales",
};
const HR_RE = /headcount|how many (staff|workers|employees|people)|\bstaff\b|workers?\b|employee|attendance|absent|\blate\b|left early|on leave|leave (balance|today|approval)|payslip|payroll|salary|wage|overtime|\bot\b|contract|resign|recruit|candidate|nssf|visa|work permit|training|evaluation|benefit|id card|gate pass|new joiner|bonus|incentive|\btos\b|បុគ្គលិក|វត្តមាន|អវត្តមាន|យឺត|ច្បាប់|ប្រាក់ខែ|បៀវត្ស|员工|工人|考勤|缺勤|迟到|请假|工资|加班|合同|离职|nhân viên|công nhân|chấm công|vắng|đi muộn|nghỉ phép|lương|tăng ca|empleyado|manggagawa|liban|nahuli|naka-leave|sahod|pekerja|kakitangan|lewat|tidak hadir|cuti|gaji/i;
const SLUG_WORDS = [
  ["shipping", /shipment|shipping|container|forwarder|\betd\b|\beta\b|booking|វិក្កយបត្រដឹកជញ្ជូន|出货|货柜/i],
  ["mrp", /\bmrp\b|material|fabric|trims?\b|inventory|stock|warehouse stock|វត្ថុធាតុដើម|物料|面料/i],
  ["qa", /\bqa\b|\baql\b|defect|inspection|final audit|reject|ការត្រួតពិនិត្យគុណភាព|质检|次品/i],
  ["production", /production|output|efficiency|\bwip\b|sewing output|target|ផលិតកម្ម|产量|效率/i],
  ["ytm", /machine|maintenance|repair|needle|spare part|ម៉ាស៊ីន|机器|维修/i],
  ["4dp", /\b4dp\b|master plan|\btna\b|line plan|pp meeting/i],
  ["sales", /sales|buyer|quotation|order book|revenue|ការលក់|销售/i],
  ["admin", /purchase request|\bpr\b|visitor|meeting room|ticket|y ?shop|car booking|fire alarm|cctv/i],
  ["accounting", /accounting|bill claim|expense|cash ?book|bank|e-?invoice|vat/i],
  ["ce", /\bce\b|standard time|\bgsd\b|smv|line balanc|style breakdown/i],
];
const HELP = {
  en: "I answer from the factory's own records. Try: \"how many workers are absent today\", \"payroll this month\", \"certificates expiring\", \"machines in repair\", \"shipments this week\", or open a department PA from the left menu.",
  km: "ខ្ញុំឆ្លើយពីកំណត់ត្រារបស់រោងចក្រ។ សាកសួរ៖ \"ថ្ងៃនេះបុគ្គលិកអវត្តមានប៉ុន្មាននាក់\" \"បៀវត្សរ៍ខែនេះ\" \"វិញ្ញាបនបត្រជិតផុតកំណត់\" ឬបើក PA របស់ផ្នែកពីម៉ឺនុយខាងឆ្វេង។",
  zh: "我根据工厂自己的记录回答。可以问：“今天有多少人缺勤”“本月工资”“即将到期的证书”，或从左侧菜单打开部门 PA。",
  vi: "Tôi trả lời từ hồ sơ của nhà máy. Hãy hỏi: \"hôm nay có bao nhiêu người vắng mặt\", \"bảng lương tháng này\", \"chứng chỉ sắp hết hạn\", hoặc mở PA của bộ phận ở menu bên trái.",
  tl: "Sumasagot ako mula sa sariling talaan ng pabrika. Subukan: \"ilan ang liban ngayon\", \"payroll ngayong buwan\", \"mga sertipikong mapapaso\", o buksan ang PA ng departamento sa kaliwang menu.",
  ms: "Saya menjawab daripada rekod kilang sendiri. Cuba: \"berapa pekerja tidak hadir hari ini\", \"gaji bulan ini\", \"sijil hampir tamat\", atau buka PA jabatan di menu kiri.",
};
const uiLangNow = () => { try { return (localStorage.getItem("app-language") || "en").toLowerCase(); } catch (e) { return "en"; } };
const capped = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

async function bigBrain(question, history, lang) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 19000); // server caps Big Brain at 18 s; the snapshot is already on screen
  try {
    const r = await fetch("/api/m1/boss/query", {
      method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, lang, history: (history || []).slice(-6).map((m) => ({ from: m.from === "user" ? "user" : "bot", text: typeof m.text === "string" ? m.text.slice(0, 600) : "" })) }),
    });
    if (!r.ok || !/json/i.test(r.headers.get("content-type") || "")) return null; // an HTML error page is a failure at once
    const j = await r.json().catch(() => null);
    const a = typeof j?.answer === "string" && !j?.fallback ? j.answer.trim() : ""; // the busy line is not an answer
    if (!a || /busy|រវល់|正忙|繁忙|đang bận|abala|sibuk/i.test(a.slice(0, 100))) return null;
    return untranslated(a, lang) ? null : a; // English figures for a km/zh question: our translated snapshot stays
  } catch (e) { return null; } finally { clearTimeout(tm); }
}

/* The factory today from the department records (no model): HR attendance + leave, Compliance overview. */
export async function snapshot(lang) {
  const first = (x, n = 1) => String(x?.text || "").replace(/\[Open → [^\]]*\]\([^)]*\)/g, "").split("\n").filter(Boolean).slice(0, n).join("\n");
  const [att, lv, comp] = await Promise.all([
    import("./HR-PA/hr-pa").then((m) => m.hrPaAnswer("Attendance today", [], "en")).catch(() => null),
    import("./HR-PA/hr-pa").then((m) => m.hrPaAnswer("Pending leave approvals", [], "en")).catch(() => null),
    import("./CSR-PA/csr-skills").then((m) => m.csrPaAnswer("compliance overview", [], "en")).catch(() => null),
  ]);
  const parts = [first(att), first(lv), first(comp, 4)].filter(Boolean);
  if (!parts.length) return null;
  const head = { en: "🏭 The factory today (from the records):", km: "🏭 រោងចក្រថ្ងៃនេះ (ពីកំណត់ត្រា)៖", zh: "🏭 今日工厂概况（来自记录）：", vi: "🏭 Nhà máy hôm nay (từ hồ sơ):", tl: "🏭 Ang pabrika ngayon (mula sa talaan):", ms: "🏭 Kilang hari ini (daripada rekod):" }[lang] || "🏭 The factory today (from the records):";
  return localizeLabels(`${head}\n\n${parts.join("\n\n")}`, lang);
}

/** One answer for the general assistant: { text, source, pa }. */
export async function yaiGeneralAnswer(message, history = [], opts = {}) {
  const raw = String(message || "").replace(/\[IMAGE_DATA:[^\]]*\]/g, "").trim();
  // The question's own language decides (an English question gets English even if an old language setting says Khmer).
  void uiLangNow;
  const lang = langOf6(raw);
  const uiLang = opts.uiLang || { km: "kh", zh: "ch" }[lang] || lang;
  if (!raw) return { text: HELP[lang] || HELP.en, source: "help" };
  let slug = BOT_SLUG[opts.botName] || null;
  if (!slug) { // the general assistant: the owning PA's own skill, the same way as Big Brain
    const r = await recordsAnswer(raw, history, { siteLang: opts.uiLang }).catch(() => null);
    if (r) return { text: r.text, source: r.source, pa: r.pas[0] };
  }
  try {
    // CSR only for Compliance / ESG questions ("summary of the factory" is Big Brain, not the compliance overview)
    if (!slug) { const { csrRoute } = await import("./CSR-PA/csr-skills"); const k = csrRoute(raw, lang)[0]; if (k && (k !== "compOverview" || /complian|អនុលោម|合规|tuân thủ|pagsunod|pematuhan/i.test(raw))) slug = "csr"; }
  } catch (e) { /* next */ }
  if (!slug && HR_RE.test(raw)) slug = "hr";
  if (!slug) slug = (SLUG_WORDS.find(([, re]) => re.test(raw)) || [])[0] || null;
  if (slug) {
    try {
      let r = null;
      if (slug === "hr") { const { hrPaAnswer } = await import("./HR-PA/hr-pa"); r = await capped(hrPaAnswer(raw, history, uiLang), 15000); }
      else { const { paLiveAnswer } = await import("./pa-live"); r = await capped(paLiveAnswer(slug, raw, history, uiLang), 15000); }
      if (r?.text) return { text: r.text, source: r.source || "records", pa: slug };
    } catch (e) { /* Big Brain */ }
  }
  // Big Brain (one M4 call, 9 s) races our own records snapshot: whichever is ready first is shown (the snapshot within
  // ~3 s), and a valid Big Brain answer that comes later replaces it in place (opts.onUpgrade).
  const snap = snapshot(lang);
  const bb = bigBrain(raw, history, lang);
  if (opts.onUpgrade) {
    const first = await capped(Promise.race([snap.then((x) => (x ? { k: "snap", x } : new Promise(() => {}))), bb.then((x) => (x ? { k: "bb", x } : new Promise(() => {})))]), 9000);
    if (first?.k === "bb") return { text: first.x, source: "m4", pa: "all" };
    if (first?.k === "snap") { bb.then((a) => { if (a) opts.onUpgrade(a); }); return { text: first.x, source: "records", pa: "all" }; }
  }
  const a = await bb;
  if (a) return { text: a, source: "m4", pa: "all" };
  const s2 = await capped(snap, 6000);
  if (s2) return { text: s2, source: "records", pa: "all" };
  return { text: HELP[lang] || HELP.en, source: "help" };
}
/* The general panel does not render links: "[Open → Daily report](/experience/…)" becomes "📍 Daily report". */
export const plainLinks = (x) => String(x || "").replace(/\[Open → ([^\]]+)\]\((\/experience\/[^)\s]+)\)/g, "📍 $1");
export async function yaiGeneralText(message, history = [], opts = {}) {
  const o = opts.onUpgrade ? { ...opts, onUpgrade: (t) => opts.onUpgrade(plainLinks(t)) } : opts;
  return plainLinks((await yaiGeneralAnswer(message, history, o)).text);
}
