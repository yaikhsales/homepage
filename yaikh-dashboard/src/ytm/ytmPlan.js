// YTM demo — machine plan (Gamini 2026-12-23): the Machine request page's planning view.
//   1. what each section (line board, repair board, warehouse) has in use and newly needs, by machine type only;
//   2. per machine type: total in use, the next requirement (this style changeover, = the open machine requests)
//      and the one after it (the following style per line), what the factory can find inside itself and the gap;
//   3. decisions taken in the YTM PA chat (internal / borrow / rent / buy per machine type);
//   4. the weekly machine adding plan built from those decisions, which raises the machine purchase requests.
// One engine: the next requirement comes from stockPlan() (ytmSuggest.js), the same numbers as the TV board's
// YAI suggestion, the Stock column and the YTM PA. Fake demo data only; no outside AI.
import { SUB } from "./ytmSeed";
import { stockPlan, PRICE, typeCode } from "./ytmSuggest";

const D = 864e5;
const OPEN = ["Requested", "Mechanic Assigned"];
export const SEW_B = ["A", "B", "C"];
const isLine = (m) => SEW_B.includes(m.building) && /^Line \d+/.test(m.line);
const lineN = (l) => Number(String(l).replace(/\D/g, "")) || 0;

// The style after the next one on each line (demo): days after the next style starts, the extra machines it
// needs on top of what the line will have, and the machines it takes off the line (back to the warehouse).
export const NEXT2 = {
  "Line 1": ["ST-2702 Rugby polo", 16, { "SGOT-BNH": 1, "SGCS-FB": 2, "SGLS-1N": 2, "SGOT-4N6T": 1 }, { "SGOL-4T": 2 }],
  "Line 2": ["ST-2725 Raglan tee", 18, { "SGCS-CB": 2, "SGOL-4T": 2 }, { "SGOT-4N6T": 1 }],
  "Line 3": ["27-131 Henley polo", 15, { "SGOT-BNH": 1, "SGLS-1N": 2, "SGOT-4N6T": 2 }, {}],
  "Line 4": ["ST-2710 Sweatshirt", 17, { "SGOT-4N6T": 3, "SGOL-4T": 2 }, { "SGCS-CB": 1 }],
  "Line 5": ["ST-2744 Bike short", 14, { "SGOT-4N6T": 2, "SGCS-CBCS": 2 }, { "SGLS-1N": 2 }],
  "Line 6": ["27-219 Cargo pant", 19, { "SGOT-BT": 2, "SGDC-2N": 2, "SGLS-1N": 1 }, {}],
  "Line 7": ["ST-2718 Kids romper", 16, { "SGOT-BNS": 1, "SGZZ-1N": 1, "SGLS-2N": 2 }, { "SGOL-4T": 1 }],
};
export const RUN_WEEKS = 6; // one style run ≈ 6 weeks of rent
export const runCost = () => Math.round(PRICE.rentMonth * (RUN_WEEKS / 4.345));
export const payback = () => Math.round(PRICE.buy / PRICE.rentMonth);

/** ISO week: { y, w, mon } (mon = that week's Monday, local time). */
export function isoWeek(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; const mon = new Date(d.getTime() - day * D);
  const th = new Date(mon.getTime() + 3 * D); const y = th.getFullYear();
  const jan4 = new Date(y, 0, 4); const mon1 = new Date(jan4.getTime() - ((jan4.getDay() + 6) % 7) * D);
  return { y, w: 1 + Math.round((mon.getTime() - mon1.getTime()) / (7 * D)), mon: mon.getTime() };
}
const dd = (t) => { const x = new Date(t); return String(x.getDate()).padStart(2, "0") + "/" + String(x.getMonth() + 1).padStart(2, "0"); };
export const weekLabel = (t) => { const k = isoWeek(t); return `W${k.w} · ${dd(k.mon)}–${dd(k.mon + 6 * D)}`; };
export const span = (ts) => { const xs = ts.filter(Boolean); if (!xs.length) return ""; const a = Math.min(...xs); const b = Math.max(...xs); return a === b ? dd(a) : dd(a) + "–" + dd(b); };

// dec = decisions (you), prop = the YTM PA's proposals, hist = decision history, sub = what "Submit all" raised
export const planOf = (mm) => {
  const p = mm.plan && mm.plan.v === 1 ? mm.plan : (mm.plan = { v: 1, dec: {}, ord2: {}, chat: [], seq: 0 });
  if (!p.prop) p.prop = {}; if (!p.hist) p.hist = []; if (p.sub === undefined) p.sub = null;
  return p;
};

