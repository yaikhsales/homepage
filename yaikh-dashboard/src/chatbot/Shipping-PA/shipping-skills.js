/* Shipping PA skills (2026-12-22, the HR / CSR method). Answers from the same data the Shipping pages and
 * chips use: the shipping requests list (shipping/ShippingRequest SHIPPING_REQUESTS), the shipping bills
 * (/api/shipping-bills, read only) and the chip items (/api/notifications/shipping — container plan, customs
 * clearance, delivery schedule, inventory levels, material plan), so the counts match the badges. Six
 * languages, every answer with an Open → link. Demo data only; no outside AI. */
import { getJ } from "../pa-skill-kit";
import { skillAnswer, bulletsOf, topicSkill } from "../pa-skill-answer";
import { T, vocab } from "./shipping-i18n";

const L = bulletsOf(T);
const money = (n) => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const amt = (s) => Number(String(s || "").replace(/[^\d.]/g, "")) || 0;
const reqs = async () => (await import("../../shipping/ShippingRequest")).SHIPPING_REQUESTS || [];
const bills = async () => { const j = await getJ("/api/shipping-bills"); return (j && j.items) || []; };
const counts = async () => ((await getJ("/api/notifications/shipping", 15e3)) || {}).counts || {};
const TOPICS = ["Container plan", "Customs clearance", "Delivery schedule", "Inventory levels", "Material plan"];
const TOPIC_PATH = { "Container plan": "/shipping/request", "Customs clearance": "/shipping/request", "Delivery schedule": "/shipping/request", "Inventory levels": "/shipping/request", "Material plan": "/shipping/request" };
const CATS = { customs: /customs|duty|declaration|គយ|海关|关税|hải quan|aduana|kastam/, freight: /freight|truck|ថ្លៃដឹក|运费|cước|kargamento|fret/, "cargo-clearance": /cargo|clearance|清关|thông quan/, equipment: /equipment|crane|forklift|ឧបករណ៍|设备|thiết bị|kagamitan|peralatan/, "worker-fees": /worker|labour|labor|unloading|កម្មករ|工人|công nhân|manggagawa|pekerja/, "gate-clearance": /gate|ច្រកទ្វារ|门禁|cổng/ };

