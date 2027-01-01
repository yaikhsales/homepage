/* CE PA — the M4 method, as the HR PA (Gamini 2026-12-17): data first, then the model words it.
 *
 * 1. Every answer starts from the CE v2 demo's own records (TEST FACTORY CO LTD, fake data) — the same in-tab
 *    stores the CE screens show: Operation Library, IE Master + motion codes, Product Development versions,
 *    Operation Breakdowns, Line Balancing, Machine Layout + Attendance, Machine Inventory. Edits made on a screen
 *    show in the PA at once.
 * 2. A question the PA recognises is answered straight from those records — exact, always matching the page.
 * 3. Other languages: the same answer with our own translations. Anything no skill covers: a FACTS block from the same records, focused on the page you are on,
 *    worded by the M4 (/api/m1/pa/query → Yai Cloud ask → Gemma / Apple on-device). No outside AI.
 * The CE screens load lazily; the PA pulls the same modules only when it needs them.
 */
import { getPaPageContext } from "../page-context";
import { localizeLabels, langOf6 } from "../pa-skill-kit";
import { healthDecline } from "../HR-PA/health-guard";
import { m4Words, generalReply } from "../m4-gate";
import { vocab } from "./ce-i18n";

const fmt = (v, d = 1) => (v == null || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
const list = (xs, n = 8) => (xs.length ? xs.slice(0, n).join("\n") + (xs.length > n ? `\n• … and ${xs.length - n} more` : "") : "• none");
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (d) => Math.round((Date.now() - Date.parse(`${d}T00:00:00Z`)) / 864e5);
export const langOf = (s) => (/[ក-៿]/.test(s) ? "km" : /[一-鿿]/.test(s) ? "zh" : "en");
const BUSY_LINE = { km: "ម៉ាស៊ីន Yai កំពុងរវល់ពេលនេះ។ សូមចុច Retry ឬសួរម្តងទៀតបន្តិចទៀត។", zh: "Yai Mac 现在很忙。请点击 Retry 或稍后再问。", en: "The Yai Mac is busy right now. Please tap Retry or ask again in a moment." };

/* ---------------- which CE screen ---------------- */
const SUB = [
  [/\/ce\/settings\/(gsd-codes|ai-motion-interpreter)/, "gsd-codes", "AI Motion Interpreter"], [/\/ce\/(settings|ie-master)/, "settings", "IE Master Settings"],
  [/\/ce\/standard-time-library/, "standard-time-library", "Operation Library"], [/\/ce\/operation-video\/analysis/, "ai-motion", "AI Motion Analysis"],
  [/\/ce\/operation-video\/work-hours/, "work-hours", "Video Comparison"], [/\/ce\/operation-video\/ai-standing/, "ai-standing", "AI Standing Analysis"],
  [/\/ce\/operation-video\/ai-feeling/, "ai-feeling", "AI Feeling Analysis"], [/\/ce\/operation-video/, "operation-video", "Operation Video"],
  [/\/ce\/product-development/, "product-development", "Product Development"], [/\/ce\/operation-breakdown/, "operation-breakdown", "Operation Breakdown"],
  [/\/ce\/line-balancing/, "line-balancing", "Line Balancing"], [/\/ce\/machine-layout\/\d+\/attendance/, "attendance", "Attendance"],
  [/\/ce\/machine-layout\/\d+\/assign-line/, "assign-line", "Assign Line"], [/\/ce\/machine-layout/, "machine-layout", "Machine Layout"],
  [/\/ce\/machine-inventory/, "machine-inventory", "Machine Inventory"],
];
export function cePage() {
  const p = getPaPageContext();
  const hit = SUB.find(([re]) => re.test(p.path));
  return { ...p, sub: hit ? hit[1] : "home", page: p.page && p.page !== "Ce" ? p.page : hit ? hit[2] : "CE Dashboard V2" };
}

/* ---------------- data (the screens' own stores) ---------------- */
export async function loadCe() {
  const [S, P, M, Q] = await Promise.all([import("../../ce/v2/StdTime"), import("../../ce/v2/Production"), import("../../ce/v2/Machine"), import("../../ce/v2/samStore")]);
  return { sam: Q.samFacts(), std: S.ceStd(), prod: P.ceProd(), mach: M.ceMachine(), totalSmv: P.ceTotalSmv, balance: P.balance, lineTarget: P.lineTarget, lineAttendance: M.lineAttendance, wName: M.ceWorkerName };
}

/* line balance exactly as the Line Balancing screen computes it */
export function balanceOf(d, b, operators = 28, minutes = 480, eff = 85) {
  const t = d.totalSmv(b.ops);
  const takt = t / operators;
  const st = d.balance(b.ops, takt);
  const { day: target, hour, short } = d.lineTarget(st, minutes, eff, operators); // the slowest station sets the target
  const max = Math.max(...st.map((s) => s.load));
  const bottleneck = st.find((s) => s.load === max);
  return { b, t, target, hour, short, takt, st, max, bottleneck, bal: (t / (st.length * max)) * 100, over: st.filter((s) => s.load > takt * 1.02), operators, minutes, eff };
}
const balOnScreen = (d, page) => {
  const b = d.prod.breakdowns.find((x) => x.id === page.section) || d.prod.breakdowns[0];
  return b ? balanceOf(d, b, page.operators || 28, page.minutes || 480, page.eff || 85) : null;
};

/* ---------------- answers ---------------- */
export const A = {
  pendingAi: (d) => {
    const xs = d.std.lib.filter((r) => r.smv == null);
    return `⏳ Operations pending an AI study: ${xs.length} of ${d.std.lib.length}\n\n${list(xs.map((r) => `• ${r.code} ${r.op}${r.part ? ` - ${r.part}` : ""} · ${r.machine || "no machine"} · ${r.garment} · ${r.videos} video${r.videos === 1 ? "" : "s"}`))}\n\nOpen Operation Library → Time Study, or study the video in AI Motion.`;
  },
  topSmv: (d) => {
    const xs = d.std.lib.filter((r) => r.smv != null).sort((a, b) => b.smv - a.smv);
    return `⏱ Highest SMV operations (studied ${xs.length})\n\n${list(xs.map((r) => `• ${r.code} ${r.op} · ${fmt(r.smv, 3)} min · ${fmt(r.pph, 1)} pcs/h · ${r.machine}`), 6)}\n\nAverage SMV ${fmt(xs.reduce((a, r) => a + r.smv, 0) / xs.length, 3)} min.`;
  },
  staleStudies: (d) => {
    const xs = d.std.lib.filter((r) => r.date && daysAgo(r.date) > 30).sort((a, b) => (a.date < b.date ? -1 : 1));
    return `📅 Studies older than 30 days: ${xs.length}\n\n${list(xs.map((r) => `• ${r.code} ${r.op} · studied ${r.date} (${daysAgo(r.date)} d) · ${r.ai ? "AI study" : "manual"} · SMV ${fmt(r.smv, 3)}`))}\n\nRe-study these when the method or the operator changes.`;
  },
  stdSummary: (d) => {
    const s = d.std.lib.filter((r) => r.smv != null);
    return `📚 Operation Library: ${d.std.lib.length} operations · ${s.length} with SMV (${s.filter((r) => r.ai).length} AI study, ${s.filter((r) => !r.ai).length} manual) · ${d.std.lib.length - s.length} pending AI · average SMV ${fmt(s.reduce((a, r) => a + r.smv, 0) / s.length, 3)} min.`;
  },
  codeSet: (d) => {
    const xs = d.std.gsd.filter((c) => c.active), from = (k) => xs.filter((c) => c.src === k).length;
    return `🧩 Motion code set ${d.std.gsdSet}: ${xs.length} codes\n\n${from("video")} measured in the station videos, ${from("built")} built from those motions.\n\n${list(xs.map((c) => `• ${c.code} ${c.desc} · ${c.cat} · ${c.tmu == null ? "no time yet" : `${c.tmu} TMU (${fmt(c.tmu * 0.036, 2)} s)`}${c.as && c.as.GSD ? ` · GSD name ${c.as.GSD}` : ""}`))}\n\nOpen AI Motion Interpreter to watch a video and see the code each standard uses.`;
  },
  master: (d) => {
    const rows = d.std.cats.slice(1).map(([k, ic, l]) => `• ${ic} ${l}: ${(d.std.master[k] || []).length}${(d.std.master[k] || []).some((x) => !x.active) ? ` (${d.std.master[k].filter((x) => !x.active).length} inactive)` : ""}`);
    const n = d.std.cats.slice(1).reduce((a, [k]) => a + (d.std.master[k] || []).length, 0);
    return `⚙️ IE Master Catalog: ${n} items\n\n${rows.join("\n")}\n\nMotion code set ${d.std.gsdSet}: ${d.std.gsd.length} codes.`;
  },
  samFlow: (d) => `🔀 SAM flow: ${d.sam.total} orders\n\n${d.sam.stages.map((s, i) => `${i + 1}. ${s.title}: ${s.orders.length}${s.orders.length ? ` (${s.orders.slice(0, 4).map((o) => o.fsn).join(", ")}${s.orders.length > 4 ? ` and ${s.orders.length - 4} more` : ""})` : ""}`).join("\n")}\n\nLate: ${d.sam.late.join(", ") || "none"}.`,
  styles: (d, want) => {
    const xs = d.prod.styles.filter((s) => !want || s.status === want);
    return `👕 ${want ? `Styles in ${want}` : "Product Development styles"}: ${xs.length}\n\n${list(xs.map((s) => { const v = s.versions[s.versions.length - 1]; return `• ${s.fsn} · ${s.buyer} ${s.bsn} · ${s.garment} · ${s.qty.toLocaleString()} pcs · v${v.v} ${v.status} · ${v.ops.length} ops · ${fmt(d.totalSmv(v.ops), 3)} SMV · ${s.status}`; }))}`;
  },
  drafts: (d) => {
    const xs = d.prod.styles.flatMap((s) => s.versions.filter((v) => v.status === "Draft").map((v) => ({ s, v })));
    return `📝 Operation versions waiting for approval: ${xs.length}\n\n${list(xs.map(({ s, v }) => `• ${s.fsn} v${v.v} · ${v.ops.length} ops · ${fmt(d.totalSmv(v.ops), 3)} SMV · by ${v.by} ${v.date}`))}\n\nApprove in Product Development → the style → ✓ Approve version (it makes the Operation Breakdown).`;
  },
  breakdowns: (d) => `🧾 Operation Breakdowns: ${d.prod.breakdowns.length}\n\n${list(d.prod.breakdowns.map((b) => { const top = b.ops.slice().sort((x, y) => y.smv - x.smv)[0]; return `• ${b.style} v${b.version} · ${b.garment} · ${b.ops.length} ops · ${fmt(d.totalSmv(b.ops), 3)} SMV · heaviest ${top.code} ${top.op} ${fmt(top.smv, 3)}`; }))}`,
  breakdownOne: (d, b) => {
    const secs = ["Preparation", "Assembly", "Finishing"].map((s) => { const o = b.ops.filter((x) => x.section === s); return `• ${s}: ${o.length} ops · ${fmt(d.totalSmv(o), 3)} SMV`; });
    const top = b.ops.slice().sort((x, y) => y.smv - x.smv).slice(0, 3).map((o) => `• ${o.code} ${o.op} - ${o.part} · ${fmt(o.smv, 3)} · ${o.machine}`);
    return `🧾 ${b.style} v${b.version} (${b.garment}) · ${b.ops.length} ops · total SMV ${fmt(d.totalSmv(b.ops), 3)} min · ${fmt(60 / d.totalSmv(b.ops), 1)} pcs/h per operator @100%\n\n${secs.join("\n")}\n\nHeaviest operations:\n${top.join("\n")}`;
  },
  bottleneck: (d, page) => {
    const x = balOnScreen(d, page); if (!x) return "No approved breakdown yet — approve a Product Development version first.";
    const s = x.bottleneck;
    return `🚧 Bottleneck on ${x.b.style} (${x.b.garment}, ${x.operators} operators, ${x.eff}%): station ${s.n} · ${s.worker} · ${s.ops.join(" + ")} (${[...new Set(s.names)].join(", ")}) · ${s.mc}\nLoad ${fmt(s.load, 3)} SMV = ${fmt((s.load / x.takt) * 100, 0)}% of takt ${fmt(x.takt, 3)} → this station makes only ${fmt((60 / s.load) * (x.eff / 100), 0)} pcs/h.\n\nStations over takt: ${x.over.length}\n${list(x.over.map((o) => `• S${o.n} ${o.worker} · ${o.ops.join(" + ")} · ${fmt((o.load / x.takt) * 100, 0)}%`), 6)}\n\nFix: split the op, add a helper, or move part of it to a light station (${x.st.filter((o) => o.load < x.takt * 0.8).map((o) => `S${o.n}`).slice(0, 4).join(", ") || "none under 80%"}).`;
  },
  balance: (d, page) => {
    const x = balOnScreen(d, page); if (!x) return "No approved breakdown yet.";
    return `⚖ Line balance ${x.b.style} · ${x.b.garment}: ${x.st.length} stations · balance efficiency ${fmt(x.bal, 1)}% · total SMV ${fmt(x.t, 3)} · takt ${fmt(x.takt, 3)} SMV/station · target ${x.target.toLocaleString()} pcs/day (${fmt(x.hour, 0)}/h), ${x.short ? `held back by too few operators: ${x.operators} for ${x.st.length} stations` : `set by the slowest station S${x.bottleneck.n}: ${x.minutes} min × ${x.eff}% ÷ ${fmt(x.max, 3)} SMV, ${x.operators} operators`}.\nHeaviest station S${x.bottleneck.n} at ${fmt((x.max / x.takt) * 100, 0)}% of takt; ${x.over.length} stations over takt.`;
  },
  allBalances: (d) => `⚖ Line balance per breakdown (28 operators, 480 min, 85%)\n\n${list(d.prod.breakdowns.map((b) => { const x = balanceOf(d, b); return `• ${b.style} ${b.garment} · ${fmt(x.bal, 1)}% · bottleneck S${x.bottleneck.n} ${x.bottleneck.ops.join("+")} ${fmt((x.max / x.takt) * 100, 0)}% · ${x.target.toLocaleString()} pcs/day`; }))}`,
  repair: (d) => {
    const xs = d.mach.machines.filter((m) => m.status === "Maintenance");
    return `🔧 Machines under repair (Maintenance): ${xs.length} of ${d.mach.machines.length}\n\n${list(xs.map((m) => `• ${m.id} · ${m.name} · ${m.location} · last service ${m.serviced}`), 10)}`;
  },
  inactive: (d) => { const xs = d.mach.machines.filter((m) => m.status === "Inactive"); return `⛔ Inactive machines: ${xs.length}\n\n${list(xs.map((m) => `• ${m.id} · ${m.name} · ${m.location}`))}`; },
  overdue: (d) => {
    const xs = d.mach.machines.filter((m) => daysAgo(m.serviced) > 90).sort((a, b) => (a.serviced < b.serviced ? -1 : 1));
    return `🛠 Service overdue (more than 90 days): ${xs.length}\n\n${list(xs.map((m) => `• ${m.id} · ${m.location} · last service ${m.serviced} (${daysAgo(m.serviced)} d) · ${m.status}`), 10)}`;
  },
  inventory: (d) => {
    const by = {}; d.mach.machines.forEach((m) => { by[m.type] = (by[m.type] || 0) + 1; });
    const c = (s) => d.mach.machines.filter((m) => m.status === s).length;
    return `🧵 Machine Inventory: ${d.mach.machines.length} machines · ${c("Active")} active · ${c("Maintenance")} under repair · ${c("Inactive")} inactive · ${d.mach.machines.filter((m) => /^Line/.test(m.location)).length} on lines\n\n${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `• ${(d.mach.types.find((t) => t.code === k) || { name: k }).name}: ${n}`).join("\n")}`;
  },
  layout: (d) => `🏭 Machine Layout: ${d.mach.lines.length} lines\n\n${d.mach.lines.map((l) => { const m = l.slots.filter((s) => s.machine).length, w = l.slots.filter((s) => s.worker).length; return `• ${l.name}${l.style ? ` · ${l.style} ${l.garment}` : ""} · ${m}/${l.slots.length} stations with a machine · ${w} operators · ${l.slots.length - m} empty`; }).join("\n")}`,
  empty: (d) => { const xs = d.mach.lines.map((l) => ({ l, e: l.slots.filter((s) => !s.machine) })).filter((x) => x.e.length); return `⬜ Empty stations: ${xs.reduce((a, x) => a + x.e.length, 0)}\n\n${xs.map((x) => `• ${x.l.name}: ${x.e.map((s) => s.no).join(", ")}`).join("\n") || "• none"}\n\nAssign Line → click a station → Pick machine.`; },
  attendance: (d, page, kind) => {
    const date = page.date || today();
    const lines = d.mach.lines.filter((l) => l.slots.some((s) => s.worker)).filter((l) => page.sub !== "attendance" || l.name === page.section);
    const per = lines.map((l) => ({ l, a: d.lineAttendance(l, date) }));
    const tot = per.reduce((t, x) => ({ staffed: t.staffed + x.a.staffed, present: t.present + x.a.present, late: t.late + x.a.late }), { staffed: 0, present: 0, late: 0 });
    if (kind === "absent") return `🚫 Absent on ${date}: ${tot.staffed - tot.present} of ${tot.staffed} assigned operators\n\n${list(per.flatMap((x) => x.a.rows.filter((r) => r.worker && !r.scan).map((r) => `• ${d.wName(r.worker)} · ${x.l.name} S${r.no} · ${r.mtype || ""}`)), 12)}\n\nTheir stations are red on the Attendance map.`;
    if (kind === "late") return `⏰ Late on ${date} (after 07:30): ${tot.late}\n\n${list(per.flatMap((x) => x.a.log.filter((r) => r.scan.late).map((r) => `• ${d.wName(r.worker)} · ${x.l.name} S${r.no} · in ${r.scan.t}`)), 12)}`;
    return `👥 Attendance ${date}: ${tot.present}/${tot.staffed} present · ${tot.staffed - tot.present} absent · ${tot.late} late\n\n${per.map((x) => `• ${x.l.name}: ${x.a.present}/${x.a.staffed} present · ${x.a.absent} absent · ${x.a.late} late`).join("\n")}`;
  },
};

/* ---------------- facts for the model ---------------- */
function factsBlock(d, page) {
  const att = (kind) => (x) => A.attendance(x, page, kind);
  const focus = {
    "standard-time-library": [A.stdSummary, A.pendingAi, A.topSmv, A.staleStudies], settings: [A.master, A.codeSet], "gsd-codes": [A.codeSet, A.master],
    "product-development": [A.samFlow, A.styles, A.drafts], "operation-breakdown": [A.breakdowns], "line-balancing": [(x) => A.balance(x, page), (x) => A.bottleneck(x, page), A.allBalances],
    "machine-layout": [A.layout, A.empty, att()], "assign-line": [A.layout, A.empty], attendance: [att(), att("absent"), att("late")],
    "machine-inventory": [A.inventory, A.repair, A.overdue, A.inactive],
  }[page.sub] || [A.stdSummary, A.styles, A.allBalances, A.inventory, A.layout];
  const rest = [A.stdSummary, A.pendingAi, A.codeSet, A.drafts, A.breakdowns, A.allBalances, A.inventory, A.repair, A.layout].filter((f) => !focus.includes(f));
  return [
    `TODAY: ${today()}. COMPANY: TEST FACTORY CO LTD (training demo, fake data). PAGE: ${page.page}${page.section ? ` · ${page.section}` : ""}.`,
    page.summary ? `ON SCREEN: ${page.summary}` : "",
    ...focus.map((f) => f(d, page)), ...rest.map((f) => f(d, page)),
  ].filter(Boolean).join("\n\n").slice(0, 9000);
}

/* ---------------- chips ---------------- */
const PAGE_CHIPS = {
  home: ["Summarize this page", "Ops pending AI", "Bottleneck station", "Machines under repair"],
  "standard-time-library": ["Summarize this page", "Ops pending AI", "Highest SMV operations", "Studies older than 30 days"],
  "operation-video": ["Ops pending AI", "Highest SMV operations"], "ai-motion": ["Ops pending AI", "Motion codes"], "work-hours": ["Highest SMV operations", "Ops pending AI"],
  "ai-standing": ["Attendance today", "Absent today"], "ai-feeling": ["Attendance today", "Late today"],
  settings: ["Summarize this page", "Motion codes"], "gsd-codes": ["Motion codes", "Summarize this page"],
  "product-development": ["Summarize this page", "Styles in development", "Versions to approve"], "operation-breakdown": ["Summarize this page", "Breakdowns"],
  "line-balancing": ["Bottleneck station", "Balance efficiency", "Stations over takt"],
  "machine-layout": ["Summarize this page", "Empty stations", "Absent today", "Late today"], "assign-line": ["Empty stations", "Absent today"], attendance: ["Absent today", "Late today", "Attendance today"],
  "machine-inventory": ["Machines under repair", "Service overdue", "Inactive machines", "Summarize this page"],
};
export async function cePaChips() {
  const page = cePage();
  const d = await loadCe();
  const x = balOnScreen(d, page.sub === "line-balancing" ? page : {});
  const pend = d.std.lib.filter((r) => r.smv == null).length;
  const rep = d.mach.machines.filter((m) => m.status === "Maintenance").length;
  const att = d.mach.lines.filter((l) => l.slots.some((s) => s.worker)).filter((l) => page.sub !== "attendance" || l.name === page.section).map((l) => d.lineAttendance(l, page.date || today()));
  const absent = att.reduce((a, r) => a + r.absent, 0), late = att.reduce((a, r) => a + r.late, 0);
  const dev = d.prod.styles.filter((s) => s.status === "Development").length;
  const drafts = d.prod.styles.reduce((a, s) => a + s.versions.filter((v) => v.status === "Draft").length, 0);
  const empty = d.mach.lines.reduce((a, l) => a + l.slots.filter((s) => !s.machine).length, 0);
  const overdue = d.mach.machines.filter((m) => daysAgo(m.serviced) > 90).length;
  const l = page.sub === "line-balancing" ? page.line : null; // the "people for the target" screen has its own line
  const all = [
    { text: "Summarize this page", label: "Summarize this page" },
    { text: "Ops pending AI", label: `Ops pending AI ${pend}`, alert: pend > 0 },
    l ? { text: "Bottleneck station", label: `Bottleneck OP ${l.n} · ${l.makes}/${l.target}`, alert: l.have < l.need } : { text: "Bottleneck station", label: x ? `Bottleneck S${x.bottleneck.n} · ${fmt((x.max / x.takt) * 100, 0)}%` : "Bottleneck station", alert: !!x && x.max > x.takt * 1.1 },
    { text: "Balance efficiency", label: x ? `Balance ${fmt(x.bal, 1)}%` : "Balance efficiency" },
    { text: "Stations over takt", label: `Over takt ${x ? x.over.length : ""}`.trim(), alert: !!x && x.over.length > 0 },
    { text: "Machines under repair", label: `Under repair ${rep}`, alert: rep > 0 },
    { text: "Service overdue", label: `Service overdue ${overdue}`, alert: overdue > 0 },
    { text: "Inactive machines", label: `Inactive ${d.mach.machines.filter((m) => m.status === "Inactive").length}` },
    { text: "Motion codes", label: `Motion codes ${d.std.gsd.filter((c) => c.active).length}` },
    { text: "Highest SMV operations", label: "Highest SMV ops" },
    { text: "Studies older than 30 days", label: `Studies >30d ${d.std.lib.filter((r) => r.date && daysAgo(r.date) > 30).length}` },
    { text: "Styles in development", label: `In development ${dev}` },
    { text: "Versions to approve", label: `Versions to approve ${drafts}`, alert: drafts > 0 },
    { text: "Breakdowns", label: `Breakdowns ${d.prod.breakdowns.length}` },
    { text: "Empty stations", label: `Empty stations ${empty}` },
    { text: "Absent today", label: `Absent ${absent}`, alert: absent > 0 },
    { text: "Late today", label: `Late ${late}`, alert: late > 0 },
    { text: "Attendance today", label: "Attendance today" },
  ];
  const own = (PAGE_CHIPS[page.sub] || PAGE_CHIPS.home).filter((t) => !l || t === "Bottleneck station").map((t) => ({ ...all.find((c) => c.text === t), page: true }));
  const home = ["Ops pending AI", "Versions to approve", "Bottleneck station", "Machines under repair", "Motion codes", "Absent today"].map((t) => all.find((c) => c.text === t));
  const seen = new Set(own.map((c) => c.text));
  return { page, chips: [...own, ...home.filter((c) => !seen.has(c.text))] };
}

/* ---------------- main ---------------- */
export async function cePaAnswer(message, history = [], uiLang = "en") {
  const health = await healthDecline(message, langOf6(message) !== "en" ? langOf6(message) : { kh: "km", ch: "zh" }[uiLang] || uiLang);
  if (health) return health;
  // CE skills in six languages with Open → links (ce-skills.js); null → the answers below as before
  const sk = await import("./ce-skills").then((m) => m.ceSkillAnswer(message, history, uiLang)).catch(() => null);
  if (sk) return sk;
  const raw = String(message || "").trim();
  const t = raw.toLowerCase();
  const lang = langOf(raw) !== "en" ? langOf(raw) : uiLang === "kh" ? "km" : uiLang === "ch" ? "zh" : "en";
  const page = cePage();
  const d = await loadCe();
  const styleOnScreen = page.sub === "product-development" && d.prod.styles.find((s) => s.id === page.section);
  const bdOnScreen = page.sub === "operation-breakdown" && d.prod.breakdowns.find((b) => b.id === page.section);
  const named = d.prod.breakdowns.find((b) => t.includes(b.style.toLowerCase()));
  const lbPage = page.sub === "line-balancing" ? page : {};

  let exact = null;
  if (/what page|which page|this page|summari[sz]e|ទំព័រនេះ|这个页面/.test(t)) {
    const own = {
      home: () => [A.stdSummary(d), A.allBalances(d), A.inventory(d)].join("\n\n"), "standard-time-library": () => `${A.stdSummary(d)}\n\n${A.pendingAi(d)}`,
      "operation-video": () => `${A.stdSummary(d)}\n\n${A.topSmv(d)}`, "ai-motion": () => A.codeSet(d), "work-hours": () => A.topSmv(d),
      settings: () => A.master(d), "gsd-codes": () => A.codeSet(d),
      "product-development": () => (styleOnScreen ? `${A.styles(d).split("\n").find((l) => l.includes(styleOnScreen.fsn))}\n\n${A.drafts(d)}` : `${A.samFlow(d)}\n\n${A.drafts(d)}`),
      "operation-breakdown": () => (bdOnScreen ? A.breakdownOne(d, bdOnScreen) : A.breakdowns(d)), "line-balancing": () => `${A.balance(d, page)}\n\n${A.bottleneck(d, page)}`,
      "machine-layout": () => `${A.layout(d)}\n\n${A.attendance(d, page)}`, "assign-line": () => `${A.layout(d)}\n\n${A.empty(d)}`, attendance: () => A.attendance(d, page),
      "machine-inventory": () => `${A.inventory(d)}\n\n${A.repair(d)}`, "ai-standing": () => A.attendance(d, page), "ai-feeling": () => A.attendance(d, page),
    }[page.sub] || (() => A.stdSummary(d));
    exact = `📍 You are on **${page.page}**${page.section ? ` · ${page.section}` : ""}.\n\n${own()}`;
  } else if (/sam flow|quotation (sam|rev)|sales allocation|post.?costing|sam request|លំហូរ sam|sam 流程/i.test(t)) exact = A.samFlow(d);
  else if (/bottleneck|slowest station|over takt|above takt|កកស្ទះ|ស្ទះ|瓶颈/.test(t)) exact = A.bottleneck(d, named ? { section: named.id } : lbPage);
  else if (/balanc|efficien|takt|តុល្យភាព|ប្រសិទ្ធភាព|平衡|效率/.test(t)) exact = named ? A.balance(d, { section: named.id }) : page.sub === "line-balancing" ? A.balance(d, page) : A.allBalances(d);
  else if (/pending ai|not studied|no smv|without smv|need.*stud/.test(t)) exact = A.pendingAi(d);
  else if (/older than|stale|re-?study|old stud/.test(t)) exact = A.staleStudies(d);
  else if (/highest smv|longest|slowest op|heaviest op|top smv/.test(t)) exact = A.topSmv(d);
  else if (/gsd|tmu|motion code|code set/.test(t)) exact = A.codeSet(d);
  else if (/repair|maintenance|broken|ជួសជុល|ខូច|维修/.test(t)) exact = A.repair(d);
  else if (/overdue|service/.test(t)) exact = A.overdue(d);
  else if (/inactive/.test(t)) exact = A.inactive(d);
  else if (/absent|អវត្តមាន|缺勤/.test(t)) exact = A.attendance(d, page, "absent");
  else if (/\blate\b|យឺត|迟到/.test(t)) exact = A.attendance(d, page, "late");
  else if (/attendance|present|វត្តមាន|考勤/.test(t)) exact = A.attendance(d, page);
  else if (/empty station|free station|open station/.test(t)) exact = A.empty(d);
  else if (/approve|draft|version/.test(t)) exact = A.drafts(d);
  else if (/in development|sampling|style/.test(t)) exact = A.styles(d, /development/.test(t) ? "Development" : /sampling/.test(t) ? "Sampling" : /approved/.test(t) ? "Approved" : null);
  else if (/breakdown/.test(t)) exact = named ? A.breakdownOne(d, named) : bdOnScreen ? A.breakdownOne(d, bdOnScreen) : A.breakdowns(d);
  else if (/inventory|how many machines|machine count|machines/.test(t)) exact = A.inventory(d);
  else if (/layout|\blines?\b/.test(t)) exact = A.layout(d);
  else if (/master|taxonomy|catalog/.test(t)) exact = A.master(d);
  else if (/standard time|smv|library/.test(t)) exact = A.stdSummary(d);

  if (exact && lang === "en") return { text: exact, source: "records" };
  if (exact) return { text: localizeLabels(vocab(exact, lang), lang), source: "template" }; // our own words: no M4 job for what the records answer
  const gen = await generalReply(raw, lang, history);
  if (gen) return gen;
  const worded = await m4Words({ pa: "ce", page: { page: page.page, key: page.sub, month: null }, question: raw, facts: factsBlock(d, page), lang });
  if (worded) return { text: worded, source: "m4" };
  if (lang !== "en") return { text: BUSY_LINE[lang] || BUSY_LINE.en, source: "busy" };
  return { text: "The Yai Mac is busy right now. Try a chip, or ask about ops pending AI, SMV, motion codes, styles, breakdowns, the bottleneck, line balance, machines under repair or attendance.", source: "none" };
}
