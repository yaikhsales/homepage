// YTM demo — "Machine Management": the first YTM tab and its landing page (Gamini 2026-12-22).
// Same look as the FC hub: numbered pill headers over columns of big picture tiles, on the navy page.
//   1 Mechanic (Machine layout · Machine request) · 2 Repair Machine · 3 Routine Maintenance ·
//   4 Needle Control · Spare Parts · 5 Purchase · 6 System Admin
// Machine request, Needle Control, Spare Parts and Purchase are new pages; the others open the YTM pages that
// already do that job. All data is fake and lives in this browser with the rest of the YTM demo (state.mm).
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PRICE, stockPlan } from "./ytmSuggest";
import { Wrench, ShoppingCart, Plus, AlertTriangle, ArrowRight } from "lucide-react";
import { useYtm, act, getYtm, moveMachine, openRepairs, pmState, nextPm, mins, slotsOf, ME, today0 } from "./ytmStore";
import { SUB, SUBTYPES, PROB, MECHANICS, REPORTERS, SUPPLIERS, BUILDINGS, blocksOf, dayKey } from "./ytmSeed";
import { Icon } from "./ytmIcons";
import { Page, Card, Mono, Btn, Field, Input, Sel, Modal, Kv, Stat, DataTable, useToast, BASE, fmtT, fmtD, KM } from "./ytmUi";

// ---------- demo data (seeded once per day with the rest of YTM) ----------
const NEEDLES = [
  ["ND-DB11", "DBx1 #11", "Lockstitch — light fabric", 420, 150], ["ND-DB14", "DBx1 #14", "Lockstitch — medium fabric", 360, 150],
  ["ND-DB16", "DBx1 #16", "Lockstitch — denim / heavy", 140, 80], ["ND-DC11", "DCx27 #11", "Overlock — knit", 300, 120],
  ["ND-DC14", "DCx27 #14", "Overlock — woven", 95, 120], ["ND-UY11", "UYx128GAS #11", "Flat-seamer / coverstitch", 260, 100],
  ["ND-TV14", "TVx7 #14", "Multi-needle waistband", 60, 40], ["ND-DP16", "DPx5 #16", "Bartack / button", 75, 40],
];
const PARTS = [
  ["SP-001", "Hook (rotating) — lockstitch", "SG", "A1-01", 14, 10, 40, "pc", 18], ["SP-002", "Bobbin case", "SG", "A1-02", 32, 20, 80, "pc", 4.5],
  ["SP-003", "Bobbin (aluminium)", "SG", "A1-03", 260, 200, 800, "pc", 0.3], ["SP-004", "Presser foot — standard", "SG", "A1-04", 18, 15, 50, "pc", 3.2],
  ["SP-005", "Needle plate", "SG", "A2-01", 6, 8, 30, "pc", 7.5], ["SP-006", "Feed dog", "SG", "A2-02", 11, 8, 30, "pc", 6],
  ["SP-007", "Looper — overlock", "OT", "A2-03", 4, 6, 20, "pc", 22], ["SP-008", "Upper knife — overlock", "OT", "A2-04", 9, 6, 24, "pc", 9],
  ["SP-009", "Lower knife — overlock", "OT", "A3-01", 12, 6, 24, "pc", 8], ["SP-010", "Tension spring", "SG", "A3-02", 70, 40, 150, "pc", 0.6],
  ["SP-011", "Thread take-up lever", "SG", "A3-03", 5, 5, 20, "pc", 12], ["SP-012", "Servo motor control box", "SG", "A3-04", 2, 2, 6, "pc", 95],
  ["SP-013", "V-belt M-type", "CG", "A4-01", 15, 10, 40, "pc", 2.8], ["SP-014", "Oil seal kit", "SG", "A4-02", 3, 10, 40, "set", 5.5],
  ["SP-015", "Sewing machine oil 1L", "ALL", "A4-03", 24, 20, 60, "btl", 4], ["SP-016", "Cutter blade 8\" (straight knife)", "CG", "A4-04", 7, 5, 20, "pc", 11],
];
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
  const needleStock = NEEDLES.map(([code, name, use, qty, min]) => ({ code, name, use, qty, min }));
  const issues = []; let n = 0;
  for (let d = 0; d < 3; d += 1) for (let k = 0; k < (d === 0 ? 14 : 18); k += 1) {
    n += 1; const b = pick(SEW); const line = pick(b.lines); const nd = pick(NEEDLES);
    const ret = R(); const old = k % 4 === 0 ? "None (first issue)" : ret < 0.75 ? "Blunt — whole needle" : ret < 0.97 ? "Broken — all pieces found" : "Broken — piece missing";
    issues.push({ id: "NI-" + String(n).padStart(4, "0"), at: t0 - d * D + (7.5 + k * 0.55) * H, building: b.id, line, station: "R" + String(1 + Math.floor(R() * 34)).padStart(2, "0"), operator: pick(REPORTERS).name, needle: nd[1], kind: k % 4 === 0 ? "New issue" : "Exchange", old, status: old === "Broken — piece missing" ? "Quarantine" : "OK", by: NC[d % 3] });
  }
  const spares = PARTS.map(([code, name, fits, bin, qty, min, max, unit, price]) => ({ code, name, fits, bin, qty, min, max, unit, price }));
  const open = s.repairs.filter((r) => r.status !== "Completed").concat(s.repairs.filter((r) => r.status === "Completed").slice(-6));
  const spareOut = open.slice(0, 9).map((r, i) => { const p = PARTS[(i * 5) % PARTS.length]; return { id: "SI-" + String(i + 1).padStart(4, "0"), at: (r.arrivedAt || r.reportedAt) + 9 * 60000, code: p[0], name: p[1], qty: 1, ticket: r.id, machine: r.machine, by: r.mechanic || MECH[i % MECH.length].name }; });
  const prs = [
    { id: "PR-0101", at: t0 - 6 * D, kind: "Spare part", supplier: SUPPLIERS[0].name, items: [{ code: "SP-007", name: PARTS[6][1], qty: 12, price: 22 }, { code: "SP-014", name: PARTS[13][1], qty: 30, price: 5.5 }], status: "Received", po: "PO-0101", by: MECHANICS[0].name },
    { id: "PR-0102", at: t0 - 3 * D, kind: "Needle", supplier: SUPPLIERS[2].name, items: [{ code: "ND-DC14", name: "DCx27 #14", qty: 500, price: 0.18 }], status: "PO Issued", po: "PO-0102", by: NC[0] },
    { id: "PR-0103", at: t0 - 1 * D, kind: "Spare part", supplier: SUPPLIERS[1].name, items: [{ code: "SP-005", name: PARTS[4][1], qty: 20, price: 7.5 }], status: "Approved", po: "", by: MECHANICS[1].name },
    { id: "PR-0104", at: t0 + 2 * H, kind: "Spare part", supplier: SUPPLIERS[0].name, items: [{ code: "SP-011", name: PARTS[10][1], qty: 10, price: 12 }], status: "PR Raised", po: "", by: MECHANICS[2].name },
  ];
  return { mreqs, needleStock, issues, spares, spareOut, prs };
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
  return s.mm;
};
export const actMM = (fn) => act((s) => fn(mmOf(s), s));
export const useMM = () => mmOf(useYtm());

