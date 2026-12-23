/* HR PA › "find the Prakas on …" (Gamini 2026-12-23).
 *
 * Answers ONLY from the Legal Documents list of the HR Compliance Hub (/api/hr-compliance-hub). It never states a law
 * from the model's own knowledge: the text is built here and returned with final: true, so hr-pa.js does not send it to
 * the M4. Each hit has the source link and says when it still needs checking. Questions in EN · KM · ZH · VI · TL · MS;
 * law titles stay in Khmer and English.
 */
import { getJ, dShort, langOf6, openLink } from "../pa-skill-kit";

const LAW_RE = /\bprakas\b|\blaws?\b|sub-?\s?decree|\bcirculars?\b|legal (doc|text|paper)|labou?r (law|code)|\bregulations?\b|ministry (notice|instruction|guideline)|ប្រកាស(អន្តរក្រសួង|រួម|លេខ|\s*(លេខ|ស្តី|ស្ដី))|រក\s*ប្រកាស|ច្បាប់\s*(ស្តី|ស្ដី|ការងារ)|អនុក្រឹត្យ|សារាចរ|ឯកសារច្បាប់|法律|法规|法令|部令|劳动法|luật|nghị định|thông tư|văn bản pháp|\bbatas\b|undang-undang|\bakta\b/i;
export const isLawQuestion = (raw) => LAW_RE.test(String(raw || "").replace(/[\u200b-\u200d]/g, ""));

const KM = "០១២៣៤៥៦៧៨៩";
const plain = (x) => String(x || "").replace(/[\u200b-\u200d]/g, "").replace(/[០-៩]/g, (d) => KM.indexOf(d)).replace(/ស្ត/g, "ស្ដ").toLowerCase();

/* Words in the six languages → words that are in the list (title, topic or summary). */
const TOPICS = [
  [/quota|កូតា|配额|hạn ngạch|kuota/, "Foreign worker quota"],
  [/work permit|employment card|ប័ណ្ណ|បណ្ណ|工作许可|工作证|giấy phép lao động|permit kerja|permit sa trabaho/, "Work permit and employment card"],
  [/foreign|expat|បរទេស|外籍|外国|nước ngoài|dayuhan|asing/, "Foreign workers"],
  [/(open|clos)\w*.*(enterprise|compan|business|factor)|(enterprise|compan|business|factor)\w*.*(open|clos)|register book|(បើក|បិទ).*សហគ្រាស|企业.*(开业|关闭)|开业|(mở|đóng).*doanh nghiệp|pagbubukas|pembukaan/, "Enterprise opening and closing"],
  [/labou?r book|declar\w* (of )?(employee|staff|worker)|(employee|staff|worker)s? declar|staff movement|joins?\b|leaves the|សៀវភៅការងារ|员工申报|劳动手册|sổ lao động|khai báo nhân viên|buku kerja/, "Employee declaration and labour book"],
  [/suspen|ព្យួរ|中止|停工|tạm hoãn|suspinde|gantung/, "Suspension of contracts"],
  [/contract|កិច្ចសន្យា|合同|hợp đồng|kontrata|kontrak/, "Employment contracts"],
  [/payroll|wage|salary|ប្រាក់ឈ្នួល|បើកប្រាក់|工资|lương|sahod|gaji|upah/, "Payroll and wages"],
  [/internal (rule|regulation)|work rules|បទបញ្ជាផ្ទៃក្នុង|内部规章|厂规|nội quy|panloob|peraturan dalaman/, "Internal rules"],
  [/overtime|\bot\b|working hours?|work hours?|weekly (rest|day off)|day off|បន្ថែមម៉ោង|ម៉ោងបន្ថែម|ម៉ោងធ្វើការ|加班|工作时间|tăng ca|giờ làm|oras ng trabaho|lebih masa|waktu kerja/, "Working hours and overtime"],
  [/holiday|ឈប់បុណ្យ|假期|假日|nghỉ lễ|pista|cuti umum/, "Public holidays"],
  [/shop steward|worker rep|ប្រតិភូ|员工代表|工人代表|đại diện/, "Shop stewards"],
  [/medical|health check|កាយសម្បទា|ពិនិត្យសុខភាព|体检|khám sức khỏe|kesihatan/, "Health check"],
  [/self-?\s?declar|sicms|ស្វ័យប្រកាស|自我申报|自行申报|tự khai|pengisytiharan kendiri/, "Self-declaration"],
  [/inspect|អធិការកិច្ច|监察|检查|thanh tra|inspeksyon|pemeriksaan/, "Labour inspection"],
  [/\bfines?\b|penalt|ពិន័យ|罚款|处罚|tiền phạt|multa|denda/, "Fines"],
  [/\bfees?\b|online service|public service|សេវាសាធារណៈ|服务费|phí dịch vụ|yuran/, "Online services and fees"],
  [/labou?r (law|code)|ច្បាប់\s*(ស្ដីពី)?\s*ការងារ|劳动法|luật lao động|batas sa paggawa|undang-undang (buruh|kerja)/, "Labour Law"],
];
const TYPES = [[/joint prakas|inter-?ministerial|អន្តរក្រសួង|联合部令/, "Joint Prakas"], [/sub-?\s?decree|អនុក្រឹត្យ|次法令|nghị định/, "Sub-Decree"], [/\bnotices?\b|ជូនដំណឹង|通知|thông báo|notis/, "Notice"], [/\binstructions?\b|សេចក្ដីណែនាំ|arahan/, "Instruction"],
  [/\bguid(e|es|eline|elines|ance)\b|មគ្គុទ្ទេសក៍|指南|hướng dẫn|panduan/, "Guideline"], [/\bprakas\b|ប្រកាស|部令/, "Prakas"]];
