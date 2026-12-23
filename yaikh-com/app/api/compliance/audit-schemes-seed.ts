/* Document checklists for C-TPAT, OEKO-TEX STeP, Higg FSLM and 6S (Control Audit Document, 2026-12-23).
 * Written in our own words from what the scheme owners publish; src_name / src_url say where, `check` says how sure we are:
 *   "Confirmed"      the point was found in the owner's current public text (search extracts, 2026-12-23)
 *   "Needs checking" seen only in an older edition or in a sister text, or the owner names the topic and the document is our suggestion
 *   "Set by factory" 6S: a house method without one owner; the points follow the factory's own 6S checklist
 * None of the lists is complete: the owner's own text decides.
 * `from` names requirements of other standards whose documents also prove this one, so a file already in the library is
 * linked (`docs`), never copied. Sample data only: fake file names. */
type R = Record<string, unknown>;

const CBP = { src_name: "CBP, CTPAT Minimum Security Criteria, Foreign Manufacturers (March 2020)", src_url: "https://www.cbp.gov/sites/default/files/assets/documents/2020-Apr/CTPAT%20Foreign%20Manufacturers%20MSC%20March%202020.pdf" };
const CBP_OLD = { src_name: "CBP, Security Criteria for C-TPAT Foreign Manufacturers (older edition)", src_url: "https://www.cbp.gov/sites/default/files/documents/fm_security_criteria_english_3.pdf" };
const STEP = { src_name: "OEKO-TEX, STeP Standard, edition 02.2025", src_url: "https://www.oeko-tex.com/importedmedia/downloadfiles/OEKO-TEX_STeP_Standard_EN_DE.pdf" };
const STEP_PAGE = { src_name: "OEKO-TEX, STeP page", src_url: "https://www.oeko-tex.com/en/our-standards/oeko-tex-step" };
const FSLM = { src_name: "Cascale, How to Higg: Prepare for the FSLM", src_url: "https://howtohigg.cascale.org/higg-index-tools/higg-fslm/getting-started/prepare-for-the-fslm/" };
const HOUSE = { src_name: "TEST FACTORY 6S checklist", src_url: "" };
const OK = "Confirmed", ASK = "Needs checking", OWN = "Set by factory";

// [standard, section, clause, question, keywords, how sure, source, other requirements whose documents count here too]
const LIST: [string, string, string, string, string, string, typeof CBP, [string, string][]?][] = [
  ["C-TPAT", "1. Company security", "CT1", "Has top management signed a supply-chain security statement?", "security policy statement supply-chain", OK, CBP],
  ["C-TPAT", "1. Company security", "CT2", "Is the supply-chain risk assessment written down and reviewed every year?", "supply-chain risk assessment", OK, CBP],
  ["C-TPAT", "1. Company security", "CT3", "Is there a written process for screening new business partners and checking current ones?", "supplier partner screening approval", OK, CBP, [["GMP", "2.1.2"]]],
  ["C-TPAT", "1. Company security", "CT4", "Are there written computer security rules, reviewed every year?", "cybersecurity computer password", OK, CBP],
  ["C-TPAT", "2. Cargo and containers", "CT5", "Is every empty container inspected before loading, with a checklist?", "container inspection checklist", OK, CBP],
  ["C-TPAT", "2. Cargo and containers", "CT6", "Are high-security seals (ISO 17712) controlled by a written procedure and a seal log?", "seal control log container", OK, CBP],
  ["C-TPAT", "2. Cargo and containers", "CT7", "Do the written inspection procedures also cover pests and plant or animal contamination?", "pest contamination container inspection", OK, CBP],
  ["C-TPAT", "3. People and access", "CT8", "Are employees, visitors and drivers identified at every entrance, with a visitor log?", "visitor log badge access gate", ASK, CBP_OLD],
  ["C-TPAT", "3. People and access", "CT9", "Is there a written process for checking job applicants before hiring, within the law?", "applicant background screening", ASK, CBP],
  ["C-TPAT", "3. People and access", "CT10", "Is security training given to new and current staff, with dates, names and topics on record?", "security training record", ASK, CBP],

  ["OEKO-TEX", "1. Chemicals", "OT1", "Is there one list of all chemicals used on site, including cleaning and maintenance products?", "chemical inventory list", OK, STEP, [["HIGG", "H7"]]],
  ["OEKO-TEX", "1. Chemicals", "OT2", "Is a current safety data sheet kept for every chemical?", "chemical sds safety data sheet", OK, STEP, [["HIGG", "H7"]]],
  ["OEKO-TEX", "1. Chemicals", "OT3", "Are the chemicals checked against the restricted substances list (MRSL)?", "mrsl restricted chemical", OK, STEP, [["HIGG", "H8"], ["GRS", "G2"]]],
  ["OEKO-TEX", "2. Environment", "OT4", "Is there a wastewater test report from the last 12 months (for sites with process water)?", "wastewater test report", OK, STEP, [["HIGG", "H4"]]],
  ["OEKO-TEX", "2. Environment", "OT5", "Are permits valid for air emissions, hazardous chemicals, waste, boilers and generators?", "permit licence boiler generator waste", OK, STEP, [["ISO 14001", "6.1.3"]]],
  ["OEKO-TEX", "2. Environment", "OT6", "Are environmental targets and their progress written down?", "environment targets progress", ASK, STEP_PAGE, [["HIGG", "H1"]]],
  ["OEKO-TEX", "3. Management and people", "OT7", "Is a quality management system in place and documented?", "quality manual management system", OK, STEP, [["ISO 9001", "5.2"]]],
  ["OEKO-TEX", "3. Management and people", "OT8", "Has top management signed a social policy or code of conduct?", "social policy code conduct", OK, STEP],
  ["OEKO-TEX", "3. Management and people", "OT9", "Are escape routes, emergency equipment and evacuation training checked and recorded?", "emergency evacuation escape fire drill", OK, STEP, [["ILO", "5.1"]]],

  ["FSLM", "1. Hiring and hours", "FS1", "Recruitment and hiring: contracts and age checks for every worker", "employment contract age verification", ASK, FSLM, [["ILO", "6.1"], ["ILO", "3.1"]]],
  ["FSLM", "1. Hiring and hours", "FS2", "Working hours: attendance and overtime records", "attendance overtime hours", ASK, FSLM, [["ILO", "1.2"], ["ILO", "2.1"]]],
  ["FSLM", "1. Hiring and hours", "FS3", "Wages and benefits: payroll and payslip records", "payroll payslip wage", ASK, FSLM, [["ILO", "1.1"], ["BSCI", "PA7"]]],
  ["FSLM", "2. Treatment and voice", "FS4", "Employee treatment: anti-harassment policy and complaint records", "harassment grievance complaint", ASK, FSLM, [["ILO", "7.1"]]],
  ["FSLM", "2. Treatment and voice", "FS5", "Employee involvement: worker committee or union meeting minutes", "union committee minutes worker", ASK, FSLM],
  ["FSLM", "3. Safety and systems", "FS6", "Health and safety: risk assessment and training records", "health safety risk assessment", ASK, FSLM, [["WRAP", "W6"], ["ISO 45001", "6.1.2"]]],
  ["FSLM", "3. Safety and systems", "FS7", "Termination: procedure and final payment records", "termination dismissal final payment", ASK, FSLM],
  ["FSLM", "3. Safety and systems", "FS8", "Management systems: legal register and responsible persons", "legal register responsibility", ASK, FSLM, [["WRAP", "W1"], ["GMP", "2.2.2"]]],

  ["6S", "6S checklist", "S1", "Sort: red tag register of items to remove", "red tag register sort", OWN, HOUSE],
  ["6S", "6S checklist", "S2", "Set in order: floor plan with marked aisles and storage places", "floor plan aisle marking storage", OWN, HOUSE],
  ["6S", "6S checklist", "S3", "Shine: cleaning schedule and signed cleaning records", "cleaning schedule record shine", OWN, HOUSE],
  ["6S", "6S checklist", "S4", "Standardize: written 6S standard and area checklists", "6s standard checklist", OWN, HOUSE],
  ["6S", "6S checklist", "S5", "Sustain: 6S training list and closed actions from the last check", "6s training actions sustain", OWN, HOUSE],
  ["6S", "6S checklist", "S6", "Safety: hazard list, clear exits and protective equipment checks", "safety hazard exit ppe", OWN, HOUSE, [["ISO 45001", "6.1.2"], ["BPAF", "B4"]]],
];