// ---------- small bits ----------
const PILL = {
  Requested: "bg-amber-100 text-amber-800", "Mechanic Assigned": "bg-blue-100 text-blue-700", Moved: "bg-violet-100 text-violet-700", Done: "bg-emerald-100 text-emerald-700",
  OK: "bg-emerald-100 text-emerald-700", Quarantine: "bg-red-100 text-red-700", Low: "bg-red-100 text-red-700", "In stock": "bg-emerald-100 text-emerald-700", Over: "bg-sky-100 text-sky-700",
  "PR Raised": "bg-amber-100 text-amber-800", Approved: "bg-blue-100 text-blue-700", "PO Issued": "bg-violet-100 text-violet-700", Received: "bg-emerald-100 text-emerald-700", Rejected: "bg-slate-200 text-slate-600",
};
const Pill = ({ v }) => <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + (PILL[v] || "bg-slate-100 text-slate-700")}>{v}</span>;
const Tabs = ({ tabs, at, set }) => <div className="flex flex-wrap gap-1.5 mb-3">{tabs.map(([k, label, n]) => <button key={k} onClick={() => set(k)} className={"rounded-full px-3.5 py-1.5 text-[13px] font-semibold border " + (at === k ? "bg-[#2469df] border-[#2469df] text-white" : "bg-white border-slate-300 text-slate-700 hover:border-[#2469df]")}>{label}{n !== undefined && <span className={"ml-1.5 rounded-full px-1.5 text-[11px] " + (at === k ? "bg-white/25" : "bg-slate-100")}>{n}</span>}</button>)}</div>;
const sum = (items) => items.reduce((a, i) => a + i.qty * i.price, 0);
const usd = (v) => "$" + v.toFixed(2);
const stockState = (p) => (p.qty < p.min ? "Low" : p.max && p.qty > p.max ? "Over" : "In stock");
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
  const prOpen = mm.prs.filter((p) => !["Received", "Rejected"].includes(p.status)).length;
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

