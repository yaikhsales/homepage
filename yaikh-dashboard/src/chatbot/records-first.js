/* Big Brain answers from the records first (Gamini 2026-12-23: "PAs answer from the records, in the user's language").
 *
 * Big Brain holds no answers of its own here. It finds the department PA(s) a question belongs to and returns that
 * PA's OWN skill answer (the same functions the PA chats call), so the figures, the language and the access rules are the PA's:
 *  • the HR PA's worker view, and the Authorised HR / Other staff switch of Ministry Tasks, apply as they do in the HR PA;
 *  • pay, health, ID and named-person questions stay in the HR PA — they are never passed on to the general model;
 *  • Big Brain is read-only: it never switches the viewer's role and never writes a YTM board decision.
 * The PA's template is the final text: nothing the records answer is sent to the M4 for rewording (m4-gate.js, 2026-12-23).
 * Used by BigBrainPanel, the full-screen chat (bot-version2), My Tasks and the general assistant (yai-general). */
import { langOf6 } from "./pa-skill-kit";
import { viewerRole } from "./pa-answer-runner";
import { ministryKind } from "./HR-PA/ministry-skill";
import { healthDecline } from "./HR-PA/health-guard";
import { PRIVATE, MONEY, isGeneral, isHelpMe, generalAnswer, followOf } from "./m4-gate";

/* Words that belong to one PA, in EN · KM · ZH · VI · TL · MS. Order matters: the first PA wins, and a second PA is
 * only added when the question joins two subjects ("audits and machines"). Loose words ("late", "status") are left out. */
