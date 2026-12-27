/* E-Government Agent — which official system does this job, whose department is it, and the link. Everything comes from
 * data/egov.js, the same list the page draws, so the agent and the screen always agree. It never quotes fees, papers or
 * deadlines, and it never signs in or submits anything. A question it cannot place goes to the M4 with the same list. */
import { EGOV_COLUMNS } from "../../data/egov";
import { translateSiteText } from "../../translate/siteText";
import { lang6, makeTr } from "../pa-skill-answer";
import { m4Words } from "../m4-gate";
import { D, egovLang } from "./egov-text";

const T = makeTr(D);
const DEPTS = EGOV_COLUMNS.map((c) => ({ title: c.title, items: [...c.systems, ...(c.more || [])] }));
const ALL = [...new Map(DEPTS.flatMap((d) => d.items).map((s) => [s.id, s])).values()];
export const EGOV_COUNT = ALL.length;
const owners = (id) => DEPTS.filter((d) => d.items.some((s) => s.id === id)).map((d) => d.title);
const say = (lang, x) => (lang === "en" ? x : translateSiteText(lang, x) || x);

/* What people ask for → the systems. More exact jobs first; the first two that match are used. */
const JOBS = [
  [/\bqr\b|(verif|check|genuine|fake|forged|real).{0,40}(certificate|document|diploma|degree|licen[cs]e|paper)|(certificate|document|diploma|degree|licen[cs]e).{0,40}(genuine|fake|forged|real\b|verif)|(ផ្ទៀងផ្ទាត់|ពិនិត្យ).{0,20}(ឯកសារ|វិញ្ញាបនបត្រ|សញ្ញាបត្រ)|(验证|核实|真伪).{0,10}(证书|文件|证件)|(证书|文件|证件).{0,10}(验证|核实|真伪|真假)|(xác minh|kiểm tra).{0,20}(chứng chỉ|giấy tờ|tài liệu|bằng)|(i-?verify|beripika|tunay|peke).{0,30}(sertipiko|dokumento)|(sahkan|semak|tulen|palsu).{0,30}(sijil|dokumen)/, ["verify"]],
  [/e-?invoic|caminv|វិក្កយបត្រអេឡិច|电子发票|hóa đơn điện tử|e-?invois/, ["caminv"]],
  [/financial statement|annual accounts|audited|accounting regulator|\bacar\b|របាយការណ៍ហិរញ្ញ|财务报表|báo cáo tài chính|penyata kewangan/, ["acar", "acar-dfr"]],
  [/(tax|gdt|ពន្ធ|税|thuế|buwis|cukai).{0,40}(letter|request|document|updat|certificate|patent|លិខិត|សំណើ|信函|申请|thư|yêu cầu|surat|permohonan|liham)|(letter|request|document|updat).{0,30}\b(tax|gdt)\b/, ["eadmin", "hometax"]],
  [/custom|\bduty\b|tariff|asycuda|declar.{0,20}(goods|cargo|shipment)|គយ|海关|关税|报关|hải quan|aduana|kastam/, ["asycuda", "gdce", "asyhub"]],
  [/\btax|\bvat\b|\bgdt\b|\btoi\b|\btos\b|withholding|ពន្ធ|报税|税|thuế|buwis|cukai/, ["gdt", "hometax", "eadmin"]],
  [/certificate of origin|\bco\b (form|automation)|\bform d\b|ដើមកំណើត|原产地|xuất xứ|pinagmulan|sijil asal/, ["co"]],
  [/(import|export).{0,25}(permit|licen|approval)|single window|\bnsw\b|\b(import|export)(s|ing)?\b|នាំចូល|នាំចេញ|进口|出口|进出口|nhập khẩu|xuất khẩu|pag-?import|pag-?export|permit import|permit eksport/, ["nsw"]],
  [/\bqip\b|\bcdc\b|investment|invest\b|វិនិយោគ|投资|đầu tư|pamumuhunan|pelaburan/, ["qip"]],
  [/\bport\b|vessel|sihanoukville|កំពង់ផែ|港口|cảng|pantalan|pelabuhan/, ["pas"]],
  [/truck|transport|vehicle|driving|ដឹកជញ្ជូន|运输|vận tải|transportasyon|pengangkutan/, ["mpwt"]],
  [/foreign.{0,25}(work|employ|staff|labou?r)|work permit|expat|\bfwcms\b|ប័ណ្ណការងារ|外籍|劳工证|工作证|giấy phép lao động|work permit|permit kerja/, ["fwcms", "fpcs"]],
  [/foreigner|residen|\bstay\b|\bfpcs\b|ស្នាក់នៅ|居留|lưu trú|tirahan|penginapan/, ["fpcs"]],
  [/arrival|arriv|landing|visitor.{0,20}airport|ចូលប្រទេស|入境|nhập cảnh|pagdating|ketibaan/, ["arrival"]],
  [/social security|\bnssf\b|pension|work accident|health insurance|ប\.?ស\.?ស|សន្តិសុខសង្គម|社保|社会保障|bảo hiểm xã hội|keselamatan sosial/, ["nssf"]],
  [/labou?r inspect|\bsicms\b|អធិការកិច្ចការងារ|劳动监察|thanh tra lao động|pemeriksaan buruh/, ["sicms"]],
  [/labou?r|\blacms\b|employment (contract|book)|worker (book|list|declar)|staff movement|ការងារ|劳动|lao động|paggawa|buruh/, ["lacms", "sicms"]],
  [/training cent|vocational|\btvcms\b|វិជ្ជាជីវៈ|职业培训|dạy nghề|bokasyonal|vokasional/, ["tvcms"]],
  [/criminal|police record|ថ្កោលទោស|无犯罪|lý lịch tư pháp|kriminal|jenayah/, ["moj"]],
  [/digital (id|key)|camdigikey|identity|verify.{0,12}\bid\b|អត្តសញ្ញាណ|身份|định danh|pagkakakilanlan|pengenalan/, ["camdigikey"]],
  [/register.{0,20}(company|business)|(company|business).{0,20}(regist|updat|director|share)|\bmoc\b|single portal|ចុះបញ្ជី.{0,20}(ក្រុមហ៊ុន|អាជីវកម្ម)|(公司|企业).{0,6}注册|注册公司|đăng ký.{0,15}(doanh nghiệp|công ty)|irehistro|daftar (syarikat|perniagaan)/, ["obr"]],
  [/one window|\bowso\b|ច្រកចេញចូលតែមួយ|一站式|một cửa/, ["owso"]],
  [/\bfire\b|អគ្គិភ័យ|消防|phòng cháy|sunog|kebakaran|bomba/, ["fire"]],
  [/construct|building permit|សាងសង់|建筑|xây dựng|konstruksyon|pembinaan/, ["mlmupc"]],
  [/\bland\b|cadast|title deed|ដីធ្លី|土地|đất đai|\blupa\b|\btanah\b/, ["land"]],
  [/data exchange|camdx|ផ្លាស់ប្តូរទិន្នន័យ|数据交换/, ["camdx"]],
  [/e-?commerce|sell.{0,10}online|online (shop|sell)|លក់អនឡាញ|网上销售|电子商务|bán hàng trực tuyến|jual.{0,12}dalam talian/, ["ecom"]],
  [/domain|\.kh\b|ដែន|域名|tên miền/, ["domain"]],
  [/tender|bidd|procurement|ដេញថ្លៃ|投标|招标|đấu thầu|tawaran harga/, ["gdpp"]],
  [/factory licen|\bmisti\b|industrial licen|អាជ្ញាបណ្ណរោងចក្រ|工厂许可|giấy phép nhà máy|lisensya ng pabrika|lesen kilang/, ["misti"]],
  [/environment|waste ?water|emission|pollution|\beia\b|បរិស្ថាន|环境|环保|môi trường|kapaligiran|alam sekitar/, ["moe"]],
  [/health|clinic|សុខាភិបាល|卫生|y tế|kalusugan|kesihatan/, ["moh"]],
  [/agricult|phytosanitary|fumigat|កសិកម្ម|农业|nông nghiệp|agrikultura|pertanian/, ["maff"]],
];
const FEES = /\bfees?\b|how much|\bcosts?\b|price|deadline|due date|\bwhen\b|how long|what (papers|documents)|requirement|ថ្លៃ|កាលកំណត់|ឯកសារអ្វី|费用|多少钱|截止|什么材料|需要什么|phí|hạn chót|giấy tờ gì|magkano|bayad|takdang|yuran|tarikh akhir|dokumen apa/i;
const DEPT_WORDS = { Accountant: /\baccount(ant|ing)\b|\bbilling\b|គណនេយ្យ|会计|kế toán|perakaunan/, HR: /\bhr\b|human resource|ធនធានមនុស្ស|人事|人力|nhân sự|sumber manusia/, ADMIN: /\badmin\b|រដ្ឋបាលទូទៅ|行政|hành chính|pentadbiran/, CSR: /\bcsr\b/, Shipping: /\bshipping\b|船务|vận chuyển|pagpapadala|penghantaran/ };
const ALL_Q = /overview|summar|this page|all (the )?(system|government)|which systems|list|សង្ខេប|ទាំងអស់|ទំព័រនេះ|概况|全部|所有|本页|tổng quan|tất cả|buod|lahat|ringkasan|semua/;