/**
 * The whole plan. Every needed machine is a "unit" { id, wave 1|2, sub, line, b, date, nat, src, mode }.
 *  nat = what the factory can do without a decision: internal (warehouse / changeover), borrow (idle on another
 *        line), gap (rent or buy) or order (already raised as a PR);
 *  mode = the decided source (internal | borrow | rent | buy) or null (still to decide).
 */
export function machinePlan(s, mm, t0) {
  const sp = stockPlan(s, mm, t0); const pl = planOf(mm);
  const byNo = new Map(s.machines.map((m) => [m.no, m]));
  const units = [];
  // wave 1: the open machine requests, sourced exactly as the Stock column / TV board says
  mm.mreqs.filter((r) => OPEN.includes(r.status)).forEach((r) => {
    const a = sp.alloc[r.id] || {}; let nat = "gap"; let mode = null;
    if (a.kind === "wh" || a.kind === "change") nat = "internal";
    else if (a.kind === "borrow") nat = "borrow";
    else if (a.kind === "borrowed") { nat = "borrow"; mode = "borrow"; }
    else if (a.kind === "order") { nat = "order"; mode = r.src && r.src.kind === "buy" ? "buy" : "rent"; }
    units.push({ id: r.id, wave: 1, sub: r.sub, line: r.line, b: r.building, date: r.need || r.at + D, nat, src: a.kind || "", mode, req: r, a, pr: a.pr || (r.src && r.src.pr) || "" });
  });
  // wave 2: the style after that, per line
  const styles = mm.styles || {}; const freed = [];
  Object.entries(styles).forEach(([k, st]) => {
    const [b, line] = k.split("|"); const n2 = NEXT2[line]; if (!n2 || !st || !st.start) return;
    const date = st.start + n2[1] * D;
    Object.entries(n2[2]).forEach(([sub, n]) => { for (let i = 0; i < n; i += 1) units.push({ id: `W2-${lineN(line)}-${sub}-${i + 1}`, wave: 2, sub, line, b, date, style: n2[0], nat: "gap", src: "", mode: null }); });
    Object.entries(n2[3]).forEach(([sub, n]) => { for (let i = 0; i < n; i += 1) freed.push({ sub, date, line }); });
  });
  // what is left inside the factory after wave 1: free warehouse stock, idle machines, machines freed by wave 2
  const used = new Set(); Object.values(sp.alloc).forEach((a) => { if (a.no) used.add(a.no); });
  mm.mreqs.filter((r) => r.status !== "Done" && r.machine).forEach((r) => used.add(r.machine));
  const wh2 = {}; s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && !used.has(m.no)).forEach((m) => { wh2[m.sub] = (wh2[m.sub] || 0) + 1; });
  const idle2 = {}; ((mm.change || {}).idle || []).map((no) => byNo.get(no)).filter((m) => m && !used.has(m.no)).forEach((m) => { idle2[m.sub] = (idle2[m.sub] || 0) + 1; });
  units.filter((u) => u.wave === 2).sort((x, y) => x.date - y.date || x.id.localeCompare(y.id)).forEach((u) => {
    if (wh2[u.sub] > 0) { wh2[u.sub] -= 1; u.nat = "internal"; u.src = "wh"; return; }
    const f = freed.findIndex((x) => x.sub === u.sub && x.date <= u.date && x.line !== u.line);
    if (f >= 0) { u.from = freed[f].line; freed.splice(f, 1); u.nat = "internal"; u.src = "change"; return; }
    if (idle2[u.sub] > 0) { idle2[u.sub] -= 1; u.nat = "borrow"; u.src = "borrow"; }
  });
  units.filter((u) => u.wave === 2 && pl.ord2[u.id]).forEach((u) => { u.nat = "order"; u.mode = pl.ord2[u.id].mode; u.pr = pl.ord2[u.id].pr; });

  // per machine type
  const T = {};
  const row = (sub) => T[sub] || (T[sub] = { sub, inUse: 0, units: [], next: 0, then: 0, wh: 0, change: 0, idle: 0, gap: 0, gap1: 0, gap2: 0, ordered: 0, lines1: new Set(), lines2: new Set(), d1: [], d2: [] });
  s.machines.filter((m) => isLine(m) && m.usage !== "Scrap").forEach((m) => { row(m.sub).inUse += 1; });
  units.forEach((u) => {
    const r = row(u.sub); r.units.push(u);
    if (u.wave === 1) { r.next += 1; r.d1.push(u.date); } else { r.then += 1; r.d2.push(u.date); }
    if (u.src === "wh") r.wh += 1; else if (u.src === "change") r.change += 1; else if (u.nat === "borrow") r.idle += 1;
    if (u.nat === "order") r.ordered += 1;
    if (u.nat === "gap") { r.gap += 1; if (u.wave === 1) { r.gap1 += 1; r.lines1.add(u.line); } else { r.gap2 += 1; r.lines2.add(u.line); } }
  });
  // YAI per type: wave 1 as the TV board says (stockPlan); wave 2 — buy when the gap lasts (short now too, or on
  // 2+ lines), otherwise rent it for the style run
  sp.groups.forEach((g) => { const r = T[g.sub]; if (r) { r.yBuy1 = g.buy || 0; r.yRent1 = g.rent || 0; } });
  Object.values(T).forEach((r) => {
    r.yBuy1 = Math.min(r.yBuy1 || 0, r.gap1); r.yRent1 = r.gap1 - r.yBuy1;
    const lasting = r.gap1 > 0 || r.lines2.size >= 2;
    r.yBuy = r.yBuy1 + (lasting ? r.gap2 : 0); r.yRent = r.yRent1 + (lasting ? 0 : r.gap2);
    r.internal = r.wh + r.change; r.total = r.next + r.then;
    r.yai = { internal: r.internal, borrow: r.idle, rent: r.yRent, buy: r.yBuy };
    // the decision (or, with no gap, the factory's own sources) gives each unit its mode
    const dec = pl.dec[r.sub] || (r.gap === 0 ? { internal: r.internal, borrow: r.idle, rent: 0, buy: 0, auto: true } : null);
    r.dec = dec; r.auto = !!(dec && dec.auto);
    if (dec) {
      let iB = dec.internal || 0; let bB = dec.borrow || 0; let rB = dec.rent || 0; let yB = dec.buy || 0;
      const free = r.units.filter((u) => !u.mode).sort((x, y) => x.date - y.date || x.id.localeCompare(y.id));
      free.filter((u) => u.nat === "internal").forEach((u) => { if (iB > 0) { iB -= 1; u.mode = "internal"; } });
      free.filter((u) => u.nat === "borrow").forEach((u) => { if (bB > 0) { bB -= 1; u.mode = "borrow"; } });
      free.filter((u) => !u.mode).forEach((u) => { if (rB > 0) { rB -= 1; u.mode = "rent"; } else if (yB > 0) { yB -= 1; u.mode = "buy"; } });
    }
    r.undecided = r.units.filter((u) => !u.mode).length;
    r.status = r.total === 0 ? "none" : dec && !r.undecided ? (r.auto ? "covered" : "planned") : dec ? "decide" : r.gap1 > 0 ? "short" : "decide";
    r.statusN = dec ? r.undecided : r.gap;
  });
  const rows = Object.values(T).filter((r) => SUB[r.sub] && SUB[r.sub].type === "SG");
  rows.sort((a, b) => (b.status === "short") - (a.status === "short") || (b.status === "decide") - (a.status === "decide") || b.gap - a.gap || b.total - a.total || b.inUse - a.inUse);

  // weekly adding plan, from the decided units
  const W = {};
  units.forEach((u) => {
    if (!u.mode) return;
    const k = isoWeek(u.date); const key = k.y * 100 + k.w;
    const w = W[key] || (W[key] = { key, label: weekLabel(u.date), internal: 0, borrow: 0, rent: 0, buy: 0, total: 0 });
    w[u.mode] += 1; w.total += 1;
  });
  // show every week that has a need, even before anything is decided
  units.forEach((u) => { const k = isoWeek(u.date); const key = k.y * 100 + k.w; if (!W[key]) W[key] = { key, label: weekLabel(u.date), internal: 0, borrow: 0, rent: 0, buy: 0, total: 0 }; });
  const weeks = Object.values(W).sort((a, b) => a.key - b.key);
  const tot = weeks.reduce((a, w) => ({ internal: a.internal + w.internal, borrow: a.borrow + w.borrow, rent: a.rent + w.rent, buy: a.buy + w.buy, total: a.total + w.total }), { internal: 0, borrow: 0, rent: 0, buy: 0, total: 0 });
  const toRaise = units.filter((u) => (u.mode === "rent" || u.mode === "buy") && u.nat !== "order");
  const toBorrow = units.filter((u) => u.wave === 1 && u.mode === "borrow" && u.nat === "borrow" && u.src === "borrow");
  return { units, rows, weeks, tot, toRaise, toBorrow, sp, d1: span(units.filter((u) => u.wave === 1).map((u) => u.date)), d2: span(units.filter((u) => u.wave === 2).map((u) => u.date)) };
}

