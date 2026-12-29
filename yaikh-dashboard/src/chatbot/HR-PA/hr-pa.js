/* HR PA — the M4 method (mac.tl, Gamini 2026-12-17): data first, then the model words it.
 *
 * 1. Every answer starts from the new YHR package's own records (fake demo data, TEST FACTORY CO LTD): leave,
 *    attendance, Payroll (the same calc the Payroll page runs), visas, training, permits, incentives, resign payments,
 *    performance / gate tests, HR Calendar, TOS.
 * 2. A question the PA recognises is answered straight from those figures — instant and exact, so it always matches
 *    the page. Khmer and Chinese questions get the same figures, worded by the M4 (Gemma) in that language.
 * 3. Anything else goes to the M4 with a FACTS block built from the same records, focused on the page you are on
 *    (/api/m1/pa/query with facts + page → Yai Cloud ask → Gemma 4 12B / Apple on-device). No outside AI.
 */
import { loadMonth, buildLines, totalsOf, byDept, placeOf, API_RUNS, ymLabel } from "../../salary-bill/payroll-lines";
import { getPaPageContext } from "../page-context";
import { routeSkill, SKILL_HELP } from "./hr-skills";
import { isLawQuestion, lawListError } from "./legal-docs-skill";
import { openLink, localizeLabels, linksIn, missedReads, readsNote, answerLang } from "../pa-skill-kit";
import { m4Words, generalReply } from "../m4-gate";
import { healthDecline } from "./health-guard";
import { demoAnswer, demoChips, demoFacts, demoPeopleIn, usesFull, shortOnly, FULL_ASK } from "./demo-records";

// every read capped at 8 s: one slow API must never leave the PA on "Still thinking" (2026-12-22)
const get = (u) => { const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000); return fetch(u, { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(tm)); };
const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const usd0 = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
const dShort = (d) => (d ? `${Number(d.slice(8, 10))} ${ymLabel(d.slice(0, 7)).slice(0, 3)}` : "—");
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const list = (xs, n = 8) => xs.slice(0, n).join("\n") + (xs.length > n ? `\n• … and ${xs.length - n} more` : "");

/* ---------------- data (cached) ---------------- */
let light = null; let lightAt = 0;
async function loadLight() {
  if (light && Date.now() - lightAt < 60e3) return light;
  const today = ppToday(); const ym = today.slice(0, 7);
  const [wf, onLeave, pendLeave, visas, training, permits, resign, cal, perf] = await Promise.all([
    get("/api/workforce-master?status=active"),
    get(`/api/hr-leave?from=${today}&to=${today}&status=approved`),
    get(`/api/hr-leave?from=${addDays(today, -120)}&to=${addDays(today, 180)}&status=pending`),
    get("/api/hr-visas"), get("/api/hr-training"), get("/api/hr-permits"), get("/api/hr-resign-payments"),
    get("/api/hr-calendar"), get("/api/hr-perf-evals"),
  ]);
  light = { today, ym, people: wf?.items || [], onLeave: onLeave?.items || [], pendLeave: pendLeave?.items || [], visas, training, permits, resign, cal, perf };
  lightAt = Date.now();
  return light;
}

const payCache = new Map();
/** The month's payroll exactly as the Payroll page shows it (approved departments keep their frozen totals). */
async function loadPayroll(ym) {
  const hit = payCache.get(ym);
  if (hit && Date.now() - hit.at < 120e3) return hit.v;
  const [info, ctx] = await Promise.all([get(`${API_RUNS}?ym=${ym}`), loadMonth(ym)]);
  if (!info?.ok) throw new Error("payroll settings not available");
  const settings = info.settings;
  const periodsOf = (g) => (settings.schedule?.[g] === "twice" ? ["p1", "p2"] : ["m"]);
  const groups = {};
  for (const g of ["direct", "indirect"]) {
    groups[g] = {};
    for (const p of periodsOf(g)) {
      const lines = buildLines(ctx, g, p, settings);
      const rows = byDept(lines, ctx.depts).map((b) => {
        const run = info.runs?.find((r) => r.group === g && r.period === p && r.dept === b.dept);
        const status = run?.status || "draft";
        const live = totalsOf(b.lines);
        return { dept: b.dept, status, t: status === "draft" ? live : { ...live, ...run.totals } };
      });
      const all = rows.reduce((t, r) => { ["people", "gross", "total_ded", "advance", "net", "tos", "nssf_emp"].forEach((k) => { t[k] = r2((t[k] || 0) + Number(r.t[k] || 0)); }); return t; }, {});
      const pay = info.payments?.find((x) => x.group === g && x.period === p);
      groups[g][p] = { lines, rows, all, due: pay?.due, bill: pay?.bill_status || "draft" };
    }
  }
  const v = { ym, settings, groups, ctx };
  payCache.set(ym, { at: Date.now(), v });
  return v;
}

const incCache = new Map();
async function loadIncentive(ym) {
  if (incCache.has(ym)) return incCache.get(ym);
  const d = await get(`/api/hr-incentives?payroll=${ym}`);
  const v = d?.ok ? d.items || [] : [];
  incCache.set(ym, v);
  return v;
}