const PAS = [
  ["qa", /\baql\b|final (audit|inspection)|inline inspection|defects?\b|reject(ion)? rate|\byqms\b|customer complaints?|quality (hold|check|report|issue)|(garment|product|sewing) quality|កំហុស|អត្រាខូច|គុណភាព(ផលិតផល|ដេរ|សម្លៀកបំពាក់)|ពាក្យបណ្តឹង|次品|不良|缺陷|疵点|质检|产品质量|投诉|tỷ lệ lỗi|lỗi may|chất lượng sản phẩm|khiếu nại|depekto|reklamo|kecacatan|kualiti produk|aduan pelanggan/],
  ["csr", /\baudits?\b|auditor|\bc-?tpat\b|\boeko-?tex\b|\bfslm\b|\b6s\b|\bcaps?\b|corrective action|\bwrap\b|\bbsci\b|\bgrs\b|\bhigg\b|សវនកម្ម|កែតម្រូវ|^(?!.*(请假|工资|加班|采购|发票)).*审核|审计|验厂|整改|纠正|kiểm toán|(đợt|cuộc) đánh giá(?! (nhân viên|hiệu suất))|khắc phục|pag-?audit|pagwawasto|pembetulan/],
  ["accounting", /bill claims?|expense claims?|salary bills?|reimburs|cash ?book|e-?invoice|\bvat\b|accounting|purchase (request|requisition)s?|ទាមទារ|គណនេយ្យ|សំណើទិញ|报销|会计|采购申请|hoàn ứng|kế toán|đề nghị mua|tuntutan|perakaunan/],
  ["hr", /headcount|\b(staff|employees?|workers?)\b|attendance|\babsen|on leave|(annual|sick|unpaid|maternity) leave|leave (balance|request|approval|today)s?|pay ?slips?|payroll|salar(y|ies)|\bwages?\b|overtime|\bot\b|incentives?|resign|recruit|candidates?|\bnssf\b|\bvisas?\b|work permits?|new joiners?|tax on salary|probation|\bfdc\b|\budc\b|\bid cards?\b|fwcms|lacms|sicms|ministry tasks?|hr compliance|人事合规|អនុលោមភាពធនធានមនុស្ស|tuân thủ nhân sự|pematuhan hr|documents?.{0,16}\bexpir|\bexpir\w* documents?|ឯកសារ.{0,14}ផុតកំណត់|(证件|文件).{0,8}(到期|过期)|giấy tờ.{0,16}hết hạn|dokumento.{0,20}expire|dokumen.{0,16}tamat|pay ?day|public holidays?|(who (is|came) (in )?|\bpeople )late|late today|gate pass|training|fire drill|បុគ្គលិក|កម្មករ|វត្តមាន|មកយឺត|ឈប់សម្រាក|សុំច្បាប់|ប្រាក់ខែ|បៀវត្ស|ប្រាក់ឈ្នួល|លើកទឹកចិត្ត|ម៉ោងបន្ថែម|លាលែង|ទិដ្ឋាការ|បណ្តុះបណ្តាល|ពលករ|员工|工人|考勤|出勤|缺勤|迟到|请假|休假|工资|薪|加班|离职|辞职|招聘|社保|签证|工作证|培训|外籍|nhân viên|công nhân|chấm công|vắng mặt|đi muộn|nghỉ phép|lương|tăng ca|nghỉ việc|empleyado|manggagawa|\bliban\b|nahuli|naka-leave|sahod|pekerja|kakitangan|tidak hadir|kehadiran|\bcuti\b|\bgaji\b|kerja lebih masa/],
  ["ytm", /\bmachines?\b|mechanics?\b|needles?\b|spare parts?|downtime|\bytm\b|maintenance|forklift|ម៉ាស៊ីន|ម្ជុល|គ្រឿងបន្លាស់|ថែទាំ|机器|机修|断针|车针|机针|备件|停机|维修|保养|\bmáy\b|phụ tùng|bảo trì|makina|piyesa|karayom|\bmesin\b|jarum|alat ganti/],
  ["csr", /\bboilers?\b|pressure vessel|\b(lifts?|hoists?|elevators?)\b|ឡចំហាយ|ជណ្តើរយន្ត|锅炉|电梯|升降机|nồi hơi|thang máy|dandang/],
  ["csr", /\bdevices?\b|\bsensors?\b|\baiot\b|ឧបករណ៍(ចាប់|ណា|អ្វី|ទាំង|ដែល|.{0,12}ដាច់)|传感器|设备.{0,6}(离线|断开|在线)|(离线|断开).{0,6}设备|thiết bị.{0,20}(mất kết nối|ngoại tuyến|offline)|cảm biến|peranti/],
  ["csr", /\bwater\b|waste|effluent|\bsludge\b|\benergy\b|electric|\bkwh\b|solar|generator|\bco2\b|co₂|air quality|temperature|chemicals?|zdhc|\bmrsl\b|eco.?passport|\btank levels?\b|(?:water|fire|treatment) tanks?\b|calibration|\bsim-[a-z]{2}-|\besg\b|sustainab|\bai ?ot\b|\biot\b|sensors?\b|complian|certificates?|licen[cs]es?|\bpermits?\b|legal requirement|ទឹក(?!ប្រាក់|ចិត្ត|ដោះ|មុខ)|សំណល់|ថាមពល|អគ្គិសនី|គីមី|បរិស្ថាន|ខ្យល់|អនុលោម|វិញ្ញាបនបត្រ|អាជ្ញាប័ណ្ណ|用水|水(?!平)|废|能源|用电|电力|电费|太阳能|化学品|环境|温度|空气|合规|证书|许可证|传感器|\bnước(?! ngoài)|năng lượng|\bđiện(?! thoại)|không khí|hóa chất|chất thải|tuân thủ|chứng nhận|giấy phép|tubig|basura|kuryente|enerhiya|kemikal|sertipiko|pagsunod|\bair\b|\bsisa\b|tenaga|elektrik|kimia|\bsijil\b|pematuhan/],
  ["shipping", /shipments?|shipping|containers?|forwarder|\betd\b|\beta\b|vessels?|freight|customs\b|\bsb-\d|ដឹកជញ្ជូន|កុងតឺន័រ|គយ|នាំចេញ|出货|船务|集装箱|货柜|海关|清关|货运|vận chuyển|giao hàng|hải quan|lô hàng|kargamento|pagpapadala|aduana|penghantaran|kontena|kastam/],
  ["admin", /tickets?\b|meeting rooms?|visitors?|car bookings?|company cars?|fire alarms?|\bcctv\b|y ?shop|សំបុត្រ|បន្ទប់ប្រជុំ|ភ្ញៀវ|កាមេរ៉ា|រថយន្ត|工单|会议室|访客|用车|监控|火警|phòng họp|phiếu hỗ trợ|silid[- ]pulungan|bisita|bilik mesyuarat|pelawat|\btiket\b/],
  ["mrp", /\bmrp\b|materials?\b|fabrics?\b|\btrims?\b|\bboms?\b|សម្ភារៈ|វត្ថុធាតុ|ក្រណាត់|物料|面料|辅料|布料|nguyên (vật )?liệu|\bvải\b|vật tư|\btela\b|materyales|\bfabrik\b|\bkain\b|bahan mentah/],
  ["4dp", /\b4dp\b|master plan|line plan|factory plan|\btna\b|pp meeting|free lines?|capacity|ផែនការរោងចក្រ|សមត្ថភាព|总计划|工厂计划|产能|排产|kế hoạch tổng|năng lực|plano ng pabrika|kapasidad|pelan (induk|kilang)|kapasiti/],
  ["ypi", /tech[- ]?packs?|\bsamples?\b|\bypi\b|pre-?production|buyer approval|គំរូ|ឯកសារបច្ចេកទេស|样衣|样品|工艺包|工艺单|hàng mẫu|hồ sơ kỹ thuật|sampel/],
  ["ce", /\bsmv\b|\bgsd\b|\bcpm\b|cost per minute|line balanc|standard times?|bottleneck|style cost|learning curve|ពេលស្តង់ដារ|កកស្ទះ|标准工时|瓶颈|每分钟成本|thời gian chuẩn|cân bằng chuyền|điểm nghẽn|masa standard/],
  ["production", /\bproduction\b|\boutput\b|\bwip\b|\bywip\b|line efficien|\bsewn\b|finished goods|ផលិតកម្ម|ទិន្នផល|产量|生产|在制|sản lượng|sản xuất|produksyon|pengeluaran|\bkeluaran\b/],
  ["social", /facebook|tik ?tok|instagram|youtube|linked ?in|social media|បណ្តាញសង្គម|ហ្វេសប៊ុក|社交|脸书|抖音|mạng xã hội|media sosial/],
];
/* "What needs attention now?" is a whole-factory question; the chemicals past or near their date go with the answer. */
const ATTENTION = /\b(what|anything|something|which things?)\b.{0,24}\b(needs?|requires?)\b.{0,12}\b(attention|action)\b|អ្វី.{0,24}យកចិត្តទុកដាក់|យកចិត្តទុកដាក់.{0,12}អ្វី|需要(关注|注意|处理)(什么|的)|(什么|哪些).{0,8}需要(关注|注意|处理)|(cần|phải) (chú ý|quan tâm)|kailangan.{0,14}(pansin|atensyon)|perlu(kan)? perhatian/;
export async function attentionNote(raw, siteLang) {
  const t = String(raw || "").toLowerCase();
  if (!ATTENTION.test(t) || pickPas(raw).length) return "";
  const x = await capped(import("./CSR-PA/csr-skills").then((m) => m.chemicalsDue(askLang(raw, siteLang))), 9000);
  return x ? `\n\n${x}` : "";
}
/* Sales is not covered in Big Brain (it holds Yaikh's own contracts and subscriptions): a short line, no figures, no guess. */
const SALES = /\bsales?\b(?![- ]?(situation|samples?|orders?))|\bsold\b|\bsales? pipeline|\bsubscriptions?\b|ការលក់|ការជាវ|销售(?!情况)|销量|订阅|商机|bán hàng|doanh số|thuê bao|\bbenta\b|pagbebenta|suskripsyon|\bjualan\b|langganan/;
const SALES_LINE = {
  en: "Sales is not covered here in Big Brain. Please ask the sales team.",
  km: "Big Brain មិនឆ្លើយអំពីការលក់ទេ។ សូមសួរក្រុមការលក់។",
  zh: "Big Brain 不涵盖销售内容，请咨询销售团队。",
  vi: "Big Brain không trả lời về bán hàng. Vui lòng hỏi nhóm bán hàng.",
  tl: "Hindi saklaw ng Big Brain ang benta. Pakitanong sa sales team.",
  ms: "Jualan tidak diliputi dalam Big Brain. Sila tanya pasukan jualan.",
};
const JOINS = /\band\b|&|\+|,|និង|ព្រមទាំង|和|以及|、|，|\bvà\b|\bat\b|\bdan\b/;
/* "How do I…", "why…", "write…": advice, not a record. Big Brain answers it; the records only if Big Brain cannot. */
const ADVICE = /^(please )?(how (do|can|should|could|would) (i|we|you)\b|how to\b|why\b|explain\b|write\b|draft\b|translate\b|what does .* mean|what is an? )|ហេតុអ្វី|ធ្វើដូចម្តេច|សរសេរ|បកប្រែ|为什么|如何|怎么(写|做|样才)|写一|翻译|^(tại sao|làm thế nào|làm sao|viết|dịch)|^(bakit|paano|isulat)|^(mengapa|kenapa|bagaimana|tulis)/;
/* The whole factory ("how is the factory today?"): Big Brain's own subject; our daily snapshot when it has no real answer. */
const WHOLE = /(factory|everything|overall|departments?).{0,30}(today|now|doing|status|summary|overview)|(how is|status of|summary of|overview of).{0,20}(factory|everything|company)|(daily|morning|factory) (summary|brief|overview|report|status)|រោងចក្រ.{0,24}(ថ្ងៃនេះ|យ៉ាងណា|សង្ខេប)|(ថ្ងៃនេះ|សង្ខេប).{0,24}រោងចក្រ|工厂.{0,12}(今天|今日|情况|概况|怎么样)|(今天|今日).{0,8}工厂|nhà máy.{0,20}(hôm nay|thế nào)|pabrika.{0,20}(ngayon|kumusta)|kumusta.{0,16}pabrika|kilang.{0,20}(hari ini|bagaimana)|bagaimana.{0,16}kilang/;
/* "What is Yai?", "what can you do?": who it is and what to ask, no M4 job (it answered "that is not in our records"). */
const WHO = /^((hi|hello|hey)[ ,!.]*)?((who|what) (is|are) (you|yai|(the )?big brain)( and (what|how) .{0,30})?|(yai[, ]+)?what can (you|yai|big brain) (do|help( me| us)? with)( for (me|us))?)[ ?!.]*$|^(តើ ?)?(អ្នក|yai) ?(ជានរណា|ជាអ្វី|អាចធ្វើអ្វី|អាចជួយអ្វី)|^(你是谁|你能做什么|你会做什么|yai ?是什么)|^(bạn|yai) (là ai|là gì|làm được gì|có thể làm gì)|^(sino ka|ano ang (yai|kaya mong gawin))|^(siapa (awak|kamu|anda)|apa (itu yai|yang (awak|anda) boleh (buat|lakukan)))/;
const I_AM = { en: "I am Yai.", km: "ខ្ញុំគឺ Yai។", zh: "我是 Yai。", vi: "Tôi là Yai.", tl: "Ako si Yai.", ms: "Saya Yai." };
const ROLE_SWITCH = /(view|switch|act|log ?in|sign in) (user )?(as|to) |^i am |^i'm /;
const EN_PLAIN = /\b(the|is|are|was|what|which|how|who|when|where|show|list|any|do|does|today|this|many|much|our|my|in|of|for|with|and|need|needs)\b/i;
const ROLE_LINE = {
  en: "🔒 Big Brain cannot change who you are viewing as. Please do that in the HR PA.",
  km: "🔒 Big Brain មិនអាចប្តូរតួនាទីរបស់អ្នកបានទេ។ សូមប្តូរនៅក្នុង HR PA។",
  zh: "🔒 Big Brain 不能更改您的查看身份。请在 HR PA 中更改。",
  vi: "🔒 Big Brain không thể đổi vai trò xem của bạn. Vui lòng đổi trong HR PA.",
  tl: "🔒 Hindi mababago ng Big Brain ang iyong tungkulin. Gawin ito sa HR PA.",
  ms: "🔒 Big Brain tidak boleh menukar peranan anda. Sila tukar di HR PA.",
};
const PRIVATE_LINE = {
  en: "🔒 This is private HR or finance information. Please ask that department's own PA, which shows only what you are allowed to see.",
  km: "🔒 នេះជាព័ត៌មានឯកជនរបស់ផ្នែកធនធានមនុស្ស ឬហិរញ្ញវត្ថុ។ សូមសួរ PA របស់ផ្នែកនោះ ដែលបង្ហាញតែអ្វីដែលអ្នកមានសិទ្ធិមើល។",
  zh: "🔒 这属于人事或财务的保密信息。请询问该部门自己的 PA，它只显示您有权查看的内容。",
  vi: "🔒 Đây là thông tin riêng của nhân sự hoặc tài chính. Vui lòng hỏi PA của bộ phận đó, nơi chỉ hiển thị những gì bạn được phép xem.",
  tl: "🔒 Pribadong impormasyon ito ng HR o pananalapi. Itanong sa sariling PA ng departamento, na nagpapakita lang ng pinapayagan mong makita.",
  ms: "🔒 Ini maklumat sulit HR atau kewangan. Sila tanya PA jabatan itu, yang hanya memaparkan perkara yang anda dibenarkan lihat.",
};