function StockStrip({ plan, onBuy, onRent }) {
  const [all, setAll] = useState(false);
  const rows = plan.groups.map((g) => ({ g, short: g.reqs.length - g.picked - g.change })).sort((a, b) => b.short - a.short || b.g.reqs.length - a.g.reqs.length);
  const shortRows = rows.filter((x) => x.short > 0); const okRows = rows.filter((x) => x.short <= 0);
  const show = all ? rows : shortRows;
  const req = rows.reduce((a, x) => a + x.g.reqs.length, 0); const wh = rows.reduce((a, x) => a + x.g.picked, 0); const ch = rows.reduce((a, x) => a + x.g.change, 0);
  const tot = (k) => rows.reduce((a, x) => a + x.g[k], 0);
  return <Card className="mb-3" pad={false}>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 border-b border-slate-100 bg-gradient-to-r from-fuchsia-50 to-white">
      <span className="text-fuchsia-600 text-[15px]">✦</span><span className="font-bold text-[14px] text-slate-800">Stock check</span>
      <span className="text-[12px] text-slate-500">· open requests vs machine warehouse and style changeovers</span>
      <span className="ml-auto flex flex-wrap items-center gap-1.5 text-[12px]">
        <span className="text-slate-500">Requested</span><b>{req}</b><span className="text-slate-300">|</span>
        <span className="text-slate-500">In warehouse</span><b className="text-emerald-700">{wh}</b><span className="text-slate-300">|</span>
        <span className="text-slate-500">Freed by changeover</span><b className="text-teal-700">{ch}</b><span className="text-slate-300">|</span>
        <span className="text-slate-500">Short</span><b className="text-red-600">{req - wh - ch}</b>
        <span className="text-slate-300">→</span><span className="font-semibold text-fuchsia-700">YAI</span>
        {tot("idleUse") > 0 && <Chip k="borrow" n={tot("idleUse")} />}{tot("buy") > 0 && <Chip k="buy" n={tot("buy")} />}{tot("rent") > 0 && <Chip k="rent" n={tot("rent")} />}
        {tot("borrowed") > 0 && <Chip k="borrowed" n={tot("borrowed")} />}{tot("ordered") > 0 && <Chip k="order" n={tot("ordered")} />}
      </span>
    </div>
    <table className="w-full text-[12.5px]">
      <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50"><th className="px-3 py-1.5 font-semibold">Machine type</th><th className="px-2 py-1.5 font-semibold text-right">Requested</th><th className="px-2 py-1.5 font-semibold text-right">In warehouse</th><th className="px-2 py-1.5 font-semibold text-right">Freed by changeover</th><th className="px-2 py-1.5 font-semibold text-right">Short</th><th className="px-3 py-1.5 font-semibold">YAI says</th><th className="px-3 py-1.5" /></tr></thead>
      <tbody>{show.map(({ g, short }) => {
        const buyRs = g.reqs.filter((r) => plan.alloc[r.id] && plan.alloc[r.id].kind === "buy"); const rentRs = g.reqs.filter((r) => plan.alloc[r.id] && plan.alloc[r.id].kind === "rent");
        const why = (buyRs[0] && plan.alloc[buyRs[0].id].why) || (rentRs[0] && plan.alloc[rentRs[0].id].why) || "";
        return <tr key={g.sub} className="border-t border-slate-100">
          <td className="px-3 py-1"><span className="font-mono font-semibold text-slate-800">{typeShort(g.sub)}</span> <span className="text-slate-600">{(SUB[g.sub] || {}).en}</span></td>
          <td className="px-2 py-1 text-right tabular-nums font-semibold">{g.reqs.length}</td>
          <td className="px-2 py-1 text-right tabular-nums text-emerald-700">{g.picked}</td>
          <td className="px-2 py-1 text-right tabular-nums text-teal-700">{g.change}</td>
          <td className={"px-2 py-1 text-right tabular-nums font-bold " + (short > 0 ? "text-red-600" : "text-slate-400")}>{Math.max(0, short)}</td>
          <td className="px-3 py-1"><span className="flex flex-wrap gap-1" title={why}>
            {short <= 0 && <Chip k="wh" n={undefined} />}{g.idleUse > 0 && <Chip k="borrow" n={g.idleUse} />}{g.buy > 0 && <Chip k="buy" n={g.buy} />}{g.rent > 0 && <Chip k="rent" n={g.rent} />}
            {g.borrowed > 0 && <Chip k="borrowed" n={g.borrowed} />}{g.ordered > 0 && <Chip k="order" n={g.ordered} />}
            {g.buy > 0 && <span className="text-[11.5px] text-slate-500 self-center">{g.why === "lasting gap" ? "lasting gap" : g.why}</span>}
            {!g.buy && g.rent > 0 && <span className="text-[11.5px] text-slate-500 self-center">{g.why}</span>}
          </span></td>
          <td className="px-3 py-1 text-right whitespace-nowrap">
            {buyRs.length > 0 && <button onClick={() => onBuy(buyRs)} className="rounded border border-amber-400 px-1.5 py-0.5 text-[11.5px] font-semibold text-amber-800 hover:bg-amber-50 mr-1">Create PR (buy)</button>}
            {rentRs.length > 0 && <button onClick={() => onRent(rentRs)} className="rounded border border-cyan-400 px-1.5 py-0.5 text-[11.5px] font-semibold text-cyan-800 hover:bg-cyan-50">Rent request</button>}
          </td>
        </tr>; })}
        {!show.length && <tr><td colSpan={7} className="px-3 py-2 text-emerald-700 font-semibold">Every open request is covered from the warehouse or a changeover.</td></tr>}
      </tbody>
    </table>
    {okRows.length > 0 && <button onClick={() => setAll(!all)} className="w-full border-t border-slate-100 px-3 py-1 text-left text-[12px] font-semibold text-[#2469df] hover:bg-slate-50">{all ? "Show short types only" : <><span>Show all machine types</span> <span>({rows.length})</span></>}</button>}
  </Card>;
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
  const [tab, setTab] = useState("open"); const [sel, setSel] = useState(null); const [neu, setNeu] = useState(null); const [mech, setMech] = useState(MECH[0].id); const [pickNo, setPickNo] = useState("");
  const plan = useMemo(() => stockPlan(s, mm, today0()), [s, mm]);
  const rows = tab === "open" ? mm.mreqs.filter((r) => r.status !== "Done") : tab === "all" || tab === "byline" ? mm.mreqs : mm.mreqs.filter((r) => r.status === tab);
  const cur = sel ? mm.mreqs.find((r) => r.id === sel) : null;
  const spare = cur ? s.machines.filter((m) => m.sub === cur.sub && (m.building === "WH" || m.line === "Spare Area") && m.state === "Normal").slice(0, 30) : [];
  const acted = mm.mreqs.some((r) => r.src && ["Requested", "Mechanic Assigned"].includes(r.status));
  const visitor = mm.mreqs.some((r) => r.visitor && r.status !== "Done");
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
  const resetDemo = () => { undoActions(null); actMM((x) => { x.mreqs = x.mreqs.filter((r) => !(r.visitor && ["Requested", "Mechanic Assigned"].includes(r.status))); }); toast("Demo reset — PRs, borrows and new requests from this page removed"); };
  const cnt = (k) => mm.mreqs.filter((r) => r.status === k).length;
  const openNew = () => { const b = "A"; const line = "Line 1"; const sp = (mm.styles || {})[b + "|" + line] || {}; const st = [...new Set([...(STYLES[line] || []), sp.next].filter(Boolean))]; setNeu({ building: b, line, style: st[st.length > 1 ? 1 : 0] || "", need: sp.start ? isoDay(sp.start) : "", qty: {} }); };
  return <Page crumbs={[["Machine request"]]} title="Machine request" km="សំណើម៉ាស៊ីន" right={<div className="flex gap-2">{(acted || visitor) && <Btn onClick={resetDemo}>↺ Reset demo</Btn>}<Btn tone="orange" onClick={openNew}><Plus size={14} /> New request</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">{FLOW.map((k, i) => <Stat key={k} label={(i + 1) + ". " + k} value={cnt(k)} tone={["amber", "blue", "slate", "green"][i]} />)}</div>
    <StockStrip plan={plan} onBuy={onBuy} onRent={onRent} />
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

// ---------- 4 · Needle Control ----------
export function NeedleControl() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("register"); const [neu, setNeu] = useState(null);
  const today = mm.issues.filter((x) => isToday(x.at));
  const quarantine = mm.issues.filter((x) => x.status === "Quarantine");
  const recon = useMemo(() => mm.needleStock.map((p) => { const out = today.filter((x) => x.needle === p.name).length; const back = today.filter((x) => x.needle === p.name && x.old !== "None (first issue)").length; return { ...p, opening: p.qty + out, out, back, closing: p.qty, diff: out - back - today.filter((x) => x.needle === p.name && x.kind === "New issue").length }; }), [mm.needleStock, today]);
  const save = () => {
    if (!neu.line || !neu.station) { toast("Pick the line and station"); return; }
    const p = mm.needleStock.find((x) => x.name === neu.needle); if (!p || p.qty < 1) { toast("No stock of " + neu.needle); return; }
    const status = neu.old === "Broken — piece missing" ? "Quarantine" : "OK";
    actMM((x) => { x.issues.unshift({ id: stamp("NI"), at: Date.now(), building: neu.building, line: neu.line, station: neu.station, operator: neu.operator, needle: neu.needle, kind: neu.old === "None (first issue)" ? "New issue" : "Exchange", old: neu.old, status, by: NC[0] }); x.needleStock.find((y) => y.name === neu.needle).qty -= 1; });
    toast(status === "Quarantine" ? "Piece missing — bundle held in quarantine for metal detection" : "Needle issued and logged"); setNeu(null);
  };
  const release = (id) => { actMM((x) => { const r = x.issues.find((y) => y.id === id); r.status = "OK"; r.old = "Broken — piece found after metal detection"; }); toast("Released — metal detection passed"); };
  return <Page crumbs={[["Needle Control"]]} title="Needle Control" km="ការគ្រប់គ្រងម្ជុល" right={<Btn tone="orange" onClick={() => setNeu({ building: "A", line: "Line 1", station: "", operator: REPORTERS[1].name, needle: NEEDLES[0][1], old: "Blunt — whole needle" })}><Plus size={14} /> Issue / exchange needle</Btn>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
      <Stat label="Issued today" value={today.length} tone="blue" /><Stat label="Broken today" value={today.filter((x) => x.old.startsWith("Broken")).length} tone="amber" />
      <Stat label="Quarantine (piece missing)" value={quarantine.length} tone={quarantine.length ? "red" : "green"} /><Stat label="Needle types below minimum" value={mm.needleStock.filter((p) => p.qty < p.min).length} tone="orange" />
    </div>
    {quarantine.length > 0 && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800 flex items-center gap-2"><AlertTriangle size={16} /> {quarantine.length} broken needle(s) with a missing piece — hold the bundles and run metal detection before release.</div>}
    <Tabs at={tab} set={setTab} tabs={[["register", "Issue & exchange register", mm.issues.length], ["broken", "Broken needles", s.needles.length], ["stock", "Stock & daily reconciliation", mm.needleStock.length]]} />
    {tab === "register" && <DataTable name="needle-register" rows={mm.issues} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "where", label: "Line / station", value: (r) => r.line + " " + r.station },
      { key: "operator", label: "Operator" }, { key: "needle", label: "Needle" }, { key: "kind", label: "Type" }, { key: "old", label: "Old needle returned" },
      { key: "status", label: "Status", render: (r) => <Pill v={r.status} /> }, { key: "by", label: "Needle controller" },
      { key: "x", label: "", csv: () => "", render: (r) => (r.status === "Quarantine" ? <button onClick={(e) => { e.stopPropagation(); release(r.id); }} className="text-emerald-700 text-[12px] font-semibold">Release</button> : null) }]} />}
    {tab === "broken" && <DataTable name="broken-needles" rows={s.needles} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "machine", label: "Machine", render: (r) => <Mono v={r.machine} /> },
      { key: "where", label: "Line / station", value: (r) => r.line + " " + r.station }, { key: "pieces", label: "All pieces found?" }, { key: "mechanic", label: "Mechanic" }, { key: "qc", label: "QC" }]} />}
    {tab === "stock" && <DataTable name="needle-stock" rows={recon} search={false} cols={[
      { key: "code", label: "Code", render: (r) => <Mono v={r.code} /> }, { key: "name", label: "Needle" }, { key: "use", label: "Used for" },
      { key: "opening", label: "Opening", right: true }, { key: "out", label: "Issued today", right: true }, { key: "back", label: "Old returned", right: true },
      { key: "closing", label: "Closing stock", right: true }, { key: "min", label: "Min", right: true },
      { key: "st", label: "Stock", render: (r) => <Pill v={r.qty < r.min ? "Low" : "In stock"} /> }, { key: "ok", label: "Reconciled", value: (r) => (r.out === r.back + today.filter((x) => x.needle === r.name && x.kind === "New issue").length ? "Yes" : "Check") }]} />}
    <Modal open={!!neu} onClose={() => setNeu(null)} title="Issue / exchange needle" foot={<><Btn onClick={() => setNeu(null)}>Cancel</Btn><Btn tone="orange" onClick={save}>Save</Btn></>}>
      {neu && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Building"><Sel value={neu.building} onChange={(v) => setNeu({ ...neu, building: v, line: blocksOf(v)[0], station: "" })} options={SEW.map((b) => ({ value: b.id, label: b.en }))} /></Field>
        <Field label="Line"><Sel value={neu.line} onChange={(v) => setNeu({ ...neu, line: v, station: "" })} options={blocksOf(neu.building).filter((l) => l.startsWith("Line"))} /></Field>
        <Field label="Station" req><Sel value={neu.station} onChange={(v) => setNeu({ ...neu, station: v })} options={slotsOf(neu.building, neu.line)} placeholder="Pick station" /></Field>
        <Field label="Operator"><Sel value={neu.operator} onChange={(v) => setNeu({ ...neu, operator: v })} options={REPORTERS.map((r) => r.name)} /></Field>
        <Field label="Needle"><Sel value={neu.needle} onChange={(v) => setNeu({ ...neu, needle: v })} options={mm.needleStock.map((p) => ({ value: p.name, label: `${p.name} (${p.qty} left)` }))} /></Field>
        <Field label="Old needle returned"><Sel value={neu.old} onChange={(v) => setNeu({ ...neu, old: v })} options={["Blunt — whole needle", "Broken — all pieces found", "Broken — piece missing", "None (first issue)"]} /></Field>
        {neu.old === "Broken — piece missing" && <div className="sm:col-span-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[12.5px] px-3 py-2">A piece is missing: the bundle goes to quarantine and through the metal detector before it can move on.</div>}
      </div>}
    </Modal>{toastNode}
  </Page>;
}

