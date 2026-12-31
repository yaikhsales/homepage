// CE v2 · the operation records (Operation Master) shared by the Operation Library, Product Development, Operation
// Breakdown, Garment Analysis and the CE PA: an operation is written once here — names, area, department, grade, fabric,
// machine, times — and every other screen looks it up by its code. Laid out after the factory's real Operation Master
// (Gamini, 2026-12-30). Training demo: TEST FACTORY CO LTD, every code, name and time is made up; kept in this tab only.
import { useEffect, useState } from "react";
import { ST_OPS, MACHINES, IE_TEAM, rnd, daysAgo } from "./kit";
import { OP_WORDS } from "./machineStore";
import { HAND_OPS, SEED_DEPTS } from "./opData";
import { CODE_OF, catsOf, deptId, firstDept, underNow, putSetup, setup } from "./setup";

export const AREAS = ["Warehouse", "Cutting", "Printing", "Sewing", "QC", "Packing"];
export const FABRICS = ["Knit - Single Jersey", "Knit - 1x1 Rib", "Knit - Interlock", "Knit - Fleece", "Woven - Twill", "Woven - Denim", "Woven - Poplin"];
export const TBD = "To Be Determined";
// the kind of work inside its department: pressing belongs to finishing, checking to quality control
export const catOf = (op, dept = "Sewing") => (dept === "Printing" ? (/heat/i.test(op) ? "Heat transfer" : "Printing") : dept === "Packing" ? (/carton/i.test(op) ? "Cartons" : "Folding") : dept === "Quality Control" ? (/sort/i.test(op) ? "Sorting" : "Checking") : dept !== "Sewing" ? "Other"
  : /top-?stitch/i.test(op) ? "Topstitching" : /bartack/i.test(op) ? "Bartack" : /button|hole|eyelet/i.test(op) ? "Buttons & holes" : /hem/i.test(op) ? "Hemming" : /attach|set|insert|label/i.test(op) ? "Attaching" : /join|seam/i.test(op) ? "Joining" : /make/i.test(op) ? "Part making" : "Other");
const deptOf = (o) => (o.mc === "MAN" ? (/pack/i.test(o.op) ? "Packing" : "Quality Control") : o.mc === "HP" ? "Printing" : "Sewing");
const areaOf = (name) => { const id = deptId(name); return { "Quality Control": "QC", Embroidery: "Printing", Washing: "Packing", Finishing: "Packing" }[id] || (SEED_DEPTS.includes(id) ? id : name) || "Sewing"; };
const FAB_OF = { "T-Shirt": 0, "Polo Shirt": 2, Polo: 2, Hoodie: 3, Jogger: 3, Leggings: 2, Jacket: 6 };

