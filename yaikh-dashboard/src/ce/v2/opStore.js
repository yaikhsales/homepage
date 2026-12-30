// CE v2 · the operation records (Operation Master) shared by the Standard Time Library, Product Development, Operation
// Breakdown, Garment Analysis and the CE PA: an operation is written once here — names, area, department, grade, fabric,
// machine, times — and every other screen looks it up by its code. Laid out after the factory's real Operation Master
// (Gamini, 2026-12-30). Training demo: TEST FACTORY CO LTD, every code, name and time is made up; kept in this tab only.
import { useEffect, useState } from "react";
import { ST_OPS, MACHINES, rnd, daysAgo } from "./kit";
import { OP_WORDS } from "./machineStore";

export const AREAS = ["Cutting", "Printing", "Sewing", "QC", "Packing"];
export const FABRICS = ["Knit - Single Jersey", "Knit - 1x1 Rib", "Knit - Interlock", "Knit - Fleece", "Woven - Twill", "Woven - Denim", "Woven - Poplin"];
export const TBD = "To Be Determined";
export const catOf = (op) => (/hem/i.test(op) ? "Hemming" : /attach|set|insert|sew x|label/i.test(op) ? "Attaching" : /join|seam|inseam/i.test(op) ? "Joining" : /trim|check|sort/i.test(op) ? "Checking" : /pack|fold|carton/i.test(op) ? "Packing" : /heat|press/i.test(op) ? "Pressing" : /top-?stitch|bartack|hole|make/i.test(op) ? "Finishing" : "Other");
const deptOf = (o) => (o.mc === "MAN" ? (/pack/i.test(o.op) ? "Packing" : "Quality Control") : o.mc === "HP" ? "Printing" : "Sewing");
const areaOf = (dept) => ({ "Quality Control": "QC", Embroidery: "Printing", Washing: "Packing", Finishing: "Packing" }[dept] || dept || "Sewing");
const FAB_OF = { "T-Shirt": 0, "Polo Shirt": 2, Polo: 2, Hoodie: 3, Jogger: 3, Leggings: 2, Jacket: 6 };

// 28 library operations (most already studied) + a few still waiting for their first study
const PENDING = [["OP-0029", "Pocket hem", "SNLS", "Jogger", "Pocket"], ["OP-0030", "Hood drawcord eyelet", "BH", "Hoodie", "Hood"], ["OP-0031", "Sleeve tab attach", "SNLS", "Jacket", "Sleeve"], ["OP-0032", "Size label attach", "SNLS", "Polo", "Label"]];
// the Work Hour Video processes: SMV from their AI Motion study (standard video's mean cycle + 15%), the same
// value Work Hour Video shows (WorkHour.js) — keep the two in step if the studies are re-run
const WH_OPS = [["TF-OP-0058", "Topstitch – Front Piece – Single Needle Lockstitch (SNLS) – 10–12 Stitches", "SNLS", "Polo", "Front", 0.2197, 2],
  ["TF-OP-0061", "Hem – Sleeve – Cylinder-bed Coverstitch (Kingtex) – 3 Needle", "FL", "T-Shirt", "Sleeve", 0.1736, 4],
  ["TF-OP-0064", "Topstitch – Neck Binding – Cylinder-bed Coverstitch (Kingtex) – 2 Needle", "FL", "T-Shirt", "Neck", 0.1091, 10]];
// work outside the sewing line, timed by hand: cutting, quality and packing (the real master holds these too)
const MORE = [["CT-0001", "Spread fabric", "Cutting", 0.062], ["CT-0002", "Cut panels", "Cutting", 0.094], ["CT-0003", "Number and bundle panels", "Cutting", 0.118],
  ["QC-0001", "Sort colour shades", "Quality Control", 0.083], ["QC-0002", "Check seams on the line", "Quality Control", 0.214],
  ["PK-0001", "Write carton information", "Packing", 0.048], ["PK-0002", "Dry garments before packing", "Packing", 0.071], ["PK-0003", "Put pieces into carton", "Packing", 0.092]];
const STD_REF = { "OP-0001": "TFSTD-011", "OP-0006": "TFSTD-014", "OP-0008": "TFSTD-022", "OP-0010": "TFSTD-031", "OP-0019": "TFSTD-040" };
// the IE standard SAM each operation was given (GSD / IE sheet), so a study can be read against it
const IE_STD = { "TF-OP-0058": 0.205, "TF-OP-0061": 0.18, "TF-OP-0064": 0.115 };
const stdOf = (o) => IE_STD[o.code] || +((o.smv || rnd(o.code + "b", 0.12, 0.42)) * rnd(o.code + "s", 0.9, 1.08)).toFixed(4);

