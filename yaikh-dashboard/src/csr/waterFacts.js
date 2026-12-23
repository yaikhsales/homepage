/* CSR · AiOT › Water — the waste-water plant and the water-quality sensors of the simulated factory, one source for
 * the three Water screens and the CSR PA (Gamini 2026-12-23: "of the part water i want to put the function wastewater,
 * water, water quality sensor … research about this and apply here").
 *  • What is METERED stays the M4's: intake, use, discharge (view water-meters), the outlet lab samples (view water)
 *    and the sludge kg (view waste-daily). Nothing here changes those figures.
 *  • The M4 has no probe or tank readings yet, so they are built here: the same date and hour always give the same
 *    reading, and the outlet probe sits on the last lab sample. All simulated; ids SIM-WQ-… / SIM-TK-… are not real.
 *  • LIMITS come only from documents opened and read on 2026-12-23. No confirmed number → "Set by factory".
 *      kh   Sub-Decree 103 ANKr.BK (29 June 2021), Annex 2, public water category 2 (Khmer original, FAOLEX cam215477).
 *           The simulated factory is assumed to discharge to open water, category 2.
 *      zdhc ZDHC Wastewater Guidelines V2.2 (September 2024), Table 3, textiles, Foundational. A brand guideline, not law.
 *      who  WHO Guidelines for drinking-water quality, 4th ed. with 1st and 2nd addenda (2022), chlorine fact sheet. */
import { post } from "./csr";

export const SOURCES = {
  kh: { short: "Sub-Decree 103 (2021)", name: "Cambodia Sub-Decree 103 on Water Pollution Control (2021), Annex 2, category 2", url: "https://faolex.fao.org/docs/pdf/cam215477.pdf" },
  zdhc: { short: "ZDHC V2.2 (2024)", name: "ZDHC Wastewater Guidelines V2.2 (2024), Foundational", url: "https://downloads.roadmaptozero.com/output/ZDHC-Wastewater-Guidelines" },
  who: { short: "WHO (2022)", name: "WHO Guidelines for drinking-water quality (2022)", url: "https://cdn.who.int/media/docs/default-source/wash-documents/water-safety-and-quality/chemical-fact-sheets-2022/chlorine-fact-sheet-2022.pdf" },
};
export const KH = { ph: [5.5, 9], temp: [null, 40], tss: [null, 100], bod: [null, 60], cod: [null, 120], oil: [null, 10], nh4: [null, 10] };
export const ZDHC = { ph: [6, 9], tss: [null, 50], bod: [null, 30], cod: [null, 150], oil: [null, 10], nh4: [null, 10] };
const WHO = { cl: [null, 5] };
export const LEAK_PCT = 5; // the factory's own alert line for losses, not a legal limit