/* ---------------- understanding the question ---------------- */
const MONTH_EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_KM = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
function monthOf(t, today, fallback) {
  const ym = today.slice(0, 7);
  if (/last month|previous month|ខែមុន/.test(t)) { const d = new Date(`${ym}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); }
  if (/this month|ខែនេះ/.test(t)) return ym;
  let m = MONTH_EN.findIndex((x) => new RegExp(`\\b${x}`).test(t));
  if (m < 0) m = MONTH_KM.findIndex((x) => t.includes(x));
  if (m < 0) return fallback || ym;
  const yr = (t.match(/\b(20\d\d)\b/) || [])[1];
  let y = Number(yr || today.slice(0, 4));
  if (!yr && m + 1 > Number(today.slice(5, 7)) + 1) y -= 1; // "March" asked in December = the March just gone
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}
export const langOf = (s) => (/[ក-៿]/.test(s) ? "km" : /[一-鿿]/.test(s) ? "zh" : "en");

/* ---------------- answers ---------------- */
function leaveToday(d) {
  const xs = d.onLeave;
  if (!xs.length) return `🌴 Nobody is on approved leave today (${dShort(d.today)}).`;
  const by = {}; xs.forEach((x) => { by[x.type] = (by[x.type] || 0) + 1; });
  return `🌴 On leave today (${dShort(d.today)}): ${xs.length} ${xs.length === 1 ? "person" : "people"} · ${Object.entries(by).map(([k, n]) => `${n} ${k}`).join(", ")}\n\n` +
    list(xs.map((x) => `• ${x.name_en} · ${x.department}${x.line ? ` ${x.line}` : ""} · ${x.type} ${dShort(x.from)}–${dShort(x.to)}`));
}
function leavePending(d) {
  const xs = d.pendLeave.slice().sort((a, b) => a.from.localeCompare(b.from));
  const sup = xs.filter((x) => x.status === "pending_supervisor"); const hr = xs.filter((x) => x.status === "pending_hr");
  if (!xs.length) return "✅ No leave requests are waiting for approval.";
  return `📝 Leave waiting for approval: ${xs.length} · ${sup.length} with the supervisor, ${hr.length} with HR\n\n` +
    list(xs.map((x) => `• ${x.name_en} · ${x.department} · ${x.type} ${dShort(x.from)}–${dShort(x.to)} (${x.days} d) · ${x.status === "pending_hr" ? "HR" : "supervisor"}`)) +
    "\n\nApprove in YHR → Leave (inbox).";
}
async function payrollTotal(d, t, ym) {
  const P = await loadPayroll(ym);
  const want = /indirect|ប្រយោល/.test(t) ? ["indirect"] : /direct|ផ្ទាល់/.test(t) ? ["direct"] : ["direct", "indirect"];
  const out = [`💰 Payroll ${ymLabel(ym)} — from the Payroll page's own calc`];
  let grand = 0;
  for (const g of want) {
    const ps = P.groups[g]; const keys = Object.keys(ps);
    const last = ps[keys[keys.length - 1]];
    const net = keys.reduce((s, k) => s + ps[k].all.net, 0); grand += net;
    out.push(`\n${g === "direct" ? "Direct" : "Indirect"} · ${last.all.people} people · gross ${usd0(last.all.gross)} · total net ${usd(net)}`);
    keys.forEach((k) => {
      const x = ps[k]; const ap = x.rows.filter((r) => r.status === "approved").length;
      out.push(`• ${k === "p1" ? "1st payment" : k === "p2" ? "2nd payment" : "Monthly"} (due ${dShort(x.due)}): net ${usd(x.all.net)} · ${ap}/${x.rows.length} departments approved · bill ${x.bill}`);
    });
  }
  if (want.length > 1) out.push(`\nAll staff net: ${usd(grand)}`);
  return out.join("\n");
}
async function personPay(d, t, ym, person) {
  const P = await loadPayroll(ym);
  const find = (g, p) => P.groups[g]?.[p]?.lines.find((l) => l.employee_no === person.no);
  const p1 = find("direct", "p1"); const p2 = find("direct", "p2"); const m = find("indirect", "m");
  const fin = p2 || m;
  if (!fin) return `I found ${person.name_en} (${person.no}) but no ${ymLabel(ym)} payroll line — hired after the month, or not active.`;
  const take = r2((p1?.net || 0) + fin.net);
  return `🧾 ${person.name_en} · ${person.no} · ${person.section}${person.line ? ` ${person.line}` : ""} · ${p2 ? "Direct" : "Indirect"} · ${ymLabel(ym)}\n\n` +
    `• Gross ${usd(fin.gross)} (basic ${usd(fin.basic)}${fin.ot_pay ? `, OT ${usd(fin.ot_pay)}` : ""}${fin.allow_total ? `, allowances ${usd(fin.allow_total)}` : ""})\n` +
    `• Deductions ${usd(fin.total_ded)}${fin.tos ? ` (TOS ${usd(fin.tos)})` : ""}${fin.nssf_emp ? ` · NSSF ${usd(fin.nssf_emp)}` : ""}\n` +
    (p1 ? `• 1st payment (advance) ${usd(p1.net)} · 2nd payment ${usd(fin.net)}\n` : "") +
    `• Net pay for the month: **${usd(take)}**${p1 ? "" : ` (paid ${dShort(P.groups.indirect.m.due)})`}\n\nSame figures as Payroll and the person's Payslip.`;
}
async function tosTotal(d, ym) {
  const P = await loadPayroll(ym);
  const finals = [...(P.groups.direct.p2?.lines || P.groups.direct.m?.lines || []), ...(P.groups.indirect.m?.lines || P.groups.indirect.p2?.lines || [])];
  const payers = finals.filter((l) => Number(l.tos) > 0).sort((a, b) => b.tos - a.tos);
  const tos = r2(payers.reduce((s, l) => s + Number(l.tos), 0));
  const khr = Math.round(payers.reduce((s, l) => s + Number(l.tos_khr || 0), 0));
  return `🧮 TOS (tax on salary) ${ymLabel(ym)}: ${usd(tos)}${khr ? ` (KHR ${khr.toLocaleString("en-US")})` : ""} · ${payers.length} payers of ${finals.length} staff\n\nTop: ${payers.slice(0, 5).map((l) => `${l.name_en} ${usd(l.tos)}`).join(", ")}\n\nOne TOS bill for Direct + Indirect → Salary Bill → TOS.`;
}
function visasDue(d, ym) {
  const xs = (d.visas?.items || []).filter((f) => f.visa?.to);
  const end = xs.filter((f) => f.visa.to.startsWith(ym)).sort((a, b) => a.visa.to.localeCompare(b.visa.to));
  const soon = xs.filter((f) => f.visa.days_left >= 0 && f.visa.days_left <= 30 && !f.visa.to.startsWith(ym)).sort((a, b) => a.visa.days_left - b.visa.days_left);
  const subm = xs.filter((f) => f.visa.submit_by?.startsWith(ym) && f.visa.state !== "submitted");
  const permits = xs.filter((f) => f.permit?.this_year?.to?.startsWith(ym));
  return `🛂 Visas ending in ${ymLabel(ym)}: ${end.length}` + (end.length ? `\n${list(end.map((f) => `• ${f.name_en} (${f.nationality}) · ${f.visa.label} ends ${dShort(f.visa.to)} · ${f.visa.state}`))}` : "") +
    `\n\nRenewals to submit this month: ${subm.length}${subm.length ? ` — ${subm.map((f) => `${f.name_en} by ${dShort(f.visa.submit_by)}`).join(", ")}` : ""}` +
    (soon.length ? `\nEnding within 30 days: ${soon.map((f) => `${f.name_en} ${dShort(f.visa.to)}`).join(", ")}` : "") +
    (permits.length ? `\nWork permits ending this month: ${permits.length} (${permits.filter((f) => f.permit.next_year?.status).length} renewals applied)` : "") +
    `\n\nForeign staff in the HR Compliance Hub: ${d.visas?.headcount?.foreign || 0}.`;
}
const AUDIENCE = { chemical: ["Finishing", "Warehouse", "Maintenance", "QC"], machine_safety: ["Sewing", "Cutting", "Finishing", "Maintenance"] };
function trainingGaps(d, onlyExpired) {
  const T = d.training || {}; const today = d.today;
  const pass = new Map();
  (T.sessions || []).forEach((s) => s.status === "done" && (s.attendees || []).forEach((a) => {
    if (a.result !== "pass") return; const k = `${s.program}|${a.employee_no}`; const cur = pass.get(k);
    if (!cur || cur.date < s.date) pass.set(k, { date: s.date, expires: a.expires });
  }));
  const people = (T.people || []).filter((e) => !e.hire_date || e.hire_date <= today);
  const rows = (T.programs || []).filter((p) => p.mandatory).map((p) => {
    const st = { expired: [], missing: [], due: [] };
    people.filter((e) => !AUDIENCE[p.key] || AUDIENCE[p.key].includes(e.section || "")).forEach((e) => {
      const last = pass.get(`${p.key}|${e.no}`);
      if (!last) { if (e.hire_date && daysBetween(e.hire_date, today) <= 30) st.due.push(e); else st.missing.push(e); return; }
      if (!last.expires) return;
      const left = daysBetween(today, last.expires);
      if (left < 0) st.expired.push(e); else if (left <= 30) st.due.push(e);
    });
    return { p, ...st };
  });
  const exp = rows.filter((r) => r.expired.length).sort((a, b) => b.expired.length - a.expired.length);
  const head = `🎓 Mandatory trainings — ${exp.reduce((s, r) => s + r.expired.length, 0)} expired certificates in ${exp.length} programs`;
  const body = exp.length ? list(exp.map((r) => `• ${r.p.en}: ${r.expired.length} expired (${r.expired.slice(0, 3).map((e) => e.name_en).join(", ")}${r.expired.length > 3 ? " …" : ""})`)) : "• None expired.";
  if (onlyExpired) return `${head}\n\n${body}\n\nNot trained yet: ${rows.reduce((s, r) => s + r.missing.length, 0)} · due in 30 days: ${rows.reduce((s, r) => s + r.due.length, 0)}. Plan sessions in Training Record.`;
  return `${head}\n\n${body}\n\n${rows.filter((r) => r.missing.length).map((r) => `• ${r.p.en}: ${r.missing.length} not trained`).join("\n")}`;
}
function otPermits(d) {
  const P = d.permits || {}; const miss = (P.ot_today || []).filter((x) => !x.valid); const ok = (P.ot_today || []).filter((x) => x.valid);
  const c = P.counts || {};
  return `🛡️ OT permits today: ${miss.length ? `⚠️ ${miss.length} department${miss.length > 1 ? "s" : ""} without a valid OT permit — ${miss.map((x) => x.dept).join(", ")}` : "every department with OT is covered"}\n\n` +
    list(ok.map((x) => `• ${x.dept} · ${x.no} valid to ${dShort(x.to)}`)) +
    `\n\nAll permits: ${c.active || 0} active · ${c.expiring30 || 0} expiring in 30 days · ${c.expired || 0} expired · ${c.pending || 0} pending (Permit Management).`;
}
function resignPending(d) {
  const xs = d.resign?.items || [];
  const pend = xs.filter((x) => x.status === "pending"); const appr = xs.filter((x) => x.status === "approved");
  const sum = (a) => r2(a.reduce((s, x) => s + Number(x.total || 0), 0));
  return `🧾 Resign payments: ${pend.length} pending (${usd(sum(pend))}) · ${appr.length} approved, not paid (${usd(sum(appr))})\n\n` +
    list([...pend, ...appr].map((x) => `• ${x.name_en} · ${x.department}${x.line ? ` ${x.line}` : ""} · last day ${dShort(x.last_day)} · ${usd(x.total)} · ${x.status}`)) +
    "\n\nSalary Bill → Resign Payment.";
}
function fireDrill(d) {
  const ev = (d.cal?.events || []).filter((e) => e.type === "fire_drill").sort((a, b) => a.date.localeCompare(b.date));
  const next = ev.find((e) => e.date >= d.today); const last = [...ev].reverse().find((e) => e.date < d.today);
  const ses = (d.training?.sessions || []).find((s) => s.program === "fire_drill" && s.status === "planned" && s.date === next?.date);
  if (!next) return "🔥 No fire drill is on the HR Calendar yet.";
  return `🔥 Next fire drill: ${dShort(next.date)} ${next.date.slice(0, 4)} (in ${daysBetween(d.today, next.date)} days)${ses ? ` · ${ses.start}–${ses.end} · ${ses.place} · ${ses.trainer} · ${ses.attendees?.length || 0} invited` : ""}${last ? `\nLast one: ${dShort(last.date)} ${last.date.slice(0, 4)}.` : ""}`;
}
function gateTests(d, ym) {
  const xs = (d.perf?.items || []).filter((e) => e.type === "entry_skill_test" && (e.period === ym || String(e.review_date || "").startsWith(ym)));
  if (!xs.length) return `🧪 No gate skill tests recorded in ${ymLabel(ym)}.`;
  const pass = xs.filter((e) => e.result === "pass");
  const byTask = {}; xs.forEach((e) => { const k = e.task || "other"; byTask[k] = byTask[k] || { n: 0, p: 0 }; byTask[k].n++; if (e.result === "pass") byTask[k].p++; });
  return `🧪 Gate skill tests ${ymLabel(ym)}: ${xs.length} candidates · ${pass.length} passed (${Math.round((pass.length / xs.length) * 100)}%)\n\n` +
    Object.entries(byTask).map(([k, v]) => `• ${k}: ${v.p}/${v.n} passed`).join("\n") +
    `\n\nFailed: ${xs.filter((e) => e.result !== "pass").map((e) => e.name_en).join(", ") || "none"}.`;
}
async function incentive(d, t, ym) {
  const items = await loadIncentive(ym);
  const byNo = new Map(d.people.map((p) => [p.no, p]));
  const sec = /sewing\s*(section\s*)?a\b|section a/.test(t) ? "Section A" : /sewing\s*(section\s*)?b\b|section b/.test(t) ? "Section B" : /sewing\s*(section\s*)?c\b|section c/.test(t) ? "Section C" : null;
  const rows = items.map((x) => { const p = byNo.get(x.employee_no); const dept = p?.section || "Other"; return { ...x, p, dept, sub: p ? placeOf(p, dept, p.line).sub : "" }; });
  const pick = sec ? rows.filter((r) => r.dept === "Sewing" && r.sub === sec) : rows;
  const sum = (a, k) => r2(a.reduce((s, x) => s + Number(x[k] || 0), 0));
  const head = `🏆 Incentive released for ${ymLabel(ym)} payroll${sec ? ` · Sewing ${sec}` : ""}: ${usd(sum(pick, "incentive_usd"))} · ${pick.length} people`;
  const teams = {}; pick.forEach((r) => { const k = r.p?.line || r.dept; teams[k] = (teams[k] || 0) + Number(r.incentive_usd || 0); });
  return `${head}\n(line incentive ${usd(sum(pick, "line_usd"))} + special ${usd(sum(pick, "special_usd"))}; released + paid weeks, paid with the final payment)\n\n` +
    list(Object.entries(teams).sort((a, b) => b[1] - a[1]).map(([k, v]) => `• ${k}: ${usd(v)}`), 10);
}
const newJoiners30 = (d) => d.people.filter((p) => p.hire_date && daysBetween(p.hire_date, d.today) >= 0 && daysBetween(p.hire_date, d.today) <= 30);
function newJoiners(d) {
  const xs = newJoiners30(d).sort((a, b) => String(b.hire_date).localeCompare(String(a.hire_date)));
  if (!xs.length) return "🆕 No new joiners in the last 30 days.";
  return `🆕 New joiners (last 30 days): ${xs.length}\n\n` + list(xs.map((p) => `• ${p.name_en} · ${p.position || p.skill_grade || "Staff"} · ${p.section || ""}${p.line ? ` ${p.line}` : ""} · started ${dShort(p.hire_date)}`));
}
function attendanceToday(d, g) {
  const total = d.people.length, leave = d.onLeave.length, absent = (g?.absent || []).length, late = (g?.late || []).length;
  const present = Math.max(0, total - leave - absent);
  return `📋 Attendance today (${dShort(d.today)}): ${present} present of ${total} (${total ? Math.round((present / total) * 100) : 0}%) · ${leave} on leave · ${absent} absent · ${late} late\n\nOpen the Attendance Hub → Daily report for every scan.`;
}
function headcount(d) {
  const by = {}; d.people.forEach((p) => { by[p.section || "Other"] = (by[p.section || "Other"] || 0) + 1; });
  const newJ = d.people.filter((p) => p.hire_date && daysBetween(p.hire_date, d.today) >= 0 && daysBetween(p.hire_date, d.today) <= 30);
  return `👥 Headcount: ${d.people.length} active · ${d.visas?.headcount?.foreign || 0} foreign\n\n` +
    Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `• ${k}: ${n}`).join("\n") +
    `\n\nNew joiners (last 30 days): ${newJ.length}.`;
}

/* ---------------- gate: late / left early / gate passes (Attendance Hub, Gamini 12-17) ---------------- */
let gate = null; let gateAt = 0;
async function loadGate() {
  if (gate && Date.now() - gateAt < 60e3) return gate;
  const today = ppToday();
  const [hub, inbox] = await Promise.all([get(`/api/hr-attendance?hub=1&from=${today}&to=${today}`), get("/api/hr-gate-pass?inbox=1")]);
  gate = { today, late: hub?.late || [], early: hub?.early || [], absent: hub?.absent || [], passes: hub?.passes || [], toApprove: inbox?.items || [] };
  gateAt = Date.now();
  return gate;
}
function lateToday(g) {
  if (!g.late.length) return `⏰ Nobody came in late at the gate today (${dShort(g.today)}) so far.`;
  return `⏰ Late at the gate today (${dShort(g.today)}): ${g.late.length} · ${g.late.reduce((a, e) => a + e.late_min, 0)} min in all (CCTV gate camera)\n\n` +
    list(g.late.slice().sort((a, b) => b.late_min - a.late_min).map((e) => `• ${e.name} · ${e.dept}${e.line ? ` ${e.line}` : ""} · in ${e.in} (+${e.late_min} min)`));
}
function earlyToday(g) {
  if (!g.early.length) return `🚪 Nobody has left the gate early today (${dShort(g.today)}) so far.`;
  const nop = g.early.filter((e) => e.flag);
  return `🚪 Left the gate early today (${dShort(g.today)}): ${g.early.length} · ${nop.length} without a gate pass\n\n` +
    list(g.early.map((e) => `• ${e.name} · ${e.dept} · out ${e.out} (−${e.early_min} min) · ${e.pass_no || "NO PASS"}`)) +
    "\n\nPossible deduction hours are for HR to confirm in the Attendance Hub before payroll uses them.";
}
function passesToApprove(g) {
  if (!g.toApprove.length) return "✅ No gate passes are waiting for approval.";
  return `🎫 Gate passes waiting for approval: ${g.toApprove.length}\n\n` +
    list(g.toApprove.map((x) => `• ${x.name_en} · ${x.dept} · ${dShort(x.date)} out ${x.time_out}${x.returning ? ` → ${x.time_back}` : " (not returning)"} · waiting ${x.steps?.[x.step]?.name} (${x.steps?.[x.step]?.role})`));
}

/* ---------------- facts for the model ---------------- */
async function factsBlock(d, page, t) {
  const ym = page.month || monthOf(t, d.today, d.ym);
  const parts = [
    `TODAY: ${d.today} (Phnom Penh). COMPANY: TEST FACTORY CO LTD (demo, fake people). PAGE: ${page.page}${page.month ? ` · month ${page.month}` : ""}${page.group ? ` · ${page.group}` : ""}${page.period ? ` · ${page.period}` : ""}${page.section ? ` · ${page.section}` : ""}.`,
    page.summary ? `ON SCREEN: ${page.summary}` : "",
    headcount(d), leaveToday(d), leavePending(d), ...(await loadGate().then((g) => [lateToday(g), earlyToday(g), passesToApprove(g)]).catch(() => [])), visasDue(d, d.ym), trainingGaps(d, true), otPermits(d), resignPending(d), fireDrill(d), gateTests(d, d.ym),
  ];
  if (/pay|salary|wage|net|gross|tos|tax|បៀវត្ស|ប្រាក់ខែ/.test(t) || ["payroll", "payroll-bill", "tax-on-salary", "my-payslip"].includes(page.key)) {
    try { parts.push(await payrollTotal(d, "", ym)); } catch (e) { /* payroll not loadable: the model gets the rest */ }
  }
  return parts.filter(Boolean).join("\n\n").slice(0, 9000);
}

/* ---------------- chips ---------------- */
const PAGE_CHIPS = {
  payroll: ["Summarize this page", "Payroll this month", "Payroll batch status", "TOS this month"],
  "payroll-bill": ["Summarize this page", "Payroll bill this month", "Payroll this month"],
  "tax-on-salary": ["Summarize this page", "TOS last month", "TOS this month"],
  "weekly-incentive": ["Incentive released for Sewing A", "Incentive released this month"],
  "resign-payment": ["Resign payments pending"],
  "permit-management": ["Any OT permit missing?", "Permits expiring"],
  "hr-compliance-hub": ["Compliance deadlines due soon", "Visas expiring this month", "Passports expiring", "Work permits not applied", "Foreign staff quota", "Passport batches", "How many legal documents"],
  "hr-training": ["Mandatory trainings expired", "Training gaps in Sewing", "Next fire drill"], training: ["Mandatory trainings expired", "Next fire drill"],
  "hr-calendar": ["Upcoming holidays", "Next fire drill"], "hr-leave": ["My leave balance", "On leave today", "Pending leave approvals"],
  "hr-leave-management": ["Leave this month", "Pending leave approvals", "On leave today"],
  "attendance-hub": ["Who is absent today", "Late today", "Missed scans to review", "Gate passes to approve"], "my-attendance": ["My attendance", "Late today"],
  "hr-perf-eval": ["Evaluations due", "Gate test results this month"], "hr-ot-management": ["OT requests waiting for approval", "OT this week by department", "Any OT permit missing?"],
  onboarding: ["Headcount by department", "Contracts ending this month", "Resignations this month"], recruitment: ["Recruitment status", "Interviews this week"],
  "hr-idcards": ["ID cards to print"], nssf: ["NSSF status"], "benefit-profile": ["Benefits by contract type", "Benefits for an Intern"],
  "hr-reports": ["Turnover last 12 months"], "hr-settings": ["Pay grades", "Skill grades", "Job titles", "Shifts and departments", "Face machines and cameras"], canteen: ["Canteen meals today"], "speak-up": ["Speak Up cases"], "my-team": ["My team"], "my-payslip": ["My payslip"],
  "my-resignation": ["My resignation status"],
  "org-chart-master": ["Headcount", "Late today", "Mandatory trainings expired", "New joiners", "Attendance today"],
};
const GOV_CHIPS = { fwcms: ["FWCMS due dates"], lacms: ["LACMS due dates"], nssf: ["NSSF status"] };
/** Live chips: the page's own first, then the HR home set with today's counts (mac.tl style "Not signed in 130"). */
export async function hrPaChips() {
  const page = getPaPageContext();
  if (!usesFull(page)) return demoChips(page); // a short demo screen, or "Quick demo" chosen on the YHR home
  const [d, g, rq] = await Promise.all([loadLight().catch(() => null), loadGate().catch(() => null), get("/api/hr-resign-requests")]);
  const n = (x) => (d ? ` ${x}` : "");
  const ng = (x) => (g ? ` ${x}` : "");
  const missingOt = d ? (d.permits?.ot_today || []).filter((x) => !x.valid).length : 0;
  const visaSoon = d ? (d.visas?.items || []).filter((f) => f.visa?.days_left >= 0 && f.visa.days_left <= 30).length : 0;
  const resignPay = d ? (d.resign?.items || []).filter((x) => ["pending", "approved"].includes(x.status)).length : 0;
  const resignWait = (rq?.items || []).filter((x) => ["pending_supervisor", "pending_hr"].includes(x.status)).length;
  const mon = d ? ymLabel(d.ym).slice(0, 3) : "";
  const f0 = typeof window !== "undefined" ? window.__yaiPaFeed?.hr?.v : null; const f = f0 && !f0.offline ? f0 : null; // not read = no number, never a false 0
  const home = [
    { text: "HR tasks to approve", label: `To approve${f ? ` ${f.approvals_count}` : ""}`, alert: f?.approvals_count > 0 },
    { text: "HR tasks", label: `Tasks${f ? ` ${f.tasks_count}` : ""}` },
    { text: "Headcount", label: `Headcount${n(d?.people.length)}` },
    { text: "On leave today", label: `On leave${n(d?.onLeave.length)}` },
    { text: "Pending leave approvals", label: `Leave to approve${n(d?.pendLeave.length)}`, alert: d?.pendLeave.length > 0 },
    { text: "Late today", label: `Late today${ng(g?.late.length)}`, alert: g?.late.length > 0 },
    { text: "Left early today", label: `Left early${ng(g?.early.length)}`, alert: (g?.early || []).some((e) => e.flag) },
    { text: "Who is absent today", label: `Absent${ng(g?.absent.length)}` },
    { text: "Gate passes to approve", label: `Gate pass to approve${ng(g?.toApprove.length)}`, alert: g?.toApprove.length > 0 },
    { text: "Visas expiring this month", label: `Visas ≤30d${n(visaSoon)}`, alert: visaSoon > 0 },
    { text: "Work permits not applied", label: `Work permits${n((d?.visas?.items || []).filter((x) => !x.permit?.next_year).length)}` },
    { text: "Passports expiring", label: "Passports" },
    { text: "Foreign staff quota", label: "Foreign quota" },
    { text: "Compliance deadlines due soon", label: "Compliance deadlines" },
    { text: "Mandatory trainings expired", label: "Training gaps" },
    { text: "Any OT permit missing?", label: `OT permit missing${n(missingOt)}`, alert: missingOt > 0 },
    { text: "Resignations waiting for approval", label: `Resign pending${rq ? ` ${resignWait}` : ""}`, alert: resignWait > 0 },
    { text: "Contracts ending this month", label: "Contracts ending" },
    { text: "OT this week by department", label: "OT this week" },
    { text: "Payroll this month", label: `Payroll ${mon}` },
    { text: "Resign payments pending", label: `Resign payment due${n(resignPay)}`, alert: resignPay > 0 },
    { text: "Payroll bill this month", label: "Payroll Bill" },
    { text: "TOS this month", label: "TOS" },
    { text: "Recruitment status", label: "Recruitment" },
    { text: "Interviews this week", label: "Interviews" },
    { text: "Onboarding status", label: "Onboarding" },
    { text: "OT requests waiting for approval", label: "OT to approve" },
    { text: "Missed scans to review", label: "Missed scans" },
    { text: "ID cards to print", label: "ID cards" },
    { text: "NSSF status", label: "NSSF" },
    { text: "Permits expiring", label: "Permits" },
    { text: "Pay grades", label: "Pay grades" },
    { text: "Skill grades", label: "Skill grades" },
    { text: "Job titles", label: "Job titles" },
    { text: "Face machines and cameras", label: "Face machines" },
    { text: "Leave rules", label: "Leave rules" },
    { text: "Evaluations due", label: "Evaluations due" },
    { text: "Benefits by contract type", label: "Benefits" },
    { text: "Next fire drill", label: "Fire drill" },
    { text: "New joiners", label: `New joiners${n(d ? newJoiners30(d).length : "")}` },
    { text: "Attendance today", label: "Attendance" },
  ];
  const portal = page.key === "gov-agent" ? (page.path.split("/").pop() || "") : "";
  const own = (GOV_CHIPS[portal] || PAGE_CHIPS[page.key] || []).map((text) => ({ ...(home.find((c) => c.text === text) || { text, label: text }), page: true }));
  const seen = new Set(own.map((c) => c.text));
  return { page, chips: [...own, ...home.filter((c) => !seen.has(c.text))] };
}

/* ---------------- main ---------------- */
/* HR words → Khmer, applied to the records before a Khmer question goes to the M4. Longest first. */
const KM_HR = {
  "maternity leave": "ច្បាប់លំហែមាតុភាព", maternity: "លំហែមាតុភាព", "annual leave": "ច្បាប់ប្រចាំឆ្នាំ", annual: "ប្រចាំឆ្នាំ",
  "sick leave": "ច្បាប់ឈឺ", sick: "ឈឺ", "special leave": "ច្បាប់ពិសេស", special: "ពិសេស", unpaid: "គ្មានប្រាក់ឈ្នួល",
  supervisor: "អ្នកគ្រប់គ្រងផ្នែក", pending: "កំពុងរង់ចាំ", approved: "បានអនុម័ត",
};

/* Deep link per hr-pa.js answer (the skills in hr-skills.js carry their own). */
const LINK = {
  pay: ["/payroll", "Payroll"], tos: ["/tax-on-salary", "TOS"], inc: ["/weekly-incentive", "Incentive"], gate: ["/attendance-hub?view=gp", "Gate passes"],
  late: ["/attendance-hub", "Attendance Hub"], leave: ["/hr-leave-management", "Leave Management"], visa: ["/hr-compliance-hub?part=expiry&view=staff", "HR Compliance Hub · Foreign staff"],
  drill: ["/hr-calendar", "HR Calendar"], train: ["/hr-training", "Training Record"], otp: ["/permit-management", "Permit Management"],
  rpay: ["/resign-payment", "Resign Payment"], gtest: ["/hr-perf-eval", "Performance Evaluation"], head: ["/onboarding", "Employee Information"],
};
const linkOf = (k) => (LINK[k] ? openLink(LINK[k][0], LINK[k][1]) : "");
const stripLink = (x) => String(x || "").replace(/\n*\[Open → [^\]]*\]\([^)]*\)/g, "").trim();
/* The guard (same rule as the CSR PA): keep the M4's wording only when it says every headline figure and adds no figure
   of its own. Dates, times, line numbers and staff codes are not figures. Khmer digits count as digits. */
