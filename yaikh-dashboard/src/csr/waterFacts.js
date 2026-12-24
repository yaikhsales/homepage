/* CSR · AiOT › Water — what the three Water screens and the CSR PA share (Gamini 2026-12-23: "of the part water i want
 * to put the function wastewater, water, water quality sensor … research about this and apply here").
 *  • EVERY FIGURE comes from the simulated factory on the M4, module "csr": water-meters (intake, use, discharge, permit),
 *    water (days, outlet lab samples), waste-daily (sludge), water-quality (probes, one reading a day), water-tanks.
 *    Nothing is made up here; this file only holds the limits and the checks against them.
 *  • LIMITS come only from documents opened and read on 2026-12-23. Everything else is "Set by factory".
 *      kh   Sub-Decree 103 ANKr.BK (29 June 2021), Annex 2, public water category 2 (Khmer original, FAOLEX cam215477).
 *           Category 2 (open water) is an ASSUMPTION; the factory must confirm the category on its own permit.
 *      zdhc ZDHC Wastewater Guidelines V2.2 (September 2024), Table 3, textiles, Foundational. Voluntary, not law.
 *      who  WHO Guidelines for drinking-water quality, 4th ed. with 1st and 2nd addenda (2022), chlorine fact sheet.
 *      factory  the alarm bands of the M4's water-quality view for drinking and treated water. */
import { post } from "./csr";

export const SOURCES = {
  kh: { short: "Sub-Decree 103 (2021)", name: "Cambodia Sub-Decree 103 on Water Pollution Control (2021), Annex 2, category 2", url: "https://faolex.fao.org/docs/pdf/cam215477.pdf" },
  zdhc: { short: "ZDHC V2.2 (2024)", name: "ZDHC Wastewater Guidelines V2.2 (2024), Foundational", url: "https://downloads.roadmaptozero.com/output/ZDHC-Wastewater-Guidelines" },
  who: { short: "WHO (2022)", name: "WHO Guidelines for drinking-water quality (2022)", url: "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/chemical-fact-sheets-2022/chlorine-fact-sheet-2022.pdf" },
  factory: { short: "Set by factory" },
};
export const KH = { ph: [5.5, 9], temp: [null, 40], tss: [null, 100], bod: [null, 60], cod: [null, 120], oil: [null, 10], nh3: [null, 10] };
export const ZDHC = { ph: [6, 9], tss: [null, 50], bod: [null, 30], cod: [null, 150], oil: [null, 10], nh3: [null, 10] };
const BAND = { ph: [6.5, 8.5], turb: [null, 1], cl: [0.2, 1] }; // factory alarm bands, drinking and treated water
export const WHO_CL = 5; // mg/L, guideline value for free chlorine
export const LEAK_PCT = 5; // the factory's own alert line for losses, not a legal limit

export const PARAMS = {
  ph: ["pH", "", 1], temp: ["Temperature", "°C", 1], cond: ["Conductivity", "µS/cm", 0], turb: ["Turbidity", "NTU", 2], cl: ["Free chlorine", "mg/L", 2],
  do: ["Dissolved oxygen", "mg/L", 1], tss: ["Suspended solids (TSS)", "mg/L", 0], cod: ["COD", "mg/L", 0], nh3: ["Ammonia (NH₃-N)", "mg/L", 1], bod: ["BOD₅", "mg/L", 0], oil: ["Oil & grease", "mg/L", 1],
};
export const LAB = ["ph", "temp", "tss", "bod", "cod", "oil", "nh3"];
export const STEPS = [
  ["collect", "Collection", "Drains from toilets, canteen, lab and cleaning meet in one pit. A screen takes out solids."],
  ["equalise", "Equalisation", "A mixing tank evens out flow, pH and temperature before treatment."],
  ["treat", "Biological treatment", "Air is blown in so bacteria break down the dirt. Oxygen is the key reading."],
  ["settle", "Settling", "Sludge sinks and is taken away. Clear water moves on."],
  ["discharge", "Discharge", "The outlet meter and sensors check the water before it leaves the site."],
];

