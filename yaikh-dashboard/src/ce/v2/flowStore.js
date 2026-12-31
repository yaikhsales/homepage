// CE v2 · one style's way through the four Production modules (Gamini's design, 2026-12-30):
//   1 Product Development (sample rounds until the buyer approves) → 2 Garment Analysis (ten stages turned into money) →
//   3 Operation Breakdown (the coded functions of every stage) → 4 Line Balancing (people for a target, U-shaped line).
// Rules and made-up demo data only; the screens are in Flow.js. Kept in this tab, nothing is stored or sent.
import { useEffect, useState } from "react";
import { rnd } from "./kit";
import { lib, opOf } from "./opStore";
import { okOf, recOf } from "./garmentStore";
import { deptId } from "./setup";

// ---- the ten stages, in the order a garment goes through them ------------------------------------------------
export const STAGES = [
  { k: "Cutting", code: "CUT", color: "#2563eb", what: "Fabric becomes numbered bundles", out: "Numbered bundles", steps: ["Check the fabric and the marker", "Do the work and check the first layer", "Tie, number and pass on the bundle"] },
  { k: "SCC", code: "SCC", color: "#7c3aed", what: "Print, embroidery and heat transfer on panels", out: "Decorated panels", steps: ["Receive and count the panels", "Do the first piece and check it", "Finish, count and send the bundle back"] },
  { k: "Sewing", code: "SEW", color: "#db2777", what: "Panels are sewn into a garment", out: "Sewn garments", steps: ["Pick up the parts", "Sew the seam by the standard", "Check and pass to the next worker"] },
  { k: "QC1", code: "QC1", color: "#0891b2", what: "Check on the sewing line", out: "Passed garments", steps: ["Take the piece from the line", "Check it against the standard", "Pass it, or send it back for rework"] },
  { k: "Washing", code: "WSH", color: "#0284c7", what: "Wash, dry and check the colour", out: "Washed garments", steps: ["Receive and weigh the garments", "Wash and dry by the recipe", "Check shrinkage and shade"] },
  { k: "OPA", code: "OPA", color: "#9333ea", what: "Repair and extra work by hand", out: "Repaired garments", steps: ["Receive the garment with its mark", "Repair or add the extra work", "Check and hand back"] },
  { k: "Ironing", code: "IRN", color: "#ea580c", what: "Press the garment flat and clean", out: "Pressed garments", steps: ["Set the right temperature", "Press without shine or burn", "Cool and hang"] },
  { k: "QC2", code: "QC2", color: "#0d9488", what: "Last check before packing", out: "Garments ready to pack", steps: ["Lay the garment on the table", "Check size, labels and cleanliness", "Pass, hold or reject"] },
  { k: "Packing", code: "PCK", color: "#ca8a04", what: "Fold, bag and put into cartons", out: "Closed cartons", steps: ["Fold to the size", "Bag and put on the stickers", "Pack the carton by ratio"] },
  { k: "Scanning", code: "SCN", color: "#475569", what: "Scan cartons into finished goods", out: "Finished goods list", steps: ["Scan the barcode", "Check size, colour and carton", "Send the data to the system"] },
];
export const stageOf = (k) => STAGES.find((s) => s.k === k) || STAGES[0];

