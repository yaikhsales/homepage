/* Department PAs — the M4 method for every PA (Gamini 2026-12-17, same as mac.tl and the HR PA):
 *  • live chips with today's counts, the page's own chips first;
 *  • data first: a question the PA recognises is answered straight from its records (pending items per topic,
 *    tasks & approvals, alerts, reminders, forecasts, plus each PA's own lists — Y Shop stock, cars, fire alarm,
 *    CCTV, purchase requests …);
 *  • Khmer / Chinese, and anything else: a FACTS block from the same records, focused on the page, worded by the M4
 *    (/api/m1/pa/query facts path → Yai Cloud ask → Gemma / Apple). No outside AI. All data is fake demo data.
 * The HR PA has its own, deeper version (HR-PA/hr-pa.js); the Sales PA answers from sales-pa.js. */
import { getPaPageContext } from "./page-context";
import { isGreetingText, greetingReply } from "./PaGreeting";
import { lowStockProducts, healthyStockProducts } from "../y-shop/y-shop-data";
import { csrPaAnswer } from "./CSR-PA/csr-skills";
import { auditFigures, auditTitle, stdName } from "../csr/auditReadiness";
import { accountingPa } from "./Finance-PA/accounting-skills";
import { adminPa } from "./Admin-PA/admin-skills";
import { socialPa } from "./Social-PA/social-skills";
// group A data skills (2026-12-22): Production · MRP · 4DP · YPI answer from the same sim/view screens (pa-sim-skills.js)
const SKILL_PA_A = {
  production: () => import("./Production-PA/production-skills").then((m) => m.productionPa),
  mrp: () => import("./MRP-PA/mrp-skills").then((m) => m.mrpPa),
  "4dp": () => import("./4DP-PA/fourdp-skills").then((m) => m.fourdpPa),
  ypi: () => import("./YPI-PA/ypi-skills").then((m) => m.ypiPa),
};
const SKILL_PA_B = { ytm: () => import("./YTM-PA/ytm-skills").then((m) => m.ytmPaAnswer), qa: () => import("./QA-PA/qa-skills").then((m) => m.qaPaAnswer), shipping: () => import("./Shipping-PA/shipping-skills").then((m) => m.shippingPaAnswer) };

const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const post = (u, b) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const list = (xs, n = 8) => (xs.length ? xs.slice(0, n).join("\n") + (xs.length > n ? `\n• … and ${xs.length - n} more` : "") : "• none");
const clip = (s, n = 90) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
export const langOf = (s) => (/[ក-៿]/.test(s) ? "km" : /[一-鿿]/.test(s) ? "zh" : "en");
const BUSY_LINE = { km: "ម៉ាស៊ីន Yai កំពុងរវល់ពេលនេះ។ សូមចុច Retry ឬសួរម្តងទៀតបន្តិចទៀត។", zh: "Yai Mac 现在很忙。请点击 Retry 或稍后再问。", en: "The Yai Mac is busy right now. Please tap Retry or ask again in a moment." };

export const PA_NAME = {
  accounting: "Accounting PA", admin: "Admin PA", csr: "CSR PA", shipping: "Shipping PA", mrp: "MRP PA", qa: "QA PA",
  production: "Production PA", ce: "CE PA", ytm: "YTM PA", "4dp": "4DP PA", ypi: "YPI PA", social: "Social PA", sales: "Sales PA",
};

/* Topic chips each PA already has (badges from /api/notifications/<slug>) and the short words people say for them. */
const TOPIC_WORDS = {
  "Purchase Request": /purchase|\bpr\b/, "Bill Claim": /claim/, "Salary Bill": /salary/, "Shipping Bill": /shipping bill|forwarder|freight/, IEWS: /iews|book(ing)?/, Accountant: /accountant/,
  "Open support tickets": /ticket/, "Meeting room bookings": /room|meeting/, "Gate passes today": /gate/, "Y Shop orders": /shop order/, "Visitors today": /visitor/,
};