// `strict`: the law says "less than", so a reading on the line is over; ZDHC and the factory bands allow the value itself
export const outside = (range, v, strict) => typeof v === "number" && ((range[0] !== null && v < range[0]) || (range[1] !== null && (strict && range[0] === null ? v >= range[1] : v > range[1])));
export const limitText = (range, strict) => (range[0] !== null && range[1] !== null ? `${range[0]}–${range[1]}` : `${strict ? "<" : "≤"} ${range[1]}`);
export const show = (k, v) => (typeof v !== "number" ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: PARAMS[k][2], maximumFractionDigits: PARAMS[k][2] }));

const FIELD = { ph: "ph", temp: "temp_c", turb: "turbidity_ntu", cond: "conductivity_us", do: "do_mgl", cl: "chlorine_mgl" };
export const readingOf = (row, k) => { const v = (row || {})[FIELD[k]]; return typeof v === "number" ? v : null; };
const stepOf = (r) => (r.kind === "outlet" ? "discharge" : /equalis/i.test(r.location) ? "equalise" : /aerat/i.test(r.location) ? "treat" : /settl|clarif/i.test(r.location) ? "settle" : /collect|pit/i.test(r.location) ? "collect" : "");
const limitOf = (kind, k) => (kind === "outlet" && KH[k] ? { range: KH[k], src: "kh", strict: true } : (kind === "drinking" || kind === "treated") && BAND[k] ? { range: BAND[k], src: "factory" } : null);
/** The probes of the M4's water-quality view, each checked against its limits and its calibration date. */
export const probesOf = (d) => ((d || {}).rows || []).map((r) => {
  const latest = {}, limits = {}, flags = {}, day = d.date;
  Object.keys(FIELD).forEach((k) => {
    const v = readingOf(r, k); if (v === null) return;
    latest[k] = v;
    const l = limitOf(r.kind, k);
    if (l) { limits[k] = l; flags[k] = outside(l.range, v, l.strict) ? "red" : l.range[0] === null && v > l.range[1] * 0.9 ? "amber" : "green"; }
  });
  const online = !/offline|disconnect/i.test(r.status), f = Object.values(flags);
  const left = Math.round((Date.parse(r.calibration_due) - Date.parse(day)) / 864e5), calLate = left < 0, calSoon = !calLate && left <= 7;
  return { id: r.probe, name: r.location, kind: r.kind, step: stepOf(r), online, day, latest, limits, flags, calLast: r.last_calibration, calDue: r.calibration_due, calLate, calSoon,
    status: !online ? "grey" : f.includes("red") ? "red" : calLate || calSoon || f.includes("amber") || r.status !== "normal" ? "amber" : "green" };
});

const iso = (s) => { const d = new Date(`${s} 00:00:00 UTC`); return Number.isNaN(d.getTime()) ? String(s || "") : d.toISOString().slice(0, 10); };
/** Lab rows of the outlet, each checked against the law and, apart from it, against ZDHC Foundational. */
export const samplesOf = (water) => (((water || {}).tables || []).find((t) => t.key === "waste-water") || { rows: [] }).rows.map((r) => ({
  ...r, date: iso(r.date), kh: Object.keys(KH).filter((k) => outside(KH[k], r[k], true)), zdhc: Object.keys(ZDHC).filter((k) => outside(ZDHC[k], r[k])),
}));
/** Two lab samples, one row per parameter, judged against one set of limits ("kh" or "zdhc"). A maximum: lower is better. A range:
 *  nearer its middle is better. Within 2% = the same. Crossing the limit always counts, however small the change. */