// ---------- 4 · Spare Parts ----------
export function SpareParts() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("stock"); const [issue, setIssue] = useState(null);
  const open = s.repairs.filter((r) => r.status !== "Completed");
  const low = mm.spares.filter((p) => p.qty < p.min);
  const doIssue = () => {
    const p = mm.spares.find((x) => x.code === issue.code); const q = Number(issue.qty) || 1;
    if (!issue.ticket) { toast("Pick the repair ticket"); return; } if (p.qty < q) { toast("Not enough stock"); return; }
    const r = s.repairs.find((x) => x.id === issue.ticket);
    actMM((x) => { x.spares.find((y) => y.code === p.code).qty -= q; x.spareOut.unshift({ id: stamp("SI"), at: Date.now(), code: p.code, name: p.name, qty: q, ticket: issue.ticket, machine: r ? r.machine : "", by: r && r.mechanic ? r.mechanic : MECH[0].name }); });
    toast(`${q} × ${p.name} issued to ${issue.ticket}`); setIssue(null);
  };
  const raisePr = () => {
    actMM((x) => { x.prs.unshift({ id: stamp("PR"), at: Date.now(), kind: "Spare part", supplier: SUPPLIERS[0].name, items: low.map((p) => ({ code: p.code, name: p.name, qty: p.max - p.qty, price: p.price })), status: "PR Raised", po: "", by: ME.name }); });
    toast(`Purchase request raised for ${low.length} low parts — see Purchase`);
  };
  return <Page crumbs={[["Spare Parts"]]} title="Spare Parts" km="គ្រឿងបន្លាស់" right={<div className="flex gap-2">{low.length > 0 && <Btn tone="orange" onClick={raisePr}><ShoppingCart size={14} /> Raise PR for {low.length} low parts</Btn>}<Btn tone="navy" onClick={() => setIssue({ code: mm.spares[0].code, qty: 1, ticket: open[0] ? open[0].id : "" })}><Wrench size={14} /> Issue to repair</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
      <Stat label="Part types" value={mm.spares.length} /><Stat label="Below minimum" value={low.length} tone={low.length ? "red" : "green"} />
      <Stat label="Issued today" value={mm.spareOut.filter((x) => isToday(x.at)).length} tone="blue" /><Stat label="Stock value" value={usd(mm.spares.reduce((a, p) => a + p.qty * p.price, 0))} tone="green" />
    </div>
    <Tabs at={tab} set={setTab} tabs={[["stock", "Inventory", mm.spares.length], ["low", "Low-stock alerts", low.length], ["out", "Issued to repairs", mm.spareOut.length]]} />
    {tab !== "out" && <DataTable name="spare-parts" rows={tab === "low" ? low : mm.spares} cols={[
      { key: "code", label: "Code", render: (r) => <Mono v={r.code} /> }, { key: "name", label: "Part" }, { key: "fits", label: "Fits" }, { key: "bin", label: "Bin" },
      { key: "qty", label: "On hand", right: true }, { key: "min", label: "Min", right: true }, { key: "max", label: "Max", right: true }, { key: "unit", label: "Unit" },
      { key: "price", label: "Unit price", value: (r) => usd(r.price) }, { key: "st", label: "Stock", render: (r) => <Pill v={stockState(r)} />, value: (r) => stockState(r) }]} />}
    {tab === "out" && <DataTable name="spare-issues" rows={mm.spareOut} cols={[
      { key: "id", label: "No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Time", value: (r) => fmtT(r.at) }, { key: "name", label: "Part" }, { key: "qty", label: "Qty", right: true },
      { key: "ticket", label: "Repair ticket", render: (r) => <Mono v={r.ticket} /> }, { key: "machine", label: "Machine" }, { key: "by", label: "Mechanic" }]} />}
    <Modal open={!!issue} onClose={() => setIssue(null)} title="Issue spare part to a repair" foot={<><Btn onClick={() => setIssue(null)}>Cancel</Btn><Btn tone="green" onClick={doIssue}>Issue</Btn></>}>
      {issue && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="Part"><Sel value={issue.code} onChange={(v) => setIssue({ ...issue, code: v })} options={mm.spares.map((p) => ({ value: p.code, label: `${p.code} · ${p.name} (${p.qty} on hand)` }))} /></Field></div>
        <Field label="Qty"><Input type="number" min="1" value={issue.qty} onChange={(e) => setIssue({ ...issue, qty: e.target.value })} /></Field>
        <Field label="Repair ticket" req><Sel value={issue.ticket} onChange={(v) => setIssue({ ...issue, ticket: v })} options={open.map((r) => ({ value: r.id, label: `${r.id} · ${r.machine}` }))} placeholder="Pick ticket" /></Field>
      </div>}
    </Modal>{toastNode}
  </Page>;
}

