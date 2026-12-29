/* HR PA skills (Gamini 2026-12-22: "when a user asks any question, catch the data from every HR function").
 *
 * One small skill per YHR / Salary Bill function. Each reads the SAME /api routes and the same page rules the
 * pages use (contract type = EmployeeMaster.contractKind, Contract Management rows = contracts.buildContractItems,
 * Benefit matrix = benefit-contract.buildMatrix, notice = my-resignation.noticeRule), so a figure in the PA
 * always matches the page. Facts are computed here, exactly; hr-pa.js decides whether the M4 words them.
 *
 *   routeSkill(text) → { text, fn, link, skill } — a keyword/entity router in EN · KM · ZH · VI · TL · MS
 *   every answer cites its function and ends with an "Open →" deep link (with the page filter where it takes one)
 *   roles: "hr" (HR / GM — everyone) or "worker" (self-service: own payslip / leave / attendance only)
 *
 * Other PAs reuse pa-skill-kit.js (getJ, openLink, langOf6, month / line / dept parsing) the same way.
 * Demo only: TEST FACTORY CO LTD, fake people. No outside AI is called from here.
 */
import { getJ, ppToday, addDays, daysBetween, ymName, dShort, usd, usd0, pct, list, countBy, topCounts, maskId, openLink, monthIn, lineOf, weekStart } from "../pa-skill-kit";
import { isLawQuestion, legalDocsSkill } from "./legal-docs-skill";
import { hrRecords, legalList, personVisa } from "./hr-records";
import { hubWords, ministryKind, ministrySkill, roleGet, tr } from "./ministry-skill";

/* ---------------- the viewer (demo has no login: HR by default; "view as worker" for self-service) ---------------- */
export const DEMO_ME = "EMP-2026-0002"; // Long Sophal — the same default as Payslip and My Resignation
export function viewer() {
  let role = "hr"; let me = DEMO_ME;
  try { role = localStorage.getItem("yai-pa-role") === "worker" ? "worker" : "hr"; me = localStorage.getItem("yai-demo-me") || DEMO_ME; } catch (e) { /* private mode */ }
  return { role, me };
}
function setRole(r) { try { localStorage.setItem("yai-pa-role", r); } catch (e) { /* private mode */ } }

/* ---------------- entities ---------------- */
const DEPTS = {
  Sewing: /sewing|ដេរ|缝纫|车缝|pananahi|jahit/, Cutting: /cutting|កាត់|裁剪|cắt|paggupit|potong/, Finishing: /finishing|后整|整烫|hoàn thiện|pagtatapos/,
  QC: /\bqc\b|quality|គុណភាព|质检|品质|chất lượng|kalidad|kualiti/, Warehouse: /warehouse|ឃ្លាំង|仓库|\bkho\b|bodega|gudang/, Maintenance: /maintenance|mechanic|ជួសជុល|维修|bảo trì|penyelenggaraan/,
  HR: /\bhr\b|human resource|ធនធានមនុស្ស|人事|nhân sự/, Accounting: /accounting|accountant|គណនេយ្យ|会计|财务|kế toán|perakaunan/, Merchandising: /merchandis|跟单/,
  Planning: /planning|ផែនការ|计划部|kế hoạch/, Shipping: /shipping|船务|vận chuyển|penghantaran/, Admin: /\badmin\b|រដ្ឋបាល|行政/, Compliance: /compliance|អនុលោម|合规/,
  Security: /security|guard|សន្តិសុខ|保安|bảo vệ|guwardiya/, Production: /production office|生产部/, Management: /\bmanagement\b|គណៈគ្រប់គ្រង|管理层/,
};
export function deptOf(t) { for (const [k, re] of Object.entries(DEPTS)) if (re.test(t)) return k; return null; }
const KIND_RE = { probation: /probation|សាកល្បង|试用|thử việc|probasyon|percubaan/, intern: /\bintern|កម្មសិក្សា|实习|thực tập|pelatih/, fdc: /\bfdc\b|fixed[- ]?(term|duration)|定期合同|có thời hạn/, udc: /\budc\b|undetermined|unlimited|无固定期限|不定期|không xác định thời hạn/ };
export const kindOf = (t) => Object.keys(KIND_RE).find((k) => KIND_RE[k].test(t)) || null;
const KIND_LABEL = { probation: "Probation", intern: "Intern", fdc: "FDC", udc: "UDC" };

/* ---------------- shared data ---------------- */
export const wfAll = () => getJ("/api/workforce-master").then((j) => j?.items || []);
const wfActive = () => getJ("/api/workforce-master?status=active").then((j) => j?.items || []);
async function kindFn() { const m = await import("../../yhr/EmployeeMaster"); return m.contractKind; }
/** A person named in the question (English or Khmer name, or employee no). Longest name wins. */
export async function personIn(raw) {
  const t = String(raw || "").toLowerCase();
  const people = await wfAll();
  const no = (String(raw).match(/EMP-\d{4}-\d{3,4}/i) || [])[0];
  if (no) return people.find((p) => p.no.toLowerCase() === no.toLowerCase()) || null;
  let best = null;
  for (const p of people) {
    const en = String(p.name_en || "").toLowerCase(); const km = String(p.name_kh || "");
    const hit = (en.length > 4 && t.includes(en)) || (km.length > 2 && /[\u1780-\u17FF]/.test(km) && raw.includes(km));
    if (hit && (!best || en.length > String(best.name_en).length)) best = p;
  }
  return best;
}
const inScope = (c, x) => !(c.dept && (x.dept || x.department) !== c.dept) && !(c.line && x.line !== c.line);
const scopeLabel = (c) => [c.dept, c.line && c.line.replace("-", " ")].filter(Boolean).join(" · ");

/* ---------------- skills ---------------- */
async function headcountSkill(c) {
  const [ppl, contractKind] = await Promise.all([wfActive(), kindFn()]);
  let xs = ppl.filter((p) => p.status === "active");
  const f = [];
  if (c.dept) { xs = xs.filter((p) => p.section === c.dept); f.push(c.dept); }
  if (c.line) { xs = xs.filter((p) => p.line === c.line); f.push(c.line.replace("-", " ")); }
  if (/\b(female|women|woman)\b|ស្រី|女/.test(c.t)) { xs = xs.filter((p) => p.sex === "F"); f.push("female"); }
  else if (/\b(male|men|man)\b|ប្រុស|男/.test(c.t)) { xs = xs.filter((p) => p.sex === "M"); f.push("male"); }
  if (/foreign|expat|បរទេស|外籍|外国/.test(c.t)) { xs = xs.filter((p) => p.nationality && p.nationality !== "KH"); f.push("foreign"); }
  if (c.kind) { xs = xs.filter((p) => contractKind(p) === c.kind); f.push(KIND_LABEL[c.kind]); }
  const newJ = xs.filter((p) => p.hire_date && daysBetween(p.hire_date, c.today) >= 0 && daysBetween(p.hire_date, c.today) <= 30);
  const sex = countBy(xs, (p) => p.sex);
  const kinds = countBy(xs, (p) => KIND_LABEL[contractKind(p)]);
  const text = `👥 Headcount${f.length ? ` · ${f.join(" · ")}` : ""}: **${xs.length}** active · ${sex.F || 0} female, ${sex.M || 0} male\n\n` +
    (c.dept || c.line ? "" : `By department: ${topCounts(countBy(xs, (p) => p.section || "Other"), 20)}\n`) +
    (c.dept && !c.line ? `By line / team: ${topCounts(countBy(xs, (p) => p.line || "—"), 12)}\n` : "") +
    `Contract type: ${["Probation", "Intern", "FDC", "UDC"].map((k) => `${k} ${kinds[k] || 0}`).join(" · ")}\n` +
    `Nationality: ${topCounts(countBy(xs, (p) => p.nationality || "—"))}\nNew joiners (last 30 days): ${newJ.length}`;
  return { text, fn: "Employee Information", link: openLink("/onboarding", "Employee Information") };
}