// 28 library operations (most already studied) + a few still waiting for their first study
const PENDING = [["OP-0029", "Pocket hem", "SNLS", "Jogger", "Pocket"], ["OP-0030", "Hood drawcord eyelet", "BH", "Hoodie", "Hood"], ["OP-0031", "Sleeve tab attach", "SNLS", "Jacket", "Sleeve"], ["OP-0032", "Size label attach", "SNLS", "Polo", "Label"]];
// the Work Hour Video processes: SMV from their AI Motion study (standard video's mean cycle + 15%), the same
// value Work Hour Video shows (WorkHour.js) — keep the two in step if the studies are re-run
const WH_OPS = [["TF-OP-0058", "Topstitch – Front Piece – Single Needle Lockstitch (SNLS) – 10–12 Stitches", "SNLS", "Polo", "Front", 0.2197, 2],
  ["TF-OP-0061", "Hem – Sleeve – Cylinder-bed Coverstitch (Kingtex) – 3 Needle", "FL", "T-Shirt", "Sleeve", 0.1736, 4],
  ["TF-OP-0064", "Topstitch – Neck Binding – Cylinder-bed Coverstitch (Kingtex) – 2 Needle", "FL", "T-Shirt", "Neck", 0.1091, 10]];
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
  return { ...o, dept, area, km: o.km || w[0] || "", zh: o.zh || w[1] || "", cat: o.cat || catOf(o.op, dept), stdCode: STD_REF[o.code] || "", fabric: o.hand ? TBD : FABRICS[FAB_OF[o.garment] || 0], grade: sew || /^OP-/.test(o.code) ? gradeBySec(secOf(o)) : "" };
};
const seedLib = () => [
  ...WH_OPS.map(([code, op, mc, garment, part, smv, n]) => ({ code, op, mc, machine: mc === "SNLS" ? "Single Needle Lockstitch (SNLS)" : "Cylinder-bed Coverstitch (Kingtex)", garment, part, smv, wh: n, src: "Operation Library (from AI Motion study)" })),
  ...PENDING.map(([code, op, mc, garment, part]) => ({ code, op, mc, machine: (MACHINES.find((m) => m.code === mc) || {}).name, garment, part, smv: null })),
  ...ST_OPS.slice().reverse(),
  ...HAND_OPS,
].map((o, i) => {
  const done = o.smv != null;
  const cycles = done ? 3 + Math.floor(rnd(o.code + "c", 0, 6)) : 0;
  const allow = done ? (rnd(o.code + "a", 0, 1) > 0.8 ? 12 : 15) : null;
  const obs = done ? o.smv / (1 + allow / 100) : null;
  const r = { ...o, id: o.code, std: stdOf(o), freq: /x3/.test(o.op) ? 3 : 1, cycles: o.wh || cycles, obs: o.wh ? o.smv / 1.15 : obs, allow: o.wh ? 15 : allow, pph: done ? 60 / o.smv : null,
    date: done ? daysAgo(o.wh ? 0 : Math.floor(rnd(o.code + "d", 1, 48))) : null, ai: !o.hand && (!!o.wh || (done && rnd(o.code + "m", 0, 1) > 0.3)), videos: o.hand ? 0 : done ? 1 + Math.floor(rnd(o.code + "v", 0, 4)) : Math.floor(rnd(o.code, 0, 2)), sel: false, idx: i };
  return underNow({ ...full(r), ...EDITS[r.code] });
}).filter(Boolean).map(withVersions);