// [file name, standard, clause, days since its date, size, uploaded by]
const FILES: [string, string, string, number, number, string][] = [
  ["TF-SC-001 Supply-chain Security Statement (Kh-En).pdf", "C-TPAT", "CT1", 80, 210_000, "Keo Kanha"],
  ["TF-SC-002 Supply-chain Risk Assessment 2025.pdf", "C-TPAT", "CT2", 402, 480_000, "Lim Sreypov"],
  ["TF-SC-005 Container Inspection Checklists Dec 2026.pdf", "C-TPAT", "CT5", 6, 620_000, "Lim Sreypov"],
  ["TF-SC-006 Seal Control Procedure and Log 2026.xlsx", "C-TPAT", "CT6", 9, 95_000, "Lim Sreypov"],
  ["TF-6S-001 Red Tag Register Dec 2026.xlsx", "6S", "S1", 7, 54_000, "Ly Kanha"],
  ["TF-6S-003 Cleaning Schedule and Records Dec 2026.pdf", "6S", "S3", 4, 330_000, "Ly Kanha"],
  ["TF-6S-004 6S Standard and Area Checklists 2025.pdf", "6S", "S4", 415, 270_000, "Ly Kanha"],
];

/** The records to add to `items` (the seed or what is stored). Never changes or repeats a record that is there. */
export function addSchemes(items: R[], d: (n: number) => string): R[] {
  const ids = new Set(items.map((x) => x.id));
  const docs = items.filter((x) => x.kind === "audit_doc"), reqs = items.filter((x) => x.kind === "audit_req");
  const out: R[] = [];
  for (const [std, section, clause, question, kw, check, src, from = []] of LIST) {
    if (reqs.some((r) => r.std === std && (r.clause === clause || r.question === question))) continue;
    const linked = docs.filter((x) => from.some(([s, c]) => x.std === s && ((x.clauses as string[]) || []).includes(c))).map((x) => x.id);
    out.push({ id: `audit_req-${std.toLowerCase()}-${clause.toLowerCase()}`, kind: "audit_req", std, section, clause, question, kw, legal_ref: "", source: src.src_name, explanation: "", reviewed: true, nc: false, issue_title: "", ai_status: "", docs: linked, check, ...src });
  }
  for (const [name, std, clause, ago, size, uploaded_by] of FILES) {
    if (docs.some((x) => x.name === name)) continue;
    out.push({ id: `audit_doc-${std.toLowerCase()}-${clause.toLowerCase()}`, kind: "audit_doc", name, ext: name.split(".").pop(), std, clauses: [clause], doc_date: d(-ago), expires: "", size, uploaded_by, status: "Categorised", source: "seed" });
  }
  return out.filter((r) => !ids.has(r.id));
}
