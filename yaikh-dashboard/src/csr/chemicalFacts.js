/* CSR · Chemical — batch, received date, expiry date and MRSL status of the 18 demo chemicals (2026-12-23).
 *  • SAMPLE DATA. The M4's csr "chemical" view holds the list, stock, SDS and eco-passport, but no dates and no MRSL.
 *    This file adds them by chemical name for the page, the Sustainability/ESG card and the PAs, so their counts agree.
 *    Product names are generic; no real supplier, brand or certificate is behind a status.
 *  • When the M4 sends a field itself (batch_no, received_date, expiry_date, mrsl_status, mrsl_level, mrsl_cert_date),
 *    the M4's value is used and the sample is not.
 *  • Dates are days from the Monday of the reading's week: they stay put during a week and the mix (1 expired, 3 within
 *    30 days) stays the same as time passes.
 *  • MRSL level = ZDHC MRSL conformance level 1 to 3 (roadmaptozero.com). ZDHC is voluntary, not law. */
import { useMemo } from "react";
import { useView } from "./csr";

export const SOON_DAYS = 30;
export const MRSL = ["conformant", "not conformant", "not checked"];
// name: [received, expiry, MRSL level | "no" = not conformant | "" = not checked, certificate]  (days from that Monday)
const SAMPLE = {
  "Sewing machine oil, white low-stain": [-62, 668, 2, -210],
  "Spot-cleaning fluid (solvent-free)": [-48, 317, 3, -150],
  "Stain remover gel": [-374, -9, 2, -395],
  "Needle lubricant silicone spray": [-336, 29, 1, -340],
  "Adhesive spray for cutting tables": [-75, 290, "no"],
  "Heat-transfer ink (sample room)": [-33, 149, ""],
  "Silicone softener (lab wash tests)": [-170, 13, 3, -188],
  "Fabric marking chalk": [-90, 1005, 1, -120],
  "Compressor oil": [-120, 975, 1, -260],
  "Boiler anti-scale": [-41, 689, 2, -175],
  "WWTP coagulant (PAC)": [-27, 338, 2, -96],
  "WWTP polymer flocculant": [-55, 310, 2, -96],
  "Chlorine tablets": [-345, 20, 1, -352],
  "Floor cleaner (neutral)": [-20, 710, 3, -133],
  "Toilet cleaner (acidic)": [-20, 527, 1, -133],
  "Liquid hand soap": [-13, 899, 3, -80],
  Diesel: [-10, 172, ""],
  "Refrigerant R-32": [-140, 1685, 1, -300],
};
const DAY = 864e5, MONDAY = Date.UTC(2026, 11, 21);
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const expiryState = (r) => (typeof r.days_to_expiry !== "number" ? "" : r.days_to_expiry < 0 ? "expired" : r.days_to_expiry <= SOON_DAYS ? "soon" : "ok");
const COLUMNS = [["batch_no", "Batch number"], ["received_date", "Received date"], ["expiry_date", "Expiry date"], ["days_to_expiry", "Days to expiry"], ["mrsl_status", "MRSL status"], ["mrsl_level", "MRSL level"], ["mrsl_cert_date", "MRSL certificate date"]].map(([key, label]) => ({ key, label }));

/** The M4's chemical view with the sample fields and their counts added. */
export const withSample = (d) => {
  if (!d?.rows?.length || d.sample_added) return d;
  const today = Date.parse(String(d.date || d.as_of || "").slice(0, 10)) || Date.now();
  const week = MONDAY + Math.floor((today - MONDAY) / (7 * DAY)) * 7 * DAY, at = (n) => (typeof n === "number" ? iso(week + n * DAY) : null);
  const names = Object.keys(SAMPLE);
  const rows = d.rows.map((r) => {
    const s = SAMPLE[r.item], out = { ...r };
    if (s) {
      const [got, exp, level, cert] = s, received = at(got);
      const add = { batch_no: `SD-${received.slice(2, 4)}${received.slice(5, 7)}-${String(names.indexOf(r.item) + 1).padStart(2, "0")}`, received_date: received, expiry_date: at(exp),
        ...(r.mrsl_status ? {} : { mrsl_status: level === "no" ? MRSL[1] : level ? MRSL[0] : MRSL[2], mrsl_level: level > 0 ? level : null, mrsl_cert_date: at(cert) }) };
      Object.keys(add).forEach((k) => { if (out[k] === undefined || out[k] === null || out[k] === "") out[k] = add[k]; });
    }
    const left = Math.round((Date.parse(out.expiry_date) - today) / DAY);
    return { ...out, id: r.id || r.item, days_to_expiry: Number.isNaN(left) ? null : left };
  });
  const n = (f) => rows.filter(f).length, have = new Set((d.summary || []).map((x) => x.label));
  const counts = [["Expired", n((r) => expiryState(r) === "expired")], ["Expiring in 30 days", n((r) => expiryState(r) === "soon")], ["MRSL not conformant", n((r) => r.mrsl_status === MRSL[1])], ["MRSL not checked", n((r) => r.mrsl_status === MRSL[2])]];
  const old = new Set((d.columns || []).map((c) => c.key));
  return { ...d, sample_added: true, rows, columns: [...(d.columns || []), ...COLUMNS.filter((c) => !old.has(c.key))], summary: [...(d.summary || []), ...counts.filter(([l]) => !have.has(l)).map(([label, value]) => ({ label, value }))] };
};
/** useView of the chemical list, with the sample fields. */
export const useChemicals = () => { const v = useView({ view: "chemical" }), d = useMemo(() => withSample(v.d), [v.d]); return { ...v, d }; };
