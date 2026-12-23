/* CSR · Chemical — batch, received date, expiry date and MRSL status of the 18 demo chemicals (2026-12-23).
 *  • ONE SOURCE: the M4's csr "chemical" view sends batch_no, received_date, expiry_date, mrsl_status, mrsl_level and
 *    mrsl_cert_date itself (marked as sample data in its simulated_fields). SAMPLE below is only for a copy of the list
 *    from before that. It is all or nothing: one row with an M4 field and SAMPLE is not used for any row.
 *  • Days to expiry and the four counts are worked out here from the rows and TODAY's date in Phnom Penh, never taken from
 *    the answer, so a stored copy of last week does not show last week's days, and page, card and PAs always agree.
 *  • The M4 counts its sample dates from the Monday of the current week. SAMPLE does the same, and a stored M4 copy of an
 *    earlier week is moved on by whole weeks (only while simulated_fields says it is sample data), so a slow M4 and a
 *    live one show the same dates.
 *  • MRSL level = ZDHC MRSL conformance level 1 to 3 (roadmaptozero.com). ZDHC is voluntary, not law. */
import { useMemo } from "react";
import { useView } from "./csr";

export const SOON_DAYS = 30;
export const MRSL = ["conformant", "not conformant", "not checked"];
// the M4's own values of 2026-12-23. name: [batch, received, expiry, MRSL level | "no" = not conformant | "" = not checked, certificate]
const SAMPLE = {
  "Sewing machine oil, white low-stain": [3, -14, 492, 1, -257],
  "Spot-cleaning fluid (solvent-free)": [21, -102, 414, 1, -359],
  "Stain remover gel": [27, -433, -5, 1, -641],
  "Needle lubricant silicone spray": [20, -46, 488, 1, -335],
  "Adhesive spray for cutting tables": [5, -84, 644, ""],
  "Heat-transfer ink (sample room)": [17, -116, 329, "no"],
  "Silicone softener (lab wash tests)": [26, -475, 26, 1, -752],
  "Fabric marking chalk": [5, -39, 496, 3, -106],
  "Compressor oil": [5, -22, 427, 2, -102],
  "Boiler anti-scale": [19, -99, 572, 1, -234],
  "WWTP coagulant (PAC)": [20, -45, 601, 1, -199],
  "WWTP polymer flocculant": [24, -389, 18, 1, -632],
  "Chlorine tablets": [26, -518, 9, 2, -791],
  "Floor cleaner (neutral)": [16, -8, 587, 2, -170],
  "Toilet cleaner (acidic)": [2, -93, 469, 1, -170],
  "Liquid hand soap": [28, -79, 439, 1, -179],
  "Diesel": [30, -125, 376, ""],
  "Refrigerant R-32": [22, -43, 355, 1, -311],
};
const DAY = 864e5, MONDAY = Date.UTC(2026, 11, 21);
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const expiryState = (r) => (typeof r.days_to_expiry !== "number" ? "" : r.days_to_expiry < 0 ? "expired" : r.days_to_expiry <= SOON_DAYS ? "soon" : "ok");
const COLUMNS = [["batch_no", "Batch number"], ["received_date", "Received date"], ["expiry_date", "Expiry date"], ["days_to_expiry", "Days to expiry"], ["mrsl_status", "MRSL status"], ["mrsl_level", "MRSL level"], ["mrsl_cert_date", "MRSL certificate date"]].map(([key, label]) => ({ key, label }));

const FIELDS = ["batch_no", "received_date", "expiry_date", "mrsl_status", "mrsl_level", "mrsl_cert_date"];
const COUNTS = [["Expired", (r) => expiryState(r) === "expired"], ["Expiring in 30 days", (r) => expiryState(r) === "soon"], ["MRSL not conformant", (r) => r.mrsl_status === MRSL[1]], ["MRSL not checked", (r) => r.mrsl_status === MRSL[2]]];
const mondayOf = (ms) => MONDAY + Math.floor((ms - MONDAY) / (7 * DAY)) * 7 * DAY;
const batchOf = (received, n) => `SD-${received.slice(2, 4)}${received.slice(5, 7)}-${String(n).padStart(2, "0")}`;
const sampleOf = (item, week) => {
  const s = SAMPLE[item], at = (n) => (typeof n === "number" ? iso(week + n * DAY) : null);
  if (!s) return {};
  const [no, got, exp, level, cert] = s;
  return { batch_no: batchOf(at(got), no), received_date: at(got), expiry_date: at(exp), mrsl_status: level === "no" ? MRSL[1] : level ? MRSL[0] : MRSL[2], mrsl_level: level > 0 ? level : null, mrsl_cert_date: at(cert) };
};
const movedOn = (r, by) => {
  const at = (v) => (Number.isNaN(Date.parse(v)) ? v : iso(Date.parse(v) + by)), out = { ...r, received_date: at(r.received_date), expiry_date: at(r.expiry_date), mrsl_cert_date: at(r.mrsl_cert_date) };
  return /^SD-\d{4}-\d+$/.test(r.batch_no || "") && out.received_date ? { ...out, batch_no: batchOf(out.received_date, r.batch_no.split("-")[2]) } : out;
};

/** The chemical view with its dates and MRSL (the M4's, else SAMPLE), the days left as of today, and the four counts. */
export const withSample = (d, now = Date.now()) => {
  if (!d?.rows?.length || d.chem_ready) return d;
  const today = Date.parse(iso(now + 7 * 36e5)), week = mondayOf(today);
  const fromM4 = d.rows.some((r) => FIELDS.some((k) => r[k]));
  const read = Date.parse(String(d.as_of || "").slice(0, 10)), late = fromM4 && /sample/i.test(d.simulated_fields || "") && read ? Math.max(0, week - mondayOf(read)) : 0;
  const rows = d.rows.map((r) => {
    const out = fromM4 ? (late ? movedOn(r, late) : { ...r }) : { ...r, ...sampleOf(r.item, week) }, left = Math.round((Date.parse(out.expiry_date) - today) / DAY);
    return { ...out, id: r.id || r.item, mrsl_status: out.mrsl_status ? String(out.mrsl_status).toLowerCase().replace(/_/g, " ") : null, days_to_expiry: Number.isNaN(left) ? null : left };
  });
  const own = new Set(COLUMNS.map((c) => c.key)), mine = new Set(COUNTS.map(([l]) => l));
  return { ...d, chem_ready: true, chem_today: iso(today), chem_source: fromM4 ? "m4" : "sample", rows, columns: [...(d.columns || []).filter((c) => !own.has(c.key)), ...COLUMNS],
    summary: [...(d.summary || []).filter((x) => !mine.has(x.label)), ...COUNTS.map(([label, f]) => ({ label, value: rows.filter(f).length }))] };
};
/** useView of the chemical list, with the sample fields. */
export const useChemicals = () => { const v = useView({ view: "chemical" }), d = useMemo(() => withSample(v.d), [v.d]); return { ...v, d }; };
