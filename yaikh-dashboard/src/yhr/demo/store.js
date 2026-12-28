/* HR demo store (Gamini 2026-12-28): one set of sample data behind every card of the HR home, so what the employee
 * submits is what HR approves, and the balance, the payroll and the payslip follow. TEST FACTORY CO LTD, made-up people.
 * Kept in this browser only (localStorage), nothing is sent to a server. "Reset demo" puts the sample data back; it also
 * starts fresh on a new day, because the sample dates are counted from today.
 * Pay, NSSF, tax and notice periods come from the pages that already hold those rules (payroll-calc, my-resignation). */
import { useSyncExternalStore } from "react";
import { payLine, totalsOf, nssfFor, DEFAULT_RATE, BASE_HOURS, r2 } from "../payroll-calc";
import { noticeRule } from "../my-resignation";

const KEY = "yai-yhr-demo-1";
export const HR = "Phan Vanna";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pp = () => new Date(Date.now() + 7 * 3600e3); // Phnom Penh time
export const today = () => pp().toISOString().slice(0, 10);
export const clock = () => pp().toISOString().slice(11, 16);
export const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const dow = (d) => new Date(`${d}T00:00:00Z`).getUTCDay();
export const fmt = (d) => (d ? `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : "—");
export const fmtDay = (d) => `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dow(d)]} ${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
export const ymOf = (d) => d.slice(0, 7);
export const ymAdd = (ym, n) => { const t = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1)); return t.toISOString().slice(0, 7); };
export const ymLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const lastDay = (ym) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();

// Same dates as yaikh-com/components/task/cambodia-holidays.ts; lunar and 2027 dates wait for the official calendar.
const HOLIDAYS = `2026-01-01 New Year's Day|2026-01-07 Victory over Genocide|2026-03-08 International Women's Day|2026-04-14 Khmer New Year|2026-04-15 Khmer New Year|2026-04-16 Khmer New Year|2026-05-01 Labour Day|2026-05-04 Visak Bochea|2026-05-05 Royal Plowing Ceremony|2026-05-14 King's Birthday|2026-06-18 King Mother's Birthday|2026-09-24 Constitution Day|2026-10-10 Pchum Ben|2026-10-11 Pchum Ben|2026-10-12 Pchum Ben|2026-10-15 Commemoration of King Father|2026-10-29 King's Coronation Day|2026-11-09 Independence Day|2026-11-23 Water Festival|2026-11-24 Water Festival|2026-11-25 Water Festival|2026-12-29 Peace Day|2027-01-01 New Year's Day|2027-01-07 Victory over Genocide|2027-03-08 International Women's Day|2027-04-14 Khmer New Year|2027-04-15 Khmer New Year|2027-04-16 Khmer New Year|2027-05-01 Labour Day|2027-05-14 King's Birthday|2027-05-20 Visak Bochea|2027-05-24 Royal Plowing Ceremony|2027-06-18 King Mother's Birthday|2027-09-24 Constitution Day|2027-09-29 Pchum Ben|2027-09-30 Pchum Ben|2027-10-01 Pchum Ben|2027-10-15 Commemoration of King Father|2027-10-29 King's Coronation Day|2027-11-09 Independence Day|2027-11-12 Water Festival|2027-11-13 Water Festival|2027-11-14 Water Festival|2027-12-29 Peace Day`
  .split("|").map((x) => ({ date: x.slice(0, 10), name: x.slice(11), confirm: x >= "2027" || /Visak|Plowing|Pchum|Water/.test(x) }));

export const LEAVE_TYPES = [["annual", "Annual leave"], ["sick", "Sick leave"], ["special", "Special leave (family)"], ["unpaid", "Unpaid leave"]];
export const leaveName = (k) => (LEAVE_TYPES.find((t) => t[0] === k) || [k, k])[1];
export const SHIFTS = { Day: ["07:00", "16:00"], Office: ["08:00", "17:00"], Night: ["19:00", "04:00"] };
export const DEPTS = ["Cutting", "Sewing", "Quality", "Packing", "Warehouse", "Maintenance", "Admin", "HR", "Security"];
export const POSITIONS = { "Sewing Operator": ["Sewing", 210], "Cutter": ["Cutting", 210], "Quality Controller": ["Quality", 300], "Packing Worker": ["Packing", 210], "Warehouse Worker": ["Warehouse", 210], "Mechanic": ["Maintenance", 320], "HR Officer": ["HR", 520] };

