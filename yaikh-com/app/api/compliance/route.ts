/* /api/compliance — CSR › Compliance Module (demo copy of the Compliance V2 layout).
 *
 *   GET                      → { ok, today, items }   every record of every kind (≈150 rows; the page
 *                                                      computes the overview figures from them)
 *   POST { kind, ...fields } → { ok, item }           new record
 *   PATCH { id, ...fields }  → { ok, item }           edit a record
 *   DELETE ?id=              → { ok }                 remove a record
 *
 * PATCH { ops: [{ id, ...fields }] } → { ok, items }  several edits at once (Control Audit Document's AI evidence check)
 * POST { items: [{ kind, ...fields }] } → { ok, items }  several new records at once (Add Audit from a template, Import)
 * POST { action: "reset_audit_docs" } → { ok, items, backup }  Control Audit Document demo reset: copies every
 *                                       audit_* record to compliance_backups first, removes uploaded files, puts the seed back
 *
 * Kinds: audit_req · audit_doc · audit_msg · audit_plan (Control Audit Document: requirements, Document Library, messages,
 * audit name / date / auditor) · audit_sched (EVERY audit, one record each — standard, type, dates, auditor body, owner,
 * status, repeat, result, score; read by Audit Schedule, Audit Program, Control Audit Document and the CSR PA) ·
 * doc_version (an earlier file of a document: doc_id, version, file) · evidence_review (accepted / rejected, one per
 * requirement + document + version) ·
 * program (programme per standard: owner, how often; its last / next audit come from audit_sched) · finding (CAP, linked
 * to its audit by audit_id) · audit_merged (v6: an old Audit Schedule row folded into the audit_sched row named in
 * merged_into; kept, not shown) · certificate · legal (Legal
 * Register) · ministry (Ministry / Supplier) · inspection (H&S / Environment / Technical plans) · visit
 * (Factory Visit) · event (Compliance Calendar reminders).
 * Seeded on first read with simulated TEST FACTORY CO LTD records, dated relative to the seed day — generic
 * brand / auditor / provider names, fake people, certificate numbers stored masked (last 4 only).
 * Mongo collection `compliance_records` (new; no earlier data in it). Demo: open to everyone.
 */
import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";
import { getDb } from "@/lib/mongo";
import { auditDocSeed } from "./audit-docs-seed";
import { unifyAudits } from "./audit-unify";
import { addSchemes } from "./audit-schemes-seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const KINDS = ["program", "finding", "certificate", "legal", "ministry", "inspection", "visit", "event", "audit_req", "audit_doc", "audit_msg", "audit_plan", "audit_sched", "doc_version", "evidence_review"] as const;
const AUDIT_KINDS = ["audit_req", "audit_doc", "audit_msg", "audit_plan", "audit_sched", "program", "finding", "doc_version", "evidence_review"];
type Kind = (typeof KINDS)[number] | "audit" | "audit_merged"; // the last two: only read by the v6 merge
type Rec = Record<string, unknown> & { id: string; kind: Kind };

const SEED_VERSION = 7; // v7 (2026-12-23): document checklists for C-TPAT, OEKO-TEX, Higg FSLM and 6S (audit-schemes-seed.ts); v6 (2026-12-23): one set of audit records (audit-unify.ts); v5 (2026-12-23): audit_sched — the audit programme / schedule tab; v2 (2026-12-22): Control Audit Document — audit_req · audit_doc · audit_msg; v3: more GMP / BSCI documents; v4: audit_plan
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
/** Today in Phnom Penh (UTC+7). */
const todayPP = () => ymd(new Date(Date.now() + 7 * 3600_000));
const addDays = (s: string, n: number) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const mask = (v: unknown) => { const s = String(v ?? "").replace(/\s+/g, ""); return s ? "••••" + s.slice(-4) : ""; };