const SK = {
  async overview(lang) {
    const [c, rs, bs] = await Promise.all([counts(), reqs(), bills()]);
    const open = Object.values(c).reduce((a, b) => a + b, 0); const unpaid = bs.filter((b) => b.status !== "Reimbursed");
    const xs = Object.entries(c).map(([k, n]) => `${k}: ${n}`);
    return { text: `🚢 **${T(lang, "overview", { open, con: c["Container plan"] || 0, cus: c["Customs clearance"] || 0, del: c["Delivery schedule"] || 0, req: rs.length, accP: rs.filter((r) => r.accStatus === "Pending").length, bills: bs.length, unpaid: money(unpaid.reduce((a, b) => a + (+b.amount || 0), 0)) })}**\n${L(lang, xs)}`, fn: "Shipping", path: "/shipping/request" };
  },
  async requests(lang, t) {
    const rs = await reqs(); const pend = /pending|wait|not (yet )?approved|រង់ចាំ|待|chờ|naghihintay|menunggu/.test(t);
    const shown = pend ? rs.filter((r) => r.accStatus === "Pending") : rs;
    const xs = shown.map((r) => `#${r.code} · ${r.date} · ${r.payFor.replace(/^\d+\.\s*/, "")} · $${money(amt(r.total))} · GM ${r.gmStatus} · Accounting ${r.accStatus} · requested by ${r.requestedBy}`);
    return { text: `📦 **${T(lang, "requests", { n: rs.length, total: money(rs.reduce((a, r) => a + amt(r.total), 0)), gm: rs.filter((r) => r.gmStatus === "Approved").length, acc: rs.filter((r) => r.accStatus === "Approved").length, pend: rs.filter((r) => r.accStatus === "Pending").length })}**\n${L(lang, xs, 10)}`, fn: "Shipping request", path: "/shipping/request" };
  },
  async bills(lang, t) {
    const bs = await bills(); const cat = Object.keys(CATS).find((k) => CATS[k].test(t));
    if (cat && /bill|cost|fee|spend|paid|pay|វិក្កយបត្រ|ថ្លៃ|账单|费用|hóa đơn|chi phí|bayad|gastos|bil|kos/.test(t)) {
      const xs = bs.filter((b) => b.category === cat);
      return { text: `🧾 **${T(lang, "billsCat", { cat, n: xs.length, total: money(xs.reduce((a, b) => a + (+b.amount || 0), 0)) })}**\n${L(lang, xs.map((b) => `${b.no} · ${String(b.date).slice(0, 10)} · ${b.vendor} · ${b.ref} · $${money(b.amount)} · ${b.status}`))}`, fn: "Shipping Bill", path: "/shipping-bill" };
    }
    const unpaid = bs.filter((b) => b.status !== "Reimbursed");
    const by = {}; bs.forEach((b) => { by[b.category] = (by[b.category] || 0) + (+b.amount || 0); });
    const xs = [...Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: $${money(v)}`), ...unpaid.map((b) => `${b.no} · ${b.category} · $${money(b.amount)} · ${b.status}`)];
    return { text: `🧾 **${T(lang, "bills", { n: bs.length, total: money(bs.reduce((a, b) => a + (+b.amount || 0), 0)), open: unpaid.length, unpaid: money(unpaid.reduce((a, b) => a + (+b.amount || 0), 0)) })}**\n${L(lang, xs, 12)}`, fn: "Shipping Bill", path: "/shipping-bill" };
  },
  async find(lang, t, raw) {
    const q = (String(raw).match(/\b[A-Z]{4}-?\d{3}-?\d{3,4}\b|\b[A-Z]{4}\d{7}\b|\bPO-\d{4}-\d+\b|\bSB-\d{4}-\d+\b/i) || [""])[0].toUpperCase();
    const [bs, ...its] = await Promise.all([bills(), ...TOPICS.map((tp) => getJ(`/api/notifications/shipping/items?topic=${encodeURIComponent(tp)}`, 15e3).then((j) => ((j && j.items) || []).map((x) => ({ ...x, tp }))))]);
    const norm = (s) => String(s || "").toUpperCase().replace(/-/g, ""); const k = norm(q);
    const hits = [...its.flat().filter((x) => norm(x.description).includes(k)).map((x) => `${x.tp} · ${x.no} · ${x.description} · ${x.status}`),
      ...bs.filter((b) => norm(`${b.no} ${b.ref} ${b.description}`).includes(k)).map((b) => `${b.no} · ${b.category} · ${b.description} · $${money(b.amount)} · ${b.status}`)];
    return { text: `🔎 **${T(lang, hits.length ? "find" : "notFound", { q, n: hits.length })}**${hits.length ? `\n${L(lang, hits)}` : ""}`, fn: "Shipping", path: "/shipping/request" };
  },
};
TOPICS.forEach((tp, i) => { SK[`t${i}`] = async (lang) => ({ ...(await topicSkill("shipping", tp, lang, T, "📌")), fn: tp, path: TOPIC_PATH[tp] }); });

const ROUTES = [
  [/\b[a-z]{4}-?\d{3}-?\d{3,4}\b|\b[a-z]{4}\d{7}\b|\bpo-\d{4}-\d+\b|\bsb-\d{4}-\d+\b/, "find"],
  [/shipping bill|freight bill|bills?\b|cost|spend|fee|reimburs|វិក្កយបត្រ|ថ្លៃ|账单|费用|报销|hóa đơn|chi phí|hoàn tiền|\bbill\b|gastos|bayarin|\bbil\b|\bkos\b|bayaran balik/, "bills"],
  [/shipping request|request|approv|\bgm\b|សំណើ|អនុម័ត|申请|审批|yêu cầu|duyệt|hiling|aprub|permintaan|kelulusan/, "requests"],
  [/customs|clearance|held|duty|fumigation|hs[- ]?code|គយ|海关|清关|hải quan|thông quan|aduana|kastam/, "t1"],
  [/container|\beta\b|\betd\b|vessel|delay|កុងតឺន័រ|集装箱|货柜|延误|container|lalagyan|naantala|kontena|lewat/, "t0"],
  [/deliver|schedule|shipments?\b|ship date|late (po|order)|ដឹកជញ្ជូន|交货|交期|出货|发货|货物|giao hàng|lịch giao|paghahatid|iskedyul|penghantaran|jadual/, "t2"],
  [/inventory|fabric lot|stock|run out|សារពើភ័ណ្ឌ|ស្តុក|库存|面料|tồn kho|lô vải|imbentaryo|stok|inventori/, "t3"],
  [/material plan|bom|tech-?pack|new po|ផែនការសម្ភារៈ|物料计划|kế hoạch nguyên liệu|plano ng materyales|pelan bahan/, "t4"],
  [/overview|summary|status|today|shipping|export|សង្ខេប|ថ្ងៃនេះ|概况|今天|船务|tổng quan|hôm nay|vận chuyển|buod|ngayon|ringkasan|hari ini/, "overview"],
];
const route = (t) => (ROUTES.find(([re]) => re.test(t)) || [])[1] || null;

const CFG = { pa: "shipping", pageName: "Shipping", T, vocab, route, skills: SK, overview: "overview", factsKeys: ["overview", "requests", "bills", "t0", "t1", "t2", "t3", "t4"] };
export const shippingPaAnswer = (message, history, uiLang, opts) => skillAnswer(CFG, message, history, uiLang, opts);
if (typeof window !== "undefined") window.__yaiShippingPa = { ask: (q, l) => shippingPaAnswer(q, [], l || "en"), route };