/** Section 1 — the machine board by section: every sewing line, the repair board and the warehouse, types only. */
export function boardSections(s, mm, t0) {
  const styles = mm.styles || {}; const lines = {};
  s.machines.filter(isLine).forEach((m) => { const k = m.building + "|" + m.line; (lines[k] = lines[k] || { b: m.building, line: m.line, use: {}, need: {} }).use[m.sub] = (lines[k].use[m.sub] || 0) + 1; });
  mm.mreqs.filter((r) => OPEN.includes(r.status)).forEach((r) => { const k = r.building + "|" + r.line; const x = lines[k] || (lines[k] = { b: r.building, line: r.line, use: {}, need: {} }); x.need[r.sub] = (x.need[r.sub] || 0) + 1; });
  const out = Object.entries(lines).sort((a, b) => lineN(a[1].line) - lineN(b[1].line)).map(([k, x]) => {
    const st = styles[k] || {};
    const subs = [...new Set([...Object.keys(x.use), ...Object.keys(x.need)])].sort((a, b) => (x.need[b] || 0) - (x.need[a] || 0) || (x.use[b] || 0) - (x.use[a] || 0));
    return { kind: "line", key: k, title: x.line, next: st.next || "", start: st.start || null, rows: subs.map((sub) => ({ sub, a: x.use[sub] || 0, b: x.need[sub] || 0 })), a: Object.values(x.use).reduce((p, n) => p + n, 0), bsum: Object.values(x.need).reduce((p, n) => p + n, 0) };
  });
  const rep = {}; s.machines.filter((m) => m.state === "Waiting Repair" || m.state === "Repairing").forEach((m) => { rep[m.sub] = (rep[m.sub] || 0) + 1; });
  out.push({ kind: "repair", key: "repair", title: "Repair board", rows: Object.entries(rep).sort((a, b) => b[1] - a[1]).map(([sub, n]) => ({ sub, a: n, b: 0 })), a: Object.values(rep).reduce((p, n) => p + n, 0), bsum: 0 });
  const sp = stockPlan(s, mm, t0); const res = {}; Object.values(sp.alloc).forEach((a) => { if (a.kind === "wh" && a.no) { const m = s.machines.find((y) => y.no === a.no); if (m) res[m.sub] = (res[m.sub] || 0) + 1; } });
  const wh = {}; s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && SUB[m.sub] && SUB[m.sub].type === "SG").forEach((m) => { wh[m.sub] = (wh[m.sub] || 0) + 1; });
  out.push({ kind: "wh", key: "wh", title: "Warehouse", rows: Object.keys(wh).sort((a, b) => (res[b] || 0) - (res[a] || 0) || wh[b] - wh[a]).map((sub) => ({ sub, a: wh[sub], b: res[sub] || 0 })), a: Object.values(wh).reduce((p, n) => p + n, 0), bsum: Object.values(res).reduce((p, n) => p + n, 0) });
  return out;
}