function seed(t: string): Rec[] {
  const d = (n: number) => addDays(t, n);
  const out: Rec[] = [];
  const add = (kind: Kind, list: Record<string, unknown>[]) => list.forEach((x, i) => out.push({ id: `${kind}-s${i + 1}`, kind, ...x }));

  add("audit", [
    { title: "Brand A social audit", scheme: "amfori BSCI", brand: "Brand A", auditor: "Auditor Firm 1", type: "Semi-announced", date: d(-300), building: "All", status: "Completed", result: "Pass" },
    { title: "Brand B security audit", scheme: "C-TPAT", brand: "Brand B", auditor: "Auditor Firm 2", type: "Announced", date: d(-240), building: "All", status: "Completed", result: "Pass" },
    { title: "WRAP certification renewal", scheme: "WRAP", brand: "—", auditor: "Auditor Firm 3", type: "Announced", date: d(-200), building: "All", status: "Completed", result: "Conditional" },
    { title: "Brand C environment module", scheme: "Higg FEM", brand: "Brand C", auditor: "Auditor Firm 1", type: "Announced", date: d(-150), building: "Building B", status: "Completed", result: "Pass" },
    { title: "ISO 14001 surveillance", scheme: "ISO 14001", brand: "—", auditor: "Auditor Firm 4", type: "Announced", date: d(-120), building: "All", status: "Completed", result: "Pass" },
    { title: "Brand D chemical audit", scheme: "OEKO-TEX", brand: "Brand D", auditor: "Auditor Firm 5", type: "Announced", date: d(-90), building: "Building C", status: "Completed", result: "Pass" },
    { title: "Brand A follow-up audit", scheme: "amfori BSCI", brand: "Brand A", auditor: "Auditor Firm 1", type: "Unannounced", date: d(-60), building: "Building A", status: "Completed", result: "Fail" },
    { title: "Brand E social audit", scheme: "WRAP", brand: "Brand E", auditor: "Auditor Firm 3", type: "Semi-announced", date: d(-30), building: "All", status: "Completed", result: "Pass" },
    { title: "Brand B security audit", scheme: "C-TPAT", brand: "Brand B", auditor: "Auditor Firm 2", type: "Announced", date: d(31), building: "All", status: "Confirmed", result: "" },
    { title: "Brand C environment module", scheme: "Higg FEM", brand: "Brand C", auditor: "Auditor Firm 1", type: "Announced", date: d(75), building: "Building B", status: "Planned", result: "" },
    { title: "Brand A social audit", scheme: "amfori BSCI", brand: "Brand A", auditor: "Auditor Firm 1", type: "Semi-announced", date: d(95), building: "All", status: "Planned", result: "" },
    { title: "ISO 14001 surveillance", scheme: "ISO 14001", brand: "—", auditor: "Auditor Firm 4", type: "Announced", date: d(130), building: "All", status: "Planned", result: "" },
    { title: "WRAP certification renewal", scheme: "WRAP", brand: "—", auditor: "Auditor Firm 3", type: "Announced", date: d(165), building: "All", status: "Planned", result: "" },
    { title: "Brand D chemical audit", scheme: "OEKO-TEX", brand: "Brand D", auditor: "Auditor Firm 5", type: "Announced", date: d(210), building: "Building C", status: "Planned", result: "" },
    { title: "Brand E social audit", scheme: "WRAP", brand: "Brand E", auditor: "Auditor Firm 3", type: "Unannounced", date: d(300), building: "All", status: "Planned", result: "" },
  ]);

  add("program", [
    { name: "amfori BSCI social programme", scheme: "amfori BSCI", owner: "Chea Sreymom (HR)", frequency: 12, last_audit: d(-60), next_audit: d(95), score: "B" },
    { name: "C-TPAT supply-chain security", scheme: "C-TPAT", owner: "Lim Sreypov (Factory)", frequency: 12, last_audit: d(-240), next_audit: d(31), score: "Pass" },
    { name: "WRAP certification", scheme: "WRAP", owner: "Keo Kanha (GM office)", frequency: 12, last_audit: d(-200), next_audit: d(165), score: "Silver" },
    { name: "Higg FEM environment", scheme: "Higg FEM", owner: "Sok Dara (Facility)", frequency: 12, last_audit: d(-150), next_audit: d(75), score: "68%" },
    { name: "ISO 14001 environment system", scheme: "ISO 14001", owner: "Sok Dara (Facility)", frequency: 6, last_audit: d(-120), next_audit: d(130), score: "Pass" },
    { name: "OEKO-TEX / MRSL chemicals", scheme: "OEKO-TEX", owner: "Ros Sophea (Chemical store)", frequency: 12, last_audit: d(-90), next_audit: d(210), score: "Pass" },
    { name: "Fire & building safety programme", scheme: "Internal", owner: "Touch Thida (Safety)", frequency: 3, last_audit: d(-110), next_audit: d(-20), score: "82%" },
    { name: "Higg FSLM social", scheme: "Higg FSLM", owner: "Chea Sreymom (HR)", frequency: 12, last_audit: d(-400), next_audit: d(-35), score: "74%" },
    { name: "Internal 6S & housekeeping", scheme: "Internal", owner: "Ly Kanha (Production)", frequency: 1, last_audit: d(-45), next_audit: d(-14), score: "88%" },
  ]);

  add("finding", [
    { program: "amfori BSCI social programme", ref: "CAP-01", finding: "Overtime above 2 h a day on Line 4 in one week", severity: "Major", owner: "Ly Kanha (Production)", due: d(-5), status: "In progress", evidence: "OT approval sheets being collected" },
    { program: "amfori BSCI social programme", ref: "CAP-02", finding: "Two fire exits partly blocked by cartons in Building A", severity: "Zero tolerance", owner: "Touch Thida (Safety)", due: d(-40), status: "Closed", evidence: "Photos after clearing; daily exit check added" },
    { program: "amfori BSCI social programme", ref: "CAP-03", finding: "First-aid box missing items in the cutting room", severity: "Minor", owner: "Touch Thida (Safety)", due: d(-20), status: "Closed", evidence: "Refill record signed" },
    { program: "WRAP certification", ref: "CAP-04", finding: "Grievance box key held by a supervisor", severity: "Major", owner: "Chea Sreymom (HR)", due: d(-60), status: "Closed", evidence: "Key moved to the union representative" },
    { program: "Higg FEM environment", ref: "CAP-05", finding: "Wastewater test report older than 6 months", severity: "Minor", owner: "Sok Dara (Facility)", due: d(-3), status: "Awaiting verification", evidence: "New lab report uploaded" },
    { program: "OEKO-TEX / MRSL chemicals", ref: "CAP-06", finding: "Two chemicals without a Khmer safety data sheet", severity: "Minor", owner: "Ros Sophea (Chemical store)", due: d(12), status: "Open", evidence: "" },
    { program: "Fire & building safety programme", ref: "CAP-07", finding: "Emergency light not working near Line 6", severity: "Major", owner: "Sok Dara (Facility)", due: d(-8), status: "Open", evidence: "" },
    { program: "Higg FSLM social", ref: "CAP-08", finding: "Training records missing for 6 new workers", severity: "Minor", owner: "Chea Sreymom (HR)", due: d(20), status: "In progress", evidence: "Induction sign-off sheets in progress" },
    { program: "C-TPAT supply-chain security", ref: "CAP-09", finding: "Container seal log not signed on 3 days", severity: "Minor", owner: "Lim Sreypov (Factory)", due: d(-90), status: "Closed", evidence: "Log re-trained; supervisor signs daily" },
  ]);

  add("certificate", [
    { name: "MOC company registration", issuer: "Ministry of Commerce", number: mask("00012345"), issued: d(-1400), expires: "", owner: "Keo Kanha (GM office)", building: "All" },
    { name: "GDT patent tax certificate", issuer: "General Department of Taxation", number: mask("PT-2026-88217"), issued: d(-355), expires: d(10), owner: "Pich Dalin (Accounting)", building: "All" },
    { name: "VAT registration certificate", issuer: "General Department of Taxation", number: mask("VAT-K001-907713"), issued: d(-1300), expires: "", owner: "Pich Dalin (Accounting)", building: "All" },
    { name: "Factory opening permit", issuer: "Ministry of Labour and Vocational Training", number: mask("MLVT-4471"), issued: d(-1200), expires: "", owner: "Chea Sreymom (HR)", building: "All" },
    { name: "Internal work rules approval", issuer: "Ministry of Labour and Vocational Training", number: mask("IR-2025-3310"), issued: d(-500), expires: "", owner: "Chea Sreymom (HR)", building: "All" },
    { name: "Fire safety certificate — Building A", issuer: "Fire Police Department", number: mask("FS-A-7702"), issued: d(-380), expires: d(-15), owner: "Touch Thida (Safety)", building: "Building A" },
    { name: "Fire safety certificate — Building B", issuer: "Fire Police Department", number: mask("FS-B-7703"), issued: d(-300), expires: d(65), owner: "Touch Thida (Safety)", building: "Building B" },
    { name: "Fire safety certificate — Building C", issuer: "Fire Police Department", number: mask("FS-C-7704"), issued: d(-200), expires: d(165), owner: "Touch Thida (Safety)", building: "Building C" },
    { name: "Environmental compliance certificate", issuer: "Ministry of Environment", number: mask("MOE-EC-5521"), issued: d(-420), expires: d(310), owner: "Sok Dara (Facility)", building: "All" },
    { name: "Wastewater discharge permit", issuer: "Ministry of Environment", number: mask("MOE-WW-1190"), issued: d(-330), expires: d(35), owner: "Sok Dara (Facility)", building: "All" },
    { name: "Boiler / pressure vessel certificate", issuer: "Ministry of Industry, Science, Technology & Innovation", number: mask("MISTI-BV-0081"), issued: d(-300), expires: d(80), owner: "Sok Dara (Facility)", building: "Building C" },
    { name: "Generator operation permit", issuer: "Electricité du Cambodge", number: mask("EDC-GEN-2219"), issued: d(-200), expires: d(530), owner: "Sok Dara (Facility)", building: "All" },
    { name: "Lift / hoist safety inspection", issuer: "Ministry of Labour and Vocational Training", number: mask("LIFT-0937"), issued: d(-330), expires: d(40), owner: "Sok Dara (Facility)", building: "Building B" },
    { name: "Factory registration (industry)", issuer: "Ministry of Industry, Science, Technology & Innovation", number: mask("MISTI-FR-6608"), issued: d(-900), expires: d(900), owner: "Keo Kanha (GM office)", building: "All" },
    { name: "NSSF employer registration", issuer: "National Social Security Fund", number: mask("NSSF-ER-44821"), issued: d(-1300), expires: "", owner: "Chea Sreymom (HR)", building: "All" },
    { name: "Export licence (Certificate of Origin user)", issuer: "Ministry of Commerce", number: mask("CO-U-3317"), issued: d(-250), expires: d(115), owner: "Lim Sreypov (Factory)", building: "All" },
    { name: "Canteen hygiene certificate", issuer: "Ministry of Health", number: mask("MOH-CH-0442"), issued: d(-160), expires: d(205), owner: "Touch Thida (Safety)", building: "Building A" },
    { name: "Drinking water test report", issuer: "Laboratory 1", number: mask("LAB-DW-2026-11"), issued: d(-80), expires: d(100), owner: "Sok Dara (Facility)", building: "All" },
    { name: "WRAP certificate", issuer: "WRAP", number: mask("WRAP-K-55120"), issued: d(-200), expires: d(165), owner: "Keo Kanha (GM office)", building: "All" },
    { name: "OEKO-TEX STeP certificate", issuer: "OEKO-TEX", number: mask("STEP-2026-7781"), issued: d(-90), expires: d(275), owner: "Ros Sophea (Chemical store)", building: "Building C" },
  ]);

  add("legal", [
    { requirement: "Minimum wage paid to all garment workers", law: "Labour Law & Prakas on minimum wage 2027", area: "Labour", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-30), gap: "", owner: "Chea Sreymom (HR)" },
    { requirement: "Overtime ≤ 2 hours a day, voluntary, paid +50% / +100%", law: "Labour Law art. 139", area: "Labour", applicability: "Applicable", evaluation: "Gap", last_evaluated: d(-30), gap: "One week above 2 h on Line 4 (CAP-01)", owner: "Ly Kanha (Production)" },
    { requirement: "Seniority indemnity paid twice a year", law: "Prakas 443 on seniority", area: "Labour", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-170), gap: "", owner: "Chea Sreymom (HR)" },
    { requirement: "Maternity leave 90 days, half pay", law: "Labour Law art. 182–183", area: "Labour", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-60), gap: "", owner: "Chea Sreymom (HR)" },
    { requirement: "NSSF occupational risk and health contributions", law: "Law on Social Security Schemes", area: "NSSF", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-20), gap: "", owner: "Pich Dalin (Accounting)" },
    { requirement: "NSSF pension contributions (employee + employer)", law: "Sub-decree on pension scheme", area: "NSSF", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-20), gap: "", owner: "Pich Dalin (Accounting)" },
    { requirement: "Fire extinguishers, alarms and drills twice a year", law: "Law on Fire Prevention & Fighting", area: "Fire safety", applicability: "Applicable", evaluation: "Gap", last_evaluated: d(-15), gap: "Building A certificate expired; renewal filed", owner: "Touch Thida (Safety)" },
    { requirement: "Emergency exits and lighting kept clear and working", law: "Prakas on workplace safety", area: "Fire safety", applicability: "Applicable", evaluation: "Gap", last_evaluated: d(-8), gap: "Emergency light near Line 6 (CAP-07)", owner: "Sok Dara (Facility)" },
    { requirement: "Wastewater within discharge limits, tested every 6 months", law: "Sub-decree on water pollution control", area: "Environment", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-40), gap: "", owner: "Sok Dara (Facility)" },
    { requirement: "Solid & hazardous waste via licensed collector", law: "Sub-decree on solid waste management", area: "Environment", applicability: "Applicable", evaluation: "Not evaluated", last_evaluated: "", gap: "", owner: "Sok Dara (Facility)" },
    { requirement: "Infirmary and nurse on site (> 200 workers)", law: "Prakas on infirmaries", area: "Health", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-90), gap: "", owner: "Touch Thida (Safety)" },
    { requirement: "Breastfeeding room and day-care arrangement", law: "Labour Law art. 186", area: "Health", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-90), gap: "", owner: "Chea Sreymom (HR)" },
    { requirement: "Monthly tax on salary withheld and filed", law: "Law on Taxation", area: "Tax", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-21), gap: "", owner: "Pich Dalin (Accounting)" },
    { requirement: "Boiler operator licensed", law: "Prakas on boilers & pressure vessels", area: "Technical", applicability: "Applicable", evaluation: "Not evaluated", last_evaluated: "", gap: "", owner: "Sok Dara (Facility)" },
    { requirement: "Child labour: no worker under 15, young workers registered", law: "Labour Law art. 177", area: "Labour", applicability: "Applicable", evaluation: "Compliant", last_evaluated: d(-30), gap: "", owner: "Chea Sreymom (HR)" },
  ]);

  add("ministry", [
    { name: "Ministry of Labour and Vocational Training", type: "Ministry", role: "Labour inspection, factory permits", contact: "Labour inspector (Mr. Sok)", phone: "+855 23 000 101", email: "inspector.demo@example.com", services: "Inspections, internal rules, OT permits" },
    { name: "Ministry of Commerce", type: "Ministry", role: "Company registration, export", contact: "Registration desk", phone: "+855 23 000 102", email: "moc.demo@example.com", services: "MOC registration, CO" },
    { name: "General Department of Taxation", type: "Ministry", role: "Tax registration and filing", contact: "Tax officer (Ms. Chan)", phone: "+855 23 000 103", email: "gdt.demo@example.com", services: "Patent, VAT, ToS" },
    { name: "Ministry of Environment", type: "Ministry", role: "Environmental permits", contact: "Provincial environment office", phone: "+855 23 000 104", email: "moe.demo@example.com", services: "EC certificate, wastewater permit" },
    { name: "Ministry of Industry, Science, Technology & Innovation", type: "Ministry", role: "Factory and boiler registration", contact: "Industry officer", phone: "+855 23 000 105", email: "misti.demo@example.com", services: "Factory registration, boiler certificate" },
    { name: "Ministry of Health", type: "Ministry", role: "Canteen and infirmary", contact: "Provincial health department", phone: "+855 23 000 106", email: "moh.demo@example.com", services: "Hygiene certificates" },
    { name: "Fire Police Department", type: "Authority", role: "Fire safety certificates and drills", contact: "Fire officer (Mr. Rith)", phone: "+855 23 000 107", email: "fire.demo@example.com", services: "Fire certificate, drill witness" },
    { name: "National Social Security Fund", type: "Authority", role: "NSSF registration and contributions", contact: "NSSF branch office", phone: "+855 23 000 108", email: "nssf.demo@example.com", services: "Contributions, accident claims" },
    { name: "Electricité du Cambodge", type: "Authority", role: "Power supply, generator permit", contact: "Customer service", phone: "+855 23 000 109", email: "edc.demo@example.com", services: "Generator permit" },
    { name: "Laboratory 1", type: "Laboratory", role: "Water and wastewater testing", contact: "Lab coordinator", phone: "+855 12 000 201", email: "lab1.demo@example.com", services: "Drinking water, wastewater tests" },
    { name: "Laboratory 2", type: "Laboratory", role: "Air and noise monitoring", contact: "Lab coordinator", phone: "+855 12 000 202", email: "lab2.demo@example.com", services: "Noise, dust, lux surveys" },
    { name: "Waste Collector 1", type: "Service provider", role: "Licensed solid & hazardous waste collection", contact: "Operations manager", phone: "+855 12 000 203", email: "waste.demo@example.com", services: "Weekly pick-up, manifests" },
    { name: "Fire Equipment Supplier 1", type: "Service provider", role: "Extinguisher refill and alarm service", contact: "Service engineer", phone: "+855 12 000 204", email: "firesvc.demo@example.com", services: "Refill, alarm maintenance" },
    { name: "Lift Service Company 1", type: "Service provider", role: "Lift and hoist maintenance", contact: "Service engineer", phone: "+855 12 000 205", email: "lift.demo@example.com", services: "Monthly lift service" },
    { name: "Boiler Service Company 1", type: "Service provider", role: "Boiler inspection and repair", contact: "Boiler engineer", phone: "+855 12 000 206", email: "boiler.demo@example.com", services: "Annual boiler test" },
    { name: "Pest Control Company 1", type: "Service provider", role: "Pest control", contact: "Technician", phone: "+855 12 000 207", email: "pest.demo@example.com", services: "Monthly treatment" },
    { name: "Clinic 1", type: "Service provider", role: "Referral clinic for workplace accidents", contact: "Duty doctor", phone: "+855 12 000 208", email: "clinic.demo@example.com", services: "Emergency care, health checks" },
  ]);

  const insp = (name: string, category: string, area: string, frequency: string, lastOff: number, step: number, result: string, failed: number, inspector: string, checklist: string[]) =>
    ({ name, category, area, frequency, last: d(lastOff), next: d(lastOff + step), result, failed_items: failed, inspector, checklist });
  add("inspection", [
    insp("Fire extinguishers (all buildings)", "Health & Safety", "All", "Monthly", -12, 30, "Pass", 0, "Touch Thida", ["Pressure gauge in green", "Seal and pin in place", "Hung and visible", "Label and date valid"]),
    insp("Fire alarm and emergency lights", "Health & Safety", "All", "Monthly", -8, 30, "Fail", 1, "Touch Thida", ["Alarm sounds in every zone", "Emergency lights on battery", "Exit signs lit"]),
    insp("First-aid boxes", "Health & Safety", "All", "Monthly", -5, 30, "Pass", 0, "Touch Thida", ["All items present", "No expired items", "Refill log signed"]),
    insp("Emergency exits and evacuation routes", "Health & Safety", "Building A", "Weekly", -3, 7, "Pass", 0, "Touch Thida", ["Exits unlocked", "Routes clear", "Floor markings visible"]),
    insp("Needle and sharp tools control", "Health & Safety", "Building A", "Weekly", -4, 7, "Pass", 0, "Ly Kanha", ["Broken needle log complete", "Scissors tied", "Metal detector tested"]),
    insp("Chemical storage room", "Environment", "Building C", "Monthly", -18, 30, "Pass", 0, "Ros Sophea", ["SDS in Khmer for each chemical", "Secondary containment", "Labels and PPE"]),
    insp("Wastewater treatment and discharge", "Environment", "All", "Monthly", -25, 30, "Pass", 0, "Sok Dara", ["pH within range", "Sludge removed", "Flow meter reading logged"]),
    insp("Waste segregation area", "Environment", "All", "Weekly", -9, 7, "Pass", 0, "Sok Dara", ["Bins labelled", "Hazardous waste separate", "Collector manifest filed"]),
    insp("Air and noise survey", "Environment", "Building B", "Quarterly", -70, 90, "Pass", 0, "Sok Dara", ["Dust level", "Noise in sewing hall", "Lux at workstations"]),
    insp("Electrical panels and switch boards", "Technical", "All", "Monthly", -20, 30, "Pass", 0, "Sok Dara", ["Panels closed and labelled", "No hot spots (thermal check)", "Earthing intact"]),
    insp("Boiler and pressure vessels", "Technical", "Building C", "Monthly", -40, 30, "Fail", 2, "Sok Dara", ["Safety valve test", "Water level gauge", "Operator log signed", "Insulation intact"]),
    insp("Air compressors", "Technical", "Building B", "Monthly", -15, 30, "Pass", 0, "Sok Dara", ["Pressure relief valve", "Drain water", "Belt guard in place"]),
    insp("Generator", "Technical", "All", "Monthly", -10, 30, "Pass", 0, "Sok Dara", ["Weekly run test log", "Fuel level", "Battery"]),
    insp("Lift and goods hoist", "Technical", "Building B", "Monthly", -33, 30, "Pass", 0, "Sok Dara", ["Door interlock", "Emergency stop", "Load sign"]),
  ]);

  add("visit", [
    { visitor_org: "Brand A", type: "Buyer", purpose: "Production review and QA visit", host: "Lim Sreypov (Factory)", date: d(-45), status: "Done", report: "Uploaded" },
    { visitor_org: "Ministry of Labour and Vocational Training", type: "Government", purpose: "Routine labour inspection", host: "Chea Sreymom (HR)", date: d(-28), status: "Done", report: "Uploaded" },
    { visitor_org: "Auditor Firm 3", type: "Auditor", purpose: "WRAP pre-assessment", host: "Keo Kanha (GM office)", date: d(-18), status: "Done", report: "Missing" },
    { visitor_org: "Fire Police Department", type: "Government", purpose: "Fire drill witness — Building A", host: "Touch Thida (Safety)", date: d(-10), status: "Done", report: "Uploaded" },
    { visitor_org: "Brand C", type: "Buyer", purpose: "Environment programme follow-up", host: "Sok Dara (Facility)", date: d(-4), status: "Done", report: "Not needed" },
    { visitor_org: "Brand B", type: "Buyer", purpose: "Security walk-through before C-TPAT audit", host: "Lim Sreypov (Factory)", date: d(9), status: "Upcoming", report: "Not needed" },
    { visitor_org: "Ministry of Environment", type: "Government", purpose: "Wastewater permit renewal visit", host: "Sok Dara (Facility)", date: d(24), status: "Upcoming", report: "Not needed" },
    { visitor_org: "Brand E", type: "Buyer", purpose: "New season onboarding visit", host: "Keo Kanha (GM office)", date: d(40), status: "Upcoming", report: "Not needed" },
  ]);

  for (const g of auditDocSeed(d)) add(g.kind as Kind, g.list);

  add("event", [
    { title: "Fire drill — all buildings", date: d(14), category: "Drill", note: "Twice a year; Fire Police to witness" },
    { title: "Seniority indemnity payment", date: d(10), category: "Labour", note: "Paid with December final settlement" },
    { title: "Wastewater lab sampling", date: d(30), category: "Environment", note: "Laboratory 1 collects samples" },
  ]);
  return out;
}

