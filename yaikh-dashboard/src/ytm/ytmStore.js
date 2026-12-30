// YTM demo store — the whole module's state in the browser (localStorage), seeded once a day from ytmSeed.js.
// Every action (report a problem, accept, complete, move a machine, PM, stock take, oil leak, PC transfer …)
// changes this state, so the dashboard, layouts, reports and the YTM PA all show the same numbers.
import { useEffect, useReducer } from "react";
import { buildSeed, dayKey, SUB, PROB, BUILDING, MECHANICS, REPORTERS, DEMO_USER, lineBuilding, isBinBlock, STATIONS, st } from "./ytmSeed";

const KEY = "ytm-demo-state";
const VER = 7; // 6: every sewing station filled (34 per line) · 7: line setup and two tickets waiting for a part
let state = null;
const subs = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY); const s = JSON.parse(raw || "null");
    if (s && s.v === VER && s.day === dayKey()) return keepAlive(s);
    // older demo version from today: keep a copy before the new seed replaces it
    if (s && s.v !== VER && s.day === dayKey()) { try { localStorage.setItem(KEY + "-backup-v" + s.v, raw); } catch (e) { /* quota */ } }
  } catch (e) { /* fresh seed */ }
  return buildSeed(Date.now());
}
// open tickets left from hours ago would show silly timers — bring them back to "minutes ago"
function keepAlive(s) {
  const now = Date.now();
  s.repairs.forEach((r, i) => {
    if (r.status === "Completed") return;
    const age = now - r.reportedAt;
    if (age > 3 * 3600000) { const shift = age - (4 + (i % 9)) * 60000; r.reportedAt += shift; if (r.arrivedAt) r.arrivedAt += shift; ((s.mm && s.mm.wh && s.mm.wh.reqs) || []).forEach((q) => { if (q.ticket === r.id) q.at += shift; }); }
  });
  return s;
}
let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* quota — demo keeps working in memory */ } }, 150);
}
export const getYtm = () => (state = state || load());
const emit = () => { state = { ...state }; persist(); subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("ytm:changed")); } catch (e) { /* noop */ } };
export const act = (fn) => { getYtm(); const r = fn(state); emit(); return r; };
export const resetYtm = () => { state = buildSeed(Date.now()); emit(); };
// another tab of the demo changed the state: follow it (same version only — an older page never overwrites this one)
if (typeof window !== "undefined") window.addEventListener("storage", (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try { const s = JSON.parse(e.newValue); if (s && s.v === VER && s.day === dayKey()) { state = s; subs.forEach((f) => f()); } } catch (err) { /* ignore */ }
});
export function useYtm() {
  const [, bump] = useReducer((x) => x + 1, 0);
  useEffect(() => { subs.add(bump); return () => { subs.delete(bump); }; }, []);
  return getYtm();
}
export function useTick(ms = 1000) {
  const [, bump] = useReducer((x) => x + 1, 0);
  useEffect(() => { const t = setInterval(bump, ms); return () => clearInterval(t); }, [ms]);
  return Date.now();
}

// ---------- derived ----------
const DAY = 864e5;
export const today0 = () => new Date(dayKey() + "T00:00:00").getTime();
export const isoD = (t) => { const x = new Date(t); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }; // local calendar day (toISOString gives yesterday east of UTC)
export const nextPm = (m) => new Date(new Date(m.lastPm + "T00:00:00").getTime() + m.pmDays * DAY);
export const pmState = (m) => {
  if (!SUB[m.sub].powered || m.usage === "Scrap") return "—";
  const d = Math.round((nextPm(m).getTime() - today0()) / DAY);
  return d < 0 ? "Late" : d === 0 ? "Today" : d <= 7 ? "This Week" : d <= 31 ? "This Month" : "Later";
};
export const findMachine = (no) => { const s = getYtm(); const k = String(no || "").trim().toUpperCase(); return s.machines.find((m) => m.no === k) || null; };
export const openRepairs = () => getYtm().repairs.filter((r) => r.status !== "Completed");
export const mins = (ms) => Math.max(0, Math.floor(ms / 60000));
// English source; the YTM page translator turns it into the site language (it used to show the Khmer/Chinese sign in EN mode)
export const placeOf = (m) => (m ? (BUILDING[m.building] || {}).en + " · " + m.line + " " + m.station : "—");
export const placeEn = (m) => (m ? (BUILDING[m.building] || {}).en + " · " + m.line + " " + m.station : "—");