async function profileSkill(c, p) {
  const contractKind = await kindFn();
  const [cards, reg] = await Promise.all([getJ("/api/hr-idcards"), getJ(`/api/hr-leave?register=${c.today.slice(0, 4)}`, 120e3)]);
  const card = (cards?.items || []).filter((x) => x.employee_no === p.no).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  const bal = (reg?.balances || []).find((b) => b.no === p.no);
  const k = contractKind(p);
  const months = p.hire_date ? Math.max(0, daysBetween(p.hire_date, c.today) / 30.44) : 0;
  const text = `🪪 ${p.name_en}${p.name_kh && p.name_kh !== p.name_en ? ` (${p.name_kh})` : ""} · ${p.no}\n\n` +
    `• ${p.position || (p.role ? p.role.replace(/_/g, " ").replace(/^\w/, (x) => x.toUpperCase()) : "Staff")} · ${p.section || "—"}${p.line ? ` ${p.line}` : ""} · ${p.sex === "F" ? "female" : "male"} · ${p.nationality || "—"}\n` +
    `• Hired ${dShort(p.hire_date)} (${months >= 12 ? `${Math.floor(months / 12)} y ${Math.round(months % 12)} m` : `${Math.round(months)} months`}) · contract **${KIND_LABEL[k]}** · ${p.status}\n` +
    `• NSSF no ${maskId(p.nssf_no)} · ID card ${card ? `${card.status} (${card.no})` : "none on file"}` +
    (bal ? `\n• Annual leave available ${bal.annual?.available ?? "—"} days (taken ${bal.annual?.taken ?? 0})` : "");
  return { text, fn: "Employee Profile", link: openLink(`/onboarding?emp=${p.no}`, `${p.name_en}'s profile`) };
}

async function contractSkill(c) {
  const [{ buildContractItems }, ct, wf, rs, rq] = await Promise.all([import("../../yhr/contracts"), getJ("/api/contracts"), wfActive(), getJ("/api/hr-resignations"), getJ("/api/hr-resign-requests")]);
  const rows = buildContractItems(ct?.items || [], new Map(wf.map((p) => [p.no, p])), { items: rs?.items || [], reasons: rs?.reasons || [], reqs: rq?.items || [] }, c.today);
  const kinds = countBy(rows, (r) => r.kind);
  let xs = c.kind ? rows.filter((r) => r.kind === c.kind) : rows;
  if (c.dept) xs = xs.filter((r) => r.department === c.dept);
  if (c.line) xs = xs.filter((r) => r.line === c.line);
  const live = xs.filter((r) => r.end && !r.resigned && r.status !== "Left" && r.last_action !== "not_renewed" && r.status !== "Renewed");
  const ym = c.month || c.today.slice(0, 7);
  const inMonth = live.filter((r) => String(r.end).startsWith(ym)).sort((a, b) => a.end.localeCompare(b.end));
  const in30 = live.filter((r) => r.end >= c.today && daysBetween(c.today, r.end) <= 30);
  const st = countBy(xs, (r) => r.status);
  const scope = [c.kind && KIND_LABEL[c.kind], c.dept, c.line].filter(Boolean).join(" · ");
  const ending = /end|expir|finish|due|ផុត|到期|hết hạn|matapos|tamat/.test(c.t) || !!c.month;
  const endLines = `Ending in ${ymName(ym)}${scope ? ` · ${scope}` : ""}: **${inMonth.length}**` + (ym === c.today.slice(0, 7) ? ` · ending within 30 days: ${in30.length}` : "") +
    (inMonth.length ? `\n${list(inMonth.map((r) => `• ${r.name_en} · ${r.department}${r.line ? ` ${r.line}` : ""} · ${KIND_LABEL[r.kind] || r.kind} ends ${dShort(r.end)} · ${r.status}`), ending ? 15 : 8)}` : "");
  const totals = `Contracts${scope ? ` · ${scope}` : ""}: ${xs.length} (Contract Management)\n` +
    (c.kind ? "" : `By type: Probation ${kinds.probation || 0} · Intern ${kinds.intern || 0} · FDC ${kinds.fdc || 0} · UDC ${kinds.udc || 0}\n`) +
    `Status: ${topCounts(st, 8)}\nRenewal pending: ${st["Renewal pending"] || 0} · resigning: ${xs.filter((r) => r.resigning).length}`;
  const text = ending ? `📄 Contracts ${endLines}\n\n${totals}` : `📄 ${totals}\n\n${endLines}`;
  return { text, fn: "Contract Management", link: openLink(`/onboarding?view=contracts${c.kind ? `&kind=${c.kind}` : ""}`, "Contract Management") };
}

async function resignSkill(c) {
  const [contractKind, rq, rs, rp, wf] = await Promise.all([kindFn(), getJ("/api/hr-resign-requests"), getJ("/api/hr-resignations"), getJ("/api/hr-resign-payments"), wfAll()]);
  const byNo = new Map(wf.map((p) => [p.no, p]));
  const pay = new Map((rp?.items || []).map((x) => [x.employee_no, x]));
  const reqs = rq?.items || []; const left = rs?.items || [];
  const reqNos = new Set(reqs.map((r) => r.resign_no).filter(Boolean));
  const rows = [
    ...reqs.map((r) => ({ ...r, stage: r.status === "approved" && r.last_day < c.today ? "left" : r.status })),
    ...left.filter((x) => !reqNos.has(x.no)).map((x) => ({ ...x, stage: "left" })),
  ].map((r) => ({ ...r, ck: contractKind(byNo.get(r.employee_no) || { no: r.employee_no, section: r.department, hire_date: r.join_date, contract_type: "fixed" }), pay: pay.get(r.employee_no) }));
  const st = countBy(rows, (r) => r.stage);
  const ym = c.month || c.today.slice(0, 7);
  const mon = rows.filter((r) => String(r.last_day || "").startsWith(ym)).sort((a, b) => a.last_day.localeCompare(b.last_day));
  const waiting = rows.filter((r) => ["pending_supervisor", "pending_hr"].includes(r.stage));
  const settle = (r) => (r.pay ? `settlement ${usd(r.pay.total)} ${r.pay.status}` : r.final_pay?.amount ? `settlement ${usd(r.final_pay.amount)} ${r.final_pay.status}` : "settlement pending");
  const text = `🚪 Resignations (Resign tab): ${rows.length} · waiting leader ${st.pending_supervisor || 0}, HR ${st.pending_hr || 0} · approved ${st.approved || 0} · left ${st.left || 0} · rejected ${st.rejected || 0} · cancelled ${st.cancelled || 0}\n\n` +
    `Last day in ${ymName(ym)}: **${mon.length}**\n${list(mon.map((r) => `• ${r.name_en} · ${r.department}${r.line ? ` ${r.line}` : ""} · ${KIND_LABEL[r.ck] || ""} · last day ${dShort(r.last_day)} · ${settle(r)}`), 10)}` +
    (waiting.length ? `\n\nWaiting for approval: ${waiting.map((r) => `${r.name_en} (${r.stage === "pending_hr" ? "HR" : "leader"}, last day ${dShort(r.last_day)})`).join(", ")}` : "");
  return { text, fn: "Resign", link: openLink("/onboarding?view=resign", "Resign") };
}

async function myResignSkill(c, p) {
  const rq = await getJ("/api/hr-resign-requests");
  const mine = (rq?.items || []).filter((r) => r.employee_no === p.no).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (!mine.length) return { text: `📝 ${p.name_en} has no resignation request. The form is YHR → Resign (My Resignation): reason, last day and the notice the contract needs.`, fn: "My Resignation", link: openLink("/my-resignation", "My Resignation") };
  const r = mine[0];
  return { text: `📝 ${p.name_en}'s resignation ${r.no}: **${r.status.replace("_", " ")}** · notice ${dShort(r.notice_date)} → last day ${dShort(r.last_day)} (${r.notice_days} days) · reason ${r.reason}`, fn: "My Resignation", link: openLink("/my-resignation", "My Resignation") };
}

async function recruitmentSkill(c) {
  const [cand, iv, jp] = await Promise.all([getJ("/api/candidates"), getJ("/api/interviews"), getJ("/api/job-postings")]);
  const cs = cand?.items || []; const is = iv?.items || []; const ps = jp?.items || [];
  const open = ps.filter((x) => x.status === "open");
  const up = is.filter((x) => x.status === "scheduled").sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)));
  const text = `🧑‍💼 Recruitment: ${cs.length} candidates · ${topCounts(countBy(cs, (x) => x.stage))}\n\n` +
    `Open job posts: **${open.length}** (${open.reduce((s, x) => s + Number(x.headcount_target || 0), 0)} places)\n${list(open.map((x) => `• ${x.title} · ${x.headcount_target} · closes ${dShort(x.closing_at)}`), 6)}\n\n` +
    `Interviews: ${is.length} · done ${is.filter((x) => x.status === "done").length} (pass ${is.filter((x) => x.outcome === "pass").length}, fail ${is.filter((x) => x.outcome === "fail").length}) · scheduled ${up.length}` +
    (up.length ? `\nNext: ${up.slice(0, 3).map((x) => `${x.candidate_name} — ${x.position}, ${dShort(String(x.scheduled_at).slice(0, 10))}`).join(" · ")}` : "");
  return { text, fn: "Recruitment", link: openLink("/recruitment", "Recruitment") };
}