// [name, tool, minutes, used in every style, price a piece when paid by the piece, lead days, code in the Operation Master]
const F = {
  Cutting: [["Inspect fabric rolls", "Inspection machine", 0.12, 1], ["Make marker", "Computer", 0.06, 1], ["Relax fabric", "Rack", 0, 0, 0, 1], ["Spread fabric", "Spreading table", 0.28, 1, 0, 0, "CT-0001"], ["Cut panels", "Cutting machine", 0.34, 1, 0, 0, "CT-0002"], ["Notch and drill marks", "Notcher", 0.1, 1], ["Number and bundle panels", "Manual / Table", 0.22, 1, 0, 0, "CT-0003"], ["Check cut panels", "Manual / Table", 0.08, 1]],
  SCC: [["Embroidery", "Embroidery machine", 1.2, 0, 0.3, 3], ["Screen print", "Print table", 0.9, 0, 0.25, 2], ["Pleating", "Pleating machine", 1, 0, 0.35, 3], ["Heat transfer print", "Heat Press", 0.8, 0, 0.25, 2], ["Applique", "Embroidery machine", 1.4, 0, 0.4, 3], ["Fusing", "Fusing machine", 0.2, 0, 0.08, 1], ["Laser cut", "Laser machine", 0.3, 0, 0.12, 1], ["Quilting", "Quilting machine", 1.5, 0, 0.45, 4]],
  QC1: [["Check seams on the line", "Manual / Table", 0.18, 1, 0, 0, "QC-0002"], ["Measure on the line", "Measuring tape", 0.12, 1], ["Check at line end", "Light table", 0.21, 1], ["Count defects (DHU)", "Tablet", 0.05], ["Return for rework", "Manual / Table", 0.1], ["Sort colour shades", "Light box", 0.08, 0, 0, 0, "QC-0001"], ["Check first piece", "Light table", 0.06]],
  Washing: [["Garment wash", "Washing machine", 0.5, 0, 0.18, 1], ["Enzyme wash", "Washing machine", 0.7, 0, 0.26, 1], ["Stone wash", "Washing machine", 0.9, 0, 0.34, 2], ["Softener", "Washing machine", 0.2, 0, 0.05, 1], ["Spin and dry", "Dryer", 0.3, 0, 0.06, 1], ["Check shrinkage", "Measuring tape", 0.1], ["Check shade after wash", "Light box", 0.08]],
  OPA: [["Repair open seams", "Single Needle Lockstitch (SNLS)", 0.4, 1], ["Remove stains", "Spray gun", 0.2, 1], ["Alter size", "4-Thread Overlock", 0.5], ["Sew by hand", "Manual / Table", 0.6], ["Trim loose threads", "Scissors", 0.25, 1], ["Return to line", "Manual / Table", 0.15, 1]],
  Ironing: [["Set iron temperature", "Steam iron", 0.05, 1], ["Press seams", "Steam iron", 0.35, 1], ["Press front and back", "Steam iron", 0.55, 1], ["Press collar", "Steam iron", 0.25], ["Press sleeves", "Steam iron", 0.3, 1], ["Cool and hang", "Rack", 0.25, 1], ["Steam finish", "Steam tunnel", 0.4]],
  QC2: [["Final check", "Light table", 0.25, 1], ["Final measurement", "Measuring tape", 0.2, 1], ["Check labels", "Manual / Table", 0.1, 1], ["Check cleanliness", "Light table", 0.15, 1], ["Hold or reject", "Tablet", 0.1], ["Metal detector", "Metal detector", 0.05], ["AQL sample check", "Light table", 0.12]],
  Packing: [["Put in polybag", "Manual / Table", 0.22, 1], ["Size sticker", "Manual / Table", 0.12, 1], ["Price ticket", "Tag gun", 0.12, 1], ["Write carton information", "Manual / Table", 0.08, 1, 0, 0, "PK-0001"], ["Pack by size ratio", "Manual / Table", 0.15, 1], ["Put pieces into carton", "Manual / Table", 0.18, 1, 0, 0, "PK-0003"], ["Close carton", "Tape machine", 0.1], ["Dry garments before packing", "Dryer", 0.07, 0, 0, 0, "PK-0002"]],
  Scanning: [["Scan piece barcode", "Scanner", 0.1, 1], ["Scan bundle", "Scanner", 0.08], ["Scan carton", "Scanner", 0.08, 1], ["Send data to system", "Computer", 0.02, 1], ["Check size and colour", "Scanner", 0.06, 1], ["Finished goods list", "Computer", 0.04, 1], ["Print carton label", "Label printer", 0.05]],
};
const sewStage = (o) => (o.mc === "HP" ? "SCC" : o.mc === "MAN" ? (/pack/i.test(o.op) ? "Packing" : "QC1") : "Sewing");
// sewing operations are the ones of the Operation Master, under their own code, so nothing is written twice
const isLib = (r) => /^(OP|TF-OP)-/.test(r.code) && !r.hand;
export const functions = () => {
  const own = STAGES.flatMap((s) => (F[s.k] || []).map(([name, tool, smv, all, rate, lead, ref], i) => ({ code: "OP-" + s.code + "-" + String(i + 1).padStart(3, "0"), name, stage: s.k, tool, smv, all: !!all, rate: rate || 0, lead: lead || 0, ref: ref || "", rev: "Rev 1.0", status: "Active" })));
  const ops = lib().filter(isLib).sort((a, b) => a.code.localeCompare(b.code)).map((r) => ({ code: r.code, name: r.op, op: r, stage: sewStage(r), tool: r.machine, mc: r.mc, smv: r.smv || r.std || 0, all: false, rate: 0, lead: 0, ref: r.code, rev: "Rev 1.0", status: r.smv ? "Active" : "Waiting for time study", sewn: true }));
  return STAGES.flatMap((s) => [...own.filter((f) => f.stage === s.k), ...ops.filter((f) => f.stage === s.k)]).map((f, i) => ({ ...f, no: i + 1 }));
};