const KM_DIG = "០១២៣៤៥៦៧៨៩";
const MON = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";
const figs = (x) => (String(x).replace(/[០-៩]/g, (d) => String(KM_DIG.indexOf(d)))
  .replace(/\[[^\]]*\]\([^)]*\)/g, " ").replace(/EMP-\d+-\d+|[A-Z]{2,5}-\d{4}-[\w-]+/g, " ").replace(/\d{1,2}:\d{2}/g, " ")
  .replace(/20\d\d-\d\d(-\d\d)?/g, " ").replace(new RegExp(`\\b\\d{1,2} (${MON})[a-z]*( 20\\d\\d)?|(${MON})[a-z]* 20\\d\\d|\\b20\\d\\d\\b`, "g"), " ")
  .replace(/(line|ខ្សែ|号线|dây chuyền|linya|barisan)[- ]?\d+|\d+ ?(月|ខែ)|tháng \d+|\d+日/gi, " ")
  .match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]+$/, "").replace(/,/g, "").replace(/\.0+$/, ""));
const numbersOk = (answer, exact, facts) => { const bold = (stripLink(exact).match(/\*\*([^*]+)\*\*/) || [])[1]; const head = bold ? figs(bold) : figs(stripLink(exact).split("\n")[0]).slice(0, 2); const known = new Set(figs(facts)); const said = figs(answer); return head.every((n) => said.includes(n)) && said.every((n) => known.has(n) || Number(n) <= 1); };
/* Our own translated template (any language the M4 can't word in time): a headline in that language with the record's
   figure, then the details with their labels translated. Khmer always takes this path (the M4's Khmer model is slow). */
