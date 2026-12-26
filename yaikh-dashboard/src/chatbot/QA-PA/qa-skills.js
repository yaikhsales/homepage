/* QA PA skills (2026-12-22, the HR / CSR method). Every YQMS module page shows "Saved checks · Recorded
 * quantity · Defective quantity · Holds · CAP decisions" from /api/yqms/module-records?module=<key>; these
 * skills read the same records, so the PA's numbers match the module pages. The QA chips (customer complaints,
 * on-site tests, third-party audits, Call Out …) read the same items as their badges. Six languages, every
 * answer with an Open → link. Demo / training-example data only; no outside AI. */
import { getJ } from "../pa-skill-kit";
import { skillAnswer, bulletsOf, topicSkill } from "../pa-skill-answer";
import { MODULES } from "../../yqms/standard/modules";
import { T, vocab } from "./qa-i18n";

const L = bulletsOf(T);
const KEYS = Object.keys(MODULES);
const PATH = (k) => `/yqms/${k}`;
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0.0");
const isHold = (r) => /HOLD|FAIL/i.test(r.status || "");
async function all() {
  const rs = await Promise.all(KEYS.map((k) => getJ(`/api/yqms/module-records?module=${k}`).then((j) => ({ k, recs: (j && j.records) || [], ev: (j && j.events) || [] }))));
  return rs;
}
const sum = (recs, f) => recs.reduce((a, r) => a + (Number(r[f]) || 0), 0);
const MOD_RE = [
  ["pre-final", /pre[- ]?final/], ["buyer-final", /buyer final/], ["final-inspection", /final inspection|\bfinal\b/], ["qc-file", /qc file/], ["pre-production-meeting", /pre[- ]?production|\bppm\b/],
  ["cut-panel-inspection", /cut(ting)? panel|\bq[ac] cutting|cutting q[ac]\b/], ["first-output-cutting", /first output cut/], ["cutting-inspection", /cutting/], ["first-output-print", /first output print|first output emb/],
  ["qa-print", /qa print/], ["printing-inspection", /printing|print inspection/], ["embroidery-inspection", /embroidery/], ["fin-check", /fin ?check/], ["qa-audit-finishing", /qa audit finishing/], ["finishing-inspection", /finishing/],
  ["ironing-inspection", /ironing|iron/], ["aquaboy", /aquaboy|humidity/], ["offline-audit", /offline audit/], ["packing-inspection", /packing/]
];
const modOf = (t) => (MOD_RE.find(([, re]) => re.test(t)) || [])[0] || null;
const TOPICS = ["Material quality reports", "Fabric relaxation status", "Marker consumption preview", "On-site tests (4-pt / AQL)", "Customer complaints", "Third-party audits", "Call Out — silence", "Tech-pack comments"];

