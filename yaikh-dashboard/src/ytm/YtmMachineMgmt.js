// YTM demo — "Machine Management": the first YTM tab and its landing page (Gamini 2026-12-22).
// Same look as the FC hub: numbered pill headers over columns of big picture tiles, on the navy page.
//   1 Mechanic (Machine layout · Machine request) · 2 Repair Machine · 3 Routine Maintenance ·
//   4 Needle Control · Spare Parts · 5 Purchase · 6 System Admin
// Machine request is here; Needle Control, Spare Parts and Purchase are in YtmInventory.js; the others open the YTM pages that
// already do that job. All data is fake and lives in this browser with the rest of the YTM demo (state.mm).
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PRICE, stockPlan } from "./ytmSuggest";
import { ITEM, CLOSED, openBook, fitsMachine } from "./ytmStock";
import { MachinePlanView, resetPlan } from "./YtmMachinePlan";
import { Plus, ArrowRight } from "lucide-react";
import { useYtm, act, getYtm, moveMachine, openRepairs, pmState, slotsOf, ME, today0 } from "./ytmStore";
import { SUB, MECHANICS, REPORTERS, SUPPLIERS, BUILDINGS, blocksOf, dayKey } from "./ytmSeed";
import { openShop, registerParts } from "./ytmShop";
import { Icon } from "./ytmIcons";
import { Page, Card, Mono, Btn, Field, Input, Sel, Modal, Kv, DataTable, useToast, BASE, fmtT, fmtD, KM } from "./ytmUi";

// ---------- demo data (seeded once per day with the rest of YTM) ----------
// Opening stock, min and max of the needles and of the parts kept in WH-01 come from its bins (ytmStock.js).
export const NEEDLES = [
  ["ND-DB11", "DBx1 #11", "Lockstitch — light fabric", 20], ["ND-DB14", "DBx1 #14", "Lockstitch — medium fabric", 75],
  ["ND-DB16", "DBx1 #16", "Lockstitch — denim / heavy", 40], ["ND-DC11", "DCx27 #11", "Overlock — knit", 48],
  ["ND-DC14", "DCx27 #14", "Overlock — woven", 38], ["ND-UY11", "UYx128GAS #11", "Flat-seamer / coverstitch", 260],
  ["ND-TV14", "TVx7 #14", "Multi-needle waistband", 60], ["ND-DP16", "DPx5 #16", "Bartack / button", 0],
];
export const PARTS = [
  ["SP-001", "Hook (rotating) — lockstitch", "SG", 14, "pc", 18], ["SP-002", "Bobbin case", "SG", 32, "pc", 4.5],
  ["SP-003", "Bobbin (aluminium)", "SG", 260, "pc", 0.3], ["SP-004", "Presser foot — standard", "SG", 18, "pc", 3.2],
  ["SP-005", "Needle plate", "SG", 6, "pc", 7.5], ["SP-006", "Feed dog", "SG", 3, "pc", 6],
  ["SP-007", "Looper — overlock", "OT", 4, "pc", 22], ["SP-008", "Upper knife — overlock", "OT", 0, "pc", 9],
  ["SP-009", "Lower knife — overlock", "OT", 12, "pc", 8], ["SP-010", "Tension spring", "SG", 70, "pc", 0.6],
  ["SP-011", "Thread take-up lever", "SG", 5, "pc", 12], ["SP-012", "Servo motor control box", "SG", 2, "pc", 95],
  ["SP-013", "V-belt M-type", "CG", 15, "pc", 2.8], ["SP-014", "Oil seal kit", "SG", 3, "set", 5.5],
  ["SP-015", "Sewing machine oil 1L", "ALL", 24, "btl", 4], ["SP-016", "Cutter blade 8\" (straight knife)", "CG", 7, "pc", 11],
  ["SP-017", "Looper — coverstitch", "SG", 3, "pc", 19],
];
export const needleRows = () => NEEDLES.map(([code, name, use, qty]) => ({ code, name, use, qty, min: ITEM[code].min, max: ITEM[code].max }));
export const partRows = () => PARTS.map(([code, name, fits, qty, unit, price]) => ({ code, name, fits, bin: "", qty, min: ITEM[code].min, max: ITEM[code].max, unit, price }));
const MECH = MECHANICS.filter((m) => m.role === "Mechanic");
const NC = ["Sok Dalin (Needle Controller A)", "Ry Sopheap (Needle Controller B)", "Ham Sreyneth (Needle Controller C)"];
const SEW = BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id));
const stamp = (pre) => pre + "-" + dayKey().replace(/-/g, "").slice(2) + "-" + String(Math.floor(Math.random() * 9000) + 1000);
const rnd = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