const line = (lang) => (s) => `• [${say(lang, s.name)}](${s.url}) — ${say(lang, s.use)} · ${owners(s.id).map((d) => say(lang, d)).join(" + ")}`;
const byDept = (lang) => DEPTS.map((d) => `• **${say(lang, d.title)}**: ${d.items.length ? d.items.map((s) => say(lang, s.name)).join(", ") : say(lang, "No government system")}`).join("\n");
const byName = (t) => ALL.filter((s) => {
  const n = s.name.toLowerCase();
  return n.length > 3 && !["health", "culture", "tourism", "education", "information", "customs"].includes(n) && new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(t);
}).map((s) => s.id);

/** The systems a question is about, by name first and then by the job. */
export function egovFind(raw) {
  const t = String(raw || "").toLowerCase();
  const named = byName(t);
  if (named.length) return named;
  const hits = JOBS.filter(([re]) => re.test(t)).slice(0, 2);
  // "foreign work permit" also contains "work"; "tax letter" also contains "tax": the first, more exact job is enough
  return [...new Set((hits.length > 1 && !/\band\b|និង|和|与|\bvà\b|\bat\b|\bdan\b/.test(t) ? hits.slice(0, 1) : hits).flatMap(([, ids]) => ids))];
}

export async function egovAnswer(message, history = [], uiLang = "en", opts = {}) {
  const raw = String(message || "").trim(); if (!raw) return null;
  const t = raw.toLowerCase();
  const base = egovLang(uiLang);
  const lang = lang6(raw, base);
  const fee = FEES.test(raw) ? `\n\n${T(lang, "check")}` : "";
  const found = egovFind(raw).map((id) => ALL.find((s) => s.id === id)).filter(Boolean);
  if (found.length) return { text: `**${T(lang, "use")}**\n${found.map(line(lang)).join("\n")}\n\n${T(lang, "note")}${fee}`, source: "records", skill: "find" };
  const dep = DEPTS.find((d) => DEPT_WORDS[d.title].test(t));
  if (dep) {
    const d = say(lang, dep.title);
    return { text: dep.items.length ? `**${T(lang, "dept", { d, n: dep.items.length })}**\n${dep.items.map((s) => `• [${say(lang, s.name)}](${s.url}) — ${say(lang, s.use)}`).join("\n")}` : T(lang, "none", { d }), source: "records", skill: "dept" };
  }
  if (ALL_Q.test(t)) return { text: `**${T(lang, "overview", { n: ALL.length })}**\n${byDept(lang)}`, source: "records", skill: "overview" };
  if (fee) return { text: `${T(lang, "check")}\n\n${byDept(lang)}`, source: "records", skill: "check" };
  if (opts.skillOnly) return null;
  const facts = `The E-Government page lists official Cambodian government systems by department. The agent only points to the right system; staff sign in on the official site; nothing is sent from Yai. Fees, papers and deadlines are not here: they must be checked on the official site.\n${DEPTS.map((d) => `${d.title}: ${d.items.map((s) => `${s.name} (${s.use}; ${s.by})`).join("; ") || "no government system"}`).join("\n")}`;
  const w = await m4Words({ pa: "egov", page: "E-Government", question: raw, facts, lang });
  if (w) return { text: w, source: "m4", skill: null };
  return { text: `${T(lang, "lost")}\n\n${byDept(lang)}`, source: "template", skill: "overview" };
}
if (typeof window !== "undefined") window.__yaiEgovPa = { ask: (q, l) => egovAnswer(q, [], l || "en", { skillOnly: true }), find: egovFind };