async function idCardSkill() {
  const j = await getJ("/api/hr-idcards");
  const xs = j?.items || []; const st = countBy(xs, (x) => x.status);
  const noCard = (j?.people || []).filter((p) => !p.has_card);
  const text = `🪪 ID cards: ${xs.length} · issued ${st.issued || 0} · printed, to hand out ${st.printed || 0} · requested, to print **${st.requested || 0}**\n` +
    `Reasons: ${topCounts(countBy(xs, (x) => x.reason))}\nStaff with no card yet: ${noCard.length}${noCard.length ? ` — ${noCard.slice(0, 5).map((p) => `${p.name_en} (${p.dept})`).join(", ")}${noCard.length > 5 ? " …" : ""}` : ""}\n\n` +
    `To print:\n${list(xs.filter((x) => x.status === "requested").map((x) => `• ${x.name_en} · ${x.dept} · ${x.reason}`), 6)}`;
  return { text, fn: "ID Card", link: openLink("/hr-idcards", "ID Card") };
}

async function nssfSkill(c) {
  const [m, sb, wf] = await Promise.all([getJ("/api/hr-nssf-months"), getJ("/api/salary-bills"), wfActive()]);
  const months = (m?.items || []).slice().sort((a, b) => b.ym.localeCompare(a.ym));
  const last = months[0]; const r = m?.nssf || {};
  const ym = c.month || c.today.slice(0, 7);
  const bills = (sb?.items || []).filter((x) => x.period === ym);
  const text = `🛡️ NSSF: latest month **${last ? `${ymName(last.ym)} · ${last.status}${last.receipt ? ` · receipt ${last.receipt}` : ""}` : "none"}** · ${months.filter((x) => x.status === "paid").length} months paid\n` +
    `Rates: pension ${(r.pension_employee || 0) * 100}% employee + ${(r.pension_employer || 0) * 100}% employer · occupational risk ${(r.occupational_risk || 0) * 100}% · health ${(r.health_care || 0) * 100}% (employer) · wage base KHR ${Number(r.floor_khr || 0).toLocaleString("en-US")}–${Number(r.ceiling_khr || 0).toLocaleString("en-US")}` +
    (bills.length ? `\n${ymName(ym)} NSSF on the salary bills: ${usd0(bills.reduce((s, x) => s + Number(x.nssf || 0), 0))} (${bills.map((x) => x.no).join(", ")})` : "") +
    `\nActive staff without an NSSF number on file: ${wf.filter((p) => p.status === "active" && !p.nssf_no).length}`;
  return { text, fn: "NSSF", link: openLink("/gov-agent/nssf", "NSSF") };
}

/* Absent today — the Attendance Hub Daily report: present / absent (unexcused) / on approved leave, by department. */
async function absentSkill(c) {
  const date = /yesterday|ម្សិលមិញ|昨天|hôm qua|kahapon|semalam/.test(c.t) ? addDays(c.today, -1) : c.today;
  const j = await getJ(`/api/hr-attendance?daily=1&from=${date}&to=${date}`);
  if (!j?.rows) return null;
  const who = new Map((j.people || []).map((p) => [p.no, p]));
  const inS = (p) => !(c.dept && p.dept !== c.dept && p.section !== c.dept) && !(c.line && p.line !== c.line);
  const rows = j.rows.filter((r) => r.date === date && inS(who.get(r.no) || {}));
  const by = (st) => rows.filter((r) => r.status === st);
  const absent = by("absent"); const leave = by("leave"); const late = by("late");
  const present = by("present").length + late.length;
  const dep = (r) => { const p = who.get(r.no) || {}; return p.section || p.dept || "Other"; };
  const nm = (r) => { const p = who.get(r.no) || {}; return `${p.name || r.no} · ${p.section || p.dept || ""}${p.line ? ` ${p.line}` : ""}`; };
  const scope = scopeLabel(c);
  const text = `❌ Absent${scope ? ` · ${scope}` : ""} on ${dShort(date)}: **${absent.length}** people without leave · ${leave.length} more on approved leave (${absent.length + leave.length} not at work)\n` +
    `Present ${present} of ${rows.length} scheduled (late ${late.length}) — Daily report\n\n` +
    (absent.length ? `Absent by department: ${topCounts(countBy(absent, dep), 10)}\n${list(absent.map((r) => `• ${nm(r)}`), 12)}` : "No one is absent without leave.") +
    (leave.length ? `\n\nOn approved leave (${leave.length}): ${list(leave.map((r) => `• ${nm(r)}${r.leave_type ? ` · ${r.leave_type}` : ""}`), 8)}` : "");
  return { text, fn: "Attendance Hub · Daily report", link: openLink("/attendance-hub?view=daily", "Daily report") };
}

async function attendanceSkill(c) {
  const date = /yesterday|ម្សិលមិញ|昨天|hôm qua|kahapon|semalam/.test(c.t) ? addDays(c.today, -1) : c.today;
  const hub = await getJ(`/api/hr-attendance?hub=1&from=${date}&to=${date}`);
  if (!hub) return null;
  const ppl = (hub.people || []).filter((p) => inScope(c, p));
  const late = (hub.late || []).filter((x) => inScope(c, x)).sort((a, b) => b.late_min - a.late_min);
  const early = (hub.early || []).filter((x) => inScope(c, x));
  const absent = (hub.absent || []).filter((x) => inScope(c, x));
  const leaves = (hub.leaves || []).filter((x) => x.status === "approved" && inScope(c, { dept: x.department, line: x.line }));
  const present = ppl.reduce((s, p) => s + (p.present || 0), 0);
  const what = /late|យឺត|迟到|muộn|huli|lewat/.test(c.t) ? "late" : /early|ចេញមុន|早退|về sớm|maaga|awal/.test(c.t) ? "early" : /absent|អវត្តមាន|缺勤|vắng|liban|tidak hadir/.test(c.t) ? "absent" : "all";
  const focus = { late: `⏰ Late${scopeLabel(c) ? ` · ${scopeLabel(c)}` : ""} on ${dShort(date)}: **${late.length}** people`, early: `🚪 Left early${scopeLabel(c) ? ` · ${scopeLabel(c)}` : ""} on ${dShort(date)}: **${early.length}** people`, absent: `❌ Absent${scopeLabel(c) ? ` · ${scopeLabel(c)}` : ""} on ${dShort(date)}: **${absent.length}** people` }[what];
  const parts = [`🕘 Attendance ${dShort(date)}${scopeLabel(c) ? ` · ${scopeLabel(c)}` : ""} (AI CAM gate scans): ${ppl.length} staff · present **${present}** · late ${late.length} · left early ${early.length} · absent ${absent.length} · on leave ${leaves.length}`];
  if (what === "late" || what === "all") parts.push(`Late (${late.length}, ${late.reduce((s, x) => s + x.late_min, 0)} min in all):\n${list(late.map((x) => `• ${x.name} · ${x.dept}${x.line ? ` ${x.line}` : ""} · in ${x.in} (+${x.late_min} min)`), what === "late" ? 12 : 5)}`);
  if (what === "early" || (what === "all" && early.length)) parts.push(`Left early (${early.length}):\n${list(early.map((x) => `• ${x.name} · ${x.dept} · out ${x.out} (−${x.early_min} min) · ${x.pass_no || "no gate pass"}`), 8)}`);
  if (what === "absent" || what === "all") parts.push(`Absent (${absent.length}):\n${list(absent.map((x) => `• ${x.name} · ${x.dept}${x.line ? ` ${x.line}` : ""}`), what === "absent" ? 12 : 5)}`);
  if (focus) { const day = parts.shift(); parts.unshift(focus); parts.push(day.replace(/^🕘 /, "Whole day: ")); }
  return { text: parts.join("\n\n"), fn: "Attendance Hub · Daily report", link: openLink("/attendance-hub", "Attendance Hub") };
}