// ---------- 5 · Purchase ----------
const PFLOW = ["PR Raised", "Approved", "PO Issued", "Received"];
export function Purchase() {
  const s = useYtm(); const mm = mmOf(s); const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("open"); const [sel, setSel] = useState(null); const [neu, setNeu] = useState(null);
  const rows = tab === "open" ? mm.prs.filter((p) => !["Received", "Rejected"].includes(p.status)) : tab === "all" ? mm.prs : mm.prs.filter((p) => p.status === tab);
  const cur = sel ? mm.prs.find((p) => p.id === sel) : null;
  const mtypes = SUBTYPES.filter((x) => x.type === "SG");
  const catalog = [...mm.spares.map((p) => ({ code: p.code, name: p.name, price: p.price, kind: "Spare part" })), ...mm.needleStock.map((p) => ({ code: p.code, name: p.name, price: 0.18, kind: "Needle" })),
    ...mtypes.map((x) => ({ code: "M-BUY-" + x.code, name: x.en + " (buy)", price: PRICE.buy, kind: "Machine — Buy" })),
    ...mtypes.map((x) => ({ code: "M-RENT-" + x.code, name: x.en + " (rent, per month)", price: PRICE.rentMonth, kind: "Machine — Rent" }))];
  // opened from the TV board's AI suggestion: ?new=buy|rent&sub=SGOT-4N6T&qty=2 → the new PR form, prefilled
  const loc = useLocation();
  useEffect(() => {
    const q = new URLSearchParams(loc.search); const mode = q.get("new"); const sub = q.get("sub");
    if (!mode || !sub) return;
    const code = (mode === "rent" ? "M-RENT-" : "M-BUY-") + sub;
    if (catalog.some((c) => c.code === code)) setNeu({ code, qty: Number(q.get("qty")) || 1, supplier: SUPPLIERS[0].name });
  }, [loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = (p) => actMM((x) => {
    const r = x.prs.find((y) => y.id === p.id); const i = PFLOW.indexOf(r.status); r.status = PFLOW[i + 1];
    if (r.status === "PO Issued") r.po = "PO-" + r.id.split("-").pop();
    if (r.status === "Received") r.items.forEach((it) => { const sp = x.spares.find((y) => y.code === it.code) || x.needleStock.find((y) => y.code === it.code); if (sp) sp.qty += Number(it.qty) || 0; });
  });
  const save = () => {
    const it = catalog.find((c) => c.code === neu.code); const q = Number(neu.qty) || 1;
    actMM((x) => { x.prs.unshift({ id: stamp("PR"), at: Date.now(), kind: it.kind, supplier: neu.supplier, items: [{ code: it.code, name: it.name, qty: q, price: it.price }], status: "PR Raised", po: "", by: ME.name }); });
    toast("Purchase request raised"); setNeu(null);
  };
  const cnt = (k) => mm.prs.filter((p) => p.status === k).length;
  return <Page crumbs={[["Purchase"]]} title="Purchase" km="ការទិញ" right={<div className="flex gap-2"><Link to={BASE + "/requests"}><Btn>Machine buy / rent requests</Btn></Link><Btn tone="orange" onClick={() => setNeu({ code: catalog[0].code, qty: 10, supplier: SUPPLIERS[0].name })}><Plus size={14} /> New PR</Btn></div>}>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">{PFLOW.map((k, i) => <Stat key={k} label={(i + 1) + ". " + k} value={cnt(k)} tone={["amber", "blue", "slate", "green"][i]} />)}</div>
    <Tabs at={tab} set={setTab} tabs={[["open", "Open", mm.prs.filter((p) => !["Received", "Rejected"].includes(p.status)).length], ...PFLOW.map((k) => [k, k, cnt(k)]), ["all", "All", mm.prs.length]]} />
    <DataTable name="purchase-requests" rows={rows} onRow={(p) => setSel(p.id)} cols={[
      { key: "id", label: "PR No", render: (r) => <Mono v={r.id} /> }, { key: "at", label: "Date", value: (r) => fmtT(r.at) }, { key: "kind", label: "Kind" },
      { key: "items", label: "Items", value: (r) => r.items.map((i) => `${i.qty} × ${i.name}`).join(", ") }, { key: "supplier", label: "Supplier" },
      { key: "amt", label: "Amount", value: (r) => usd(sum(r.items)) }, { key: "po", label: "PO No", value: (r) => r.po || "—" }, { key: "by", label: "Raised by" },
      { key: "status", label: "Status", render: (r) => <Pill v={r.status} /> }]} />
    <Modal open={!!cur} onClose={() => setSel(null)} title={cur ? "Purchase request " + cur.id : ""} foot={cur && !["Received", "Rejected"].includes(cur.status) ? <><Btn tone="red" onClick={() => { actMM((x) => { x.prs.find((y) => y.id === cur.id).status = "Rejected"; }); toast("PR rejected"); setSel(null); }}>Reject</Btn><Btn tone="green" onClick={() => { next(cur); toast(cur.status === "PO Issued" ? "Received — stock updated" : "Moved to next step"); }}>{cur.status === "PR Raised" ? "Approve" : cur.status === "Approved" ? "Issue PO" : "Receive goods"}</Btn></> : null}>
      {cur && <>
        <div className="flex items-center gap-1 mb-3 flex-wrap">{PFLOW.map((k, i) => <React.Fragment key={k}><span className={"rounded-full px-2.5 py-1 text-[12px] font-semibold " + (PFLOW.indexOf(cur.status) >= i ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500")}>{i + 1}. {k}</span>{i < 3 && <ArrowRight size={13} className="text-slate-400" />}</React.Fragment>)}</div>
        <Kv rows={[["Kind", cur.kind], ["Supplier", cur.supplier], ["Raised by", cur.by + " · " + fmtT(cur.at)], ["PO No", cur.po || "—"], ["Amount", usd(sum(cur.items))]]} />
        <table className="w-full mt-3 text-[13px]"><thead><tr className="text-left text-slate-500 border-b"><th className="py-1">Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
          <tbody>{cur.items.map((i) => <tr key={i.code} className="border-b border-slate-100"><td className="py-1">{i.code} · {i.name}</td><td className="text-right">{i.qty}</td><td className="text-right">{usd(i.price)}</td><td className="text-right">{usd(i.qty * i.price)}</td></tr>)}</tbody></table>
        {cur.status === "PO Issued" && <div className="text-[12px] text-slate-500 mt-2">Receiving adds these quantities to Spare Parts / Needle stock.</div>}
      </>}
    </Modal>
    <Modal open={!!neu} onClose={() => setNeu(null)} title="New purchase request" foot={<><Btn onClick={() => setNeu(null)}>Cancel</Btn><Btn tone="orange" onClick={save}>Raise PR</Btn></>}>
      {neu && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2"><Field label="Item"><Sel value={neu.code} onChange={(v) => setNeu({ ...neu, code: v })} options={catalog.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }))} /></Field></div>
        <Field label="Qty"><Input type="number" min="1" value={neu.qty} onChange={(e) => setNeu({ ...neu, qty: e.target.value })} /></Field>
        <Field label="Supplier"><Sel value={neu.supplier} onChange={(v) => setNeu({ ...neu, supplier: v })} options={SUPPLIERS.map((x) => x.name)} /></Field>
      </div>}
    </Modal>{toastNode}
  </Page>;
}
export const mmCounts = () => { const mm = mmOf(getYtm()); return { "Open machine requests": mm.mreqs.filter((r) => r.status !== "Done").length, "Needle quarantine": mm.issues.filter((x) => x.status === "Quarantine").length, "Low spare parts": mm.spares.filter((p) => p.qty < p.min).length }; };