async function col() {
  return (await getDb()).collection<Rec & { createdAt?: Date; updatedAt?: Date }>("compliance_records");
}

/** The seed as the pages use it: the older audit rows and programme dates already folded into one set of audits. */
function seedRows(t: string): Rec[] {
  const base = seed(t);
  const { changed } = unifyAudits(base);
  const by = new Map(base.map((r) => [r.id, r]));
  for (const r of changed as Rec[]) by.set(r.id, r);
  const rows = [...by.values()].filter((r) => r.kind !== "audit_merged" && r.kind !== "audit");
  return [...rows, ...(addSchemes(rows, (n) => addDays(t, n)) as Rec[])];
}

type Meta = { _id: string; v: number; at: string; lock?: number; counts?: unknown };

/** v5 → v6 on stored records: full copy to compliance_backups, then the merge. Nothing is deleted; running it again changes nothing. */
async function mergeStoredAudits(c: Awaited<ReturnType<typeof col>>) {
  const db = await getDb();
  const cur = (await c.find({}, { projection: { _id: 0 } }).toArray()) as unknown as Rec[];
  const { changed, counts } = unifyAudits(cur);
  await db.collection("compliance_backups").insertOne({ at: new Date(), reason: "Before v6: one set of audit records", counts, items: cur });
  const now = new Date();
  const ops = (changed as Rec[]).map(({ createdAt, updatedAt, ...r }) => ({ updateOne: { filter: { id: r.id }, update: { $set: { ...r, updatedAt: now }, $setOnInsert: { createdAt: now } }, upsert: true } }));
  if (ops.length) await c.bulkWrite(ops as never, { ordered: false });
  return counts;
}