/** Counts the YTM PA shows — the same numbers as the pages. */
export function ytmCounts() {
  const s = getYtm();
  const open = s.repairs.filter((r) => r.status !== "Completed");
  const sched = s.machines.filter((m) => ["Today", "This Week"].includes(pmState(m)));
  const late = s.machines.filter((m) => pmState(m) === "Late");
  return {
    "Machine downtime": open.length,
    "Repair queue": open.filter((r) => r.status === "Waiting Repair").length,
    "Maintenance schedule": sched.length,
    "Late maintenance alerts": late.length,
    "Oil leak reports": s.oil.filter((o) => o.status !== "Completed").length,
  };
}
/** Items per PA topic, in the same shape as /api/notifications/<slug>/items. */
export function ytmItems(topic) {
  const ST = { "Waiting Repair": "pending", Repairing: "in_progress", Reported: "pending" };
  return ytmItemsRaw(topic).map((x) => ({ _id: x.no, dept: "YTM", requester: { name: x.by || ME.name }, created_at: new Date(x.at || Date.now()).toISOString(), ...x, label: x.status, status: ST[x.status] || "pending" }));
}
function ytmItemsRaw(topic) {
  const s = getYtm(); const now = Date.now();
  const tk = (r) => ({ no: r.id, title: r.machine, description: `${(PROB[r.problem] || {}).en} · ${r.line} ${r.station} · ${r.status} ${mins(now - r.reportedAt)} min · reported by ${r.reporter}${r.mechanic ? " · mechanic " + r.mechanic : ""}`, status: r.status, by: r.reporter, at: r.reportedAt });
  if (topic === "Machine downtime") return s.repairs.filter((r) => r.status !== "Completed").map(tk);
  if (topic === "Repair queue") return s.repairs.filter((r) => r.status === "Waiting Repair").map(tk);
  if (topic === "Maintenance schedule") return s.machines.filter((m) => ["Today", "This Week"].includes(pmState(m))).map((m) => ({ no: m.no, description: `${SUB[m.sub].en} · ${m.line} ${m.station} · PM due ${isoD(nextPm(m))} (${pmState(m)})`, status: pmState(m) }));
  if (topic === "Late maintenance alerts") return s.machines.filter((m) => pmState(m) === "Late").map((m) => ({ no: m.no, description: `${SUB[m.sub].en} · ${m.line} ${m.station} · PM was due ${isoD(nextPm(m))}, ${Math.round((today0() - nextPm(m).getTime()) / DAY)} days late`, status: "Late" }));
  if (topic === "Oil leak reports") return s.oil.filter((o) => o.status !== "Completed").map((o) => ({ no: o.id, title: o.machine, description: `${o.problem} · ${o.line} ${o.station} · reported by ${o.reporter}`, status: o.status }));
  return [];
}

// ---------- actions ----------
const stamp = (pre) => pre + "-" + dayKey().replace(/-/g, "").slice(2) + "-" + String(Math.floor(Math.random() * 9000) + 1000);
export const ME = DEMO_USER;

/** The problem codes of a ticket (one or several); older tickets carry one `problem`. */
export const probsOf = (r) => (r && r.problems && r.problems.length ? r.problems : r && r.problem ? [r.problem] : []);
export const probText = (r, k = "en") => probsOf(r).map((c) => (PROB[c] || {})[k] || c).join(", ");
/** The solutions of a ticket (several ticked, or the one `solution` of older tickets). */
export const solsOf = (r) => (r && r.solutions && r.solutions.length ? r.solutions : r && r.solution ? [r.solution] : []);
export const WAIT_PART = "Waiting Spare Part";