export const compareLab = (from, to, law) => LAB.map((k) => {
  const a = typeof from[k] === "number" ? from[k] : null, b = typeof to[k] === "number" ? to[k] : null;
  const range = (law === "kh" ? KH : ZDHC)[k] || null, fails = (v) => (range && v !== null ? outside(range, v, law === "kh") : null);
  const fromFail = fails(a), toFail = fails(b), pct = a !== null && b !== null && a !== 0 ? ((b - a) / Math.abs(a)) * 100 : null;
  const off = (v) => (range[0] !== null ? Math.abs(v - (range[0] + range[1]) / 2) : v);
  const result = a === null && b === null ? "untested" : a === null || b === null ? "one" : !range ? "noLimit" : !fromFail && toFail ? "nowFailing" : fromFail && !toFail ? "nowPassing"
    : a === b || (pct !== null && Math.abs(pct) <= 2) || off(a) === off(b) ? "same" : off(b) < off(a) ? "better" : "worse";
  return { k, from: a, to: b, range, fromFail, toFail, pct, result };
});
export const compareCounts = (rows) => {
  const n = (...x) => rows.filter((r) => x.includes(r.result)).length;
  return { better: n("better", "nowPassing"), worse: n("worse", "nowFailing"), same: n("same"), nowFailing: n("nowFailing"), nowPassing: n("nowPassing") };
};
const cat = (m, c) => Number((m.rows.find((r) => r.category === c) || {}).m3_day) || 0;
/** The plant balance of the metered day: drained = the use meters whose drains reach the plant, out = the
 *  outlet meter. No meter says where the difference goes (reuse, sludge, losses), so it carries all three names, never "reused" alone. */
export const balanceOf = (m) => {
  if (!((m || {}).rows || []).length) return null;
  const drained = ["domestic", "canteen", "cleaning", "lab"].reduce((t, c) => t + cat(m, c), 0), discharge = cat(m, "discharge");
  const rest = Math.max(0, drained - discharge), rec = m.reconciliation || {};
  return { date: m.date, drained, discharge, rest, share: drained ? (rest / drained) * 100 : 0, permit: rec.permit_limit_m3, permitUsed: rec.permit_used_pct };
};
export const sludgeOf = (w) => { const r = ((w || {}).rows || []).filter((x) => /sludge/i.test(x.sub_category)); return r.length ? { total: r.reduce((t, x) => t + x.kg, 0), last: r[r.length - 1] } : null; };
/** Unusual use: an area more than a quarter above its own average on like days (working day or Sunday). Leak: losses above LEAK_PCT. */
const USE = [["cooling", "Evaporative cooling"], ["domestic", "Toilets & washrooms"], ["canteen", "Canteen"], ["boiler", "Boiler (pressing steam)"], ["cleaning", "Cleaning & garden"], ["lab", "Fabric lab (shrinkage tests)"]];
export const unusual = (water) => {
  const rows = (water || {}).rows || []; if (rows.length < 4) return null;
  const [y, ...rest] = rows, same = rest.filter((r) => (r.day === "Sun") === (y.day === "Sun")); if (!same.length) return null;
  const high = USE.map(([k, name]) => { const avg = same.reduce((t, r) => t + (Number(r[k]) || 0), 0) / same.length; return { k, name, use: y[k], pct: avg ? ((y[k] - avg) / avg) * 100 : 0 }; }).filter((x) => x.pct > 25);
  return { date: iso(y.date), loss: Number(y.loss_pct), leak: Number(y.loss_pct) > LEAK_PCT, high };
};

/* the same facts for the CSR PA */
const get = (view) => post({ view }).catch(() => null);
export const lastSample = async () => samplesOf(await get("water"))[0] || null;
export const probeFacts = async () => probesOf(await get("water-quality"));
export const plantFacts = async () => { const [m, sample, waste] = await Promise.all([get("water-meters"), lastSample(), get("waste-daily")]); return { sample, balance: balanceOf(m), sludge: sludgeOf(waste) }; };
