/* Seed for CSR › Compliance › Control Audit Document (Gamini 2026-12-22).
 *   audit_req — one row per audit requirement (standard, section, clause, question, keywords, legal reference …)
 *   audit_doc — the Document Library (fake TEST FACTORY CO LTD file names; metadata only, no file blob)
 *   audit_msg — factory ↔ auditor messages (Communication tab)
 * A document counts as evidence for every requirement of its standard whose clause is in its `clauses`
 * (plus any requirement that lists it in `docs`), so the readiness figures follow the library by themselves.
 * Simulated data only — generic standards wording written by us, fake people and file names. */

type R = Record<string, unknown>;

export function auditDocSeed(d: (n: number) => string): { kind: string; list: R[] }[] {
  // [std, section, clause, question, keywords, legal_ref, extra]
  const Q = (std: string, section: string, clause: string, question: string, kw: string, legal_ref = "", extra: R = {}): R =>
    ({ std, section, clause, question, kw, legal_ref, explanation: "", source: legal_ref ? "Factory legal register" : "", reviewed: true, nc: false, issue_title: "", ai_status: "", ...extra });

  const reqs: R[] = [
    // GMP — 17
    Q("GMP", "1. Quality policy", "1.1", "Does the factory have a written quality policy signed by top management?", "quality policy manual", "", { legal_ref: "", needs_legal: true }),
    Q("GMP", "1. Quality policy", "1.2", "Is the quality policy communicated throughout the factory?", "policy communication training", "", { needs_legal: true }),
    Q("GMP", "2. Legal & documents", "2.1.1", "Is the factory aware of relevant legislation for its products and processes?", "legal register legislation", "Labour Law; Law on Standards of Cambodia"),
    Q("GMP", "2. Legal & documents", "2.1.2", "Does the factory have a means of validating information from suppliers?", "supplier approval validation", ""),
    Q("GMP", "2. Legal & documents", "2.2.1", "Are controlled documents approved, numbered and dated before use?", "document control procedure", ""),
    Q("GMP", "2. Legal & documents", "2.2.2", "Where manufacturing sites have no responsible person on site, is responsibility assigned in writing?", "responsibility organisation chart", ""),
    Q("GMP", "3. Premises", "3.1", "Are production areas clean, lit and free of pests?", "housekeeping pest control cleaning", "", { needs_explanation: true }),
    Q("GMP", "3. Premises", "3.2", "Is there a pest control contract and a trap map?", "pest control contract", ""),
    Q("GMP", "4. Production control", "4.8.1", "Is there a broken needle and metal control procedure?", "needle metal detection", ""),
    Q("GMP", "4. Production control", "4.8.2", "Is the metal detector calibrated and tested every shift?", "metal detector calibration", ""),
    Q("GMP", "4. Production control", "4.8.3", "Are tools and other sharp objects used in production controlled and logged?", "sharp tools scissors control", "", { needs_legal: true }),
    Q("GMP", "5. Inspection", "5.1", "Is incoming fabric and trim inspected before cutting?", "fabric inspection four point", ""),
    Q("GMP", "5. Inspection", "5.2", "Are inline and final inspections recorded with AQL?", "aql final inspection", ""),
    Q("GMP", "6. Equipment", "6.1", "Is measuring equipment calibrated at planned intervals?", "calibration equipment", "", { needs_legal: true }),
    Q("GMP", "7. Product safety", "7.3.1", "Has all equipment used in accept or reject decisions been verified?", "verification gauge equipment", "", { needs_legal: true }),
    Q("GMP", "8. Records", "8.1", "Are production and quality records kept for at least 2 years?", "records retention", ""),
    Q("GMP", "8. Records", "8.2", "Is there a product recall and traceability procedure?", "recall traceability", ""),
    // ILO — 12
    Q("ILO", "1. Wages", "1.1", "Are all workers paid at least the legal minimum wage?", "payroll minimum wage", "Prakas on minimum wage 2027"),
    Q("ILO", "1. Wages", "1.2", "Is overtime voluntary and paid at the legal premium?", "overtime premium payroll", "Labour Law art. 139"),
    Q("ILO", "1. Wages", "1.3", "Are payslips given to every worker in Khmer?", "payslip", "Labour Law art. 113"),
    Q("ILO", "2. Working time", "2.1", "Are working hours within 48 hours a week plus legal overtime?", "working hours attendance", "Labour Law art. 137"),
    Q("ILO", "2. Working time", "2.2", "Do workers get one day off in seven?", "rest day attendance", "Labour Law art. 146"),
    Q("ILO", "3. Child labour", "3.1", "Are age documents checked for every new worker?", "age verification id card", "Labour Law art. 177"),
    Q("ILO", "4. Freedom of association", "4.1", "Are union representatives free to meet workers?", "union shop steward", "Law on Trade Unions"),
    Q("ILO", "5. Health & safety", "5.1", "Are fire drills done twice a year with records?", "fire drill evacuation", "Prakas on fire safety"),
    Q("ILO", "5. Health & safety", "5.2", "Is there an infirmary with a nurse on every shift?", "infirmary nurse", "Prakas on infirmaries"),
    Q("ILO", "6. Contracts", "6.1", "Do all workers have written contracts (FDC / UDC)?", "employment contract", "Labour Law art. 67"),
    Q("ILO", "6. Contracts", "6.2", "Is seniority indemnity paid twice a year?", "seniority indemnity", "Prakas 443"),
    Q("ILO", "7. Discrimination", "7.1", "Is there an anti-harassment policy and grievance channel?", "harassment grievance policy", ""),
    // WRAP — 5
    Q("WRAP", "Principles 1–4", "W1", "Compliance with laws and workplace regulations", "legal register", "Labour Law"),
    Q("WRAP", "Principles 1–4", "W2", "Prohibition of forced labour", "forced labour policy", ""),
    Q("WRAP", "Principles 5–8", "W6", "Health and safety: safe and healthy work environment", "health safety risk assessment", ""),
    Q("WRAP", "Principles 9–12", "W9", "Environment: compliance with environmental rules", "environment permit wastewater", "Sub-decree on water pollution control"),
    Q("WRAP", "Principles 9–12", "W11", "Security: procedures to prevent illegal shipments", "security c-tpat container", ""),
    // BSCI — 3
    Q("BSCI", "Performance areas", "PA6", "Occupational health and safety system in place", "health safety committee", ""),
    Q("BSCI", "Performance areas", "PA7", "Fair remuneration: wages cover basic needs", "wage payroll", "Prakas on minimum wage 2027"),
    Q("BSCI", "Performance areas", "PA9", "No precarious employment: contracts and probation rules", "employment contract probation", "Labour Law art. 67"),
    // GRS — 3
    Q("GRS", "Recycled content", "G1", "Transaction certificates kept for every recycled input", "transaction certificate recycled", ""),
    Q("GRS", "Chemicals", "G2", "Chemical inventory checked against the restricted list", "chemical inventory mrsl", ""),
    Q("GRS", "Social", "G3", "Social requirements self-assessment completed", "social self assessment", ""),
    // HIGG — 8
    Q("HIGG", "EMS", "H1", "Environmental management system with targets", "environment management targets", ""),
    Q("HIGG", "Energy", "H2", "Energy use tracked monthly by source", "energy meter kwh", ""),
    Q("HIGG", "Water", "H3", "Water use tracked and wastewater tested", "water wastewater test", "Sub-decree on water pollution control"),
    Q("HIGG", "Wastewater", "H4", "Wastewater test report within 6 months", "wastewater test report", "Sub-decree on water pollution control"),
    Q("HIGG", "Air", "H5", "Air emissions inventory (boiler, generator)", "air emission boiler", ""),
    Q("HIGG", "Waste", "H6", "Waste handled by a licensed collector with manifests", "waste collector manifest", "Sub-decree on solid waste management"),
    Q("HIGG", "Chemicals", "H7", "Chemical inventory with SDS in Khmer", "chemical sds", ""),
    Q("HIGG", "Chemicals", "H8", "MRSL conformance of production chemicals", "mrsl conformance chemical", ""),
    // BPAF — 4
    Q("BPAF", "Building", "B1", "Structural safety assessment of every building", "structural building assessment", "Law on Construction"),
    Q("BPAF", "Fire", "B2", "Fire detection and alarm in every building", "fire alarm detection", "Law on Fire Prevention & Fighting"),
    Q("BPAF", "Electrical", "B3", "Electrical safety inspection of panels", "electrical panel inspection", ""),
    Q("BPAF", "Emergency", "B4", "Emergency exits and lighting kept clear and working", "emergency exit lighting", "Prakas on workplace safety"),
    // ISO 9001 — 5
    Q("ISO 9001", "4–5 Context & leadership", "5.2", "Quality policy established and communicated", "quality policy manual", ""),
    Q("ISO 9001", "7 Support", "7.1.5", "Monitoring and measuring resources calibrated", "calibration equipment", ""),
    Q("ISO 9001", "7 Support", "7.5", "Documented information controlled", "document control procedure", ""),
    Q("ISO 9001", "8 Operation", "8.7", "Control of nonconforming outputs (shortage / overage)", "shortage overage nonconforming", ""),
    Q("ISO 9001", "9–10 Evaluation", "9.2", "Internal audits planned and done", "internal audit plan", ""),
    // ISO 14001 — 3
    Q("ISO 14001", "6 Planning", "6.1.3", "Compliance obligations identified", "legal register environment", "Law on Environmental Protection"),
    Q("ISO 14001", "8 Operation", "8.1", "Operational control of significant aspects", "waste wastewater chemical control", ""),
    Q("ISO 14001", "9 Evaluation", "9.1.2", "Evaluation of compliance done", "compliance evaluation", ""),
    // ISO 45001 — 3
    Q("ISO 45001", "6 Planning", "6.1.2", "Hazards identified and risks assessed", "risk assessment hazard", ""),
    Q("ISO 45001", "8 Operation", "8.2", "Emergency preparedness and response", "fire drill evacuation emergency", "Law on Fire Prevention & Fighting"),
    Q("ISO 45001", "10 Improvement", "10.2", "Incidents investigated with corrective action", "incident investigation accident", ""),
  ];
  // a few requirements with problems so the readiness page has something to act on
  const flag = (std: string, clause: string, extra: R) => { const r = reqs.find((x) => x.std === std && x.clause === clause); if (r) Object.assign(r, extra); };
  flag("GMP", "1.1", { reviewed: true }); flag("GMP", "1.2", { explanation: "" });
  flag("GMP", "3.1", { explanation: "" });
  flag("ILO", "1.2", { nc: true, issue_title: "Overtime above 2 h a day on Line 4 (CAP-01)" });
  flag("ILO", "2.1", { nc: true, issue_title: "" });
  flag("ISO 9001", "9.2", { reviewed: false });
  flag("BSCI", "PA9", { source: "" });

  const doc = (name: string, std: string, clauses: string[], doc_date: string, expires: string, size: number, uploaded_by: string, extra: R = {}): R =>
    ({ name, ext: name.split(".").pop()?.toLowerCase() || "pdf", std, clauses, doc_date, expires, size, uploaded_by, status: std ? "Categorised" : "Uncategorised", source: "seed", ...extra });
  const docs: R[] = [
    doc("TF-QM-001 Quality Manual 2026.pdf", "ISO 9001", ["5.2", "7.5"], d(-120), "", 1840_000, "Keo Kanha"),
    doc("TF-QP-004 Shortage and Overage Procedure 2026.pdf", "ISO 9001", ["8.7"], d(-60), "", 412_000, "Ly Kanha"),
    doc("TF-QP-007 Calibration Register 2026.xlsx", "ISO 9001", ["7.1.5"], d(-400), d(-35), 96_000, "Sok Dara"),
    doc("TF-QM-002 Quality Policy (Kh-En).pdf", "GMP", ["1.1"], d(-200), "", 220_000, "Keo Kanha"),
    doc("TF-GMP-010 Needle and Metal Control Procedure.pdf", "GMP", ["4.8.1"], d(-90), "", 305_000, "Ly Kanha"),
    doc("TF-GMP-011 Metal Detector Calibration Log Dec 2026.pdf", "GMP", ["4.8.2"], d(-5), d(25), 180_000, "Ly Kanha"),
    doc("TF-GMP-014 Fabric Inspection 4-point Records.xlsx", "GMP", ["5.1"], d(-12), "", 140_000, "Ros Sophea"),
    doc("TF-GMP-015 Final Inspection AQL Reports.pdf", "GMP", ["5.2"], d(-500), "", 990_000, "Ly Kanha"),
    doc("TF-GMP-020 Pest Control Contract 2025.pdf", "GMP", ["3.2"], d(-410), d(-45), 260_000, "Sok Dara"),
    doc("TF-HR-031 Payroll Summary Nov 2026.xlsx", "ILO", ["1.1", "1.3"], d(-22), "", 120_000, "Pich Dalin"),
    doc("TF-HR-032 Overtime Approval Sheets Nov 2026.pdf", "ILO", ["1.2"], d(-21), "", 640_000, "Chea Sreymom"),
    doc("TF-HR-040 Age Verification Checklist.pdf", "ILO", ["3.1"], d(-30), "", 75_000, "Chea Sreymom"),
    doc("TF-HS-005 Fire Drill Record Oct 2026.pdf", "ILO", ["5.1"], d(-70), "", 510_000, "Touch Thida"),
    doc("TF-HR-050 Contract Register FDC-UDC 2026.xlsx", "ILO", ["6.1"], d(-15), "", 210_000, "Chea Sreymom"),
    doc("TF-HR-055 Anti-harassment Policy (Kh-En).docx", "ILO", ["7.1"], d(-300), "", 88_000, "Chea Sreymom"),
    doc("TF-WR-001 WRAP Legal Register 2026.xlsx", "WRAP", ["W1"], d(-40), "", 150_000, "Keo Kanha"),
    doc("TF-WR-006 Health and Safety Risk Assessment.pdf", "WRAP", ["W6"], d(-180), d(185), 700_000, "Touch Thida"),
    doc("TF-ENV-003 Wastewater Test Report Jun 2026.pdf", "HIGG", ["H3", "H4"], d(-190), d(-8), 330_000, "Sok Dara"),
    doc("TF-ENV-004 Energy Meter Readings Nov 2026.xlsx", "HIGG", ["H2"], d(-20), "", 60_000, "Sok Dara"),
    doc("TF-ENV-007 Chemical Inventory with SDS (Kh).xlsx", "HIGG", ["H7"], d(-35), "", 230_000, "Ros Sophea"),
    doc("TF-ENV-008 Waste Collector Manifests 2026.pdf", "HIGG", ["H6"], d(-25), "", 420_000, "Sok Dara"),
    doc("TF-GRS-001 Transaction Certificates Q4.pdf", "GRS", ["G1"], d(-10), d(355), 380_000, "Lim Sreypov"),
    doc("TF-BP-002 Fire Alarm Test Certificate.pdf", "BPAF", ["B2"], d(-100), d(265), 190_000, "Touch Thida"),
    doc("TF-ENV-001 Environmental Compliance Certificate.pdf", "ISO 14001", ["6.1.3"], d(-420), d(310), 160_000, "Sok Dara"),
    doc("TF-HS-010 Hazard Identification and Risk Register.xlsx", "ISO 45001", ["6.1.2"], d(-150), "", 175_000, "Touch Thida"),
    doc("Scan_20261205_canteen.jpg", "", [], d(-17), "", 2_100_000, "Touch Thida"),
    doc("Meeting notes buyer visit.docx", "", [], d(-9), "", 45_000, "Lim Sreypov"),
    // v3: more GMP / BSCI evidence
    doc("TF-QM-003 Quality Policy Training Sign-off 2026.pdf", "GMP", ["1.2"], d(-45), "", 310_000, "Keo Kanha"),
    doc("TF-GMP-002 Supplier Approval and Validation Procedure.pdf", "GMP", ["2.1.2"], d(-150), "", 280_000, "Lim Sreypov"),
    doc("TF-GMP-003 Document Control Procedure.pdf", "GMP", ["2.2.1"], d(-210), "", 190_000, "Keo Kanha"),
    doc("TF-GMP-004 Organisation Chart and Responsibilities 2026.pdf", "GMP", ["2.2.2"], d(-30), "", 140_000, "Chea Sreymom"),
    doc("TF-GMP-012 Measuring Equipment Calibration Plan 2026.xlsx", "GMP", ["6.1"], d(-60), "", 88_000, "Sok Dara"),
    doc("TF-GMP-018 Records Retention and Traceability Procedure.pdf", "GMP", ["8.1", "8.2"], d(-95), "", 230_000, "Ly Kanha"),
    doc("TF-BS-006 Health and Safety Committee Minutes Q4.pdf", "BSCI", ["PA6"], d(-14), "", 160_000, "Touch Thida"),
    doc("TF-HR-033 Wage Payroll Summary for BSCI Nov 2026.xlsx", "BSCI", ["PA7"], d(-22), "", 118_000, "Pich Dalin"),
  ];

  const msg = (std: string, clause: string, from: string, author: string, text: string, at: string, doc_name = ""): R => ({ std, clause, from, author, text, at, doc_name });
  const msgs: R[] = [
    msg("GMP", "4.8.3", "Auditor", "Auditor Firm 1 · Lead auditor", "Please upload the sharp tools control log for Building A — the clause has no evidence yet.", d(-6) + " 09:12"),
    msg("GMP", "4.8.3", "Factory", "Ly Kanha (Production)", "Noted. The weekly log is being scanned; we will attach it this week.", d(-6) + " 10:40"),
    msg("ILO", "1.2", "Auditor", "Auditor Firm 1 · Social auditor", "The overtime sheets show Line 4 above 2 hours on 3 days. What is the corrective action?", d(-4) + " 14:05"),
    msg("ILO", "1.2", "Factory", "Chea Sreymom (HR)", "CAP-01 opened: the line plan now caps overtime at 2 h; approval sheets attached.", d(-3) + " 08:30", "TF-HR-032 Overtime Approval Sheets Nov 2026.pdf"),
    msg("HIGG", "H4", "Auditor", "Auditor Firm 1 · Environment", "The wastewater report is older than 6 months. Please send the new lab report.", d(-2) + " 11:20"),
    msg("ISO 9001", "8.7", "Factory", "Ly Kanha (Production)", "Shortage and overage procedure updated for the new style changeover.", d(-1) + " 16:45", "TF-QP-004 Shortage and Overage Procedure 2026.pdf"),
  ];
  // audit_plan — one per audit: shown name, next audit date (countdown), auditor
  const P = (std: string, days: number, auditor: string): R => ({ std, name: std, audit_date: d(days), auditor });
  const plans: R[] = [
    P("GMP", 30, "Auditor Firm 1"), P("ILO", 45, "Auditor Firm 1"), P("WRAP", 165, "Auditor Firm 3"), P("BSCI", 95, "Auditor Firm 1"),
    P("GRS", 120, "Auditor Firm 5"), P("HIGG", 75, "Auditor Firm 1"), P("BPAF", 12, "Auditor Firm 2"), P("ISO 9001", 60, "Auditor Firm 4"),
    P("ISO 14001", 130, "Auditor Firm 4"), P("ISO 45001", 200, "Auditor Firm 4"),
  ];
  // audit_sched — the audit programme (Audit program tab): every planned audit of the year. Status Overdue is
  // worked out on the page (not Done and the last day has passed). Fake auditor bodies and people.
  const S = (std: string, type: string, start: number, len: number, auditor: string, owner: string, status: string, repeat = "none", notes = ""): R =>
    ({ std, type, date: d(start), end_date: d(start + len - 1), auditor, owner, status, repeat, notes });
  const sched: R[] = [
    S("GMP", "Internal", -40, 1, "Internal audit team", "Ly Kanha (Production)", "Done", "6m", "Pre-audit walk-through, 3 minor findings closed"),
    S("BSCI", "Internal", -5, 1, "Internal audit team", "Chea Sreymom (HR)", "Planned", "6m", "Social pre-check before the customer audit"),
    S("BPAF", "3rd-party certification", 12, 1, "Auditor Firm 2", "Facility team", "Confirmed", "yearly", "Fire and electrical walk-through, all buildings"),
    S("ISO 9001", "Internal", 20, 2, "Internal audit team", "Ly Kanha (Production)", "Planned", "6m", ""),
    S("GMP", "3rd-party certification", 30, 2, "Auditor Firm 1", "Ly Kanha (Production)", "Confirmed", "yearly", "Customer-nominated certification body"),
    S("ILO", "2nd-party customer", 45, 2, "Auditor Firm 1", "Chea Sreymom (HR)", "Planned", "yearly", "Customer A social compliance audit"),
    S("ISO 9001", "Surveillance", 60, 2, "Auditor Firm 4", "Ly Kanha (Production)", "Planned", "yearly", ""),
    S("HIGG", "3rd-party certification", 75, 1, "Auditor Firm 1", "Facility team", "Planned", "yearly", "FEM verification"),
    S("BSCI", "2nd-party customer", 95, 2, "Auditor Firm 1", "Chea Sreymom (HR)", "Planned", "yearly", ""),
    S("GRS", "Re-certification", 120, 2, "Auditor Firm 5", "Planning team", "Planned", "yearly", ""),
    S("ISO 14001", "Surveillance", 130, 1, "Auditor Firm 4", "Facility team", "Planned", "yearly", ""),
    S("WRAP", "Internal", 140, 1, "Internal audit team", "Chea Sreymom (HR)", "Planned", "none", "Mock audit before re-certification"),
    S("WRAP", "Re-certification", 165, 2, "Auditor Firm 3", "Chea Sreymom (HR)", "Planned", "yearly", ""),
    S("ISO 45001", "Surveillance", 200, 1, "Auditor Firm 4", "Facility team", "Planned", "yearly", ""),
  ];
  return [{ kind: "audit_req", list: reqs }, { kind: "audit_doc", list: docs }, { kind: "audit_msg", list: msgs }, { kind: "audit_plan", list: plans }, { kind: "audit_sched", list: sched }];
}