// ---- operation grade: A = the most work in one piece (needs the most skilled operator) … D = the lightest ----
export let GRADE_RULE = { A: 40, B: 28, C: 18 }; // seconds of standard time, "from"
export const setGradeRule = (r) => { GRADE_RULE = r; };
export const gradeBySec = (sec, r = GRADE_RULE) => (!sec ? "" : sec >= r.A ? "A" : sec >= r.B ? "B" : sec >= r.C ? "C" : "D");
const secOf = (o) => (o.smv || o.std || 0) * 60;

const full = (o) => { // the master's own fields on top of a library row
  const w = OP_WORDS[o.code] || []; const dept = o.dept || deptOf(o), area = areaOf(dept), sew = area === "Sewing" || area === "Printing";
  return { ...o, dept, area, km: w[0] || "", zh: w[1] || "", stdCode: STD_REF[o.code] || "", fabric: /^(CT|QC|PK)-/.test(o.code) ? TBD : FABRICS[FAB_OF[o.garment] || 0], grade: sew || /^OP-/.test(o.code) ? gradeBySec(secOf(o)) : "" };
};
const seedLib = () => [
  ...WH_OPS.map(([code, op, mc, garment, part, smv, n]) => ({ code, op, mc, machine: mc === "SNLS" ? "Single Needle Lockstitch (SNLS)" : "Cylinder-bed Coverstitch (Kingtex)", garment, part, smv, wh: n, src: "Standard Time Library (from AI Motion study)" })),
  ...PENDING.map(([code, op, mc, garment, part]) => ({ code, op, mc, machine: (MACHINES.find((m) => m.code === mc) || {}).name, garment, part, smv: null })),
  ...ST_OPS.slice().reverse(),
  ...MORE.map(([code, op, dept, smv]) => ({ code, op, dept, mc: "MAN", machine: "Manual / Table", garment: "", part: "", smv, hand: true })),
].map((o, i) => {
  const studied = o.smv != null;
  const cycles = studied ? 3 + Math.floor(rnd(o.code + "c", 0, 6)) : 0;
  const allow = studied ? (rnd(o.code + "a", 0, 1) > 0.8 ? 12 : 15) : null;
  const obs = studied ? o.smv / (1 + allow / 100) : null;
  const r = { ...o, id: o.code, std: stdOf(o), cat: catOf(o.op), freq: /x3/.test(o.op) ? 3 : 1, cycles: o.wh || cycles, obs: o.wh ? o.smv / 1.15 : obs, allow: o.wh ? 15 : allow, pph: studied ? 60 / o.smv : null,
    date: studied ? daysAgo(o.wh ? 0 : Math.floor(rnd(o.code + "d", 1, 48))) : null, ai: !o.hand && (!!o.wh || (studied && rnd(o.code + "m", 0, 1) > 0.3)), videos: o.hand ? 0 : studied ? 1 + Math.floor(rnd(o.code + "v", 0, 4)) : Math.floor(rnd(o.code, 0, 2)), sel: false, idx: i };
  return full(r);
});

let LIB = null;
const subs = new Set();
export const lib = () => LIB || (LIB = seedLib());
export const setLib = (v) => { LIB = typeof v === "function" ? v(lib()) : v; subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const useLib = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return [lib(), setLib]; };
/** The master record of an operation code (a style keeps its own copy of the name if the record is deleted). */
export const opOf = (code) => lib().find((r) => r.code === code) || (ST_OPS.some((o) => o.code === code) ? full({ ...ST_OPS.find((o) => o.code === code) }) : null);
export const nextCode = (rows = lib()) => "OP-" + String(Math.max(0, ...rows.map((r) => Number((/^OP-(\d+)$/.exec(r.code) || [])[1]) || 0)) + 1).padStart(4, "0");
export const newOp = (o) => ({ smv: null, cycles: 0, obs: null, allow: null, pph: null, date: null, videos: 0, sel: false, freq: 1, garment: "", part: "", machine: "", mc: "", km: "", zh: "", stdCode: "", cat: catOf(o.op || ""), dept: "Sewing", area: areaOf(o.dept || "Sewing"), fabric: TBD, grade: "", ...o, id: o.code });
export { areaOf };
/** An operation's name in the screen's language; English where the factory has no name in that language yet. */
export const nameIn = (r, lang) => (!r ? "" : (lang === "km" ? r.km : lang === "zh" ? r.zh : "") || r.op || "");