/** problem: one code or a list. opts.at = when (the guided demo's clock), opts.demo = a demo record (Reset Demo removes it). */
export function reportProblem(no, problem, reporter, remark = "", opts = {}) {
  return act((s) => {
    const m = s.machines.find((x) => x.no === no); if (!m) return null;
    if (s.repairs.some((r) => r.machine === no && r.status !== "Completed")) return "open";
    const problems = (Array.isArray(problem) ? problem : [problem]).filter(Boolean); if (!problems.length) return null;
    const at = opts.at || Date.now();
    const r = { id: stamp("RT"), machine: no, sub: m.sub, problem: problems[0], problems, solution: "", reporter: reporter || ME.name, reporterId: "", mechanic: "", mechanicId: "", completedBy: "", reportedAt: at, arrivedAt: null, completedAt: null, building: m.building, line: m.line, station: m.station, mc: "", oil: "", motor: "", eff: null, status: "Waiting Repair", remark, ttype: "Breakdown", ...(opts.demo ? { demo: true, prevState: m.state } : {}) };
    s.repairs.push(r); m.state = "Waiting Repair";
    s.notifications.unshift({ id: Date.now(), at, text: `Waiting Repair — ${no} (${problems.map((c) => (PROB[c] || {}).en).join(", ")}) at ${m.line} ${m.station}`, link: "/mechanic/scan-repair", seen: false, ...(opts.demo ? { demo: true } : {}) });
    return r;
  });
}
export function acceptRepair(id, mechanicId, opts = {}) {
  return act((s) => { const r = s.repairs.find((x) => x.id === id); if (!r || r.status !== "Waiting Repair") return; const me = MECHANICS.find((x) => x.id === mechanicId) || MECHANICS[4]; r.mechanic = me.name; r.mechanicId = me.id; r.arrivedAt = Math.max(opts.at || Date.now(), r.reportedAt); r.status = "Repairing"; const m = s.machines.find((x) => x.no === r.machine); if (m) m.state = "Repairing"; });
}
/** f.solutions (list) or f.solution. "Waiting Spare Part" keeps the ticket Repairing (the machine is not back yet). */
export function completeRepair(id, f, opts = {}) {
  return act((s) => {
    const r = s.repairs.find((x) => x.id === id); if (!r) return;
    const sols = (f.solutions && f.solutions.length ? f.solutions : [f.solution]).filter(Boolean);
    const at = Math.max(opts.at || Date.now(), r.arrivedAt || r.reportedAt);
    const m = s.machines.find((x) => x.no === r.machine);
    if (sols.includes(WAIT_PART)) {
      Object.assign(r, { solutions: sols, solution: sols.join(", "), waitingPart: at, remark: f.remark || r.remark || "" });
      if (!r.arrivedAt) { r.arrivedAt = at; r.status = "Repairing"; }
      if (m) m.state = "Repairing";
      return "waiting-part";
    }
    Object.assign(r, { solutions: sols, solution: sols.join(", "), mc: f.mc, oil: f.oil, motor: f.motor, eff: Number(f.eff) || 95, remark: f.remark || "", completedAt: at, completedBy: r.mechanic || ME.name, status: "Completed", waitingPart: null });
    if (!r.arrivedAt) r.arrivedAt = at;
    if (m) m.state = "Normal";
    ((s.mm && s.mm.wh && s.mm.wh.reqs) || []).forEach((q) => { if (q.ticket === id && ["Requested", "Waiting Spare Part", "Prepared"].includes(q.status)) q.status = "Cancelled"; }); // the machine runs: the part is no longer needed
    if (probsOf(r).includes("SM4")) s.needles.unshift({ id: stamp("BN"), machine: r.machine, line: r.line, station: r.station, at: r.reportedAt, pieces: "All pieces found", reporter: r.reporter, mechanic: r.mechanic, qc: REPORTERS[0].name });
  });
}
/** First bin of a block with room left (the last bin when all are full). */
export const autoBin = (s, b, line) => { const bs = s.bins.filter((x) => x.building === b && x.block === line); const free = bs.find((x) => binFill(s, x) < x.cap); return (free || bs[bs.length - 1] || {}).bin || ""; };
/** Put a machine somewhere: a bin-based block with no bin given takes the first bin with room. */
export function placeMachine(s, m, building, line, station) {
  const stn = isBinBlock(building, line) && !s.bins.some((x) => x.building === building && x.block === line && x.bin === station) ? autoBin(s, building, line) : station;
  Object.assign(m, { building, line, station: stn, usage: building === "WH" || line === "Spare Area" ? "Remain" : building === "SC" ? "Scrap" : "In Used", active: building === "SC" ? "Inactive" : "Active" });
  return stn;
}
export function moveMachine(no, building, line, station, reason = "Transfer", by = ME.name) {
  return act((s) => {
    const m = s.machines.find((x) => x.no === no); if (!m) return;
    const from = (BUILDING[m.building] || {}).en + " · " + m.line + " " + m.station;
    // a line station holds one machine: whoever sits there goes back to the warehouse (bins hold several)
    if (!isBinBlock(building, line)) {
      const other = s.machines.find((x) => x !== m && x.building === building && x.line === line && x.station === station);
      if (other) placeMachine(s, other, "WH", "Machine Warehouse A", "");
    }
    const stn = placeMachine(s, m, building, line, station);
    s.moves.unshift({ id: stamp("MV"), machine: no, sub: m.sub, from, to: (BUILDING[building] || {}).en + " · " + line + " " + stn, by, at: Date.now(), reason });
  });
}
/** The line leader / supervisor confirms a completed repair: the ticket is closed (optional step). */
export function confirmRepair(id, by, opts = {}) {
  return act((s) => { const r = s.repairs.find((x) => x.id === id); if (!r || r.status !== "Completed" || r.closedAt) return; r.closedAt = Math.max(opts.at || Date.now(), r.completedAt); r.closedBy = by || ME.name; });
}
export function completePm(no, f, opts = {}) {
  return act((s) => {
    const m = s.machines.find((x) => x.no === no); if (!m) return;
    const t = opts.at || Date.now(); const me = MECHANICS.find((x) => x.id === f.mechanicId) || MECHANICS[4];
    const rec = { id: stamp("MT"), machine: no, sub: m.sub, date: t, scheduled: isoD(nextPm(m)), mechanic: me.name, mechanicId: me.id, checklist: m.checklist, mc: f.mc, oil: SUB[m.sub].oil ? f.oil : "N/A", motor: f.motor, eff: Number(f.eff) || 98, remark: f.remark || "", photo: f.photo || "", building: m.building, line: m.line, station: m.station, ...(opts.demo ? { demo: true, prevLastPm: m.lastPm } : {}) };
    s.maint.unshift(rec);
    m.lastPm = dayKey();
    return rec;
  });
}
/** Reset Demo: take out only what the guided demos added (tickets, PM records, notifications) and put the machines back. */
export function resetDemoRecords(kind) {
  return act((s) => {
    if (kind !== "pm") {
      s.repairs.filter((r) => r.demo).forEach((r) => { const m = s.machines.find((x) => x.no === r.machine); if (m) m.state = r.prevState || "Normal"; });
      s.repairs = s.repairs.filter((r) => !r.demo);
    }
    if (kind !== "repair") {
      s.maint.filter((x) => x.demo).reverse().forEach((x) => { const m = s.machines.find((y) => y.no === x.machine); if (m && x.prevLastPm) m.lastPm = x.prevLastPm; });
      s.maint = s.maint.filter((x) => !x.demo);
    }
    s.notifications = s.notifications.filter((n) => !n.demo);
  });
}
export function reportOil(no, problem, reporter) {
  return act((s) => { const m = s.machines.find((x) => x.no === no); if (!m) return; const o = { id: stamp("OL"), machine: no, sub: m.sub, problem, reporter: reporter || ME.name, reportedAt: Date.now(), status: "Reported", completedAt: null, mechanic: "", building: m.building, line: m.line, station: m.station }; s.oil.unshift(o); return o; });
}
export function fixOil(id, mechanic) {
  return act((s) => { const o = s.oil.find((x) => x.id === id); if (o) Object.assign(o, { status: "Completed", completedAt: Date.now(), mechanic: mechanic || MECHANICS[4].name }); });
}
export function startStockTake(f) {
  return act((s) => {
    const exp = s.machines.filter((m) => m.building === f.building && (!f.line || m.line === f.line) && (!f.type || m.type === f.type)).map((m) => m.no);
    const st = { id: stamp("STK"), date: f.date || dayKey(), building: f.building, line: f.line || "", type: f.type || "", by: ME.name, expected: exp, scanned: [], status: "In Progress" };
    s.stockTakes.unshift(st); return st;
  });
}
export function scanStock(id, no) {
  return act((s) => { const st = s.stockTakes.find((x) => x.id === id); if (!st) return "none"; const k = String(no).trim().toUpperCase(); if (!st.expected.includes(k)) return "not-here"; if (st.scanned.includes(k)) return "again"; st.scanned.push(k); return "ok"; });
}
export function finishStockTake(id) { return act((s) => { const st = s.stockTakes.find((x) => x.id === id); if (st) st.status = "Completed"; }); }
export function assignTemp(no, line, by = ME.name) {
  return act((s) => { const m = s.machines.find((x) => x.no === no); if (!m) return; s.temps.unshift({ id: stamp("TMP"), machine: no, sub: m.sub, remain: s.machines.filter((x) => x.building === "WH" && x.sub === m.sub).length - 1, building: lineBuilding(line), line, by, at: Date.now(), status: "Assigned" }); });
}
export const setTempStatus = (id, status) => act((s) => { const t = s.temps.find((x) => x.id === id); if (t) t.status = status; });
export const removeTemp = (id) => act((s) => { s.temps = s.temps.filter((x) => x.id !== id); });
export const markSeen = () => act((s) => { s.notifications.forEach((n) => { n.seen = true; }); });
export const upsert = (coll, row, key = "id") => act((s) => { const i = s[coll].findIndex((x) => x[key] === row[key]); if (i >= 0) s[coll][i] = { ...s[coll][i], ...row }; else s[coll].unshift(row); });
export const removeRow = (coll, val, key = "id") => act((s) => { s[coll] = s[coll].filter((x) => x[key] !== val); });
export const reporterNames = () => REPORTERS.map((r) => r.name);


// ---------- locations: blocks and bins ----------
/** The places a machine can stand in one block: its bins (bin-based blocks) or the line stations R01–R34. */
export const slotsOf = (b, line) => {
  if (!b || !line) return [];
  if (isBinBlock(b, line)) return getYtm().bins.filter((x) => x.building === b && x.block === line).map((x) => x.bin);
  return Array.from({ length: STATIONS }, (_, i) => st(i + 1));
};
export const binOf = (b, line, code) => getYtm().bins.find((x) => x.building === b && x.block === line && x.bin === code) || null;
export const binFill = (s, bin) => s.machines.filter((m) => m.building === bin.building && m.line === bin.block && m.station === bin.bin).length;