// ---- what a user changes in a record (names, department, machine, IE standard) is kept in this browser, under the ids of the admin's lists
const EKEY = "yai-ce-op-edits-1";
const EDITS = (() => { try { const v = JSON.parse(localStorage.getItem(EKEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } })();
const keepE = () => { try { localStorage.setItem(EKEY, JSON.stringify(EDITS)); } catch (e) { /* storage closed: kept while the tab is open */ } };
const idsOf = (r) => { const d = setup().depts.find((x) => x.name === r.dept), c = d && d.cats.find((x) => x.name === r.cat), s = setup().styles.find((x) => x.name === r.garment); return { dept: d ? d.id : r.dept, cat: c ? c.id : r.cat, garment: s ? s.id : r.garment }; };
export const setFields = (code, p) => setLib((rs) => rs.map((y) => { if (y.code !== code) return y; const r = { ...y, ...p }, e = { ...EDITS[code], ...p }; if ("dept" in p || "cat" in p || "garment" in p) Object.assign(e, idsOf(r)); EDITS[code] = e; keepE(); return r; }));

// ---- the versions of one operation (Gamini, 2026-12-31): the same work can take another time when the seam is longer, the machine is
// another one or the buyer asks for more quality. Every version says who made it and why; one of them is the library time.
const VKEY = "yai-ce-op-versions-1";
const readV = () => { try { const v = JSON.parse(localStorage.getItem(VKEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
const SAVED = readV(), keepV = () => { try { localStorage.setItem(VKEY, JSON.stringify(SAVED)); } catch (e) { /* storage closed: kept while the tab is open */ } };
export const QUALITY = ["Normal quality", "High quality", "Simple quality"];
const mk = (sec, by, days, why, more) => ({ smv: Math.round((sec / 60) * 10000) / 10000, by, date: daysAgo(days), from: "Garment Analysis", why, ...more });
// sample versions, made up: [the later versions of an operation]
const SEED_V = {
  "OP-0001": [mk(18.2, IE_TEAM[1], 21, "The shoulder is shorter on this style", { len: 11, garment: "YAIAA59" }), mk(22.5, IE_TEAM[2], 9, "The buyer wants tape inside the seam", { len: 13, quality: "High quality", garment: "YAIBB37" })],
  "OP-0005": [mk(37.6, IE_TEAM[3], 16, "The sleeve opening is wider", { len: 52, garment: "YAICC22" })],
  "OP-0006": [mk(34.5, IE_TEAM[0], 25, "Short body", { len: 40, garment: "YAIAA80" }), mk(41.4, IE_TEAM[1], 12, "Long body with a side slit", { len: 62, quality: "High quality", garment: "YAIBB37" }), mk(33.0, IE_TEAM[2], 4, "New folder on the machine", { len: 48, garment: "YAIAA59" })],
  "OP-0008": [mk(25.2, IE_TEAM[0], 18, "Hem is 3 cm instead of 2 cm", { len: 104, garment: "YAIBB37" })],
  "OP-0010": [mk(39.0, IE_TEAM[3], 11, "Collar comes ready pressed", { len: 40, garment: "YAIBB37" })],
  "OP-0017": [mk(47.4, IE_TEAM[1], 8, "Two layers in the hood", { len: 58, quality: "High quality", garment: "YAICC22" })],
};
const LEN = { "OP-0001": 13, "OP-0005": 46, "OP-0006": 50, "OP-0008": 100, "OP-0010": 42, "OP-0017": 56 };
const firstOf = (r) => ({ v: 1, smv: r.smv || r.std || null, by: IE_TEAM[Math.floor(rnd(r.code + "by", 0, IE_TEAM.length - 0.01))], date: r.date || daysAgo(60), from: !r.smv ? "IE standard" : r.ai ? "AI video" : "Hand timing", why: "First time of this operation", len: LEN[r.code] || null, machine: r.machine, quality: QUALITY[0] });
/** All versions of an operation, the first one first. */
export const versionsOf = (r) => (r.vers && r.vers.length ? r.vers : firstOf(r).smv ? [firstOf(r)] : []);
export const mainOf = (r) => r.main || 1;
export const versionOf = (r, v) => { const l = versionsOf(r); return l.find((x) => x.v === (v || mainOf(r))) || l.find((x) => x.v === mainOf(r)) || l[0] || null; };
const timed = (r, x) => (x.from === "IE standard" ? r : { ...r, smv: x.smv, pph: 60 / x.smv, obs: x.smv / (1 + (r.allow || 15) / 100), allow: r.allow || 15, ai: x.from === "AI video", from: x.from });
function withVersions(r) { const s = SAVED[r.code], seedV = SEED_V[r.code]; if (s && Array.isArray(s.vers) && s.vers.length) { const x = s.vers.find((y) => y.v === s.main) || s.vers[0]; return timed({ ...r, vers: s.vers, main: x.v }, x); }
  return seedV ? { ...r, vers: [firstOf(r), ...seedV.map((x, i) => ({ machine: r.machine, quality: QUALITY[0], ...x, v: i + 2 }))], main: 1 } : r; }
const store = (r) => { SAVED[r.code] = { vers: r.vers, main: r.main || 1 }; keepV(); return r; };
/** Adds a version; the library time stays what it was unless `use` is set. Returns its number. */
export const addVersion = (code, x, use) => { const r = lib().find((y) => y.code === code); if (!r) return 0; const old = versionsOf(r), v = Math.max(0, ...old.map((y) => y.v)) + 1, now = { machine: r.machine, quality: QUALITY[0], ...x, v };
  setLib((rs) => rs.map((y) => (y.code !== code ? y : store(use || !old.length ? timed({ ...y, vers: [...old, now], main: v }, now) : { ...y, vers: [...old, now], main: mainOf(y) })))); return v; };
export const setMain = (code, v) => setLib((rs) => rs.map((y) => { const x = y.code === code && versionsOf(y).find((z) => z.v === v); return x ? store(timed({ ...y, vers: versionsOf(y), main: v }, x)) : y; }));
/** Changes one version where it stands; the library time follows when it is that version. */
export const updateVersion = (code, v, p) => setLib((rs) => rs.map((y) => { if (y.code !== code) return y; const vers = versionsOf(y).map((x) => (x.v === v ? { ...x, ...p } : x)), x = vers.find((z) => z.v === v), r = { ...y, vers, main: mainOf(y) }; return x ? store(mainOf(y) === v ? timed(r, x) : r) : y; }));
/** Takes a version out again (undo of the change that made it). */
export const dropVersion = (code, v, main) => setLib((rs) => rs.map((y) => { if (y.code !== code) return y; const vers = versionsOf(y).filter((x) => x.v !== v), x = vers.find((z) => z.v === main) || vers[0]; if (!x) { delete SAVED[code]; keepV(); return { ...y, vers: null, main: null, smv: null, pph: null, obs: null }; } return store(timed({ ...y, vers, main: x.v }, x)); }));
/** A new time study becomes the next version and the library time; the earlier ones stay. */
export const studied = (r, s) => { const old = r.smv ? versionsOf(r) : [], v = Math.max(0, ...old.map((y) => y.v)) + 1, day = new Date().toISOString().slice(0, 10); return store({ ...r, ...s, date: day, ai: false, vers: [...old, { v, smv: s.smv, by: s.by || IE_TEAM[0], date: day, from: "Hand timing", why: s.why || "New time study", machine: r.machine, quality: QUALITY[0], len: null }], main: v }); };

let LIB = null;
const subs = new Set();
export const lib = () => LIB || (LIB = seedLib());
export const setLib = (v) => { LIB = typeof v === "function" ? v(lib()) : v; subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const useLib = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return [lib(), setLib]; };
/** The master record of an operation code (a style keeps its own copy of the name if the record is deleted). */
export const opOf = (code) => lib().find((r) => r.code === code) || (ST_OPS.some((o) => o.code === code) ? full({ ...ST_OPS.find((o) => o.code === code) }) : null);
export const nextCode = (rows = lib(), dept = firstDept()) => { const p = (CODE_OF[dept] || "OP") + "-"; return p + String(Math.max(0, ...rows.map((r) => (r.code.startsWith(p) ? Number(r.code.slice(p.length)) || 0 : 0))) + 1).padStart(4, "0"); };
const guessCat = (o) => { const d = o.dept || firstDept(), c = catOf(o.op || "", deptId(d)); return catsOf(d).includes(c) ? c : "Other"; };
export const newOp = (o) => ({ smv: null, cycles: 0, obs: null, allow: null, pph: null, date: null, videos: 0, sel: false, freq: 1, garment: "", part: "", machine: "", mc: "", km: "", zh: "", stdCode: "", cat: "Other", dept: firstDept(), area: areaOf(o.dept || firstDept()), fabric: TBD, grade: "", ...o, cat: o.cat || guessCat(o), id: o.code });
export { areaOf };
/** An operation's name in the screen's language; English where the factory has no name in that language yet. */
export const nameIn = (r, lang) => (!r ? "" : (lang === "km" ? r.km : lang === "zh" ? r.zh : "") || r.op || "");
/** Saves the admin's lists; `ren` = { dept: [old, new] } · { cat: [department, old, new] } · { style: [old, new] } takes the operations along. */
export const changeSetup = (next, ren = {}) => { const { dept, cat, style } = ren; lib(); putSetup(next); // the records are made under the old names first
  if (dept || cat || style) setLib((rs) => rs.map((r) => (dept && r.dept === dept[0] ? { ...r, dept: dept[1] } : cat && r.dept === cat[0] && r.cat === cat[1] ? { ...r, cat: cat[2] } : style && r.garment === style[0] ? { ...r, garment: style[1] } : r))); };
/** The presets again, with the demo's own operations. */
export const resetSetup = () => { putSetup(null); Object.keys(EDITS).forEach((k) => delete EDITS[k]); keepE(); setLib(seedLib()); };