async function attendanceReviewSkill(c) {
  const [mi, ap] = await Promise.all([getJ("/api/hr-attendance?review=missed"), getJ("/api/hr-attendance?review=approval")]);
  if (!mi) return null;
  const k = mi.counts || {};
  const pm = (mi.items || []).filter((x) => x.status === "pending" && inScope(c, x));
  const pa = (ap?.items || []).filter((x) => x.status === "pending" && inScope(c, x));
  const text = `🔎 Attendance Review Center (${dShort(mi.from)} – ${dShort(mi.to)}), checked before payroll:\n` +
    `• Missed scans: pending **${k.missed?.pending || 0}** · approved ${k.missed?.approved || 0} · rejected ${k.missed?.rejected || 0}\n` +
    `• Late / early approvals: pending **${k.approval?.pending || 0}** · approved ${k.approval?.approved || 0} · rejected ${k.approval?.rejected || 0}\n\n` +
    `Pending missed scans${scopeLabel(c) ? ` (${scopeLabel(c)})` : ""}: ${pm.length}\n${list(pm.map((x) => `• ${x.name} · ${x.dept}${x.line ? ` ${x.line}` : ""} · ${dShort(x.date)} missing ${x.missing}`), 5)}` +
    (pa.length ? `\n\nPending late / early: ${pa.length} — ${pa.slice(0, 4).map((x) => `${x.name} ${x.kind} ${x.minutes} min`).join(", ")}${pa.length > 4 ? " …" : ""}` : "");
  return { text, fn: "Attendance Review", link: openLink("/attendance-hub?view=review", "Attendance Review") };
}

async function otSkill(c) {
  const j = await getJ(`/api/hr-attendance?ot=1&from=${c.today.slice(0, 7)}-01&to=${c.today}`, 120e3);
  if (!j) return null;
  const k = j.kpi || {};
  const people = new Map((j.people || []).map((p) => [p.no, p]));
  const ws = weekStart(c.today);
  const wk = (j.actuals || []).filter((a) => a.date >= ws && a.date <= c.today).filter((a) => { const p = people.get(a.no); return p && inScope(c, { dept: p.dept, line: p.line }); });
  const byDept = {}; wk.forEach((a) => { const d = people.get(a.no)?.dept || "Other"; byDept[d] = (byDept[d] || 0) + Number(a.ot_h || 0); });
  const pend = (j.requests || []).filter((r) => r.status === "pending");
  const text = `⏱️ Overtime (OT Management)${scopeLabel(c) ? ` · ${scopeLabel(c)}` : ""}\n\n` +
    `This week (from ${dShort(ws)}): **${wk.reduce((s, a) => s + Number(a.ot_h || 0), 0)} h** · ${new Set(wk.map((a) => a.no)).size} people · cost ${usd(wk.reduce((s, a) => s + Number(a.cost || 0), 0))}\n` +
    `By department: ${Object.entries(byDept).sort((a, b) => b[1] - a[1]).map(([d, h]) => `${d} ${h} h`).join(" · ") || "no OT this week"}\n\n` +
    `This month: ${k.month_h ?? "—"} h · cost ${usd(k.month_cost)} · ${k.today_staff ?? 0} staff on OT today\n` +
    `Requests waiting for approval: **${k.pending ?? pend.length}** · at the ${j.cap_h || 2} h daily cap on 5+ days: ${k.near_cap ?? 0} people`;
  return { text, fn: "OT Management", link: openLink("/hr-ot-management?tab=actuals", "OT Management") };
}

async function leaveBalanceSkill(c, p) {
  const reg = await getJ(`/api/hr-leave?register=${c.today.slice(0, 4)}`, 120e3);
  const b = (reg?.balances || []).find((x) => x.no === p.no);
  if (!b) return { text: `I found ${p.name_en} but no leave register line for ${c.today.slice(0, 4)}.`, fn: "Leave", link: openLink("/hr-leave", "Leave") };
  const mine = (reg.items || []).filter((x) => x.employee_no === p.no).sort((a, b2) => b2.from.localeCompare(a.from));
  const a = b.annual || {};
  const text = `🌴 ${p.name_en} · leave ${c.today.slice(0, 4)}\n\n• Annual leave: entitled ${a.entitled ?? "—"} · accrued ${a.accrued ?? 0} · taken ${a.taken ?? 0} · pending ${a.pending ?? 0} · **available ${a.available ?? 0} days**\n` +
    `• Taken: sick ${b.sick || 0} · special ${b.special || 0} · maternity ${b.maternity || 0} · unpaid ${b.unpaid || 0} days${b.on_leave_today ? `\n• On leave today (${b.on_leave_today})` : ""}\n\n` +
    `Recent requests:\n${list(mine.map((x) => `• ${x.type} ${dShort(x.from)}–${dShort(x.to)} (${x.days} d) · ${x.status.replace("_", " ")}`), 5)}`;
  return { text, fn: "Leave", link: openLink("/hr-leave", "Leave") };
}

async function leaveMgmtSkill(c) {
  const reg = await getJ(`/api/hr-leave?register=${c.today.slice(0, 4)}`, 120e3);
  if (!reg) return null;
  const ym = c.month || c.today.slice(0, 7);
  const its = (reg.items || []).filter((x) => inScope(c, { dept: x.department, line: x.line }));
  const mon = its.filter((x) => x.status === "approved" && (x.from.startsWith(ym) || x.to.startsWith(ym)));
  const bal = (reg.balances || []).filter((b) => inScope(c, { dept: b.department, line: b.line }));
  const low = bal.filter((b) => b.annual && b.annual.available <= 2 && b.annual.accrued >= 6);
  const text = `🌴 Leave Management · ${ymName(ym)}${c.dept ? ` · ${c.dept}` : ""}: **${mon.length}** approved leaves in the month · ${new Set(mon.map((x) => x.employee_no)).size} people\n` +
    `By type: ${topCounts(countBy(mon, (x) => x.type))}\nWaiting: supervisor ${its.filter((x) => x.status === "pending_supervisor").length} · HR ${its.filter((x) => x.status === "pending_hr").length}\n` +
    `Annual leave still available (${bal.length} staff): ${Math.round(bal.reduce((s, b) => s + Number(b.annual?.available || 0), 0))} days · ${low.length} people with 2 days or less`;
  return { text, fn: "Leave Management", link: openLink("/hr-leave-management", "Leave Management") };
}