/* ---------------- data ---------------- */
const cache = new Map();
async function loadPa(slug) {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < 45e3) return hit.v;
  const [counts, skills] = await Promise.all([get(`/api/notifications/${slug}`), post("/api/m1/pa/skills", { pa: slug })]);
  const v = { counts: counts?.ok ? counts.counts || {} : {}, skills: skills?.ok ? skills : null };
  if (slug === "admin") {
    // Admin's own lists, so every Admin chip carries a live count (cars waiting, fire-alarm events open, CCTV open).
    const [cars, fire, cctv] = await Promise.all([get("/api/car-bookings"), get("/api/fire-alarm-events"), get("/api/cctv-incidents")]);
    v.extra = {
      cars: (cars?.items || []).filter((x) => x.status === "pending").length,
      fire: (fire?.items || []).filter((x) => x.status !== "closed").length,
      cctv: (cctv?.items || []).filter((x) => x.status === "open").length,
    };
  }
  cache.set(slug, { at: Date.now(), v });
  return v;
}
const items = async (slug, topic) => { const d = await get(`/api/notifications/${slug}/items?topic=${encodeURIComponent(topic)}`); return d?.ok ? d.items || [] : []; };
const itemLine = (x) => `• ${[x.no || x.title, clip(x.description || x.note || x.purpose || x.cycle || x.summary || x.subject || x.text, 80), x.amount != null ? `$${Number(x.amount).toLocaleString("en-US")}` : x.net != null ? `$${Number(x.net).toLocaleString("en-US")}` : "", x.status].filter(Boolean).join(" · ")}`;

/* ---------------- PA-specific extras ---------------- */
const belowMin = () => [...lowStockProducts, ...healthyStockProducts].filter((p) => Number(p.inStock) <= Number(p.min));
const EXTRA = {
  accounting: {
    chips: (d) => [
      { text: "+ New request", label: "+ New request", nav: "/dashboard/purchase-requisition-form" },
      { text: "My requests", label: "My requests" },
      { text: "To approve", label: `To approve ${d.skills?.approvals_count ?? (d.skills?.tasks || []).length ?? ""}`.trim(), alert: (d.skills?.approvals_count || 0) > 0 },
    ],
    answers: [
      [/my request|my pr\b|my purchase/, async () => {
        const r = await get("/api/purchase-requests"); const xs = r?.items || [];
        return `🧾 Purchase requests: ${xs.length}\n\n${list(xs.map((x) => `• ${x.date || ""} · ${x.requester?.name || "—"} (${x.requester?.dept || "—"}) · ${clip(x.description, 70)} · ${x.status}`))}\n\nNew request: + New request chip → Purchase Requisition form.`;
      }],
    ],
  },
  admin: {
    chips: (d) => {
      const bm = belowMin().length;
      return [
        { text: "My shop orders", label: `My shop orders${d.counts["Y Shop orders"] ? ` ${d.counts["Y Shop orders"]}` : ""}` },
        { text: "Below minimum stock", label: `Below minimum ${bm}`, alert: bm > 0 },
        { text: "Stock", label: `Stock ${[...lowStockProducts, ...healthyStockProducts].length}` },
        { text: "Car bookings", label: `Cars${d.extra ? ` ${d.extra.cars}` : ""}`, alert: (d.extra?.cars || 0) > 0, after: true },
        { text: "Fire alarm", label: `Fire alarm${d.extra ? ` ${d.extra.fire}` : ""}`, alert: (d.extra?.fire || 0) > 0, after: true },
        { text: "CCTV incidents", label: `CCTV${d.extra ? ` ${d.extra.cctv}` : ""}`, alert: (d.extra?.cctv || 0) > 0, after: true },
      ];
    },
    answers: [
      [/below min|low stock|reorder|need (to )?buy/, async () => {
        const xs = belowMin();
        return `📦 Y Shop items at or below minimum: ${xs.length}\n\n${list(xs.map((p) => `• ${p.name} · ${p.inStock} ${p.unit} (min ${p.min}, max ${p.max}) · ${p.department}${p.pending ? ` · ${p.pending} pending` : ""}`), 12)}\n\nRaise a purchase request for these (Accounting PA → + New request).`;
      }],
      [/\bstock\b|inventory/, async () => {
        const all = [...lowStockProducts, ...healthyStockProducts]; const bm = belowMin();
        const by = {}; all.forEach((p) => { by[p.department || "Other"] = (by[p.department || "Other"] || 0) + 1; });
        return `📦 Y Shop stock: ${all.length} items · ${bm.length} at or below minimum · ${all.length - bm.length} healthy\n\n${Object.entries(by).map(([k, n]) => `• ${k}: ${n} items`).join("\n")}`;
      }],
      [/shop order/, async (d) => {
        const xs = await items("admin", "Y Shop orders");
        return `🛒 Y Shop orders waiting: ${d.counts["Y Shop orders"] ?? xs.length}\n\n${list(xs.map(itemLine))}`;
      }],
      [/\bcar|vehicle|driver/, async () => {
        const r = await get("/api/car-bookings"); const xs = (r?.items || []).filter((x) => x.status !== "closed");
        return `🚗 Car bookings: ${xs.length} open · ${xs.filter((x) => x.status === "pending").length} waiting for approval\n\n${list(xs.map((x) => `• ${x.date} ${x.start}–${x.end} · ${x.vehicle} · ${x.driver} · ${clip(x.purpose, 50)} · ${x.status}`))}`;
      }],
      [/fire/, async () => {
        const r = await get("/api/fire-alarm-events"); const xs = r?.items || [];
        return `🔥 Fire alarm: ${xs.filter((x) => x.status !== "closed").length} open / scheduled of ${xs.length} events\n\n${list(xs.map((x) => `• ${x.no} · ${x.type} · ${x.location} · ${clip(x.note || x.trigger, 60)} · ${x.status}`))}`;
      }],
      [/cctv|camera/, async () => {
        const r = await get("/api/cctv-incidents"); const xs = r?.items || [];
        return `📹 CCTV incidents: ${xs.filter((x) => x.status === "open").length} open of ${xs.length}\n\n${list(xs.map((x) => `• ${x.no} · ${x.camera} · ${x.type} · ${clip(x.note, 60)} · ${x.status}${x.priority ? ` · ${x.priority}` : ""}`))}`;
      }],
    ],
  },
};