const HEADS = [
  [/^⏰ Late/, ["បុគ្គលិកមកយឺត", "迟到人数", "Số người đi muộn", "Mga nahuli", "Pekerja lewat"]],
  [/^❌ Absent/, ["បុគ្គលិកអវត្តមាន", "缺勤人数", "Số người vắng mặt", "Mga liban", "Pekerja tidak hadir"]],
  [/^🚪 Left early/, ["បុគ្គលិកចេញមុនម៉ោង", "早退人数", "Số người về sớm", "Mga umalis nang maaga", "Pekerja balik awal"]],
  [/On leave today/, ["បុគ្គលិកកំពុងឈប់សម្រាកថ្ងៃនេះ", "今天请假人数", "Số người nghỉ phép hôm nay", "Naka-leave ngayon", "Pekerja bercuti hari ini"]],
  [/Leave waiting for approval/, ["ច្បាប់ឈប់សម្រាករង់ចាំការអនុម័ត", "待审批请假", "Đơn nghỉ phép chờ duyệt", "Leave na naghihintay ng pag-apruba", "Cuti menunggu kelulusan"]],
  [/Headcount/, ["ចំនួនបុគ្គលិកសកម្ម", "在职人数", "Số nhân viên đang làm", "Bilang ng aktibong empleyado", "Bilangan pekerja aktif"]],
  [/New joiners/, ["បុគ្គលិកថ្មី (៣០ ថ្ងៃ)", "新员工（30天）", "Nhân viên mới (30 ngày)", "Mga bagong empleyado (30 araw)", "Pekerja baru (30 hari)"]],
  [/Contracts Ending/, ["កិច្ចសន្យាផុតកំណត់ក្នុងខែនេះ", "本月到期合同", "Hợp đồng hết hạn tháng này", "Mga kontratang matatapos ngayong buwan", "Kontrak tamat bulan ini"]],
  [/Contracts/, ["កិច្ចសន្យា", "合同", "Hợp đồng", "Mga kontrata", "Kontrak"]],
  [/Evaluations due/, ["ការវាយតម្លៃហួសកំណត់", "逾期评估", "Đánh giá quá hạn", "Mga atrasadong ebalwasyon", "Penilaian tertunggak"]],
  [/Performance Evaluation/, ["ការវាយតម្លៃការងារ", "绩效评估", "Đánh giá hiệu suất", "Ebalwasyon ng pagganap", "Penilaian prestasi"]],
  [/Overtime/, ["ម៉ោងបន្ថែមសប្តាហ៍នេះ", "本周加班", "Tăng ca tuần này", "Overtime ngayong linggo", "Kerja lebih masa minggu ini"]],
  [/Payroll Management/, ["ការគ្រប់គ្រងបៀវត្សរ៍", "工资管理", "Quản lý bảng lương", "Pamamahala ng payroll", "Pengurusan gaji"]],
  [/Payroll Bill/, ["វិក្កយបត្របៀវត្សរ៍", "工资单", "Hóa đơn lương", "Payroll bill", "Bil gaji"]],
  [/Payroll/, ["បៀវត្សរ៍ខែនេះ", "本月工资", "Bảng lương tháng này", "Payroll ngayong buwan", "Gaji bulan ini"]],
  [/TOS/, ["ពន្ធលើប្រាក់បៀវត្សរ៍", "工资税", "Thuế tiền lương", "Buwis sa sahod", "Cukai gaji"]],
  [/Incentive/, ["ប្រាក់លើកទឹកចិត្ត", "奖金", "Tiền thưởng", "Insentibo", "Insentif"]],
  [/Resign payments/, ["ប្រាក់សំណងលាលែង", "离职结算", "Thanh toán nghỉ việc", "Bayad sa pagbibitiw", "Bayaran peletakan jawatan"]],
  [/Resignations/, ["ការលាលែងពីការងារ", "离职", "Nghỉ việc", "Mga pagbibitiw", "Peletakan jawatan"]],
  [/Visas/, ["ទិដ្ឋាការផុតកំណត់", "到期签证", "Thị thực hết hạn", "Mga visa na mapapaso", "Visa tamat"]],
  [/OT permits/, ["លិខិតអនុញ្ញាតម៉ោងបន្ថែម", "加班许可", "Giấy phép tăng ca", "Permit sa overtime", "Permit kerja lebih masa"]],
  [/Permit Management/, ["លិខិតអនុញ្ញាត", "许可证", "Giấy phép", "Mga permit", "Permit"]],
  [/Gate passes/, ["លិខិតអនុញ្ញាតចេញរង់ចាំការអនុម័ត", "待审批出门条", "Giấy ra cổng chờ duyệt", "Gate pass na naghihintay", "Pas pintu menunggu kelulusan"]],
  [/Training|trainings/, ["វគ្គបណ្តុះបណ្តាល", "培训", "Đào tạo", "Pagsasanay", "Latihan"]],
  [/fire drill/i, ["សមយុទ្ធពន្លត់អគ្គិភ័យបន្ទាប់", "下次消防演习", "Diễn tập PCCC tiếp theo", "Susunod na fire drill", "Latihan kebakaran seterusnya"]],
  [/Recruitment/, ["ការជ្រើសរើសបុគ្គលិក", "招聘", "Tuyển dụng", "Recruitment", "Pengambilan"]],
  [/ID cards/, ["កាតបុគ្គលិក", "工牌", "Thẻ nhân viên", "Mga ID card", "Kad pekerja"]],
  [/NSSF/, ["ប.ស.ស", "NSSF 社保", "NSSF", "NSSF", "NSSF"]],
  [/leave 20\d\d/, ["សមតុល្យច្បាប់ឈប់សម្រាក", "假期余额", "Số ngày phép còn lại", "Natitirang leave", "Baki cuti"]],
  [/Attendance|attendance/, ["វត្តមាន", "考勤", "Chấm công", "Pagdalo", "Kehadiran"]],
];
const HL = ["km", "zh", "vi", "tl", "ms"];
const DETAILS = { km: "ព័ត៌មានលម្អិតពីកំណត់ត្រា៖", zh: "记录明细：", vi: "Chi tiết từ hồ sơ:", tl: "Mga detalye mula sa talaan:", ms: "Butiran daripada rekod:" };
const FROM_REC = { km: "តួលេខពីកំណត់ត្រា HR", zh: "HR 记录数据", vi: "Số liệu từ hồ sơ HR", tl: "Mga numero mula sa talaan ng HR", ms: "Angka daripada rekod HR" };
function locNow(exact, lang) {
  const plain = stripLink(exact); const first = plain.split("\n")[0];
  const li = HL.indexOf(lang); const hit = li >= 0 && HEADS.find(([re]) => re.test(first));
  const big = (plain.match(/\*\*([^*]+)\*\*/) || [])[1] || (first.match(/: ([^·]+)/) || [])[1] || "";
  const head = hit ? `**${hit[1][li]}${big.trim() ? `: ${localizeLabels(big.trim(), lang)}` : ""}**` : `**${FROM_REC[lang] || "HR records"}**`;
  const body = lang === "km" ? Object.entries(KM_HR).reduce((a, [en, km]) => a.replace(new RegExp(`\\b${en}\\b`, "gi"), km), exact) : exact;
  return `${head}\n\n${DETAILS[lang] || ""}\n${localizeLabels(body, lang)}`;
}

