// CE · Machine — the shared store of the Machine Layout, Assign Line, Attendance and Machine Inventory screens
// (Training demo: TEST FACTORY CO LTD, invented operators, machine codes and scans; kept in the tab only), plus the
// layout sheet's own records and rules (2026-12-30, after the factory's real Machine LayOut form): one sheet per line
// = header (invoice, style, dates, target SAM, pieces) + operations + which station sews what, on which machine, by whom.
import { useEffect, useState } from "react";
import { ST_OPS, rnd, today, daysAgo } from "./kit";

// ---- operations: names in the factory's three languages (English comes from ST_OPS) ----------------
export const OP_WORDS = {
  "OP-0001": ["ភ្ជាប់ស្មា", "拼合肩缝"], "OP-0002": ["ភ្ជាប់កន្ដោបក", "上领罗纹"], "OP-0003": ["ដេរពីលើក", "领口压线"], "OP-0004": ["ភ្ជាប់ស្លាកធំ", "订主唛"],
  "OP-0005": ["ភ្ជាប់ដៃ", "上袖"], "OP-0006": ["ភ្ជាប់ចំហៀង", "拼合侧骨"], "OP-0007": ["បត់ជាយដៃ", "袖口卷边"], "OP-0008": ["បត់ជាយខាងក្រោម", "下摆卷边"],
  "OP-0009": ["ដេរពីលើផ្នែកខ្នង", "后片压线"], "OP-0010": ["ភ្ជាប់កអាវ", "上领"], "OP-0011": ["ធ្វើផ្ទាំងឡេវ", "做门襟"], "OP-0012": ["ភ្ជាប់ផ្ទាំងឡេវ", "上门襟"],
  "OP-0013": ["ចោះរន្ធឡេវ ×3", "开钮门 ×3"], "OP-0014": ["ដេរឡេវ ×3", "钉钮 ×3"], "OP-0015": ["ភ្ជាប់ហោប៉ៅមុខ", "上袋鼠袋"], "OP-0016": ["ភ្ជាប់មួកអាវ", "拼合帽片"],
  "OP-0017": ["ភ្ជាប់មួកទៅក", "上帽"], "OP-0018": ["ភ្ជាប់កដៃ", "上袖口罗纹"], "OP-0019": ["ភ្ជាប់ចង្កេះ", "上腰头"], "OP-0020": ["ដាក់កៅស៊ូចង្កេះ", "穿橡筋"],
  "OP-0021": ["ដាក់ហោប៉ៅចំហៀង", "上侧袋"], "OP-0022": ["ដេរកិបចុងហោប៉ៅ", "袋口打枣"], "OP-0023": ["ភ្ជាប់ក្នុងជើង", "拼合内浪"], "OP-0024": ["ភ្ជាប់បំណះកណ្ដាលជើង", "上裆片"],
  "OP-0025": ["អ៊ុតបិទឡូហ្គោ", "烫标"], "OP-0026": ["ភ្ជាប់រូត", "上拉链"], "OP-0027": ["កាត់ចុងអំបោះ និងពិនិត្យ", "剪线检查"], "OP-0028": ["បត់ និងវេចខ្ចប់", "折叠包装"],
  "OP-0029": ["បត់មាត់ហោប៉ៅ", "袋口卷边"], "OP-0030": ["ចោះរន្ធខ្សែមួក", "帽绳开孔"], "OP-0031": ["ភ្ជាប់ត្រចៀកដៃ", "上袖袢"], "OP-0032": ["ភ្ជាប់ស្លាកទំហំ", "订尺码唛"],
  "TF-OP-0058": ["ដេរពីលើផ្នែកមុខ", "前片压线"], "TF-OP-0061": ["បត់ជាយដៃ ម្ជុល៣", "三针卷袖口"], "TF-OP-0064": ["ដេរពីលើកន្ដោបក ម្ជុល២", "双针领捆条压线"],
  "CT-0001": ["ក្រាលក្រណាត់", "拉布"], "CT-0002": ["កាត់ផ្ទាំង", "裁片"], "CT-0003": ["ដាក់លេខ និងចងបាច់", "编号扎捆"], "QC-0001": ["ចែកពណ៌", "分色差"], "QC-0002": ["ពិនិត្យថ្នេរលើខ្សែ", "线上查骨位"],
  "PK-0001": ["សរសេរលេខកេស", "写箱号"], "PK-0002": ["សម្ងួតមុនវេចខ្ចប់", "包装前抽湿"], "PK-0003": ["ដាក់ចូលកេស", "装箱"],
};
const catalogOf = (os) => os.map((o, i) => ({ no: i + 1, code: o.code, en: o.op, km: (OP_WORDS[o.code] || [])[0] || o.op, zh: (OP_WORDS[o.code] || [])[1] || o.op, sam: Math.round(o.smv * 6000) / 100, mc: o.mc, ...((o.attach || o.needle) && { fit: [o.attach, o.needle].filter(Boolean) }) }));
// Line 5 · running shorts: n = stations. Operations 19 and 20 share the same two operators (one person, two machines).
const SHORTS = [
  [10, "SH-0310", "Cut and pair elastic", "កាត់ និងផ្គូកៅស៊ូ", "剪配橡筋", 14.5, "MAN", 1, 1], [11, "SH-0344", "Inseam join ×2", "ភ្ជាប់ក្នុងជើង ×2", "拼合内浪 ×2", 18.4, "OL4", 2],
  [12, "SH-0345", "Back to front rise join", "ភ្ជាប់គូទមុខ និងក្រោយ", "拼合前后浪", 32.6, "OL4", 2], [13, "SH-0237", "Bottom hem ×2", "បត់ជាយជើង ×2", "卷下摆 ×2", 45.5, "FL", 3],
  [14, "SH-1467", "Side slit tack ×2", "ដេរភ្ជាប់ឆែកជើង ×2", "固定左右脚叉 ×2", 25.9, "SNLS", 2], [15, "SH-0270", "Side seam join ×2", "ភ្ជាប់ចំហៀង ×2", "拼合左右侧骨 ×2", 47.2, "OL4", 3],
  [16, "SH-0186", "Side slit topstitch ×2", "ដេរពីលើឆែកជើង ×2", "脚叉压线 ×2", 61.2, "SNLS", 4], [17, "SH-0402", "Elastic ring join", "ភ្ជាប់កងកៅស៊ូ", "拼接橡筋圈", 15.2, "SNLS", 1],
  [18, "SH-0360", "Elastic join to waist", "ភ្ជាប់កៅស៊ូទៅចង្កេះ", "上腰头橡筋", 53.4, "FL", 3], [19, "SH-1890", "Waist hold tack ×4", "ដេរទប់ចង្កេះ ×4", "固定腰头 ×4", 37.8, "SNLS", 2],
  [20, "SH-0232", "Waist topstitch, 4 needles", "ដេរពីលើចង្កេះ ម្ជុល៤", "四针拉腰头", 37.0, "CS", 0], [21, "SH-0349", "Attach size label", "ភ្ជាប់ស្លាកទំហំ", "订尺码唛", 12.8, "SNLS", 1],
  [22, "SH-0415", "Insert drawcord", "ដាក់ខ្សែចង្កេះ", "穿腰绳", 22.0, "MAN", 1], [23, "SH-0420", "Bartack ×4", "ដេរកិប ×4", "打枣 ×4", 24.5, "BT", 2],
  [24, "SH-0501", "Trim threads and check", "កាត់ចុងអំបោះ និងពិនិត្យ", "剪线检查", 58.0, "MAN", 3], [25, "SH-0510", "Final press", "អ៊ុតចុងក្រោយ", "成品整烫", 33.0, "IRON", 1, 1], [26, "SH-0520", "Fold and tag", "បត់ និងដាក់ស្លាក", "折叠挂牌", 31.0, "MAN", 1, 1],
].map(([no, code, en, km, zh, sam, mc, n, off]) => ({ no, code, en, km, zh, sam, mc, n, off: !!off }));
const IE_SAM = [5.5, 6.5, 6.5, 5, 10.5], QTY = [12000, 8000, 5000, 9000, 6000];
const sheetOf = (li, style, garment) => ({ invoice: "TF27-" + String(4101 + li * 7), date: daysAgo(18 - li * 4), prdDate: daysAgo(li === 4 ? -14 : 12 - li * 3), preBy: ["IE Dara", "IE Sreyleak", "IE Vuthy", "IE Malis", "IE Dara"][li % 5], style, buyerStyle: "DEMO-" + String(60120 + li * 37) + " " + garment, lastStyle: "", ieSam: IE_SAM[li] || 8, qty: QTY[li] || 1000, remark: "" });