/* CSR · Compliance Module records (/api/compliance — the same records and rules as the Compliance page). */
const cDay = (s) => Date.parse(`${s}T00:00:00Z`) / 864e5;
const cDays = (t, s) => Math.round(cDay(s) - cDay(t));
let compCache = null;
async function compliance() {
  if (compCache && Date.now() - compCache.at < 30e3) return compCache.v;
  const r = await get("/api/compliance");
  const items = r?.ok ? r.items || [] : [];
  const t = r?.today || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const k = (kind) => items.filter((x) => x.kind === kind);
  const certs = k("certificate").filter((c) => c.expires);
  const A = auditFigures(items, t);
  const v = {
    t, ok: !!r?.ok,
    expired: certs.filter((c) => cDays(t, c.expires) < 0),
    expiring: certs.filter((c) => cDays(t, c.expires) >= 0 && cDays(t, c.expires) <= 90).sort((a, b) => a.expires.localeCompare(b.expires)),
    upcoming: A.upcoming.map((a) => ({ ...a, title: auditTitle(a), scheme: stdName(a.std), status: a.st })), // the same audits as the Compliance pages
    lateA: A.overdue,
    openF: k("finding").filter((f) => f.status !== "Closed").sort((a, b) => (a.due || "").localeCompare(b.due || "")),
    insp: k("inspection"),
    gaps: k("legal").filter((l) => l.evaluation === "Gap"), notEval: k("legal").filter((l) => l.evaluation === "Not evaluated"),
    visits: k("visit"),
  };
  v.lateF = v.openF.filter((f) => f.due && cDays(t, f.due) < 0);
  v.inspLate = v.insp.filter((i) => i.next && cDays(t, i.next) < 0);
  v.doneMonth = v.insp.filter((i) => (i.last || "").slice(0, 7) === t.slice(0, 7));
  v.failedMonth = v.doneMonth.filter((i) => Number(i.failed_items) > 0);
  compCache = { at: Date.now(), v };
  return v;
}
const CMP = "🛡️ Compliance records";
const compAnswers = [
  [/\bcap\b|corrective|finding/, async () => {
    const c = await compliance();
    return `${CMP} — open findings (CAP): ${c.openF.length} · overdue ${c.lateF.length}\n\n${list(c.openF.map((f) => `• ${f.ref} · ${clip(f.finding, 70)} · ${f.severity} · ${f.owner} · due ${f.due}${cDays(c.t, f.due) < 0 ? ` (⚠️ ${-cDays(c.t, f.due)} days overdue)` : ""} · ${f.status}`), 10)}\n\nCompliance › Audit Program.`;
  }],
  [/inspect/, async () => {
    const c = await compliance();
    return `${CMP} — inspections this month: ${c.doneMonth.length} done · ${c.failedMonth.length} failed · ${c.inspLate.length} plans overdue\n\nFailed this month:\n${list(c.failedMonth.map((i) => `• ${i.name} · ${i.failed_items} failed items · ${i.last} · ${i.inspector || "—"}`))}\n\nOverdue:\n${list(c.inspLate.map((i) => `• ${i.name} · ${i.category} · due ${i.next} (${-cDays(c.t, i.next)} days late)`))}\n\nCompliance › Inspection Dashboard.`;
  }],
  [/certif|permit|licen[cs]e|expir|renew/, async () => {
    const c = await compliance();
    return `${CMP} — certificates needing action: ${c.expired.length + c.expiring.length} (${c.expired.length} expired · ${c.expiring.length} expiring within 90 days)\n\n${list([...c.expired, ...c.expiring].map((x) => `• ${x.name} · ${x.issuer} · expires ${x.expires} (${cDays(c.t, x.expires) < 0 ? `⚠️ expired ${-cDays(c.t, x.expires)} days ago` : `in ${cDays(c.t, x.expires)} days`})`), 10)}\n\nRenew on Compliance › Compliance Certificates.`;
  }],
  [/visit/, async () => {
    const c = await compliance();
    const up = c.visits.filter((v) => v.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date)); const miss = c.visits.filter((v) => v.report === "Missing");
    return `${CMP} — factory visits: ${up.length} upcoming · ${miss.length} reports missing\n\n${list(up.map((v) => `• ${v.date} · ${v.visitor_org} (${v.type}) · ${clip(v.purpose, 60)} · host ${v.host}`))}${miss.length ? `\n\nReport missing:\n${list(miss.map((v) => `• ${v.date} · ${v.visitor_org} · ${clip(v.purpose, 60)}`))}` : ""}`;
  }],
  [/legal|\blaw\b|gap|requirement/, async () => {
    const c = await compliance();
    return `${CMP} — legal register: ${c.gaps.length} gaps · ${c.notEval.length} not evaluated\n\n${list([...c.gaps.map((l) => `• GAP · ${clip(l.requirement, 70)} · ${clip(l.gap, 60)} · ${l.owner}`), ...c.notEval.map((l) => `• not evaluated · ${clip(l.requirement, 70)} · ${l.owner}`)])}`;
  }],
  [/audit/, async () => {
    const c = await compliance();
    const n60 = c.upcoming.filter((a) => cDays(c.t, a.date) <= 60).length;
    return `${CMP} — audits in the next 60 days: ${n60}${c.upcoming[0] ? ` · next: ${c.upcoming[0].title} on ${c.upcoming[0].date} (in ${cDays(c.t, c.upcoming[0].date)} days)` : ""}\n\nUpcoming:\n${list(c.upcoming.map((a) => `• ${a.date} · ${a.title} · ${a.scheme} · ${a.auditor} · ${a.status}`), 6)}\n\nOverdue audits: ${c.lateA.length}\n${list(c.lateA.map((a) => `• ${auditTitle(a)} · ${a.date} · ${a.owner || "—"}`))}`;
  }],
  [/complian/, async () => {
    const c = await compliance();
    return `${CMP} — overview (${c.t})\n• Audits in the next 60 days: ${c.upcoming.filter((a) => cDays(c.t, a.date) <= 60).length}${c.upcoming[0] ? ` · next ${c.upcoming[0].title} in ${cDays(c.t, c.upcoming[0].date)} days` : ""}\n• Open findings (CAP): ${c.openF.length} · ${c.lateF.length} overdue\n• Certificates needing action: ${c.expired.length + c.expiring.length} · ${c.expired.length} expired\n• Inspections this month: ${c.doneMonth.length} done · ${c.inspLate.length} overdue · ${c.failedMonth.length} failed\n• Legal gaps: ${c.gaps.length} · visit reports missing: ${c.visits.filter((v) => v.report === "Missing").length}`;
  }],
];

