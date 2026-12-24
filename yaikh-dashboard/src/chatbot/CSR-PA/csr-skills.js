/* CSR PA skills (Gamini 2026-12-22: "when the user asks any question, catch the data from the Compliance and ESG
 * pages and reply"). Same shape as HR-PA/hr-skills.js: routeSkill(raw) → { text, fn, link, skill } or null.
 *  • Facts come from the SAME data and rules the pages use, so the numbers match the screens:
 *      Compliance → GET /api/compliance (compliance_records), rules copied from csr/Compliance.js `figures()`;
 *      ESG        → POST /api/m1/sim/view {module:"csr", view} — energy-source, energy-meters, switch-boards,
 *                   air-sensors, water-meters, waste-daily, chemical — plus question-bank and 8s (6S).
 *  • Each answer is written in the person's language from our own templates (csr-i18n.js: en / km / zh / vi / tl / ms),
 *    with an "Open →" link. csrPaAnswer: English at once; other languages ask the M4 to word the exact answer
 *    (/api/m1/pa/query, "ANSWER FROM THE RECORDS") for up to 6 s, else our template in that language.
 *  • No skill for the question: every CSR figure goes to the M4 as FACTS (wording only, never outside AI);
 *    if the M4 is busy, the Compliance + ESG overview answers. All data is fake demo data. */
import { devicesOf, DEVICE_VIEWS, TYPES } from "../../csr/devices";
import { BASE, getJ, localizeLabels, ppToday, siteName } from "../pa-skill-kit";
import { translateSiteText } from "../../translate/siteText";
import { tr, csrLang } from "./csr-i18n";
import { m4Words, generalReply } from "../m4-gate";
import { readLine } from "../pa-sim-skills";
import { oldestReadSince } from "../../simReadNote";
import { withSample } from "../../csr/chemicalFacts";
import ESG_WORDS from "../../translate/siteTranslationsESG.json";
import { plantFacts, probeFacts, lastSample, PARAMS, KH, LAB, limitText, show } from "../../csr/waterFacts";
import { envRoute, envSkills, ENV_KEYS } from "./csr-env-skills";
import { recordsSkill, searchRecords, unknownLine, monthEnd } from "./csr-records";
import { readiness as auditReadiness, auditFigures, stdName, priorityActions, PROBLEM } from "../../csr/auditReadiness";
// Audits (kind audit_sched) come through auditFigures / R.sch — the same rows and figures as the Compliance pages.