function seedMM(s) {
  const R = rnd(4242); const pick = (xs) => xs[Math.floor(R() * xs.length)]; const t0 = today0(); const H = 3600000; const D = 864e5;
  const subs = ["SGLS-1N", "SGOT-4N6T", "SGLS-2N", "SGLS-1N", "SGOT-MNDC", "SGLS-1N", "SGZZ-1N", "SGDC-2N"].filter((x) => SUB[x]);
  const flow = ["Requested", "Requested", "Mechanic Assigned", "Mechanic Assigned", "Moved", "Done", "Done", "Done"];
  const mreqs = subs.map((sub, i) => {
    const b = SEW[i % 3]; const line = b.lines[i % b.lines.length]; const status = flow[i];
    const mech = status === "Requested" ? "" : MECH[i % MECH.length].name;
    const wh = s.machines.filter((m) => m.sub === sub && m.building === "WH")[i] || null;
    return { id: "MR-" + String(i + 1).padStart(4, "0"), sub, qty: 1, building: b.id, line, station: "R" + String(3 + i * 4).padStart(2, "0"), reason: pick(["New style needs it", "Replace machine under repair", "Line balancing", "Extra operator added"]), by: REPORTERS[(i * 3) % REPORTERS.length].name, at: t0 + (8 * H) - (i * 5 * H), need: t0 + ((i % 3) + (status === "Done" ? 0 : 1)) * D, doneAt: status === "Done" && i === 5 ? t0 + 9 * H : null, status, mechanic: mech, machine: ["Moved", "Done"].includes(status) && wh ? wh.no : "" };
  });
  const needleStock = needleRows();
  const issues = []; let n = 0;
  for (let d = 0; d < 3; d += 1) for (let k = 0; k < (d === 0 ? 14 : 18); k += 1) {
    n += 1; const b = pick(SEW); const line = pick(b.lines); const nd = pick(NEEDLES);
    const ret = R(); const old = k % 4 === 0 ? "None (first issue)" : ret < 0.75 ? "Blunt — whole needle" : ret < 0.97 ? "Broken — all pieces found" : "Broken — piece missing";
    issues.push({ id: "NI-" + String(n).padStart(4, "0"), at: t0 - d * D + (7.5 + k * 0.55) * H, building: b.id, line, station: "R" + String(1 + Math.floor(R() * 34)).padStart(2, "0"), operator: pick(REPORTERS).name, needle: nd[1], kind: k % 4 === 0 ? "New issue" : "Exchange", old, status: old === "Broken — piece missing" ? "Quarantine" : "OK", by: NC[d % 3] });
  }
  const spares = partRows();
  const open = s.repairs.filter((r) => r.status !== "Completed").concat(s.repairs.filter((r) => r.status === "Completed").slice(-6));
  // each part is one that fits the machine on its ticket
  const spareOut = open.map((r, i) => { const m = s.machines.find((x) => x.no === r.machine); const fit = m ? PARTS.filter((p) => fitsMachine(p[0], m)) : []; const p = fit[(i * 5) % (fit.length || 1)]; return p && { id: "SI-" + String(i + 1).padStart(4, "0"), at: (r.arrivedAt || r.reportedAt) + 9 * 60000, code: p[0], name: p[1], qty: 1, ticket: r.id, machine: r.machine, by: r.mechanic || MECH[i % MECH.length].name }; }).filter(Boolean).slice(0, 9);
  return { mreqs, needleStock, issues, spares, spareOut, prs: [] };
}
// Style changeover plans: machines taken off a line before a new style (orange on the board) and machines
// coming in from the warehouse for it (cyan). Plus a few machines standing idle on a line (grey).
function seedChange(s) {
  const t0 = today0(); const D = 864e5; const plans = [];
  [["A", "Line 3", "27-118 Polo shirt", 1, "SGLS-1N", 3], ["C", "Line 6", "27-204 Jogger pant", 3, "SGOT-4N6T", 3]].forEach(([b, line, style, d, inSub, n], k) => {
    const on = s.machines.filter((m) => m.building === b && m.line === line && m.state === "Normal");
    const out = on.filter((m, i) => i % 5 === 2).slice(0, 4).map((m) => m.no);
    const used = new Set(s.machines.filter((m) => m.building === b && m.line === line).map((m) => m.station));
    const free = Array.from({ length: 34 }, (_, i) => "R" + String(i + 1).padStart(2, "0")).filter((x) => !used.has(x));
    let wh = s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && m.sub === inSub);
    if (wh.length < n) wh = s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && m.type === "SG");
    const inn = wh.slice(k * n, k * n + n).map((m, i) => ({ no: m.no, station: free[i] })).filter((x) => x.station);
    plans.push({ id: "CO-" + String(k + 1).padStart(2, "0"), style: style + " (demo)", building: b, line, date: t0 + d * D, out, in: inn, status: "Planned" });
  });
  const idle = s.machines.filter((m) => ["Line 2", "Line 5", "Line 7"].includes(m.line) && m.state === "Normal").filter((m, i) => i % 9 === 4).slice(0, 5).map((m) => m.no);
  return { plans, idle };
}
// Machine requests by style, 2–4 per sewing line (Gamini 2026-12-22). Lines 3 and 6 match the changeover
// plans (their incoming machines), so the board's cyan machines and the request strip tell the same story.
const STYLES = { "Line 1": ["ST-2615 Polo shirt", "ST-2702 Rugby polo"], "Line 2": ["ST-2621 Crew-neck tee"], "Line 3": ["27-118 Polo shirt"], "Line 4": ["ST-2633 Zip hoodie", "ST-2710 Sweatshirt"],
  "Line 5": ["ST-2640 Leggings"], "Line 6": ["27-204 Jogger pant"], "Line 7": ["ST-2652 Kids dress", "ST-2718 Kids romper"] };