export const PARAMS = {
  ph: ["pH", "", 1], temp: ["Temperature", "°C", 1], cond: ["Conductivity", "µS/cm", 0], turb: ["Turbidity", "NTU", 2], cl: ["Free chlorine", "mg/L", 2],
  do: ["Dissolved oxygen", "mg/L", 1], orp: ["ORP", "mV", 0], tss: ["Suspended solids (TSS)", "mg/L", 0], cod: ["COD", "mg/L", 0], nh4: ["Ammonia (N)", "mg/L", 1], bod: ["BOD₅", "mg/L", 0], oil: ["Oil & grease", "mg/L", 1],
};
export const STEPS = [
  ["collect", "Collection", "Drains from toilets, canteen, lab and cleaning meet in one pit. A screen takes out solids."],
  ["equalise", "Equalisation", "A mixing tank evens out flow, pH and temperature before treatment."],
  ["treat", "Biological treatment", "Air is blown in so bacteria break down the dirt. Oxygen is the key reading."],
  ["settle", "Settling", "Sludge sinks and is taken away. Clear water moves on."],
  ["discharge", "Discharge", "The outlet meter and sensors check the water before it leaves the site."],
];
export const TANKS = [["SIM-TK-01", "Raw water tank", 120, 0.78], ["SIM-TK-02", "Treated water tank", 60, 0.64], ["SIM-TK-03", "Drinking water tank", 10, 0.71], ["SIM-TK-04", "Fire water tank", 150, 0.97]];
// [id, place, area, step or use, { parameter: usual reading }, days since calibration, calibrate every n days, offline since hour]
const DEVICES = [
  ["SIM-WQ-01", "Deep well", "Water supply", "raw", { ph: 6.9, cond: 482, turb: 2.4 }, 12, 90],
  ["SIM-WQ-02", "Treated water tank", "Water supply", "clean", { ph: 7.3, turb: 0.62, cl: 0.52 }, 21, 90],
  ["SIM-WQ-03", "Canteen drinking water", "Drinking water", "drink", { ph: 7.2, turb: 0.41, cl: 0.36 }, 8, 30],
  ["SIM-WQ-04", "Sewing hall B drinking water", "Drinking water", "drink", { ph: 7.2, turb: 0.44, cl: 0.31 }, 18, 30, 5],
  ["SIM-WQ-05", "Boiler feed water", "Water supply", "boiler", { ph: 8.6, cond: 655 }, 40, 90],
  ["SIM-WQ-06", "Collection pit", "Waste-water plant", "collect", { ph: 8.3, temp: 34.6 }, 16, 30],
  ["SIM-WQ-07", "Equalisation tank", "Waste-water plant", "equalise", { ph: 7.9, temp: 33.4, cond: 1240 }, 25, 30],
  ["SIM-WQ-08", "Aeration tank", "Waste-water plant", "treat", { do: 2.3, orp: 118, ph: 7.4 }, 33, 30],
  ["SIM-WQ-09", "Settling tank", "Waste-water plant", "settle", { turb: 11.5, tss: 31 }, 24, 90],
  ["SIM-WQ-10", "Plant outlet", "Waste-water plant", "discharge", { ph: 7.2, temp: 31.3, tss: 23, cod: 75, nh4: 4.2 }, 6, 30],
];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const SWING = { ph: 0.025, temp: 0.03, cond: 0.05, turb: 0.12, cl: 0.12, do: 0.14, orp: 0.1, tss: 0.12, cod: 0.09, nh4: 0.12 };
const pad = (n) => String(n).padStart(2, "0");
const now = () => new Date(Date.now() + 7 * 3600e3); // Phnom Penh clock, as the M4 uses
const shift = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

const limitOf = (use, k) => (use === "discharge" && KH[k] ? { range: KH[k], src: "kh" } : (use === "drink" || use === "clean") && WHO[k] ? { range: WHO[k], src: "who" } : null);
export const outside = (range, v) => typeof v === "number" && ((range[0] !== null && v < range[0]) || (range[1] !== null && v > range[1]));
const near = (range, v) => typeof v === "number" && range[0] === null && range[1] !== null && v > range[1] * 0.9;
export const limitText = (range) => (range[0] !== null && range[1] !== null ? `${range[0]}–${range[1]}` : range[1] !== null ? `< ${range[1]}` : `> ${range[0]}`);
export const show = (k, v) => (typeof v !== "number" ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: PARAMS[k][2], maximumFractionDigits: PARAMS[k][2] }));