async function trainingDeptSkill(c) {
  const T = await getJ("/api/hr-training");
  if (!T) return null;
  const pass = new Map();
  (T.sessions || []).forEach((s) => s.status === "done" && (s.attendees || []).forEach((a) => {
    if (a.result !== "pass") return; const k = `${s.program}|${a.employee_no}`; const cur = pass.get(k);
    if (!cur || cur.date < s.date) pass.set(k, { date: s.date, expires: a.expires });
  }));
  const AUD = { chemical: ["Finishing", "Warehouse", "Maintenance", "QC"], machine_safety: ["Sewing", "Cutting", "Finishing", "Maintenance"] };
  const people = (T.people || []).filter((e) => (!e.hire_date || e.hire_date <= c.today) && (!c.dept || e.section === c.dept) && (!c.line || e.line === c.line));
  const rows = (T.programs || []).filter((p) => p.mandatory).map((p) => {
    const st = { expired: 0, missing: 0, due: 0 };
    people.filter((e) => !AUD[p.key] || AUD[p.key].includes(e.section || "")).forEach((e) => {
      const last = pass.get(`${p.key}|${e.no}`);
      if (!last) { if (e.hire_date && daysBetween(e.hire_date, c.today) <= 30) st.due++; else st.missing++; return; }
      if (!last.expires) return;
      const left = daysBetween(c.today, last.expires);
      if (left < 0) st.expired++; else if (left <= 30) st.due++;
    });
    return { p, ...st };
  }).filter((r) => r.expired || r.missing || r.due);
  const next = (T.sessions || []).filter((s) => s.status === "planned" && s.date >= c.today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const text = `🎓 Training gaps · ${scopeLabel(c) || "all departments"} (${people.length} people, mandatory programs)\n\n` +
    list(rows.sort((a, b) => b.expired + b.missing - (a.expired + a.missing)).map((r) => `• ${r.p.en}: ${r.expired} expired · ${r.missing} not trained · ${r.due} due in 30 days`), 10) +
    `\n\nNext sessions: ${next.map((s) => `${(T.programs || []).find((p) => p.key === s.program)?.en || s.program} ${dShort(s.date)}`).join(" · ") || "none planned"}`;
  return { text, fn: "Training Record", link: openLink("/hr-training", "Training Record") };
}

async function perfSkill(c) {
  const j = await getJ("/api/hr-perf-evals");
  if (!j) return null;
  const xs = (j.items || []).filter((x) => inScope(c, x));
  const due = (j.due || []).filter((x) => inScope(c, x) && !x.done);
  const over = due.filter((x) => x.days < 0); const soon = due.filter((x) => x.days >= 0 && x.days <= 30);
  const pend = xs.filter((x) => ["pending_head", "pending_hr"].includes(x.status));
  const rated = xs.filter((x) => x.rating);
  const dueAsk = /due|overdue|ដល់ពេល|到期|待评|đến hạn|takdir|dapat/.test(c.t);
  const dueLines = `Evaluations due${c.dept ? ` · ${c.dept}` : ""}: **${over.length} overdue** · ${soon.length} due in the next 30 days\n` +
    list([...over].sort((a, b) => a.days - b.days).concat(soon).map((x) => `• ${x.name_en} · ${x.dept}${x.line ? ` ${x.line}` : ""} · ${String(x.type).replace(/_/g, " ")} · due ${dShort(x.due)}${x.days < 0 ? ` (${-x.days} days late)` : ` (in ${x.days} days)`}`), dueAsk ? 12 : 5) +
    (soon.length ? `\nNext 30 days by type: ${topCounts(countBy(soon, (x) => String(x.type).replace(/_/g, " ")))}` : "");
  const book = `Performance Evaluation${c.dept ? ` · ${c.dept}` : ""}: ${xs.length} evaluations recorded · ${topCounts(countBy(xs, (x) => String(x.type).replace(/_/g, " ")))}\n` +
    `Status: ${topCounts(countBy(xs, (x) => x.status))}\nRatings: ${["A", "B", "C", "D", "E"].map((r) => `${r} ${rated.filter((x) => x.rating === r).length}`).join(" · ")} · average score ${rated.length ? (rated.reduce((s, x) => s + Number(x.average || 0), 0) / rated.length).toFixed(2) : "—"}\n` +
    `Waiting for sign-off: ${pend.length}${pend.length ? ` — ${pend.slice(0, 5).map((x) => `${x.name_en} (${x.status === "pending_hr" ? "HR" : "head"})`).join(", ")}` : ""}`;
  const text = dueAsk ? `📊 ${dueLines}\n\n${book}` : `📊 ${book}\n\n${dueLines}`;
  return { text, fn: "Performance Evaluation", link: openLink("/hr-perf-eval", "Performance Evaluation") };
}

async function benefitSkill(c, p) {
  const [{ buildMatrix, DEFAULT_POLICY }, contractKind] = await Promise.all([import("../../yhr/benefit-contract"), kindFn()]);
  let P = DEFAULT_POLICY; try { P = { ...DEFAULT_POLICY, ...(JSON.parse(localStorage.getItem("yaikh-benefit-policy-v1") || "{}") || {}) }; } catch (e) { /* default */ }
  const M = buildMatrix(P, "en");
  const k = p ? contractKind(p) : c.kind;
  if (k) {
    const yes = M.filter((r) => r.cells[k][0] === "yes"); const part = M.filter((r) => r.cells[k][0] === "partial"); const no = M.filter((r) => r.cells[k][0] === "no");
    let extra = "";
    if (p) {
      const bp = await getJ("/api/benefit-profiles");
      const b = (bp?.items || []).find((x) => x.employee_no === p.no);
      if (b) extra = `\n\n${p.name_en} today: basic ${usd(b.base_salary_usd)} · attendance ${usd(b.attendance_bonus_usd)} · seniority ${usd(b.seniority_usd)} · transport ${usd(b.transport_usd)} · meal ${usd(b.meal_usd)}`;
    }
    const text = `🎁 Benefits for **${KIND_LABEL[k]}**${p ? ` (${p.name_en})` : ""}: ${yes.length} yes · ${part.length} partly · ${no.length} no\n\n` +
      yes.map((r) => `✅ ${r.label}: ${r.cells[k][1]}`).join("\n") + (part.length ? `\n${part.map((r) => `◐ ${r.label}: ${r.cells[k][1]}`).join("\n")}` : "") +
      (no.length ? `\n❌ Not for ${KIND_LABEL[k]}: ${no.map((r) => r.label).join(", ")}` : "") + extra;
    return { text, fn: "Benefit Profile", link: openLink("/benefit-profile", "Benefit Profile") };
  }
  const wf = await wfActive();
  const kinds = countBy(wf.filter((x) => x.status === "active"), (x) => KIND_LABEL[contractKind(x)]);
  const text = `🎁 Benefit Profile: ${M.length} benefits by contract type\n\n` +
    ["probation", "intern", "fdc", "udc"].map((kk) => `• ${KIND_LABEL[kk]} (${kinds[KIND_LABEL[kk]] || 0} staff): ${M.filter((r) => r.cells[kk][0] === "yes").length} full · ${M.filter((r) => r.cells[kk][0] === "partial").length} partly`).join("\n") +
    `\n\nMinimum wage ${usd0(P.minWage)} (${usd0(P.minWage2027)} from 1 Jan 2027) · attendance ${usd(P.attendance)} · transport ${usd(P.transport)} + ${usd(P.transportTemp)} · OT meal ${usd(P.otMeal)} · seniority indemnity ${P.siDays} days a year (UDC) · FDC completion ${P.fdcPct}%.\nAsk "benefits for an Intern" for one column.`;
  return { text, fn: "Benefit Profile", link: openLink("/benefit-profile", "Benefit Profile") };
}

/* HR Compliance Hub (prototype; these two sections are sample data): deadlines due / overdue and document expiries at 90 / 60 / 30 days. */
async function complianceHubSkill(c) {
  const j = await roleGet("/api/hr-compliance-hub"); // same role rule as the page
  if (!j?.ok) return null;
  const today = j.today || c.today;
  const dl = (j.items || []).filter((r) => r.kind === "deadline" && !r.done).map((r) => ({ ...r, n: daysBetween(today, r.due) })).sort((a, b) => a.n - b.n);
  const ex = (j.items || []).filter((r) => r.kind === "expiry").map((r) => ({ ...r, n: daysBetween(today, r.expiry) })).sort((a, b) => a.n - b.n);
  const TYPE = { passport: "Passport", visa: "Visa", work_permit: "Work permit", contract: "Contract", approval: "Ministry approval", medical_cert: "Health check certificate" };
  const { lang, L, day, cut, link } = hubWords(c.raw, c.lang), none = `• ${L.nothing}`; // written in the asker's language, so no model rewords it
  const over = dl.filter((d) => d.n < 0), soon = dl.filter((d) => d.n >= 0 && d.n <= 30);
  const expired = ex.filter((e) => e.n < 0), in90 = ex.filter((e) => e.n >= 0 && e.n <= 90);
  const text = `⚖️ ${L.hub}\n\n${L.dl(over.length, soon.length)}\n` +
    (cut([...over, ...soon].map((d) => `• ${tr(lang, d.title)} · ${tr(lang, d.system)} · ${day(d.due)} · ${d.n < 0 ? L.late(-d.n) : d.n === 0 ? L.today : L.left(d.n)}`), 6) || none) +
    `\n\n${L.ex(expired.length, in90.length)}\n` +
    (cut([...expired, ...in90].map((e) => `• ${tr(lang, e.employee_name)} · ${tr(lang, TYPE[e.doc_type] || e.doc_type)} · ${day(e.expiry)} · ${e.n < 0 ? L.ago(-e.n) : L.left(e.n)}`), 8) || none) +
    `\n\n(${L.proto})`;
  return { text, fn: "HR Compliance Hub", final: true, link: link("/hr-compliance-hub", "HR Compliance Hub") };
}

async function govSkill(c, portal) {
  const j = await getJ(`/api/gov-agents?portal=${portal}`);
  if (!j) return null;
  const h = j.headcount || {};
  const foreign = Object.entries(h.byNationality || {}).filter(([k]) => k !== "KH");
  const text = `🏛️ ${j.portal?.name} — ${j.portal?.full}\n\nDue dates:\n${list((j.dues || []).map((d) => `• ${d.label} · ${dShort(d.date)}${d.note ? ` · ${d.note}` : ""}`), 6)}\n\n` +
    (portal === "fwcms" ? `Foreign staff: ${foreign.reduce((s, [, n]) => s + n, 0)} (${foreign.map(([k, n]) => `${k} ${n}`).join(" · ")}) of ${h.total}\n` : `Headcount reported: ${h.total} (F ${h.bySex?.F || 0} · M ${h.bySex?.M || 0})\n`) +
    `Agent jobs: ${(j.jobs || []).map((x) => `${x.command} — ${x.status}`).join(" · ") || "none yet"}\n(Demo agent: runs are simulated, no government portal is called.)`;
  return { text, fn: j.portal?.name, link: openLink(`/gov-agent/${portal}`, j.portal?.name || portal.toUpperCase()) };
}

async function payrollRunsSkill(c) {
  const ym = c.month || c.today.slice(0, 7);
  const j = await getJ(`/api/payroll-runs?ym=${ym}`);
  if (!j?.ok) return null;
  const per = {}; (j.runs || []).forEach((r) => { const k = `${r.group} ${r.period}`; (per[k] = per[k] || []).push(r); });
  const PN = { p1: "1st payment", p2: "2nd payment", m: "monthly" };
  const text = `🗂️ Payroll Management · ${ymName(ym)} (${j.bill_no || "no bill yet"})\n\n` +
    (Object.keys(per).length ? Object.entries(per).map(([k, rs]) => { const [g, pp] = k.split(" "); return `• ${g === "direct" ? "Direct" : "Indirect"} ${PN[pp] || pp}: ${rs.length} departments · ${topCounts(countBy(rs, (r) => r.status))}`; }).join("\n") : "• No batches generated yet.") +
    `\n\nPayments: ${(j.payments || []).map((p) => `${p.group} ${PN[p.period] || p.period} due ${dShort(p.due)} · bill ${p.bill_status}`).join(" · ") || "none"}`;
  return { text, fn: "Payroll Management", link: openLink("/payroll", "Payroll Management") };
}

async function payrollBillSkill(c) {
  const ym = c.month || c.today.slice(0, 7);
  const sb = await getJ("/api/salary-bills");
  if (!sb) return { text: "🧾 The Payroll Bill records did not load just now — please ask again in a moment.", fn: "Payroll Bill", link: openLink("/payroll-bill", "Payroll Bill") };
  const xs = (sb?.items || []).filter((x) => x.period === ym);
  const text = `🧾 Payroll Bill · ${ymName(ym)}: ${xs.length} salary bills\n\n` +
    list(xs.map((x) => `• ${x.no} · ${x.cycle} · ${x.headcount} people · net ${usd0(x.net)} (bank ${usd0(x.bank)} / cash ${usd0(x.cash)}) · NSSF ${usd0(x.nssf)} · tax ${usd0(x.tax)} · ${x.status}`), 6) +
    (xs.length ? `\n\nTotal net ${usd0(xs.reduce((s, x) => s + Number(x.net || 0), 0))}` : "");
  return { text, fn: "Payroll Bill", link: openLink("/payroll-bill", "Payroll Bill") };
}

async function permitsAllSkill(c) {
  const j = await getJ("/api/hr-permits");
  if (!j) return null;
  const exp = (j.items || []).filter((x) => x.valid_to && x.valid_to >= c.today && daysBetween(c.today, x.valid_to) <= 30).sort((a, b) => a.valid_to.localeCompare(b.valid_to));
  const text = `📜 Permit Management: ${(j.items || []).length} permits · active ${j.counts?.active || 0} · expiring in 30 days ${j.counts?.expiring30 || 0} · expired ${j.counts?.expired || 0} · pending ${j.counts?.pending || 0}\n\n` +
    `Expiring soon:\n${list(exp.map((x) => `• ${x.title} · valid to ${dShort(x.valid_to)}`), 6)}\n\nOT permits missing today: ${(j.ot_today || []).filter((x) => !x.valid).length} departments`;
  return { text, fn: "Permit Management", link: openLink("/permit-management", "Permit Management") };
}

async function reportsSkill(c) {
  const [wf, rs] = await Promise.all([wfAll(), getJ("/api/hr-resignations")]);
  const pop = new Map();
  wf.forEach((p) => pop.set(p.no, { join: p.hire_date, left: null, dept: p.section || "Other" }));
  (rs?.items || []).forEach((r) => { const x = pop.get(r.employee_no) || { join: r.join_date, dept: r.department || "Other" }; x.left = r.last_day; pop.set(r.employee_no, x); });
  const all = [...pop.values()].filter((x) => x.join && (!c.dept || x.dept === c.dept));
  const to = c.today.slice(0, 7);
  const rows = Array.from({ length: 12 }, (_, i) => { const d = new Date(`${to}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + i - 11); return d.toISOString().slice(0, 7); }).map((ym) => {
    const start = `${ym}-01`; const end = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).toISOString().slice(0, 10);
    const opening = all.filter((x) => x.join < start && (!x.left || x.left >= start)).length;
    const joiners = all.filter((x) => x.join >= start && x.join <= end).length;
    const leavers = all.filter((x) => x.left && x.left >= start && x.left <= end).length;
    const closing = opening + joiners - leavers; const avg = (opening + closing) / 2;
    return { ym, opening, joiners, leavers, closing, turnover: avg ? Math.round((leavers / avg) * 1000) / 10 : 0 };
  });
  const J = rows.reduce((s, r) => s + r.joiners, 0); const L = rows.reduce((s, r) => s + r.leavers, 0);
  const avgHc = rows.reduce((s, r) => s + (r.opening + r.closing) / 2, 0) / rows.length;
  const text = `📈 HR Reports · Headcount Movement${c.dept ? ` · ${c.dept}` : ""} (12 months to ${ymName(to)})\n\n` +
    `Joiners **${J}** · leavers **${L}** · 12-month turnover ${pct(L, avgHc)}\n` +
    list(rows.slice(-6).map((r) => `• ${r.ym}: ${r.opening} → +${r.joiners} / −${r.leavers} → ${r.closing} · turnover ${r.turnover}%`), 6) +
    (rows.some((r) => r.turnover >= 5) ? `\n\nMonths at 5%+ turnover: ${rows.filter((r) => r.turnover >= 5).map((r) => `${r.ym} (${r.turnover}%)`).join(", ")}` : "");
  return { text, fn: "HR Reports", link: openLink("/hr-reports?r=EP05", "HR Reports") };
}

async function calendarSkill(c) {
  const j = await getJ("/api/hr-calendar");
  if (!j) return null;
  const ev = (j.events || []).filter((e) => e.date >= c.today).sort((a, b) => a.date.localeCompare(b.date));
  const TN = Object.fromEntries((j.types || []).map((x) => [x.key, x.en]));
  const want = /holiday|ថ្ងៃឈប់|节假日|假期|ngày lễ|pista|cuti umum/.test(c.t) ? ["public_holiday", "company_holiday"] : /payday|pay day|ថ្ងៃបើកប្រាក់|发薪/.test(c.t) ? ["payday"] : null;
  const xs = want ? ev.filter((e) => want.includes(e.type)) : ev.filter((e) => daysBetween(c.today, e.date) <= 14);
  const text = `📅 HR Calendar — ${want ? `next ${want[0] === "payday" ? "paydays" : "holidays"}` : "next 14 days"}:\n${list(xs.map((e) => `• ${dShort(e.date)} · ${TN[e.type] || e.type} · ${e.title_en}${e.start ? ` ${e.start}` : ""}${e.place ? ` · ${e.place}` : ""}`), want ? 6 : 12)}`;
  return { text, fn: "HR Calendar", link: openLink("/hr-calendar", "HR Calendar") };
}

async function settingsSkill() {
  const [d, s] = await Promise.all([getJ("/api/hr-departments"), getJ("/api/hr-shifts")]);
  const text = `⚙️ HR Settings\n\nShifts:\n${list((s?.items || []).map((x) => `• ${x.en}: ${x.start}–${x.end}${x.breaks?.length ? ` (break ${x.breaks.map((b) => `${b.from}–${b.to}`).join(", ")})` : ""} · ${(x.days || []).length} days a week · ${(x.departments || []).join(", ")}`), 5)}\n\n` +
    `Departments: ${(d?.items || []).length} — ${(d?.items || []).map((x) => x.name).join(", ")}`;
  return { text, fn: "HR Settings", link: openLink("/hr-settings", "HR Settings") };
}

async function myTeamSkill(c, me) {
  const wf = await wfActive();
  const meP = wf.find((p) => p.no === me);
  const worker = viewer().role === "worker";
  const team = worker && meP ? wf.filter((p) => p.section === meP.section && (p.line || "") === (meP.line || "")) : wf.filter((p) => p.section === "HR");
  const label = worker && meP ? `${meP.section}${meP.line ? ` ${meP.line}` : ""}` : "HR department";
  return { text: `👥 My Team · ${label}: ${team.length} people\n\n${list(team.map((p) => `• ${p.name_en} · ${p.position || p.role || "—"}`), 12)}`, fn: "My Team", link: openLink("/my-team", "My Team") };
}

async function personAttendanceSkill(c, p) {
  const [hub, daily] = await Promise.all([getJ(`/api/hr-attendance?hub=1&from=${c.today.slice(0, 7)}-01&to=${c.today}`, 120e3), getJ(`/api/hr-attendance?daily=1&from=${c.today}&to=${c.today}`)]);
  const r = (hub?.people || []).find((x) => x.no === p.no);
  const d = (daily?.rows || []).find((x) => x.no === p.no);
  if (!r) return { text: `I found ${p.name_en} but no attendance this month.`, fn: "Attendance", link: openLink("/attendance-hub", "Attendance Hub") };
  const text = `🕘 ${p.name_en} · attendance ${ymName(c.today.slice(0, 7))} (to ${dShort(c.today)})\n\n` +
    `• Present ${r.present}/${r.days} days · late ${r.late} (${r.late_min} min) · left early ${r.early} · absent ${r.absent} · leave ${r.leave}\n` +
    `• Worked ${r.worked_h} h · paid ${r.paid_h} h · OT ${r.ot_h} h · gate passes ${r.passes}` +
    (d ? `\n• Today: ${d.status}${d.in ? ` · in ${d.in}` : ""}${d.out ? ` · out ${d.out}` : ""}${d.late_min ? ` · late ${d.late_min} min` : ""}` : "");
  return { text, fn: "Attendance", link: openLink("/attendance-hub", "Attendance Hub") };
}

/* ---------------- router ---------------- */
const W = {
  my: /\bmy\b|\bmine\b|របស់ខ្ញុំ|ខ្ញុំ|我的|của tôi|\bko\b|\bakin\b|\bsaya\b/,
  pay: /payslip|pay ?slip|salary|net pay|\bwage|ប្រាក់ខែ|បៀវត្ស|工资|薪水|lương|sahod|gaji/,
  leave: /leave|ច្បាប់|ឈប់សម្រាក|请假|假期余额|年假|nghỉ phép|bakasyon|cuti/,
  att: /attendance|present|absent|\blate\b|early|scan|វត្តមាន|អវត្តមាន|យឺត|ចេញមុន|出勤|考勤|缺勤|迟到|早退|chấm công|vắng|muộn|về sớm|huli|liban|kehadiran|lewat|tidak hadir/,
  contract: /contract|\bfdc\b|\budc\b|probation|\bintern|កិច្ចសន្យា|សាកល្បង|កម្មសិក្សា|合同|试用|实习|hợp đồng|thử việc|thực tập|kontrata|kontrak/,
  resign: /resign|quit|leaver|left the company|លាលែង|辞职|离职|nghỉ việc|thôi việc|nagbitiw|letak jawatan|berhenti/,
  resignPay: /resign(ation)? pay|final pay|resign payment|ប្រាក់បញ្ចប់|离职结算/,
  recruit: /recruit|candidate|applicant|hiring|job post|vacanc|interview|ជ្រើសរើស|បេក្ខជន|招聘|应聘|面试|tuyển dụng|ứng viên|phỏng vấn|aplikante|calon|temuduga/,
  idcard: /id ?card|badge|ប័ណ្ណសម្គាល់|កាតបុគ្គលិក|工牌|胸卡|工卡|thẻ nhân viên|\bkad\b/,
  nssf: /nssf|social security|ប\.?ស\.?ស|社保|bảo hiểm xã hội|perkeso/,
  review: /review cent|missed scan|missing scan|forgot to scan|scan correction|ភ្លេចស្កេន|漏打卡|quên chấm/,
  ot: /\bot\b|overtime|ម៉ោងបន្ថែម|加班|tăng ca|obertaym|lebih masa/,
  otPermit: /ot permit|overtime permit/,
  perf: /evaluat|appraisal|performance|\brating|វាយតម្លៃ|考核|绩效|đánh giá|pagsusuri|penilaian/,
  benefit: /benefit|entitle|allowance|អត្ថប្រយោជន៍|福利|phúc lợi|benepisyo|faedah|elaun/,
  hch: /compliance hub|hr compliance|人事合规|អនុលោមភាពធនធានមនុស្ស|tuân thủ nhân sự|pematuhan hr|legal doc|deadline|expiry tracker|sicms|កាលកំណត់|截止|hạn chót|thời hạn|tarikh akhir|documents?.{0,16}expir|expir\w* documents?|ឯកសារ.{0,14}ផុតកំណត់|(证件|文件).{0,8}(到期|过期)|(giấy tờ|hồ sơ).{0,16}hết hạn|dokument?o.{0,20}(expire|expired)|dokumen.{0,16}tamat/,
  hchWeak: /due soon|overdue|expir|ផុតកំណត់|到期|hết hạn|tamat tempoh/,
  fwcms: /fwcms|foreign work(er|force)|\bquota\b|ពលករបរទេស|外籍劳工/,
  lacms: /lacms|self-declaration/,
  payrollRuns: /payroll (management|run|batch|status|approv)|generate payroll|payroll batch/,
  payrollBill: /payroll bill|salary bill/,
  permits: /permits? (expir|list|status)|all permits|permit management|which permits/,
  reports: /turnover|attrition|headcount movement|joiners and leavers|hr report|流失率|离职率|tỷ lệ nghỉ việc/,
  calendar: /calendar|holiday|event|payday|pay day|ប្រតិទិន|ថ្ងៃឈប់|日历|节假日|lịch|ngày lễ|kalendaryo|pista|cuti umum/,
  settings: /\bshift|working hours|work hours|office hours|department list|how many departments|វេនការងារ|班次|ca làm|oras ng trabaho|syif/,
  team: /my team|team members|ក្រុមរបស់ខ្ញុំ|我的团队|nhóm của tôi/,
  headcount: /headcount|how many (staff|people|workers|employees|women|men|female|male|foreign)|number of (staff|employees|workers)|ចំនួនបុគ្គលិក|人数|多少(员工|人|工人)|bao nhiêu (nhân viên|người|công nhân)|ilan ang (empleyado|manggagawa)|berapa (ramai )?(pekerja|kakitangan)/,
  profile: /who is|profile|position|hire date|joined|details|information|ព័ត៌មាន|是谁|资料|là ai|thông tin|sino si|siapa/,
  training: /training|certificate|course|បណ្តុះបណ្តាល|培训|đào tạo|pagsasanay|latihan/,
};
export const HR_WORDS = W;

/** Picks the skill for a question and runs it. Returns null when hr-pa.js's own handlers (payroll calc, TOS,
 *  incentive, visas, gate passes, fire drill, plain "late today" …) or the M4 should answer instead.
 *  { defer: "person-pay", person } asks hr-pa.js for the payroll line of that person. */
export async function routeSkill(raw, ctx = {}) {
  const t = String(raw || "").toLowerCase();
  const today = ppToday();
  const v = viewer();
  // "switch user to Sok Malis" / "I am Sok Malis" / "view as worker": the demo has no login, so the PA takes the person's word.
  if (/switch (user )?to |^i am |^i'm |login as |log in as |sign in as |view as (?!a |an |hr|gm|manager|admin|worker|employee|staff)/.test(t)) {
    const who = await personIn(raw);
    if (who) {
      try { localStorage.setItem("yai-demo-me", who.no); } catch (e) { /* private mode */ }
      const boss = /hr|gm|general manager|director|manager/i.test(`${who.position || ""} ${who.role || ""} ${who.section || ""}`);
      setRole(boss ? "hr" : "worker");
      return { text: boss ? `🧑‍💼 Switched to **${who.name_en}** (${who.position || who.role || "manager"}) — HR / GM view, every person is visible.` : `👷 Switched to **${who.name_en}** (${who.no} · ${who.section || ""}${who.line ? ` ${who.line}` : ""}) — worker view: I show only your own payslip, leave, attendance, contract and benefits. Say "view as HR" to switch back.`, fn: "Role", skill: "role" };
    }
  }
  if (/(view|switch|act|log ?in|sign in) (user )?(as|to) (a |an )?(worker|employee|staff)|worker view/.test(t)) { setRole("worker"); const meP = (await wfAll()).find((p) => p.no === v.me); return { text: `👷 Viewing as a worker (**${meP?.name_en || v.me}**). I now show only your own payslip, leave, attendance, contract and benefits. Say "view as HR" to switch back.`, fn: "Role", skill: "role" }; }
  if (/(view|switch|act|log ?in|sign in) (user )?(as|to) (a |an )?(hr|gm|manager|admin)|hr view/.test(t)) { setRole("hr"); return { text: "🧑‍💼 Viewing as HR / GM — every person and department is visible.", fn: "Role", skill: "role" }; }
  // Laws: only from the checked list, for every role (the documents are public). Never from the model.
  { const n = await legalList(t, ctx.lang); if (n) return { ...n, skill: "legal-list" }; }
  if (isLawQuestion(raw)) return { ...(await legalDocsSkill(raw)), skill: "legal-docs" };
  const c = { t, raw, today, dept: /^\W*hr reports?\W*$/.test(t) ? null : deptOf(t), line: lineOf(t), kind: kindOf(t), month: monthIn(t, today), page: ctx.page, lang: ctx.lang };
  const named = await personIn(raw);
  const worker = v.role === "worker";
  const mine = W.my.test(t) || (worker && !named);
  const meP = mine ? (await wfAll()).find((p) => p.no === v.me) : null;
  const person = named || meP;
  const deny = (what) => ({ text: `🔒 As a worker you can only see your own records${what ? ` — not ${what}` : ""}. Ask "my payslip", "my leave balance", "my attendance", "my contract" or "my benefits".`, fn: "Permissions", skill: "deny" });
  if (worker && named && named.no !== v.me) return deny(`${named.name_en}'s data`);
  const run = async (skill, fn) => { const r = await fn(); return r ? { ...r, skill } : null; };
  if (/new joiner|new hire|newly joined|who joined|joined this (month|week)|បុគ្គលិកថ្មី|新员工|nhân viên mới|bagong empleyado|pekerja baru/.test(t) && !c.dept && !c.line) return null; // hr-pa.js newJoiners

  if (person && (named || mine)) {
    { const r = await run("person-visa", async () => personVisa({ ...c, L: c.lang || "en" }, person)); if (r) return r; }
    if (W.pay.test(t)) return { skill: "person-pay", person, defer: true };
    if (W.leave.test(t) && !W.resign.test(t)) return run("leave-balance", () => leaveBalanceSkill(c, person));
    if (W.att.test(t) || W.ot.test(t)) return run("person-attendance", () => personAttendanceSkill(c, person));
    if (W.benefit.test(t)) return run("benefit", () => benefitSkill(c, person));
    if (W.resign.test(t)) return run("my-resign", () => myResignSkill(c, person));
    if (W.team.test(t)) return run("my-team", () => myTeamSkill(c, person.no));
    return run("profile", () => profileSkill(c, person));
  }
  if (worker) {
    if (W.calendar.test(t)) return run("calendar", () => calendarSkill(c));
    if (W.settings.test(t)) return run("settings", () => settingsSkill(c));
    if (W.benefit.test(t)) return run("benefit", () => benefitSkill(c, null));
    return deny("company-wide figures");
  }
  if (W.team.test(t)) return run("my-team", () => myTeamSkill(c, v.me));
  { const r = await run("records", () => hrRecords(c)); if (r) return r; }
  if (W.resignPay.test(t) || W.otPermit.test(t)) return null;
  const mk = ministryKind(t, ctx.page);
  if (mk) { const r = await run("ministry-tasks", () => ministrySkill(raw, mk, ctx.lang)); if (r) return r; }
  if (!/fwcms|lacms/.test(t) && (W.hch.test(t) || (W.hchWeak.test(t) && !/visa|passport|permit|contract|evaluat|payroll|payslip|salary|leave|probation|nssf|training|certificate|course|បណ្តុះបណ្តាល|培训|đào tạo|pagsasanay|latihan/.test(t)))) return run("compliance-hub", () => complianceHubSkill(c));
  if (/fwcms/.test(t)) return run("fwcms", () => ministrySkill(raw, "all", ctx.lang));
  if (/\bquota\b/.test(t)) return run("fwcms", () => ministrySkill(raw, "status", ctx.lang));
  if (W.fwcms.test(t)) return run("fwcms", () => govSkill(c, "fwcms"));
  if (W.lacms.test(t)) return run("lacms", () => ministrySkill(raw, "all", ctx.lang));
  if (W.nssf.test(t)) return run("nssf", () => nssfSkill(c));
  if (W.idcard.test(t)) return run("idcard", () => idCardSkill(c));
  if (W.recruit.test(t)) return run("recruitment", () => recruitmentSkill(c));
  if (W.payrollRuns.test(t)) return run("payroll-runs", () => payrollRunsSkill(c));
  if (W.payrollBill.test(t)) return run("payroll-bill", () => payrollBillSkill(c));
  if (W.permits.test(t)) return run("permits", () => permitsAllSkill(c));
  if (W.reports.test(t)) return run("reports", () => reportsSkill(c));
  if (W.resign.test(t)) return run("resign", () => resignSkill(c));
  if (W.contract.test(t) && !W.benefit.test(t)) return run("contracts", () => contractSkill(c));
  if (W.benefit.test(t)) return run("benefit", () => benefitSkill(c, null));
  if (W.perf.test(t) && !/gate|skill test/.test(t)) return run("perf", () => perfSkill(c));
  if (W.review.test(t)) return run("attendance-review", () => attendanceReviewSkill(c));
  if (W.ot.test(t)) return run("ot", () => otSkill(c));
  if (/absent|absence|not at work|did not come|didn't come|no.?show|អវត្តមាន|មិនបានមក|缺勤|没来|vắng|liban|hindi pumasok|tidak hadir/.test(t) && !/\blate\b|early|យឺត|迟到|早退/.test(t)) return run("absent", () => absentSkill(c));
  if (W.att.test(t) && (c.dept || c.line || !/^\s*(who (is|came in) )?late today\??\s*$/.test(t))) return run("attendance", () => attendanceSkill(c));
  if (/leave (management|report|this month|last month|taken|summary|balance)|annual leave/.test(t)) return run("leave-mgmt", () => leaveMgmtSkill(c));
  if (W.training.test(t) && (c.dept || c.line)) return run("training", () => trainingDeptSkill(c));
  if (W.calendar.test(t) && !/fire drill/.test(t)) return run("calendar", () => calendarSkill(c));
  if (W.settings.test(t)) return run("settings", () => settingsSkill(c));
  if (/employee (profile|information|master|data)|workforce (summary|master)|profile summary|staff (list|summary|information)|ព័ត៌មានបុគ្គលិក|员工(信息|资料)|thông tin nhân viên|maklumat pekerja/.test(t)) return run("headcount", () => headcountSkill(c));
  if (W.headcount.test(t) && (c.dept || c.line || c.kind || /female|male|women|\bmen\b|foreign|ស្រី|ប្រុស|女|男|外籍/.test(t))) return run("headcount", () => headcountSkill(c));
  return null;
}

export const SKILL_HELP = "I answer from every HR function: headcount, a person's profile, contracts (Probation / Intern / FDC / UDC), resignations, recruitment, ID cards, NSSF, attendance (late / early / absent by line), the review center, OT, leave and balances, training gaps, evaluations, benefits by contract type, visas, passports, work permits and the foreign quota, pay grades and allowances, skill grades, job titles, interviews, onboarding files, face machines and cameras, the HR task list, FWCMS / LACMS, payroll, payroll bills, incentive, permits, resign payments, TOS, HR reports (turnover), the HR Calendar and shifts, and the HR Compliance Hub (deadlines, document expiry, and 'find the Prakas on …' from the Legal Documents list).";