const FAM = ["Chan", "Keo", "Lim", "Sok", "Heng", "Mao", "Touch", "Pich", "Ros", "Seng", "Chea", "Nhem", "Yim", "Ouk", "Prak", "Sam"];
const GIV = ["Sophea", "Dalin", "Rachana", "Pisey", "Bopha", "Sreynich", "Vanna", "Kanha", "Channa", "Leakhena", "Sokha", "Nary", "Thida", "Vibol", "Rotha", "Malis", "Sreymom", "Dara"];
export const WORKERS = Array.from({ length: 140 }, (_, i) => ({ id: "TF" + String(10021 + i * 7), name: FAM[i % FAM.length] + " " + GIV[(i * 5 + Math.floor(i / FAM.length)) % GIV.length], line: i < 120 ? "0" + (1 + Math.floor(i / 30)) + " Line" : "Inline QC" }));
// Line 5 (its layout is being prepared) and the multi-skill helpers — added after the first 140, so nobody else moves
for (let i = 0; i < 46; i++) WORKERS.push({ id: "TF" + String(11400 + i * 7), name: FAM[(i * 3 + 5) % FAM.length] + " " + GIV[(i * 7 + 3 + Math.floor(i / 9)) % GIV.length], line: i < 32 ? "05 Line" : "Multi-skill" });
const TYPES = [["SNLS", "Single Needle Lockstitch"], ["DNLS", "Double Needle Lockstitch"], ["OL4", "4-Thread Overlock"], ["OL5", "5-Thread Safety Stitch"], ["FL", "Flatlock / Interlock"], ["CS", "Chain Stitch"], ["BT", "Bartack"], ["BH", "Button Hole"], ["BS", "Button Attach"], ["HP", "Heat Press"], ["IRON", "Steam Iron Table"], ["MAN", "Manual Table"]];
export const typeName = (c) => (TYPES.find((t) => t[0] === c) || [c, c])[1];
const LINE_STYLES = [["YAIAA59", "T-Shirt", ["OP-0004", "OP-0001", "OP-0002", "OP-0003", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0009", "OP-0027", "OP-0028"]], ["YAIBB37", "Polo Shirt", ["OP-0011", "OP-0004", "OP-0001", "OP-0012", "OP-0010", "OP-0005", "OP-0006", "OP-0007", "OP-0008", "OP-0013", "OP-0014", "OP-0027"]], ["YAICC22", "Outerwear", ["OP-0015", "OP-0004", "OP-0001", "OP-0016", "OP-0017", "OP-0005", "OP-0006", "OP-0018", "OP-0008", "OP-0027"]], ["YAIAA80", "Swimwear", ["OP-0023", "OP-0024", "OP-0006", "OP-0019", "OP-0008", "OP-0025", "OP-0027", "OP-0028"]]];

const seed = () => {
  const machines = []; const counter = {};
  const mk = (mc, loc, status = "Active") => { counter[mc] = (counter[mc] || 0) + 1; const m = { id: "TF-" + mc + "-" + String(counter[mc]).padStart(3, "0"), name: typeName(mc) + " · demo model " + (["A", "B", "C"][counter[mc] % 3]), type: mc, location: loc, status, serviced: today() }; machines.push(m); return m; };
  const lines = LINE_STYLES.map(([style, garment, ops], li) => {
    const n = li === 1 ? 32 : 30; const half = n / 2;
    const os = ops.map((c) => ST_OPS.find((x) => x.code === c)); const tot = os.reduce((x, o) => x + o.smv, 0); const want = n - (li === 3 ? 6 : 2);
    const seq = []; os.forEach((o) => { const k = Math.max(1, Math.round((o.smv / tot) * want)); for (let i = 0; i < k; i++) seq.push(o); });
    const used = seq.slice(0, n - (li === 3 ? 6 : 2));
    const slots = Array.from({ length: n }, (_, i) => { const o = used[i]; if (!o) return { no: i + 1, machine: null, worker: null, op: null };
      const m = mk(o.mc, "Line " + (li + 1) + " · S" + (i + 1)); return { no: i + 1, machine: m.id, mtype: o.mc, op: o.code + " " + o.op, worker: WORKERS[li * 30 + (i % 30)].id, tasks: [ops.indexOf(o.code) + 1] }; });
    return { id: li, name: "LINE " + (li + 1), style, garment, half, slots, catalog: catalogOf(os), sheet: sheetOf(li, style, garment) };
  });
  [["SNLS", 9], ["OL4", 6], ["FL", 3], ["DNLS", 4], ["OL5", 2], ["CS", 2], ["BT", 2], ["BH", 1], ["BS", 1], ["IRON", 4]].forEach(([mc, k]) => { for (let i = 0; i < k; i++) mk(mc, i % 3 === 0 ? "Maintenance bay" : "Machine store", i % 3 === 0 ? "Maintenance" : i % 5 === 4 ? "Inactive" : "Active"); });
  // Line 5: next month's shorts — the layout is ready, production has not started (planned), so the output screens leave it out
  const half5 = 16; const seq5 = []; SHORTS.forEach((o) => { for (let i = 0; i < o.n; i++) seq5.push(o); });
  const slots5 = seq5.map((o, i) => ({ no: i + 1, machine: mk(o.mc, "Line 5 · S" + (i + 1)).id, mtype: o.mc, op: o.code + " " + o.en, worker: WORKERS[140 + i].id, tasks: o.no === 19 ? [19, 20] : [o.no] }));
  lines.push({ id: 4, name: "LINE 5", style: "YAIFF26", garment: "Shorts", half: half5, slots: slots5, catalog: SHORTS.map(({ n, ...o }) => o), sheet: sheetOf(4, "YAIFF26", "Shorts"), planned: true });
  machines.forEach((m, i) => { m.serviced = new Date(Date.now() - rnd(m.id, 2, 120) * 864e5).toISOString().slice(0, 10); m.brand = ["Brand A", "Brand B", "Brand C"][i % 3]; });
  return { lines, machines, types: TYPES.map(([c, n]) => ({ code: c, name: n })) };
};
let STORE = null;
const subs = new Set();
export const get = () => (STORE = STORE || seed());
export const put = (fn) => { STORE = fn(get()); subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const ceMachine = () => get();
export const ceWorkerName = (id) => (WORKERS.find((w) => w.id === id) || {}).name;
/** A line's gate scans for a day: rows = slots with scan {t, late}; log newest first. Same figures the Attendance page shows. */
export const lineAttendance = (line, date) => {
  const scan = (s) => (s.worker && rnd(s.worker + date, 0, 1) > 0.08 ? { t: "07:" + String(Math.floor(rnd(s.worker + date + "t", 12, 59))).padStart(2, "0"), late: rnd(s.worker + date + "l", 0, 1) > 0.9 } : null);
  const rows = line.slots.map((s) => { const sc = scan(s); return { ...s, scan: sc && sc.late ? { ...sc, t: "08:0" + Math.floor(rnd(s.worker, 1, 9)) } : sc }; });
  const log = rows.filter((r) => r.scan).map((r) => ({ ...r, t: r.scan.t })).sort((a, b) => (a.t < b.t ? 1 : -1));
  const staffed = rows.filter((r) => r.worker).length, present = log.length;
  return { rows, log, staffed, present, absent: staffed - present, late: log.filter((r) => r.scan.late).length };
};
export const useStore = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return get(); };
export const wName = (id) => (WORKERS.find((w) => w.id === id) || {}).name;

// ---- the layout sheet's rules (checked against the factory's own form) -------------------------------
// target pcs/hour at one station = 3600 ÷ (SAM seconds × 1.38); 100 % pieces = stations × 3600 ÷ SAM;
// a person with two operations does both for every piece, so the station's cycle is their sum;
// output of the line = its slowest operation; balance = total SAM ÷ (stations × seconds of the slowest operation).
export const ALLOW = 1.38;
const MCODE = { SNLS: "301-LS-1", DNLS: "301-LS-2", OL4: "514-OV-4", OL5: "516-OV-5", FL: "406-CS-3", CS: "401-CS-4", BT: "304-BT-1", BH: "304-BH-1", BS: "101-BS-1", HP: "HEAT-PRESS", IRON: "STEAM-IRON", MAN: "TABLE" };
export const mcode = (t) => MCODE[t] || t || "";
/** The form's "Pcs" box: what the line should make in a day at the IE target SAM = stations × 480 minutes ÷ SAM. */
export const dayTarget = (stations, ieSam) => (ieSam > 0 ? Math.floor((stations * 480) / ieSam) : 0);
export const targetPcs = (sam) => (sam ? Math.round(3600 / (sam * ALLOW)) : 0);
/** How well this person does this operation, % of standard (demo skill record). */
export const skillPct = (worker, code) => (worker && code ? Math.round((34 + 104 * Math.pow(rnd(worker + "|" + code, 0, 1), 1.15)) * 100) / 100 : null);
export const gradeOf = (p) => (p == null ? "" : p >= 100 ? "A" : p >= 70 ? "B" : p >= 50 ? "C" : "D");
export const opName = (o, lang) => (o ? (lang === "km" ? o.km : lang === "zh" ? o.zh : o.en) || o.en : "");
export const readSheet = (l) => {
  const cat = new Map((l.catalog || []).map((o) => [o.no, o]));
  const rows = []; const by = new Map(); let stations = 0;
  l.slots.forEach((s) => {
    const ts = (s.tasks || []).map((n) => cat.get(n)).filter(Boolean);
    if (!ts.length) return;
    stations++;
    const cycle = ts.reduce((a, o) => a + o.sam, 0);
    ts.forEach((o, i) => {
      const pct = skillPct(s.worker, o.code);
      rows.push({ key: s.no + "-" + o.no, slot: s, no: s.no, seq: i + 1, op: o, shared: ts.length > 1, machine: i === 0 ? s.machine : null, mc: i === 0 ? s.mtype || o.mc : o.mc, worker: s.worker, pct, grade: gradeOf(pct), target: targetPcs(o.sam) });
      const b = by.get(o.no) || { op: o, n: 0, full: 0, cap: 0, real: 0 };
      b.n++; b.full += 3600 / o.sam; b.cap += 3600 / cycle; b.real += (3600 / cycle) * ((pct || 0) / 100); by.set(o.no, b);
    });
  });
  const ops = (l.catalog || []).filter((o) => by.has(o.no)).map((o) => by.get(o.no));
  const sam = ops.reduce((a, b) => a + b.op.sam, 0);
  const out = ops.length ? Math.min(...ops.map((b) => b.cap)) : 0;
  const real = ops.length ? Math.min(...ops.map((b) => b.real)) : 0;
  const slow = ops.filter((b) => b.cap <= out * 1.0001), slowReal = ops.find((b) => b.real <= real * 1.0001);
  return { rows, ops, stations, sam, out, real, slow, slowReal, balance: stations ? ((sam * out) / 3600 / stations) * 100 : 0, missing: (l.catalog || []).filter((o) => !by.has(o.no)) };
};
/** Auto-arrange: the slowest operation always gets the best free person next; kept only if the line gets faster. */
export const autoArrange = (l, pool) => {
  const cat = new Map((l.catalog || []).map((o) => [o.no, o]));
  const open = l.slots.filter((s) => (s.tasks || []).some((n) => cat.has(n))).map((s) => ({ no: s.no, ops: s.tasks.map((n) => cat.get(n)).filter(Boolean) }));
  const real = new Map((l.catalog || []).map((o) => [o.no, 0]));
  const add = (st, w, k) => { const cy = st.ops.reduce((a, o) => a + o.sam, 0); st.ops.forEach((o) => real.set(o.no, real.get(o.no) + (k * (3600 / cy) * skillPct(w, o.code)) / 100)); };
  const score = (st, w) => Math.min(...st.ops.map((o) => skillPct(w, o.code)));
  const left = [...pool]; const put2 = {}; const todo = [...open];
  while (todo.length && left.length) {
    todo.sort((a, b) => Math.min(...a.ops.map((o) => real.get(o.no))) - Math.min(...b.ops.map((o) => real.get(o.no))));
    const st = todo.shift(); left.sort((a, b) => score(st, b) - score(st, a));
    const w = left.shift(); put2[st.no] = w; add(st, w, 1);
  }
  const min = () => Math.min(...open.flatMap((s) => s.ops.map((o) => real.get(o.no))));
  for (let round = 0; round < 60; round++) { // swap two people whenever that lifts the slowest operation
    const now = min(); let done = false;
    const slow = open.filter((s) => put2[s.no] && s.ops.some((o) => real.get(o.no) <= now * 1.0001));
    for (const a of slow) { for (const b of open) {
      if (done || a === b || !put2[b.no]) continue; const wa = put2[a.no], wb = put2[b.no];
      add(a, wa, -1); add(b, wb, -1); add(a, wb, 1); add(b, wa, 1);
      if (min() > now * 1.001) { put2[a.no] = wb; put2[b.no] = wa; done = true; } else { add(a, wb, -1); add(b, wa, -1); add(a, wa, 1); add(b, wb, 1); }
    } if (done) break; }
    if (!done) break;
  }
  const next = { ...l, slots: l.slots.map((s) => (put2[s.no] !== undefined ? { ...s, worker: put2[s.no] } : s)) };
  return readSheet(next).real > readSheet(l).real * 1.001 ? next : l;
};
// ---- a plan sent from Line Balancing: { style, garment, bsn, by, qty, ieSam, ops, stations: [{ mc, seqs }] } ----
/** The plan on a line that already sews this style: same header; machines and people stay where they fit. */
export const applyPlan = (l, plan) => {
  const catalog = catalogOf(plan.ops), cat = new Map(catalog.map((o) => [o.no, o])), oldCat = new Map((l.catalog || []).map((o) => [o.no, o.code]));
  const free = l.slots.filter((s) => s.machine).map((s) => ({ id: s.machine, mc: s.mtype }));
  const people = l.slots.filter((s) => s.worker).map((s) => ({ id: s.worker, codes: (s.tasks || []).map((n) => oldCat.get(n)) }));
  const take = (list, ok) => { const i = list.findIndex(ok); return i < 0 ? null : list.splice(i, 1)[0].id; };
  const slots = Array.from({ length: Math.max(l.slots.length, plan.stations.length) }, (_, i) => {
    const p = plan.stations[i]; if (!p) return { no: i + 1, machine: null, worker: null, op: null, tasks: [] };
    const o = cat.get(p.seqs[0]);
    return { no: i + 1, tasks: [...p.seqs], op: o.code + " " + o.en, mtype: o.mc, machine: take(free, (m) => m.mc === o.mc), worker: take(people, (w) => p.seqs.some((n) => w.codes.includes(cat.get(n).code))) };
  });
  slots.forEach((s) => { if (s.tasks.length && !s.worker) s.worker = take(people, () => true); });
  return { ...l, garment: plan.garment, catalog, slots, half: Math.max(l.half, Math.ceil(slots.length / 2)) };
};
/** The plan on a new line: header from the style, machines and people chosen next. */
export const lineFromPlan = (plan, id) => applyPlan({ id, name: "LINE " + (id + 1), style: plan.style, garment: plan.garment, half: Math.ceil(plan.stations.length / 2), planned: true, catalog: [], slots: [],
  sheet: { invoice: "TF27-" + String(4101 + id * 7), date: today(), prdDate: "", preBy: plan.by, style: plan.style, buyerStyle: plan.bsn, lastStyle: "", ieSam: Math.round(plan.ieSam * 100) / 100, qty: plan.qty, remark: "" } }, plan);
let SENT = null; // the plan on its way from Line Balancing to one line's sheet
export const sendPlan = (id, plan) => { SENT = { id, plan }; };
export const sentPlan = (id) => { const p = SENT && SENT.id === id ? SENT.plan : null; if (p) setTimeout(() => { if (SENT && SENT.plan === p) SENT = null; }, 0); return p; };
/** A new sheet on a new line, with the same operations and station plan as another one; machines and people come later. */
export const newLine = (from, id, head) => ({ id, name: "LINE " + (id + 1), style: head.style, garment: from.garment, half: from.half, planned: true, catalog: from.catalog.map((o) => ({ ...o })),
  slots: from.slots.map((s) => ({ no: s.no, machine: null, mtype: s.mtype || null, op: s.op || null, worker: null, tasks: [...(s.tasks || [])] })),
  sheet: { ...from.sheet, invoice: "TF27-" + String(4101 + id * 7), date: today(), lastStyle: from.style, remark: "", ...head } });