// ---- which functions a style uses ------------------------------------------------------------------------------
const SCC_OF = { "T-Shirt": "OP-SCC-004", "Polo Shirt": "OP-SCC-001", Outerwear: "OP-SCC-002", Jacket: "OP-SCC-006", Trousers: "OP-SCC-006" };
const NO_WASH = ["Swimwear", "Jacket"];
export const lastOps = (s) => (s.versions[s.versions.length - 1] || { ops: [] }).ops;
export const usedOf = (style, st) => {
  const ops = lastOps(style), by = new Map(ops.map((o) => [o.code, o])), m = st.maps[style.fsn] || { add: [], off: [] };
  const all = functions().map((f) => {
    if (f.sewn) { const o = by.get(f.code); return o ? { ...f, smv: o.smv, used: true } : { ...f, used: false }; }
    const base = f.all || SCC_OF[style.garment] === f.code || (f.code === "OP-WSH-001" && !NO_WASH.includes(style.garment));
    return { ...f, used: (base && !m.off.includes(f.code)) || m.add.includes(f.code), base };
  });
  const ok = okOf(style.fsn); if (!ok) return all;
  // the garment was confirmed in Garment Analysis: its operations are the functions, but for a stage paid by the piece and for scanning
  const paid = new Set([...all.filter((f) => f.used && f.rate).map((f) => f.stage), "Scanning"]), mine = new Map(ok.map((it) => [it.code, it])), known = new Set();
  const own = all.map((f) => { const it = mine.get(f.sewn ? f.code : f.ref); if (it) known.add(it.code); if (f.sewn) return it ? { ...f, smv: it.smv, used: true } : { ...f, used: false }; return paid.has(f.stage) ? f : it ? { ...f, smv: it.smv, used: true, built: true } : { ...f, used: false, built: true }; });
  const more = ok.filter((it) => !known.has(it.code)).map((it) => { const r = recOf(it); return { code: it.code, name: r.op, op: r, stage: stageFor(r), tool: r.machine || "Manual / Table", mc: r.mc, smv: it.smv, all: false, rate: 0, lead: 0, ref: it.code, rev: "Rev 1.0", status: "Active", sewn: true, built: true, used: true }; }).filter((f) => !paid.has(f.stage));
  return STAGES.flatMap((s) => [...own, ...more].filter((f) => f.stage === s.k)).map((f, i) => ({ ...f, no: i + 1 }));
};
/** The stage of the ten where a library operation is counted. */
export const stageFor = (r) => { const d = deptId(r.dept); return d === "Warehouse" || d === "Cutting" ? "Cutting" : d === "Embroidery" || d === "Printing" ? "SCC" : d === "Sewing" || d === "Washing" || d === "Packing" ? d : d === "Finishing" ? (r.cat === "Pressing" ? "Ironing" : "OPA") : d === "Quality Control" ? (/final|finished|size/i.test(r.op) ? "QC2" : "QC1") : "OPA"; };
export const costOf = (f, cpm) => (f.rate ? f.rate : f.smv * cpm);

/** Ten rows: minutes, labour, paid by the piece, loss, cost a piece, and each stage's share. */
export const analyse = (style, st) => {
  const fns = usedOf(style, st).filter((f) => f.used);
  const rows = STAGES.map((s) => {
    const list = fns.filter((f) => f.stage === s.k), min = list.filter((f) => !f.rate).reduce((a, f) => a + f.smv, 0), labour = min * st.cpm, service = list.reduce((a, f) => a + f.rate, 0);
    const loss = s.k === "Cutting" ? st.fabricLoss : s.k === "Sewing" ? (labour * st.redo) / 100 : 0;
    return { ...s, n: list.length, min, labour, service, loss, cost: labour + service + loss };
  });
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0), total = sum("cost");
  return { rows: rows.map((r) => ({ ...r, share: total ? (r.cost / total) * 100 : 0 })), total, min: sum("min"), labour: sum("labour"), service: sum("service"), loss: sum("loss"), n: sum("n"), top: rows.reduce((a, r) => (r.cost > a.cost ? r : a), rows[0]) };
};

