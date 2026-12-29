// Document Management — reads an uploaded file in the browser and suggests how to file it (rules only, no outside AI,
// nothing leaves the site except the upload itself).
//   • text: PDF text layer, Word (.docx), Excel (.xlsx). A photo or a scan has no text layer: the file name is all there
//     is to go on, and the page says so. Nothing is guessed: what is not in the file stays empty.
//   • every suggestion carries where it was found, so a person can check it before confirming.
import { pdfText, rankStandards } from "./auditReadiness";

export const OK_EXT = /\.(pdf|docx|xlsx|jpe?g|png)$/i;
export const MAXB = 10 * 1024 * 1024;
export const extOf = (n) => { const e = (String(n).split(".").pop() || "").toLowerCase(); return e === "jpeg" ? "jpg" : e; };
export const kb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1e3))} KB`);

const xmlText = (x) => x.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
/** Plain text of a file ("" when it has none). Never throws. */
export async function readText(file, name = file.name, max = 20000) {
  const e = extOf(name);
  try {
    if (e === "pdf") { const s = await pdfText(file, max); return (s.match(/[A-Za-zក-៿一-鿿]{3,}/g) || []).join("").length > s.length * 0.4 ? s : ""; } // fonts without a text map read as noise
    if (e === "docx") {
      const XLSX = await import("xlsx"); const z = XLSX.CFB.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
      const f = XLSX.CFB.find(z, "/word/document.xml"); return f ? xmlText(new TextDecoder().decode(new Uint8Array(f.content))).trim().slice(0, max) : "";
    }
    if (e === "xlsx") {
      const XLSX = await import("xlsx"); const wb = XLSX.read(await file.arrayBuffer());
      return wb.SheetNames.slice(0, 3).map((n) => XLSX.utils.sheet_to_csv(wb.Sheets[n])).join("\n").replace(/,{2,}/g, ",").slice(0, max);
    }
  } catch { /* damaged or protected file */ }
  return "";
}
export async function sheetRows(blob) {
  const XLSX = await import("xlsx"); const wb = XLSX.read(await blob.arrayBuffer());
  return wb.SheetNames.slice(0, 5).map((n) => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: "", raw: false }).slice(0, 60).map((r) => r.slice(0, 14).map(String)) }));
}
/** Fingerprint of the file: the same bytes are the same document, whatever the name. */
export async function hashOf(file) {
  try { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join(""); } catch { return ""; }
}

export const DOC_TYPES = ["Policy", "Procedure", "Manual", "Certificate", "Test report", "Register / log", "Contract", "Training record", "Audit report", "Meeting minutes", "Photo", "Other"];
const TYPE_RULES = [["Certificate", /certificat|វិញ្ញាបនបត្រ/i], ["Contract", /contract|agreement|កិច្ចសន្យា/i], ["Training record", /training|sign.?off|វគ្គបណ្តុះបណ្តាល/i], ["Audit report", /audit report|audit result/i], ["Meeting minutes", /minutes|meeting notes/i],
  ["Policy", /\bpolicy\b|គោលនយោបាយ/i], ["Manual", /\bmanual\b/i], ["Procedure", /procedure|\bsop\b|នីតិវិធី/i], ["Test report", /test report|lab(oratory)? report|analysis report/i], ["Register / log", /register|\blog\b|record|sheet|checklist|inventory|readings|manifest/i]];

const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const iso = (y, m, d) => { const s = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; const x = new Date(`${s}T00:00:00Z`); return !Number.isNaN(+x) && x.toISOString().slice(0, 10) === s ? s : ""; };
const DATE = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b|\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b|\b(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3,9})\.?,?[ -](\d{4})\b|\b([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})\b/g;
function datesIn(text) {
  const out = [];
  for (const m of text.matchAll(DATE)) {
    const mon = (w) => MON.indexOf(String(w).slice(0, 3).toLowerCase()) + 1;
    const v = m[1] ? iso(m[1], m[2], m[3]) : m[4] ? iso(m[6], m[5], m[4]) : m[7] ? (mon(m[8]) ? iso(m[9], mon(m[8]), m[7]) : "") : mon(m[10]) ? iso(m[12], mon(m[10]), m[11]) : ""; // 05/12/2026 = day first
    if (v) out.push({ v, at: m.index, end: m.index + m[0].length });
  }
  return out;
}
const around = (text, a, b) => text.slice(Math.max(0, a - 50), b + 12).replace(/\s+/g, " ").trim();
const EXPIRY = /(expir\w*|valid (until|till|to|through)|validity|renew\w* (by|before))[^0-9]{0,30}$/i;
const ISSUED = /(issue[ds]?|date|dated|effective|approved|revised|report(ed)? on|sampl\w+)[^0-9]{0,25}$/i;

/** What the file says about itself, and which standards and clauses it seems to be for. Suggestions only. */
export function analyse(name, text, reqs) {
  const base = String(name).replace(/\.[^.]+$/, "");
  const both = `${base}\n${text}`;
  const type = /\.(jpe?g|png)$/i.test(name) && !text ? "Photo" : (TYPE_RULES.find(([, re]) => re.test(base)) || TYPE_RULES.find(([, re]) => re.test(text.slice(0, 1500))) || [""])[0];
  const ver = both.match(/\b(?:revision|rev|version|ver)\b\.?\s*(?:no\.?\s*)?:?\s*(\d{1,2}(?:\.\d{1,2})?)\b/i) || base.match(/\bv(\d{1,2}(?:\.\d{1,2})?)\b/i);
  let issued = null, expires = null;
  for (const d of datesIn(text)) {
    const pre = text.slice(Math.max(0, d.at - 60), d.at); const src = around(text, d.at, d.end);
    if (!expires && EXPIRY.test(pre)) expires = { v: d.v, src };
    else if (!issued && ISSUED.test(pre) && !EXPIRY.test(pre)) issued = { v: d.v, src };
  }
  const low = text.toLowerCase();
  const stds = rankStandards(name, text, reqs).slice(0, 4).map((s) => {
    const w = [...s.words, ...s.clauses.flatMap((c) => c.words)].map((x) => x.toLowerCase()); const at = w.map((x) => [low.indexOf(x), x]).find(([i]) => i >= 0);
    return { ...s, src: at ? around(text, at[0], at[0] + at[1].length + 40) : "" };
  });
  return { type, title: base.replace(/_+/g, " ").replace(/\s+/g, " ").trim(), version: ver ? ver[1] : "", issued, expires, stds, readable: !!text };
}

/** Upload one file with progress (0–100). Resolves to the stored file { id, name, size, url }. */
export const sendFile = (file, onPct) => new Promise((ok, no) => {
  const x = new XMLHttpRequest(); const fd = new FormData(); fd.append("file", file);
  x.open("POST", "/api/compliance/file"); x.timeout = 120000;
  x.upload.onprogress = (e) => e.lengthComputable && onPct && onPct(Math.round((e.loaded / e.total) * 100));
  x.onload = () => { let j; try { j = JSON.parse(x.responseText); } catch { j = null; } if (j?.ok) ok(j.file); else no(new Error(j?.error || "The file could not be stored. Try again.")); };
  x.onerror = () => no(new Error("No connection. Try again.")); x.ontimeout = x.onerror;
  x.send(fd);
});