/** v6 → v7: full copy to compliance_backups, then the four checklists are added. No stored record is changed. */
async function addStoredSchemes(c: Awaited<ReturnType<typeof col>>, t: string) {
  const cur = (await c.find({}, { projection: { _id: 0 } }).toArray()) as unknown as Rec[];
  const add = addSchemes(cur, (n) => addDays(t, n)) as Rec[];
  await (await getDb()).collection("compliance_backups").insertOne({ at: new Date(), reason: "Before v7: checklists for C-TPAT, OEKO-TEX, Higg FSLM and 6S", counts: { before: cur.length, added: add.length }, items: cur });
  const now = new Date();
  if (add.length) await c.bulkWrite(add.map((r) => ({ updateOne: { filter: { id: r.id }, update: { $setOnInsert: { ...r, createdAt: now, updatedAt: now } }, upsert: true } })) as never, { ordered: false });
  return { before: cur.length, added: add.length };
}

/** First read: insert the seed (each record only if its id is not there yet) — a re-seed never overwrites edits. */
async function ensureSeeded(c: Awaited<ReturnType<typeof col>>) {
  const meta = (await getDb()).collection<Meta>("compliance_meta");
  const m = await meta.findOne({ _id: "seed" });
  if (m && m.v >= SEED_VERSION) return;
  const t = todayPP();
  if (m && (m.v === 5 || m.v === 6)) {
    // one request does the merge; the others wait for it (a lock older than a minute is a crashed run and is taken over)
    const got = await meta.findOneAndUpdate({ _id: "seed", v: m.v, $or: [{ lock: { $exists: false } }, { lock: { $lt: Date.now() - 60_000 } }] }, { $set: { lock: Date.now() } });
    if (got) {
      const merged = m.v === 5 ? await mergeStoredAudits(c) : m.counts;
      const counts = { merged, schemes: await addStoredSchemes(c, t) };
      await meta.updateOne({ _id: "seed" }, { $set: { v: SEED_VERSION, at: t, counts }, $unset: { lock: "" } });
      return;
    }
    for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 300)); if (((await meta.findOne({ _id: "seed" }))?.v || 0) >= SEED_VERSION) return; }
    return;
  }
  const now = new Date();
  const ops = seedRows(t).map((r) => ({ updateOne: { filter: { id: r.id }, update: { $setOnInsert: { ...r, createdAt: now, updatedAt: now } }, upsert: true } }));
  if (ops.length) await c.bulkWrite(ops as never, { ordered: false });
  await c.createIndex({ id: 1 }, { unique: true });
  await meta.updateOne({ _id: "seed" }, { $set: { v: SEED_VERSION, at: t } }, { upsert: true });
}