const SK = {
  async overview(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs); const ev = a.flatMap((x) => x.ev);
    const qty = sum(recs, "checked"), def = sum(recs, "rejected");
    const xs = a.filter((x) => x.recs.length).map((x) => `${MODULES[x.k].title}: ${x.recs.length} checks · ${pct(sum(x.recs, "rejected"), sum(x.recs, "checked"))}% defective · ${x.recs.filter(isHold).length} HOLD`);
    return { text: `✅ **${T(lang, "overview", { checks: recs.length, mods: a.filter((x) => x.recs.length).length, qty, def, rate: pct(def, qty), holds: recs.filter(isHold).length, cap: ev.filter((e) => e.kind === "CAP decision" && e.state === "OPEN").length })}**\n${L(lang, xs, 10)}`, fn: "YQMS", path: "/submenu/yqms" };
  },
  async module(lang, t) {
    const k = modOf(t); if (!k) return null;
    const j = await getJ(`/api/yqms/module-records?module=${k}`); const recs = (j && j.records) || []; const ev = (j && j.events) || [];
    const qty = sum(recs, "checked"), def = sum(recs, "rejected"); const caps = ev.filter((e) => e.kind === "CAP decision");
    const xs = recs.slice(0, 8).map((r) => `${r.order} · ${r.style} · ${r.buyer} · ${r.line || "—"} · ${r.checked} pcs checked, ${r.rejected} defective · ${r.status}`);
    return { text: `🔍 **${T(lang, "module", { mod: MODULES[k].title, checks: recs.length, qty, def, rate: pct(def, qty), holds: recs.filter(isHold).length, cap: caps.length, open: caps.filter((e) => e.state === "OPEN").length })}**\n${L(lang, xs)}`, fn: MODULES[k].title, path: PATH(k) };
  },
  async holds(lang) {
    const a = await all(); const hs = a.flatMap((x) => x.recs.filter(isHold).map((r) => ({ ...r, k: x.k })));
    const by = {}; hs.forEach((r) => { by[r.k] = (by[r.k] || 0) + 1; });
    const xs = Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, n]) => `${MODULES[k].title}: ${n} HOLD`);
    return { text: `⛔ **${T(lang, "holds", { n: hs.length, mods: Object.keys(by).length })}**\n${L(lang, xs, 10)}`, fn: "YQMS report", path: "/yqms/report" };
  },
  async review(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs);
    const req = recs.filter((r) => r.status === "REVIEW REQUIRED").length, pend = recs.filter((r) => r.status === "PENDING REVIEW").length;
    const by = {}; a.forEach((x) => { const n = x.recs.filter((r) => /REVIEW/.test(r.status || "")).length; if (n) by[MODULES[x.k].title] = n; });
    const xs = Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, n]) => `${k}: ${n}`);
    return { text: `📝 **${T(lang, "review", { n: req + pend, req, pend })}**\n${L(lang, xs, 10)}`, fn: "YQMS report", path: "/yqms/report" };
  },
  async defects(lang) {
    const a = await all(); const f = a.flatMap((x) => x.recs.flatMap((r) => ((r.payload || {}).findings || []).map((y) => ({ ...y, k: x.k }))));
    const by = {}; f.forEach((y) => { const c = y.code || "Other"; if (!by[c]) by[c] = { n: 0, maj: 0, loc: {} }; by[c].n += 1; if (/major|critical/i.test(y.severity || "")) by[c].maj += 1; if (y.location) by[c].loc[y.location] = (by[c].loc[y.location] || 0) + 1; });
    const xs = Object.entries(by).sort((p, q) => q[1].n - p[1].n).map(([c, v]) => { const top = Object.entries(v.loc).sort((p, q) => q[1] - p[1])[0]; return `${c}: ${v.n} (${v.maj} major)${top ? ` · mostly ${top[0]}` : ""}`; });
    return { text: `🧷 **${T(lang, "defects", { n: f.length })}**\n${L(lang, xs, 8)}`, fn: "YQMS report", path: "/yqms/report" };
  },
  async rate(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs); const qty = sum(recs, "checked"), def = sum(recs, "rejected");
    const xs = a.filter((x) => sum(x.recs, "checked")).map((x) => ({ t: MODULES[x.k].title, r: sum(x.recs, "rejected") / sum(x.recs, "checked"), d: sum(x.recs, "rejected"), q: sum(x.recs, "checked") })).sort((p, q) => q.r - p.r).map((x) => `${x.t}: ${(x.r * 100).toFixed(1)}% (${x.d} / ${x.q} pcs)`);
    return { text: `📉 **${T(lang, "rate", { rate: pct(def, qty), def, qty })}**\n${L(lang, xs, 10)}`, fn: "YQMS dashboard", path: "/yqms/dashboard" };
  },
  async cap(lang) {
    const a = await all(); const caps = a.flatMap((x) => x.ev.filter((e) => e.kind === "CAP decision").map((e) => ({ ...e, k: x.k })));
    const today = new Date().toISOString().slice(0, 10); const open = caps.filter((e) => e.state === "OPEN"); const late = open.filter((e) => e.due && e.due < today);
    const xs = open.sort((p, q) => String(p.due).localeCompare(String(q.due))).map((e) => `${MODULES[e.k].title} · ${String(e.issue || "").replace(/^EXAMPLE:\s*/, "")} · due ${e.due || "—"}`);
    return { text: `🛠️ **${T(lang, "cap", { open: open.length, fin: caps.length - open.length, late: late.length })}**\n${L(lang, xs, 8)}`, fn: "CAP", path: "/yqms/cap" };
  },
  async floor(lang) {
    const a = await all(); const fl = a.flatMap((x) => x.ev.filter((e) => e.kind === "Floor issue" && e.state === "OPEN").map((e) => ({ ...e, k: x.k })));
    const xs = fl.map((e) => `${MODULES[e.k].title} · ${e.issue || e.reason || ""}${e.name ? ` · ${e.name}` : ""}`);
    return { text: `🚩 **${T(lang, "floor", { n: fl.length })}**\n${L(lang, xs)}`, fn: "YQMS", path: "/submenu/yqms" };
  },
  async buyer(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs).filter((r) => r.buyer && !/^\d+$/.test(r.buyer));
    const by = {}; recs.forEach((r) => { if (!by[r.buyer]) by[r.buyer] = { n: 0, q: 0, d: 0, h: 0 }; const b = by[r.buyer]; b.n += 1; b.q += +r.checked || 0; b.d += +r.rejected || 0; b.h += isHold(r) ? 1 : 0; });
    const xs = Object.entries(by).sort((p, q) => q[1].n - p[1].n).map(([k, v]) => `${k}: ${v.n} checks · ${pct(v.d, v.q)}% defective · ${v.h} HOLD`);
    return { text: `🏷️ **${T(lang, "buyer", { n: Object.keys(by).length, rate: pct(sum(recs, "rejected"), sum(recs, "checked")) })}**\n${L(lang, xs)}`, fn: "YQMS report", path: "/yqms/report" };
  },
  async line(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs).filter((r) => r.line);
    const by = {}; recs.forEach((r) => { if (!by[r.line]) by[r.line] = { q: 0, d: 0, n: 0 }; by[r.line].q += +r.checked || 0; by[r.line].d += +r.rejected || 0; by[r.line].n += 1; });
    const rows = Object.entries(by).filter(([, v]) => v.q).sort((p, q) => q[1].d / q[1].q - p[1].d / p[1].q);
    const xs = rows.map(([k, v]) => `${k}: ${pct(v.d, v.q)}% defective (${v.d} / ${v.q} pcs, ${v.n} checks)`);
    return { text: `🧵 **${T(lang, "line", { n: rows.length, worst: rows[0] ? rows[0][0] : "—" })}**\n${L(lang, xs, 10)}`, fn: "YQMS dashboard", path: "/yqms/dashboard" };
  },
  async inspector(lang) {
    const a = await all(); const recs = a.flatMap((x) => x.recs).filter((r) => r.inspector);
    const by = {}; recs.forEach((r) => { by[r.inspector] = (by[r.inspector] || 0) + 1; });
    const xs = Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, n]) => `${k}: ${n} checks`);
    return { text: `👷 **${T(lang, "inspector", { n: Object.keys(by).length, checks: recs.length })}**\n${L(lang, xs, 10)}`, fn: "YQMS report", path: "/yqms/report" };
  },
  async topics(lang) {
    const c = await getJ("/api/notifications/qa", 15e3); const counts = (c && c.counts) || {};
    const xs = Object.entries(counts).map(([k, n]) => `${k}: ${n}`);
    return { text: `📌 **${T(lang, "topics", { n: Object.values(counts).reduce((p, q) => p + q, 0), k: Object.keys(counts).length })}**\n${L(lang, xs, 10)}`, fn: "YQMS", path: "/submenu/yqms" };
  },
};
// one skill per QA chip — the same items and count as the chip badge
const TOPIC_PATH = { "Call Out — silence": "/call-out", "Material quality reports": "/yqms/qc-file", "Customer complaints": "/yqms/cap", "On-site tests (4-pt / AQL)": "/yqms/final-inspection" };
TOPICS.forEach((tp, i) => { SK[`t${i}`] = async (lang) => ({ ...(await topicSkill("qa", tp, lang, T, "📌")), fn: tp, path: TOPIC_PATH[tp] || "/submenu/yqms" }); });