/* Never a dead end: what the HR PA can answer, in the asker's language (English uses SKILL_HELP). */
const NO_MATCH = {
  km: "🤖 ខ្ញុំរកកំណត់ត្រា HR ដែលត្រូវនឹងសំណួរនេះមិនឃើញទេ។ អ្នកអាចសួរអំពី៖ វត្តមាន និងការមកយឺត ច្បាប់ឈប់សម្រាក ម៉ោងបន្ថែម កិច្ចសន្យា បៀវត្សរ៍ ការជ្រើសរើស ទិដ្ឋាការ ការបណ្តុះបណ្តាល និងកិច្ចការក្រសួង។ ឧទាហរណ៍៖ «ថ្ងៃនេះអ្នកណាមកយឺតនៅខ្សែ 3?»",
  zh: "🤖 没有找到与这个问题对应的人事记录。您可以问：考勤和迟到、请假、加班、合同、工资、招聘、签证、培训和部委事务。例如：“今天3号线谁迟到？”",
  vi: "🤖 Tôi chưa tìm thấy hồ sơ nhân sự khớp với câu hỏi này. Bạn có thể hỏi về: chấm công và đi muộn, nghỉ phép, tăng ca, hợp đồng, lương, tuyển dụng, thị thực, đào tạo và thủ tục với Bộ. Ví dụ: \"hôm nay ai đi muộn ở dây chuyền 3?\"",
  tl: "🤖 Wala akong nakitang talaan ng HR na tugma sa tanong na ito. Maaari kang magtanong tungkol sa: pagdalo at pagkahuli, leave, overtime, kontrata, sahod, recruitment, visa, pagsasanay at mga gawain sa ministri. Halimbawa: \"sino ang huli ngayon sa linya 3?\"",
  ms: "🤖 Saya tidak menemui rekod HR yang sepadan dengan soalan ini. Anda boleh bertanya tentang: kehadiran dan lewat, cuti, kerja lebih masa, kontrak, gaji, pengambilan, visa, latihan dan urusan kementerian. Contoh: \"siapa lewat hari ini di barisan 3?\"",
};

