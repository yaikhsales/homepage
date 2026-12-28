/* HR demo store (Gamini 2026-12-28): one set of sample data behind every card of the HR home, so what the employee
 * submits is what HR approves, and the balance, the payroll and the payslip follow. TEST FACTORY CO LTD, made-up people.
 * The 370 people and their records come from factory.json (scripts/yhr-demo-data.mjs), the same ones the older HR pages show.
 * Kept in this browser only (localStorage), nothing is sent to a server. "Reset demo" puts the sample data back; it also
 * starts fresh on a new day, because the sample dates move along with today.
 * Pay, NSSF, tax and notice periods come from the pages that already hold those rules (payroll-calc, my-resignation). */
import { useSyncExternalStore } from "react";
import { payLine, totalsOf, nssfFor, DEFAULT_RATE, BASE_HOURS, r2 } from "../payroll-calc";
import { noticeRule } from "../my-resignation";
import F from "./factory.json";

const KEY = "yai-yhr-demo-2";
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

export const LEAVE_TYPES = [["annual", "Annual leave"], ["sick", "Sick leave"], ["special", "Special leave (family)"], ["maternity", "Maternity leave"], ["unpaid", "Unpaid leave"]];
export const leaveName = (k) => (LEAVE_TYPES.find((t) => t[0] === k) || [k, k])[1];
export const SHIFTS = { Day: ["07:00", "16:00"], Office: ["08:00", "17:00"], Night: ["19:00", "04:00"] };
export const DEPTS = F.depts.map((d) => [d, F.people.filter((p) => F.depts[p[4]] === d).length]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); // the biggest first
/** Job title → [department, starting pay]: where most people with the title work, and the lowest basic among them. */
export const POSITIONS = Object.fromEntries(F.titles.map((t, i) => {
  const xs = F.people.filter((p) => p[6] === i); const n = {}; xs.forEach((p) => { n[p[4]] = (n[p[4]] || 0) + 1; });
  return [t, [F.depts[Object.keys(n).sort((a, b) => n[b] - n[a])[0]], Math.min(...xs.map((p) => p[8])), xs.length]];
}).sort((a, b) => b[1][2] - a[1][2]));
export const startPay = (pos) => (POSITIONS[pos] || [0, 210])[1];
const DIRECT = new Set(["Sewing", "Packing & Finishing", "Cutting", "Warehouse", "Production"]); // paid twice a month: $100 on the 25th, the rest on pay day