// ---- samples: rounds until the buyer approves -------------------------------------------------------------------
export const SAMPLE_STEPS = [
  { k: "docs", who: "Buyer", title: "Buyer documents", text: "The buyer sends the style, the measurements and what the sample must look like.", sys: "YPI" },
  { k: "bom", who: "Merchandise", title: "Sample order and materials", text: "Merchandise writes the sample order and the list of materials.", sys: "MRP" },
  { k: "fabric", who: "Sample room", title: "Fabric to the cutting table", text: "The sample room gives out the fabric and the trims." },
  { k: "cut", who: "Sample room", title: "Pattern and cutting", text: "The pattern is made and the sample panels are cut." },
  { k: "sew", who: "Sample room", title: "Sample sewing", text: "The sample is sewn. IE writes down the operations and their time." },
  { k: "qa", who: "QA", title: "QA sample check", text: "QA measures the sample against the buyer's sheet." },
  { k: "send", who: "Merchandise", title: "Send to the buyer", text: "Merchandise sends the sample and its documents to the buyer." },
  { k: "buyer", who: "Buyer", title: "Buyer comments", text: "The buyer looks at the sample and answers." },
];
export const ROUNDS = ["Proto sample", "Fit sample", "Pre-production sample"];
export const DOCS = ["Style drawing", "Stitching details", "Thread colours", "Fabric details", "Sample quantity", "Measurement sheet"];
const LOW = ["Trousers", "Swimwear", "Shorts", "Skirt"];
export const COMMENTS = (g) => [LOW.includes(g) ? "The waist is too tight. Make it 1 cm wider." : "The neck is too tight. Make it 1 cm wider.", "Use two needles on the bottom hem.", "The sample is good. Go to production."];
// [point, buyer's size cm, tolerance ±, first sample if it was wrong]
const POINTS = { up: [["Chest width", 52, 1], ["Body length", 70, 1], ["Shoulder width", 45, 0.7], ["Sleeve length", 20, 0.5], ["Neck width", 18, 0.5, 16.6], ["Bottom width", 52, 1]], low: [["Waist width", 36, 1, 34.2], ["Hip width", 50, 1], ["Thigh width", 30, 0.7], ["Inside leg", 74, 1], ["Leg opening", 18, 0.5], ["Front rise", 28, 0.5]] };
export const measures = (style, round, fixed) => POINTS[LOW.includes(style.garment) ? "low" : "up"].map(([name, spec, tol, wrong]) => { const got = wrong && round === 0 && !fixed ? wrong : Math.round((spec + rnd(style.fsn + name + round, -0.6, 0.6) * tol) * 10) / 10; return { name, spec, tol, got, ok: Math.abs(got - spec) <= tol + 1e-9 }; });
export const materials = (s) => [["Main fabric", s.comp || s.fabric, 1.4, "m"], ["Sewing thread", "Matched to the fabric", 160, "m"], ["Main label", "Buyer label", 1, "pc"], ["Polybag", "One a piece", 1, "pc"], ...(/Polo|Woven/.test(s.garment) ? [["Buttons", "3 and 1 spare", 4, "pc"]] : /Jacket/.test(s.garment) ? [["Zipper", "Front zipper", 1, "pc"]] : [])];
export const roundCost = (style, round, st) => { const min = lastOps(style).reduce((a, o) => a + o.smv, 0), n = 2, fabric = n * rnd(style.fsn + "sf" + round, 4.2, 6.4), thread = n * 0.35, work = n * min * 3 * st.cpm + 6, post = 18; return { n, fabric, thread, work, post, total: fabric + thread + work + post }; };
const startOf = (s) => (s.status === "Approved" ? { round: 2, at: 7, done: true, fixed: true } : s.status === "Sampling" ? { round: 1, at: 5, done: false, fixed: true } : { round: 0, at: 0, done: false, fixed: false });
export const sampleOf = (s, st) => st.samples[s.fsn] || startOf(s);
/** Where the sample of an order stands when it is opened from the SAM flow; kept as it is once somebody worked on it. */
export const sampleAt = (fsn, stage) => { const p = ST.samples[fsn]; if (p && !p.auto) return {}; const early = { alloc: 0, request: 1, process: 4, sample: 5 }[stage];
  return { samples: { ...ST.samples, [fsn]: { auto: true, ...(early !== undefined ? { round: 0, at: early, done: false, fixed: early < 5 ? false : true } : /^q/.test(stage) ? { round: 1, at: 5, done: false, fixed: true } : { round: 2, at: 7, done: true, fixed: true }) } } }; };