/* ── sample data ─────────────────────────────────────────────────────────────────────────────── */
// id, name, sex, dept, line, position, hire, basic, contract, annual leave [entitled, used], shift, leader
const PEOPLE = [
  ["EMP-0001", "Sok Chanthea", "F", "Sewing", "L01", "Sewing Operator", "2024-03-01", 210, "UDC", [18, 6], "Day", "EMP-0002"],
  ["EMP-0002", "Long Sophal", "M", "Sewing", "L01", "Sewing Leader", "2021-07-15", 385, "UDC", [19, 9], "Day", "EMP-0004"],
  ["EMP-0003", "Pich Sreymom", "F", "Sewing", "L01", "Sewing Operator", "2023-05-10", 218, "UDC", [19, 11], "Day", "EMP-0002"],
  ["EMP-0004", "Chhay Vanna", "M", "Sewing", "L02", "Sewing Supervisor", "2018-02-14", 700, "UDC", [20, 8], "Day", "EMP-0020"],
  ["EMP-0005", "Meas Bopha", "F", "Sewing", "L01", "Sewing Operator", "2025-08-04", 210, "FDC", [18, 4], "Day", "EMP-0002"],
  ["EMP-0006", "Chea Ratha", "M", "Sewing", "L02", "Sewing Operator", "2024-11-18", 212, "FDC", [18, 13], "Day", "EMP-0004"],
  ["EMP-0007", "Heng Sreyleak", "F", "Sewing", "L02", "Sewing Operator", "2022-01-05", 224, "UDC", [19, 7], "Day", "EMP-0004"],
  ["EMP-0008", "Pen Sokha", "F", "Cutting", "", "Cutter", "2024-12-02", 210, "UDC", [18, 5], "Day", "EMP-0009"],
  ["EMP-0009", "Ouk Pisey", "F", "Cutting", "", "Cutting Leader", "2022-06-12", 350, "UDC", [19, 10], "Day", "EMP-0020"],
  ["EMP-0010", "Kong Samnang", "M", "Cutting", "", "Spreader", "2025-04-21", 210, "FDC", [18, 9], "Day", "EMP-0009"],
  ["EMP-0011", "Nhem Malis", "F", "Quality", "", "Quality Controller", "2026-01-12", 300, "FDC", [18, 3], "Day", "EMP-0012"],
  ["EMP-0012", "Keo Leakhena", "F", "Quality", "", "Quality Supervisor", "2020-04-11", 450, "UDC", [20, 12], "Day", "EMP-0020"],
  ["EMP-0013", "Chan Dara", "M", "Packing", "", "Packing Worker", "2025-10-01", 210, "FDC", [18, 6], "Day", "EMP-0014"],
  ["EMP-0014", "Sim Kosal", "M", "Packing", "", "Packing Leader", "2021-03-22", 360, "UDC", [19, 14], "Day", "EMP-0020"],
  ["EMP-0015", "Ly Navy", "F", "Warehouse", "", "Warehouse Worker", "2025-02-17", 210, "FDC", [18, 8], "Day", "EMP-0020"],
  ["EMP-0016", "Phan Vuthy", "M", "Maintenance", "", "Mechanic", "2022-03-01", 320, "UDC", [19, 5], "Day", "EMP-0020"],
  ["EMP-0017", "Yim Rithy", "M", "Admin", "", "Admin Officer", "2024-07-08", 420, "FDC", [18, 7], "Office", "EMP-0020"],
  ["EMP-0018", "Cheng Srey Geach", "F", "HR", "", "HR Officer", "2020-10-05", 520, "UDC", [20, 9], "Office", "EMP-0019"],
  ["EMP-0019", HR, "F", "HR", "", "HR Manager", "2019-03-04", 1200, "UDC", [20, 6], "Office", "EMP-0020"],
  ["EMP-0020", "Oum Visal", "M", "Admin", "", "Factory Manager", "2017-06-01", 1500, "UDC", [21, 10], "Office", ""],
  ["EMP-0021", "Yim Makara", "M", "Security", "", "Security Leader", "2021-11-23", 350, "UDC", [19, 8], "Night", "EMP-0017"],
];
const seeded = (s) => { let h = 7; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
const plus = (hm, m) => { const t = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)) + m; return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(((t % 60) + 60) % 60).padStart(2, "0")}`; };

function seed() {
  const d0 = today();
  const holi = new Set(HOLIDAYS.map((h) => h.date));
  const work = (d) => dow(d) !== 0 && !holi.has(d);
  const back = (n) => { let d = d0; let k = 0; while (k < n) { d = addDays(d, -1); if (work(d)) k += 1; } return d; }; // n working days ago
  const ahead = (n) => { let d = d0; let k = 0; while (k < n) { d = addDays(d, 1); if (work(d)) k += 1; } return d; };
  const people = PEOPLE.map(([id, name, sex, dept, line, pos, hire, basic, contract, al, shift, leader]) => ({
    id, name, sex, dept, line, pos, hire, basic, contract, al: { entitled: al[0], used: al[1] }, shift, leader, status: "Active",
    face: id !== "EMP-0013", card: id === "EMP-0013" ? "To print" : "Issued", nssf: true,
    allow: { att: 10, transport: 7, meal: pos.includes("Manager") ? 0 : 5, seniority: Math.min(11, Math.max(0, Number(d0.slice(0, 4)) - Number(hire.slice(0, 4)))) },
  }));
  const missDay = back(1);
  const lateMissDay = back(2);
  const scans = {};
  for (let k = 10; k >= 0; k -= 1) {
    const d = k === 0 ? d0 : back(k);
    if (k === 0 && !work(d)) continue;
    people.forEach((p) => {
      const n = seeded(p.id + d);
      if (k === 0 && p.id === "EMP-0001") return; // today's scan is done live on Daily Presence
      if (n % 23 === 0 && !["EMP-0001", "EMP-0002"].includes(p.id)) return; // absent
      const [a, b] = SHIFTS[p.shift];
      const late = n % 17 === 0;
      const row = { in: plus(a, late ? 9 + (n % 14) : -(3 + (n % 14))), out: k === 0 ? "" : plus(b, 1 + (n % 12)) };
      if (p.id === "EMP-0001" && d === missDay) row.out = "";
      if (p.id === "EMP-0010" && d === lateMissDay) row.in = "";
      if (k === 0 && row.in > clock()) return; // not at the gate yet
      scans[`${p.id}|${d}`] = row;
    });
  }
  const ym = ymOf(d0);
  const prev = ymAdd(ym, -1);
  return {
    v: 1, day: d0, n: 100, me: "EMP-0001", people, scans, holidays: HOLIDAYS,
    applicants: [
      { id: "APP-031", name: "Sam Sreyneang", sex: "F", age: 23, pos: "Sewing Operator", from: "Kampong Cham", exp: "2 years, sewing line", stage: "Applied", at: addDays(d0, -1), cv: null, idCard: null, profile: null },
      { id: "APP-030", name: "Touch Borey", sex: "M", age: 28, pos: "Mechanic", from: "Kandal", exp: "4 years, sewing machines", stage: "Profile ready", at: addDays(d0, -3), cv: "CV_Touch_Borey.pdf", idCard: "ID_card_front.jpg", profile: { name: "Touch Borey", sex: "M", birth: "1998-05-17", idNo: "SAMPLE-0030", phone: "012 000 030", province: "Kandal", pos: "Mechanic", basic: 320 } },
      { id: "APP-029", name: "Nov Channary", sex: "F", age: 21, pos: "Packing Worker", from: "Takeo", exp: "First job", stage: "Passed", at: addDays(d0, -5), cv: "CV_Nov_Channary.pdf", idCard: "ID_card_front.jpg", profile: { name: "Nov Channary", sex: "F", birth: "2005-02-09", idNo: "SAMPLE-0029", phone: "012 000 029", province: "Takeo", pos: "Packing Worker", basic: 210 } },
    ],
    contracts: people.slice(0, 1).concat(people.filter((p) => ["EMP-0013", "EMP-0011"].includes(p.id))).map((p, i) => ({ id: `CON-${210 + i}`, emp: p.id, name: p.name, pos: p.pos, dept: p.dept, type: p.contract, start: p.hire, end: p.contract === "FDC" ? addDays(p.hire, 729) : "", basic: p.basic, status: "Signed", signed: p.hire })),
    missing: [{ id: "MISS-90", emp: "EMP-0010", date: lateMissDay, which: "in", time: "06:55", reason: "The gate was crowded, my face was not read", status: "Pending", cam: false, at: `${lateMissDay} 16:20` }],
    leave: [
      { id: "LV-90", emp: "EMP-0006", type: "annual", from: ahead(4), to: ahead(5), days: 2, reason: "Family ceremony in my village", status: "Pending", at: d0 },
      { id: "LV-89", emp: "EMP-0008", type: "sick", from: back(3), to: back(3), days: 1, reason: "Fever, medical certificate attached", status: "Approved", by: HR, at: back(3) },
      { id: "LV-88", emp: "EMP-0001", type: "annual", from: back(24), to: back(23), days: 2, reason: "Visit my parents", status: "Approved", by: HR, at: back(28) },
      { id: "LV-87", emp: "EMP-0014", type: "annual", from: back(9), to: back(9), days: 1, reason: "House repair", status: "Rejected", by: HR, note: "Shipment day, please choose another date", at: back(12) },
    ],
    ot: [
      { id: "OT-90", emp: "EMP-0007", date: d0, hours: 2, reason: "Finish order for shipment", status: "Pending", at: d0 },
      { id: "OT-89", emp: "EMP-0001", date: back(4), hours: 2, reason: "Line L01 target", status: "Approved", by: HR, at: back(4) },
      { id: "OT-88", emp: "EMP-0003", date: back(4), hours: 2, reason: "Line L01 target", status: "Approved", by: HR, at: back(4) },
    ],
    resign: [{ id: "RS-20", emp: "EMP-0015", reason: "Moving to another province", note: "", notice: 10, last: addDays(d0, 12), status: "Pending", at: addDays(d0, -1), checks: {} }],
    temp: [{ id: "TW-12", emp: "EMP-0014", dept: "Packing", count: 6, from: ahead(3), to: ahead(9), reason: "Peak packing week", status: "Pending", at: addDays(d0, -1) }],
    warnings: [{ id: "WR-08", emp: "EMP-0006", level: "Verbal", reason: "Late 3 times this month", date: back(6), by: "Chhay Vanna", ack: true }],
    entries: [
      { id: "BD-40", emp: "EMP-0001", ym, kind: "benefit", name: "Quality bonus", amount: 8 },
      { id: "BD-41", emp: "EMP-0010", ym, kind: "deduction", name: "Lost ID card", amount: 2 },
    ],
    payroll: { [ym]: { status: "Draft" }, [prev]: { status: "Approved", at: `${ymAdd(ym, 0)}-05`, by: HR } },
    evals: [{ id: "EV-15", emp: "EMP-0007", period: ymLabel(prev), scores: [4, 5, 4, 4, 5], note: "Fast learner, helps new operators", status: "Pending", by: "Chhay Vanna" }],
    training: [
      { id: "TR-1", title: "Fire safety and evacuation", when: ahead(2), room: "Canteen", who: ["EMP-0001", "EMP-0003", "EMP-0005", "EMP-0010"], done: [] },
      { id: "TR-2", title: "Quality basics for new operators", when: ahead(6), room: "Training room 1", who: ["EMP-0005", "EMP-0011"], done: [] },
      { id: "TR-3", title: "Safe use of the cutting knife", when: back(5), room: "Cutting floor", who: ["EMP-0008", "EMP-0010"], done: ["EMP-0008", "EMP-0010"] },
    ],
    settings: { camFirst: true, approver: { leave: HR, ot: "Cheng Srey Geach", missing: "Cheng Srey Geach", resign: HR, payroll: "Oum Visal", temp: HR }, payDay: 10, rate: DEFAULT_RATE, otCap: 2, company: "TEST FACTORY CO LTD" },
    log: [
      { at: "08:12", day: d0, who: "Chea Ratha", text: "asked for 2 days of annual leave", card: "leave-management" },
      { at: "07:58", day: d0, who: "Kong Samnang", text: "asked to correct a missing scan", card: "attendance-review" },
      { at: "16:40", day: addDays(d0, -1), who: "Ly Navy", text: "asked to resign", card: "resign-requests" },
      { at: "15:05", day: addDays(d0, -1), who: "Sim Kosal", text: "asked for 6 temporary workers", card: "activity-hub" },
    ],
  };
}

/* ── store ───────────────────────────────────────────────────────────────────────────────────── */
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.day === today()) return s; } catch { /* new visitor or no storage */ } return seed(); };
let S = load();
const subs = new Set();
const save = (next) => { S = next; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* no storage: this tab only */ } subs.forEach((f) => f()); };
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) { S = load(); subs.forEach((f) => f()); } }); // employee and HR in two tabs
export const useHr = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => S);
export const getHr = () => S;
export const onHrChange = (f) => { subs.add(f); return () => subs.delete(f); }; // the HR PA's chips and Task list
/** change(draft => void, who, text, card): edits a copy, writes the activity line, saves. */
export function change(fn, who, text, card) {
  const d = JSON.parse(JSON.stringify(S));
  const out = fn(d);
  if (text) d.log = [{ at: clock(), day: today(), who, text: typeof text === "function" ? text(d) : text, card }, ...d.log].slice(0, 80);
  save(d);
  return out;
}
export const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;
export const newId = (d, p) => { d.n += 1; return `${p}-${d.n}`; };
export const resetDemo = () => save(seed());

/* ── readings ────────────────────────────────────────────────────────────────────────────────── */
export const person = (s, id) => s.people.find((p) => p.id === id) || { id, name: id, dept: "", pos: "", al: { entitled: 0, used: 0 }, allow: {}, shift: "Day" };
export const isWork = (s, d) => dow(d) !== 0 && !s.holidays.some((h) => h.date === d);
export const holidayOn = (s, d) => s.holidays.find((h) => h.date === d);
export const workDays = (s, from, to) => { let n = 0; for (let d = from; d <= to && n < 120; d = addDays(d, 1)) if (isWork(s, d)) n += 1; return n; };
export const alOf = (s, id) => {
  const p = person(s, id);
  const pending = s.leave.filter((l) => l.emp === id && l.type === "annual" && l.status === "Pending").reduce((a, l) => a + l.days, 0);
  return { ...p.al, pending, left: p.al.entitled - p.al.used };
};
export const onLeave = (s, id, d) => s.leave.find((l) => l.emp === id && l.status === "Approved" && l.from <= d && l.to >= d);
export const scanOf = (s, id, d) => s.scans[`${id}|${d}`];
export const active = (s) => s.people.filter((p) => p.status !== "Left");
/** One person's day: Present / Late / Missing scan / On leave / Absent / Not yet / Day off. */
export function dayState(s, p, d) {
  if (onLeave(s, p.id, d)) return "On leave";
  const x = scanOf(s, p.id, d);
  if (!isWork(s, d) && !x) return "Day off";
  if (d < p.hire) return "Day off";
  if (!x || (!x.in && !x.out)) return d >= today() ? "Not yet" : "Absent";
  if (!x.in || (!x.out && d < today())) return "Missing scan";
  return x.in > plus(SHIFTS[p.shift][0], 5) && p.shift !== "Night" ? "Late" : "Present";
}
export const lastWorkDays = (s, n) => { const out = []; for (let d = today(), k = 0; out.length < n && k < 40; d = addDays(d, -1), k += 1) if (isWork(s, d) || d === today()) out.push(d); return out; };
export const otRate = (s, d) => (isWork(s, d) ? 1.5 : 2); // 150% on a working day, 200% on Sunday and public holidays
export const otPay = (s, o) => r2((person(s, o.emp).basic / BASE_HOURS) * otRate(s, o.date) * o.hours);

export const PAY_FIELDS = ["benefit", "deduction"];
/** The month's pay for one person, from approved OT and leave plus the entries HR added. */
export function payOf(s, p, ym) {
  const mine = (list) => list.filter((x) => x.emp === p.id && x.status === "Approved");
  const ot = mine(s.ot).filter((o) => ymOf(o.date) === ym);
  const sum = (f) => ot.filter(f).reduce((a, o) => a + o.hours, 0);
  const unpaid = mine(s.leave).filter((l) => l.type === "unpaid" && ymOf(l.from) === ym).reduce((a, l) => a + l.days, 0);
  const entries = s.entries.filter((e) => e.emp === p.id && e.ym === ym);
  const total = (k) => r2(entries.filter((e) => e.kind === k).reduce((a, e) => a + Number(e.amount), 0));
  const line = payLine(
    { no: p.id, name_en: p.name, sex: p.sex, section: p.dept, line: p.line, position: p.pos, hire_date: p.hire },
    { base_salary_usd: p.basic, attendance_bonus_usd: p.allow.att, seniority_usd: p.allow.seniority, transport_usd: p.allow.transport, meal_usd: p.allow.meal },
    { att: { absent_days: unpaid, late_min: 0, early_min: 0, ot150_h: sum((o) => isWork(s, o.date)), ot_sun_h: sum((o) => !isWork(s, o.date) && !holidayOn(s, o.date)), ot_hol_h: sum((o) => !!holidayOn(s, o.date)), ot_night_h: 0 }, one_time_bonus: total("benefit"), other_deduction: total("deduction") },
    ym, s.settings.rate,
  );
  return { ...line, id: p.id, entries };
}
export const payable = (s, ym) => active(s).filter((p) => ymOf(p.hire) <= ym);
/** Lines of a month: the ones kept at "Calculate" once calculated, live figures before that. */
export const payLines = (s, ym) => (s.payroll[ym] && s.payroll[ym].lines) || payable(s, ym).map((p) => payOf(s, p, ym));
export { totalsOf, nssfFor, noticeRule };
export const tenure = (p) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(p.hire)) / 864e5));
export const noticeOf = (p) => noticeRule(p.contract === "Probation" ? "probation" : p.contract === "FDC" ? "fdc" : "udc", tenure(p));

/** What waits for HR: the numbers on the cards. */
export function pending(s) {
  const n = (list) => list.filter((x) => x.status === "Pending" || x.status === "In review").length;
  const ym = ymOf(today());
  const pay = (s.payroll[ym] || {}).status;
  return {
    "leave-management": n(s.leave), "ot-management": n(s.ot), "attendance-review": n(s.missing), "ai-cam": s.missing.filter((m) => m.status === "Pending" && !m.cam).length,
    "resign-requests": n(s.resign), "activity-hub": n(s.temp), "recruitment": s.applicants.filter((a) => a.stage !== "Hired" && a.stage !== "Not passed").length,
    "contract-center": s.contracts.filter((c) => c.status !== "Signed").length, "id-card-hub": s.people.filter((p) => p.card !== "Issued" && p.status !== "Left").length,
    "face-id-center": s.people.filter((p) => !p.face && p.status !== "Left").length, "payroll-approval": pay === "Calculated" ? 1 : 0, "performance-evaluation": n(s.evals),
    "nssf-management": s.people.filter((p) => !p.nssf && p.status !== "Left").length,
  };
}