const NUM_KEYS = new Set(["frequency", "failed_items", "size"]);
/** Clean the editable fields of a body: short strings, small numbers, string lists; never id / kind / _id / $keys. */
function clean(b: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(b)) {
    if (["id", "kind", "_id", "createdAt", "updatedAt"].includes(k) || k.startsWith("$") || k.includes(".") || k.length > 40) continue;
    if (NUM_KEYS.has(k)) { const n = Number(v); out[k] = Number.isFinite(n) ? Math.max(0, Math.min(k === "size" ? 20 * 1024 * 1024 : 9999, Math.round(n))) : 0; continue; }
    if (Array.isArray(v)) { out[k] = v.filter((x) => typeof x === "string").map((x) => (x as string).trim().slice(0, 160)).filter(Boolean).slice(0, 30); continue; }
    if (typeof v === "string") out[k] = v.trim().slice(0, 400);
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
  }
  // a document only points to a file stored here, and its dates are real dates (or empty)
  if (typeof out.url === "string" && !/^\/api\/compliance\/file\?id=[0-9a-f]{24}$/.test(out.url)) out.url = "";
  for (const k of ["doc_date", "expires", "uploaded_at"]) if (typeof out[k] === "string" && out[k] && (!/^\d{4}-\d{2}-\d{2}$/.test(out[k] as string) || Number.isNaN(Date.parse(out[k] as string)))) out[k] = "";
  if (typeof out.number === "string" && out.number && !String(out.number).startsWith("••••")) out.number = mask(out.number);
  return out;
}