/** The language to answer in: the question's own; the site's language when a short question does not show one. */
export function askLang(raw, siteLang) {
  const q = langOf6(raw);
  if (q !== "en" || EN_PLAIN.test(raw)) return q;
  const s = { kh: "km", km: "km", ch: "zh", zh: "zh", vi: "vi", tl: "tl", ms: "ms" }[String(siteLang || "").toLowerCase().slice(0, 2)];
  return s || "en";
}

/** Which PA(s) own this question: [] = none (Big Brain's own subject), else 1, or 2 when it joins two subjects. */
export function pickPas(raw) {
  const t = String(raw || "").toLowerCase();
  const hits = PAS.filter(([, re]) => re.test(t)).map(([slug]) => slug).filter((s, i, a) => a.indexOf(s) === i);
  return hits.slice(0, JOINS.test(t) ? 2 : 1);
}

async function askPa(slug, raw, history, lang, opts) {
  const ui = { km: "kh", zh: "ch" }[lang] || lang;
  if (slug === "hr") return (await import("./HR-PA/hr-pa")).hrPaAnswer(raw, history, ui, opts);
  if (slug === "ce") return (await import("./CE-PA/ce-skills")).ceSkillAnswer(raw, history, ui, opts);
  return (await import("./pa-live")).paLiveAnswer(slug, raw, history, ui, opts);
}
const capped = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);