const STOP = new Set("the a an of on for in to and or is are was me my we our what which who when where how do does did can could please find show give get tell about say says need needed with from by any all list latest new newest current document documents doc docs legal law laws prakas joint sub decree subdecree circular notice notices instruction guideline guide regulation regulations ministry labour labor cambodia cambodian khmer number no source link related there have has file open download rule rules must should".split(" "));

const L = {
  en: { head: "From the Legal Documents list", many: "found", unoff: "unofficial translation", no: "no number", ok: "Official source", chk: "Needs checking", st: { in_force: "In force", amended: "Amended", replaced: "Replaced", not_checked: "Legal status not checked" }, src: "Open source", hr: "Added by HR", none: "I did not find that in the Legal Documents list.", gap: "The list is not complete, so the document may still exist. I do not answer from memory. Check with the Ministry of Labour, or upload the document to the list.", foot: "This list is not complete and is not legal advice. Read the source and check with the Ministry before you use it.", more: "more in the list", law: "The main law may help:", err: "The Legal Documents list did not load just now. Please ask again in a moment. I do not answer law questions from memory." },
  km: { head: "ពីបញ្ជីឯកសារច្បាប់", many: "ឯកសារ", unoff: "ការបកប្រែមិនផ្លូវការ", no: "គ្មានលេខ", ok: "ប្រភពផ្លូវការ", chk: "ត្រូវផ្ទៀងផ្ទាត់", st: { in_force: "នៅជាធរមាន", amended: "បានកែប្រែ", replaced: "ត្រូវបានជំនួស", not_checked: "ស្ថានភាពច្បាប់មិនទាន់ពិនិត្យ" }, src: "បើកប្រភព", hr: "បន្ថែមដោយ HR", none: "ខ្ញុំរកមិនឃើញក្នុងបញ្ជីឯកសារច្បាប់ទេ។", gap: "បញ្ជីនេះមិនពេញលេញទេ ដូច្នេះឯកសារនោះអាចនៅតែមាន។ ខ្ញុំមិនឆ្លើយពីការចងចាំទេ។ សូមសួរក្រសួងការងារ ឬផ្ទុកឯកសារនោះចូលក្នុងបញ្ជី។", foot: "បញ្ជីនេះមិនពេញលេញទេ ហើយមិនមែនជាការប្រឹក្សាផ្នែកច្បាប់ទេ។ សូមអានប្រភព និងផ្ទៀងផ្ទាត់ជាមួយក្រសួង មុនពេលប្រើ។", more: "ទៀតក្នុងបញ្ជី", law: "ច្បាប់មេអាចជួយបាន៖", err: "បញ្ជីឯកសារច្បាប់មិនទាន់បើកបានទេ។ សូមសួរម្តងទៀតបន្តិចក្រោយ។" },
  zh: { head: "来自法律文件清单", many: "份文件", unoff: "非官方翻译", no: "无编号", ok: "官方来源", chk: "需要核实", st: { in_force: "现行有效", amended: "已修订", replaced: "已被取代", not_checked: "法律状态未核查" }, src: "打开来源", hr: "由人事部添加", none: "法律文件清单中没有找到。", gap: "清单并不完整，该文件可能仍然存在。我不会凭记忆回答。请向劳工部核实，或把文件上传到清单。", foot: "此清单并不完整，也不是法律意见。使用前请阅读来源并向劳工部核实。", more: "份在清单中", law: "可参考主要法律：", err: "法律文件清单暂时无法加载，请稍后再问。" },
  vi: { head: "Từ danh sách văn bản pháp lý", many: "văn bản", unoff: "bản dịch không chính thức", no: "không có số", ok: "Nguồn chính thức", chk: "Cần kiểm tra", st: { in_force: "Còn hiệu lực", amended: "Đã sửa đổi", replaced: "Đã bị thay thế", not_checked: "Chưa kiểm tra hiệu lực" }, src: "Mở nguồn", hr: "Do HR thêm", none: "Tôi không tìm thấy trong danh sách văn bản pháp lý.", gap: "Danh sách chưa đầy đủ nên văn bản đó vẫn có thể tồn tại. Tôi không trả lời theo trí nhớ. Hãy hỏi Bộ Lao động hoặc tải văn bản lên danh sách.", foot: "Danh sách này chưa đầy đủ và không phải tư vấn pháp lý. Hãy đọc nguồn và kiểm tra với Bộ trước khi dùng.", more: "văn bản nữa trong danh sách", law: "Luật chính có thể hữu ích:", err: "Danh sách văn bản pháp lý chưa tải được. Vui lòng hỏi lại sau." },
  tl: { head: "Mula sa listahan ng mga legal na dokumento", many: "dokumento", unoff: "hindi opisyal na salin", no: "walang numero", ok: "Opisyal na pinagmulan", chk: "Kailangang suriin", st: { in_force: "May bisa", amended: "Sinusugan", replaced: "Napalitan na", not_checked: "Hindi pa nasusuri ang legal na katayuan" }, src: "Buksan ang pinagmulan", hr: "Idinagdag ng HR", none: "Hindi ko iyon nakita sa listahan ng mga legal na dokumento.", gap: "Hindi kumpleto ang listahan, kaya maaaring mayroon pa rin ang dokumento. Hindi ako sumasagot mula sa memorya. Magtanong sa Ministry of Labour, o i-upload ang dokumento sa listahan.", foot: "Hindi kumpleto ang listahang ito at hindi ito legal na payo. Basahin ang pinagmulan at magtanong sa Ministry bago gamitin.", more: "pa sa listahan", law: "Maaaring makatulong ang pangunahing batas:", err: "Hindi na-load ang listahan ng mga legal na dokumento. Pakitanong muli mamaya." },
  ms: { head: "Daripada senarai dokumen undang-undang", many: "dokumen", unoff: "terjemahan tidak rasmi", no: "tiada nombor", ok: "Sumber rasmi", chk: "Perlu disemak", st: { in_force: "Berkuat kuasa", amended: "Dipinda", replaced: "Telah diganti", not_checked: "Status undang-undang belum disemak" }, src: "Buka sumber", hr: "Ditambah oleh HR", none: "Saya tidak menemuinya dalam senarai dokumen undang-undang.", gap: "Senarai ini tidak lengkap, jadi dokumen itu mungkin masih wujud. Saya tidak menjawab daripada ingatan. Semak dengan Kementerian Buruh, atau muat naik dokumen itu ke senarai.", foot: "Senarai ini tidak lengkap dan bukan nasihat undang-undang. Baca sumber dan semak dengan Kementerian sebelum menggunakannya.", more: "lagi dalam senarai", law: "Undang-undang utama mungkin membantu:", err: "Senarai dokumen undang-undang tidak dapat dimuatkan. Sila tanya semula sebentar lagi." },
};
export const lawListError = (raw) => (L[langOf6(raw)] || L.en).err;