const fail = (err: unknown) => NextResponse.json({ ok: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
const bad = (error: string) => NextResponse.json({ ok: false, error }, { status: 400 });

export async function GET() {
  try {
    const c = await col();
    await ensureSeeded(c);
    const items = await c.find({ kind: { $ne: "audit_merged" } }, { projection: { _id: 0, createdAt: 0 } }).toArray();
    return NextResponse.json({ ok: true, today: todayPP(), items });
  } catch (err) { return fail(err); }
}

/** Control Audit Document demo reset: back up every audit_* record, drop uploaded files, put the seed back. */
async function resetAuditDocs(c: Awaited<ReturnType<typeof col>>) {
  const db = await getDb();
  const cur = await c.find({ kind: { $in: AUDIT_KINDS as never } }, { projection: { _id: 0 } }).toArray();
  const backups = db.collection<{ at: Date; reason: string; items: unknown[] }>("compliance_backups");
  const bk = await backups.insertOne({ at: new Date(), reason: "Reset demo data (Control Audit Document)", items: cur });
  // keep the last 10 resets; the copy made before the v6 merge is never pruned
  const old = await backups.find({ reason: /^Reset/ }, { projection: { _id: 1 } }).sort({ at: -1 }).skip(10).toArray();
  if (old.length) await backups.deleteMany({ _id: { $in: old.map((x) => x._id) } });
  const bucket = new GridFSBucket(db, { bucketName: "compliance_docs" });
  for (const d of cur) {
    const fid = String((d as Record<string, unknown>).file_id || "");
    if (fid && ObjectId.isValid(fid)) await bucket.delete(new ObjectId(fid)).catch(() => {});
  }
  await c.deleteMany({ kind: { $in: AUDIT_KINDS as never } });
  const now = new Date();
  const fresh = seedRows(todayPP()).filter((r) => AUDIT_KINDS.includes(String(r.kind)));
  if (fresh.length) await c.insertMany(fresh.map((r) => ({ ...r, createdAt: now, updatedAt: now })) as never);
  return { backup: String(bk.insertedId), restored: fresh.length, removed: cur.length };
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  if (b.action === "reset_audit_docs") {
    try {
      const c = await col();
      const r = await resetAuditDocs(c);
      const items = await c.find({ kind: { $ne: "audit_merged" } }, { projection: { _id: 0, createdAt: 0 } }).toArray();
      return NextResponse.json({ ok: true, ...r, items });
    } catch (err) { return fail(err); }
  }
  if (Array.isArray(b.items)) {
    const list = (b.items as Record<string, unknown>[]).filter((x) => x && (KINDS as readonly string[]).includes(String(x.kind))).slice(0, 200);
    if (!list.length) return bad("Bad request.");
    try {
      const c = await col();
      const now = new Date();
      const base = now.getTime().toString(36);
      const items = list.map((x, i) => ({ ...clean(x), id: `${x.kind}-${base}${i.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, kind: String(x.kind) as Kind }) as Rec);
      await c.insertMany(items.map((x) => ({ ...x, createdAt: now, updatedAt: now })) as never);
      return NextResponse.json({ ok: true, items: items.map((x) => ({ ...x, updatedAt: now })) });
    } catch (err) { return fail(err); }
  }
  const kind = String(b.kind || "") as Kind;
  if (!(KINDS as readonly string[]).includes(kind)) return bad("Unknown record type.");
  try {
    const c = await col();
    const now = new Date();
    const id = `${kind}-${now.getTime().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
    const item = { ...clean(b), id, kind } as Rec;
    await c.insertOne({ ...item, createdAt: now, updatedAt: now });
    return NextResponse.json({ ok: true, item: { ...item, updatedAt: now } });
  } catch (err) { return fail(err); }
}

export async function PATCH(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Bad request."); }
  if (Array.isArray(b.ops)) {
    const ops = (b.ops as Record<string, unknown>[]).filter((o) => o && typeof o.id === "string").slice(0, 200);
    if (!ops.length) return bad("Bad request.");
    try {
      const c = await col();
      const now = new Date();
      await c.bulkWrite(ops.map((o) => ({ updateOne: { filter: { id: String(o.id).slice(0, 60) }, update: { $set: { ...clean(o), updatedAt: now } } } })) as never, { ordered: false });
      const items = await c.find({ id: { $in: ops.map((o) => String(o.id).slice(0, 60)) } }, { projection: { _id: 0, createdAt: 0 } }).toArray();
      return NextResponse.json({ ok: true, items });
    } catch (err) { return fail(err); }
  }
  const id = typeof b.id === "string" ? b.id.slice(0, 60) : "";
  if (!id) return bad("Bad request.");
  try {
    const c = await col();
    const now = new Date();
    const r = await c.findOneAndUpdate({ id }, { $set: { ...clean(b), updatedAt: now } }, { returnDocument: "after", projection: { _id: 0, createdAt: 0 } });
    if (!r) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
    return NextResponse.json({ ok: true, item: r });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: Request) {
  const id = (new URL(req.url).searchParams.get("id") || "").slice(0, 60);
  if (!id) return bad("Bad request.");
  try {
    const r = await (await col()).deleteOne({ id });
    return NextResponse.json({ ok: r.deletedCount === 1 });
  } catch (err) { return fail(err); }
}
