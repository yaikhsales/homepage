// YTM demo data — one place for the YTM pages (System Setup, Machine Layout, Transfers, Setup and Repair,
// Routine Maintenance, Analysis, Report). The machines are the same list the CE Machine Inventory shows
// (TF-SNLS-001 …, Line 1–4, Maintenance bay, Machine store), so a machine has the same code and place on
// both modules. Spare parts are the YTM Shop items; orders are the YQMS / YPI demo orders (YAIAA46–51).
// Training demo for TEST FACTORY CO LTD: invented mechanics, tickets and figures, nothing real.
import { ceMachine } from "../ce/v2/Machine";
import { rnd, daysAgo, FACTORY } from "../ce/v2/kit";

export { FACTORY };
export const LINES = ["Line 1", "Line 2", "Line 3", "Line 4"];
export const ORDERS = ["YAIAA46", "YAIAA47", "YAIAA48", "YAIAA49", "YAIAA50", "YAIAA51"];
export const MECHANICS = [
  { id: "MEC-01", name: "Mech. Sokha", shift: "Day", phone: "0xx-xxx-101", skill: "Lockstitch, Bartack" },
  { id: "MEC-02", name: "Mech. Vibol", shift: "Day", phone: "0xx-xxx-102", skill: "Overlock, Flatlock" },
  { id: "MEC-03", name: "Mech. Rotha", shift: "Day", phone: "0xx-xxx-103", skill: "Buttonhole, Button sew" },
  { id: "MEC-04", name: "Mech. Dara", shift: "Night", phone: "0xx-xxx-104", skill: "All types, electrics" },
];
// PM interval (days) and the checklist per machine type
export const PM_RULES = {
  SNLS: [30, "Clean hook, oil, check needle bar and feed dog"], DNLS: [30, "Clean hooks, oil, check needle gauge"],
  OL4: [21, "Change knives if dull, clean loopers, oil"], OL5: [21, "Change knives if dull, clean loopers, oil"],
  FL: [21, "Clean loopers, check spreader, oil"], CS: [30, "Clean looper, oil, check tension"],
  BT: [45, "Check clamp, cam, oil"], BH: [45, "Check knife, cam, oil"], BS: [45, "Check clamp and feed, oil"],
  HP: [60, "Check heater plate and pressure"], IRON: [60, "Descale boiler, check hose"], MAN: [90, "Check table and lamp"],
};
export const PROBLEMS = [
  ["SKP", "Skipped stitch"], ["THB", "Thread breaking"], ["NDB", "Needle broken"], ["OIL", "Oil leak"],
  ["NOI", "Motor noise"], ["FED", "Feed dog worn"], ["TEN", "Tension fault"], ["KNF", "Knife dull"],
];
export const PARTS = [
  { code: "SP-LLK", name: "Lower looper knife", km: "កាំបិតក្រោម", price: 4.5 }, { code: "SP-LTK", name: "Lower trim knife", km: "កាំបិតកាត់ក្រោម", price: 3.8 },
  { code: "SP-PF", name: "Presser foot", km: "ជើងសង្កត់", price: 2.2 }, { code: "SP-TP", name: "Throat plate", km: "បន្ទះក", price: 3.1 },
  { code: "SP-NK", name: "Needle knife", km: "កាំបិតម្ជុល", price: 2.9 }, { code: "SP-ULK", name: "Upper looper knife", km: "កាំបិតលើ", price: 4.2 },
  { code: "SP-UTK", name: "Upper trim knife", km: "កាំបិតកាត់លើ", price: 3.6 }, { code: "SP-PED", name: "Machine pedal", km: "ឈ្នាន់ម៉ាស៊ីន", price: 12 },
];
const STATUSES = ["Open", "In progress", "Waiting parts", "Done"];
const pick = (seed, arr) => arr[Math.floor(rnd(seed, 0, arr.length - 0.001))];
const lineOf = (loc) => (/^Line \d/.test(loc) ? loc.split(" · ")[0] : loc);