const tIdx = (re) => `t${TOPICS.findIndex((x) => re.test(x.toLowerCase()))}`;
const ROUTES = [
  [/material quality|fabric (test|quality|report)|វត្ថុធាតុ|面料|物料质量|chất lượng vải|chất lượng nguyên liệu|kalidad ng materyal|kualiti bahan/, tIdx(/material/)],
  [/relaxation|ការបន្ធូរក្រណាត់|松布|xả vải|pagpapahinga ng tela|kelonggaran fabrik/, tIdx(/relaxation/)],
  [/marker|consumption|ម៉ាកឃ័រ|排料|唛架|sơ đồ|konsumo|penggunaan kain/, tIdx(/marker/)],
  [/on-?site test|4-?pt|four point|\baql\b|តេស្ត|验货|kiểm tra tại chỗ|pagsusuri sa lugar|ujian di tapak/, tIdx(/on-site/)],
  [/complain|ពាក្យបណ្តឹង|投诉|khiếu nại|reklamo|aduan/, tIdx(/complaints/)],
  [/third[- ]party|សវនកម្មភាគីទីបី|第三方|bên thứ ba|ikatlong partido|pihak ketiga/, tIdx(/third/)],
  [/call ?out|silence|ស្ងាត់|呼叫|im lặng|katahimikan|senyap/, tIdx(/call out/)],
  [/tech[- ]?pack|ឯកសារបច្ចេកទេស|工艺单|技术包|hồ sơ kỹ thuật|teknikal na pakete|pek teknikal/, tIdx(/tech-pack/)],
  [/\bcaps?\b|corrective|preventive|root cause|វិធានការកែតម្រូវ|纠正|预防|khắc phục|pagwawasto|pembetulan/, "cap"],
  [/floor issue|issue on the floor|បញ្ហានៅរោងចក្រ|现场问题|vấn đề tại xưởng|isyu sa sahig|isu lantai/, "floor"],
  [/defect rate|reject rate|percentage|% defect|អត្រាខូច|次品率|不良率|tỷ lệ lỗi|rate ng depekto|kadar (kecacatan|tolakan)/, "rate"],
  [/top defect|common defect|most defect|which defect|defect type|កំហុសញឹកញាប់|最常见.*缺陷|缺陷类型|lỗi (thường gặp|phổ biến)|madalas na depekto|kecacatan (paling )?kerap/, "defects"],
  [/\bhold\b|\bfail|on hold|stopped|ផ្អាក|暂停|扣留|tạm giữ|naka-hold|ditahan/, "holds"],
  [/review|approve|sign|ពិនិត្យឡើងវិញ|审核|duyệt|i-review|semakan/, "review"],
  [/by buyer|per buyer|which buyer|customer|buyer|អ្នកទិញ|客户|khách hàng|mamimili|pembeli/, "buyer"],
  [/by line|per line|which line|worst line|station|table|ខ្សែ|产线|chuyền|linya|barisan/, "line"],
  [/inspector|who (checked|inspected)|អ្នកត្រួតពិនិត្យ|检验员|kiểm viên|inspektor|pemeriksa/, "inspector"],
  [/open items|my topics|what.*waiting|ការងារបើក|待办|việc đang mở|bukas na gawain|tugas terbuka/, "topics"],
  [/defect|កំហុស|缺陷|lỗi|depekto|cacat/, "defects"],
];
const route = (t) => {
  if (modOf(t) && !/defect rate|reject rate/.test(t)) {
    const hit = ROUTES.find(([re]) => re.test(t));
    if (!hit || ["holds", "review", "line", "buyer", "inspector", "defects"].includes(hit[1])) return "module";
  }
  return (ROUTES.find(([re]) => re.test(t)) || [])[1] || (/quality|yqms|qc|qa|inspection|summary|overview|today|គុណភាព|质量|质检|chất lượng|kalidad|kualiti/.test(t) ? "overview" : null);
};

const CFG = { pa: "qa", pageName: "YQMS — Quality", T, vocab, route, skills: SK, overview: "overview", factsKeys: ["overview", "rate", "defects", "cap", "holds", "topics"] };
export const qaPaAnswer = (message, history, uiLang, opts) => skillAnswer(CFG, message, history, uiLang, opts);
if (typeof window !== "undefined") window.__yaiQaPa = { ask: (q, l) => qaPaAnswer(q, [], l || "en"), route };