const SLOW = {
  en: "The HR records are answering slowly right now. Please ask again in a moment.", km: "កំណត់ត្រា HR ឆ្លើយតបយឺតនៅពេលនេះ។ សូមសួរម្តងទៀតបន្តិចក្រោយ។", zh: "人事记录现在响应较慢，请稍后再问一次。",
  vi: "Hồ sơ nhân sự đang phản hồi chậm. Vui lòng hỏi lại sau giây lát.", tl: "Mabagal ang HR records ngayon. Pakiulit ang tanong maya-maya.", ms: "Rekod HR lambat memberi respons sekarang. Sila tanya semula sebentar lagi.",
};

export async function hrPaAnswer(message, history = [], uiLang = "en", opts = {}) {
  const before = missedReads();
  const lang = answerLang(message, uiLang); const r = await hrAnswer(message, history, uiLang, opts);
  return readsNote(r?.text ? { ...r, text: linksIn(r.text, lang) } : r, before, lang);
}
async function hrAnswer(message, history = [], uiLang = "en", opts = {}) { // opts: see ../records-first.js
  const raw = String(message || "").trim();
  const t = raw.toLowerCase();
  // The question's own language wins (EN · KM · ZH · VI · TL · MS); otherwise the PA's language switch (kh / ch).
  const lang = answerLang(message, uiLang);
  const health = await healthDecline(raw, lang); // every role; a person's health is never answered here
  if (health) return health;
  const page = getPaPageContext();
  // The PA says what the screens in use say (2026-12-29): the full pages' records, or the short demo screens' own when those are chosen.
  const full = usesFull(page);
  if (full && !opts.again) { // "Vanna profile": the full pages know people by their full name
    const who = demoPeopleIn(raw);
    if (who.length === 1 && !t.includes(who[0].name.toLowerCase()) && !t.includes(who[0].id.toLowerCase()) && !(who[0].kh && raw.includes(who[0].kh))) return hrAnswer(`${raw} (${who[0].name})`, history, lang, { ...opts, again: true });
  }
  const own = full && !opts.again ? await demoAnswer(raw, { lang, page }).catch(() => null) : null;
  if (own?.person) return hrAnswer(`${own.person} profile`, history, lang, { ...opts, again: true });
  if (own?.first) return { text: `${own.text}${own.link}`, source: "records" };
  if (!full || shortOnly(raw)) {
    const a = own || await demoAnswer(raw, { lang, page });
    if (a && !a.keep) return { text: `${a.text}${a.link}`, source: "records" };
    if (!a && !full) {
      if (opts.skillOnly) return null;
      const gen0 = await generalReply(raw, lang, history);
      if (gen0) return gen0;
      const said = await m4Words({ pa: "hr", page: { page: page.page, key: page.key, month: null }, question: raw, facts: demoFacts(), lang });
      const empty = /not (contain|include|available|provide)|no information|does not have/i.test(said || ""); // "the facts do not say" helps nobody: show the figures
      if (said && !empty) return { text: said, source: "m4" };
      const figs0 = await demoAnswer(raw, { lang, page, plain: true });
      if (figs0?.text && !figs0.keep) return { text: `${figs0.text}${figs0.link}`, source: "records" };
      if (said) return { text: said, source: "m4" };
      return { text: NO_MATCH[lang] || `🤖 I could not match that to an HR record yet. Try a chip below, or ask e.g. "who is late today", "Sok Chanthea's leave balance", "payroll this month".`, source: "help" };
    }
  }
  const d = await loadLight();
  const ym = monthOf(t, d.today, page.month);
  let person = d.people.find((p) => p.name_en && t.includes(p.name_en.toLowerCase())) || (/[ក-៿]/.test(raw) ? d.people.find((p) => p.name_kh && raw.includes(p.name_kh)) : null);

  let exact = null; let link = "";
  // 1. The skill layer: every YHR / Salary Bill function, with filters (department, line, contract type, month, person).
  // A slow read says so. It never falls through to an answer about something else (2026-12-24).
  const sk = await Promise.race([routeSkill(raw, { page, lang }).catch(() => null), new Promise((r) => setTimeout(() => r({ slow: true }), 18000))]);
  if (sk?.slow) return { text: `⏳ ${SLOW[lang] || SLOW.en}`, source: "busy" };
  // Law answers are ready in the asker's language and never go to the M4, so no law can come from the model's memory.
  if (sk?.final) return { text: `${sk.text}${sk.link || ""}`, source: "records" };
  if (!sk && isLawQuestion(raw)) return { text: `📜 ${lawListError(raw)}`, source: "records" };
  if (sk?.defer && sk.person) { person = sk.person; exact = await personPay(d, t, ym, person); link = openLink(`/my-payslip?emp=${person.no}&m=${ym}`, `${person.name_en}'s payslip`); }
  else if (sk?.text) { exact = sk.text; link = sk.link || ""; }
  // 2. The original exact answers (payroll calc, TOS, incentive, gate, leave, visas, training, permits, fire drill…).
  if (!exact && /what page|which page|this page|summari[sz]e|ទំព័រនេះ|这个页面/.test(t)) {
    const pm = page.month || d.ym;
    const ofPage = {
      "hr-compliance-hub": () => visasDue(d, pm), "hr-leave": () => `${leaveToday(d)}\n\n${leavePending(d)}`, "hr-training": () => trainingGaps(d, true),
      training: () => trainingGaps(d, true), "permit-management": () => otPermits(d), "resign-payment": () => resignPending(d), "hr-perf-eval": () => gateTests(d, pm),
      "hr-calendar": () => fireDrill(d), payroll: () => payrollTotal(d, "", pm), "payroll-bill": () => payrollTotal(d, "", pm), "tax-on-salary": () => tosTotal(d, pm),
      "weekly-incentive": () => incentive(d, "", pm),
    }[page.key];
    const own = page.summary ? (ofPage && !/payroll/.test(page.key) ? `${page.summary}\n\n${await ofPage()}` : page.summary) : ofPage ? await ofPage() : `${headcount(d)}\n\n${leaveToday(d)}\n\n${leavePending(d)}`;
    exact = `📍 You are on **${page.page}**${page.month ? ` · ${ymLabel(page.month)}` : ""}${page.group ? ` · ${page.group}` : ""}${page.period ? ` · ${page.period}` : ""}${page.section ? ` · ${page.section}` : ""}.\n\n${own}`;
  } else if (!exact) {
    const pick = async () => {
      if (person && /net|pay|salary|wage|payslip|ប្រាក់|បៀវត្ស|工资|lương|sahod|gaji/.test(t)) return ["pay", await personPay(d, t, ym, person)];
      if (/\btos\b|tax on salary|ពន្ធ|个税/.test(t)) return ["tos", await tosTotal(d, ym)];
      if (/incentive|ប្រាក់លើកទឹកចិត្ត|奖金|thưởng|insentif/.test(t)) return ["inc", await incentive(d, t, ym)];
      if (/gate ?pass|លិខិតអនុញ្ញាតចេញ|出门条/.test(t)) return ["gate", passesToApprove(await loadGate())];
      if (/late today|late at the gate|came in late|who is late|មកយឺត|迟到|đi muộn|huli|lewat/.test(t)) return ["late", lateToday(await loadGate())];
      if (/left early|leave early|left the gate|ចេញមុន|早退|về sớm/.test(t)) return ["late", earlyToday(await loadGate())];
      if (/(pending|approv|waiting|to approve).*leave|leave.*(pending|approv|waiting)|រង់ចាំ.*ច្បាប់|待批.*假|假.*待批/.test(t)) return ["leave", leavePending(d)];
      if (/absent|អវត្តមាន|缺勤|vắng|liban|tidak hadir/.test(t)) return ["late", attendanceToday(d, await loadGate().catch(() => null))]; // never "on leave" for an absence question
      if (/on leave|leave today|ឈប់សម្រាក|សុំច្បាប់|请假|nghỉ phép|naka-leave|bercuti|cuti hari ini/.test(t)) return ["leave", leaveToday(d)];
      if (/payroll|salary total|wage bill|ប្រាក់បៀវត្ស|បៀវត្សរ៍|工资总|bảng lương|sahod|gaji/.test(t)) return ["pay", await payrollTotal(d, t, ym)];
      if (/visa|work permit|passport|ទិដ្ឋាការ|签证|thị thực/.test(t)) return ["visa", visasDue(d, ym)];
      if (/fire drill|drill|សមយុទ្ធ|消防/.test(t)) return ["drill", fireDrill(d)];
      if (/training|trainings|certificate|បណ្តុះបណ្តាល|培训|đào tạo|latihan|pagsasanay/.test(t)) return ["train", trainingGaps(d, true)];
      if (/\bot\b|overtime|permit|ម៉ោងបន្ថែម|加班/.test(t)) return ["otp", otPermits(d)];
      if (/resign|final pay|លាលែង|离职/.test(t)) return ["rpay", resignPending(d)];
      if (/gate|skill test|តេស្តជំនាញ|技能测试/.test(t)) return ["gtest", gateTests(d, ym)];
      if (/new joiner|new hire|newly joined|who joined|joined this (month|week)|បុគ្គលិកថ្មី|新员工|nhân viên mới|bagong empleyado|pekerja baru/.test(t)) return ["head", newJoiners(d)];
      if (/headcount|how many (staff|people|workers|employees)|ចំនួនបុគ្គលិក|បុគ្គលិកសរុប|បុគ្គលិក(ទាំងអស់)?ប៉ុន្មាន|人数|多少员工|员工总数|bao nhiêu nhân viên|ilan ang empleyado|berapa pekerja/.test(t)) return ["head", headcount(d)];
      return [null, null];
    };
    const [k, x] = await pick();
    exact = x; link = linkOf(k);
  }

  if (!exact && own?.text) { // understood here, not by the full pages' reader: same people → this answer; figures → the full page's own question
    const ask = FULL_ASK[own.card];
    if (ask) return hrAnswer(ask, history, lang, { ...opts, again: true });
    return { text: `${own.text}${own.link}`, source: "records" };
  }
  if (!exact && opts.skillOnly) return null;
  if (exact && lang === "en") return { text: `${exact}${link}`, source: "records" };
  // Another language: our own translated template, at once. Nothing the records answer goes to the M4 (m4-gate.js).
  if (exact) return { text: `${locNow(exact, lang)}${link}`, source: "template" };
  const gen = await generalReply(raw, lang, history);
  if (gen) return gen;
  // An HR question without a ready answer: FACTS → the M4 words it (only the M4, never an outside AI).
  // Khmer: put the HR words into Khmer before the M4 sees them, so none stay half-English ("មaternity").
  const kmWords = (x) => (lang === "km" ? Object.entries(KM_HR).reduce((a, [en, km]) => a.replace(new RegExp(`\\b${en}\\b`, "gi"), km), x) : x);
  const worded = await m4Words({ pa: "hr", page: { page: page.page, key: page.key, month: page.month || null }, question: raw, facts: kmWords(await factsBlock(d, page, t)), lang });
  if (worded) return { text: `${worded}${link}`, source: "m4" };
  if (NO_MATCH[lang]) return { text: NO_MATCH[lang], source: "help" };
  return { text: `🤖 I could not match that to an HR record yet. ${SKILL_HELP}\n\nTry a chip below, or ask e.g. "who is late today on Line 3", "how many FDC contracts end this month", "OT hours this week by department".`, source: "help" };
}

/* Test hook (read-only): the HR PA question set in docs runs through the same answer path as the chat. */
if (typeof window !== "undefined") window.__yaiHrPa = { ask: (q, uiLang = "en") => hrPaAnswer(q, [], uiLang), chips: () => hrPaChips(), guard: (a, e) => numbersOk(a, e, e) };