EXTRA.csr = {
  chips: () => [
    { text: "Compliance overview", label: "Compliance overview" },
    { text: "Which certificates expire soon?", label: "Certificates to renew" },
    { text: "When is the next audit?", label: "Next audit" },
    { text: "Which CAP findings are overdue?", label: "Overdue CAPs" },
    { text: "Which inspections failed this month?", label: "Inspections this month" },
    { text: "Sustainability/ESG overview", label: "Sustainability/ESG overview" },
    { text: "Which devices are offline?", label: "Offline devices" },
  ],
  answers: compAnswers,
};

/* Page → that page's chips first (the route key after /dashboard/). */
const PAGE_CHIPS = {
  accounting: { "salary-bill": ["Salary Bill"], "bill-claim": ["Bill Claim"], "shipping-bill": ["Shipping Bill"], "purchase-requisition-form": ["My requests"], "approval-pr": ["To approve"], "verify-pr": ["To approve"], "pay-pr": ["To approve"], accounting: [] },
  admin: { "y-shop": ["Below minimum stock", "Stock", "My shop orders"], ticket: ["Open support tickets"], "meeting-room": ["Meeting room bookings"], "car-booking": ["Car bookings"], "fire-alarm": ["Fire alarm"], cctv: ["CCTV incidents"], gatepass: ["Gate passes today"], admin: [] },
  qa: { yqms: ["On-site tests (4-pt / AQL)", "Customer complaints"], submenu: ["On-site tests (4-pt / AQL)"], "call-out": ["Call Out — silence"], "quality-pad": ["Material quality reports"] },
  csr: { csr: [], energy: ["Energy consumption"], air: ["Air temperature today"], water: ["Water usage log"], chemical: ["Environmental alerts"], "compliance-certificate": ["Compliance audits"], "audit-plan": ["Compliance audits"], esg: ["Sustainability/ESG overview", "Offline devices"], compliance: ["Compliance overview", "Which certificates expire soon?", "When is the next audit?", "Which CAP findings are overdue?", "Which inspections failed this month?"] },
  shipping: { shipping: ["Delivery schedule", "Customs clearance"], "shipping-bill": ["Container plan"] },
  mrp: { mrp: ["Material plan", "Stock alerts"] },
  ce: { ce: ["Standard time updates", "Productivity by line"], "standard-time": ["Standard time updates"], productivity: ["Productivity by line"], "machine-allocation": ["Machine allocation"], "skill-inventory": ["Skill inventory"], "cost-centers": ["Cost center summary"] },
  ytm: { ytm: ["Machine downtime", "Repair queue"], "ytm-shop": ["Spare parts stock"] },
  "4dp": { "4dp": ["Capacity plan", "Line plan"] },
  ypi: { ypi: ["Latest tech-packs (3-lang)", "Sample & buyer approval status"] },
  production: { pwip: ["WIP by line"], ywip: ["WIP by line"], "traffic-light": ["Production status"] },
  social: {},
};