// 10 requested machines per sewing line (Gamini 2026-12-22): one request per machine, each tied to a warehouse
// machine and a target station. Lines with a style changeover use that plan's incoming (cyan) machines first.
// Types the warehouse can't cover today, so the board's AI suggestion has real shortages to talk about.
const RESERVED = ["SGOT-4N6T", "SGDC-2N"];
const SHORT = { "Line 1": ["SGOT-4N6T", "SGOT-4N6T"], "Line 2": ["SGOT-4N6T", "SGDC-2N"], "Line 3": ["SGOT-4N6T"], "Line 4": ["SGDC-2N", "SGOT-4N6T"], "Line 5": ["SGOT-4N6T", "SGOT-4N6T"], "Line 7": ["SGOT-4N6T"] };
// Running style per line and the new style that replaces it (Gamini 2026-12-22). The new style starts one working
// day (Sunday skipped) after the running style completes; its machine requests are needed by that start date.
const RUNNING = { "Line 1": "ST-2588 Basic tee", "Line 2": "ST-2574 Henley tee", "Line 3": "ST-2591 Polo shirt", "Line 4": "ST-2566 Crew sweatshirt", "Line 5": "ST-2597 Yoga leggings", "Line 6": "ST-2583 Track pant", "Line 7": "ST-2579 Kids tee" };
export const nextWorkday = (t) => { let d = new Date(t + 864e5); if (d.getDay() === 0) d = new Date(d.getTime() + 864e5); return d.getTime(); };
function seedStyles(s, change) {
  const t0 = today0(); const D = 864e5; const out = {};
  BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).forEach((b) => b.lines.forEach((line, li) => {
    const p = (change.plans || []).find((x) => x.building === b.id && x.line === line);
    const done = t0 + [1, 2, 0, 3, 1, 2, 4][li % 7] * D;
    const start = nextWorkday(done);
    const next = p ? p.style.replace(/ \(demo\)$/, "") : (STYLES[line] || ["ST-2600 Basic tee"])[0];
    if (p) p.date = start; // the changeover happens when the new style starts
    out[b.id + "|" + line] = { running: RUNNING[line] || "ST-2500 Basic tee", done, next, start };
  }));
  return out;
}
// requested machines per line (Gamini 2026-12-22: a different count on each line)
const COUNT = { "Line 1": 15, "Line 2": 13, "Line 3": 12, "Line 4": 14, "Line 5": 11, "Line 6": 13, "Line 7": 10 };
const maxSeq = (s, sub) => Math.max(0, ...s.machines.filter((m) => m.sub === sub).map((m) => Number(String(m.no).split("-").pop()) || 0));
function seedLineReqs(s, change) {
  const t0 = today0(); const D = 864e5; const H = 3600000; const out = []; let n = 100;
  const seq = {}; const used = new Set(); const wh = s.machines.filter((m) => m.building === "WH" && SUB[m.sub] && m.sub.startsWith("SG"));
  const MIX = ["Requested", "Requested", "Requested", "Requested", "Mechanic Assigned", "Mechanic Assigned", "Mechanic Assigned", "Moved", "Moved", "Done"];
  BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).forEach((b) => b.lines.forEach((line, li) => {
    const p = (change.plans || []).find((x) => x.building === b.id && x.line === line && x.status !== "Done");
    const styles = STYLES[line] || ["ST-2600 Basic tee"];
    const taken = new Set(s.machines.filter((m) => m.building === b.id && m.line === line).map((m) => m.station));
    const free = []; for (let k = 1; k <= 34; k += 1) { const c = "R" + String(k).padStart(2, "0"); if (!taken.has(c)) free.push(c); }
    const busy = []; for (let k = 1; k <= 34; k += 1) { const c = "R" + String(k).padStart(2, "0"); if (taken.has(c)) busy.push(c); }
    const slots = [];
    (p ? p.in : []).forEach((x) => { slots.push([x.no, x.station]); used.add(x.no); const i = free.indexOf(x.station); if (i >= 0) free.splice(i, 1); });
    const pool = [...free, ...busy.filter((_, i) => i % 3 === li % 3), ...busy];
    const nextStn = () => pool.find((c) => !slots.some((x) => x[1] === c));
    (SHORT[line] || []).forEach((sub) => { const m = wh.find((x) => x.sub === sub && !used.has(x.no)); if (m) used.add(m.no); const stn = nextStn(); if (stn) slots.push([m ? m.no : "", stn, sub]); });
    const want = COUNT[line] || 10;
    for (const m of wh) { if (slots.length >= want) break; if (used.has(m.no) || RESERVED.includes(m.sub)) continue; const stn = pool.find((c) => !slots.some((x) => x[1] === c)); if (!stn) break; used.add(m.no); slots.push([m.no, stn]); }
    slots.forEach(([no0, station, want], k) => {
      // not in the warehouse yet (to buy or rent): give it the next machine number of its type, flagged unsourced
      let no = no0; const unsourced = !no0;
      if (unsourced) { seq[want] = (seq[want] || maxSeq(s, want)) + 1; no = "TF-" + want + "-" + String(seq[want]).padStart(5, "0"); }
      n += 1; const status = want ? (k % 2 ? "Mechanic Assigned" : "Requested") : MIX[(k + li * 3) % MIX.length]; const m = s.machines.find((x) => x.no === no) || { sub: want };
      const sp = (s.mm && s.mm.styles && s.mm.styles[b.id + "|" + line]) || null;
      const style = sp ? sp.next : p ? p.style : styles[k % styles.length];
      out.push({ id: "MR-" + String(n).padStart(4, "0"), style, sub: m.sub, qty: 1, building: b.id, line, station, reason: "New style " + style.split(" ")[0], by: REPORTERS[n % REPORTERS.length].name, at: t0 - (k + 1) * 2 * H, need: sp ? sp.start : t0 + ((k % 3) + (status === "Done" ? 0 : 1)) * D, doneAt: status === "Done" ? t0 + (8 + (k % 4)) * H : null, status, mechanic: status === "Requested" ? "" : MECH[n % MECH.length].name, machine: no, unsourced });
    });
  }));
  return out;
}
export const mmOf = (s) => {
  if (!s.mm) s.mm = seedMM(s);
  if (!s.mm.change) s.mm.change = seedChange(s);
  if (!s.mm.styles) { s.mm.styles = seedStyles(s, s.mm.change); s.mm.rq13 = false; }
  if (!s.mm.rq13) { // replace the earlier demo requests with 10 requested machines per line; keep anything a visitor created
    s.mm.mreqs = [...s.mm.mreqs.filter((r) => !/^MR-\d{4}$/.test(r.id)), ...seedLineReqs(s, s.mm.change)];
    s.mm.rq13 = true;
  }
  if (!s.mm.idle23) { // Gamini 2026-12-23: one flat-seamer standing idle on another line, so the stock check can show "Borrow"
    const c = s.mm.change; const have = new Set(c.idle || []);
    const m = s.machines.find((x) => ["Line 5", "Line 7", "Line 2"].includes(x.line) && x.state === "Normal" && x.sub === "SGOT-4N6T" && !have.has(x.no));
    if (m) c.idle = [...(c.idle || []), m.no];
    s.mm.idle23 = true;
  }
  if (!s.mm.wh) openStock(s);
  registerParts(s.mm); if (!s.mm.shop) openShop(bookOf(s));
  return s.mm;
};
const bookOf = (s) => ({ mm: s.mm, needles: s.needles, repairs: s.repairs, machines: s.machines });
/** Fresh stock, register and purchase requests for this visitor (also used by "Reset these 3 pages"). */
function openStock(s) {
  const f = seedMM(s); const plan = (s.mm.prs || []).filter((p) => p.items.some((i) => String(i.code).startsWith("M-"))); // machine buy / rent requests stay
  Object.assign(s.mm, { needleStock: f.needleStock, spares: f.spares, issues: f.issues, spareOut: f.spareOut, prs: plan, shop: null });
  s.needles = s.needles.filter((n) => !n.issue);
  openBook(s.mm, bookOf(s), today0(), { sup: SUPPLIERS.map((x) => x.name), mech: MECH[0].name });
}
export const resetStock = () => act((s) => { mmOf(s); s.mm.wh.reqs.filter((q) => q.status === "Waiting Spare Part").forEach((q) => { const r = s.repairs.find((x) => x.id === q.ticket); if (r) r.waitingPart = null; }); openStock(s); });
/** Run one stock rule (ytmStock.js) on the visitor's book and save it. Returns { err } or what was posted. */
export const runStock = (fn, args) => act((s) => { mmOf(s); return fn(bookOf(s), args); });
let kn = 0; export const newKey = () => Date.now().toString(36) + "-" + (kn += 1) + "-" + Math.random().toString(36).slice(2, 7);
export const actMM = (fn) => act((s) => fn(mmOf(s), s));
export const useMM = () => mmOf(useYtm());

// ---------- small bits ----------
const PILL = {
  Requested: "bg-amber-100 text-amber-800", "Mechanic Assigned": "bg-blue-100 text-blue-700", Moved: "bg-violet-100 text-violet-700", Done: "bg-emerald-100 text-emerald-700",
};
const Pill = ({ v }) => <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + (PILL[v] || "bg-slate-100 text-slate-700")}>{v}</span>;
const Tabs = ({ tabs, at, set }) => <div className="flex flex-wrap gap-1.5 mb-3">{tabs.map(([k, label, n]) => <button key={k} onClick={() => set(k)} className={"rounded-full px-3.5 py-1.5 text-[13px] font-semibold border " + (at === k ? "bg-[#2469df] border-[#2469df] text-white" : "bg-white border-slate-300 text-slate-700 hover:border-[#2469df]")}>{label}{n !== undefined && <span className={"ml-1.5 rounded-full px-1.5 text-[11px] " + (at === k ? "bg-white/25" : "bg-slate-100")}>{n}</span>}</button>)}</div>;
const isToday = (t) => t >= today0();