let CACHE = null;
const build = () => {
  const { machines: raw } = ceMachine();
  const machines = raw.map((m) => {
    const [days] = PM_RULES[m.type] || [30];
    const last = m.serviced;
    const next = new Date(new Date(last).getTime() + days * 864e5).toISOString().slice(0, 10);
    const left = Math.round((new Date(next) - new Date(daysAgo(0))) / 864e5);
    return { ...m, line: lineOf(m.location), pmDays: days, pmNext: next, pmLeft: left, pmState: left < 0 ? "Overdue" : left <= 7 ? "Due this week" : "OK" };
  });
  const onLine = machines.filter((m) => LINES.includes(m.line));
  // repair tickets: newest first; the first few are still open so the Repair queue chip has work
  const tickets = Array.from({ length: 36 }, (_, i) => {
    const m = onLine[Math.floor(rnd("tk-m" + i, 0, onLine.length - 0.001))];
    const [pc, pn] = pick("tk-p" + i, PROBLEMS);
    const age = Math.floor(i * 0.85 + rnd("tk-a" + i, 0, 1.5));
    const status = i < 3 ? "Open" : i < 6 ? "In progress" : i < 8 ? "Waiting parts" : "Done";
    const part = ["KNF", "NDB", "FED", "OIL"].includes(pc) || rnd("tk-x" + i, 0, 1) > 0.6 ? pick("tk-s" + i, PARTS) : null;
    const down = status === "Done" ? Math.round(rnd("tk-d" + i, 12, pc === "NOI" ? 180 : 95)) : Math.round(rnd("tk-d" + i, 8, 60));
    return {
      id: "YTM-REP-" + String(36 - i).padStart(3, "0"), machine: m.id, type: m.type, line: m.line, location: m.location,
      problemCode: pc, problem: pn, reported: daysAgo(age), status, priority: down > 90 || pc === "NOI" ? "High" : down > 40 ? "Medium" : "Low",
      mechanic: MECHANICS[Math.floor(rnd("tk-mm" + i, 0, 3.999))].name, downtime: down,
      part: part ? part.name : "—", partCode: part ? part.code : "", cost: part ? part.price : 0,
      order: ORDERS[i % ORDERS.length],
      note: status === "Done" ? "Fixed and test-sewn; operator signed off." : status === "Waiting parts" ? "Part requested from YTM Shop." : "Mechanic on the way.",
    };
  });
  // set-ups (style changeovers) on each line
  const setups = Array.from({ length: 14 }, (_, i) => {
    const line = LINES[i % 4];
    return {
      id: "YTM-SET-" + String(14 - i).padStart(3, "0"), line, order: ORDERS[(i + 2) % ORDERS.length], date: daysAgo(Math.floor(i * 1.6)),
      machines: Math.round(rnd("su-m" + i, 6, 18)), minutes: Math.round(rnd("su-t" + i, 35, 140)), mechanic: MECHANICS[i % 4].name,
      status: i < 2 ? "Planned" : i < 3 ? "In progress" : "Done",
    };
  });
  const places = [...LINES, "Maintenance bay", "Machine store"];
  const transfers = Array.from({ length: 18 }, (_, i) => {
    const m = machines[Math.floor(rnd("tr-m" + i, 0, machines.length - 0.001))];
    const from = m.line; let to = pick("tr-t" + i, places); if (to === from) to = from === "Machine store" ? "Line 2" : "Machine store";
    return {
      id: "YTM-TRF-" + String(18 - i).padStart(3, "0"), machine: m.id, type: m.type, from, to, date: daysAgo(Math.floor(i * 1.3)),
      reason: pick("tr-r" + i, ["Style change", "Repair", "Line balance", "New order", "Back from repair"]),
      by: MECHANICS[i % 4].name, status: i < 2 ? "Requested" : i < 4 ? "Moving" : "Done",
    };
  });
  // PM jobs: the next one for each machine, plus the PM done in the last 30 days
  const pmDone = machines.filter((m) => new Date(m.serviced) >= new Date(daysAgo(30))).map((m, i) => ({
    id: "YTM-PM-D" + String(i + 1).padStart(3, "0"), machine: m.id, type: m.type, line: m.line, date: m.serviced, by: MECHANICS[i % 4].name,
    minutes: Math.round(rnd("pm-" + m.id, 15, 45)), checklist: (PM_RULES[m.type] || [0, ""])[1],
  }));
  return { machines, tickets, setups, transfers, pmDone };
};
export const ytmData = () => (CACHE = CACHE || build());

// small helpers shared by the pages
export const toCsv = (rows, cols) => {
  const esc = (v) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.map((c) => esc(c.label)).join(","), ...rows.map((r) => cols.map((c) => esc(c.csv ? c.csv(r) : r[c.key])).join(","))].join("\n");
};
export const downloadCsv = (name, rows, cols) => {
  const blob = new Blob(["\ufeff" + toCsv(rows, cols)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name + "-" + daysAgo(0) + ".csv";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};