/* CSR PA: the questions that fit the open Sustainability/ESG tab or Water page (answered by CSR-PA/csr-env-skills.js). */
const CSR_TAB_CHIPS = {
  aiot: ["What needs attention now?", "Which devices are offline?", "Which sensors need calibration?"],
  water: ["Why are water in and out not the same?", "How much water this month?", "Compare water with yesterday", "What are the tank levels?", "Is the wastewater within limits?"],
  wastewater: ["Is the wastewater within limits?", "Why are water in and out not the same?", "What is the wastewater tank level?"],
  quality: ["Which sensors need calibration?", "What is the chlorine in the drinking water?", "What is the boiler water pH?"],
  chemical: ["Which chemicals have no eco-passport?", "Which chemicals are low in stock?", "Do our chemicals meet ZDHC MRSL?", "Which chemicals expire soon?"],
  air: ["What needs attention now?", "Which devices are offline?"],
};
const csrTab = (page) => (page.key === "esg" ? new URLSearchParams(window.location.search).get("tab") || "aiot" : page.key === "water" ? (/wastewater|quality/.exec(page.path) || ["water"])[0] : page.key);
const CSR_CHIP_LABEL = { "Which devices are offline?": "Offline devices" };

/** Live chips for one PA: the page's own first, then the PA's extras, then its topic chips (with badges). */
export async function paLiveChips(slug) {
  const page = getPaPageContext();
  let d = { counts: {}, skills: null };
  try { d = await loadPa(slug); } catch (e) { /* chips without counts */ }
  // group A: the topic badges and "Waiting now" are the screens' own figures (the same each chip answer leads with)
  let sim = null;
  if (SKILL_PA_A[slug]) sim = await SKILL_PA_A[slug]().then(async (pa) => ({ counts: await pa.counts(), urgent: await pa.urgent() })).catch(() => null);
  if (sim) d = { ...d, counts: sim.counts }; // only the screens' figures — never the old pa_tasks counts
  const extras = (EXTRA[slug]?.chips?.(d) || []).map((c) => ({ ...c, live: true }));
  const own = PAGE_CHIPS[slug]?.[page.key];
  const onPage = own !== undefined || (page.key && page.key === slug);
  const pageChips = onPage ? [{ text: "Summarize this page", label: "Summarize this page", live: true, page: true }] : [];
  // move this page's chips to the front, ringed
  const want = new Set(own || []);
  const tab = slug === "csr" ? (CSR_TAB_CHIPS[csrTab(page)] || []).map((q) => ({ text: q, label: CSR_CHIP_LABEL[q] || q, live: true, page: true })) : [];
  const firstExtras = extras.filter((c) => want.has(c.text)).map((c) => ({ ...c, page: true }));
  const restExtras = extras.filter((c) => !want.has(c.text) && !tab.some((x) => x.text === c.text));
  const tasks = d.skills ? [{ text: "Tasks and alerts", label: `Tasks ${d.skills.tasks_count ?? (d.skills.tasks || []).length} · Alerts ${(d.skills.alerts || []).length}`, live: true, alert: (d.skills.alerts || []).some((a) => a.severity === "red") }] : [];
  return { page, counts: d.counts, ...(sim ? { skillCounts: true, urgent: sim.urgent || "" } : {}), pageTopics: [...want], chips: [...pageChips, ...tab, ...firstExtras.filter((c) => !tab.some((x) => x.text === c.text)), ...restExtras, ...(slug === "accounting" || slug === "admin" ? [] : tasks)] };
}