// ---------- the hub ----------
const COLS = [
  ["Mechanic", "#2f80ed", [["Machine layout", "ប្លង់ម៉ាស៊ីន", "/machine-board", "floorMap"], ["Machine request", "សំណើម៉ាស៊ីន", "/machine-request", "truckIn"]]],
  ["Repair Machine", "#10b981", [["Repair Machine", "ជួសជុលម៉ាស៊ីន", "/mechanic/repair", "wrench"]]],
  ["Routine Maintenance", "#9b51e0", [["Routine Maintenance", "ថែទាំប្រចាំ", "/mechanic/maintenance", "calendar"]]],
  ["Needle Control & Spare Parts", "#f43f5e", [["Needle Control", "ការគ្រប់គ្រងម្ជុល", "/needle-control", "brokenNeedle"], ["Spare Parts", "គ្រឿងបន្លាស់", "/spare-parts", "boxCheck"]]],
  ["Purchase", "#f58b40", [["Purchase", "ការទិញ", "/purchase", "request"]]],
  ["System Admin", "#64748b", [["System Admin", "រដ្ឋបាលប្រព័ន្ធ", "/administration", "gearWrench"]]],
];
// Compact card — the same look as the YTM "Machines List" tiles: white card, picture square left,
// bold title, Khmer under it, coloured top bar per column (Gamini 2026-12-22: the hub fits one screen).
function HubTile({ title, km, to, icon, tone, note, alert }) {
  return (
    <Link to={BASE + to} className="group relative block rounded-[14px] border border-[#dfe8f5] bg-white shadow-[0_8px_24px_#0003] hover:-translate-y-0.5 hover:border-[#518efb] transition overflow-hidden">
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: tone }} />
      <div className="flex items-center gap-3 px-3 pt-3.5 pb-2">
        <span className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: tone + "1f" }}><Icon name={icon} size={40} /></span>
        <span className="min-w-0"><span className="block text-[15px] font-bold text-[#243650] leading-tight group-hover:text-[#2469df]">{title}</span><span className="block text-[12px] text-slate-500 leading-tight mt-0.5" style={KM} data-no-i18n>{km}</span></span>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-1.5 text-[12px] text-slate-600"><span className="truncate">{note}</span><ArrowRight size={13} className="shrink-0 text-[#f58b40] group-hover:translate-x-0.5 transition" /></div>
      {alert ? <span className="absolute top-2.5 right-2.5 rounded-full bg-red-500 text-white text-[11px] font-bold px-2 py-0.5">{alert}</span> : null}
    </Link>
  );
}
export function MachineMgmtHub() {
  const s = useYtm(); const mm = mmOf(s);
  const open = openRepairs(); const pmDue = s.machines.filter((m) => ["Late", "Today"].includes(pmState(m))).length;
  const reqOpen = mm.mreqs.filter((r) => r.status !== "Done").length; const lowSp = mm.spares.filter((p) => p.qty < p.min).length;
  const lowNd = mm.needleStock.filter((p) => p.qty < p.min).length; const quarantine = mm.issues.filter((x) => x.status === "Quarantine").length;
  const prOpen = mm.prs.filter((p) => !CLOSED.includes(p.status)).length;
  // same count as the TV board (sewing lines of Building A · B · C), so the hub and the board agree
  const inLine = s.machines.filter((m) => ["A", "B", "C"].includes(m.building) && ((BUILDINGS.find((b) => b.id === m.building) || {}).lines || []).includes(m.line)).length;
  const NOTE = {
    "/machine-board": [`${inLine} machines on sewing lines · ${s.bins.length} bins`, 0], "/machine-request": [`${reqOpen} open requests`, reqOpen],
    "/mechanic/repair": [`${open.length} machines down now`, open.length], "/mechanic/maintenance": [`${pmDue} PM due today / late`, pmDue],
    "/needle-control": [`${mm.issues.filter((x) => isToday(x.at)).length} needles issued today`, quarantine + lowNd], "/spare-parts": [`${lowSp} parts below minimum`, lowSp],
    "/purchase": [`${prOpen} purchase requests open`, prOpen], "/administration": ["Blocks & bins · machine types · users", 0],
  };
  return (
    <div className="px-3 md:px-6 pb-6">
      <div className="px-1 pt-3 pb-2 flex flex-wrap items-baseline gap-x-3"><h1 className="text-[19px] md:text-[20px] font-bold text-white">Machine Management</h1><span className="text-[12.5px] text-slate-300" style={KM}>ការគ្រប់គ្រងម៉ាស៊ីន</span></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 xl:gap-4">
        {COLS.map(([head, tone, tiles], i) => (
          <div key={head} className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 rounded-full bg-[#1e2c41] border border-[#31425b] pl-1 pr-3 py-1 self-start max-w-full"><span className="flex items-center justify-center w-6 h-6 rounded-full text-white text-[12px] font-black" style={{ background: tone }}>{i + 1}</span><span className="text-white text-[12px] font-extrabold uppercase tracking-wider truncate">{head}</span></div>
            {tiles.map(([t, km, to, icon]) => <HubTile key={to} title={t} km={km} to={to} icon={icon} tone={tone} note={NOTE[to][0]} alert={NOTE[to][1]} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- 1 · Machine request ----------
// Gamini 2026-12-23: stock check strip (requested vs warehouse vs changeover → YAI Borrow / Buy / Rent), a Stock
// column per request with its action, a "By line & style" view and a style-based New request. Every figure comes
// from stockPlan() in ytmSuggest.js — the same plan the TV board's YAI suggestion and the YTM PA read.
const FLOW = ["Requested", "Mechanic Assigned", "Moved", "Done"];
const typeShort = (sub) => (sub || "").replace(/^(SG|CG|OT)/, "").replace(/-/g, "");
const lineN = (l) => Number(String(l).replace(/\D/g, "")) || 0;
// Machine list per garment (operation breakdown, demo) — what a full line needs to sew that style.
const STYLE_OB = [
  [/polo|rugby/i, { "SGLS-1N": 8, "SGLS-2N": 1, "SGLS-ET": 1, "SGOL-4T": 6, "SGCS-CB": 5, "SGCS-FB": 2, "SGOT-4N6T": 2, "SGOT-BT": 2, "SGOT-BNH": 1, "SGOT-BNS": 1 }],
  [/hoodie|sweatshirt/i, { "SGLS-1N": 6, "SGOL-4T": 8, "SGCS-CB": 5, "SGOT-4N6T": 4, "SGOT-BT": 2, "SGOT-MNDC": 1 }],
  [/legging/i, { "SGOT-4N6T": 8, "SGOL-4T": 5, "SGCS-CB": 4, "SGCS-CBCS": 2, "SGOT-MNDC": 2, "SGLS-1N": 2 }],
  [/pant|jogger|short/i, { "SGLS-1N": 6, "SGOL-4T": 6, "SGCS-CB": 4, "SGOT-4N6T": 3, "SGOT-MNDC": 2, "SGOT-BT": 3, "SGDC-2N": 2 }],
  [/dress|romper/i, { "SGLS-1N": 8, "SGOL-4T": 5, "SGCS-CB": 3, "SGLS-2N": 2, "SGZZ-1N": 1, "SGOT-BNH": 1, "SGOT-BNS": 1, "SGOL-3TS": 2 }],
  [/tee|t-shirt|henley/i, { "SGLS-1N": 4, "SGOL-4T": 8, "SGCS-CB": 6, "SGCS-FB": 2, "SGOT-4N6T": 2 }],
];
const SRC_TONE = { wh: "bg-emerald-100 text-emerald-800", change: "bg-teal-100 text-teal-800", borrow: "bg-violet-100 text-violet-800", borrowed: "bg-violet-100 text-violet-800", buy: "bg-amber-100 text-amber-900", rent: "bg-cyan-100 text-cyan-800", order: "bg-blue-100 text-blue-800", line: "bg-slate-100 text-slate-600" };
const SRC_LABEL = { wh: "Warehouse", change: "Changeover", borrow: "Borrow", borrowed: "Borrowed", buy: "Buy", rent: "Rent", order: "On order", line: "On line" };
const Chip = ({ k, n, title }) => <span title={title} className={"inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + SRC_TONE[k]}><span>{SRC_LABEL[k]}</span>{n !== undefined && <b>{n}</b>}</span>;

// Raise one PR (buy or rent) for a set of requests of one machine type, and mark them "on order".
function raiseFor(rs, mode) {
  if (!rs.length) return "";
  const sub = rs[0].sub; const id = stamp("PR"); const nm = (SUB[sub] || {}).en || sub;
  actMM((x) => {
    x.prs.unshift({ id, at: Date.now(), kind: mode === "buy" ? "Machine — Buy" : "Machine — Rent", supplier: mode === "buy" ? SUPPLIERS[0].name : SUPPLIERS[3].name,
      items: [{ code: (mode === "buy" ? "M-BUY-" : "M-RENT-") + sub, name: nm + (mode === "buy" ? " (buy)" : " (rent, per month)"), qty: rs.length, price: mode === "buy" ? PRICE.buy : PRICE.rentMonth }],
      status: "PR Raised", po: "", by: ME.name, mr: rs.map((r) => r.id) });
    rs.forEach((r) => { const q = x.mreqs.find((y) => y.id === r.id); if (q) q.src = { kind: mode, pr: id }; });
  });
  return id;
}
function borrowFor(r, a) {
  actMM((x) => { const q = x.mreqs.find((y) => y.id === r.id); if (!q) return; q.src = { kind: "borrow", from: a.from, prev: q.machine, prevUnsourced: !!q.unsourced }; q.machine = a.no; q.unsourced = false; });
}
// Undo one action (or all, with ids = null): delete the PRs raised here and give back borrowed machines.
function undoActions(ids) {
  actMM((x) => {
    const hit = (r) => r.src && ["Requested", "Mechanic Assigned"].includes(r.status) && (!ids || ids.includes(r.id));
    const prs = new Set(); x.mreqs.filter(hit).forEach((r) => { if (r.src.pr) prs.add(r.src.pr); });
    x.mreqs.forEach((r) => {
      if (!(hit(r) || (r.src && r.src.pr && prs.has(r.src.pr) && ["Requested", "Mechanic Assigned"].includes(r.status)))) return;
      if (r.src.kind === "borrow") { r.machine = r.src.prev || ""; r.unsourced = !!r.src.prevUnsourced; }
      delete r.src;
    });
    x.prs = x.prs.filter((p) => !(p.mr && prs.has(p.id)));
  });
}

function StockCell({ r, a, onBorrow, onBuy, onRent, onUndo }) {
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  if (!["Requested", "Mechanic Assigned"].includes(r.status)) return <span className="text-[12px] text-slate-500">{r.status === "Done" ? "On line" : "Moving"}</span>;
  if (!a) return <span className="text-slate-400">—</span>;
  const btn = "rounded border px-1.5 py-0.5 text-[11px] font-semibold ";
  return <span className="inline-flex items-center gap-1" title={a.why}>
    <Chip k={a.kind} />
    {(a.kind === "wh" || a.kind === "change" || a.kind === "borrowed") && a.no && <span className="font-mono text-[11px] text-slate-600">{a.no.split("-").slice(-2).join("-")}</span>}
    {a.kind === "change" && <span className="text-[11px] text-slate-500">{a.line}</span>}
    {a.kind === "order" && <span className="font-mono text-[11px] text-blue-700">{a.pr}</span>}
    {a.kind === "borrow" && <button onClick={stop(onBorrow)} className={btn + "border-violet-400 text-violet-800 hover:bg-violet-50"}>Borrow</button>}
    {a.kind === "buy" && <button onClick={stop(onBuy)} className={btn + "border-amber-400 text-amber-800 hover:bg-amber-50"}>Create PR</button>}
    {a.kind === "rent" && <button onClick={stop(onRent)} className={btn + "border-cyan-400 text-cyan-800 hover:bg-cyan-50"}>Rent request</button>}
    {(a.kind === "order" || a.kind === "borrowed") && <button onClick={stop(onUndo)} className={btn + "border-slate-300 text-slate-600 hover:bg-slate-50"} title="Undo">↺</button>}
  </span>;
}

function ByLineStyle({ mm, plan }) {
  const groups = useMemo(() => {
    const g = {};
    mm.mreqs.forEach((r) => { const k = r.building + "|" + r.line + "|" + (r.style || "—"); (g[k] = g[k] || { b: r.building, line: r.line, style: r.style || "—", rs: [] }).rs.push(r); });
    return Object.values(g).sort((a, b) => lineN(a.line) - lineN(b.line) || a.b.localeCompare(b.b) || a.style.localeCompare(b.style));
  }, [mm.mreqs]);
  const C = { Requested: "#f59e0b", "Mechanic Assigned": "#3b82f6", Moved: "#8b5cf6", Done: "#10b981" };
  return <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3">{groups.map((g) => {
    const n = g.rs.length; const need = Math.min(...g.rs.map((r) => r.need || r.at + 864e5));
    const by = {}; g.rs.forEach((r) => { by[r.sub] = (by[r.sub] || 0) + 1; });
    const st = FLOW.map((k) => [k, g.rs.filter((r) => r.status === k).length]);
    const src = {}; g.rs.forEach((r) => { const a = plan.alloc[r.id]; if (a && ["Requested", "Mechanic Assigned"].includes(r.status)) src[a.kind] = (src[a.kind] || 0) + 1; });
    return <Card key={g.b + g.line + g.style} pad={false}><div className="p-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-bold text-[15px] text-slate-900">{g.line}</span><span className="text-slate-300">·</span>
        <span className="font-semibold text-[13.5px] text-slate-800">{g.style}</span>
        <span className="ml-auto text-[12px] text-slate-500"><span>Needed</span> <b className="text-slate-800">{fmtD(need)}</b></span>
      </div>
      <div className="mt-0.5 text-[12px] text-slate-500"><span>{"Building " + g.b}</span> · <b className="text-slate-800 text-[13px]">{n}</b> <span>machines</span></div>
      <div className="mt-2 flex flex-wrap gap-1">{Object.entries(by).sort((a, b) => b[1] - a[1]).map(([sub, k]) => <span key={sub} title={(SUB[sub] || {}).en} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11.5px] text-slate-700"><b>{k}</b> × <span className="font-mono">{typeShort(sub)}</span></span>)}</div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-100">{st.map(([k, v]) => v > 0 && <div key={k} title={k + ": " + v} style={{ width: (v / n) * 100 + "%", background: C[k] }} />)}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 text-[11.5px] text-slate-600">{st.map(([k, v]) => <span key={k} className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: C[k] }} /><span>{k}</span> <b>{v}</b></span>)}</div>
      {Object.keys(src).length > 0 && <div className="mt-1.5 flex flex-wrap gap-1 items-center"><span className="text-[11px] uppercase tracking-wide text-slate-400 mr-0.5">Stock</span>{["wh", "change", "borrow", "borrowed", "buy", "rent", "order"].filter((k) => src[k]).map((k) => <Chip key={k} k={k} n={src[k]} />)}</div>}
    </div></Card>;
  })}</div>;
}

// New request by style: pick line + style → machine types and counts the style needs, minus what the line has
// and what is already requested; live stock check per type; one request per machine on submit.
function styleNeeds(s, mm, b, line, style) {
  const ob = (STYLE_OB.find(([re]) => re.test(style)) || [])[1];
  const inLine = {}; s.machines.filter((m) => m.building === b && m.line === line).forEach((m) => { inLine[m.sub] = (inLine[m.sub] || 0) + 1; });
  const openR = mm.mreqs.filter((r) => r.building === b && r.line === line && (r.style || "") === style && r.status !== "Done");
  const asked = {}; openR.forEach((r) => { asked[r.sub] = (asked[r.sub] || 0) + 1; });
  let src = "Style machine list (operation breakdown, demo)"; let need = ob;
  if (!need) { src = "This line's machine requests"; need = {}; mm.mreqs.filter((r) => r.building === b && r.line === line).forEach((r) => { need[r.sub] = (need[r.sub] || 0) + 1; }); }
  const claimed = new Set(mm.mreqs.filter((r) => r.status !== "Done").map((r) => r.machine).filter(Boolean));
  const idle = new Set(((mm.change || {}).idle) || []);
  const rows = Object.entries(need).map(([sub, k]) => {
    const have = ob ? inLine[sub] || 0 : 0; const req = asked[sub] || 0; const qty = Math.max(0, k - have - req);
    const free = s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && m.sub === sub && !claimed.has(m.no)).length;
    const idleN = s.machines.filter((m) => idle.has(m.no) && m.sub === sub && !claimed.has(m.no) && !(m.building === b && m.line === line)).length;
    return { sub, need: k, have, req, qty, free, idle: idleN };
  }).sort((a, b2) => b2.qty - a.qty || b2.need - a.need);
  return { src, rows };
}
function NewByStyle({ s, mm, neu, setNeu, onDone }) {
  const lines = blocksOf(neu.building).filter((l) => l.startsWith("Line"));
  const sp = (mm.styles || {})[neu.building + "|" + neu.line] || {};
  const styles = [...new Set([...(STYLES[neu.line] || []), sp.next].filter(Boolean))];
  const calc = useMemo(() => styleNeeds(s, mm, neu.building, neu.line, neu.style || ""), [s, mm, neu.building, neu.line, neu.style]);
  const qty = (sub, d) => (neu.qty && neu.qty[sub] !== undefined ? neu.qty[sub] : d);
  const pick = (b, line) => { const sp2 = (mm.styles || {})[b + "|" + line] || {}; const st2 = [...new Set([...(STYLES[line] || []), sp2.next].filter(Boolean))]; return { style: st2[st2.length > 1 ? 1 : 0] || "", need: sp2.start ? isoDay(sp2.start) : "", qty: {} }; };
  const total = calc.rows.reduce((a, r) => a + (Number(qty(r.sub, r.qty)) || 0), 0);
  const submit = () => {
    if (!neu.style) { onDone("Pick the style"); return; }
    if (!total) { onDone("Nothing to request — the line already has these machines"); return; }
    const t0 = today0(); const need = neu.need ? new Date(neu.need + "T08:00:00").getTime() : (sp.start || t0 + 864e5);
    actMM((x, st) => {
      const busy = new Set(x.mreqs.filter((r) => r.building === neu.building && r.line === neu.line && r.status !== "Done").map((r) => r.station));
      const slots = slotsOf(neu.building, neu.line).map((o) => (typeof o === "string" ? o : o.value)).filter((c) => !busy.has(c));
      const claimed = new Set(x.mreqs.filter((r) => r.status !== "Done").map((r) => r.machine).filter(Boolean));
      const seq = {}; let k = 0;
      calc.rows.forEach((row) => {
        const n = Number(qty(row.sub, row.qty)) || 0;
        for (let i = 0; i < n; i += 1) {
          const m = st.machines.find((y) => y.building === "WH" && y.state === "Normal" && y.sub === row.sub && !claimed.has(y.no));
          let no = m ? m.no : ""; if (m) claimed.add(m.no);
          if (!no) { seq[row.sub] = (seq[row.sub] || maxSeq(st, row.sub) + x.mreqs.filter((r) => r.unsourced && r.sub === row.sub).length) + 1; no = "TF-" + row.sub + "-" + String(seq[row.sub]).padStart(5, "0"); }
          x.mreqs.unshift({ id: stamp("MR") + String.fromCharCode(65 + (k % 26)), style: neu.style, sub: row.sub, qty: 1, building: neu.building, line: neu.line, station: slots[k] || "", reason: "New style " + neu.style.split(" ")[0], by: ME.name, at: Date.now(), need, status: "Requested", mechanic: "", machine: no, unsourced: !m, visitor: true });
          k += 1;
        }
      });
    });
    onDone(null, total);
  };
  return <div>
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
      <Field label="Building" req><Sel value={neu.building} onChange={(v) => { const l = blocksOf(v).filter((x) => x.startsWith("Line"))[0]; setNeu({ ...neu, building: v, line: l, ...pick(v, l) }); }} options={SEW.map((b) => ({ value: b.id, label: b.en }))} /></Field>
      <Field label="Line" req><Sel value={neu.line} onChange={(v) => setNeu({ ...neu, line: v, ...pick(neu.building, v) })} options={lines} /></Field>
      <Field label="Style" req><Input list="ytm-mr-styles" value={neu.style || ""} onChange={(e) => setNeu({ ...neu, style: e.target.value, qty: {} })} placeholder="e.g. ST-2702 Rugby polo" /><datalist id="ytm-mr-styles">{styles.map((x) => <option key={x} value={x} />)}</datalist></Field>
      <Field label="Needed date"><Input type="date" value={neu.need || ""} onChange={(e) => setNeu({ ...neu, need: e.target.value })} /></Field>
    </div>
    {sp.running && <div className="mt-2 text-[12px] text-slate-500"><span>Running now</span> <b className="text-slate-700">{sp.running}</b> · <span>completes</span> <b className="text-slate-700">{fmtD(sp.done)}</b></div>}
    <div className="mt-3 rounded-lg border border-slate-200 overflow-hidden">
      <div className="px-3 py-1.5 bg-slate-50 text-[12px] text-slate-600 flex items-center gap-2"><span className="font-semibold text-slate-700">Machines for this style</span><span>·</span><span>{calc.src}</span><span className="ml-auto"><span>To request</span> <b className="text-orange-600 text-[14px]">{total}</b></span></div>
      <div className="max-h-[300px] overflow-y-auto">
      <table className="w-full text-[12.5px]">
        <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="px-3 py-1 font-semibold">Machine type</th><th className="px-2 py-1 font-semibold text-right">Style needs</th><th className="px-2 py-1 font-semibold text-right">In line now</th><th className="px-2 py-1 font-semibold text-right">Already requested</th><th className="px-2 py-1 font-semibold text-right">To request</th><th className="px-3 py-1 font-semibold">Stock check</th></tr></thead>
        <tbody>{calc.rows.map((r) => { const q = Number(qty(r.sub, r.qty)) || 0; const sh = Math.max(0, q - r.free); const bor = Math.min(sh, r.idle);
          return <tr key={r.sub} className="border-t border-slate-100">
            <td className="px-3 py-1"><span className="font-mono font-semibold">{typeShort(r.sub)}</span> <span className="text-slate-600">{(SUB[r.sub] || {}).en}</span></td>
            <td className="px-2 py-1 text-right tabular-nums">{r.need}</td><td className="px-2 py-1 text-right tabular-nums">{r.have}</td><td className="px-2 py-1 text-right tabular-nums">{r.req}</td>
            <td className="px-2 py-1 text-right"><input type="number" min="0" value={qty(r.sub, r.qty)} onChange={(e) => setNeu({ ...neu, qty: { ...(neu.qty || {}), [r.sub]: Math.max(0, Number(e.target.value) || 0) } })} className="w-14 rounded border border-slate-300 px-1 py-0.5 text-right tabular-nums" /></td>
            <td className="px-3 py-1">{!q ? <span className="text-slate-400">—</span> : <span className="flex flex-wrap gap-1 items-center">
              {q - sh > 0 && <Chip k="wh" n={q - sh} />}{bor > 0 && <Chip k="borrow" n={bor} />}{sh - bor > 0 && <Chip k="rent" n={sh - bor} title="Short after warehouse and idle machines — YAI picks rent or buy once the request is in" />}
              <span className="text-[11px] text-slate-400"><span>free in warehouse</span> {r.free}</span></span>}</td>
          </tr>; })}
          {!calc.rows.length && <tr><td colSpan={6} className="px-3 py-2 text-slate-500">Type or pick a style to see its machines.</td></tr>}
        </tbody>
      </table></div>
    </div>
    <div className="mt-3 flex justify-end gap-2"><Btn onClick={() => setNeu(null)}>Cancel</Btn><Btn tone="orange" onClick={submit}>Send request</Btn></div>
  </div>;
}
const isoDay = (t) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export function MachineRequest() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("open"); const [list, setList] = useState(false); const [sel, setSel] = useState(null); const [neu, setNeu] = useState(null); const [mech, setMech] = useState(MECH[0].id); const [pickNo, setPickNo] = useState("");
  const plan = useMemo(() => stockPlan(s, mm, today0()), [s, mm]);
  const rows = tab === "open" ? mm.mreqs.filter((r) => r.status !== "Done") : tab === "all" || tab === "byline" ? mm.mreqs : mm.mreqs.filter((r) => r.status === tab);
  const cur = sel ? mm.mreqs.find((r) => r.id === sel) : null;
  const spare = cur ? s.machines.filter((m) => m.sub === cur.sub && (m.building === "WH" || m.line === "Spare Area") && m.state === "Normal").slice(0, 30) : [];
  const acted = mm.mreqs.some((r) => r.src && ["Requested", "Mechanic Assigned"].includes(r.status));
  const visitor = mm.mreqs.some((r) => r.visitor && r.status !== "Done") || !!(mm.plan && (Object.keys(mm.plan.dec || {}).length || (mm.plan.chat || []).length));
  const onBuy = (rs) => { const id = raiseFor(rs, "buy"); toast(`${id} raised — buy ${rs.length} × ${typeShort(rs[0].sub)} · see Purchase`); };
  const onRent = (rs) => { const id = raiseFor(rs, "rent"); toast(`${id} raised — rent ${rs.length} × ${typeShort(rs[0].sub)} · see Purchase`); };
  const step = (r) => {
    if (r.status === "Requested") { const me = MECHANICS.find((x) => x.id === mech) || MECH[0]; actMM((x) => { const q = x.mreqs.find((y) => y.id === r.id); q.status = "Mechanic Assigned"; q.mechanic = me.name; }); toast(me.name + " assigned"); }
    else if (r.status === "Mechanic Assigned") {
      const pre = r.machine && spare.find((m) => m.no === r.machine);
      const no = pickNo || (r.src && r.src.kind === "borrow" ? r.machine : (pre || spare[0] || {}).no); if (!no) { toast("No spare machine of this type in the warehouse"); return; }
      moveMachine(no, r.building, r.line, r.station, "Machine request " + r.id, r.mechanic);
      actMM((x) => { const q = x.mreqs.find((y) => y.id === r.id); q.status = "Moved"; q.machine = no; }); toast(no + " moved to " + r.line + " " + r.station + " — layout updated"); setPickNo("");
    } else if (r.status === "Moved") { actMM((x) => { const q = x.mreqs.find((y) => y.id === r.id); q.status = "Done"; q.doneAt = Date.now(); }); toast("Line leader confirmed — request done"); setSel(null); }
  };
  const resetDemo = () => { resetPlan(); undoActions(null); actMM((x) => { x.mreqs = x.mreqs.filter((r) => !(r.visitor && ["Requested", "Mechanic Assigned"].includes(r.status))); }); toast("Demo reset — decisions, PRs, borrows and new requests from this page removed"); };
  const cnt = (k) => mm.mreqs.filter((r) => r.status === k).length;
  const openNew = () => { const b = "A"; const line = "Line 1"; const sp = (mm.styles || {})[b + "|" + line] || {}; const st = [...new Set([...(STYLES[line] || []), sp.next].filter(Boolean))]; setNeu({ building: b, line, style: st[st.length > 1 ? 1 : 0] || "", need: sp.start ? isoDay(sp.start) : "", qty: {} }); };
  return <Page crumbs={[["Machine request"]]} title="Machine request" km="សំណើម៉ាស៊ីន" right={<div className="flex gap-2">{(acted || visitor) && <Btn onClick={resetDemo}>↺ Reset demo</Btn>}<Btn tone="orange" onClick={openNew}><Plus size={14} /> New request</Btn></div>}>
    <MachinePlanView s={s} mm={mm} toast={toast} />
    <Card pad={false} className="mb-3">
      <button onClick={() => setList(!list)} className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left hover:bg-slate-50">
        <span className="font-bold text-[14px] text-slate-800">5 · Request list</span>
        <span className="text-[12px] text-slate-500">every machine request with its station, mechanic and stock</span>
        <span className="ml-auto flex flex-wrap gap-1.5 text-[12px]">{FLOW.map((k, i) => <span key={k} className={"rounded-md px-2 py-0.5 font-semibold " + ["bg-amber-100 text-amber-900", "bg-blue-100 text-blue-800", "bg-violet-100 text-violet-800", "bg-emerald-100 text-emerald-800"][i]}><span>{k}</span> {cnt(k)}</span>)}</span>
        <span className="text-[12px] font-semibold text-[#2469df]">{list ? "Hide ▲" : "Show ▼"}</span>
      </button>
      {list && <div className="border-t border-slate-100 p-3">
    <Tabs at={tab} set={setTab} tabs={[["open", "Open", mm.mreqs.filter((r) => r.status !== "Done").length], ...FLOW.map((k) => [k, k, cnt(k)]), ["all", "All", mm.mreqs.length], ["byline", "By line & style", new Set(mm.mreqs.map((r) => r.building + r.line + r.style)).size]]} />
    {tab === "byline" ? <ByLineStyle mm={mm} plan={plan} /> : <DataTable name="machine-requests" rows={rows} onRow={(r) => setSel(r.id)} cols={[
      { key: "id", label: "Request No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Requested", value: (r) => fmtT(r.at) },
      { key: "style", label: "Style", value: (r) => r.style || "—" }, { key: "need", label: "Needed date", value: (r) => fmtD(r.need || r.at + 864e5) }, { key: "sub", label: "Machine type", value: (r) => (SUB[r.sub] || {}).en || r.sub }, { key: "to", label: "To", value: (r) => `Building ${r.building} · ${r.line} ${r.station}` },
      { key: "reason", label: "Reason" }, { key: "by", label: "Requested by" }, { key: "mechanic", label: "Mechanic", value: (r) => r.mechanic || "—" },
      { key: "machine", label: "Machine", render: (r) => (r.machine && !r.unsourced ? <Mono v={r.machine} /> : <span className="text-slate-400">—</span>) },
      { key: "stock", label: "Stock", value: (r) => { const a = plan.alloc[r.id]; return a ? SRC_LABEL[a.kind] : ""; }, render: (r) => { const a = plan.alloc[r.id]; return <StockCell r={r} a={a}
        onBorrow={() => { borrowFor(r, a); toast(`${a.no} borrowed from ${a.from} for ${r.line} ${r.station}`); }}
        onBuy={() => onBuy([r])} onRent={() => onRent([r])} onUndo={() => { undoActions([r.id]); toast("Undone"); }} />; } },
      { key: "status", label: "Status", render: (r) => <Pill v={r.status} /> }]} />}
      </div>}
    </Card>
    <Modal open={!!cur} onClose={() => setSel(null)} title={cur ? "Machine request " + cur.id : ""} foot={cur && cur.status !== "Done" ? <><Btn onClick={() => setSel(null)}>Close</Btn><Btn tone="green" onClick={() => step(cur)}>{cur.status === "Requested" ? "Assign mechanic" : cur.status === "Mechanic Assigned" ? "Machine moved" : "Confirm done"}</Btn></> : null}>
      {cur && <>
        <div className="flex items-center gap-1 mb-3 flex-wrap">{FLOW.map((k, i) => <React.Fragment key={k}><span className={"rounded-full px-2.5 py-1 text-[12px] font-semibold " + (FLOW.indexOf(cur.status) >= i ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500")}>{i + 1}. {k}</span>{i < 3 && <ArrowRight size={13} className="text-slate-400" />}</React.Fragment>)}</div>
        <Kv rows={[["Style", cur.style || "—"], ["Qty", cur.qty], ["Machine type", (SUB[cur.sub] || {}).en], ["Send to", `Building ${cur.building} · ${cur.line} ${cur.station}`], ["Reason", cur.reason], ["Requested by", cur.by + " · " + fmtT(cur.at)], ["Mechanic", cur.mechanic || "—"], ["Machine", cur.machine && !cur.unsourced ? cur.machine : "—"]]} />
        {plan.alloc[cur.id] && ["Requested", "Mechanic Assigned"].includes(cur.status) && <div className="mt-3 flex items-center gap-2 text-[12.5px]"><span className="text-slate-500">Stock</span><Chip k={plan.alloc[cur.id].kind} /><span className="text-slate-700">{plan.alloc[cur.id].why}</span></div>}
        {cur.status === "Requested" && <div className="mt-3"><Field label="Assign mechanic"><Sel value={mech} onChange={setMech} options={MECH.map((m) => ({ value: m.id, label: m.name }))} /></Field></div>}
        {cur.status === "Mechanic Assigned" && !(cur.src && cur.src.kind === "borrow") && <div className="mt-3"><Field label={`Machine from the warehouse (${spare.length} free)`}><Sel value={pickNo} onChange={setPickNo} options={spare.map((m) => ({ value: m.no, label: `${m.no} · ${m.line} ${m.station}` }))} placeholder="First free machine" /></Field><div className="text-[12px] text-slate-500 mt-1">Moving it updates the machine's location in Machine layout.</div></div>}
      </>}
    </Modal>
    <Modal open={!!neu} onClose={() => setNeu(null)} title="New machine request — by style" width={1000}>
      {neu && <NewByStyle s={s} mm={mm} neu={neu} setNeu={setNeu} onDone={(err, n) => { if (err) { toast(err); return; } toast(`${n} machine requests sent to the mechanics`); setNeu(null); setTab("open"); }} />}
    </Modal>{toastNode}
  </Page>;
}

export const mmCounts = () => { const mm = mmOf(getYtm()); return { "Open machine requests": mm.mreqs.filter((r) => r.status !== "Done").length, "Needle quarantine": mm.issues.filter((x) => x.status === "Quarantine").length, "Low spare parts": mm.spares.filter((p) => p.qty < p.min).length }; };