// an audit's type and demo name in the language of the answer (same words as the page)
const tl = (L, s) => (L === "en" ? s : translateSiteText(L, s));
const NOT_FULL = "Written in our own words from what the scheme owner publishes. This list is not complete: check the owner's own text before an audit."; // same words as the page
const titleIn = (L, a) => (a.title ? tl(L, a.title) : `${stdName(a.std)} · ${tl(L, a.type)}`);
const post = (u, b) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const num = (v, dd = 0) => (typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: dd }) : v == null || v === "" ? "—" : String(v));
const clip = (s, n = 80) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/* ───────────── Compliance (same rules as csr/Compliance.js figures()) ───────────── */
const dnum = (s) => (s ? Date.parse(`${s}T00:00:00Z`) / 864e5 : NaN);
const days = (a, b) => Math.round(dnum(b) - dnum(a));
const certStatus = (r, t) => (!r.expires ? "No expiry" : days(t, r.expires) < 0 ? "Expired" : days(t, r.expires) <= 90 ? "Expiring" : "Valid");
const sameMonth = (a, b) => !!a && !!b && a.slice(0, 7) === b.slice(0, 7);
async function compliance() {
  const r = await getJ("/api/compliance", 30e3);
  const items = r?.ok ? r.items || [] : [];
  const t = r?.today || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const k = (kind) => items.filter((x) => x.kind === kind);
  const A = auditFigures(items, t); // the same audit figures as the Compliance pages
  const certs = k("certificate"), legal = k("legal"), mins = k("ministry"), insp = k("inspection"), visits = k("visit"), events = k("event");
  const doneMonth = insp.filter((i) => sameMonth(i.last, t));
  return {
    ok: !!r?.ok, t, year: t.slice(0, 4), month: t.slice(0, 7),
    ...A, year: t.slice(0, 4),
    certs, expired: certs.filter((c) => certStatus(c, t) === "Expired"), expiring: certs.filter((c) => certStatus(c, t) === "Expiring").sort((a, b) => a.expires.localeCompare(b.expires)),
    renew60: certs.filter((c) => c.expires && days(t, c.expires) >= 0 && days(t, c.expires) <= 60).sort((a, b) => a.expires.localeCompare(b.expires)),
    legal, legalOpen: legal.filter((l) => l.applicability !== "Not applicable" && l.evaluation !== "Compliant"), legalGaps: legal.filter((l) => l.evaluation === "Gap"), legalNE: legal.filter((l) => l.evaluation === "Not evaluated"),
    mins, insp, doneMonth, inspLate: insp.filter((i) => i.next && days(t, i.next) < 0), failedItems: doneMonth.reduce((s, i) => s + (Number(i.failed_items) || 0), 0),
    visits, visitsUp: visits.filter((x) => x.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date)), visitsMissing: visits.filter((x) => x.report === "Missing"),
    events: events.filter((e) => e.date && days(t, e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/* ───────────── ESG (the same simulated-factory views the ESG page shows) ───────────── */
const viewCache = new Map();
async function view(name, opts) {
  const key = opts ? `${name} ${JSON.stringify(opts)}` : name;
  const hit = viewCache.get(key);
  if (hit && Date.now() - hit.at < 60e3) return hit.v;
  const t0 = Date.now();
  const v = await post("/api/m1/sim/view", { module: "csr", view: name, ...(opts || {}) });
  const ok = v && v.ok !== false ? (name === "chemical" ? withSample(v) : v) : null; // the page adds the same sample fields
  if (ok && !oldestReadSince(t0)) viewCache.set(key, { at: Date.now(), v: ok });
  return ok;
}
const S = (v, label) => (v?.summary || []).find((x) => x.label === label)?.value;
const dayOf = (v) => v?.date || String(v?.as_of || "").slice(0, 10) || "";

/* ───────────── answers ───────────── */
const linkOf = (lang, label, path) => `\n\n[${tr(lang, "open")} → ${siteName(lang, label)}](${BASE}${path})`;
const bullets = (lang, xs, n = 8) => (xs.length ? xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n${tr(lang, "more", { n: xs.length - n })}` : "") : `• ${tr(lang, "none")}`);
const when = (lang, t, d) => (days(t, d) < 0 ? tr(lang, "daysAgo", { n: -days(t, d) }) : tr(lang, "inDays", { n: days(t, d) }));
const C = "/compliance";

// parameter and place names as the Water pages show them
const IDX = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
const TEMP = ["សីតុណ្ហភាព", "温度", "Nhiệt độ", "Temperatura", "Suhu"];
const word = (L, x) => (L in IDX ? (x === "Temperature" ? TEMP : ESG_WORDS[x] || [])[IDX[L]] || x : x);
// "Bldg A — Sewing hall A" in the person's language, as the pages show it
const placeIn = (L, z) => String(z || "").split(" — ").map((x) => word(L, x)).join(" — ");
const reading = (L, k, v) => `${word(L, PARAMS[k][0])} ${show(k, v)} ${PARAMS[k][1]}`.trim();
// the outlet sample in one line: the legal check and the voluntary ZDHC check, always both
const overList = (L, s, list) => (list.length ? ` (${list.map((k) => reading(L, k, s[k])).join(", ")})` : "");
const zdhcVerdict = (L, s) => `${tr(L, s.zdhc.length ? "wwZOver" : "wwZOk")}${overList(L, s, s.zdhc)}`;
const verdicts = (L, s) => `${tr(L, s.kh.length ? "wwLawOver" : "wwLawOk")}${overList(L, s, s.kh)}. ${zdhcVerdict(L, s)}`;
/* One piece of equipment ("Boiler status"): its certificate, inspections, legal duty and open findings, from the compliance records. */
const EQUIP = [
  { re: /boiler|pressure vessel|ឡចំហាយ|锅炉|nồi hơi|dandang/, rec: /boiler/i, n: { en: "Boiler", km: "ឡចំហាយ", zh: "锅炉", vi: "Nồi hơi", tl: "Boiler", ms: "Dandang" } },
  { re: /\b(lifts?|hoists?|elevators?)\b|ជណ្តើរយន្ត|电梯|升降机|thang máy|vận thăng/, rec: /\blift\b|hoist/i, n: { en: "Lift / hoist", km: "ជណ្តើរយន្ត", zh: "电梯 / 升降机", vi: "Thang máy / vận thăng", tl: "Lift / hoist", ms: "Lif / hois" } },
  { re: /generator.{0,20}(status|permit|certif|inspect)|(status|permit|certif|inspect).{0,20}generator|ម៉ាស៊ីនភ្លើង|发电机/, rec: /generator/i, n: { en: "Generator", km: "ម៉ាស៊ីនភ្លើង", zh: "发电机", vi: "Máy phát điện", tl: "Generator", ms: "Penjana" } },
];
const EQ = {
  en: { cert: "Certificate", till: "valid until", exp: "expired", noexp: "no expiry date", insp: "Last inspection", next: "next", late: "overdue", fail: (n) => `${n} failed items`, pass: "no failed items", law: "Legal duty", find: "Open finding", none: "No record of it in Compliance.", ev: { Compliant: "compliant", Gap: "gap", "Not evaluated": "not evaluated yet" } },
  km: { cert: "វិញ្ញាបនបត្រ", till: "មានសុពលភាពដល់", exp: "ផុតកំណត់", noexp: "គ្មានថ្ងៃផុតកំណត់", insp: "ការត្រួតពិនិត្យចុងក្រោយ", next: "បន្ទាប់", late: "ហួសកំណត់", fail: (n) => `ចំណុចមិនជាប់ ${n}`, pass: "គ្មានចំណុចមិនជាប់", law: "កាតព្វកិច្ចច្បាប់", find: "ការរកឃើញមិនទាន់បិទ", none: "គ្មានកំណត់ត្រានៅក្នុងផ្នែកអនុលោមភាពទេ។", ev: { Compliant: "អនុលោម", Gap: "មានគម្លាត", "Not evaluated": "មិនទាន់វាយតម្លៃ" } },
  zh: { cert: "证书", till: "有效期至", exp: "已过期", noexp: "无到期日", insp: "最近检查", next: "下次", late: "已逾期", fail: (n) => `${n} 项不合格`, pass: "无不合格项", law: "法律义务", find: "未关闭发现项", none: "合规记录中没有相关内容。", ev: { Compliant: "合规", Gap: "有差距", "Not evaluated": "尚未评估" } },
  vi: { cert: "Chứng nhận", till: "có hiệu lực đến", exp: "đã hết hạn", noexp: "không có ngày hết hạn", insp: "Kiểm tra gần nhất", next: "lần tới", late: "quá hạn", fail: (n) => `${n} mục không đạt`, pass: "không có mục không đạt", law: "Nghĩa vụ pháp lý", find: "Phát hiện chưa đóng", none: "Không có hồ sơ nào trong phần Tuân thủ.", ev: { Compliant: "tuân thủ", Gap: "còn thiếu sót", "Not evaluated": "chưa đánh giá" } },
  tl: { cert: "Sertipiko", till: "may bisa hanggang", exp: "expired na", noexp: "walang petsa ng pag-expire", insp: "Huling inspeksyon", next: "susunod", late: "lampas na", fail: (n) => `${n} item ang bagsak`, pass: "walang bagsak na item", law: "Tungkulin sa batas", find: "Bukas na finding", none: "Walang record nito sa Compliance.", ev: { Compliant: "sumusunod", Gap: "may kulang", "Not evaluated": "hindi pa nasusuri" } },
  ms: { cert: "Sijil", till: "sah hingga", exp: "sudah tamat", noexp: "tiada tarikh tamat", insp: "Pemeriksaan terakhir", next: "seterusnya", late: "lewat", fail: (n) => `${n} perkara gagal`, pass: "tiada perkara gagal", law: "Kewajipan undang-undang", find: "Penemuan terbuka", none: "Tiada rekod dalam Pematuhan.", ev: { Compliant: "patuh", Gap: "ada jurang", "Not evaluated": "belum dinilai" } },
};
const equipOf = (q) => EQUIP.find((e) => e.re.test(String(q || "").toLowerCase()));
const SK = {
  async equipment(L, q) {
    const e = equipOf(q); const c = await compliance(); if (!e || !c.ok) return null;
    const W = EQ[L] || EQ.en; const has = (...xs) => xs.some((x) => e.rec.test(String(x || "")));
    const xs = [
      ...c.certs.filter((x) => has(x.name)).map((x) => `${certStatus(x, c.t) === "Expired" ? "🔴 " : ""}${W.cert}: ${!x.expires ? W.noexp : `${days(c.t, x.expires) < 0 ? W.exp : W.till} ${x.expires} (${when(L, c.t, x.expires)})`} · ${placeIn(L, x.building)}`),
      ...c.insp.filter((x) => has(x.name, x.title, x.item, x.area)).map((x) => `${Number(x.failed_items) || days(c.t, x.next) < 0 ? "🔴 " : ""}${W.insp}: ${x.last || "—"} · ${Number(x.failed_items) ? W.fail(x.failed_items) : W.pass} · ${W.next} ${x.next || "—"}${x.next && days(c.t, x.next) < 0 ? ` (${W.late})` : ""}`),
      ...c.legal.filter((x) => has(x.requirement)).map((x) => `${W.law}: ${W.ev[x.evaluation] || x.evaluation}`),
      ...c.openF.filter((x) => has(x.finding)).map((x) => `${W.find}: ${x.ref} · ${tr(L, "due")} ${x.due || "—"}`),
    ];
    return { text: `⚙️ **${e.n[L] || e.n.en}**\n${xs.length ? xs.map((x) => `• ${x}`).join("\n") : `• ${W.none}`}`, fn: "Inspection Dashboard", path: `${C}/inspection-dashboard` };
  },
  async compOverview(L) {
    const c = await compliance();
    const nx = c.upcoming[0];
    return { text: [
      `🛡️ **${tr(L, "ovTitle", { d: c.t })}**`,
      `• ${tr(L, "ovAud", { n: c.in60.length })}${nx ? ` · ${tr(L, "ovAudNext", { title: titleIn(L, nx), brand: nx.brand || nx.owner || "—", date: nx.date, d: nx.days })}` : ""}`,
      `• ${tr(L, "ovCap", { n: c.openF.length, late: c.findLate.length, aw: c.findAwait.length })}`,
      `• ${tr(L, "ovCert", { n: c.expired.length + c.expiring.length, x: c.expired.length, e: c.expiring.length })}`,
      `• ${tr(L, "ovInsp", { m: c.month, n: c.doneMonth.length, late: c.inspLate.length, f: c.failedItems })}`,
      `• ${tr(L, "ovLegal", { n: c.legalOpen.length, m: c.mins.length })}`,
      `• ${tr(L, "ovVisit", { n: c.visitsUp.length, miss: c.visitsMissing.length })}`,
    ].join("\n"), fn: "Compliance Overview", path: `${C}/overview` };
  },
  async certificates(L) {
    const c = await compliance();
    const xs = [...c.expired, ...c.expiring].map((x) => `${days(c.t, x.expires) < 0 ? `🔴 ${tr(L, "expired")} · ` : "🟠 "}${x.name} · ${x.issuer} · ${tr(L, "expires")} ${x.expires} (${when(L, c.t, x.expires)}) · ${tr(L, "owner")} ${x.owner || "—"}`);
    return { text: `📜 **${tr(L, "certTitle", { n: xs.length, x: c.expired.length, e: c.expiring.length })}**\n${bullets(L, xs, 10)}`, fn: "Compliance Certificates", path: `${C}/certificates` };
  },
  async calendar(L) {
    const c = await compliance();
    const xs = c.renew60.map((x) => `${x.expires} · ${x.name} · ${x.issuer} (${when(L, c.t, x.expires)})`);
    const ev = c.events.map((e) => `${e.date} · ${e.title}${e.category ? ` · ${e.category}` : ""}`);
    return { text: `📅 **${tr(L, "calTitle", { n: xs.length })}**\n${bullets(L, xs)}${ev.length ? `\n\n${tr(L, "calEvents")}:\n${bullets(L, ev, 5)}` : ""}`, fn: "Compliance Calendar", path: `${C}/compliance-calendar` };
  },
  async audits(L) {
    const c = await compliance();
    const nx = c.upcoming[0];
    const head = `🗓️ **${tr(L, "audTitle", { n: c.in60.length, y: c.year, yn: c.auditsYear.length })}**`;
    const next = nx ? tr(L, "audNext", { title: titleIn(L, nx), brand: nx.brand || "—", scheme: stdName(nx.std), date: nx.date, d: nx.days, auditor: nx.auditor || "—", status: nx.st }) : tr(L, "audNone");
    const up = c.upcoming.slice(1).map((a) => `${a.date} · ${titleIn(L, a)} · ${stdName(a.std)} · ${a.st}`);
    return { text: `${head}\n${next}${up.length ? `\n\n${tr(L, "audUp")}:\n${bullets(L, up, 6)}` : ""}`, fn: "Audit Schedule", path: `${C}/audit-schedule` };
  },
  async auditAction(L) {
    const c = await compliance();
    const xs = [...c.overdue.map((a) => `${titleIn(L, a)} · ${a.date} (${tr(L, "overdueBy", { n: -days(c.t, a.end_date || a.date) })}) · ${a.owner || "—"}`),
      ...c.findLate.map((f) => `${f.ref} · ${clip(f.finding, 70)} · ${f.severity} · ${tr(L, "due")} ${f.due} (${tr(L, "overdueBy", { n: -days(c.t, f.due) })}) · ${f.owner}`)];
    const nx = c.upcoming[0];
    return { text: `🗂️ **${tr(L, "audAction", { n: xs.length, p: c.overdue.length, c: c.findLate.length })}**\n${bullets(L, xs)}${nx ? `\n\n${tr(L, "audNext", { title: titleIn(L, nx), brand: nx.brand || "—", scheme: stdName(nx.std), date: nx.date, d: nx.days, auditor: nx.auditor || "—", status: nx.st })}` : ""}`, fn: "Audit Program", path: `${C}/audit-program` };
  },
  async programs(L) {
    const c = await compliance();
    const xs = c.progs.map((p) => `${p.late.length ? "🔴 " : ""}${p.name} · ${stdName(p.std)} · ${tr(L, "next")} ${p.next?.date || "—"}${p.late.length ? ` (${tr(L, "overdueBy", { n: -days(c.t, p.next.end_date || p.next.date) })})` : ""} · ${p.owner}`);
    return { text: `📋 **${tr(L, "progTitle", { n: c.progs.length, late: c.progLate.length })}**\n${bullets(L, xs, 10)}`, fn: "Audit Program", path: `${C}/audit-program?view=programmes` };
  },
  async caps(L, q) {
    const c = await compliance();
    const std = stdIn(q); const mine = std ? c.audits.filter((a) => a.std === std).flatMap((a) => a.finds) : [];
    if (mine.length) return { text: `🛠️ **${stdName(std)} · ${tr(L, "apCaps")}: ${mine.length} · ${tr(L, "apOpenCap", { n: mine.filter((f) => f.status !== "Closed").length })}**\n${bullets(L, mine.map((f) => `${f.status === "Closed" ? "✅ " : ""}${f.ref} · ${clip(f.finding, 70)} · ${f.severity} · ${f.status} · ${tr(L, "owner")} ${f.owner || "—"} · ${tr(L, "due")} ${f.due || "—"}`), 10)}`, fn: "Audit Program · CAP", path: `${C}/audit-program?view=findings` };
    const late = (f) => f.due && days(c.t, f.due) < 0;
    const xs = c.openF.map((f) => `${late(f) ? "🔴 " : ""}${f.ref} · ${clip(f.finding, 70)} · ${f.severity} · ${tr(L, "owner")} ${f.owner} · ${tr(L, "due")} ${f.due || "—"}${late(f) ? ` (${tr(L, "overdueBy", { n: -days(c.t, f.due) })})` : ""} · ${f.status}`);
    return { text: `🛠️ **${tr(L, "capTitle", { n: c.openF.length, late: c.findLate.length, aw: c.findAwait.length })}**\n${bullets(L, xs, 10)}`, fn: "Audit Program · CAP", path: `${C}/audit-program?view=findings` };
  },
  async inspections(L, q) {
    const c = await compliance();
    const cat = /health|safety|fire|សុវត្ថិភាព|安全|an toàn|kaligtasan|keselamatan/.test(q) ? "Health & Safety" : /technical|បច្ចេកទេស|技术|kỹ thuật|teknikal/.test(q) ? "Technical" : /environment|បរិស្ថាន|环境|môi trường|kapaligiran|alam sekitar/.test(q) ? "Environment" : null;
    const late = (i) => i.next && days(c.t, i.next) < 0;
    if (cat) {
      const list = c.insp.filter((i) => i.category === cat);
      const f = list.filter((i) => sameMonth(i.last, c.t)).reduce((s, i) => s + (Number(i.failed_items) || 0), 0);
      const xs = list.map((i) => `${late(i) ? "🔴 " : ""}${i.name} · ${i.frequency} · ${i.last || "—"} → ${tr(L, "next")} ${i.next || "—"}${Number(i.failed_items) ? ` · ❌ ${i.failed_items}` : ""} · ${i.inspector || "—"}`);
      return { text: `🔎 **${tr(L, "inspCat", { cat, n: list.length, late: list.filter(late).length, f })}**\n${bullets(L, xs, 10)}`, fn: cat, path: `${C}/${cat === "Health & Safety" ? "health-safety" : cat.toLowerCase()}` };
    }
    const failed = c.doneMonth.filter((i) => Number(i.failed_items) > 0).map((i) => `${i.name} · ${i.category} · ❌ ${i.failed_items} · ${i.last} · ${i.inspector || "—"}`);
    const lateL = c.inspLate.map((i) => `${i.name} · ${i.category} · ${tr(L, "due")} ${i.next} (${tr(L, "overdueBy", { n: -days(c.t, i.next) })})`);
    return { text: `🔎 **${tr(L, "inspTitle", { m: c.month, n: c.doneMonth.length, late: c.inspLate.length, f: c.failedItems })}**\n\n${tr(L, "inspFailed")}:\n${bullets(L, failed)}\n\n${tr(L, "inspLate")}:\n${bullets(L, lateL)}`, fn: "Inspection Dashboard", path: `${C}/inspection-dashboard` };
  },
  async legal(L) {
    const c = await compliance();
    const xs = [...c.legalGaps.map((l) => `🔴 ${clip(l.requirement, 70)} · ${clip(l.gap, 60)} · ${l.owner}`), ...c.legalNE.map((l) => `🟠 ${clip(l.requirement, 70)}${l.law ? ` · ${clip(l.law, 50)}` : ""} · ${l.owner}`)];
    return { text: `⚖️ **${tr(L, "legalTitle", { n: c.legalOpen.length, g: c.legalGaps.length, ne: c.legalNE.length })}**\n${bullets(L, xs, 10)}`, fn: "Legal Register", path: `${C}/legal-register` };
  },
  async ministries(L) {
    const c = await compliance();
    const xs = c.mins.map((m) => `${m.name} · ${m.type || ""} · ${clip(m.role || m.services, 50)} · ${m.contact || "—"}`);
    return { text: `🏛️ **${tr(L, "minTitle", { n: c.mins.length })}**\n${bullets(L, xs, 12)}`, fn: "Ministry / Supplier", path: `${C}/ministry-supplier` };
  },
  async visits(L) {
    const c = await compliance();
    const up = c.visitsUp.map((v) => `${v.date} · ${v.visitor_org} (${v.type}) · ${clip(v.purpose, 60)} · ${v.host}`);
    const miss = c.visitsMissing.map((v) => `⚠️ ${v.date} · ${v.visitor_org} · ${clip(v.purpose, 50)}`);
    const recent = c.visits.filter((v) => v.status === "Done").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((v) => `${v.date} · ${v.visitor_org} (${v.type}) · ${v.report}`);
    return { text: `🏭 **${tr(L, "visitTitle", { up: c.visitsUp.length, miss: c.visitsMissing.length })}**\n${bullets(L, [...up, ...miss])}${recent.length ? `\n\n${tr(L, "visitRecent")}:\n${bullets(L, recent, 3)}` : ""}`, fn: "Visit Details", path: `${C}/visit-details` };
  },
  async questionBank(L) {
    const v = await view("question-bank");
    if (!v) return null;
    const std = ["WRAP", "amfori BSCI", "Higg FEM", "ILO", "GMP"].filter((k) => S(v, k) != null).map((k) => `${k} ${S(v, k)}`);
    return { text: `📚 **${tr(L, "qbTitle", { n: S(v, "Questions"), g: S(v, "Green"), r: S(v, "Red"), pct: S(v, "Compliance") })}**\n${tr(L, "qbBy")}: ${std.join(" · ")}`, fn: "Digital audit question bank", path: "/digital-audit-questions" };
  },
  async sixS(L) {
    const v = await view("8s");
    if (!v) return null;
    const rows = v.rows || [];
    const fix = rows.filter((r) => /fix/i.test(r.status || "")).map((r) => `${r.location} · ${r.group}${r.root_cause ? ` · ${clip(r.root_cause, 50)}` : ""}`);
    return { text: `🧹 **${tr(L, "sixTitle", { n: S(v, "Total"), p: S(v, "Pass rate"), c: S(v, "Overall compliance"), a: S(v, "Avg score /40") })}**\n${rows.map((r) => `• ${r.location}: ${r.status}`).join("\n")}${fix.length ? `\n\n${tr(L, "sixFix")}:\n${bullets(L, fix)}` : ""}`, fn: "6S checklist", path: "/checklist-6s" };
  },
  async esg(L) {
    const [en, air, wat, was, ch] = await Promise.all([view("energy-source"), view("air-sensors"), view("water-meters"), view("waste-daily"), view("chemical")]);
    return { text: [
      `🌿 **${tr(L, "esgTitle", { d: dayOf(en) || dayOf(air) })}**`,
      `• ${tr(L, "esgEnergy", { mtd: num(S(en, "Month to date kWh")), sh: S(en, "Solar share") })}`,
      `• ${tr(L, "esgAir", { on: S(air, "Online"), z: S(air, "Zones over a limit") })}`,
      `• ${tr(L, "esgWater", { i: num(S(wat, "Intake m³ (in)"), 1), o: num(S(wat, "Discharge m³"), 1) })}`,
      `• ${tr(L, "esgWaste", { k: num(S(was, "Total kg")), a: num(S(was, "Average kg a day")) })}`,
      `• ${tr(L, "esgChem", { n: S(ch, "Chemicals"), m: S(ch, "Eco-passport missing"), x: S(ch, "Expired"), s: S(ch, "Expiring in 30 days") })}`,
    ].join("\n"), fn: "Sustainability/ESG", path: "/esg" };
  },
  async devices(L) {
    const vs = await Promise.all(DEVICE_VIEWS.map((k) => view(k).catch(() => null)));
    const list = devicesOf(Object.fromEntries(DEVICE_VIEWS.map((k, i) => [k, vs[i]])));
    if (!list.length) return null;
    const off = list.filter((d) => !d.online), line = (d) => [d.id, word(L, d.name), d.place && word(L, d.place), word(L, TYPES[d.type][0]), d.at].filter(Boolean).join(" · ");
    const by = Object.entries(TYPES).map(([k, [label]]) => [word(L, label), list.filter((d) => d.type === k)]).filter(([, xs]) => xs.length).map(([label, xs]) => `${label}: ${xs.filter((d) => d.online).length} / ${xs.length}`);
    return { text: `📡 **${tr(L, "devTitle", { n: list.length, on: list.length - off.length, off: off.length })}**\n\n${tr(L, "airOff")}:\n${bullets(L, off.map(line), 12)}\n\n${tr(L, "devBy")}:\n${bullets(L, by)}${vs.some((v) => !v) ? `\n${tr(L, "devMiss")}` : ""}\n${tr(L, "simNote")}`, fn: "AiOT", path: "/esg?tab=aiot" };
  },
  async energy(L) {
    const v = await view("energy-source");
    if (!v) return null;
    const rows = (v.rows || []).map((r) => `${word(L, r.source)} · ${num(r.kwh_day)} · ${num(r.kwh_month)} kWh · ${r.share}%`);
    return { text: `⚡ **${tr(L, "enTitle", { d: dayOf(v), m: num(S(v, "Main meter kWh")), g: num(S(v, "Grid kWh")), s: num(S(v, "Solar kWh")), sh: S(v, "Solar share"), gen: num(S(v, "Generator kWh")), mtd: num(S(v, "Month to date kWh")) })}**\n${tr(L, "enBy")}:\n${bullets(L, rows)}`, fn: "Sustainability/ESG · Energy", path: "/esg?tab=energy" };
  },
  async solar(L) {
    const v = await view("energy-source");
    if (!v) return null;
    const sol = (v.rows || []).filter((r) => /solar/i.test(r.source)).map((r) => `${word(L, r.source)} · ${num(r.kwh_day)} kWh · ${num(r.kwh_month)} kWh`);
    return { text: `☀️ **${tr(L, "solarTitle", { d: dayOf(v), s: num(S(v, "Solar kWh")), sh: S(v, "Solar share"), m: num(S(v, "Main meter kWh")), g: num(S(v, "Grid kWh")) })}**${sol.length ? `\n${bullets(L, sol)}` : ""}`, fn: "Solar Dashboard", path: "/energy/solar-dashboard" };
  },
  async meters(L) {
    const v = await view("energy-meters");
    if (!v) return null;
    const imb = [...(v.rows || [])].sort((a, b) => (b.imbalance_pct || 0) - (a.imbalance_pct || 0)).slice(0, 4).map((r) => `${r.meter} · ${placeIn(L, r.area)} · ${num(r.kwh_total)} kWh · ${r.imbalance_pct}%`);
    return { text: `📟 **${tr(L, "meterTitle", { n: S(v, "Meters"), k: num(S(v, "kWh (all meters)")), imb: S(v, "Highest phase imbalance") })}**\n${tr(L, "meterTop", { x: String(S(v, "Largest meter") || "—").replace(/ — (.+?)( \([\d,.]+ kWh\))?$/, (_, a, b) => ` — ${placeIn(L, a)}${b || ""}`) })}\n${tr(L, "meterImb")}:\n${bullets(L, imb)}`, fn: "Meters", path: "/energy/meters" };
  },
  async boards(L) {
    const v = await view("switch-boards");
    if (!v) return null;
    const kwh = (b) => (b.equipment || []).reduce((s, e) => s + (Number(e.kwh) || 0), 0);
    const amp = (b) => (b.equipment || []).reduce((s, e) => s + (Number(e.amp) || 0), 0);
    const xs = [...(v.rows || [])].sort((a, b) => kwh(b) - kwh(a)).slice(0, 6).map((b) => `${b.board} · ${b.area} · ${num(kwh(b))} kWh · ${num(amp(b), 1)} A`);
    return { text: `🔌 **${tr(L, "boardTitle", { n: S(v, "Boards"), k: num(S(v, "kWh (all boards)")), eq: S(v, "Equipment lines"), lg: S(v, "Largest board") })}**\n${tr(L, "boardBy")}:\n${bullets(L, xs)}`, fn: "Switch Board Ampere Load", path: "/energy/switch-board" };
  },
  async air(L) {
    const v = await view("air-sensors");
    if (!v) return null;
    const lim = v.limits || {};
    const keyOf = { "CO₂": "co2", "PM2.5": "pm25", PM10: "pm10", TVOC: "tvoc", Temperature: "temp", Humidity: "rh", "CH₂O": "ch2o" };
    const zones = new Map();
    (v.rows || []).filter((r) => r.over).forEach((r) => {
      // a device can be over two limits at once ("PM10, Humidity"): one figure for each
      const txt = String(r.over).split(", ").map((x) => { const k = keyOf[x], l = lim[k]; return `${word(L, x)} ${r[k] ?? "—"}${l ? ` (${tr(L, "wwLimit")} ${l.limit} ${l.unit})` : ""}`; });
      zones.set(r.zone, [...new Set([...(zones.get(r.zone) || []), ...txt])]);
    });
    const zl = [...zones.entries()].map(([z, xs]) => `${placeIn(L, z)} · ${xs.join(" · ")}`);
    const off = (v.rows || []).filter((r) => r.status !== "online").map((r) => `${r.device} · ${placeIn(L, r.zone)}${r.offline_since ? ` · ${r.offline_since}` : ""}`);
    return { text: `🌬️ **${tr(L, "airTitle", { dev: S(v, "Devices"), on: S(v, "Online"), off: S(v, "Offline"), z: S(v, "Zones over a limit") })}**\n\n${tr(L, "airZones")}:\n${bullets(L, zl)}\n\n${tr(L, "airOff")}:\n${bullets(L, off)}`, fn: "Sustainability/ESG · Air", path: "/esg?tab=air" };
  },
  async water(L) {
    const v = await view("water-meters");
    if (!v) return null;
    const s = await lastSample();
    const line = (r) => `${word(L, r.name)} · ${num(r.m3_day, 1)} m³`, out = (r) => r.direction !== "in";
    const group = (label, f) => `${word(L, label)}:\n${bullets(L, (v.rows || []).filter(f).map(line), 9)}`;
    return { text: `💧 **${tr(L, "waterTitle", { d: dayOf(v), i: num(S(v, "Intake m³ (in)"), 1), u: num(S(v, "Metered use m³ (out)"), 1), l: num(S(v, "Losses m³"), 1), o: num(S(v, "Discharge m³"), 1), p: S(v, "Discharge permit m³/day") })}**\n${tr(L, "waterSample", { x: s ? `${s.date} — ${verdicts(L, s)}` : S(v, "Last outlet sample") })}\n\n${group("Intake by source", (r) => !out(r))}\n${group("Use by area", (r) => out(r) && r.category !== "discharge")}\n${group("Discharge", (r) => r.category === "discharge")}`, fn: "Water", path: "/water/overview" };
  },
  async wastewater(L) {
    const { sample: s, balance: b, sludge } = await plantFacts();
    if (!s || !b) return null;
    const read = LAB.filter((k) => typeof s[k] === "number").map((k) => reading(L, k, s[k]) + ` (${tr(L, "wwLimit")} ${limitText(KH[k], true)})`);
    return { text: `💧 **${verdicts(L, s)}**\n${s.sample} · ${s.date}\n\n${tr(L, "wwRead")}:\n${bullets(L, read, 9)}\n${tr(L, "wwAssume")}\n\n${tr(L, "wwFlow", { d: b.date, i: num(b.drained, 1), o: num(b.discharge, 1), r: `${num(b.rest, 1)} m³ (${num(b.share, 1)}%)`, k: num(sludge?.total) })}\n${tr(L, "simNote")}`, fn: "Wastewater", path: "/water/wastewater" };
  },
  async waterSensors(L) {
    const devices = await probeFacts();
    if (!devices.length) return null;
    const name = (s) => `${s.id} · ${word(L, s.name)}`;
    const off = devices.filter((s) => !s.online), due = devices.filter((s) => s.calLate || s.calSoon), red = devices.filter((s) => s.status === "red");
    const read = (list) => list.map((s) => `${name(s)}: ${Object.keys(s.latest).map((k) => reading(L, k, s.latest[k])).join(", ")}`);
    return { text: `💧 **${tr(L, "wqTitle", { n: devices.length, on: devices.length - off.length, off: off.length, z: red.length })}**\n\n${tr(L, "airOff")}:\n${bullets(L, off.map((s) => `${name(s)} · ${s.day}`))}\n\n${tr(L, "wqCal")}:\n${bullets(L, due.map((s) => `${name(s)} · ${s.calDue}`))}\n\n${tr(L, "wqNow")} (${devices[0].day}):\n${bullets(L, read(devices.filter((s) => s.online)), 10)}\n${tr(L, "simNote")}`, fn: "Water quality sensors", path: "/water/quality" };
  },
  async waste(L) {
    const v = await view("waste-daily");
    if (!v) return null;
    const by = ((v.tables || []).find((x) => x.key === "by_type")?.rows || []).map((r) => `${word(L, r.sub_category)} (${word(L, r.main_category)}) · ${num(r.kg)} kg`);
    const dir = String(S(v, "Trend (last 7 vs previous 7 days)") || v.trend?.direction || "");
    return { text: `♻️ **${tr(L, "wasteTitle", { from: v.from, to: v.to, k: num(S(v, "Total kg")), days: S(v, "Days tracked"), a: num(S(v, "Average kg a day")), dp: num(S(v, "Direct production kg")), gn: num(S(v, "General kg")), tr: tr(L, /up/.test(dir) ? "up" : /down/.test(dir) ? "down" : "flat") })}**\n${tr(L, "wasteBy")}:\n${bullets(L, by, 8)}`, fn: "Sustainability/ESG · Waste", path: "/esg?tab=waste" };
  },
  async chemical(L) {
    const v = await view("chemical");
    if (!v) return null;
    const miss = (v.rows || []).filter((r) => r.eco_passport === "no").map((r) => `${r.item} · ${word(L, r.used_for)} · ${r.vendor}`);
    const vend = [...new Map((v.rows || []).filter((r) => r.vendor_status && r.vendor_status !== "qualified").map((r) => [r.vendor, `${r.vendor} · ${word(L, r.vendor_status)}`])).values()];
    return { text: `🧪 **${tr(L, "chemTitle", { n: S(v, "Chemicals"), p: S(v, "Production chemicals"), m: S(v, "Eco-passport missing"), low: S(v, "Low stock"), v: S(v, "Vendors not fully qualified") })}**\n${tr(L, "chemDates", { x: S(v, "Expired"), s: S(v, "Expiring in 30 days"), c: S(v, "MRSL not conformant"), q: S(v, "MRSL not checked") })}\n\n${tr(L, "chemMissing")}:\n${bullets(L, miss)}\n\n${tr(L, "chemVendor")}:\n${bullets(L, vend)}`, fn: "Sustainability/ESG · Chemical", path: "/esg?tab=chemical" };
  },
  /* Control Audit Document (same rules as the page: csr/auditReadiness.js) */
  async adReady(L, q) {
    const c = await compliance(); const r = await getJ("/api/compliance", 30e3);
    const R = auditReadiness(r?.ok ? r.items || [] : [], c.t);
    const a = R.audits.find((x) => x.k === stdIn(q));
    if (a) {
      const g = priorityActions(a).map((x) => `${tl(L, x.risk)} · ${tl(L, PROBLEM[x.k].label)}: ${x.reqs.length} (${x.reqs.slice(0, 3).map((y) => y.clause).join(", ")}${x.reqs.length > 3 ? " …" : ""})`);
      return { text: `📁 **${tr(L, "adStd", { s: a.k, p: a.pct, c: a.complete, n: a.total })}**\n• ${tr(L, "adKpi", { m: a.missing, nc: a.count.nc, w: a.work, o: a.outDocs, v: a.verified })}\n\n${tr(L, "adPrio")}:\n${bullets(L, g)}${a.rows.some((x) => x.check && x.check !== "Set by factory") ? `\n\n${tl(L, NOT_FULL)}` : ""}`, fn: "Control Audit Document", path: `${C}/audit-documents?tab=readiness&audit=${encodeURIComponent(a.k)}` };
    }
    const rows = R.audits.map((x) => `${x.k} ${x.pct}% (${x.complete}/${x.total}) · ${tr(L, "adRow", { m: x.missing, w: x.work })}`);
    return { text: `📁 **${tr(L, "adTitle", { p: R.pct, c: R.complete, n: R.total })}**\n• ${tr(L, "adAll", { m: R.missing, o: R.outOfDateDocs.length, d: R.docs.length, u: R.uncategorised.length })}\n\n${bullets(L, rows, 16)}`, fn: "Control Audit Document", path: `${C}/audit-documents?tab=readiness` };
  },
  /* Audit Schedule / Audit Program — "when is the next audit", "what's due for WRAP audit", with the step and open CAPs */
  async auditProg(L, q) {
    const r = await getJ("/api/compliance", 30e3); const t = r?.today || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const R = auditReadiness(r?.ok ? r.items || [] : [], t);
    const S = R.sch; const s = stdIn(q);
    const step = (x) => tr(L, `st_${x.step}`);
    const row = (x) => `${x.date}${x.end_date && x.end_date !== x.date ? `→${x.end_date}` : ""} · ${titleIn(L, x)}${x.title ? ` (${stdName(x.std)})` : ""} · ${step(x)}${x.st === "Overdue" ? ` (${tr(L, "overdueBy", { n: -days(t, x.end_date || x.date) })})` : ["Done", "Closed", "Cancelled"].includes(x.st) ? "" : ` (${tr(L, "inDays", { n: Math.max(0, x.days) })})`}${x.openF.length ? ` · ${tr(L, "apOpenCap", { n: x.openF.length })}` : ""}`;
    const ready = (x) => (x?.rd ? tr(L, "apReady", { s: stdName(x.std), p: x.rd.pct, m: x.rd.missing, w: x.rd.work }) : "");
    const head = (x, k) => tr(L, k, { s: stdName(x.std), type: tl(L, x.type), date: x.date, d: Math.max(0, x.days), auditor: x.auditor || "—", st: step(x) });
    const one = (x) => ({ fn: "Audit Program", path: `${C}/audit-program?audit=${encodeURIComponent(x.id)}` });
    if (s) {
      const xs = S.rows.filter((x) => x.std === s);
      const nx = S.upcoming.find((x) => x.std === s); const late = xs.filter((x) => x.st === "Overdue");
      const caps = xs.flatMap((x) => x.finds).map((f) => `${f.ref} · ${clip(f.finding, 70)} · ${f.severity} · ${f.status}`);
      return { text: `🗓️ **${nx ? head(nx, "apStdNext") : tr(L, "apStdNone", { s: stdName(s) })}**\n${ready(nx || xs.find((x) => x.rd)) ? `• ${ready(nx || xs.find((x) => x.rd))}\n` : ""}${late.length ? `• ${tr(L, "apLate", { n: late.length })}\n` : ""}\n${tr(L, "apAll", { s: stdName(s) })}:\n${bullets(L, [...xs].reverse().map(row), 8)}${caps.length ? `\n\n${tr(L, "apCaps")}:\n${bullets(L, caps, 6)}` : ""}`, ...(nx ? one(nx) : { fn: "Audit Program", path: `${C}/audit-program` }) };
    }
    const nx = S.next;
    const up = S.upcoming.filter((x) => x !== nx && x.days <= 90).map(row);
    return { text: `🗓️ **${nx ? head(nx, "apNext") : tr(L, "apNone")}**\n${ready(nx) ? `• ${ready(nx)}\n` : ""}• ${tr(L, "apKpi", { d30: S.due30.length, late: S.overdue.length, n: S.rows.length })}${S.overdue.length ? `\n\n${tr(L, "apLateList")}:\n${bullets(L, S.overdue.map(row), 5)}` : ""}${up.length ? `\n\n${tr(L, "apUp")}:\n${bullets(L, up, 6)}` : ""}`, fn: "Audit Schedule", path: `${C}/audit-schedule` };
  },
  async adMissing(L, q) {
    const c = await compliance(); const r = await getJ("/api/compliance", 30e3);
    const R = auditReadiness(r?.ok ? r.items || [] : [], c.t);
    const s = stdIn(q);
    const list = R.reqs.filter((x) => (x.problem === "nc" || x.problem === "noAttach" || x.problem === "noIssue") && (!s || x.std === s));
    return { text: `📁 **${tr(L, "adMissTitle", { s: s || tr(L, "adAllAudits"), n: list.length })}**\n${bullets(L, list.map((x) => `${x.std} ${x.clause} · ${clip(tl(L, x.question), 70)} · ${tl(L, PROBLEM[x.problem].label)}`), 10)}`, fn: "Control Audit Document", path: `${C}/audit-documents?tab=readiness${s ? `&audit=${encodeURIComponent(s)}` : ""}` };
  },
  async adOutDocs(L) {
    const c = await compliance(); const r = await getJ("/api/compliance", 30e3);
    const R = auditReadiness(r?.ok ? r.items || [] : [], c.t);
    const list = R.outOfDateDocs.map((d) => `${d.name} · ${d.std} · ${d.expires ? `${tr(L, "expired")} ${d.expires}` : `${d.doc_date}`}`);
    return { text: `📁 **${tr(L, "adOutTitle", { n: list.length, u: R.uncategorised.length })}**\n${bullets(L, list, 10)}`, fn: "Control Audit Document", path: `${C}/audit-documents` };
  },
  async alerts(L, q) {
    const s = await post("/api/m1/pa/skills", { pa: "csr" });
    const al = s?.alerts || [];
    const line = (a) => `${a.severity === "red" ? "🔴" : "🟠"} ${clip(a.label, 110)}`;
    const comp = al.filter((a) => String(a.id || "").startsWith("comp-")); const env = al.filter((a) => !String(a.id || "").startsWith("comp-"));
    const envOnly = /environment|បរិស្ថាន|环境|môi trường|kapaligiran|alam sekitar/.test(q || "");
    if (envOnly) return { text: `🚨 **${tr(L, "alertsEnv", { n: env.length })}**\n${bullets(L, env.map(line), 12)}`, fn: "Sustainability/ESG", path: "/esg" };
    return { text: `🚨 **${tr(L, "alertsTitle", { n: al.length, r: al.filter((a) => a.severity === "red").length })}**\n\n${tr(L, "alertsEnv", { n: env.length })}\n${bullets(L, env.map(line), 10)}\n\n${tr(L, "alertsComp", { n: comp.length })}\n${bullets(L, comp.map(line), 8)}`, fn: "Compliance Overview", path: `${C}/overview` };
  },
};

// named device, tanks, water month / compare / losses, chemicals, "what needs attention now?" (csr-env-skills.js)
Object.assign(SK, envSkills({ view, word, num, reading, zdhcVerdict }));

const stdIn = (q) => { const t = String(q || "").toLowerCase(); if (/c-?tpat/.test(t)) return "C-TPAT"; if (/oeko/.test(t)) return "OEKO-TEX"; if (/fslm/.test(t)) return "FSLM"; if (/\b6s\b/.test(t)) return "6S"; const m = t.match(/\b(gmp|ilo|wrap|bsci|grs|higg|bpaf)\b|(?:iso ?)?(9001|14001|45001)/); return m ? (m[1] ? m[1].toUpperCase() : `ISO ${m[2]}`) : ""; };

/* Question → skill. Words in English, Khmer, Chinese, Vietnamese, Tagalog and Malay; the first match wins. */
const ROUTES = [
  ["alerts", /^environmental alerts$|\balerts?\b|warning|ការជូនដំណឹង|ការព្រមាន|警报|预警|告警|cảnh báo|babala|alerto|amaran/],
  ["auditAction", /^compliance audits$/],
  ["auditProg", /next (\S+ ){0,2}audits?\b|upcoming audits?|audits? (program|programme|schedule|plan|calendar)|when (is|are) (the |our )?(next )?.{0,24}audits?|due for .{0,16}audit|audits? (is |are )?(due|coming|overdue)|overdue audits?|សវនកម្មបន្ទាប់|កាលវិភាគសវនកម្ម|កម្មវិធីសវនកម្ម|សវនកម្ម.{0,12}(ពេលណា|នៅពេលណា)|下(一)?次(审核|审计)|(审核|审计)(计划|日程|安排|时间)|什么时候.{0,8}(审核|审计)|(kiểm toán|đánh giá) (tiếp theo|sắp tới)|lịch (kiểm toán|đánh giá)|khi nào.{0,16}(kiểm toán|đánh giá)|susunod na audit|iskedyul ng audit|kailan.{0,16}audit|audit seterusnya|jadual audit|bila.{0,16}audit|សវនកម្ម.{0,20}(ហួស|យឺត)|(ហួស|យឺត).{0,20}សវនកម្ម|(审核|审计|验厂).{0,8}(逾期|过期|超期)|(逾期|过期|超期).{0,8}(审核|审计|验厂)|(kiểm toán|đánh giá|audit).{0,16}(quá hạn|trễ)|audit.{0,20}(overdue|lampas|huli|tertunggak|lewat)|(tertunggak|lewat).{0,12}audit/],
  ["adOutDocs", /(out.?of.?date|outdated|expired|old) (documents?|docs?|files?|evidence)|documents? (are |is )?out of date|ឯកសារ.*(ហួស|ផុត)|过期(的)?(文件|文档|证据)|(tài liệu|hồ sơ).*(hết hạn|quá hạn|cũ)|(lumang|expired na) (dokumento|file)|dokumen.*(lapuk|tamat|luput)/],
  ["adMissing", /missing evidence|no evidence|without evidence|evidence (is )?missing|no attachment|ខ្វះភស្តុតាង|គ្មានភស្តុតាង|缺(少)?证据|无证据|没有证据|thiếu bằng chứng|chưa có bằng chứng|walang ebidensya|kulang.{0,12}ebidensya|tiada bukti|kurang bukti/],
  ["adReady", /readiness|evidence|how ready|(c-?tpat|oeko-?tex|fslm).{0,20}(checklist|documents?)|audit doc|document library|control audit|ready for (the |an )?audit|audit ready|ការត្រៀម|ភស្តុតាង|准备度|就绪|证据|文件库|审核文件|sẵn sàng|bằng chứng|kahandaan|ebidensya|kesediaan|bukti/],
  ["caps", /\bcaps?\b|corrective|finding|non.?conform|ការរកឃើញ|កែតម្រូវ|纠正|整改|发现项|khắc phục|phát hiện|pagwawasto|natuklasan|pembetulan|penemuan/],
  ["questionBank", /question bank|digital audit|\bwrap\b|bsci|higg|\bilo\b|\bgmp\b|ធនាគារសំណួរ|题库|ngân hàng câu hỏi|bank soalan/],
  ["sixS", /\b[5-8]s\b|housekeeping|សណ្តាប់ធ្នាប់|整理整顿|vệ sinh công nghiệp|kalinisan|kebersihan/],
  ["calendar", /calendar|renewals? (in|within|next|due)|ប្រតិទិន|日历|日程|lịch tuân thủ|kalendaryo|kalendar/],
  ["certificates", /certif|permit|licen[cs]e|expir|renew|វិញ្ញាបនបត្រ|អាជ្ញាប័ណ្ណ|លិខិតអនុញ្ញាត|ផុតកំណត់|证书|许可|执照|到期|过期|续期|chứng nhận|chứng chỉ|giấy phép|hết hạn|gia hạn|sertipiko|permiso|lisensya|sijil|lesen|tamat|luput|pembaharuan/],
  ["programs", /program/],
  ["inspections", /inspect|ការត្រួតពិនិត្យ|ត្រួតពិនិត្យ|检查|巡检|kiểm tra|inspeksyon|pemeriksaan/],
  ["visits", /visit|\bvip\b|ទស្សនា|来访|参观|访问|chuyến thăm|đến thăm|bisita|lawatan/],
  ["audits", /audit|សវនកម្ម|审核|审计|验厂|kiểm toán|đánh giá|pag-audit/],
  ["wastewater", /waste.?water|effluent|sewage|treatment plant|\betp\b|sludge|discharge limit|outlet (sample|test)|lab (sample|test)|\bbod\b|\bcod\b|\btss\b|zdhc|ទឹកកខ្វក់|ទឹកសំណល់|废水|污水|污泥|nước thải|bùn thải|maruming tubig|wastewater|(air|water) sisa|kumbahan|enap cemar/],
  ["waterSensors", /water.{0,14}(sensor|probe|quality|device)|(sensor|probe).{0,24}water|drinking.?water|chlorine|turbidity|calibrat|ក្រិត(?!្យ)|校准|hiệu chuẩn|kalibr|tentukur|(ឧបករណ៍|គុណភាព).{0,16}ទឹក|水质|饮用水|水.{0,4}传感器|(cảm biến|chất lượng).{0,8}nước|(sensor|kalidad).{0,10}tubig|(penderia|kualiti).{0,6}(air|water)\b/],
  // devices of every kind; a question about air, water or energy only keeps its own answer
  ["devices", /\bai ?ot\b|\biot\b|smart device|connected device|device list|how many devices|^(?!.*(\bair\b|water|energy|co2|temperature|humid|ខ្យល់|ទឹក|空气|温|水|không khí|nước|nhiệt|hangin|tubig|udara|suhu)).*(offline|disconnect|not online|(device|sensor)s?.{0,20}(online|down)|ឧបករណ៍.{0,30}(ដាច់|អនឡាញ|បណ្តាញ)|离线|断开|设备.{0,6}(在线|列表)|多少.{0,4}设备|thiết bị.{0,24}(mất kết nối|ngoại tuyến|trực tuyến)|nakadiskonekta|peranti.{0,24}(luar talian|terputus|dalam talian))/],
  ["legal", /legal|\blaws?\b|requirement|\bgaps?\b|ច្បាប់|法规|法律|pháp lý|pháp luật|batas|undang/],
  ["ministries", /ministr|supplier|authorit|contact|ក្រសួង|អ្នកផ្គត់ផ្គង់|主管部门|供应商|bộ ngành|nhà cung cấp|ministeryo|kementerian|pembekal/],
  ["solar", /solar|សូឡា|ពន្លឺព្រះអាទិត្យ|太阳能|光伏|mặt trời|suria/],
  ["boards", /switch ?board|ampere|\bamps?\b|\bload\b|តាប្លូ|配电|tủ điện|papan suis/],
  ["meters", /\bmeters?\b|phase|imbalance|ម៉ែត្រ|电表|công tơ/],
  ["chemical", /chemical|eco.?passport|\bm?sds\b|គីមី|化学|hóa chất|kemikal|bahan kimia/],
  ["waste", /waste|garbage|rubbish|off.?cut|សំណល់|废物|垃圾|废料|rác|chất thải|basura|\bsisa\b/],
  ["water", /water|intake|discharge|\bm3\b|m³|ទឹក|水|nước|tubig/],
  ["air", /\bair\b|co2|co₂|pm2|pm10|temperature|humid|sensor|\bzones?\b|ខ្យល់|សីតុណ្ហភាព|空气|温度|湿度|không khí|nhiệt độ|hangin|temperatura|udara|suhu/],
  ["energy", /energy|kwh|electric|power|\bgrid\b|generator|ថាមពល|អគ្គិសនី|能源|电|năng lượng|\bđiện\b|kuryente|enerhiya|tenaga|elektrik/],
  ["esg", /\besg\b|sustainab|environment|និរន្តរភាព|可持续|bền vững|kelestarian|បរិស្ថាន|环境|môi trường|kapaligiran|alam sekitar/],
  ["compOverview", /complian|overview|summary|អនុលោមភាព|合规|概况|tuân thủ|tổng quan|pagsunod|\bbuod\b|pematuhan|gambaran/],
];
export function csrRoute(raw, lang) {
  let t = String(raw || "").toLowerCase().trim();
  if (lang === "ms") t = t.replace(/\bair\b/g, "water"); // Malay "air" = water ("udara" = air)
  if (equipOf(t) && !/water|tank|fuel|energy|meter|ទឹក|水/.test(t)) return ["equipment", t]; // "Boiler status": the machine, not its water or energy use
  const [env, fixed] = envRoute(t); // the direct AiOT, water and chemical questions first; it also puts common misspellings right
  if (env) return [env, fixed];
  t = fixed;
  for (const [k, re] of ROUTES) if (re.test(t)) return [k, t];
  return [null, t];
}

const RECORDS_AFTER = new Set([...ENV_KEYS, "equipment", "alerts", "auditAction"]); // these already answer one named thing
/** The HR-PA/hr-skills.js shape: { text, fn, link, skill } in the person's language, or null. */
export async function routeSkill(raw, ctx = {}) {
  const lang = ctx.lang || csrLang(raw, ctx.uiLang);
  const [key, t] = csrRoute(raw, lang);
  // the exact record the question names first (building, person, clause, room, chemical, day …); the page answers after it
  const pack = (a, skill) => ({ text: a.text, fn: a.fn, link: linkOf(lang, a.fn, a.path), pic: a.pic || (/^\/waste/.test(a.path || "") ? "waste-sorted-bins" : ""), skill, lang, t });
  let unknown = "";
  if (!RECORDS_AFTER.has(key) || (key === "waterMonth" && monthEnd(t, ppToday())) || /\bash\b|\bfuel\b|ផេះ|灰渣|chemicals?.*\bused (in|for|by)\b/.test(t)) {
    const r = await getJ("/api/compliance", 30e3);
    const ctx2 = { items: r?.ok ? r.items || [] : [], today: r?.today, view, word, tl, std: stdIn(t) };
    if (ctx2.items.length) {
      const a = await recordsSkill(t, lang, ctx2).catch((e) => { console.error("[csr-pa]", e); return null; });
      if (a?.text) return pack(a, "records");
      if (a?.note) { const p = await SK[a.then](lang, t).catch(() => null); if (p) return { ...pack(p, "records"), text: `ℹ️ ${a.note}\n\n${p.text}` }; }
      if (a?.unknown) unknown = a.unknown;
      if (!key) { const s = searchRecords(t, lang, ctx2); if (s) return pack(s, "records"); }
    }
  }
  if (!key) return null;
  const a = await SK[key](lang, t).catch(() => null);
  return a ? { ...pack(a, key), text: unknown ? `ℹ️ ${unknownLine(lang, unknown)}\n\n${a.text}` : a.text } : null;
}

/** Every CSR figure in one FACTS block, for questions no skill covers (the M4 words the answer). */
async function allFacts() {
  const keys = ["compOverview", "adReady", "auditProg", "certificates", "audits", "caps", "inspections", "legal", "visits", "calendar", "esg", "devices", "energy", "air", "water", "wastewater", "waterSensors", "waste", "chemical"];
  const parts = await Promise.all(keys.map((k) => SK[k]("en", "").catch(() => null)));
  return parts.filter(Boolean).map((p) => p.text.replace(/\*\*/g, "")).join("\n\n").slice(0, 8500);
}

const SLOW = {
  en: "These records are slow to load right now. Please ask again in a moment.", km: "កំណត់ត្រាទាំងនេះផ្ទុកយឺតនៅពេលនេះ។ សូមសួរម្តងទៀតបន្តិចក្រោយ។", zh: "这些记录现在加载较慢，请稍后再问。",
  vi: "Các hồ sơ này đang tải chậm. Vui lòng hỏi lại sau giây lát.", tl: "Mabagal mag-load ang mga record na ito ngayon. Pakitanong ulit mamaya.", ms: "Rekod ini lambat dimuatkan sekarang. Sila tanya semula sebentar lagi.",
};
const WORDED = new Set(["records", "equipment", "water", "air", "waste", "energy", "solar", "meters", "chemical", ...ENV_KEYS]); // every label is translated already: a word-by-word pass would only mix languages in the product names
/** Answer one CSR PA message. Returns { text, source }, or null for greetings / tasks (the shared PA path answers). */
// opts (Big Brain, records-first.js): skillOnly = null when no skill fits.
export async function csrPaAnswer(message, history = [], uiLang = "en", opts = {}) {
  const raw = String(message || "").trim().replace(/^\[Topic: ([^\]]+)\]\s*/, (m, t) => `${t} `).trim();
  if (!raw || /\btasks?\b|to approve|approvals?|កិច្ចការ|任务|nhiệm vụ|gawain|tugas/i.test(raw)) return null;
  const lang = csrLang(raw, uiLang);
  const t0 = Date.now();
  const sk = await routeSkill(raw, { lang });
  if (sk) {
    sk.text = readLine(oldestReadSince(t0), lang) + sk.text; // a stored reading says its time
    // the photo of the device type, drawn by the PA chat only (Big Brain and the others show text)
    if (sk.pic && !opts.skillOnly) sk.link = `\n![${word(lang, sk.fn)}](${BASE.replace(/\/dashboard$/, "")}/IMG/aiot/${sk.pic}.webp)${sk.link.replace(/^\n+/, "\n")}`;
    if (lang === "en") return { text: sk.text + sk.link, source: "records" };
    // our own translated text, exactly as checked: nothing the records answer goes to the M4 for rewording (m4-gate.js)
    return { text: (WORDED.has(sk.skill) ? sk.text : localizeLabels(sk.text, lang)) + sk.link, source: "template" };
  }
  // our subject, but its records did not load: say so — no "0", and no M4 job that would only make the wait longer
  if (csrRoute(raw, lang)[0]) return { text: SLOW[lang] || SLOW.en, source: "records" };
  if (opts.skillOnly) return null;
  const gen = await generalReply(raw, lang, history);
  if (gen) return gen;
  // No skill for it: every CSR figure goes to the M4 as FACTS; the Compliance + ESG overview if the M4 is busy.
  const facts = `ANSWER FROM THE RECORDS (Compliance records + Sustainability/ESG (energy, air, water, waste, chemicals; AiOT = the connected devices) of TEST FACTORY CO LTD; answer the question from these only):\n${await allFacts()}`;
  const w = await m4Words({ pa: "csr", page: "CSR — Compliance & Sustainability/ESG", question: raw, facts, lang }); // never a long wait (Gemma can queue 25–40 s under load)
  if (w) return { text: w, source: "m4" };
  const [o, e] = await Promise.all([SK.compOverview(lang), SK.esg(lang)]);
  return { text: `${tr(lang, "freeNote")}\n\n${o.text}\n\n${e.text}${linkOf(lang, "Compliance Overview", `${C}/overview`)}`, source: "template" };
}

/** Expired and soon expiring chemicals, for Big Brain's "What needs attention now?": the CSR PA's own answer without the later dates. "" when there are none. */
export async function chemicalsDue(lang) {
  const t0 = Date.now(), x = await SK.chemExpiry(lang, "").catch(() => null), top = String(x?.text || "").split("\n\n")[0];
  return /🔴|🟠/.test(top) ? readLine(oldestReadSince(t0), lang) + top : "";
}

/* Test hook (read-only): the CSR PA question set runs through the same answer path as the chat. */
if (typeof window !== "undefined") window.__yaiCsrPa = { ask: (q, uiLang = "en") => csrPaAnswer(q, [], uiLang), route: (q) => csrRoute(q, csrLang(q, "en")) };