/* ---------------- answers ---------------- */
/** One chip topic: its open count, the items, and the money total when the items carry amounts. */
async function topicAnswer(slug, topic, d) {
  const xs = await items(slug, topic);
  const money = xs.map((x) => Number(x.amount ?? x.net ?? x.total ?? NaN)).filter((n) => Number.isFinite(n));
  const total = money.length ? `\n\n💵 Total: $${money.reduce((a, b) => a + b, 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} (${money.length} items)` : "";
  return `📌 ${topic}: ${d.counts[topic] ?? xs.length} open\n\n${list(xs.map(itemLine), 10)}${total}`;
}
const LAST_TOPIC = new Map(); // slug → the topic the conversation is on
function skillsText(s, what) {
  if (!s) return "No tasks or alerts right now.";
  const tasks = s.tasks || []; const alerts = s.alerts || []; const rem = s.reminders || []; const fc = s.forecasts || [];
  const parts = [];
  if (!what || what === "tasks") parts.push(`✅ Tasks & approvals: ${tasks.length}\n${list(tasks.map((t) => `• ${clip(t.title, 110)}${t.due ? ` · due ${t.due}` : ""}${t.priority === "high" ? " · ⚠️ high" : ""}`), 6)}`);
  if (!what || what === "alerts") parts.push(`🚨 Alerts: ${alerts.length}\n${list(alerts.map((a) => `• ${a.severity === "red" ? "🔴" : "🟠"} ${clip(a.label, 110)}`), 6)}`);
  if (!what || what === "reminders") parts.push(`⏰ Reminders: ${rem.length}\n${list(rem.map((r) => `• ${r.when}${r.time ? ` ${r.time}` : ""} · ${clip(r.title, 90)}`), 6)}`);
  if (!what || what === "forecasts") parts.push(`📈 Forecasts: ${fc.length}\n${list(fc.map((f) => `• ${clip(f.text || `${f.metric}: ${f.value} ${f.unit || ""}`, 120)}`), 4)}`);
  return parts.join("\n\n");
}

async function factsBlock(slug, d, page, topic) {
  const parts = [
    `PA: ${PA_NAME[slug] || slug}. COMPANY: TEST FACTORY CO LTD (demo, fake data). PAGE: ${page.page}${page.month ? ` · ${page.month}` : ""}.`,
    page.summary ? `ON SCREEN: ${page.summary}` : "",
    Array.isArray(page.rows) && page.rows.length ? `ROWS ON SCREEN (${page.rows.length}):\n${page.rows.slice(0, 25).map((r) => `• ${typeof r === "string" ? r : Object.values(r).filter((v) => v != null && typeof v !== "object").join(" · ")}`).join("\n")}` : "",
    `OPEN ITEMS PER TOPIC: ${Object.entries(d.counts).map(([k, n]) => `${k} ${n}`).join(" · ") || "none"}`,
    skillsText(d.skills),
  ];
  const topics = topic ? [topic] : Object.entries(d.counts).filter(([, n]) => n > 0).map(([k]) => k).slice(0, 3);
  for (const t of topics) { const xs = await items(slug, t); if (xs.length) parts.push(`${t}:\n${list(xs.map(itemLine), 6)}`); }
  if (slug === "admin") parts.push(`Y Shop: ${belowMin().length} items at or below minimum.`);
  return parts.filter(Boolean).join("\n\n").slice(0, 9000);
}