/**
 * The PAs' own answer to a Big Brain question.
 *  → { text, source, pas } when a PA's skill has it, or when it may only be answered by the HR PA;
 *  → { text, general: true, pas: [] } for a question that has nothing to do with the factory;
 *  → null when it is Big Brain's to answer (advice, whole-factory question).
 * opts.visitor: asked during the full-screen chat's intro · opts.siteLang · opts.onFast(text, pas): the first of two PAs' answers, while the other one is read · opts.advice: Big Brain had no real
 * answer, so also answer advice questions, and whole-factory ones from the daily snapshot.
 */
export async function recordsAnswer(message, history = [], opts = {}) {
  const raw = String(message || "").replace(/\[IMAGE_DATA:[^\]]*\]/g, "").trim();
  if (!raw) return null;
  const t = raw.toLowerCase();
  const lang = askLang(raw, opts.siteLang);
  const worker = viewerRole() === "worker";
  if (ROLE_SWITCH.test(t) && /\b(hr|gm|manager|admin|worker|employee|staff|emp-\d+)\b/.test(t)) return { text: ROLE_LINE[lang] || ROLE_LINE.en, source: "records", pas: ["hr"] };
  if (WHO.test(t)) { const { HELP } = await import("./yai-general"); return { text: `${I_AM[lang] || I_AM.en} ${HELP[lang] || HELP.en}`, source: "help", pas: [] }; }
  const health = await healthDecline(raw, lang);
  if (health) return health;
  let pas = pickPas(raw);
  if (!pas.length && SALES.test(t)) return { text: SALES_LINE[lang] || SALES_LINE.en, source: "records", pas: [] };
  let personal = PRIVATE.test(t);
  if (!pas.length && ministryKind(t)) pas = ["hr"]; // "missing documents", "due this week": Ministry Tasks, with its own Authorised HR / Other staff rule
  if (!personal && pas[0] !== "hr") { // a person named in the question is an HR matter too
    const { personNamed } = await import("./HR-PA/demo-records");
    personal = !!(await capped(personNamed(raw), 4000));
    if (personal) pas = ["hr"];
  }
  // Still in the visitor intro: nobody has said who they are, so personal, pay and money questions are refused outright.
  if (opts.visitor) {
    if (!personal && pas[0] === "hr") personal = !!(await capped(import("./HR-PA/demo-records").then((m) => m.personNamed(raw)), 4000));
    if (personal || MONEY.test(t)) return { text: PRIVATE_LINE[lang] || PRIVATE_LINE.en, source: "records", pas: ["hr"] };
  }
  if (personal && !pas.includes("hr") && !pas.includes("accounting") && pas[0] !== "csr") pas = ["hr"];
  // Nothing to do with the factory ("capital of France", "write a polite email"): a short prompt, no records, no history.
  const prevQ = personal || pas.length ? "" : followOf(raw, history);
  if (prevQ) return { ...(await generalAnswer(raw, lang, prevQ)), pas: [] };
  if (!personal && !ATTENTION.test(t) && isGeneral(raw) && (!pas.length || isHelpMe(raw))) return { ...(await generalAnswer(raw, lang)), pas: [] };
  // "How is the factory today?": the daily snapshot at once. Big Brain took 9 s, had no time to word it, and showed this same snapshot.
  if (!opts.advice && !personal && !pas.length && WHOLE.test(t) && !ATTENTION.test(t) && !ADVICE.test(t)) {
    const { snapshot } = await import("./yai-general");
    const x = await capped(snapshot(lang), 9000);
    if (x) return { text: x, source: "records", pas: [] };
  }
  if (!personal && !(worker && MONEY.test(t)) && ADVICE.test(t) && !opts.advice) return null;
  const texts = []; const got = []; let source = "records";
  const parts = pas.map(() => "");
  const show = () => { const x = parts.filter(Boolean); if (x.length && opts.onFast) opts.onFast(x.join("\n\n"), pas.filter((_, i) => parts[i])); };
  const answers = await Promise.all(pas.map(async (slug, i) => {
    const r = await capped(askPa(slug, raw, history, lang, { skillOnly: true, onFast: (x) => { parts[i] = x; show(); } }), 25000); // a slow read is still cheaper than an M4 job
    if (r?.text) { parts[i] = r.text; if (pas.length > 1) show(); return r; }
    return parts[i] ? { text: parts[i], source: "template" } : null; // the wording was slow: our template stays
  }));
  answers.forEach((r, i) => { if (r?.text) { texts.push(r.text); got.push(pas[i]); if (r.source === "m4") source = "m4"; } });
  if (texts.length) return { text: texts.join("\n\n"), source, pas: got };
  if (opts.advice && !personal && (WHOLE.test(t) || ATTENTION.test(t))) {
    const { snapshot } = await import("./yai-general");
    const [x, note] = await Promise.all([capped(snapshot(lang), 9000), attentionNote(raw, opts.siteLang)]);
    if (x || note) return { text: `${x || ""}${note}`.trim(), source: "records", pas: [] };
  }
  // Personal matters, and a worker's HR / accounting questions, never go on to the general model.
  if (personal || (worker && MONEY.test(t)) || (worker && pas.some((s) => s === "hr" || s === "accounting"))) return { text: PRIVATE_LINE[lang] || PRIVATE_LINE.en, source: "records", pas: ["hr"] };
  return null;
}
if (typeof window !== "undefined") window.__yaiBigBrain = { attention: attentionNote, records: (q, siteLang) => recordsAnswer(q, [], { siteLang }), pick: pickPas };
