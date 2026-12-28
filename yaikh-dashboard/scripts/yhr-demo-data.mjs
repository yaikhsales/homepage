/* Makes src/yhr/demo/factory.json: the 370 made-up people of TEST FACTORY CO LTD and their HR records, taken from the demo
 * APIs the older HR pages read (Gamini 2026-12-28: "move all 370 people data into the new YHR").
 *   node scripts/yhr-demo-data.mjs <folder with the saved API answers>
 * Rows are short arrays; the order of the fields is the order in src/yhr/demo/store.js (seed). Dates are the real sample dates
 * of day `d0`; the store moves them along with today. No phone, e-mail, birth date or ID number of an employee is kept. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = process.argv[2];
const J = (n) => JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), "utf8"));
const wf = J("workforce-master_status_active").items, hub = J("hr-attendance_hub_1_from_2026-12-14_to_2026-12-28"), otj = J("hr-attendance_ot_1_from_2026-12-01_to_2026-12-28");
const d0 = hub.today;
const day = (iso) => Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) / 864e5;
const D0 = day(d0);
const rel = (iso) => (iso ? day(iso) - D0 : null); // days from d0
const short = (no) => String(no).replace(/^EMP-2026-/, "");
const holi = new Set(J("hr-attendance").holidays.map((h) => h.date));
const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const isWork = (n) => new Date(n * 864e5).getUTCDay() !== 0 && !holi.has(iso(n));
const back = (date) => { let k = 0; for (let n = D0; n > day(date); n -= 1) if (isWork(n)) k += 1; return k; }; // working days before d0
const by = (list, k) => new Map(list.map((x) => [x[k], x]));
const uniq = () => { const a = []; const m = new Map(); return { a, i: (x) => { const v = x || ""; if (!m.has(v)) { m.set(v, a.length); a.push(v); } return m.get(v); } }; };

/* contract type as EmployeeMaster.contractKind shows it */
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/yhr/EmployeeMaster.js"), "utf8");
const PRODUCTION = new Set(src.match(/const PRODUCTION = new Set\(\[([^\]]*)\]/)[1].match(/"[^"]+"/g).map((x) => x.slice(1, -1)));
const kind = (p) => {
  const t = String(p.contract_type || "").toLowerCase(), months = (D0 - day(p.hire_date)) / 30.44, office = !PRODUCTION.has(p.section) && p.section !== "Security";
  if (t === "internship" || (office && months < 12 && /clerk|assistant|merch|admin|officer|staff/i.test(`${p.position || ""} ${p.role || ""}`) && !/manager|supervisor|head/i.test(p.position || "") && hash(`intern${p.no}`) % 2 === 0)) return "Intern";
  if (t === "probation") return "Probation";
  if (t === "undefined" || t === "udc" || !/fixed|fdc/.test(t) || months > 24 || (months > 6 && hash(`fdc${p.no}`) % 4 !== 0)) return "UDC";
  return "FDC";
};
const addMonths = (s, m) => { const x = new Date(`${s}T00:00:00Z`); x.setUTCMonth(x.getUTCMonth() + m); return x.toISOString().slice(0, 10); };

/* people */
const H = by(hub.people, "no"), BP = by(J("benefit-profiles").items, "employee_no"), LV = J("hr-leave_register_2026"), BAL = by(LV.balances, "no"), CT = by(J("contracts").items, "employee_no");
const CARD = by(J("hr-idcards").items, "employee_no"), PAY = new Map(J("hr-benefit-people").departments.flatMap((d) => d.people).map((p) => [p.no, p]));
const depts = hub.departments.map((d) => d.name), titles = uniq();
const sup = new Map(); LV.items.forEach((l) => { if (l.supervisor?.no && H.has(l.supervisor.no) && l.supervisor.no !== l.employee_no) sup.set(l.employee_no, l.supervisor.no); });
const all = hub.people;
const title = (t) => all.find((p) => p.title === t)?.no;
const GM = title("General Manager"), FM = title("Factory Manager"), PM = title("Production Manager");
const rank = (p) => (/General Manager/.test(p.title) ? 5 : /Factory Manager/.test(p.title) ? 4 : /Manager/.test(p.title) ? 3 : /Supervisor/.test(p.title) ? 2 : /Leader/.test(p.title) ? 1 : 0);
const leaderOf = (p) => {
  if (p.no === GM) return "";
  if (p.no === FM) return GM;
  const s = sup.get(p.no) && H.get(sup.get(p.no));
  if (s && rank(s) > rank(p)) return s.no; // the supervisor who signs their leave
  const near = all.filter((q) => q.no !== p.no && q.dept === p.dept && rank(q) > rank(p)).sort((a, b) => (b.line === p.line) - (a.line === p.line) || rank(a) - rank(b));
  return (near[0] || H.get(["Sewing", "Cutting", "Packing & Finishing", "Warehouse", "Production"].includes(p.dept) && rank(p) < 3 ? PM : FM)).no;
};
const shift = new Map(); hub.late.forEach((x) => shift.set(x.no, x.shift_start === "08:00" ? "Office" : "Day")); otj.actuals.forEach((x) => shift.set(x.no, { day: "Day", office: "Office", night: "Night" }[x.shift]));
const officeDept = (d) => ["HR", "Merchandising", "Accounting", "Shipping", "Admin", "Security", "Management", "Planning", "IT", "Compliance"].includes(d);
const people = wf.sort((a, b) => a.no.localeCompare(b.no)).map((p) => {
  const h = H.get(p.no), b = BP.get(p.no) || {}, al = BAL.get(p.no).annual, c = CARD.get(p.no), k = kind(p), ct = CT.get(p.no), x = PAY.get(p.no);
  const known = ["attendance_bonus_usd", "transport_usd", "meal_usd", "seniority_usd", "rice_allowance_usd"].map((f) => Number(b[f] || 0));
  const other = Math.max(0, Math.round((x ? x.total - x.basic : 0) - known.reduce((a, n) => a + n, 0)));
  const end = k === "UDC" ? "" : ct?.end || (k === "Intern" ? addMonths(p.hire_date, 6) : k === "Probation" ? addMonths(p.hire_date, 2) : (() => { const e = addMonths(p.hire_date, 24); return e < d0 ? addMonths(d0, 3 + (hash(p.no) % 9)) : e; })());
  return [short(p.no), p.name_en, p.name_kh === p.name_en ? "" : p.name_kh || "", p.sex, depts.indexOf(h.dept), h.line || "", titles.i(h.title), p.hire_date.slice(0, 10), Number(b.base_salary_usd || x?.basic || 210), k, Math.max(al.entitled, al.taken), al.taken,
    shift.get(p.no) || (officeDept(h.dept) ? "Office" : "Day"), short(leaderOf(h)), p.nssf_no ? 1 : 0, c?.status === "issued" ? 2 : c?.status === "printed" ? 1 : 0, ...known, other, end, ct?.sign_state === "draft" ? 0 : 1];
});
const ix = new Map(people.map((p, i) => [`EMP-2026-${p[0]}`, i]));

/* leave: [person, type, from, to, days, status, reason, asked, decided by] */
const why = uniq(), who = uniq();
const leave = LV.items.filter((l) => l.status !== "cancelled" && ix.has(l.employee_no)).map((l) => {
  const last = l.chain[l.chain.length - 1];
  return [ix.get(l.employee_no), l.type, rel(l.from), rel(l.to), l.days, l.status.startsWith("pending") ? 0 : l.status === "approved" ? 1 : 2, why.i(/^[a-z]{4,8}$/.test(l.reason) ? "Personal matters" : l.reason), rel(l.chain[0]?.at || l.createdAt), l.status.startsWith("pending") ? -1 : who.i(last.by), l.status === "rejected" ? last.note || "" : ""].slice(0, l.status === "rejected" ? 10 : 9);
}).sort((a, b) => a[5] - b[5] || b[2] - a[2]);

/* overtime: [person, working days ago (or -1 - weeks for a Sunday), hours, status, reason] */
const ot = otj.requests.filter((o) => ix.has(o.employee_no)).map((o) => [ix.get(o.employee_no), isWork(day(o.date)) ? back(o.date) : -1 - Math.floor((D0 - day(o.date)) / 7), o.planned_h, { pending: 0, approved: 1, rejected: 2 }[o.status], why.i(o.reason)])
  .sort((a, b) => a[3] - b[3] || Math.max(0, a[1]) - Math.max(0, b[1]) || a[0] - b[0]);
const otPrev = Object.fromEntries(J("hr-attendance_payroll_2026-11").items.filter((x) => x.ot_h > 0 && ix.has(x.employee_no)).map((x) => [ix.get(x.employee_no), x.ot_h]));

/* gates: working days ago → late in, early out, absent */
const pack = (list, f) => { const o = {}; list.forEach((x) => { const k = back(x.date); if (k <= 10 && ix.has(x.no)) (o[k] = o[k] || []).push(f(x)); }); return o; };
const late = pack(hub.late, (x) => [ix.get(x.no), x.in]), early = pack(hub.early, (x) => [ix.get(x.no), x.out]), absent = pack(hub.absent, (x) => ix.get(x.no));
const missing = J("hr-attendance_review_missed_from_2026-12-07_to_2026-12-28").items.filter((m) => ix.has(m.employee_no) && isWork(day(m.date)))
  .map((m) => [ix.get(m.employee_no), back(m.date), m.missing === "IN" ? 1 : 0, m.time, why.i(m.reason.replace(" (demo test)", "")), { pending: 0, approved: 1, rejected: 2 }[m.status]]).sort((a, b) => a[5] - b[5] || a[1] - b[1]);

/* applicants */
const IV = by(J("interviews").items, "candidate_no");
const STAGE = { received: "Applied", interview: "Profile ready", talent_pool: "Talent pool", onboarding: "Passed", hired: "Hired", rejected: "Not passed", archived: "Not passed" };
const applicants = J("candidates").items.map((c) => {
  const iv = IV.get(c.no), f = c.form || {}, hit = c.employee_no || wf.find((p) => p.name_en === c.name_en && p.hire_date > "2026-12-01")?.no;
  return [c.no, c.name_en, c.name_kh || "", (hit && wf.find((p) => p.no === hit)?.sex) || c.sex || f.sex || "F", c.position, f.place_of_birth || "", STAGE[c.stage] || "Applied", rel(c.submitted_at || c.createdAt), (c.dob || f.dob || "").slice(0, 10), iv ? rel(iv.scheduled_at) : null, c.stage === "hired" && hit && ix.has(hit) ? short(hit) : ""];
}).sort((a, b) => ["Applied", "Profile ready", "Passed", "Talent pool", "Hired", "Not passed"].indexOf(a[6]) - ["Applied", "Profile ready", "Passed", "Talent pool", "Hired", "Not passed"].indexOf(b[6]) || b[7] - a[7]);

/* evaluations */
const E = J("hr-perf-evals"), crit = (e, k) => ((E.criteria_sets[e.type === "entry_interview" ? "interview" : e.part] || []).find((c) => c.key === k) || { en: k }).en, type = Object.fromEntries(E.types.map((t) => [t.key, t.en]));
const evals = E.items.map((e) => [e.no, e.employee_no && ix.has(e.employee_no) ? ix.get(e.employee_no) : -1, e.name_en, e.candidate?.sex || "F", e.dept || "", type[e.type] || e.type, rel(e.review_date), e.evaluator || "", Object.fromEntries(Object.entries(e.scores || {}).map(([k, v]) => [crit(e, k), v])), e.average, e.rating || "", e.comments || Object.values(e.score_comments || {})[0] || "",
  e.status.startsWith("pending") ? "Pending" : e.status === "returned" ? "Sent back" : "Approved"]).sort((a, b) => (a[12] === "Pending" ? 0 : 1) - (b[12] === "Pending" ? 0 : 1) || b[6] - a[6]);

/* training: [no, title, day, hours, room, trainer, over, people, people who came] */
const T = J("hr-training"), prog = by(T.programs, "key");
const training = T.sessions.map((s) => { const a = s.attendees.filter((x) => ix.has(x.employee_no)); return [s.no, prog.get(s.program)?.en || s.program, rel(s.date), `${s.start} – ${s.end}`, s.place, s.trainer, s.status === "done" ? 1 : 0, a.map((x) => ix.get(x.employee_no)), a.filter((x) => x.attended === true).map((x) => ix.get(x.employee_no))]; })
  .sort((a, b) => a[6] - b[6] || (a[6] ? b[2] - a[2] : a[2] - b[2]));

/* resignations: requests of today's staff, and the people who left in the last year */
const R = J("hr-resignations"), reason = Object.fromEntries(R.reasons.map((x) => [x.key, x.en]));
const resign = J("hr-resign-requests").items.filter((r) => r.status !== "cancelled").map((r) => [r.no, ix.get(r.employee_no), reason[r.reason] || r.reason, r.note === "Demo test" ? "" : r.note || "", rel(r.notice_date), rel(r.last_day), r.notice_days, r.status.startsWith("pending") ? "Pending" : r.status === "approved" ? "Approved" : "Rejected"]);
const left = R.items.filter((x) => x.last_day < d0).map((x) => [x.no, x.name_en, x.sex, x.department === "Finishing" ? "Packing & Finishing" : x.department === "QC" ? "Quality" : x.department, x.line || "", x.position, x.join_date, rel(x.last_day), x.confidential ? "Confidential" : reason[x.reason] || x.reason]);

const inc = J("hr-incentives_payroll_2026-12").items.filter((x) => ix.has(x.employee_no)).map((x) => [ix.get(x.employee_no), x.incentive_usd]);
const incPrev = J("hr-incentives_payroll_2026-11").items.filter((x) => ix.has(x.employee_no)).map((x) => [ix.get(x.employee_no), x.incentive_usd]);
const adj = J("hr-pay-adjustments_ym_2026-12").items.map((x) => [ix.get(x.employee_no), x.one_time_bonus, x.union_fee_1, x.note]);
const lateMonth = J("hr-attendance_payroll_2026-12").items.filter((x) => x.late >= 5 && ix.has(x.employee_no)).sort((a, b) => b.late - a.late || b.late_min - a.late_min).slice(0, 6).map((x) => [ix.get(x.employee_no), x.late]);

const out = { d0, depts, titles: titles.a, why: why.a, who: who.a, people, leave, ot, otPrev, late, early, absent, missing, applicants, evals, training, resign, left, inc, incPrev, adj, lateMonth };
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/yhr/demo/factory.json");
fs.writeFileSync(file, `{\n${Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
const P = people; let loops = 0; P.forEach((p) => { let q = p, n = 0; while (q[13] && n < 12) { q = P[ix.get(`EMP-2026-${q[13]}`)]; n += 1; } if (n >= 12) loops += 1; });
console.log(Object.entries(out).map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : typeof v === "object" ? Object.keys(v).length : v} (${JSON.stringify(v).length})`).join("\n"), "\nfile", fs.statSync(file).size, "leader loops", loops);
console.log("contracts", P.reduce((m, p) => ({ ...m, [p[9]]: (m[p[9]] || 0) + 1 }), {}), "to sign", P.filter((p) => !p[23]).length, "base", P.reduce((a, p) => a + p[8], 0), "other", P.filter((p) => p[21]).length, "team sizes", Object.entries(P.reduce((m, p) => ({ ...m, [p[13]]: (m[p[13]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5));