async function askM4(slug, question, facts, history, lang, page) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 58000);
  try {
    const r = await fetch("/api/m1/pa/query", {
      method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pa: slug, question, lang, facts, page: { page: page.page, key: page.key, month: page.month || null }, history: (history || []).slice(-6).map((m) => ({ from: m.from === "user" ? "user" : "bot", text: typeof m.text === "string" ? m.text.slice(0, 600) : "" })) }),
    });
    const j = r.ok ? await r.json() : null;
    return typeof j?.answer === "string" && j.answer.trim() ? j.answer.trim() : null;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

/** Answer one message for a department PA. Returns { text, source }. */
export async function paLiveAnswer(slug, message, history = [], uiLang = "en", opts = {}) { // opts: see records-first.js
  let raw = String(message || "").trim();
  let topic = null;
  const m = raw.match(/^\[Topic: ([^\]]+)\]\s*/); if (m) { topic = m[1]; raw = raw.slice(m[0].length); }
  const t = raw.toLowerCase();
  const lang = langOf(raw) !== "en" ? langOf(raw) : uiLang === "kh" ? "km" : uiLang === "ch" ? "zh" : "en"; // script first, then the PA's language switch
  if (isGreetingText(raw)) return { text: greetingReply(slug, PA_NAME[slug] || "PA", uiLang, raw), source: "local" };
  // CSR PA: every Compliance / ESG question answers from its own skills first (CSR-PA/csr-skills.js), in 6 languages.
  if (slug === "csr") { const r = await csrPaAnswer(message, history, uiLang, opts).catch(() => null); if (r) return r; }
  // Accounting / Admin / Social PAs: the same skill method (pa-answer-runner.js) — records first, 6 languages, Open → link.
  const SKILL_PA = { accounting: accountingPa, admin: adminPa, social: socialPa };
  if (SKILL_PA[slug]) { const r = await SKILL_PA[slug].answer(message, history, uiLang, opts).catch(() => null); if (r) return r; }
  // group B data skills (2026-12-22): YTM · QA · Shipping answer from the same data as their pages, in 6 languages
  if (SKILL_PA_B[slug]) { const r = await SKILL_PA_B[slug]().then((f) => f(message, history, uiLang, opts)).catch(() => null); if (r) return r; }
  if (SKILL_PA_A[slug]) { const r = await SKILL_PA_A[slug]().then((pa) => pa.answer(message, history, uiLang, opts)).catch(() => null); if (r) return r; }
  if (opts.skillOnly) return null;
  const page = getPaPageContext();
  const d = await loadPa(slug);
  const named = Object.keys(d.counts).find((k) => t.includes(k.toLowerCase())) || null; // the chip's own name, said in full
  // a chip's topic named in other words ("samples waiting for buyer approval" → "Sample & buyer approval status")
  const STOP = new Set(["the", "and", "for", "are", "how", "many", "what", "which", "with", "today", "this", "that", "from", "waiting", "open", "show", "list", "latest"]);
  const stem = (w) => w.replace(/(ies)$/, "y").replace(/(es|s)$/, "");
  const sig = (x) => new Set(String(x).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem));
  // Khmer / Chinese questions: add the English words of the chip topics they name, so they hit the same records
  // (and the same count) as the English question.
  const KM_ZH = [[/ពាក្យបណ្តឹង|投诉/, "complaints"], [/ម៉ាស៊ីន|机器|设备/, "machine"], [/ជួសជុល|维修|修理/, "repair"], [/ឈប់សម្រាក|请假/, "leave"],
    [/សំបុត្រ|工单/, "tickets"], [/បញ្ជាទិញ|订单/, "orders"], [/អ្នកផ្គត់ផ្គង់|供应商/, "supplier"], [/យឺត|延迟|迟/, "late"], [/គំរូ|样/, "sample"],
    [/អនុម័ត|审批|批准/, "approval"], [/សវនកម្ម|审核|审计/, "audits"], [/ថាមពល|能源|电/, "energy"], [/ទឹក|水/, "water"], [/ខ្យល់|空气/, "air"],
    [/កុងតឺន័រ|集装箱/, "container"], [/គយ|海关/, "customs"], [/ដឹកជញ្ជូន|交货|交付/, "delivery"], [/ស្តុក|库存/, "stock"], [/ថែទាំ|保养/, "maintenance"],
    [/គ្រឿងបន្លាស់|备件/, "spare parts"], [/ក្រណាត់|面料/, "fabric"], [/តេស្ត|测试/, "tests"], [/វត្តមាន|考勤/, "attendance"], [/បណ្តុះបណ្តាល|培训/, "training"],
    [/ប្រាក់ខែ|工资/, "salary"], [/វិញ្ញាបនបត្រ|លិខិតអនុញ្ញាត|证书|许可证/, "certificate"], [/ផុតកំណត់|到期|过期/, "expire"],
    [/ការត្រួតពិនិត្យ|ត្រួតពិនិត្យ|检查/, "inspection"], [/ការរកឃើញ|កែតម្រូវ|纠正|发现/, "cap finding"], [/មកទស្សនា|ទស្សនកិច្ច|来访|访问/, "visit"],
    [/អនុលោមភាព|合规/, "compliance"], [/ច្បាប់|法规|法律/, "legal"], [/វិក្កយបត្រ|账单/, "bill"], [/ច្រកចេញចូល|出门证/, "gate passes"], [/បន្ទប់ប្រជុំ|会议室/, "meeting room"]];
  const tx = lang === "en" ? t : `${t} ${KM_ZH.filter(([re]) => re.test(raw)).map(([, w]) => w).join(" ")}`;
  const qWords = sig(tx);
  const fuzzy = Object.keys(d.counts).map((k) => [k, [...sig(k)].filter((w) => qWords.has(w)).length]).filter(([k, n]) => n >= (lang === "en" ? 2 : 1)).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  if (!topic) topic = named || fuzzy || Object.keys(d.counts).find((k) => TOPIC_WORDS[k]?.test(t)) || null;
  // A short follow-up ("most urgent?", "which is oldest?", "and the first one?") stays in the thread's topic.
  const followUp = !topic && raw.split(/\s+/).length <= 7 && /urgent|oldest|first|latest|which|who|why|more|detail|that|those|them|it\b|ណា|អ្វី|哪|那/.test(t);
  if (followUp && LAST_TOPIC.get(slug)) topic = LAST_TOPIC.get(slug);
  if (topic) LAST_TOPIC.set(slug, topic);

  let exact = null;
  const own = (EXTRA[slug]?.answers || []).find(([re]) => re.test(tx)); // km / zh carry the English words they name
  if (/what page|which page|this page|summari[sz]e|ទំព័រនេះ|这个页面/.test(t)) {
    const pt = PAGE_CHIPS[slug]?.[page.key]?.[0];
    const ownPage = pt && (EXTRA[slug]?.answers || []).find(([re]) => re.test(pt.toLowerCase()));
    const body = page.summary || (ownPage ? await ownPage[1](d) : null) ||
      (pt && d.counts[pt] != null ? `${pt}: ${d.counts[pt]} open\n${list((await items(slug, pt)).map(itemLine), 6)}` : skillsText(d.skills, "tasks"));
    exact = `📍 You are on **${page.page}**${page.month ? ` · ${page.month}` : ""}.\n\n${body}`;
  } else if (own) exact = await own[1](d);
  else if (named || fuzzy) {
    exact = await topicAnswer(slug, named || fuzzy, d);
  }
  else if (false) {
    const xs = await items(slug, named);
    exact = `📌 ${named}: ${d.counts[named] ?? xs.length} open\n\n${list(xs.map(itemLine))}`;
  }
  else if (followUp && topic) {
    exact = await topicAnswer(slug, topic, d);
  }
  else if (/\btasks?\b|to approve|my approvals?|pending for me|what do i do/.test(t)) exact = skillsText(d.skills, "tasks");
  else if (/alert|urgent|problem|risk/.test(t)) exact = skillsText(d.skills, "alerts");
  else if (/remind|meeting|deadline|this week|due/.test(t)) exact = skillsText(d.skills, "reminders");
  else if (/forecast|trend|next week|predict/.test(t)) exact = skillsText(d.skills, "forecasts");
  else if (topic) {
    exact = await topicAnswer(slug, topic, d);
  } else if (/\b(summary|overview|everything)\b|^status\b/.test(t)) exact = skillsText(d.skills);

  if (exact && lang === "en") return { text: exact, source: "records" };
  const facts = exact ? `ANSWER FROM THE RECORDS (use these figures exactly, translate faithfully, keep codes):\n${exact}` : await factsBlock(slug, d, page, topic);
  const worded = await askM4(slug, raw, facts, history, lang, page);
  if (worded) return { text: worded, source: "m4" };
  if (lang !== "en") return { text: BUSY_LINE[lang] || BUSY_LINE.en, source: "busy" };
  return exact
    ? { text: `${exact}\n\n_(The Yai Mac is busy — shown in English.)_`, source: "records" }
    : { text: `The Yai Mac is busy right now. Here is what is open:\n\n${skillsText(d.skills, "tasks")}`, source: "records" };
}