// ---- the line: how many people each operation needs for the target ---------------------------------------------------
// the 20-operation example: 100 garments in 10 minutes, one worker each; operation 5 makes only 20
const EXAMPLE = [["Shoulder join", "OL4", 0.1], ["Sleeve attach", "OL4", 0.1], ["Neck rib attach", "OL4", 0.1], ["Neck top-stitch", "FL", 0.09], ["Attach collar", "SNLS", 0.5], ["Side seam", "OL4", 0.2], ["Sleeve hem", "FL", 0.1], ["Bottom hem", "FL", 0.15], ["Placket make", "SNLS", 0.1], ["Placket attach", "SNLS", 0.2], ["Button hole x3", "BH", 0.08], ["Button sew x3", "BS", 0.08], ["Main label attach", "SNLS", 0.05], ["Cuff attach", "OL4", 0.1], ["Pocket hem", "SNLS", 0.1], ["Side pocket set", "SNLS", 0.18], ["Bartack pocket ends", "BT", 0.05], ["Thread trim & check", "MAN", 0.1], ["Size label attach", "SNLS", 0.05], ["Fold and pack", "MAN", 0.1]];
const byName = (n) => lib().find((r) => r.op === n);
export const lineOps = (style, src) => (src === "example" ? EXAMPLE.map(([name, mc, smv], i) => ({ n: i + 1, name, mc, smv, rec: byName(name) })) : lastOps(style).map((o, i) => ({ n: i + 1, name: o.op, mc: o.mc, smv: o.smv, rec: opOf(o.code) })));
export const lineKey = (style, src) => (src === "example" ? "example" : style.fsn);
const DEF = { example: { target: 100, mins: 10 }, style: { target: 40, mins: 10 } };
export const lineOf = (style, st) => { const src = st.src, key = lineKey(style, src), ops = lineOps(style, src), x = st.lines[key]; return x && x.people.length === ops.length ? x : { ...DEF[src], people: ops.map(() => 1), share: {} }; };
export const solve = (ops, line) => {
  const takt = line.mins / line.target;
  const st = ops.map((o, i) => ({ ...o, i, mates: Object.keys(line.share).filter((j) => line.share[j] === i).map(Number) })).filter((o) => line.share[o.i] === undefined)
    .map((o) => { const work = o.smv + o.mates.reduce((a, j) => a + ops[j].smv, 0), need = Math.max(1, Math.ceil(work / takt - 1e-6)), have = line.people[o.i], sec = (work / have) * 60; return { ...o, work, need, have, sec, makes: Math.floor((have * line.mins) / work + 1e-6), short: need - have, spare: (work / have) / takt < 0.6 }; });
  const low = st.reduce((a, s) => (s.sec > a.sec + 1e-6 ? s : a), st[0]), people = st.reduce((a, s) => a + s.have, 0), smv = ops.reduce((a, o) => a + o.smv, 0), made = Math.min(line.target, low.makes);
  return { takt, st, low, people, need: st.reduce((a, s) => a + s.need, 0), smv, made, eff: ((smv * made) / (people * line.mins)) * 100, ok: low.makes >= line.target, short: st.filter((s) => s.short > 0) };
};
export const addAtSlowest = (ops, line) => { const s = solve(ops, line).low; return s.short > 0 ? { ...line, people: line.people.map((p, i) => (i === s.i ? s.need : p)) } : line; };
export const fillAll = (ops, line) => { const m = new Map(solve(ops, line).st.map((s) => [s.i, s.need])); return { ...line, people: line.people.map((p, i) => m.get(i) || p) }; };
/** In a U-shaped line one worker can reach both sides: two small jobs on the same machine type go to one person. */
export const shareSmall = (ops, line) => {
  const takt = line.mins / line.target, share = { ...line.share }, busy = new Set([...Object.keys(share).map(Number), ...Object.values(share)]);
  ops.forEach((a, i) => { if (busy.has(i) || line.people[i] !== 1) return;
    const j = ops.findIndex((b, k) => k > i && !busy.has(k) && line.people[k] === 1 && b.mc === a.mc && a.smv + b.smv <= takt + 1e-9);
    if (j > 0) { share[j] = i; busy.add(i); busy.add(j); } });
  return { ...line, share };
};
export const canShare = (ops, line) => Object.keys(shareSmall(ops, line).share).length > Object.keys(line.share).length;