/** Best matches first. A number in the question ("Prakas 110/25", "លេខ ៣៦០") must match exactly; otherwise nothing is returned. */
export function findLegalDocs(items, raw) {
  const t = plain(raw);
  const num = (t.match(/\b0*(\d{1,4})\s*\/\s*(\d{2})\b/) || []).slice(1);
  const one = !num.length && (t.match(/(?:prakas|decree|notice|instruction|guideline|letter|decision|no\.?|number|លេខ|第|số|nombor|numero)\s*(?:no\.?\s*|number\s*|លេខ\s*|số\s*)?0*(\d{2,4})(?![\d/])/) || [])[1];
  const isYear = one && /^20[012]\d$/.test(one);
  if (num.length || (one && !isYear)) {
    return items.filter((d) => {
      const p = plain(d.number).split("/"); const n = (p[0].match(/\d+/) || [""])[0].replace(/^0+/, "");
      return num.length ? n === num[0] && p[1] === num[1] : n === one;
    });
  }
  const topics = TOPICS.filter(([re]) => re.test(t)).map((x) => x[1]);
  const type = (TYPES.find(([re]) => re.test(t)) || [])[1];
  const system = (t.match(/fwcms|lacms|sicms/) || [])[0];
  const year = (t.match(/\b(19|20)\d{2}\b/) || [])[0];
  const words = t.split(/[^a-z0-9\u1780-\u17ff-]+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
  const scored = items.map((d) => {
    const title = plain(`${d.title_km} ${d.title}`); const rest = plain(`${d.topic} ${d.summary}`);
    let s = 0;
    if (topics.includes(d.topic)) s += topics[0] === d.topic ? 6 : 5;
    let hits = 0;
    words.forEach((w) => { const stem = w.replace(/(ing|ion|ions|es|s)$/, ""); if (title.includes(stem)) { s += 2; hits += 1; } else if (rest.includes(stem)) { s += 1; hits += 1; } });
    if (!s && !(system && !topics.length && !words.filter((w) => w !== system).length)) return { d, s: 0 };
    if (!topics.length && words.length > 1 && hits < Math.ceil(words.length * 0.6)) return { d, s: 0 };
    if (system && plain(d.system) === system) s += 2;
    if (type && (d.type === type || (type === "Prakas" && d.type === "Joint Prakas"))) s += 2;
    if (year && (title.includes(year) || String(d.date).startsWith(year))) s += 3;
    if (d.id === "law-mlvt-2767" && topics.includes("Labour Law")) s += 3; // the law itself before its amendments
    if (d.status === "replaced") s -= 3;
    return { d, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || String(b.d.date).localeCompare(String(a.d.date)));
  const top = scored.length ? scored[0].s : 0;
  return scored.filter((x) => x.s >= Math.max(1, top - 4)).map((x) => x.d);
}

export async function legalDocsSkill(raw) {
  const lang = langOf6(raw); const T = L[lang] || L.en;
  const j = await getJ("/api/hr-compliance-hub");
  const link = openLink("/hr-compliance-hub", "HR Compliance Hub");
  const base = { fn: "HR Compliance Hub", link, final: true };
  if (!j?.ok) return { ...base, text: `📜 ${T.err}` };
  const items = (j.items || []).filter((r) => r.kind === "doc" && !r.sample);
  const line = (d) => {
    const km = d.title_km ? `**${d.title_km}**\n` : "";
    const en = d.title ? `${d.title_km ? d.title : `**${d.title}**`}${d.title_unofficial ? ` (${T.unoff})` : ""}\n` : "";
    const facts = [`${d.type || ""} ${d.number || `(${T.no})`}`.trim(), d.date ? dShort(d.date) : "", d.system, T.st[d.status] || T.st.not_checked, d.confirm === "official" ? `✅ ${T.ok}` : `⚠️ ${T.chk}`, d.origin === "hr" ? T.hr : ""].filter(Boolean).join(" · ");
    const info = lang === "en" ? [d.summary, d.status_note, d.confirm === "official" ? "" : d.note].filter(Boolean).join(" ") : "";
    return `${km}${en}${facts}${info ? `\n${info}` : ""}${d.source_url ? `\n[${T.src} →](${d.source_url})` : ""}`;
  };
  const hits = findLegalDocs(items, raw);
  if (!hits.length) {
    const law = items.find((d) => d.id === "law-mlvt-2767");
    return { ...base, text: `📜 ${T.none}\n${T.gap}${law ? `\n\n${T.law}\n${line(law)}` : ""}` };
  }
  const show = hits.slice(0, 4);
  return { ...base, text: `📜 ${T.head}: ${hits.length} ${T.many}\n\n${show.map(line).join("\n\n")}${hits.length > show.length ? `\n\n+ ${hits.length - show.length} ${T.more}` : ""}\n\n_${T.foot}_`.replace(/_([^_]+)_$/, "$1") };
}