/** The ten probes at this hour. `sample` = the last outlet lab sample, which the outlet probe follows. */
export function sensors(sample) {
  const t = now(), day = t.toISOString().slice(0, 10), hour = t.getUTCHours();
  return DEVICES.map(([id, name, area, use, base0, ago, every, offAt]) => {
    const base = use === "discharge" && sample ? { ...base0, ph: sample.ph, temp: sample.temp, tss: sample.tss, cod: sample.cod } : base0;
    const off = offAt !== undefined && hour >= offAt;
    const end = off ? offAt : hour;
    const series = { t: Array.from({ length: 24 }, (_, h) => `${pad(h)}:00`) };
    const latest = {}, limits = {}, flags = {};
    Object.keys(base).forEach((k) => {
      const dd = PARAMS[k][2], s = SWING[k] || 0.05, ph = hash(id + k) * 3;
      series[k] = series.t.map((_, h) => (h > end ? null : Number((base[k] * (1 + s * 0.6 * Math.sin(((h - 7) / 24) * 2 * Math.PI + ph) + s * 0.4 * (hash(`${id}${k}${day}${h}`) * 2 - 1))).toFixed(dd))));
      latest[k] = series[k][end];
      const l = limitOf(use, k);
      if (l) { limits[k] = l; flags[k] = outside(l.range, latest[k]) ? "red" : near(l.range, latest[k]) ? "amber" : "green"; }
    });
    const calLate = ago > every, f = Object.values(flags);
    return { id, name, area, use, online: !off, seen: `${day} ${pad(end)}:00`, series, latest, limits, flags, calLast: shift(day, -ago), calDue: shift(day, every - ago), calLate, calSoon: !calLate && every - ago <= 7,
      status: off ? "grey" : f.includes("red") ? "red" : calLate || f.includes("amber") ? "amber" : "green" };
  });
}

const iso = (s) => { const d = new Date(`${s} 00:00:00 UTC`); return Number.isNaN(d.getTime()) ? String(s || "") : d.toISOString().slice(0, 10); };
/** Lab rows of the outlet, each checked against both documents. */
export const samplesOf = (water) => (((water || {}).tables || []).find((t) => t.key === "waste-water") || { rows: [] }).rows.map((r) => {
  const over = (L) => Object.keys(L).filter((k) => outside(L[k], r[k]));
  return { ...r, date: iso(r.date), kh: over(KH), zdhc: over(ZDHC) };
});
const cat = (m, c) => Number((m.rows.find((r) => r.category === c) || {}).m3_day) || 0;
/** Yesterday's plant balance: in = the drains that reach the plant, out = the outlet meter, the rest is reused. */
export const balanceOf = (m) => {
  if (!((m || {}).rows || []).length) return null;
  const inflow = ["domestic", "canteen", "cleaning", "lab"].reduce((t, c) => t + cat(m, c), 0), discharge = cat(m, "discharge");
  const reused = Math.max(0, inflow - discharge), rec = m.reconciliation || {};
  return { date: m.date, inflow, discharge, reused, share: inflow ? (reused / inflow) * 100 : 0, permit: rec.permit_limit_m3, permitUsed: rec.permit_used_pct };
};
export const sludgeOf = (w) => { const r = ((w || {}).rows || []).filter((x) => /sludge/i.test(x.sub_category)); return r.length ? { total: r.reduce((t, x) => t + x.kg, 0), last: r[r.length - 1] } : null; };
/** Unusual use: an area more than a quarter above its own average on like days (working day or Sunday). Leak: losses above LEAK_PCT. */
const USE = [["cooling", "Evaporative cooling"], ["domestic", "Toilets & washrooms"], ["canteen", "Canteen"], ["boiler", "Boiler (pressing steam)"], ["cleaning", "Cleaning & garden"], ["lab", "Fabric lab (shrinkage tests)"]];
export const unusual = (water) => {
  const rows = (water || {}).rows || []; if (rows.length < 4) return null;
  const [y, ...rest] = rows, same = rest.filter((r) => (r.day === "Sun") === (y.day === "Sun")); if (!same.length) return null;
  const high = USE.map(([k, name]) => { const avg = same.reduce((t, r) => t + (Number(r[k]) || 0), 0) / same.length; return { k, name, use: y[k], avg, pct: avg ? ((y[k] - avg) / avg) * 100 : 0 }; }).filter((x) => x.pct > 25);
  return { date: iso(y.date), loss: Number(y.loss_pct), leak: Number(y.loss_pct) > LEAK_PCT, high };
};
/** Everything the PA needs in one call. */
export async function plantFacts() {
  const [m, w, waste] = await Promise.all(["water-meters", "water", "waste-daily"].map((view) => post({ view }).catch(() => null)));
  const lab = samplesOf(w);
  return { ok: !!(m && w), lab, balance: balanceOf(m), sludge: sludgeOf(waste), use: unusual(w), devices: sensors(lab[0]) };
}