export const shortName = (sub) => {
  const e = (SUB[sub] || {}).en || sub;
  const M = [[/4 Needle 6 Thread/i, "Flat-seamer 4N6T"], [/Bartack/i, "Bartack"], [/Flatlock dense/i, "Flatlock"], [/Small Cylinder-bed, Top/i, "Coverstitch small"], [/Cylinder-bed Coverstitch for hemming/i, "Coverstitch hemming"],
    [/Cylinder-bed, Top/i, "Coverstitch"], [/Flat-bed, Top/i, "Coverstitch flat-bed"], [/Small Cylinder-bed, 4 thread/i, "Overlock 4T small"], [/Small Cylinder-bed, 3 thread/i, "Overlock 3T small"],
    [/4 thread overlock/i, "Overlock 4T"], [/5 thread overlock/i, "Overlock 5T"], [/Prevent Bird Nest/i, "Lockstitch anti-nest"], [/Vertical Edge Trimmer/i, "Lockstitch trimmer"], [/Zigzag/i, "Zigzag"],
    [/2 needle lockstitch/i, "Lockstitch 2N"], [/1 needle lockstitch/i, "Lockstitch 1N"], [/Button Holing/i, "Buttonhole"], [/Button Sewing/i, "Button sewing"], [/Multi needle double chain/i, "Waistband multi-needle"],
    [/Blind stitch/i, "Blind stitch"], [/2 needle double chain/i, "Chainstitch 2N"], [/elastic joining/i, "Elastic joining"]];
  const hit = M.find(([re]) => re.test(e)); return hit ? hit[1] : e;
};
export { typeCode };