// ---- the shared state of the four screens ------------------------------------------------------------------------------
let ST = { style: "YAIAA59", open: false, cpm: 0.05, redo: 5, fabricLoss: 0.04, maps: {}, samples: {}, stage: "SCC", fn: "", src: "style", lines: {}, story: -1 };
const subs = new Set();
export const flowNow = () => ST;
export const setFlow = (p) => { ST = { ...ST, ...(typeof p === "function" ? p(ST) : p) }; subs.forEach((f) => f()); };
export const useFlow = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return ST; };
export const setSample = (fsn, p) => setFlow((x) => ({ samples: { ...x.samples, [fsn]: p } }));
export const setLine = (key, line) => setFlow((x) => ({ lines: { ...x.lines, [key]: line } }));
export const flip = (style, f) => setFlow((x) => { const m = x.maps[style.fsn] || { add: [], off: [] }, on = f.used; const add = m.add.filter((c) => c !== f.code), off = m.off.filter((c) => c !== f.code);
  return { maps: { ...x.maps, [style.fsn]: on ? { add, off: f.base ? [...off, f.code] : off } : { add: f.base ? add : [...add, f.code], off } } }; });

// ---- the guided story: short steps for each module, always the same --------------------------------------------
const ex = (fn) => () => { const s = null, ops = lineOps(s, "example"); let l = { ...DEF.example, people: ops.map(() => 1), share: {} }; l = fn(ops, l); return { src: "example", lines: { ...ST.lines, example: l } }; };
const sm = (round, at, more = {}) => () => ({ samples: { ...ST.samples, YAIAA59: { round, at, done: false, fixed: false, ...more } } });
export const STORY = [
  ["product-development", "The buyer sends the documents of a new style.", sm(0, 0)],
  ["product-development", "The sample room cuts and sews the first sample.", sm(0, 4)],
  ["product-development", "QA measures it. The neck is too small, so the sample is fixed first.", sm(0, 5)],
  ["product-development", "The buyer asks for a change, so a second round starts.", sm(0, 7, { fixed: true })],
  ["product-development", "After three rounds the buyer approves the sample.", sm(2, 7, { fixed: true, done: true })],
  ["garment-analysis?view=cost", "Ten stages are timed and turned into the cost of one piece.", () => ({})],
  ["garment-analysis?view=cost", "One stage costs the most. The factory improves this stage first.", () => ({})],
  ["operation-breakdown", "Every stage has its own steps, and every step has a code.", () => ({ stage: "Cutting", fn: "" })],
  ["operation-breakdown", "Open one code: time, price, machine and steps are in one place.", () => ({ stage: "SCC", fn: "OP-SCC-004" })],
  ["line-balancing", "Now the line. The target is 100 pieces in 10 minutes, with one worker at each operation.", ex((ops, l) => l)],
  ["line-balancing", "Operation 5 was the slowest. With 5 workers it keeps up.", ex(addAtSlowest)],
  ["line-balancing", "Every operation has enough people now. The line makes 100 pieces.", ex(fillAll)],
  ["line-balancing", "In a U-shaped line one worker can do two small jobs, so fewer people are needed.", ex((ops, l) => shareSmall(ops, fillAll(ops, l)))],
];
/** A module plays only its own steps and never opens another module. */
export const storyOf = (path) => STORY.map((_, i) => i).filter((i) => STORY[i][0] === path);
export const playStory = (i) => setFlow({ ...STORY[i][2](), style: "YAIAA59", open: true, story: i });