/* ── sample data ─────────────────────────────────────────────────────────────────────────────── */
const seeded = (s) => { let h = 7; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
const plus = (hm, m) => { const t = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)) + m; return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(((t % 60) + 60) % 60).padStart(2, "0")}`; };
const OPEN = ["Pending", "Approved", "Rejected"];

function seed() {
  const d0 = today(), D0 = F.d0, moved = d0 !== D0;
  const holi = new Set(HOLIDAYS.map((h) => h.date));
  const work = (d) => dow(d) !== 0 && !holi.has(d);
  const near = (d, step) => { let x = d; while (!work(x)) x = addDays(x, step); return x; };
  const walk = (from, n) => { let d = from; for (let k = Math.abs(n); k > 0;) { d = addDays(d, n < 0 ? -1 : 1); if (work(d)) k -= 1; } return d; }; // n working days away
  const last = near(d0, -1); // today, or the last working day before a Sunday or holiday
  const memo = {};
  const back = (n) => { if (!(n in memo)) memo[n] = walk(last, -n); return memo[n]; };
  const sunday = (n) => { let d = addDays(d0, -1); while (dow(d) !== 0) d = addDays(d, -1); return addDays(d, -7 * n); };
  /** A sample date n days from D0, moved along with today: close dates keep their distance in working days, far ones in days. */
  const mv = (n) => {
    if (n == null) return ""; const was = addDays(D0, n);
    if (!moved) return was;
    if (Math.abs(n) > 40 || !work(was)) return near(addDays(d0, n), n < 0 ? -1 : 1);
    let k = 0; for (let d = was; d !== D0; d = addDays(d, n < 0 ? 1 : -1)) if (work(d)) k += 1;
    return n < 0 ? back(k) : n === 0 ? last : walk(d0, k);
  };
  const since = (d) => Math.round((Date.parse(d) - Date.parse(D0)) / 864e5);
  const ID = (i) => `EMP-2026-${F.people[i][0]}`;
  const people = F.people.map(([no, name, kh, sex, dept, line, title, hire, basic, contract, entitled, used, shift, leader, nssf, card, att, transport, meal, seniority, rice, other]) => ({
    id: `EMP-2026-${no}`, name, kh, sex, dept: F.depts[dept], line, pos: F.titles[title], hire: since(hire) > -45 ? mv(since(hire)) : hire, basic, contract, al: { entitled, used }, shift, leader: leader && `EMP-2026-${leader}`, status: "Active",
    face: card > 0, card: card === 2 ? "Issued" : "To print", nssf: !!nssf, allow: { att, transport, meal, seniority, rice, other },
  }));
  const P = Object.fromEntries(people.map((p) => [p.id, p]));
  const leave = F.leave.map(([i, type, from, to, days, st, why, at, by, note], k) => {
    const a = mv(from); let b = a;
    if (!moved || days > 20) b = addDays(a, to - from); else for (let n = 1; n < days; n += 1) b = walk(b, 1);
    return { id: `LV-${1000 + k}`, emp: ID(i), type, from: a, to: b, days, reason: F.why[why], status: OPEN[st], at: moved && from - at < 40 ? addDays(a, at - from) : mv(at), ...(st ? { by: by < 0 || F.who[by] === "HR officer" ? HR : F.who[by] } : {}), ...(note ? { note } : {}) };
  });
  const OTBY = "Cheng Srey Geach";
  const ot = F.ot.map(([i, k, hours, st, why], n) => { const date = k < 0 ? sunday(-1 - k) : back(k); return { id: `OT-${1000 + n}`, emp: ID(i), date, hours, reason: F.why[why], status: OPEN[st], at: date, ...(st ? { by: OTBY } : {}), ...(st === 2 ? { note: "Not needed for this order" } : {}) }; });
  const me = "EMP-2026-0001";
  const missing = F.missing.map(([i, k, isIn, time, why, st], n) => { const date = back(k); return { id: `MISS-${1000 + n}`, emp: ID(i), date, which: isIn ? "in" : "out", time, reason: F.why[why], status: OPEN[st], cam: st > 0, at: `${date} 17:20`, ...(st ? { by: OTBY } : {}), ...(st === 2 ? { note: "The camera did not show this" } : {}) }; });

  // The gates: the late, early and absent ones of the sample, everybody else on time.
  const away = {}; leave.forEach((l) => { if (l.status === "Approved") (away[l.emp] = away[l.emp] || []).push(l); });
  const extra = {}; ot.forEach((o) => { if (o.status === "Approved") extra[`${o.emp}|${o.date}`] = o.hours; });
  const scans = {}; const now = clock();
  for (let k = 10; k >= 0; k -= 1) {
    const d = back(k);
    const late = new Map((F.late[k] || []).map((x) => [ID(x[0]), x[1]])), early = new Map((F.early[k] || []).map((x) => [ID(x[0]), x[1]])), gone = new Set((F.absent[k] || []).map(ID));
    people.forEach((p) => {
      if (d < p.hire || gone.has(p.id) || (d === d0 && p.id === me) || (away[p.id] || []).some((l) => l.from <= d && l.to >= d)) return; // today's scan of "me" is done live on Daily Presence
      const n = seeded(p.id + d), [a, b] = SHIFTS[p.shift];
      const row = { in: late.get(p.id) || plus(a, -(3 + (n % 14))), out: d === d0 && p.shift !== "Night" ? "" : early.get(p.id) || plus(b, (extra[`${p.id}|${d}`] || 0) * 60 + 1 + (n % 12)) };
      if (d === d0) { if (p.shift === "Night" || row.in > now) return; if (plus(b, 1 + (n % 12)) <= now && !extra[`${p.id}|${d}`]) row.out = plus(b, 1 + (n % 12)); }
      scans[`${p.id}|${d}`] = row;
    });
  }
  missing.forEach((m) => { const r = scans[`${m.emp}|${m.date}`]; if (!r || (m.date === d0 && m.which === "out")) return; r[m.which] = m.status === "Approved" ? m.time : ""; if (m.status === "Approved") r.fixed = true; });
  const mine = scans[`${me}|${back(d0 === last ? 1 : 0)}`];
  if (mine) mine.out = ""; // the visitor's own missing scan, to ask for

  const ym = ymOf(d0), prev = ymAdd(ym, -1);
  // Overtime of last month from before the first request in the list: only the hours are kept, for the payslip.
  const firstOt = ot.reduce((a, o) => (o.date < a ? o.date : a), d0); let all = 0, open = 0;
  for (let i = 1; i <= lastDay(prev); i += 1) { const d = `${prev}-${String(i).padStart(2, "0")}`; if (work(d)) { all += 1; if (d < firstOt) open += 1; } }
  const otOpen = { ym: prev, h: open ? Object.fromEntries(Object.entries(F.otPrev).map(([i, h]) => [ID(Number(i)), Math.round((h * open * 2) / all) / 2]).filter((x) => x[1] > 0)) : {} };

  const entry = (m, tag, kind, name) => ([i, amount], n) => ({ id: `BD-${tag}${n}`, emp: ID(i), ym: m, kind, name, amount });
  const applicants = F.applicants.map(([id, name, kh, sex, pos, from, stage, at, birth, interview, emp]) => ({
    id, name, kh, sex, pos, from: from || "Phnom Penh", exp: "Applied with the Yai link", stage, at: mv(at), interview: mv(interview), ...(emp ? { emp: `EMP-2026-${emp}` } : {}),
    ...(stage === "Applied" ? { cv: null, idCard: null, profile: null } : { cv: `CV_${name.replace(/ /g, "_")}.pdf`, idCard: "ID_card_front.jpg", profile: { name, sex, birth, idNo: `SAMPLE-0${id.slice(-3)}`, phone: `012 000 ${id.slice(-3)}`, province: from || "Phnom Penh", pos, basic: startPay(pos) } }),
  }));
  const contracts = people.map((p, i) => {
    const e = F.people[i][22], close = e && since(e) < 60;
    const end = !e ? "" : close ? (moved ? addDays(d0, since(e)) : e) : e < d0 ? addDays(e, 365 * Math.ceil((since(d0) - since(e) + 1) / 365)) : e;
    const signed = F.people[i][23] === 1;
    return { id: `CON-${p.id.slice(4)}`, emp: p.id, name: p.name, pos: p.pos, dept: p.dept, type: p.contract, start: p.hire, end, basic: p.basic, status: signed ? "Signed" : "To sign", ...(signed ? { signed: p.hire > d0 ? addDays(d0, -1) : p.hire } : {}) };
  }).sort((a, b) => (a.status === "Signed") - (b.status === "Signed") || (a.end || "9").localeCompare(b.end || "9"));
  const resign = F.resign.map(([no, i, reason, note, at, lastDate, notice, status]) => ({ id: no, emp: ID(i), reason, note, notice, last: mv(lastDate), status, at: mv(at), checks: {}, ...(status === "Pending" ? {} : { by: HR }), ...(status === "Rejected" ? { note2: "We found a bus seat for you, please stay" } : {}) }))
    .sort((a, b) => OPEN.indexOf(a.status) - OPEN.indexOf(b.status));
  resign.forEach((r) => { if (r.status === "Approved") P[r.emp].status = "Leaving"; });
  const head = (pos) => (people.find((p) => p.pos === pos) || people[0]).id;
  const temp = [["031", "Sewing Supervisor", "Sewing", 8, 2, 30, "Order peak, line 2 is short of 8 operators for 4 weeks", 0, 0], ["030", "Packing Supervisor", "Packing & Finishing", 5, 1, 14, "Year-end shipment, folding and polybag backlog", -1, 0], ["029", "Quality Manager", "Quality", 3, 3, 45, "Extra final inspection for the buyer's audit", -2, 0], ["028", "Cutting Supervisor", "Cutting", 3, -5, 10, "Spreading and bundling for two new styles", -6, 1], ["027", "Warehouse Supervisor", "Warehouse", 2, -8, -1, "Year-end stock count", -9, 2], ["026", "Finishing Supervisor", "Packing & Finishing", 4, -12, -2, "Pressing catch-up after the steam boiler stop", -14, 1]]
    .map(([no, pos, dept, count, a, b, reason, at, st]) => ({ id: `TWR-2026-${no}`, emp: head(pos), dept, count, from: near(addDays(d0, a), 1), to: near(addDays(d0, b), 1), reason, status: OPEN[st], at: addDays(d0, at), ...(st ? { by: HR } : {}), ...(st === 2 ? { note: "The warehouse team can do it" } : {}) }));
  const warnings = F.lateMonth.map(([i, n], k) => ({ id: `WR-${10 + k}`, emp: ID(i), level: k % 4 === 3 ? "First written" : "Verbal", reason: `Late ${n} times this month`, date: back(2 + k), by: (P[P[ID(i)].leader] || P[me]).name, ack: k !== 0 }));
  const evals = F.evals.map(([id, i, name, sex, dept, review, at, by, scores, average, rating, note, status]) => ({ id, emp: i < 0 ? "" : ID(i), name, sex, review, period: ymLabel(ymOf(mv(at))), at: mv(at), by, scores, average, rating, note, status }));
  const training = F.training.map(([id, title, at, time, room, trainer, over, who, came]) => ({ id, title, when: mv(at), time, room, trainer, over: !!over, who: who.map(ID), done: came.map(ID) }));
  const names = (list, n) => list.filter((x) => x.status === "Pending").slice(0, n);
  const log = [
    ...names(leave, 3).map((l, k) => ({ at: ["08:12", "07:58", "07:41"][k], day: d0, who: P[l.emp].name, text: `asked for ${l.days} day${l.days > 1 ? "s" : ""} of ${leaveName(l.type).toLowerCase()}`, card: "leave-management" })),
    ...names(ot, 2).map((o, k) => ({ at: ["07:35", "07:22"][k], day: d0, who: P[o.emp].name, text: `asked for ${o.hours} h OT on ${fmtDay(o.date)}`, card: "ot-management" })),
    ...names(missing, 3).map((m, k) => ({ at: ["17:20", "17:04", "16:48"][k], day: back(1), who: P[m.emp].name, text: "asked to correct a missing scan", card: "attendance-review" })),
    ...names(resign, 2).map((r) => ({ at: "16:40", day: r.at, who: P[r.emp].name, text: "asked to resign", card: "resign-requests" })),
  ].filter((l) => l.day < d0 || l.at <= now);
  return {
    v: 2, day: d0, n: 5000, me, people, scans, holidays: HOLIDAYS, applicants, contracts, missing, leave, ot, otOpen, resign, temp, warnings, evals, training, log,
    left: F.left.map(([id, name, sex, dept, line, pos, hire, lastDate, reason]) => ({ id, name, sex, dept, line, pos, hire, last: addDays(d0, lastDate), reason })),
    entries: [
      ...F.adj.flatMap(([i, bonus, union, note], n) => [{ id: `BD-A${n}`, emp: ID(i), ym, kind: "benefit", name: note, amount: bonus }, { id: `BD-U${n}`, emp: ID(i), ym, kind: "deduction", name: "Union fee", amount: union }]),
      ...F.inc.map(entry(ym, "I", "benefit", "Line incentive")), ...F.incPrev.map(entry(prev, "P", "benefit", "Line incentive")),
    ],
    payroll: { [ym]: { status: "Draft" }, [prev]: { status: "Approved", at: `${ym}-05` > d0 ? `${ym}-01` : `${ym}-05`, by: "Lim Sreypov" } },
    settings: { camFirst: true, approver: { leave: HR, ot: OTBY, missing: OTBY, resign: HR, payroll: "Lim Sreypov", temp: HR }, payDay: 10, rate: DEFAULT_RATE, otCap: 2, company: "TEST FACTORY CO LTD" },
  };
}

/** Look-ups for one state (a state never changes once saved): people by id, requests by person, holidays by date. */
const INDEX = new WeakMap();
const NONE = [];
function ix(s) {
  let x = INDEX.get(s);
  if (!x) {
    const by = (list) => { const m = new Map(); (list || NONE).forEach((r) => { const l = m.get(r.emp); if (l) l.push(r); else m.set(r.emp, [r]); }); return m; };
    x = { people: new Map(s.people.map((p) => [p.id, p])), leave: by(s.leave), ot: by(s.ot), entries: by(s.entries), off: new Set((s.holidays || NONE).map((h) => h.date)) };
    INDEX.set(s, x);
  }
  return x;
}

/* ── store ───────────────────────────────────────────────────────────────────────────────────── */
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.day === today()) return s; localStorage.removeItem("yai-yhr-demo-1"); } catch { /* new visitor or no storage */ } return seed(); };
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
  INDEX.delete(d); // read while it was being changed
  if (text) d.log = [{ at: clock(), day: today(), who, text: typeof text === "function" ? text(d) : text, card }, ...d.log].slice(0, 80);
  save(d);
  return out;
}
export const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;
export const newId = (d, p) => { d.n += 1; return `${p}-${d.n}`; };
export const resetDemo = () => save(seed());

/* ── readings ────────────────────────────────────────────────────────────────────────────────── */
export const person = (s, id) => ix(s).people.get(id) || { id, name: id, dept: "", pos: "", al: { entitled: 0, used: 0 }, allow: {}, shift: "Day" };
export const isWork = (s, d) => dow(d) !== 0 && !ix(s).off.has(d);
export const holidayOn = (s, d) => s.holidays.find((h) => h.date === d);
export const workDays = (s, from, to) => { let n = 0; for (let d = from; d <= to && n < 120; d = addDays(d, 1)) if (isWork(s, d)) n += 1; return n; };
export const alOf = (s, id) => {
  const p = person(s, id);
  const pending = (ix(s).leave.get(id) || NONE).filter((l) => l.type === "annual" && l.status === "Pending").reduce((a, l) => a + l.days, 0);
  return { ...p.al, pending, left: r2(p.al.entitled - p.al.used) };
};
export const onLeave = (s, id, d) => (ix(s).leave.get(id) || NONE).find((l) => l.status === "Approved" && l.from <= d && l.to >= d);
/** Days of a leave that fall in one month (a maternity leave runs over several). */
export const leaveDaysIn = (s, l, ym) => {
  if (ymOf(l.from) === ym && ymOf(l.to) === ym) return l.days;
  if (ymOf(l.from) > ym || ymOf(l.to) < ym) return 0;
  return workDays(s, l.from > `${ym}-01` ? l.from : `${ym}-01`, l.to < `${ym}-${lastDay(ym)}` ? l.to : `${ym}-${lastDay(ym)}`);
};
export const scanOf = (s, id, d) => s.scans[`${id}|${d}`];
export const active = (s) => s.people.filter((p) => p.status !== "Left");
/** One person's day: Present / Late / Missing scan / On leave / Absent / Not yet / Day off / Not started. */
export function dayState(s, p, d) {
  if (d < p.hire) return "Not started";
  if (onLeave(s, p.id, d)) return "On leave";
  const x = scanOf(s, p.id, d);
  if (!isWork(s, d) && !x) return "Day off";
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
  const mine = (k) => (ix(s)[k].get(p.id) || NONE).filter((x) => x.status === "Approved");
  const ot = mine("ot").filter((o) => ymOf(o.date) === ym);
  const before = s.otOpen.ym === ym ? s.otOpen.h[p.id] || 0 : 0;
  const sum = (f) => ot.filter(f).reduce((a, o) => a + o.hours, 0);
  const unpaid = mine("leave").filter((l) => l.type === "unpaid" && ymOf(l.from) === ym).reduce((a, l) => a + l.days, 0);
  const entries = (ix(s).entries.get(p.id) || NONE).filter((e) => e.ym === ym);
  const total = (k) => r2(entries.filter((e) => e.kind === k).reduce((a, e) => a + Number(e.amount), 0));
  const late = p.hire.slice(0, 7) === ym && Number(p.hire.slice(8)) > 15; // started after the 15th: nothing on the 25th
  const early = (DIRECT.has(p.dept) ? 100 : 0) - p.basic * 0.5; // payLine counts half the basic on the 25th; this factory pays $100, to production only
  const line = payLine(
    { no: p.id, name_en: p.name, sex: p.sex, section: p.dept, line: p.line, position: p.pos, hire_date: p.hire },
    { base_salary_usd: p.basic, attendance_bonus_usd: p.allow.att, seniority_usd: p.allow.seniority, transport_usd: p.allow.transport, meal_usd: p.allow.meal, rice_allowance_usd: p.allow.rice || 0, other_usd: p.allow.other || 0 },
    { att: { absent_days: unpaid, late_min: 0, early_min: 0, ot150_h: before + sum((o) => isWork(s, o.date)), ot_sun_h: sum((o) => !isWork(s, o.date) && !holidayOn(s, o.date)), ot_hol_h: sum((o) => !!holidayOn(s, o.date)), ot_night_h: 0 }, one_time_bonus: total("benefit"), mid_advance: late ? 0 : early, other_deduction: total("deduction") },
    ym, s.settings.rate,
  );
  return { ...line, id: p.id, entries };
}
export const payable = (s, ym) => active(s).filter((p) => ymOf(p.hire) <= ym);
/** Lines of a month: the ones kept at "Calculate" once calculated, live figures before that. */
export const payLines = (s, ym) => (s.payroll[ym] && s.payroll[ym].lines) || payable(s, ym).map((p) => payOf(s, p, ym));
export { totalsOf, nssfFor, noticeRule };
export const tenure = (p) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(p.hire)) / 864e5));
export const noticeOf = (p) => noticeRule(p.contract === "Probation" ? "probation" : p.contract === "Intern" ? "intern" : p.contract === "FDC" ? "fdc" : "udc", tenure(p));

/** Average of an evaluation: the one in the record, or the mean of its scores. */
export const evalAvg = (e) => e.average || r2(Object.values(e.scores).reduce((a, n) => a + n, 0) / Math.max(1, Object.keys(e.scores).length));
/** Whose evaluation: somebody on the list, or an applicant who was tested. */
export const evalWho = (s, e) => (e.emp ? person(s, e.emp) : { id: e.id, name: e.name, sex: e.sex, pos: "Applicant" });
export const ratingOf = (n) => (n >= 4.5 ? "A" : n >= 3.75 ? "B" : n >= 3 ? "C" : n >= 2 ? "D" : "E"); // as in Performance Evaluation
/** The next free employee number. */
export const nextNo = (s) => `EMP-2026-${String(Math.max(...s.people.map((p) => Number(p.id.slice(-4)) || 0)) + 1).padStart(4, "0")}`;

/** What waits for HR: the numbers on the cards. */
export function pending(s) {
  const n = (list) => list.filter((x) => x.status === "Pending" || x.status === "In review").length;
  const ym = ymOf(today());
  const pay = (s.payroll[ym] || {}).status;
  return {
    "leave-management": n(s.leave), "ot-management": n(s.ot), "attendance-review": n(s.missing), "ai-cam": s.missing.filter((m) => m.status === "Pending" && !m.cam).length,
    "resign-requests": n(s.resign), "activity-hub": n(s.temp), "recruitment": s.applicants.filter((a) => ["Applied", "Profile ready", "Passed"].includes(a.stage)).length,
    "contract-center": s.contracts.filter((c) => c.status !== "Signed").length, "id-card-hub": s.people.filter((p) => p.card !== "Issued" && p.status !== "Left").length,
    "face-id-center": s.people.filter((p) => !p.face && p.status !== "Left").length, "payroll-approval": pay === "Calculated" ? 1 : 0, "performance-evaluation": n(s.evals),
    "nssf-management": s.people.filter((p) => !p.nssf && p.status !== "Left").length,
  };
}
