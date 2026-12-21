import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, User } from "lucide-react";
import { FABRIC_INSPECTION_ROLES, roleKey, activityMatchesRole } from "./sop-role-model";
import { SopLanguageProvider, SopLanguageFlags, useSopLanguage } from "./sop-languages";
import FabricInspectionJobCard from "./FabricInspectionJobCard";
import { buildWorkingAxis, factoryToday } from "./sop-working-time";
import QmsOrganization, { QMS_AREAS } from "../hr/QmsOrganization";
import { YQMS_CARDS } from "../data/yqmsCards";

/* SOP — Standard Operating Procedures (Management Dashboard → SOP).
 * LEFT: the main processes, in Gamini's order.
 * RIGHT:
 *  - Order → Ship: a day timeline (DAY 0 = the brand's order package
 *    arrives). Each activity box sits on its days in its department row and
 *    says who does it — [Yai] when the system / a PA does it, a person icon +
 *    role when a human does — and arrows are the hand-offs between
 *    departments. The thin strip under a box is its real duration.
 *  - HR / Admin / CSR / Accounting / YTM Shop: no real timeline — a cycle.
 * Click any box → every role and its responsibility, inputs → outputs, the
 * Yai screen, what it comes from and what it hands to.
 * Texts follow Gamini's dictation in the PA knowledge (sim/view kb process,
 * 2026-10-05/06). Department entries open the order timeline with their own
 * row in focus. */

const DEPTS = {
  dp:     { label: "4DP · Planning",      color: "#f472b6" },
  sales:  { label: "Sales · Merch",       color: "#38bdf8" },
  ypi:    { label: "YPI · Tech & samples", color: "#60a5fa" },
  mrp:    { label: "MRP",                 color: "#fbbf24" },
  fc:     { label: "FC · Warehouse",      color: "#a78bfa" },
  ce:     { label: "CE · IE",             color: "#22d3ee" },
  prod:   { label: "Production",          color: "#fb923c" },
  cut:    { label: "Cutting",             color: "#fdba74" },
  sew:    { label: "Sewing",              color: "#fb923c" },
  wash:   { label: "Washing",             color: "#67e8f9" },
  fin:    { label: "Finishing & packing", color: "#f59e0b" },
  qa:     { label: "QA · QMS",            color: "#fb7185" },
  ytm:    { label: "YTM · Maintenance",   color: "#facc15" },
  ship:   { label: "Shipping & E-government",            color: "#2dd4bf" },
  acct:   { label: "Accounting & Billing",          color: "#a3e635" },
  hr:     { label: "HR",                  color: "#34d399" },
  head:   { label: "Dept Head",           color: "#94a3b8" },
  sys:    { label: "Yai (auto)",          color: "#10b981" },
  worker: { label: "Worker · Phone",      color: "#e879f9" },
  admin:  { label: "Admin",               color: "#cbd5e1" },
  csr:    { label: "CSR",                 color: "#4ade80" },
  buyer:  { label: "Brand · Supplier",    color: "#f9a8d4" },
};

const R = (role, dept, does) => ({ role, dept, does });
const Y = (actor, does) => ({ auto: true, actor, does });   // done by Yai / a PA
const H = (actor, does) => ({ auto: false, actor, does });  // done by a person

// Role responsibilities are shared by the overview and detailed Sewing gates.
const SEWING_AUTHORITY = "Workflow guidance: Sewing Quality Leaders are quality roles, distinct from production line leaders. Confirm delegated release scope with the Quality Manager; title or coverage alone does not grant approval. YHR roles and directory are simulated/read-only. Entered employee IDs do not verify QA authority. Confirm the named QA approver through the factory release process; saving a record does not enforce a production stop. AI agents support analysis and hand-offs; only the authorized human Quality Manager / authorized Sewing Quality Leader decides quality release.";
const sewingRoles = (first) => [
  R("QC inspector / End-line QC checker", "qa", first ? "Checks the agreed 10–20 startup pieces against approved sample and tech pack; records measurements, defects, machine and skill checks plus inspector YHR ID." : "Inspects 100% of unique garments; records pass, repair or reject and every defect. Rechecks the original piece after repair; only passed pieces move downstream."),
  R("Line leader", "sew", first ? "Prepares operators, approved references and trial pieces; keeps bulk on hold pending QA release." : "Contains failed pieces and arranges repair without mixing them with passed goods; acknowledges call-outs."),
  R("Sewing supervisor", "sew", "Corrects operation and skill gaps; supports the line leader and follows up unresolved production issues."),
  R("Mechanic", "ytm", "Corrects machine setup or machine-related defects; QC verifies the correction."),
  R("Senior Quality Supervisor", "qa", "Coordinates Sewing QA coverage and repeated or unresolved quality escalations with the Quality Manager; approval scope must be explicitly confirmed."),
  R("Quality Manager / authorized Sewing Quality Leader", "qa", first ? "Reviews the trial, records hold or release with name and YHR ID. Any failed quality, machine or skill check requires correction and a new passing trial before release." : "Reviews repeated or unresolved defects, containment and disposition. Failed rechecks stay in repair or reject; acknowledgement alone does not release a piece."),
  R("Production manager", "prod", "Resolves production and resource issues escalated by the sewing supervisor; QA retains the quality release decision."),
];

/* ---------- ORDER → SHIP timeline (days from the order package) ---------- */
const ORDER = {
  kind: "timeline",
  title: "Order → Ship",
  summary: "DAY 0 = the order is placed (today by default). Process offsets follow working days: Monday–Friday morning, lunch, afternoon and OT; Saturday has no OT; Sunday and Cambodian public holidays are off.",
  lanes: ["dp", "sales", "ypi", "mrp", "fc", "ce", "prod", "qa", "ytm", "ship", "acct"],
  days: 132,
  phases: [
    { d0: 0, d1: 25, label: "Quotation & first sample" },
    { d0: 25, d1: 60, label: "Order confirmed · materials · IE" },
    { d0: 60, d1: 70, label: "Receive, inspect, pilot run" },
    { d0: 70, d1: 98, label: "Bulk production" },
    { d0: 98, d1: 132, label: "Ship & get paid" },
  ],
  acts: [
    { id: "pkg", lane: "sales", title: "Order package arrives", d0: 0, d1: 2, by: H("Sales manager", "receives the brand's package of 10–20 orders"),
      screen: ["YPI · Tech pack", "/dashboard/ypi/techpack"],
      roles: [R("Sales manager", "sales", "Receives the order package: quantities, delivery dates, sketches or show photos"), R("Merchandiser", "sales", "Checks the nature and quantity of each order"), R("Marketing", "sales", "Confirms buyer, season and programme"), R("Yai", "sys", "Gives each order its internal reference (YAI + customer code + number) — the brand name is never used")],
      inputs: "Brand sketches, photos, designer drafts", outputs: "Orders registered (YAIAA1 …)", deps: [] },
    { id: "cm", lane: "ce", title: "CM cost = SAM × CPM", d0: 3, d1: 7, by: Y("CE PA", "prices cut & make from SAM × cost per minute"),
      screen: ["CE · Style costing", "/dashboard/ce/style-costing"],
      roles: [R("IE engineer", "ce", "Estimates the SAM from the Operation Library"), R("Accounting", "acct", "Gives the month's cost per minute"), R("CE PA", "sys", "Calculates CM per garment = SAM × CPM")],
      inputs: "Sketch, similar styles", outputs: "CM price per garment", deps: ["pkg"] },
    { id: "logi", lane: "ship", title: "Logistics cost", d0: 3, d1: 6, by: Y("Shipping PA", "adds the contracted container rate for the route"),
      screen: ["Shipping · Request", "/dashboard/shipping/request"],
      roles: [R("Shipping PA", "sys", "Picks the contracted rate, e.g. Shanghai → Sihanoukville"), R("MRP", "mrp", "Confirms where the materials come from"), R("Shipping officer", "ship", "Checks port handling and trucking are included")],
      inputs: "Material origins", outputs: "Logistics cost", deps: ["pkg"] },
    { id: "quote", lane: "ypi", title: "Quotation · Garment Costing", d0: 2, d1: 9, by: H("Merchandiser", "prices material + CM + extras + logistics"),
      screen: ["YPI · Costing", "/dashboard/ypi/costing"],
      roles: [R("Merchandiser", "sales", "Builds the quotation in the Material Portal from the rough BOM"), R("CE", "ce", "Gives the CM cost"), R("Shipping / MRP", "ship", "Give the logistics cost"), R("Subcontractors", "buyer", "Quote printing, embroidery and washing"), R("Sales manager", "sales", "Approves and sends the quotation")],
      inputs: "Rough BOM, CM, extras, logistics", outputs: "Quotation to the brand", deps: ["pkg", "cm", "logi"] },
    { id: "techpack", lane: "ypi", title: "Tech pack · Prod Sheet", d0: 6, d1: 36, by: Y("YPI PA", "issues the tech pack in Khmer, English, Chinese"),
      screen: ["YPI · Tech pack", "/dashboard/ypi/techpack"],
      roles: [R("Technical team", "ypi", "Fills the 11 pages: spec sheet, sketch, measurement spec, process sheet, thread consumption …"), R("Merchandiser", "sales", "Order details and packing instructions"), R("QC", "qa", "Approves the Quality Control box in the Prod Sheet (name + date)"), R("YPI PA", "sys", "Publishes it to floor iPads and TVs in 3 languages")],
      inputs: "Colours, sizes, basic measurement chart", outputs: "Tech pack (Prod Sheet)", deps: ["pkg"] },
    { id: "sample1", lane: "ypi", title: "First test sample", d0: 9, d1: 18, by: H("Sample room", "cuts, sews and packs the first sample"),
      screen: ["YPI · Sample plan", "/dashboard/ypi/sample-plan"],
      roles: [R("Sample room supervisor", "ypi", "Plans the sample dates in the sample plan"), R("Pattern maker", "ypi", "Pattern and grading"), R("Sample operators", "ypi", "Cut, sew and pack the sample"), R("Merchandiser", "sales", "Logs findings into YPI")],
      inputs: "Confirmed quotation", outputs: "First sample", deps: ["quote"] },
    { id: "send", lane: "sales", title: "Sample to the brand", d0: 18, d1: 25, by: H("Merchandiser", "sends it to the brand's USA / Canada / HK office"),
      screen: ["YPI · Sample plan", "/dashboard/ypi/sample-plan"],
      roles: [R("Merchandiser", "sales", "Sends and follows the sample"), R("Brand", "buyer", "Accepts the quality and making"), R("Sales manager", "sales", "Confirms price and order")],
      inputs: "First sample, quotation", outputs: "Order confirmed", deps: ["sample1"] },
    { id: "master", lane: "dp", title: "Order on the Master Plan", d0: 25, d1: 27, by: Y("4DP PA", "puts the confirmed order on the Master Plan"),
      screen: ["4DP · Master plan", "/dashboard/4dp/master-plan"],
      roles: [R("Planner", "dp", "Hands the order to one factory as a bar"), R("Merchandiser", "sales", "Keeps at least one week of buffer (dotted)"), R("4DP PA", "sys", "Shows the MRP, YPI and CE lights on the bar")],
      inputs: "Accepted sample + price", outputs: "Order bar with dates", deps: ["send"] },
    { id: "cons", lane: "ypi", title: "Consumption chart", d0: 27, d1: 31, by: H("Marker maker", "sets fabric per size; merchandiser the pieces"),
      screen: ["YPI · Markers", "/dashboard/ypi/markers"],
      roles: [R("Marker maker", "ypi", "Fabric consumption from the marker, per size"), R("Merchandiser", "sales", "Labels and trims per garment"), R("YPI PA", "sys", "Colours the chart: green done, orange open, red late")],
      inputs: "Tech pack, marker", outputs: "Consumption per garment", deps: ["master", "techpack"] },
    { id: "bom", lane: "ypi", title: "BOM & buyer approvals", d0: 29, d1: 35, by: H("Merchandiser", "builds the BOM, gets lab dips & trims approved"),
      screen: ["YPI · Material portal", "/dashboard/ypi/material-portal"],
      roles: [R("Merchandiser", "sales", "Builds the Bill of Materials in the Material Portal"), R("Brand", "buyer", "Approves lab dips, strike-offs and trim samples"), R("Local suppliers", "buyer", "Their items need the brand's approval; nominated suppliers' don't")],
      inputs: "Consumption", outputs: "Approved BOM, purchase requests", deps: ["cons"] },
    { id: "matpo", lane: "mrp", title: "Material POs & bookings", d0: 33, d1: 39, by: H("MRP buyer", "places POs, books real mill and vessel dates"),
      screen: ["MRP · Supplier orders", "/dashboard/mrp/supplier-orders"],
      roles: [R("MRP buyer", "mrp", "Places material POs with approved suppliers"), R("Merchandiser", "sales", "Confirms every booking once the order is on the Master Plan"), R("Mill / supplier", "buyer", "Confirms its ex-factory date"), R("MRP PA", "sys", "Checks quantity = garments × consumption + wastage")],
      inputs: "Approved BOM", outputs: "Booked POs with ETAs", deps: ["bom"] },
    { id: "eta", lane: "mrp", title: "ETAs to the Master Plan", d0: 39, d1: 41, by: Y("MRP PA", "reports 6 material ETAs, turns the light red if late"),
      screen: ["4DP · MRP TV", "/dashboard/4dp/mrp-tv"],
      roles: [R("MRP PA", "sys", "Reports fabric, thread, labels, artwork, trims and packing ETAs"), R("Planner", "dp", "Sees the order bar move with the material"), R("Merchandiser", "sales", "Acts on a red light")],
      inputs: "Bookings", outputs: "MRP light on the order bar", deps: ["matpo"] },
    { id: "docs", lane: "mrp", title: "Supplier docs · portal", d0: 40, d1: 46, by: H("Supplier", "uploads packing list and DO to the portal"),
      screen: ["MRP · Supplier portal", "/dashboard/mrp/supplier-portal"],
      roles: [R("Supplier", "buyer", "Uploads the final packing list and delivery order"), R("MRP officer", "mrp", "Checks them against the order"), R("Shipping agent", "buyer", "Files the export declaration; the line issues the B/L")],
      inputs: "Goods released by the mill", outputs: "Documents in MRP", deps: ["matpo"] },
    { id: "track", lane: "mrp", title: "Vessel tracking & customs", d0: 46, d1: 58, by: H("Logistics officer", "tracks the vessel, clears Cambodian customs"),
      screen: ["MRP · Tracking", "/dashboard/mrp/tracking"],
      roles: [R("Logistics officer", "mrp", "Tracks ex-factory → port → sailing → Sihanoukville → truck"), R("Customs broker", "mrp", "Import declaration, 2–4 days"), R("Shipping line", "buyer", "Arrival notice and delivery order"), R("MRP PA", "sys", "Adds customs + trucking for the factory ETA; shows it on the Arrival TV")],
      inputs: "Shipping documents", outputs: "Confirmed arrival date", deps: ["docs"] },
    { id: "fit", lane: "ypi", title: "Fit & marketing samples", d0: 31, d1: 48, by: H("Sample room", "fit sample in all sizes, then salesman / e-com"),
      screen: ["YPI · Sample plan", "/dashboard/ypi/sample-plan"],
      roles: [R("Sample room", "ypi", "Makes the fit sample (one colour, all sizes) and marketing samples"), R("Merchandiser", "sales", "Sends them and logs comments"), R("Brand", "buyer", "Approves fit; photographs e-com samples"), R("YPI PA", "sys", "Keeps quality, machine and mechanic findings")],
      inputs: "Approved first sample", outputs: "Approved fit", deps: ["master"] },
    { id: "pp", lane: "ypi", title: "PP sample", d0: 48, d1: 55, by: H("Merchandiser", "sends the PP sample — the bulk reference"),
      screen: ["YPI · Sample plan", "/dashboard/ypi/sample-plan"],
      roles: [R("Sample room", "ypi", "Makes the pre-production sample"), R("Merchandiser", "sales", "Sends it to the brand"), R("Brand", "buyer", "Approves — a rejection costs about one week"), R("QA", "qa", "Keeps it for the final inspection")],
      inputs: "Approved fit", outputs: "Approved PP sample", deps: ["fit"] },
    { id: "contract", lane: "sales", title: "Brand issues PO contract", d0: 54, d1: 56, by: H("Brand", "issues the purchase-order contract"),
      screen: ["YPI · Tech pack", "/dashboard/ypi/techpack"],
      roles: [R("Brand", "buyer", "Issues the PO contract — material is almost here"), R("Sales manager", "sales", "Confirms it in Yai before production starts"), R("Merchandiser", "sales", "Updates the order")],
      inputs: "Approved PP sample", outputs: "Confirmed contract", deps: ["pp"] },
    { id: "sam", lane: "ce", title: "Operations & 1st SAM", d0: 28, d1: 42, by: H("IE engineer", "builds the style from the Operation Library"),
      screen: ["CE · Product development", "/dashboard/ce/product-development"],
      roles: [R("IE engineer", "ce", "Drags operations into Garment Analysis"), R("AI Vision (AVMA)", "sys", "Times operations from video → SMV"), R("IE manager", "ce", "Approves the 1st SAM"), R("CE PA", "sys", "Saves the Operation Breakdown")],
      inputs: "Tech pack, sample", outputs: "Operation breakdown, 1st SAM", deps: ["master", "techpack"] },
    { id: "layout", lane: "ce", title: "Line planning & grades", d0: 42, d1: 52, by: H("IE engineer", "sets machines, attachments, worker grades"),
      screen: ["CE · Line planning", "/dashboard/ce/line-planning"],
      roles: [R("IE engineer", "ce", "Machine, presser foot and attachment per operation; grade A / B / C"), R("Line Planning tool", "sys", "Divides work by pitch time (SAM ÷ workers)"), R("Production manager", "prod", "Confirms the workers")],
      inputs: "Operation breakdown", outputs: "Line layout (U / zig-zag)", deps: ["sam"] },
    { id: "mech", lane: "ytm", title: "Mechanic line plan", d0: 52, d1: 60, by: H("YTM mechanic", "prepares machines; rent or buy what's missing"),
      screen: ["CE · Mechanic line plan", "/dashboard/ce/line-plan"],
      roles: [R("YTM supervisor", "ytm", "Checks which machines come in and go out"), R("Mechanic", "ytm", "Sets machines, folders and needles"), R("Purchaser", "mrp", "Rents or buys missing machines"), R("Planner", "dp", "Moves another order if its line holds the machines")],
      inputs: "Confirmed line layout", outputs: "Machines ready", deps: ["layout"] },
    { id: "gate", lane: "dp", title: "Gate: YPI · MRP · CE", d0: 56, d1: 60, by: Y("4DP PA", "checks the 3 lights; any red moves the start"),
      screen: ["4DP · Master plan", "/dashboard/4dp/master-plan"],
      roles: [R("4DP PA", "sys", "Shows the YPI, MRP and CE lights"), R("Planner", "dp", "Moves the start date — and every plan below"), R("Merchandiser", "sales", "Uses the buffer")],
      inputs: "Samples, material ETAs, SAM + machines", outputs: "Go / new start date", deps: ["eta", "pp", "layout"] },
    { id: "unit", lane: "dp", title: "Unit, section & line plan", d0: 58, d1: 63, by: Y("4DP PA", "plans cutting → sewing +2 d → finishing +3 d"),
      screen: ["4DP · Unit plan", "/dashboard/4dp/unit-plan"],
      roles: [R("Planner", "dp", "Lot-by-lot section plan"), R("Production manager", "prod", "Assigns lines"), R("FC", "fc", "Material-ready dates")],
      inputs: "Master plan, gate", outputs: "Line plan with dates", deps: ["gate"] },
    { id: "loc", lane: "fc", title: "Location plan", d0: 55, d1: 58, by: Y("FC PA", "checks free cages for the coming containers"),
      screen: ["FC · Location plan", "/dashboard/fc/location-plan"],
      roles: [R("FC PA", "sys", "Cages needed = rolls ÷ 20, lot by lot"), R("Warehouse supervisor", "fc", "Adds racks or moves stock in time")],
      inputs: "MRP arrivals", outputs: "Cages reserved", deps: ["track"] },
    { id: "arrive", lane: "ship", title: "Container arrival", d0: 58, d1: 60, by: H("Shipping officer", "confirms the container day & time with FC"),
      screen: ["MRP · Arrivals", "/dashboard/mrp/arrivals"],
      roles: [R("Shipping officer", "ship", "Confirms when the container arrives"), R("Trucker", "buyer", "Brings the container from the port"), R("Warehouse supervisor", "fc", "Plans the unloading")],
      inputs: "Cleared container", outputs: "Arrival slot", deps: ["track"] },
    { id: "forklift", lane: "ytm", title: "Forklift check", d0: 58, d1: 60, by: H("Forklift driver", "checks and maintains the forklift"),
      screen: ["YTM", "/dashboard/ytm"],
      roles: [R("Forklift driver", "ytm", "Checks and maintains the forklift before the fabric arrives"), R("YTM mechanic", "ytm", "Fixes any defect"), R("YTM supervisor", "ytm", "Confirms readiness in Yai")],
      inputs: "Arrival slot", outputs: "Forklift ready", deps: ["arrive"] },
    { id: "receive", lane: "fc", title: "Fabric receiving", d0: 60, d1: 62, by: H("Warehouse supervisor", "manpower to unload; clerk updates Yai"),
      screen: ["FC · Fabric receiving", "/dashboard/fc/fabric-receiving"],
      roles: [R("MRP", "mrp", "Informs all the details — packing list, rolls, lots"), R("Warehouse supervisor", "fc", "Arranges manpower to check the unloading; coordinates with Shipping"), R("Supervisor + security", "admin", "CTPAT 9-point container check before opening — fail = stays closed"), R("Forklift driver", "ytm", "Unloads the container"), R("Workers", "fc", "Unload lot by lot into cages"), R("AI vision cameras", "sys", "Count rolls per cage and read the cage number"), R("FC clerk", "fc", "Makes sure the system is updated")],
      inputs: "Container, packing list", outputs: "Every roll in its cage and in Yai", deps: ["loc", "arrive", "forklift"] },
    { id: "acc", lane: "fc", title: "Accessories & brand protection", d0: 60, d1: 63, by: H("Accessory clerk", "checks trims, locks branded items away"),
      screen: ["FC · Accessories receiving", "/dashboard/fc/accessories-receiving"],
      roles: [R("Accessory clerk", "fc", "Receives into the accessory store"), R("QC inspector", "qa", "Checks on the inspection table"), R("FC", "fc", "Locks branded labels and tags; issues exact quantities only")],
      inputs: "Trims delivery", outputs: "Trims in store", deps: ["track"] },
    { id: "inspect", qms: true, lane: "qa", title: "Fabric inspection", d0: 62, d1: 65, by: H("Multiple roles", "Open full job card · tasks, evidence & learning"),
      screen: ["FC · Fabric inspection", "/dashboard/fc/fabric-inspection"],
      roles: FABRIC_INSPECTION_ROLES,
      inputs: "Rolls in cages", outputs: "Pass / fail list", deps: ["receive"] },
    { id: "test", qms: true, lane: "qa", title: "Fabric testing", d0: 62, d1: 66, by: H("Lab technician", "shrinkage, weight, shade, test garment"),
      screen: ["FC · Fabric test", "/dashboard/fc/fabric-test"],
      roles: [R("Lab technician", "qa", "Shrinkage (AATCC), weight vs promised gsm, grey-scale shade"), R("Sample sewer", "ypi", "Sews 1–2 test garments"), R("QC manager", "qa", "Pass / fail"), R("Merchandiser", "sales", "Failed lots: negotiates a discount with brand and mill — not returned")],
      inputs: "1 yard per roll", outputs: "Test report", deps: ["receive"] },
    { id: "cutplan", lane: "ypi", title: "Cut plan finalised", d0: 66, d1: 67, by: H("Cut planner", "fixes lots, shade groups, shrinkage allowance"),
      screen: ["YPI · Cut plan", "/dashboard/ypi/cut-plan"],
      roles: [R("Cut planner", "ypi", "Uses inspection and test results"), R("Merchandiser", "sales", "Confirms the lots"), R("Warehouse", "fc", "Follows it: rolls, dye lot, date, morning / afternoon")],
      inputs: "Inspection + test results", outputs: "Cut plan", deps: ["inspect", "test", "unit"] },
    { id: "pilot", qms: true, lane: "qa", title: "Pilot run", d0: 67, d1: 69, by: H("QA inspector", "checks 5 pcs per size made from bulk fabric"),
      screen: ["YQMS · Pre-production", "/dashboard/yqms/pre-production-meeting"],
      roles: [R("Cutting", "prod", "Cuts 5 pieces per size with bulk fabric and labels"), R("Sewing line", "prod", "Sews them"), R("QMS", "qa", "Verifies before bulk cutting"), R("IE", "ce", "Times it for the 2nd SAM")],
      inputs: "Cut plan, machines ready", outputs: "Go for bulk", deps: ["cutplan", "mech"] },
    { id: "sam2", lane: "ce", title: "2nd SAM", d0: 69, d1: 70, by: H("IE engineer", "sets the 2nd SAM after the pilot run"),
      screen: ["CE · IE Master", "/dashboard/ce/ie-master"],
      roles: [R("IE engineer", "ce", "Updates SAM and critical operations"), R("4DP", "dp", "Takes the new SAM into the line plan")],
      inputs: "Pilot run", outputs: "2nd SAM", deps: ["pilot"] },
    { id: "issue", lane: "fc", title: "Issue by tuk-tuk", d0: 70, d1: 71, by: H("FC store", "issues rolls per cut plan, tuk-tuk to cutting"),
      screen: ["FC · Fabric issuing", "/dashboard/fc/fabric-issuing"],
      roles: [R("FC store", "fc", "Issues first in, first out, lot by lot"), R("Tuk-tuk / mini-truck driver", "fc", "Moves rolls to cutting — no forklifts"), R("Cutting clerk", "prod", "Receives"), R("FC clerk", "fc", "Logs the issue")],
      inputs: "Cut plan", outputs: "Fabric at cutting", deps: ["cutplan", "pilot"] },
    { id: "relax", lane: "prod", title: "Relaxing 24 / 48 h", d0: 71, d1: 73, by: H("Relaxing operator", "relaxes fabric per the process sheet"),
      screen: ["YWIP", "/dashboard/ywip"],
      roles: [R("Relaxing operator", "prod", "Relaxing machine, then trays; records the time"), R("Cutting supervisor", "prod", "Keeps dye lots and widths apart")],
      inputs: "Issued fabric", outputs: "Relaxed fabric", deps: ["issue"] },
    { id: "cut", lane: "prod", title: "Spreading & CAM cutting", d0: 73, d1: 82, by: H("Cutting supervisor", "spreads by dye lot, CAM-cuts, bundles"),
      screen: ["YWIP", "/dashboard/ywip"],
      roles: [R("Cutting supervisor", "prod", "Runs the cut plan"), R("Spreaders & cutters", "prod", "Spread by lot, cut one piece per direction"), R("Bundling clerk", "prod", "Bundle tickets in Yai")],
      inputs: "Relaxed fabric", outputs: "Cut bundles", deps: ["relax"] },
    { id: "panel", qms: true, lane: "qa", title: "Cut-panel QC", d0: 73, d1: 82, by: H("QC inspector", "checks panels before they go on"),
      screen: ["YQMS · Cut-panel inspection", "/dashboard/yqms/cut-panel-inspection"],
      roles: [R("QC inspector", "qa", "Checks panels against the pattern"), R("Cutting supervisor", "prod", "Re-cuts rejects")],
      inputs: "Cut bundles", outputs: "Passed panels", deps: ["cut"] },
    { id: "ret", lane: "fc", title: "Leftover fabric back", d0: 76, d1: 90, by: H("FC clerk", "weighs roll ends back in, by lot (kg)"),
      screen: ["FC · Warehouse tracking", "/dashboard/fc/warehouse-tracking"],
      roles: [R("Cutting clerk", "prod", "Returns roll ends"), R("FC clerk", "fc", "Bags ~20 kg per lot on separate racks")],
      inputs: "Roll ends", outputs: "Balance fabric per lot", deps: ["cut"] },
    { id: "deco", lane: "prod", title: "Print · embroidery · heat seal", d0: 74, d1: 84, by: H("Decoration supervisor", "decorates panels, then decoration QC"),
      screen: ["YWIP", "/dashboard/ywip"],
      roles: [R("Printing / embroidery", "prod", "Decorates the panels"), R("Heat-seal operator", "prod", "Applies heat seals"), R("QC", "qa", "Decoration and heat-seal checks")],
      inputs: "Passed panels", outputs: "Panels to the trolleys", deps: ["panel"] },
    { id: "sew", lane: "prod", title: "Hanger loading & sewing", d0: 75, d1: 93, by: H("Line leader", "runs the line to the hourly target"),
      screen: ["4DP · Line plan", "/dashboard/4dp/line-plan"],
      roles: [R("Hanger loader", "prod", "Loads panels onto the hanger line"), R("Line leader", "prod", "One per line, 32–35 operators"), R("Supervisor", "prod", "One for every two lines"), R("Mechanic", "ytm", "Fixes machines that go red")],
      inputs: "Panels, ready line", outputs: "Sewn garments", deps: ["panel", "mech"] },
    { id: "sew-first", qms: true, lane: "qa", title: "First output sewing gate", d0: 75, d1: 76, by: H("QC inspector + Quality Manager / authorized Sewing Quality Leader", "10–20 trial pieces; hold, correct and retrial before QA release"),
      screen: ["YQMS · First output sewing", "/dashboard/yqms/first-output-sewing"],
      roles: sewingRoles(true), authority: SEWING_AUTHORITY,
      inputs: "MO, line, style, approved sample / tech pack, actual trial count, inspector YHR ID", outputs: "Recorded QA hold / release; failed checks require a new trial", deps: ["sew"] },
    { id: "learn", lane: "ce", title: "Learning curve watch", d0: 75, d1: 79, by: Y("CE PA", "alerts if a line misses 60 → 100 → 120 pcs"),
      screen: ["CE", "/dashboard/ce"],
      roles: [R("CE PA", "sys", "Compares planned vs actual per worker and line"), R("Supervisor / line leader", "prod", "Act on the alert"), R("Production & factory manager", "prod", "Notified when the target is missed")],
      inputs: "Hourly output", outputs: "Alerts", deps: ["sew"] },
    { id: "roving", qms: true, lane: "qa", title: "Roving QC", d0: 75, d1: 93, by: H("Roving QC", "checks operations along the line"),
      screen: ["YQMS · Rolling QC", "/dashboard/yqms/rolling-qc"],
      roles: [R("Roving QC", "qa", "Checks operators from a moving table"), R("Line leader", "prod", "Corrects the operator")],
      inputs: "Line output after QA startup release", outputs: "Defect data", deps: ["sew-first"] },
    { id: "endline", qms: true, lane: "qa", title: "100% end-line QC", d0: 76, d1: 93, by: H("End-line QC checker", "scans each garment; rechecks repairs"),
      screen: ["YQMS · End-line check", "/dashboard/yqms/endline-check"],
      roles: sewingRoles(false), authority: SEWING_AUTHORITY,
      inputs: "Unique piece IDs, approved startup, defect and repair details", outputs: "Passed pieces to finishing; failed pieces held for repair / recheck; repeated issues escalated", deps: ["sew-first"] },
    { id: "finish", qms: true, lane: "prod", title: "Wash · press · check", d0: 78, d1: 96, by: H("Finishing supervisor", "washing, pressing, checking, humidity"),
      screen: ["YQMS · Finishing check", "/dashboard/yqms/fin-check"],
      roles: [R("Finishing supervisor", "prod", "Runs washing and ironing"), R("Ironing workers", "prod", "Press"), R("Checkers", "qa", "Final checking and humidity check")],
      inputs: "End-line passed garments only, including passed rechecks", outputs: "Finished garments", deps: ["endline"] },
    { id: "pack", lane: "prod", title: "Fold · pack · carton", d0: 81, d1: 97, by: H("Packing supervisor", "packs to the tech pack's packing rules"),
      screen: ["YWIP", "/dashboard/ywip"],
      roles: [R("Packing supervisor", "prod", "Follows the Production Instruction packing rules"), R("Packers", "prod", "Fold, polybag, carton"), R("Packing clerk", "prod", "Carton numbers in Yai")],
      inputs: "Finished garments", outputs: "Finished goods in the warehouse", deps: ["finish"] },
    { id: "actual", lane: "acct", title: "Actual style cost", d0: 93, d1: 98, by: Y("CE PA", "compares planned vs actual cost per style"),
      screen: ["CE · Style costing", "/dashboard/ce/style-costing"],
      roles: [R("CE PA", "sys", "Actual cost from the learning curve (e.g. $2.00 → $2.50)"), R("Accounting", "acct", "Cost per minute for the month")],
      inputs: "Output, CPM", outputs: "Actual vs planned cost", deps: ["learn"] },
    { id: "final", qms: true, lane: "qa", title: "Final inspection vs PP", d0: 97, d1: 98, by: H("QA manager", "AQL with the PP sample as the reference"),
      screen: ["YQMS · Final inspection", "/dashboard/yqms/final-inspection"],
      roles: [R("QA manager", "qa", "Inspects to AQL"), R("Brand QC", "buyer", "Inspects or witnesses"), R("Packing supervisor", "prod", "Opens the chosen cartons"), R("Merchandiser", "sales", "Releases the shipment")],
      inputs: "Cartons, PP sample", outputs: "Shipment released", deps: ["pack", "pp"] },
    { id: "export", lane: "ship", title: "Export & ex-factory", d0: 98, d1: 100, by: H("Shipping officer", "export docs, customs, container gate-out"),
      screen: ["Shipping · Request", "/dashboard/shipping/request"],
      roles: [R("Shipping officer", "ship", "Invoice, packing list, CO, export customs"), R("Forwarder", "buyer", "Booking and container"), R("Security", "admin", "Gate out")],
      inputs: "Released shipment", outputs: "Ex-factory", deps: ["final"] },
    { id: "sail", lane: "ship", title: "Sailed → in the brand's DC", d0: 100, d1: 128, by: Y("Shipping PA", "tracks sailed → in transit → in DC"),
      screen: ["YWIP", "/dashboard/ywip"],
      roles: [R("Shipping PA", "sys", "Tracks the vessel to Canada / USA"), R("Forwarder", "buyer", "Updates the ETA"), R("Brand", "buyer", "Receives in its distribution centre")],
      inputs: "Container on the vessel", outputs: "Goods in the DC", deps: ["export"] },
    { id: "bill", lane: "acct", title: "Invoice & payment", d0: 100, d1: 130, by: H("Accountant", "invoices the brand, follows the payment"),
      screen: ["Shipping bill", "/dashboard/shipping-bill"],
      roles: [R("Accountant", "acct", "Invoices from the export documents"), R("Finance manager", "acct", "Follows the payment terms"), R("Merchandiser", "sales", "Settles any claim")],
      inputs: "Export documents", outputs: "Order closed", deps: ["export"] },
  ],
};

/* ---------- Cycles (no real timeline) ---------- */
const HR = {
  kind: "cycle",
  title: "HR · Hire to pay",
  summary: "YHR is fully digital — recruitment, contracts, attendance, leave, resignation, payslips and approvals all happen in Yai and on the phone. No paper files, folders or photocopies.",
  loopTo: "attend", loopLabel: "every day / every month",
  acts: [
    { id: "ad", lane: "hr", title: "Recruitment advert", by: Y("HR clerk", "posts the recruitment advert in Yai"), screen: ["Recruitment", "/dashboard/recruitment"],
      roles: [R("Dept head", "head", "Requests the headcount in Yai"), R("HR manager", "hr", "Approves the headcount in Yai"), R("HR clerk", "hr", "Posts the advert online from Yai")],
      inputs: "Headcount request", outputs: "Advert live" },
    { id: "apply", lane: "worker", title: "Applications online", by: Y("Candidate", "applies on the phone; Yai collects the applications"), screen: ["Recruitment", "/dashboard/recruitment"],
      roles: [R("Candidate", "worker", "Applies on the phone"), R("Yai", "sys", "Collects applications and screens duplicates"), R("HR clerk", "hr", "Watches the list in Yai")],
      inputs: "Advert", outputs: "Applications in Yai" },
    { id: "review", lane: "hr", title: "Review & interview", by: Y("HR clerk", "shortlists in Yai and books interviews"), screen: ["Interview Schedule", "/dashboard/recruitment?tab=interview"],
      roles: [R("HR clerk", "hr", "Shortlists and schedules in Yai"), R("Supervisor", "head", "Skill test; result entered in Yai"), R("HR manager", "hr", "Interview; notes in Yai")],
      inputs: "Applications", outputs: "Shortlist" },
    { id: "approve", lane: "head", title: "Approve", by: Y("HR manager", "approves the hire in Yai"), screen: ["Recruitment", "/dashboard/recruitment"],
      roles: [R("HR manager", "hr", "Approves the hire in Yai"), R("Dept head", "head", "Confirms position and start date in Yai"), R("Yai", "sys", "Sends the offer to the candidate's phone")],
      inputs: "Shortlist", outputs: "Offer on the phone" },
    { id: "contract", lane: "sys", title: "Contract issued", by: Y("Yai", "issues the contract automatically; worker accepts on the phone"), screen: ["YHR", "/dashboard/yhr"],
      roles: [R("Yai", "sys", "Generates the contract from the employee record"), R("Worker", "worker", "Reads and accepts it on the phone"), R("HR clerk", "hr", "Sees it accepted in Yai")],
      inputs: "Accepted offer", outputs: "Accepted contract in Yai" },
    { id: "join", lane: "worker", title: "Orientation day", by: H("New worker", "collects ID card + uniform at orientation"), screen: ["Onboarding", "/dashboard/onboarding"],
      roles: [R("New worker", "worker", "Collects the ID card and uniform"), R("HR clerk", "hr", "Hands over ID card + uniform; face registered in Yai"), R("Supervisor", "head", "Takes the worker to the line"), R("Safety officer", "admin", "Safety induction")],
      inputs: "Accepted contract", outputs: "Worker on the org chart (YAI####)" },
    { id: "attend", lane: "worker", title: "Attendance on the phone", by: Y("Worker", "checks in and out on the phone every day"), screen: ["My attendance", "/dashboard/my-attendance"],
      roles: [R("Worker", "worker", "Checks in and out on the phone"), R("Supervisor", "head", "Sees the line headcount in Yai"), R("HR clerk", "hr", "Fixes exceptions in Yai")],
      inputs: "Daily shift", outputs: "Attendance record" },
    { id: "payroll", lane: "acct", title: "Payroll", by: Y("Yai", "calculates payroll; finance approves in Yai"), screen: ["Payroll", "/dashboard/payroll"],
      roles: [R("Yai", "sys", "Calculates pay from attendance, OT and leave"), R("Payroll officer", "acct", "Checks the run in Yai"), R("Finance manager", "acct", "Approves in Yai")],
      inputs: "Attendance, OT, leave", outputs: "Approved salaries" },
    { id: "pay", lane: "worker", title: "Paid via Wing or ABA", by: Y("Yai", "pays via Wing or ABA; payslip on the phone"), screen: ["Salary bill", "/dashboard/salary-bill"],
      roles: [R("Accountant", "acct", "Releases the bank / Wing file from Yai"), R("Wing / ABA", "acct", "Pays out"), R("Worker", "worker", "Gets money and the payslip on the phone")],
      inputs: "Approved salaries", outputs: "Payday done" },
  ],
  side: [
    { title: "Leave", body: "Apply on the phone — approved in Yai by the supervisor.", screen: ["YHR", "/dashboard/yhr"] },
    { title: "Resign", body: "Resign on the phone — final pay calculated automatically.", screen: ["Resign payment", "/dashboard/resign-payment"] },
    { title: "Anything else", body: "Chat with the HR PA and get it done.", screen: ["Speak up", "/dashboard/speak-up"] },
  ],
  // The only things HR handles by hand are physical items.
  physical: [
    { title: "Orientation", body: "New hires collect their ID card and uniform." },
    { title: "Leaving", body: "Return the ID card, uniform and locker key before the last day." },
    { title: "Lost ID card", body: "Replaced at the HR desk." },
    { title: "Clinic", body: "Clinic visits at the factory clinic." },
    { title: "Fire drill", body: "Headcount at the assembly point." },
    { title: "Passport", body: "HR never keeps anyone's passport — for a work permit or visa the person takes their own to immigration." },
  ],
};

const ACCT = {
  kind: "cycle",
  title: "Accounting · Payroll",
  summary: "The monthly money cycle — cost per minute, salaries out, brand money in.",
  loopTo: "cpm", loopLabel: "every month",
  acts: [
    { id: "cpm", lane: "acct", title: "Cost per minute", by: H("Accountant", "gives the month's cost; CE divides by earned minutes"), screen: ["CE · CPM", "/dashboard/ce/cpm"],
      roles: [R("Accountant", "acct", "The factory's cost for the month"), R("CE PA", "sys", "CPM = cost ÷ planned earned minutes from 4DP")], inputs: "Monthly cost, 4DP SAM", outputs: "CPM for costing" },
    { id: "attend", lane: "hr", title: "Attendance closed", by: Y("HR clerk", "closes the month's attendance in Yai"), screen: ["Checklist attendance", "/dashboard/checklist-attendance"],
      roles: [R("HR clerk", "hr", "Closes the month"), R("Supervisors", "head", "Confirm overtime")], inputs: "Daily attendance", outputs: "Month attendance" },
    { id: "payroll", lane: "acct", title: "Payroll run", by: Y("Yai", "calculates salary, tax and NSSF"), screen: ["Payroll", "/dashboard/payroll"],
      roles: [R("Payroll officer", "acct", "Checks the run"), R("Finance manager", "acct", "Approves")], inputs: "Month attendance", outputs: "Payroll" },
    { id: "monthly", lane: "acct", title: "Monthly salary sheet", by: Y("Payroll officer", "finalises the sheet; GM approves in Yai"), screen: ["Monthly salary", "/dashboard/monthly-salary"],
      roles: [R("Payroll officer", "acct", "Final sheet per department"), R("General manager", "head", "Approves in Yai")], inputs: "Payroll", outputs: "Approved salary sheet" },
    { id: "pay", lane: "acct", title: "Pay via Wing / ABA", by: Y("Yai", "sends the Wing / ABA bank file"), screen: ["Salary bill", "/dashboard/salary-bill"],
      roles: [R("Accountant", "acct", "Releases the bank file"), R("Worker", "worker", "Receives on the phone")], inputs: "Salary sheet", outputs: "Salaries paid" },
    { id: "bill", lane: "acct", title: "Brand invoices", by: Y("Accountant", "invoices every shipment in Yai, tracks receipts"), screen: ["Shipping bill", "/dashboard/shipping-bill"],
      roles: [R("Accountant", "acct", "Invoices from the export documents"), R("Shipping officer", "ship", "Sends the documents")], inputs: "Shipments", outputs: "Receivables" },
  ],
};

const ADMIN = {
  kind: "cycle",
  title: "Admin",
  summary: "Every request — gate pass, car, meeting room, repair — runs the same loop.",
  loopTo: "req", loopLabel: "for the next request",
  acts: [
    { id: "req", lane: "worker", title: "Request on the phone", by: H("Any staff", "raises a ticket on the phone"), screen: ["Tickets", "/dashboard/ticket"],
      roles: [R("Any staff", "worker", "Raises the ticket"), R("Yai", "sys", "Routes it to the right team")], inputs: "Need", outputs: "Ticket" },
    { id: "ok", lane: "head", title: "Approve", by: Y("Dept head", "approves in Yai; Admin assigns the team"), screen: ["Tickets", "/dashboard/ticket"],
      roles: [R("Dept head", "head", "Approves in Yai"), R("Admin manager", "admin", "Assigns the team in Yai")], inputs: "Ticket", outputs: "Approved ticket" },
    { id: "do", lane: "admin", title: "Do the work", by: H("Admin team", "gate pass, car, room or repair"), screen: ["Tickets", "/dashboard/ticket"],
      roles: [R("Admin team", "admin", "Does the work"), R("Security / driver", "admin", "Executes")], inputs: "Approved ticket", outputs: "Done" },
    { id: "close", lane: "sys", title: "Close & rate", by: Y("Yai", "closes the ticket and asks for a rating"), screen: ["Tickets", "/dashboard/ticket"],
      roles: [R("Requester", "worker", "Confirms and rates"), R("Admin manager", "admin", "Reviews slow tickets")], inputs: "Done", outputs: "Closed ticket" },
  ],
};

/* ---------- CSR · Digital Audit (process order) ----------
 * From the real CSR / Digital Audit module walked read-only (kb csr-sop,
 * 2026-10-06) — structure only. The audit cycle (plan → certify → renew)
 * loops every year; daily checklist, 8S, visits, environment and the law
 * check run continuously alongside it. Hybrid steps = part in Yai, part on
 * the floor. */
const CSR_STEPS = [
  {"id": "c1", "lane": "csr", "col": 0, "title": "Build the annual audit calendar", "auto": true, "kind": "digital", "role": "CSR officer (Handle By)", "short": "plans every audit with pre-audit and audit dates", "action": "Create one Audit Plan row per expected audit (buyer social/security/environment audits, ministry inspections, KPI or follow-up) with its pre-audit and audit dates.", "menu": "Audit Plan > Add Plan", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Audit Location", "Audit Stage", "Audit Name", "Requested Factory Participants", "Audit Form", "Auditor", "Handle By", "Type of Audit", "Audit Date", "Audit Time", "Pre Audit Date", "Pre Audit Time", "Special Request", "Upload Files & Images"], "outputs": ["Audit Plan row", "CSR Schedule timeline chips", "YM Calendar audit event", "Stage tracker count"], "standard": "CTPAT, WRAP, BSCI/amfori, SLCP, Higg FEM, GRS, GMP, ILO/BFC, ministry inspections (MOE/MOL/MOI)", "trigger": "Buyer or ministry announces an audit window, or certificate expiry is approaching", "hands": "1.2 Pre-audit preparation", "stage": "Plan", "deps": []},
  {"id": "c2", "lane": "csr", "col": 1, "title": "Review the year and calendar", "auto": true, "kind": "digital", "role": "CSR manager", "short": "checks the year and calendar for clashes", "action": "Check the yearly timeline and the combined calendar for clashes between audits, pre-audits and certificate renewals.", "menu": "Audit Plan > CSR Schedule / YM Calendar", "route": "/dashboard/audit-plan", "label": "Audit plan · schedule", "inputs": ["Year", "Month/Week/Day view"], "outputs": ["Monthly timeline of PRE AUDIT and AUDIT chips", "Calendar of Audit and Certificate Renewal events"], "standard": "All", "trigger": "Audit plans and certificates exist", "hands": "1.3 Pre-audit", "stage": "Plan", "deps": ["c1"]},
  {"id": "c3", "lane": "csr", "col": 2, "title": "Pre-audit (planning and preparation)", "auto": false, "kind": "hybrid", "role": "CSR officer + requested factory participants", "short": "holds the internal pre-audit / mock audit", "action": "Hold the internal pre-audit or mock audit on the pre-audit date, then upload the activity note and files with the completion date to move the stage forward.", "menu": "Audit Plan > stage chip Pre-Audit", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Audit Activity / Description", "Select Files", "Completion Date"], "outputs": ["Pre-Audit stage date", "Uploaded pre-audit evidence"], "standard": "Per audit", "trigger": "Pre Audit Date reached", "hands": "2.2 Evidence pack", "stage": "Prepare", "deps": ["c2"]},
  {"id": "c4", "lane": "csr", "col": 3, "title": "Close evidence gaps in the question bank", "auto": false, "kind": "hybrid", "role": "CSR officer", "short": "closes evidence gaps, Red → Green per question", "action": "Walk each section of the standard. For every question, record the explanation, source consulted and legal reference, attach evidence files, and work Red questions toward Green.", "menu": "Digital Audit V1 > [standard] > section > question", "route": "/dashboard/digital-audit-questions", "label": "Digital audit", "inputs": ["Issue", "Contents (question)", "Source Consulted (Document/Management/Observation)", "Legal Reference", "Explanation", "Attachments"], "outputs": ["Section and standard compliance % (green/total)", "Green/Red question list", "Drive evidence folder per question"], "standard": "WRAP 12 principles; BSCI 13 performance areas; ILO/BFC clusters; Higg FEM sections; GMP sections; Cambodian Labour Law and Prakas", "trigger": "Audit scheduled (stage 1)", "hands": "3.1 On-site audit", "stage": "Prepare", "deps": ["c3"]},
  {"id": "c5", "lane": "csr", "col": 3, "title": "Check the document master list and permits", "auto": true, "kind": "digital", "role": "CSR officer", "short": "checks every licence and permit is valid", "action": "Confirm that every licence and permit an auditor will ask for is valid and not expiring soon. Renew any that are.", "menu": "Digital Audit > DOCUMENTATION MASTER LIST; Compliance Certificate list", "route": "/dashboard/compliance-certificate", "label": "Compliance certificates", "inputs": ["Status filter (Valid/Expiring/Expired)", "Type of Ministries", "Audit Type"], "outputs": ["List of valid, expiring and expired certificates"], "standard": "Local law permits; Higg Permits section; WRAP Compliance with Laws", "trigger": "Pre-audit", "hands": "3.1 On-site audit", "stage": "Prepare", "deps": ["c3"]},
  {"id": "c6", "lane": "buyer", "col": 4, "title": "On-site audit", "auto": false, "kind": "hybrid", "role": "External auditor + CSR officer + factory participants", "short": "hosts the auditor: meetings, interviews, site walk", "action": "Host the auditor: opening meeting, document review, management interviews, worker interviews and site walk, then the closing meeting. Afterwards upload the onsite audit report or closing-meeting notes.", "menu": "Audit Plan > stage chip On-Site Audit", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Audit Activity / Description", "Files", "Completion Date"], "outputs": ["On-Site stage date", "Onsite report file"], "standard": "Per audit (social, technical, environmental, security, unannounced)", "trigger": "Audit Date reached", "hands": "3.2 Reporting", "stage": "Audit", "deps": ["c4", "c5"]},
  {"id": "c7", "lane": "csr", "col": 5, "title": "Reporting and assessment", "auto": false, "kind": "hybrid", "role": "CSR officer", "short": "uploads the report, marks findings Red", "action": "Receive the final audit report from the audit firm or authority, upload it, and mark non-compliant questions Red in Digital Audit.", "menu": "Audit Plan > stage chip Reporting; View Audit Report", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Final report file", "Completion Date"], "outputs": ["Reporting stage date", "Red findings in the question bank"], "standard": "Per audit", "trigger": "Auditor issues the report", "hands": "4.1 CAP", "stage": "Audit", "deps": ["c6"]},
  {"id": "c8", "lane": "head", "col": 6, "title": "Corrective action plan", "auto": false, "kind": "hybrid", "role": "CSR officer + responsible department heads", "short": "root cause, fix on the floor, closure proof", "action": "For each finding, agree the root cause, corrective action, owner and target date (kept in the CAP document; the system has no field for these), fix the issue on the floor, collect proof, then upload the CAP and closure evidence.", "menu": "Audit Plan > stage chip CAP", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["CAP document", "Closure evidence", "Completion Date"], "outputs": ["CAP stage date", "Red questions moved to Green"], "standard": "Auditor's CAP template; severity per standard (zero tolerance / major / minor in the report)", "trigger": "Report received with findings", "hands": "4.2 Follow-up", "stage": "CAP", "deps": ["c7"]},
  {"id": "c9", "lane": "csr", "col": 7, "title": "Follow-up audit if required", "auto": true, "kind": "digital", "role": "CSR officer", "short": "books the follow-up audit when needed", "action": "Schedule the follow-up or verification audit as a new plan row linked to the original standard, then repeat stages 2–4.", "menu": "Audit Plan > Add Plan with Audit Name 'Follow Up'", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Audit Name = <standard> + Follow Up", "Audit Date", "Pre Audit Date"], "outputs": ["Follow-up plan row"], "standard": "BSCI/amfori and WRAP follow-ups, buyer re-audits", "trigger": "CAP needs on-site verification", "hands": "5.1 Certificate", "stage": "CAP", "deps": ["c8"]},
  {"id": "c10", "lane": "csr", "col": 8, "title": "Close the audit with its certificate", "auto": true, "kind": "digital", "role": "CSR officer", "short": "uploads the certificate — audit Completed", "action": "Upload the certificate or final rating letter. The audit then shows Completed.", "menu": "Audit Plan > stage chip Completed", "route": "/dashboard/audit-plan", "label": "Audit plan", "inputs": ["Certificate file", "Completion Date"], "outputs": ["Completed stage date"], "standard": "Per audit", "trigger": "CAP accepted", "hands": "5.2 Certificate register", "stage": "Certify", "deps": ["c8", "c9"]},
  {"id": "c11", "lane": "csr", "col": 9, "title": "Register the certificate or permit and its expiry", "auto": true, "kind": "digital", "role": "CSR officer", "short": "registers the certificate and its expiry", "action": "Record the certificate or permit with its issuing body, dates, validity and renewal date, then attach the PDF.", "menu": "Compliance Certificate > Add Certificate", "route": "/dashboard/compliance-certificate", "label": "Compliance certificates", "inputs": ["Issue No", "Ministry/Supplier", "Certificate Name", "Issue Date", "Expired Date", "Validity Period (Years)", "Renewal Date", "Audit Type", "Responsible Person", "Comment", "Certificate files"], "outputs": ["Status Valid / Expiring soon (≤90 days) / Expired", "Certificate Renewal event in YM Calendar"], "standard": "Local licences; ZDHC wastewater; environment permits; social security; trade union", "trigger": "Certificate or permit issued", "hands": "5.3 Renewal", "stage": "Certify", "deps": ["c10"]},
  {"id": "c12", "lane": "csr", "col": 10, "title": "Renewal tracking", "auto": false, "kind": "hybrid", "role": "Responsible Person / CSR manager", "short": "weekly: renews Expiring (≤90 days) / Expired", "action": "Each week, filter for Expiring soon and Expired. Start renewal before the Renewal Date (submit to the ministry or lab, which is physical), then add the new certificate.", "menu": "Compliance Certificate status cards; YM Calendar", "route": "/dashboard/compliance-certificate", "label": "Compliance certificates", "inputs": ["Status filter", "Year", "Type of Ministries"], "outputs": ["Count of expiring and expired items", "Renewal events"], "standard": "All permits", "trigger": "Renewal Date reached or the status shows Expiring", "hands": "1.1 next cycle", "stage": "Certify", "deps": ["c11"]},
  {"id": "c13", "lane": "prod", "col": 11, "title": "Area daily checklist", "auto": false, "kind": "hybrid", "role": "Area supervisor or leader", "short": "walks the area: Pass / Fail with a photo", "action": "Walk the area and check each item (walkway, work station, fire alarm, fire equipment, exit and emergency light, first aid box, drinking water, chemicals, eye wash, trolleys, sharp tools, materials sorting). Record Pass or Fail with a photo and remark.", "menu": "Mobile app (submission); web Daily Checklist dashboard", "route": "/dashboard/checklist-6s", "label": "Daily checklist", "inputs": ["Area", "Category", "Checklist item", "Pass/Fail", "Image", "Remark"], "outputs": ["Submissions", "Passed", "Failed", "Penalty badge"], "standard": "Fire safety, OSH, housekeeping (feeds WRAP Health & Safety, BSCI OHS, ILO OSH)", "trigger": "Start of shift or daily schedule", "hands": "6.2 Weekly review", "stage": "Daily", "deps": []},
  {"id": "c14", "lane": "csr", "col": 12, "title": "Weekly and monthly checklist review", "auto": true, "kind": "digital", "role": "CSR manager", "short": "weekly / monthly pass rate, ranking, penalties", "action": "Review pass rates per area and checkpoint, find failed or missing submissions, rank areas, and flag penalties or follow-ups to area owners.", "menu": "Daily Checklist > Weekly Report / Monthly Report / KPI Scores / Score Comparison", "route": "/dashboard/checklist-6s", "label": "Daily checklist", "inputs": ["Week", "Month (KPI)", "Area", "Checklist", "Category"], "outputs": ["Pass Rate per checkpoint", "Global Factory KPI (Monthly) % and change vs last month", "Top performers", "Area performance chart"], "standard": "Internal KPI", "trigger": "End of the week or month", "hands": "Area owner corrective action", "stage": "Daily", "deps": ["c13"]},
  {"id": "c15", "lane": "sys", "col": 13, "title": "Monthly 8S cycle is generated", "auto": true, "kind": "digital", "role": "System Scheduler", "short": "creates the month's 8S with 4 weekly windows", "action": "Each month the system creates an inspection with 4 weekly windows for every master group and location.", "menu": "8S System Control Checklist", "route": "/dashboard/checklist-6s", "label": "8S control", "inputs": [], "outputs": ["Monthly inspection with Total/Passed/Acceptable/Fixing/Pending counters"], "standard": "8S", "trigger": "New month", "hands": "7.2 Weekly evaluation", "stage": "8S", "deps": []},
  {"id": "c16", "lane": "csr", "col": 14, "title": "Weekly 8S evaluation per location", "auto": false, "kind": "hybrid", "role": "8S inspector (CSR/IE)", "short": "before photos, 5 criteria, root cause, after photos", "action": "For each line or location, take Before photos, score the 5 criteria (Clean, Walkways, Old mat, Tools, Sort), enter the root cause and responsible person, save the week's scores, and add After photos once fixed.", "menu": "8S Monthly Inspection > View / Evaluate", "route": "/dashboard/checklist-6s", "label": "8S inspection", "inputs": ["Before photos", "Clean", "Walkways", "Old mat", "Tools", "Sort", "Root Cause", "Responsible Person", "After photos"], "outputs": ["Weekly scores", "Monthly Avg /40", "Status Passed/Acceptable/Fixing/Pending"], "standard": "8S", "trigger": "Each weekly window", "hands": "7.3 Monitor", "stage": "8S", "deps": ["c15"]},
  {"id": "c17", "lane": "csr", "col": 15, "title": "Monitor and report 8S", "auto": true, "kind": "digital", "role": "CSR manager / factory management", "short": "pass rate and the executive 8S report /40", "action": "Track weekly completion and the pass rate, then publish the executive report (average location score /40, overall compliance %, location scores by week).", "menu": "8S Monitoring Dashboard; Executive 8S Report", "route": "/dashboard/checklist-6s", "label": "8S monitoring", "inputs": ["Month", "Group"], "outputs": ["Pass rate", "Weekly completion", "Avg score /40", "Executive 8S report"], "standard": "8S", "trigger": "End of the month", "hands": "Department heads (Fixing items)", "stage": "8S", "deps": ["c16"]},
  {"id": "c18", "lane": "csr", "col": 16, "title": "Maintain 8S criteria and zones", "auto": true, "kind": "digital", "role": "CSR manager (admin)", "short": "maintains criteria, groups and locations", "action": "Maintain the scoring criteria and the master groups and locations (for example sewing lines).", "menu": "8S Admin Setup", "route": "/dashboard/checklist-6s", "label": "8S admin", "inputs": ["Criterion 1-n", "Group name", "Locations"], "outputs": ["Criteria list", "Groups and locations"], "standard": "8S", "trigger": "A new area or change in method", "hands": "7.1", "stage": "8S", "deps": ["c17"]},
  {"id": "c19", "lane": "sales", "col": 17, "title": "Request a buyer or VIP visit", "auto": true, "kind": "digital", "role": "Merchandising or CSR requester", "short": "logs the visit, level and rehearsal time", "action": "Log the visit with location, customer, participants, visit and rehearsal times, visit level and subject.", "menu": "Visit > Add New Request", "route": "/dashboard/csr/visits", "label": "Visits", "inputs": ["Visit Location", "Requested Factory Participants", "Customer From", "HK Office Participants", "Visiting Date", "Visiting Time", "Rehearsal Date", "Rehearsal Time", "Special Request", "Buyer's Name and Title", "Type of Visit", "Subject", "End Date"], "outputs": ["Visit row", "VIP Visit Schedule calendar entry"], "standard": "Buyer CoC / customer relations", "trigger": "Buyer announces a visit", "hands": "8.2 Rehearsal and visit", "stage": "Visit", "deps": []},
  {"id": "c20", "lane": "head", "col": 18, "title": "Rehearse and host the visit", "auto": false, "kind": "physical", "role": "Factory participants + CSR", "short": "rehearses, then hosts L1 2 h / L2 1.5 h / L3 1 h", "action": "Do a rehearsal walk-through at the rehearsal time, prepare the room and transport, then host the visit at the level booked (L1 detailed 2 h, L2 general 1.5 h, L3 short visit or audit 1 h).", "menu": "(physical); Visit view dialog", "route": "/dashboard/csr/visits", "label": "Visits", "inputs": [], "outputs": ["Visit completed"], "standard": "Buyer CoC", "trigger": "Rehearsal and visit dates", "hands": "8.3 Visit CAP", "stage": "Visit", "deps": ["c19"]},
  {"id": "c21", "lane": "csr", "col": 19, "title": "Upload the visit report or CAP", "auto": false, "kind": "hybrid", "role": "CSR officer", "short": "uploads the visit report and CAP", "action": "Upload the visit report and the CAP that answers the buyer's comments.", "menu": "Visit list > Report CAP > Upload Report", "route": "/dashboard/csr/visits", "label": "Visits", "inputs": ["Report file"], "outputs": ["CAP Reports on the visit record"], "standard": "Buyer CoC", "trigger": "Buyer feedback received", "hands": "4.1 CAP practice", "stage": "Visit", "deps": ["c20"]},
  {"id": "c22", "lane": "ytm", "col": 20, "title": "Monitor energy", "auto": true, "kind": "digital", "role": "Facility/energy engineer + CSR", "short": "kWh by meter and phase, board load, source mix", "action": "Review kWh by meter, phase and interval; switch-board ampere load against the equipment list; and the source mix (grid, generator, solar).", "menu": "Energy > Meters / Switch Board / Energy Source", "route": "/dashboard/energy/meters", "label": "Energy · meters", "inputs": ["From/To date", "Start/End time", "Time interval"], "outputs": ["Total energy consumed (kWh)", "Phase A/B/C kWh", "Total kWh and ampere load per board"], "standard": "Higg FEM Energy; ISO 50001-style monitoring", "trigger": "Continuous IoT readings", "hands": "Higg FEM data, energy KPIs", "stage": "Environment", "deps": []},
  {"id": "c23", "lane": "csr", "col": 20, "title": "Monitor indoor air and set limits", "auto": true, "kind": "digital", "role": "CSR / EHS officer", "short": "temp, RH, CO2, PM2.5/PM10, CH2O, VOC vs limits", "action": "Check temperature, humidity, CO2, PM2.5, PM10, CH2O and VOC by area. Set the PM2.5 and PM10 standard values, follow up on offline sensors, and act on readings above the limit.", "menu": "Air > Temperature Humidity Sensor / Air Quality Detector", "route": "/dashboard/air/quality", "label": "Air quality", "inputs": ["Date range", "Interval", "Standard PM2.5", "Standard PM10"], "outputs": ["Charts per pollutant", "Online/Offline device status"], "standard": "Indoor air-quality and noise permit; OSH; Higg FEM Air Emission (stack tests via certificates)", "trigger": "Continuous IoT readings", "hands": "Ventilation action / OSH", "stage": "Environment", "deps": []},
  {"id": "c24", "lane": "ytm", "col": 21, "title": "Monitor water in and out", "auto": true, "kind": "digital", "role": "Facility / CSR", "short": "m³ in / out vs the wastewater permit", "action": "Review water consumed (m³) per inlet and outlet meter and per hour, and reconcile against the wastewater permit and lab tests.", "menu": "Water > In / Out", "route": "/dashboard/water", "label": "Water", "inputs": ["Meter", "Date range"], "outputs": ["Total water consumed m3", "Hourly consumption"], "standard": "Higg FEM Water / Wastewater; Sub-Decree on Water Pollution Control; ZDHC wastewater", "trigger": "Continuous metering", "hands": "Certificate register (wastewater tests)", "stage": "Environment", "deps": ["c22"]},
  {"id": "c25", "lane": "admin", "col": 21, "title": "Record and analyse waste", "auto": false, "kind": "hybrid", "role": "Waste handler / CSR", "short": "weighs daily waste by category, kg", "action": "Log daily waste by category (direct production waste, general waste and sub-types such as cutting fabric waste and organic waste) and boiler waste in kg, then review trends and export.", "menu": "Waste > Waste / Boiler", "route": "/dashboard/waste", "label": "Waste", "inputs": ["Date", "Category", "Sub-category", "Weight kg"], "outputs": ["Total waste kg", "Days tracked", "Waste by category", "Daily trend"], "standard": "Higg FEM Waste; solid-waste permit", "trigger": "Daily collection (physical weighing)", "hands": "Higg FEM, waste permit renewals", "stage": "Environment", "deps": ["c23"]},
  {"id": "c26", "lane": "admin", "col": 22, "title": "Control the chemical inventory", "auto": false, "kind": "hybrid", "role": "Chemical store keeper / CSR", "short": "stock-in and issues, audit trail", "action": "Record stock-in and issues per chemical. Review in-stock and issued quantities and the audit trail, then export for audits.", "menu": "Chemical > Chemical Inventory > View Inventory", "route": "/dashboard/csr/chemical", "label": "Chemicals", "inputs": ["Start/End date", "Add Stock record", "Issue record"], "outputs": ["In Stock", "Total Issued", "Audit History (Add Stock / Issue History)"], "standard": "Higg FEM Chemical; ZDHC MRSL; regulated-chemical licence", "trigger": "Purchase or issue of a chemical", "hands": "Higg FEM, chemical licence", "stage": "Environment", "deps": ["c25"]},
  {"id": "c27", "lane": "sys", "col": 23, "title": "Law and document check (planned)", "auto": true, "kind": "digital", "role": "CSR officer", "short": "checks a policy against the law (coming)", "action": "Upload a policy or invoice. The agent runs OCR and retrieval against the law base, flags non-compliance and returns a corrected draft (feature coming soon).", "menu": "CSR Law AI", "route": "/dashboard/csr/law", "label": "CSR Law AI", "inputs": ["Document upload/scan", "Question"], "outputs": ["Compliance check", "Corrected policy or invoice draft"], "standard": "Cambodian labour law, Prakas, buyer CoCs", "trigger": "A new policy or document needs a legal check", "hands": "Policy update / 2.2 evidence", "stage": "Legal", "deps": []},
];

const CSR = {
  kind: "timeline",
  ruler: false,
  px: 190,
  title: "CSR · Digital Audit",
  summary: "The audit cycle — plan, prepare, audit, CAP, certify, renew — loops every year; the daily checklist, 8S, buyer visits, environment and the law check run all the time beside it. Standards are in each card.",
  lanes: ["csr", "buyer", "head", "prod", "sales", "ytm", "admin", "sys"],
  days: 24,
  phases: [
    { d0: 0, d1: 2, label: "Plan" }, { d0: 2, d1: 4, label: "Prepare" }, { d0: 4, d1: 6, label: "Audit" },
    { d0: 6, d1: 8, label: "CAP · follow-up" }, { d0: 8, d1: 11, label: "Certify · renew ↻" },
    { d0: 11, d1: 13, label: "Daily checklist" }, { d0: 13, d1: 17, label: "8S monthly" }, { d0: 17, d1: 20, label: "Buyer / VIP visits" },
    { d0: 20, d1: 23, label: "Environment" }, { d0: 23, d1: 24, label: "Law" },
  ],
  acts: CSR_STEPS.map((q, i) => ({
    id: q.id, lane: q.lane, title: q.title, d0: q.col, d1: q.col + 1, step: i + 1, stage: q.stage + (q.kind === "hybrid" ? " · in Yai + on the floor" : ""),
    by: q.auto ? Y(q.role, q.short) : H(q.role, q.short),
    screen: [q.label, q.route], menu: q.menu,
    roles: q.id === "q34" || q.id === "q20" ? sewingRoles(q.id === "q34") : [R(q.role, q.lane, q.action)],
      authority: q.id === "q34" || q.id === "q20" ? SEWING_AUTHORITY : undefined,
    inputs: q.inputs.join(", ") || "—", outputs: q.outputs.join(", ") || "—",
    standard: q.standard, trigger: q.trigger, hands: q.hands, deps: q.deps,
  })),
};

const YTM_SHOP = {
  kind: "cycle",
  title: "YTM Shop · Spare parts",
  summary: "Needles, parts and attachments — requested on the line, issued from the shop, re-ordered before they run out.",
  loopTo: "req", loopLabel: "for every part request",
  acts: [
    { id: "req", lane: "prod", title: "Part request", by: H("Mechanic", "requests the part with the machine number"), screen: ["YTM Shop", "/dashboard/ytm-shop"],
      roles: [R("Mechanic", "ytm", "Raises the request"), R("Line leader", "prod", "Confirms the breakdown")], inputs: "Broken / worn part", outputs: "Part request" },
    { id: "ok", lane: "ytm", title: "Approve", by: H("YTM supervisor", "approves from the machine history"), screen: ["YTM Shop", "/dashboard/ytm-shop"],
      roles: [R("YTM supervisor", "ytm", "Approves")], inputs: "Part request", outputs: "Approved request" },
    { id: "issue", lane: "ytm", title: "Issue from the shop", by: H("Shop keeper", "issues the part, takes the old one back"), screen: ["YTM Shop", "/dashboard/ytm-shop"],
      roles: [R("Shop keeper", "ytm", "Issues the part"), R("Mechanic", "ytm", "Fits it")], inputs: "Approved request", outputs: "Machine running" },
    { id: "reorder", lane: "sys", title: "Re-order at minimum", by: Y("Yai", "flags minimum stock; purchaser orders"), screen: ["YTM Shop", "/dashboard/ytm-shop"],
      roles: [R("Yai", "sys", "Flags minimum stock"), R("Purchaser", "mrp", "Orders from the supplier")], inputs: "Stock level", outputs: "Stock refilled" },
  ],
};

/* ---------- Quality Management · QMS (process order, no days) ----------
 * From the real QMS walked read-only end to end (kb qms-sop, 2026-10-06):
 * structure only — no names, no figures. One column per step in process
 * order; parallel steps share a column. */
const QMS_STEPS = [
  {"id": "q1", "lane": "fc", "col": 0, "title": "Raise material purchase order", "auto": true, "role": "Merchandising / warehouse clerk", "short": "registers the MPO per fabric and colour", "action": "Register the MPO for each fabric and colour so arrivals can be matched.", "menu": "Sidebar DM Reporting > Receiving > MPO Module", "route": "/dashboard/fc/fabric-receiving", "label": "FC · Fabric receiving", "inputs": ["Buyer", "MPO No", "Supplier", "Fabric Type", "Eng Color", "Material", "Color No", "Prepared By"], "outputs": ["TxnNo details"], "standard": "", "trigger": "Order confirmed", "hands": "GRN on arrival", "stage": "fabric arrival", "deps": []},
  {"id": "q2", "lane": "fc", "col": 1, "title": "Unload containers and count rolls", "auto": false, "role": "Warehouse team", "short": "unloads, checks container, invoice, lots and rolls", "action": "Physically unload, check container, invoice, lot and roll count against the MPO.", "menu": "", "route": "/dashboard/fc/fabric-receiving", "label": "FC · Fabric receiving", "inputs": [], "outputs": [], "standard": "", "trigger": "Container arrives", "hands": "GRN entry", "stage": "fabric arrival", "deps": ["q1"]},
  {"id": "q3", "lane": "fc", "col": 2, "title": "Record GRN and print roll barcodes", "auto": true, "role": "Warehouse clerk", "short": "records the GRN and prints a barcode per roll", "action": "Record goods received by container, lot and roll; print a barcode for every roll.", "menu": "DM Reporting > Receiving > GRN Module", "route": "/dashboard/fc/fabric-receiving", "label": "FC · Fabric receiving", "inputs": ["Container", "Warehouse", "Bin", "MPO No", "Supplier", "Invoice", "Lot", "Eng Color", "Total Rolls", "Total Yards", "Gross Kgs", "Net Kgs"], "outputs": ["GRN No details", "Roll barcode", "DM #1 Fabric Arrival KPIs"], "standard": "", "trigger": "Rolls unloaded", "hands": "Fabric inspection and warehouse bins", "stage": "fabric arrival", "deps": ["q2"]},
  {"id": "q4", "lane": "qa", "col": 3, "title": "Inspect each roll with the 4-point system", "auto": true, "role": "QA Officer (fabric inspector)", "short": "scans each roll, 4-point defects, width, shade band", "action": "Scan the roll barcode, measure width A/B/C, actual yards and weight, log each defect with location and 1-4 points, assign shade band.", "menu": "Material > Testing > Fabric Inspection", "route": "/dashboard/fc/fabric-inspection", "label": "FC · Fabric inspection", "inputs": ["Barcode", "Width A", "Width B", "Width C", "Actual Yards", "Actual GM2/Kgs", "Defect Name", "Defect Location From/To", "Defect Point", "Images", "Shade Band", "Prepared By"], "outputs": ["Total Points", "TP100sq", "Roll Result Pass/Fail", "Replacement Yards", "Lot Final Result Released/Reject/Pending"], "standard": "4-point system; penalty points per 100 sq yd vs roll limit and lot limit; lot inspection standard %", "trigger": "GRN recorded", "hands": "Lab tests; lot release to warehouse/relax; supplier evaluation", "stage": "fabric inspection", "deps": ["q3"]},
  {"id": "q5", "lane": "qa", "col": 3, "title": "Run fabric lab tests", "auto": true, "role": "QA lab technician", "short": "shrinkage, density, colour separation, crocking", "action": "Test sample rolls per lot for shrinkage (wash/steam), density (g/m2, AW/BW), colour separation and dry/wet crocking.", "menu": "Material > Testing > Shrinkage Test / Density Test / Separation Color / Crocking Test", "route": "/dashboard/fc/fabric-test", "label": "FC · Fabric test", "inputs": ["MPO/GRN mode", "Barcode", "Lot", "Roll #", "Width/Length/Twist before and after", "Actual G/M2", "Dry/Wet crocking grade"], "outputs": ["Diff %", "Avg G/M2", "Grade", "Result"], "standard": "Shrinkage % within buyer tolerance; crocking grade vs requirement", "trigger": "Roll inspected", "hands": "FC Summary Report; lot decision", "stage": "fabric inspection", "deps": ["q4"]},
  {"id": "q6", "lane": "qa", "col": 4, "title": "Decide the lot and evaluate the supplier", "auto": true, "role": "QA leader", "short": "releases or rejects the lot; rates the supplier", "action": "Review roll and lot results, release or reject the lot, and roll results into the monthly supplier evaluation.", "menu": "Material > Reports > Fabric Inspection Report / Summary Report / Supplier Monthly Reports", "route": "/dashboard/yqms/supplier-evaluation", "label": "YQMS · Supplier evaluation", "inputs": ["Date range", "MPO", "Container", "Lot", "Supplier"], "outputs": ["Final Lot Result", "Waiting Time", "Delay Time", "Supplier evaluation"], "standard": "Lot limit point / roll limit point", "trigger": "Last roll of lot inspected", "hands": "Released lot to relax/cutting; rejected lot to supplier claim", "stage": "fabric inspection", "deps": ["q4", "q5"]},
  {"id": "q7", "lane": "fc", "col": 3, "title": "Store and move rolls in bins", "auto": true, "role": "Warehouse clerk", "short": "puts rolls in bins, scans every transfer", "action": "Put rolls in racks/bins and record each bin transfer by scanning roll and bin.", "menu": "DM Reporting > Instore > Transfer Module; DM #2 Fabric Warehouse Store", "route": "/dashboard/fc/warehouse-tracking", "label": "FC · Warehouse tracking", "inputs": ["Barcode", "Bin", "Scan Bin"], "outputs": ["Stock by rack/buyer/supplier", "GRN/Return/Released/Reject counts"], "standard": "", "trigger": "GRN recorded", "hands": "Relax bins", "stage": "warehouse", "deps": ["q3"]},
  {"id": "q8", "lane": "fc", "col": 5, "title": "Relax fabric before cutting", "auto": true, "role": "Warehouse / relax area team", "short": "relax bins: In relaxation / Relaxed / Time-out", "action": "Move released rolls into relax bins, record relax date and bin, and monitor relax time.", "menu": "DM Reporting > Instore > Fabric Relax Module; DM #4 Fabric Relax Store", "route": "/dashboard/fc/warehouse-tracking", "label": "FC · Warehouse tracking", "inputs": ["Relax Bin", "Style", "Barcode", "Relax By"], "outputs": ["In Relaxation", "Relaxed", "Time-Out", "Bin usage"], "standard": "Minimum relax time per fabric", "trigger": "Lot released", "hands": "Fabric issue to cutting", "stage": "relaxing", "deps": ["q6", "q7"]},
  {"id": "q9", "lane": "cut", "col": 5, "title": "Plan fabric need, marker and spreading", "auto": true, "role": "Cutting planner", "short": "need qty, marker ratio, spreading plan", "action": "Compute need quantity from order quantity and consumption, set marker size ratio and spreading plan; director confirms the spreading plan.", "menu": "DM Reporting > Consumption > Demand Qty List / Marker Ratio / Spreading Plan", "route": "/dashboard/ypi/cut-plan", "label": "YPI · Cut plan", "inputs": ["Order Qty", "Consumption", "Need Qty", "Marker ratio", "Spreading plan"], "outputs": ["Need Qty", "Confirm Dir By"], "standard": "", "trigger": "Order and fabric released", "hands": "Delivery note to cutting", "stage": "cutting planning", "deps": ["q6"]},
  {"id": "q10", "lane": "fc", "col": 6, "title": "Issue relaxed rolls to cutting", "auto": true, "role": "Warehouse clerk", "short": "issues relaxed rolls on a DN barcode", "action": "Issue relaxed rolls on a delivery note with DN barcode; returns and leftovers come back through the Return Module.", "menu": "DM Reporting > Issuing > DN Module; DM #5 Fabric Cutting Handover", "route": "/dashboard/fc/fabric-issuing", "label": "FC · Fabric issuing", "inputs": ["Department", "Order No", "Barcode", "DN Barcode"], "outputs": ["DN details", "Handover by style"], "standard": "", "trigger": "Rolls relaxed", "hands": "Spreading and cutting", "stage": "cutting planning", "deps": ["q8", "q9"]},
  {"id": "q11", "lane": "qa", "col": 7, "title": "Spread and record inline cutting check", "auto": true, "role": "Cutting QA", "short": "scans the spread, checks table, K value, lots", "action": "Scan the spreading (SP) barcode to load spreading data and check the spread table, K value and lots inline.", "menu": "Cut Panel > Cutting Inline", "route": "/dashboard/yqms/cutting-inspection", "label": "YQMS · Cutting inspection", "inputs": ["SP Barcode"], "outputs": ["Status", "K Value", "Lots"], "standard": "", "trigger": "DN issued", "hands": "Cut-panel inspection", "stage": "cutting", "deps": ["q10"]},
  {"id": "q12", "lane": "qa", "col": 8, "title": "Inspect cut panels to AQL", "auto": true, "role": "Cutting QC inspector", "short": "AQL 1.0 on panels, top / middle / bottom layers", "action": "Select MO and table, confirm layers and marker, check bundles, measure panels at top/middle/bottom layers and log fabric and cutting defects.", "menu": "Cut Panel > Cutting (Cutting Form)", "route": "/dashboard/yqms/cut-panel-inspection", "label": "YQMS · Cut-panel inspection", "inputs": ["Date", "MO No", "Table No", "Spread Table", "Plan/Actual Layers", "Marker No", "Cutting by Auto/Manual", "Bundle No", "Bundle Qty", "Measurement points", "Fabric defects", "Cutting defects", "Evidence images"], "outputs": ["Total Inspection Qty", "Pass", "Reject Measurements", "Reject Defects", "Pass Rate"], "standard": "AQL 1.0 (ISO 2859 / ANSI Z1.4 code letters); Double AQL or 100% cut panel check depending on fabric grade", "trigger": "Panels cut", "hands": "Leader decision then SCC or sewing", "stage": "cut-panel inspection", "deps": ["q11"]},
  {"id": "q13", "lane": "qa", "col": 9, "title": "Leader reviews cutting reports", "auto": true, "role": "QA leader", "short": "decides each cutting report with comments", "action": "Review each cutting report, enter decision and leader comments.", "menu": "Cut Panel > Report > Cutting Reports", "route": "/dashboard/yqms/cutting", "label": "YQMS · Cutting reports", "inputs": ["Results filter"], "outputs": ["Results PASS/Pending", "Decision", "Leader Comments"], "standard": "", "trigger": "Cutting inspection submitted", "hands": "Bundles released downstream", "stage": "cut-panel inspection", "deps": ["q12"]},
  {"id": "q14", "lane": "qa", "col": 10, "title": "Approve first output for HT and fusing", "auto": true, "role": "SCC QC + machine operator", "short": "first piece at standard temp, time, pressure", "action": "Set standard temperature, time and pressure, run the first piece, capture reference sample and after-wash images, pass or reject.", "menu": "Cut Panel > SCC > First Output HT / First Output FU", "route": "/dashboard/yqms/first-output-print", "label": "YQMS · First output print", "inputs": ["Machine No", "MO No", "Color", "Temp", "Time", "Pressure", "Reference Sample image", "After Wash image"], "outputs": ["Pass/Reject"], "standard": "Machine standard specs with tolerance", "trigger": "Bundles arrive at SCC", "hands": "Bulk HT/FU run", "stage": "printing/embroidery", "deps": ["q13"]},
  {"id": "q15", "lane": "qa", "col": 11, "title": "Calibrate machines and test daily", "auto": true, "role": "SCC QC", "short": "hourly calibration, stretch & wash tests", "action": "Register machines per time slot, log actual vs standard parameters hourly, run stretch & scratch and washing tests.", "menu": "Cut Panel > SCC > Daily Testing / Daily HT QC / Daily FU QC / Elastic Report", "route": "/dashboard/yqms/first-output-print", "label": "YQMS · First output print", "inputs": ["Time Slot", "Actual Temp/Time/Pressure", "Number of Rejections", "Stretch & Scratch result", "Washing test result"], "outputs": ["Slot result", "SCC Dashboard"], "standard": "Temp/time/pressure tolerance", "trigger": "First output approved", "hands": "HT/EMB inspection", "stage": "printing/embroidery", "deps": ["q14"]},
  {"id": "q16", "lane": "qa", "col": 12, "title": "Inspect HT, embroidery/printing and kangaroo pockets", "auto": true, "role": "SCC QC", "short": "AQL on HT, embroidery, print, kangaroo pocket", "action": "Inspect the batch by AQL sample from total pieces, record defects and measurements, submit result.", "menu": "Cut Panel > SCC > HT Inspection / EMB Report / Kangoroo Pocket", "route": "/dashboard/yqms/embroidery-inspection", "label": "YQMS · Embroidery inspection", "inputs": ["Batch No", "Table No", "Actual Layers", "Total Bundle", "Total Pcs", "Defects"], "outputs": ["Insp. Qty (AQL)", "Defect Rate", "Result"], "standard": "AQL sampling plan; 100% / fixed first output pass if defect rate <= 5%", "trigger": "Daily tests pass", "hands": "Bundle QR registration and sewing", "stage": "printing/embroidery", "deps": ["q15"]},
  {"id": "q17", "lane": "cut", "col": 13, "title": "Register bundles and print QR cards", "auto": true, "role": "Bundle registration clerk", "short": "prints a QR card per bundle; blocks over-plan cut", "action": "For each MO, colour and size create bundle QR cards with bundle quantity for the target department.", "menu": "QR Code > Bundle Registration", "route": "/dashboard/ywip", "label": "YWIP", "inputs": ["Type End/Repack", "Department QC1 Endline/Washing/Sub-con", "MO No", "Line No", "Color", "Size", "Count", "Bundle Qty"], "outputs": ["Bundle QR", "Package No"], "standard": "Actual cut qty must not exceed plan cut qty", "trigger": "Cut panels approved", "hands": "Sewing line and QR scan chain", "stage": "sewing inline/roving", "deps": ["q13", "q16"]},
  {"id": "q34", "lane": "qa", "col": 14, "title": "First output sewing approval gate", "auto": false, "role": "QC inspector + line leader + sewing supervisor; Quality Manager / authorized Sewing Quality Leader approves", "short": "trial 10–20 pieces; check machines, skill and quality before bulk", "action": "Assemble operators, line leader, supervisor and QC. Sew the agreed startup sample, compare to approved sample and tech pack, check critical operations, machine setup, measurements and skills. Hold on any failed check, correct the cause and repeat. Quality Manager / authorized Sewing Quality Leader records name, YHR ID, decision and review note. Failed quality, machine or skill checks stay on hold until corrected and a new trial passes. Sewing supervisor escalates unresolved production/resource issues to the production manager; QA retains quality release authority.", "menu": "YQMS > Sewing > First Output Sewing", "route": "/dashboard/yqms/first-output-sewing", "label": "YQMS · First output sewing", "inputs": ["MO", "Line", "Style", "Approved sample reference", "Sample count", "Failed count", "Machine check", "Skill check", "Defects", "Inspector YHR ID", "Reviewer name and YHR ID", "Review note"], "outputs": ["Hold or pending QA review", "QA decision", "Corrective action", "Repeat trial"], "standard": "Normally 10–20 startup pieces; buyer/factory SOP sets count and tolerances. Not an AQL final inspection.", "trigger": "Line setup, style or significant machine/operator change", "hands": "Approved startup to bulk sewing and end-line QC", "stage": "first-output sewing", "deps": ["q17"]},
  {"id": "q18", "lane": "qa", "col": 14, "title": "Roving and pairing checks on operators", "auto": true, "role": "Roving QC inspector", "short": "scans operator QR; SPI, measurement, quality", "action": "Scan operator QR, check pieces per operation (normal or critical), SPI, measurement and quality; reject parts with defects.", "menu": "Production > QC Inline Roving (Roving / Pairing)", "route": "/dashboard/yqms/qc-roving", "label": "YQMS · QC roving", "inputs": ["Line No", "MO No", "Operation No", "Operator QR", "Inspection Type", "SPI", "Measurement", "Defects", "Images"], "outputs": ["Defect Rate", "Defect Ratio", "Pass Rate", "Positive/Negative measurement rejects"], "standard": "Roving schedule; SPI and measurement tolerance", "trigger": "Line running", "hands": "Coaching of operator; DM #15", "stage": "sewing inline/roving", "deps": ["q34"]},
  {"id": "q19", "lane": "qa", "col": 14, "title": "Check machines for oil stains", "auto": true, "role": "QA inspector", "short": "scans machine QR, photos oil stains", "action": "Scan machine QR codes on the line, photo any oil stain, save the machine-issue report.", "menu": "Production > Machine Issues", "route": "/dashboard/yqms/rolling-qc", "label": "YQMS · Rolling QC", "inputs": ["Order No", "Line No", "Machine No", "Image"], "outputs": ["Total machines with oil stain"], "standard": "", "trigger": "Line running", "hands": "Maintenance; oil-stain report", "stage": "sewing inline/roving", "deps": ["q34"]},
  {"id": "q20", "lane": "qa", "col": 15, "title": "100% end-line garment check", "auto": false, "role": "End-line QC checker", "short": "checks each unique sewn garment; repairs return for reinspection", "action": "Scan each garment ID once, record pass or all defects, contain failures and send to repair. Reinspect the same record; do not double-count it. Escalate to line leader and sewing supervisor, mechanic for machine causes, Quality Manager / authorized Sewing Quality Leader for repeated or unresolved issues; sewing supervisor escalates production/resource issues to production manager. Repair staff return the same piece for QC recheck. Failed rechecks remain in repair or reject; acknowledgement does not release goods. Only pass or recheck pass may proceed to finishing.", "menu": "YQMS > Sewing > QC End Line Checking", "route": "/dashboard/yqms/endline-check", "label": "YQMS · End-line check", "inputs": ["MO", "Line", "Style", "Unique piece ID", "Inspector YHR ID", "Result", "Defects", "Operation", "Machine"], "outputs": ["First pass rate", "DHU", "Repair queue", "Reinspection result", "Role call-outs", "Acknowledgement", "Held repair / reject pieces"], "standard": "100% initial end-line check; buyer-specific defect criteria", "trigger": "Garment sewn after approved startup", "hands": "Repair and reinspection; finishing only for released pieces", "stage": "QC1 end-line", "deps": ["q34", "q18"]},
  {"id": "q21", "lane": "qa", "col": 16, "title": "QA random inspection of QC work", "auto": true, "role": "QA inspector", "short": "re-checks QC's passed goods, grades accuracy", "action": "Scan the QC inspector QR, re-check a sample after QC, classify defects minor/major/critical to grade QC accuracy.", "menu": "Production > QA Random Inspection", "route": "/dashboard/yqms/inline-audit", "label": "YQMS · Inline audit", "inputs": ["Report Type", "QC Inspector QR", "MO No", "Line No", "Total Checked Qty", "Defects"], "outputs": ["Accuracy", "Grade", "Total Defect Points"], "standard": "AQL sampling plan (code letter, sample size, Ac/Re)", "trigger": "QC1 passed goods", "hands": "QC coaching; QA-QC report", "stage": "QC1 end-line", "deps": ["q20"]},
  {"id": "q22", "lane": "qa", "col": 15, "title": "Subcontract QC1 and output", "auto": true, "role": "Sub-con QC / QA", "short": "checks subcontract output with a QA sample", "action": "Record checked qty and defects at subcontract factories plus QA sample, and daily output per process.", "menu": "Production > Sub Con QC1; Outsource Output Monitoring", "route": "/dashboard/yqms/offline-audit", "label": "YQMS · Offline audit", "inputs": ["Factory", "Line No", "MO", "Color", "Checked Qty", "Defects", "QA Sample"], "outputs": ["QC Defect Rate", "QA Rate", "Output Summary"], "standard": "", "trigger": "Sub-con production", "hands": "Sub-Con QC1 Dashboard", "stage": "QC1 end-line", "deps": ["q17"]},
  {"id": "q23", "lane": "wash", "col": 16, "title": "Scan bundles through washing", "auto": true, "role": "Washing operator", "short": "scans bundle QR in and out of washing", "action": "Scan the bundle QR in/out of washing.", "menu": "QR Code > Washing", "route": "/dashboard/ywip", "label": "YWIP", "inputs": ["Bundle QR"], "outputs": ["Pass Qty (Wash)"], "standard": "", "trigger": "QC1 passed", "hands": "QC washing inspection", "stage": "washing", "deps": ["q20"]},
  {"id": "q24", "lane": "qa", "col": 17, "title": "Inspect before and after wash", "auto": true, "role": "Washing QC", "short": "before / after wash vs DT specs, hand feel, pilling", "action": "Select wash type and report type, inspect the sampled garments, measure against DT specs, rate hand feel, fiber and pilling.", "menu": "Washing > QC Washing Inspection; Select DT Specs", "route": "/dashboard/yqms/finishing-inspection", "label": "YQMS · Finishing inspection", "inputs": ["MO No", "Washing Type", "Report Type SOP/First Output/Inline", "Before/After Wash", "Estimate Wash Qty", "Sample %", "Measurements", "Defects", "Hand feel", "Pilling"], "outputs": ["Defect Result", "Measurement result", "Overall Pass/Fail"], "standard": "Sample 20/30/50/100% of wash qty; DT spec tolerances", "trigger": "Garments washed", "hands": "QC2; Washing Dashboard", "stage": "washing", "deps": ["q23"]},
  {"id": "q25", "lane": "qa", "col": 18, "title": "Lab-test washed garments", "auto": true, "role": "Lab technician / verify clerk", "short": "lab-tests washed garments vs brand max shrinkage", "action": "Create a lab report (garment wash, pulling, HT, printing tests) for style/colour/size and record pass/fail.", "menu": "Washing > Lab Testing", "route": "/dashboard/yqms/report", "label": "YQMS · Reports", "inputs": ["Report Type", "Style", "Color", "Factory", "Size", "Images"], "outputs": ["Pass/Fail", "Lead time"], "standard": "Brand max shrinkage %", "trigger": "Wash first output", "hands": "Lab Testing Dashboard", "stage": "washing", "deps": ["q24"]},
  {"id": "q26", "lane": "qa", "col": 19, "title": "Inspect garments at QC2", "auto": true, "role": "QC2 inspector", "short": "inspects each garment; prints a defect card", "action": "Scan the bundle QR, inspect each garment, pass good pieces and select defects for rejects; print defect cards.", "menu": "QR Code > QC2 Inspection", "route": "/dashboard/yqms/fin-check", "label": "YQMS · Fin check", "inputs": ["Bundle QR", "Defect selection per garment"], "outputs": ["Task 54 Pass", "Task 84 Reject", "Defect card", "Pass Rate", "Defect Rate"], "standard": "QC2 defect master", "trigger": "Washing done", "hands": "Repair tracking / OPA", "stage": "QC2", "deps": ["q24"]},
  {"id": "q27", "lane": "sew", "col": 20, "title": "Repair and re-inspect rejects", "auto": true, "role": "Repair team + QC2", "short": "repairs on the defect card, back to QC2", "action": "Scan the defect card, track the repair until completed, return the garment for re-inspection.", "menu": "QR Code > Defect Tracking", "route": "/dashboard/yqms/fin-check", "label": "YQMS · Fin check", "inputs": ["Defect card QR"], "outputs": ["In Progress", "Completed", "Reworking #", "Pass Return / Reject Return"], "standard": "", "trigger": "QC2 reject", "hands": "QC2 re-inspection or B-grade", "stage": "QC2", "deps": ["q26"]},
  {"id": "q28", "lane": "qa", "col": 21, "title": "Grade unrepairable garments", "auto": true, "role": "QC2 leader", "short": "confirms B-grade stock; records B/C grade", "action": "Confirm B-grade garments into B-grade stock and record B/C grade defects at QC1 or QC2.", "menu": "QR Code > B-Grade Defects / B-Grade Stock; BC Grade Defect Tracking", "route": "/dashboard/yqms/fin-check", "label": "YQMS · Fin check", "inputs": ["Defect card", "Location QC1/QC2", "Line", "Table", "Order", "Color"], "outputs": ["B-Grade Qty", "A/B/C grade qty"], "standard": "A = passed, B = rework/second, C = cut-panel defect", "trigger": "Repair failed", "hands": "B-grade stock; BC dashboard", "stage": "QC2", "deps": ["q27"]},
  {"id": "q29", "lane": "fin", "col": 21, "title": "Scan through OPA", "auto": true, "role": "OPA operator", "short": "scans bundles through OPA", "action": "Scan bundles through the OPA station.", "menu": "QR Code > OPA", "route": "/dashboard/ywip", "label": "YWIP", "inputs": ["Bundle QR", "OPA Task"], "outputs": ["Pass Qty (OPA)"], "standard": "", "trigger": "QC2 passed", "hands": "Ironing", "stage": "OPA", "deps": ["q26"]},
  {"id": "q30", "lane": "fin", "col": 22, "title": "Scan through ironing", "auto": true, "role": "Ironing operator", "short": "scans bundles through ironing", "action": "Scan bundles through ironing.", "menu": "QR Code > Ironing", "route": "/dashboard/yqms/ironing-inspection", "label": "YQMS · Ironing inspection", "inputs": ["Bundle QR"], "outputs": ["Pass Qty (Iron)"], "standard": "", "trigger": "OPA done", "hands": "After-ironing inspection", "stage": "ironing", "deps": ["q29"]},
  {"id": "q31", "lane": "qa", "col": 23, "title": "Inspect after ironing", "auto": true, "role": "Finishing QC", "short": "AQL sample after ironing, measures to spec", "action": "Inspect an AQL sample after ironing and measure after-wash points against spec.", "menu": "Finishing > After Ironing; QC AW Washing", "route": "/dashboard/yqms/ironing-inspection", "label": "YQMS · Ironing inspection", "inputs": ["MO No", "Ironing Type", "Report Type", "Before/After Iron", "Iron Qty", "Measurements", "Defects"], "outputs": ["Checked Qty (AQL)", "Measurement Pass Rate", "Overall Result"], "standard": "AQL sample; measurement tolerance", "trigger": "Ironed", "hands": "Humidity check", "stage": "ironing", "deps": ["q30"]},
  {"id": "q32", "lane": "qa", "col": 24, "title": "Check garment moisture", "auto": true, "role": "Finishing QC", "short": "Aquaboy % RH top / middle / bottom; leader approves", "action": "Take Aquaboy readings at top, middle and bottom on body and rib before the dry room, photo and save.", "menu": "Finishing > Humidity Inspection", "route": "/dashboard/yqms/aquaboy", "label": "YQMS · Aquaboy", "inputs": ["Factory Style No", "Sub-Con Factory", "Color", "Aquaboy Reading Spec % RH", "Before Dry Room", "Top/Middle/Bottom readings"], "outputs": ["Body/Rib Pass/Fail"], "standard": "Aquaboy reading spec (% RH)", "trigger": "Ironed", "hands": "Leader approval in Humidity Report; packing", "stage": "humidity", "deps": ["q31"]},
  {"id": "q33", "lane": "fin", "col": 25, "title": "Scan through packing", "auto": true, "role": "Packing team", "short": "scans into packing, loads the packing list", "action": "Scan bundles into packing and load the buyer packing list.", "menu": "QR Code > Packing; Process > Upload Packing List", "route": "/dashboard/yqms/packing-inspection", "label": "YQMS · Packing inspection", "inputs": ["Bundle QR", "Packing Task", "Packing list"], "outputs": ["Pass Qty (Pack)"], "standard": "", "trigger": "Humidity pass", "hands": "Final QA", "stage": "packing", "deps": ["q32"]},
  {"id": "q35", "lane": "qa", "col": 26, "title": "Interim, pre-final and final inspection", "auto": true, "role": "QA inspector", "short": "interim, pre-final, final on the AQL sample", "action": "Inspect the AQL sample of packed goods incl. cartons, record defects by category and severity, conclude.", "menu": "QAssure > Inspection", "route": "/dashboard/yqms/final-inspection", "label": "YQMS · Final inspection", "inputs": ["Order No", "Inspection Type First/Re-Inspection", "Cartons", "Defects (minor/major/critical)", "Measurements", "Photos"], "outputs": ["Sample Size", "Defect Qty", "QA Status", "Resubmission"], "standard": "AQL method per template", "trigger": "Packing complete", "hands": "Leader decision", "stage": "QAssure/final", "deps": ["q33"]},
  {"id": "q36", "lane": "qa", "col": 27, "title": "Leader decision on QA reports", "auto": true, "role": "QA leader", "short": "Approved / Rejected / Pending; rejects re-inspected", "action": "Review the report and set the leader decision; rejected lots go for rework and re-inspection.", "menu": "QAssure > Reports", "route": "/dashboard/yqms/pre-final", "label": "YQMS · Pre-final", "inputs": ["Leader Decision"], "outputs": ["Approved", "Rejected", "Pending"], "standard": "", "trigger": "QA report submitted", "hands": "Shipment / 3rd-party inspection", "stage": "QAssure/final", "deps": ["q35"]},
  {"id": "q37", "lane": "qa", "col": 28, "title": "Record 3rd-party and buyer inspections", "auto": true, "role": "QA leader", "short": "records 3rd-party and buyer results vs ours", "action": "Record the external inspector's result and the buyer-format report against the QA report.", "menu": "Audit > 3rd Party Inspection / Buyer Report", "route": "/dashboard/yqms/buyer-final", "label": "YQMS · Buyer final", "inputs": ["Inline/Final/Re-Inspection", "Insp. Qty", "Sample Size", "Reject Qty by 3rd party", "Actual Total Reject", "Defects", "PO No"], "outputs": ["Actual Result", "Conformed / Not conformed / Pending-Hold"], "standard": "Buyer AQL", "trigger": "Final QA approved", "hands": "Shipment release", "stage": "QAssure/final", "deps": ["q36"]},
  {"id": "q38", "lane": "qa", "col": 29, "title": "Monitor dashboards and QMS TV", "auto": true, "role": "QA manager / leaders", "short": "DM #1–#18 + QMS TV; acts on worst lines", "action": "Review live KPIs on the TV and act on worst lines, top defects and delays.", "menu": "DM Dashboard (DM #1-#18, BC Grade, DM #ALL); Analytics > Live Dashboard", "route": "/dashboard/yqms/dashboard", "label": "YQMS · Dashboard", "inputs": [], "outputs": ["Defect Rate", "Pass Rate", "Worst Line/MO", "Top Issue", "Minor/Major/Critical"], "standard": "", "trigger": "Data from all stages", "hands": "Daily quality meeting", "stage": "consolidation/TV", "deps": ["q37"]},
  {"id": "q39", "lane": "qa", "col": 30, "title": "Audit, train and test", "auto": true, "role": "QA manager / auditor / trainer", "short": "audits, training and exams for QC staff", "action": "Score factory and subcontractor audits, schedule training and run exams for QC staff.", "menu": "Process > QMS Audit / YQMS Training / YQMS Exam", "route": "/dashboard/yqms/report", "label": "YQMS · Reports", "inputs": ["Audit requirements", "Level 1-4", "Training topics", "Exam questions"], "outputs": ["Total Score Achieved", "Training progress"], "standard": "Must-have items reject the audit if not OK", "trigger": "Periodic", "hands": "Continuous improvement", "stage": "consolidation/TV", "deps": ["q38"]},
];

const FABRIC_AUTHORITY = "YHR assignment gap: no Fabric QC Supervisor role or verified employee is assigned. Warehouse · Fabric Quality Leader and Fabric Inspection & Cutting Quality Leader are planning roles with unassigned employee IDs. The checker / inspector performs and records the inspection. Fabric quality disposition belongs to the Quality Manager or designated authorized human QA. Warehouse supervisor / leader titles and simulated YHR employee numbers do not grant quality release authority. Confirm named owner, line / shift, delegated scope and backup with YHR and the factory.";
const fabricInspectionRoles = (q) => [
  R(q.id === "q6" ? "Quality Manager / designated authorized QA" : q.role, "qa", q.action),
  R("Fabric Inspection & Cutting Quality Leader", "qa", "Planning role; employee assignment pending. Coordinates inspector coverage and report follow-up after YHR / factory confirmation."),
  R("Warehouse · Fabric Quality Leader", "qa", "Planning role; employee assignment pending. Coordinates warehouse containment and quality follow-up without assumed release authority."),
  R("Warehouse supervisor / warehouse leader", "fc", "Keeps held lots segregated, coordinates handling and stock records; does not authorize quality release by warehouse title."),
  R("Quality Manager / designated authorized QA", "qa", "Reviews inspector evidence and lab results and records lot hold, release or rejection within confirmed approval scope. Escalates supplier discrepancies for follow-up."),
];
const fabricArrivalRoles = (q) => [
  R("Senior Quality Supervisor", "qa", "Coordinates the warehouse quality leader and inspection coverage; escalates unresolved quality risks to the Quality Manager."),
  R(QMS_AREAS.find(a => a.title === "Warehouse · Fabric Quality Leader").title, "qa", "Checks receiving evidence, lot identity and quality status; assigns quality checks and keeps unreviewed material identified pending inspection and disposition."),
  R("Fabric warehouse supervisor", "fc", "Arranges receiving space, unloading manpower and safe movement; reconciles shortages or damage with the clerk and quality leader."),
  R("Fabric warehouse workers", "fc", "Unload and count rolls by lot, check visible damage, segregate suspect rolls and place them in the assigned receiving area."),
  R("Forklift driver", "ytm", "Checks forklift readiness and moves loads safely to the assigned receiving area; reports equipment problems to maintenance."),
  R("Warehouse clerk", "fc", "Matches MPO, invoice, container and lots; records GRN, roll barcodes, quantities and bin locations in Fabric receiving."),
  R("Fabric quality checker / assigned QA auditor", "qa", "Records receiving discrepancies and inspection evidence; follows the warehouse quality leader’s assignment. Inspection and lot-release decisions follow the fabric inspection process."),
  R("Shipping officer / MRP officer", "ship", "Confirms arrival slot and supplier documents; follows up transport or supplier discrepancies."),
  R(q.role, q.lane, q.action),
];
const QMS_STAGE_GROUPS = [
  { name: "Pre-production", stages: ["pre-production"] },
  { name: "Fabric & warehouse", stages: ["fabric arrival", "fabric inspection", "warehouse", "relaxing"] },
  { name: "Cut", stages: ["cutting planning", "cutting", "cut-panel inspection"] },
  { name: "Decoration", stages: ["printing/embroidery"] },
  { name: "Sewing", stages: ["first-output sewing", "sewing inline/roving", "QC1 end-line"] },
  { name: "Finishing & packing", stages: ["washing", "QC2", "repair", "grading", "OPA", "ironing", "humidity", "packing"] },
  { name: "Final inspection & loading", stages: ["QAssure/final", "shipping"] },
  { name: "Reporting & improvement", stages: ["consolidation/TV"] },
];
const QMS = {
  kind: "timeline",
  ruler: false,
  px: 190,
  title: "Quality Management · QMS",
  summary: "Inspector evidence on A4 portrait pads → QC leader desktop review → supervisor / manager disposition → controlled downstream release. Employee reporting lines come from the YHR QC / QA organisation. Buyer plans and current SOPs govern sampling and acceptance.",
  lanes: ["ypi", "fc", "cut", "qa", "sew", "wash", "fin", "ship"],
  days: 31,
  phases: [
    { d0: 0, d1: 3, label: "Fabric arrival" }, { d0: 3, d1: 5, label: "Inspection & lab" }, { d0: 5, d1: 7, label: "Relax & issue" },
    { d0: 7, d1: 10, label: "Cutting & cut panels" }, { d0: 10, d1: 13, label: "SCC · HT / print / embroidery" },
    { d0: 13, d1: 16, label: "Bundles · sewing · QC1" }, { d0: 16, d1: 19, label: "Washing" }, { d0: 19, d1: 22, label: "QC2 · repair · grading" },
    { d0: 22, d1: 26, label: "Ironing · humidity · packing" }, { d0: 26, d1: 29, label: "QAssure · final · buyer" }, { d0: 29, d1: 31, label: "Dashboards & audits" },
  ],
  acts: [
    ...["techpack", "pp", "pilot"].map((id, index) => { const source = ORDER.acts.find(a => a.id === id); return { ...source, id: `qpre${index}`, stage: "pre-production", d0: index, d1: index + 1, deps: index ? [`qpre${index - 1}`] : [], hands: "Approved references and pilot findings to area quality leaders and production setup" }; }),
    ...QMS_STEPS.map((q, i) => ({
      id: q.id, lane: q.lane, title: q.title, d0: q.col, d1: q.col + 1, step: i + 1, stage: q.stage,
      by: q.auto ? Y(q.role, q.short) : H(q.role, q.short),
      screen: [q.label, q.route], menu: q.menu,
      roles: q.stage === "fabric arrival" ? fabricArrivalRoles(q) : q.stage === "fabric inspection" ? fabricInspectionRoles(q) : q.id === "q34" || q.id === "q20" ? sewingRoles(q.id === "q34") : [R(q.role, q.lane, q.action)],
      authority: ["fabric arrival", "fabric inspection"].includes(q.stage) ? FABRIC_AUTHORITY : q.id === "q34" || q.id === "q20" ? SEWING_AUTHORITY : q.lane === "qa" ? "YHR QC checker → QC Leader → QC Supervisor → Manager · QC → General Manager. Use the current employee reporting chain; human inspection and release decisions stay with authorised people." : undefined,
      inputs: q.inputs.join(", ") || "—", outputs: q.outputs.join(", ") || "—",
      standard: q.standard, trigger: q.trigger, hands: q.hands, deps: q.deps,
    })),
    { id: "q40", lane: "ship", title: "Shipment release", d0: 29, d1: 30, step: 40, stage: "shipping",
      by: H("Shipping officer", "takes the approved goods into export"), screen: ["Shipping · Request", "/dashboard/shipping/request"],
      roles: [R("QA leader", "qa", "Final QA approved; buyer result conformed"), R("Shipping officer", "ship", "Books export and ex-factory — Order → Ship continues")],
      inputs: "Approved final + buyer result", outputs: "Export & ex-factory", trigger: "Final QA approved", hands: "Order → Ship: Export & ex-factory", deps: ["q37"] },
  ],
};

/* YQMS · SOP — the same page the SOP Director shows for Quality, but entered
 * from the QC workspace, so the topics on the left are the workspace's own
 * stages (Pre Production → Reporting & Compliance) instead of the departments.
 * Fabric arrival, inspection, warehouse and relaxing sit under Pre Production:
 * they run before cutting and the workspace has no fabric group of its own. */
const QC_STAGE_GROUPS = [
  { name: "Pre Production", stages: ["pre-production", "fabric arrival", "fabric inspection", "warehouse", "relaxing"] },
  { name: "Cut", stages: ["cutting planning", "cutting", "cut-panel inspection"] },
  { name: "Decoration", stages: ["printing/embroidery"] },
  { name: "Sewing", stages: ["first-output sewing", "sewing inline/roving", "QC1 end-line"] },
  { name: "Finishing & Packing", stages: ["washing", "QC2", "repair", "grading", "OPA", "ironing", "humidity", "packing"] },
  { name: "Final Inspection", stages: ["QAssure/final", "shipping"] },
  { name: "Reporting & Compliance", stages: ["consolidation/TV"] },
];
const QC_TOPICS = QC_STAGE_GROUPS
  .map(group => {
    const ids = QMS.acts.filter(a => group.stages.includes(a.stage)).map(a => a.id);
    // Each topic lists the QC workspace screens filed under it. A screen is tied
    // to the SOP steps that open it; where no step does yet, the screen falls
    // back to its whole stage and says so rather than lighting nothing.
    const cards = (YQMS_CARDS.groups.find(g => g.label === group.name)?.cards || []).map(card => {
      const own = QMS.acts.filter(a => a.screen?.[1] === card.action).map(a => a.id);
      return { title: card.title, action: card.action, ids: own.length ? own : ids, stageOnly: !own.length, topic: group.name };
    });
    return { name: group.name, ids, cards };
  })
  .filter(topic => topic.ids.length);

// Order (Gamini 2026-10-06): overview first, production modules in flow
// sequence, then the support departments, Accounting last.
const PROCESSES = [
  { id: "order", name: "Order → Ship", sub: "Merchandising to shipping", flow: ORDER },
  { id: "dp", name: "4DP · Planning", flow: ORDER, focus: ["dp"] },
  { id: "ypi", name: "YPI · Merchandising", flow: ORDER, focus: ["sales", "ypi"] },
  { id: "mrp", name: "MRP · Materials", flow: ORDER, focus: ["mrp"] },
  { id: "fc", name: "FC · Fabric Center", flow: ORDER, focus: ["fc"] },
  { id: "ie", name: "CE · IE", flow: ORDER, focus: ["ce"] },
  { id: "prod", name: "Production", sub: "Cut · sew · finish · pack", flow: ORDER, focus: ["prod"] },
  { id: "qa", name: "Quality Management", sub: "QMS · 39 steps", flow: QMS },
  { id: "ytm", name: "YTM · Maintenance", flow: ORDER, focus: ["ytm"] },
  { id: "ytmshop", name: "YTM Shop", flow: YTM_SHOP },
  { id: "hr", name: "HR", flow: HR },
  { id: "admin", name: "Admin", flow: ADMIN },
  { id: "csr", name: "CSR", sub: "Digital audit · 27 steps", flow: CSR },
  { id: "ship", name: "Shipping & E-government", flow: ORDER, focus: ["ship"] },
  { id: "acct", name: "Accounting & Billing", sub: "Payroll cycle", flow: ACCT },
];

// Agent navigation keeps the authored SOPs underneath their owning module.
const AGENT_ORDER = ["acct", "hr", "admin", "csr", "ship", "mrp", "qa", "prod", "ie", "ytm", "dp", "ypi", "fc"];
const AGENT_NAMES = { acct: "Accounting & Billing", hr: "YHR", admin: "Admin", csr: "CSR", ship: "Shipping & E-government", mrp: "MRP", qa: "YQMS", prod: "Production · YWIP", ie: "CE · IE", ytm: "YTM", dp: "4DP", ypi: "YPI", fc: "FC" };
const agentChildren = (proc) => {
  const acts = proc.focus ? proc.flow.acts.filter(a => proc.focus.includes(a.lane)) : proc.flow.acts;
  if (proc.id === "qa") return QMS_STAGE_GROUPS.map(group => ({ name: group.name, ids: acts.filter(a => group.stages.includes(a.stage)).map(a => a.id) })).filter(group => group.ids.length);
  const groups = new Map();
  acts.forEach(a => { const key = a.stage || a.screen?.[0] || a.title; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(a.id); });
  return Array.from(groups, ([name, ids]) => ({ name, ids }));
};
const AGENT_PROCESSES = AGENT_ORDER.map(id => { const proc = PROCESSES.find(p => p.id === id); return { ...proc, name: AGENT_NAMES[id], children: [...agentChildren(proc), ...(id === "ytm" ? [{ name: "YTM Shop", processId: "ytmshop" }] : [])] }; });

/* ---------- who-does-it line ---------- */
function ByLine({ by, size = 14, lines = 2 }) {
  const {text}=useSopLanguage();
  return (
    <div className="text-slate-300" style={{ fontSize: size, lineHeight: `${size + 3}px`, display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
      <span className="font-semibold text-slate-100">{text(by.actor)}</span> {text(by.does)}
    </div>
  );
}
function ByIcon({ auto, size = 14 }) {
  return auto
    ? <img src="/assets/modules-image/yai2.png" alt="Yai" title="Done by Yai / a PA" className="rounded-full flex-shrink-0 object-cover" style={{ width: size, height: size }} />
    : <span title="Done by a person" className="rounded-full flex-shrink-0 flex items-center justify-center bg-slate-200 text-slate-800" style={{ width: size, height: size }}><User size={size - 4} /></span>;
}

/* ---------- timeline layout ---------- */
const PX = 14, LABEL_W = 210, HEAD_H = 104, BOX_W = 260, BOX_H = 112, TRACK_H = 120, PAD = 10;

const isFabricInspection = a => a.id === "inspect" || a.id === "q4";
function layoutTimeline(flow, pixelsPerHour = 32, orderDate = factoryToday(), publicHolidays = [], cardHeights = {}) {
  const axis = flow.ruler === false ? null : buildWorkingAxis(flow.days, pixelsPerHour, orderDate, publicHolidays);
  const px = flow.px || PX, pos = {}, lanes = [];
  const at = axis ? axis.at : day => day * px;
  let y = 0, width = axis ? axis.width : flow.days * px;
  flow.lanes.forEach(lane => {
    const tracks = [], items = flow.acts.filter(a => a.lane === lane).sort((a,b) => a.d0-b.d0);
    items.forEach(a => {
      const x = at(a.d0), dur = flow.px ? px-14 : Math.max(at(a.d1)-x,6);
      const w = isFabricInspection(a) ? 1140 : axis ? Math.max(BOX_W, Math.min(dur, 300)) : Math.max(dur,flow.px ? 0 : BOX_W), h = isFabricInspection(a) ? (cardHeights[a.id] || 1390) : BOX_H;
      let t = tracks.findIndex(track => track.end+8 <= x);
      if(t<0){t=tracks.length;tracks.push({end:0,height:BOX_H});}
      tracks[t].end=x+w; tracks[t].height=Math.max(tracks[t].height,h);
      pos[a.id]={x,w,h,dur,track:t};width=Math.max(width,x+w);
    });
    const offsets=[];let height=PAD;
    tracks.forEach(track=>{offsets.push(height);height+=track.height+8;});
    items.forEach(a=>{pos[a.id].y=y+offsets[pos[a.id].track];});
    const h=Math.max(BOX_H+PAD*2,height+PAD-8);lanes.push({lane,y,h});y+=h;
  });
  return {pos,lanes,height:y,width,px,axis,at};
}

function Timeline({ flow, focus, related, sel, onSel, selectedRole, onRoleSelect }) {
  const {text,language} = useSopLanguage();
  const [cardHeights,setCardHeights]=useState({});
  const measureCard=(id,height)=>setCardHeights(current=>current[id]===height?current:{...current,[id]:height});
  const pixelsPerHour = 32;
  const orderDate = flow.orderDate || factoryToday();
  const publicHolidays = useMemo(() => flow.publicHolidays || [], [flow.publicHolidays]);
  const L = useMemo(() => layoutTimeline(flow, pixelsPerHour, orderDate, publicHolidays, cardHeights), [flow, pixelsPerHour, orderDate, publicHolidays, cardHeights]);
  const dim = (lane) => focus && !focus.includes(lane);
  // related = the steps that open the chosen QC screen, plus the steps that
  // feed them and the steps they feed. Everything else stays on screen, dimmed.
  const rank = (id) => !related ? 2 : related.core.has(id) ? 2 : related.near.has(id) ? 1 : 0;
  const byId = useMemo(() => Object.fromEntries(flow.acts.map((a) => [a.id, a])), [flow]);

  const arrows = [];
  flow.acts.forEach((b) => (b.deps || []).forEach((aid) => {
    const a = byId[aid], pa = L.pos[aid], pb = L.pos[b.id];
    if (!a || !pa || !pb) return;
    let d;
    if (pb.x >= pa.x + pa.w - 4) {
      // B starts after A's box: right edge → left edge
      const x1 = pa.x + pa.w, y1 = pa.y + pa.h / 2, x2 = pb.x, y2 = pb.y + pb.h / 2, dx = Math.max(16, (x2 - x1) / 2);
      d = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
    } else {
      // overlapping in time: drop from A's edge onto B's top / bottom
      const down = pb.y > pa.y;
      const x2 = pb.x + 14, x1 = Math.min(Math.max(x2, pa.x + 14), pa.x + pa.w - 14);
      const y1 = down ? pa.y + pa.h : pa.y, y2 = down ? pb.y : pb.y + pb.h, dy = (y2 - y1) / 2;
      d = `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`;
    }
    const cross = a.lane !== b.lane;
    const hot = !!sel && (sel === aid || sel === b.id);
    const faded = (focus && dim(a.lane) && dim(b.lane)) || (sel && !hot) || (related && (!rank(aid) || !rank(b.id)));
    arrows.push({ key: `${aid}>${b.id}`, d, color: cross ? DEPTS[a.lane].color : "#64748b", marker: cross ? a.lane : "same", hot, faded, cross });
  }));

  return (
    <div>

    <div className="flex rounded-xl border border-white/10 bg-slate-950/40 overflow-hidden">
      <div className="flex-shrink-0 border-r border-white/10" style={{ width: LABEL_W }}>
        <div style={{ height: HEAD_H }} className="border-b border-white/10 px-2 flex items-end pb-1 text-base uppercase tracking-wider text-slate-500">{text("Department")}</div>
        {L.lanes.map((ln) => (
          <div key={ln.lane} style={{ height: ln.h }} className={`px-2 flex items-center border-b border-white/5 ${dim(ln.lane) ? "opacity-40" : ""}`}>
            <span className="text-lg font-bold leading-snug" style={{ color: DEPTS[ln.lane].color }}>{text(DEPTS[ln.lane].label)}</span>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto flex-1">
        <div className="relative" style={{ width: L.width + BOX_W, height: HEAD_H + L.height }}>
          {flow.phases.map((p) => (
            <div key={p.label} className="absolute top-0 text-sm text-slate-300 border-l border-white/10 px-1 truncate" style={{ left: L.at(p.d0), width: L.at(p.d1) - L.at(p.d0), height: 18 }}>{p.label}</div>
          ))}
          {flow.ruler === false && flow.phases.map((p) => (
            <div key={`l${p.label}`} className="absolute border-l border-white/10" style={{ left: p.d0 * L.px, top: 18, height: HEAD_H + L.height - 18 }} />
          ))}
          {L.axis && L.axis.days.map((day, index) => <div key={`shift-${index}`} className="absolute border-l border-slate-600" style={{left:day.x,top:18,width:day.width,height:HEAD_H+L.height-18}}>
            <div title={`${day.weekday} ${day.dateLabel}${day.publicHoliday ? " · Public holiday (non-working)" : day.off ? " · Non-working day" : ""}`} className={`h-8 overflow-hidden whitespace-nowrap px-2 text-base font-semibold ${day.off ? "text-slate-500" : "text-emerald-200"}`}>{`D${day.calendarDay} · ${day.weekday}${day.publicHoliday ? " · HOLIDAY" : day.off ? " · OFF" : ""} · ${day.dateLabel}`}</div>
            {day.off ? <div className="absolute inset-x-0 bottom-0 top-8 bg-slate-500/10" /> : day.segments.map(segment => <div key={segment.key} className="absolute top-8 bottom-0 border-l border-white/10" style={{left:segment.x-day.x,width:segment.width,background:segment.work?undefined:"#a1620714"}}><div title={segment.label} className="h-12 overflow-hidden whitespace-nowrap px-2 py-2 text-base text-white" style={{background:segment.color}}>{segment.key === "morning" ? `4h ${text("Morning")}` : segment.key === "lunch" ? `1h ${text("Lunch")}` : segment.key === "afternoon" ? `4h ${text("Afternoon")}` : `2h ${text("OT")}`}</div></div>)}
          </div>)}
          <div className="absolute left-0 right-0 border-b border-white/10" style={{ top: HEAD_H }} />
          {L.lanes.map((ln) => (
            <div key={ln.lane} className="absolute left-0 right-0 border-b border-white/5" style={{ top: HEAD_H + ln.y + ln.h }} />
          ))}

          <svg className="absolute left-0 pointer-events-none" style={{ top: HEAD_H, zIndex: 1 }} width={L.width + BOX_W} height={L.height}>
            <defs>
              {Object.entries(DEPTS).map(([k, v]) => (
                <marker key={k} id={`sop-ah-${k}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill={v.color} />
                </marker>
              ))}
              <marker id="sop-ah-same" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#64748b" /></marker>
            </defs>
            {arrows.map((ar) => (
              <path key={ar.key} d={ar.d} fill="none" stroke={ar.color} strokeWidth={ar.hot ? 2.2 : 1.3}
                strokeDasharray={ar.cross ? undefined : "3 3"} opacity={ar.faded ? 0.12 : ar.hot ? 1 : 0.55}
                markerEnd={`url(#sop-ah-${ar.marker})`} />
            ))}
          </svg>

          {flow.acts.map((a) => {
            const p = L.pos[a.id], c = DEPTS[a.lane].color, on = sel === a.id, r = rank(a.id);
            if (isFabricInspection(a)) return <section key={a.id} aria-label="Fabric inspection responsibilities" className={`absolute rounded-2xl overflow-hidden transition-opacity ${r === 1 ? "opacity-50" : r === 0 ? "opacity-[0.14]" : ""}`} style={{left:p.x,top:HEAD_H+p.y,width:p.w,height:p.h,zIndex:2,border:`5px solid ${activityMatchesRole(a, selectedRole) ? "#eab308" : c}`,background:"white"}}><FabricInspectionJobCard title={a.title} selectedRole={selectedRole} onRoleSelect={onRoleSelect} onHeight={height=>measureCard(a.id,height)} /></section>;
            return (
              <button key={a.id} onClick={() => onSel(a.id)} title={flow.ruler === false ? `${a.step}. ${a.title}` : `${a.title} · Working day ${a.d0}–${a.d1}`}
                className={`absolute text-left rounded-lg overflow-hidden transition-opacity ${dim(a.lane) ? "opacity-30" : ""} ${r === 1 ? "opacity-50" : r === 0 ? "opacity-[0.14]" : ""}`}
                style={{ left: p.x, top: HEAD_H + p.y, width: p.w, height: BOX_H, zIndex: 2, background: on ? "#334155" : "#1e293b", boxShadow: activityMatchesRole(a, selectedRole) ? "0 0 0 4px #eab308" : on ? `0 0 0 2px ${c}` : `inset 0 0 0 1px ${c}66` }}>
                <div className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: c }} />
                <div className="pl-3 pr-2 pt-2">
                  <div className="flex items-center gap-1">
                    <ByIcon auto={a.by.auto} size={18} />
                    <span className="text-base font-bold leading-snug" style={{ color: c }}>{a.title}</span>
                  </div>
                  <ByLine by={a.by} size={14} />
                </div>
                <div className="absolute bottom-0 left-0 h-[3px]" style={{ width: Math.min(p.dur,p.w), background: c }} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
    </div>
  );
}

function Cycle({ flow, sel, onSel, go }) {
  const loopIdx = flow.acts.findIndex((a) => a.id === flow.loopTo);
  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-y-3">
        {flow.acts.map((a, i) => {
          const c = DEPTS[a.lane].color, on = sel === a.id;
          return (
            <React.Fragment key={a.id}>
              <button onClick={() => onSel(a.id)} className="w-48 text-left rounded-xl p-3 border transition hover:brightness-125"
                style={{ background: on ? `${c}30` : "#1e293b", borderColor: on ? c : "rgba(255,255,255,0.1)", borderLeft: `4px solid ${c}` }}>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center" style={{ background: c, color: "#0f172a" }}>{i + 1}</span>
                  <span className="text-[10px] uppercase tracking-wide" style={{ color: c }}>{DEPTS[a.lane].label}</span>
                </div>
                <div className="text-[13px] font-semibold text-slate-100 mt-1.5 leading-snug">{a.title}</div>
                <div className="flex items-start gap-1.5 mt-1.5">
                  <ByIcon auto={a.by.auto} size={14} />
                  <ByLine by={a.by} size={11} lines={3} />
                </div>
                <div className="text-[10.5px] mt-1.5" style={{ color: c }}>↗ {a.screen[0]}</div>
              </button>
              {i < flow.acts.length - 1 && <div className="flex items-center px-1.5 text-slate-500 text-lg">→</div>}
            </React.Fragment>
          );
        })}
      </div>
      {loopIdx >= 0 && (
        <div className="mt-3 inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-3 py-1">
          ↻ repeats {flow.loopLabel} — back to step {loopIdx + 1}: {flow.acts[loopIdx].title}
        </div>
      )}
      {flow.side && (
        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Any time, on the phone</div>
          <div className="flex flex-wrap gap-2">
            {flow.side.map((s) => (
              <button key={s.title} onClick={() => go(s.screen[1])} className="text-left rounded-xl bg-slate-800 border border-white/10 p-3 w-60 hover:bg-slate-700">
                <div className="text-sm font-semibold">{s.title}</div>
                <div className="text-xs text-slate-400 mt-1">{s.body}</div>
                <div className="text-[11px] text-emerald-300 mt-1">↗ {s.screen[0]}</div>
              </button>
            ))}
          </div>
        </div>
      )}
      {flow.physical && (
        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Physical items only — everything else is in Yai</div>
          <div className="flex flex-wrap gap-2">
            {flow.physical.map((s) => (
              <div key={s.title} className="rounded-xl bg-slate-800/60 border border-dashed border-white/15 p-3 w-60">
                <div className="flex items-center gap-1.5 text-sm font-semibold"><ByIcon auto={false} size={14} /> {s.title}</div>
                <div className="text-xs text-slate-400 mt-1">{s.body}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* The evidence / hand-off a step produces, from its own authored fields —
 * nothing invented for the steps that have no per-role evidence line. */
const evidenceOf = (act) => [
  act.outputs && act.outputs !== "\u2014" ? act.outputs : null,
  act.hands ? `\u2192 ${act.hands}` : null,
].filter(Boolean).join(" ") || null;

function ActivityCard({ flow, act, onSel, go, onProcess, selectedRole, onRoleSelect }) {
  const {text,localizeRole}=useSopLanguage();
  const c = DEPTS[act.lane].color;
  const i = flow.acts.indexOf(act);
  const next = flow.kind === "timeline"
    ? flow.acts.filter((b) => (b.deps || []).includes(act.id))
    : [flow.acts[i + 1] || flow.acts.find((a) => a.id === flow.loopTo)].filter(Boolean);
  const prev = flow.kind === "timeline"
    ? (act.deps || []).map((id) => flow.acts.find((a) => a.id === id)).filter(Boolean)
    : (i > 0 ? [flow.acts[i - 1]] : []);
  const chip = (a) => (
    <button key={a.id} onClick={() => onSel(a.id)} className="text-[11px] rounded-full px-2 py-0.5 border hover:bg-white/10" style={{ borderColor: DEPTS[a.lane].color, color: DEPTS[a.lane].color }}>
      {a.title} · {DEPTS[a.lane].label}
    </button>
  );
  return (
    <div className="mt-4 rounded-2xl bg-slate-800 border border-white/10 p-4" style={{ borderTop: `4px solid ${c}` }}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <div className="text-lg font-bold">{act.title}</div>
        <div className="text-xs font-semibold" style={{ color: c }}>{DEPTS[act.lane].label}</div>
        {flow.kind === "timeline" && flow.ruler !== false && <div className="text-xs text-slate-400">Day {act.d0} → Day {act.d1}</div>}
        {act.step && <div className="text-xs text-slate-400">Step {act.step} · {act.stage}</div>}
        <button onClick={() => go(act.screen[1])} className="ml-auto text-xs rounded-lg px-2.5 py-1 bg-white/5 hover:bg-white/15" style={{ color: c }}>↗ {act.screen[0]}</button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm">
        <ByIcon auto={act.by.auto} size={18} />
        <span className="text-[10px] uppercase tracking-wider rounded px-1.5 py-0.5" style={{ background: act.by.auto ? "#10b98133" : "#ffffff14", color: act.by.auto ? "#6ee7b7" : "#cbd5e1" }}>{act.by.auto ? "Yai · automatic" : "Human"}</span>
        <ByLine by={act.by} size={13} lines={2} />
      </div>
      {/* Every step gets the same detailed job table fabric inspection has:
        * who, what they must do, and the evidence they hand on. */}
      <div className="mt-3 rounded-xl overflow-hidden">
        <FabricInspectionJobCard title={null} roles={act.roles} selectedRole={selectedRole} onRoleSelect={onRoleSelect} sharedEvidence={evidenceOf(act)} />
      </div>
      {act.authority && <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100"><p>{act.authority}</p><button onClick={() => go("/dashboard/org-chart-master")} className="mt-2 underline">Open YHR organization chart</button></div>}
      {(act.standard || act.trigger || act.hands || act.menu) && (
        <div className="mt-3 grid gap-1 text-xs">
          {act.standard && <div className="rounded-lg bg-rose-500/10 border border-rose-400/20 px-2 py-1"><span className="text-rose-300 font-semibold">Standard:</span> <span className="text-slate-200">{act.standard}</span></div>}
          {act.trigger && <div><span className="text-slate-500">Starts when:</span> <span className="text-slate-300">{act.trigger}</span></div>}
          {act.hands && <div><span className="text-slate-500">Hands to:</span> <span className="text-slate-300">{act.hands}</span></div>}
          {act.menu && <div><span className="text-slate-500">Screen path:</span> <span className="text-slate-300">{act.menu}</span></div>}
        </div>
      )}
      {act.qms && onProcess && (
        <button onClick={() => onProcess("qa")} className="mt-3 text-xs rounded-lg px-2.5 py-1 bg-rose-500/15 border border-rose-400/30 text-rose-200 hover:bg-rose-500/25">↗ Open the QMS steps for this (Quality Management)</button>
      )}
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-lg bg-white/5 px-2 py-1"><span className="text-slate-500">In:</span> {act.inputs}</span>
        <span className="text-slate-500 self-center">→</span>
        <span className="rounded-lg bg-white/5 px-2 py-1"><span className="text-slate-500">Out:</span> {act.outputs}</span>
      </div>
      {prev.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5 items-center"><span className="text-[10px] uppercase tracking-wider text-slate-500 mr-1">Comes from</span>{prev.map(chip)}</div>}
      {next.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5 items-center"><span className="text-[10px] uppercase tracking-wider text-slate-500 mr-1">Hands to</span>{next.map(chip)}</div>}
    </div>
  );
}

const SOPMapContent = ({ onBack, scope }) => {
  const qcScope = scope === "qms";
  const {text,localizeRole} = useSopLanguage();
  const navigate = useNavigate();
  const [pid, setPid] = useState(qcScope ? "qa" : "order");
  const [sel, setSel] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const selectRole = role => setSelectedRole(current => current?.key === role.key ? null : role);
  const roleJobs = useMemo(() => {
    if (!selectedRole) return [];
    const seen = new Set();
    return PROCESSES.flatMap(process => process.flow.acts.filter(activity => activityMatchesRole(activity, selectedRole)).flatMap(activity => {
      if (seen.has(activity.id)) return []; seen.add(activity.id);
      return [{ activity, processId: process.id, jobs: activity.roles.filter(role => roleKey(role.role) === selectedRole.key) }];
    }));
  }, [selectedRole]);
  const [expanded, setExpanded] = useState(null);
  const [view, setView] = useState("chart");
  const [subProcess, setSubProcess] = useState(null);
  const [cardFocus, setCardFocus] = useState(null);
  const [openTopic, setOpenTopic] = useState(null);
  const cardRef = useRef(null);
  const proc = PROCESSES.find((p) => p.id === pid) || PROCESSES[0];
  const flow = useMemo(() => {
    if (!subProcess || !subProcess.ids) return proc.flow;
    const ids = new Set(subProcess.ids);
    const acts = proc.flow.acts.filter(a => ids.has(a.id));
    if (proc.flow.kind !== "timeline") return { ...proc.flow, title: subProcess.name, acts, loopTo: acts[0]?.id, loopLabel: "Repeat when triggered" };
    const start = Math.min(...acts.map(a => a.d0));
    return { ...proc.flow, title: subProcess.name, summary: "This sub-process shows its own activities. Open a step for responsibilities, inputs, outputs and hand-offs.", phases: [], days: Math.max(...acts.map(a => a.d1)) - start,
      acts: acts.map(a => ({ ...a, hands: a.hands || proc.flow.acts.filter(next => (next.deps || []).includes(a.id)).map(next => next.title).join("; "), trigger: a.trigger || (a.deps || []).map(id => proc.flow.acts.find(prev => prev.id === id)?.title).filter(Boolean).join("; "), d0: a.d0 - start, d1: a.d1 - start, deps: (a.deps || []).filter(id => ids.has(id)) })) };
  }, [proc, subProcess]);
  // Which boxes connect to the chosen QC screen: the steps that open it, then
  // one hop out in both directions (what feeds them, what they feed).
  const related = useMemo(() => {
    if (!cardFocus) return null;
    const core = new Set(cardFocus.ids);
    const near = new Set();
    QMS.acts.forEach(a => {
      (a.deps || []).forEach(id => {
        if (core.has(id) && !core.has(a.id)) near.add(a.id);
        if (core.has(a.id) && !core.has(id)) near.add(id);
      });
    });
    return { core, near };
  }, [cardFocus]);
  const act = flow.acts.find((a) => a.id === sel);
  const go = (path) => { if (path) navigate(path); };


  const selectProcess = (id) => { setView("chart"); setPid(id); setSubProcess(null); setCardFocus(null); setOpenTopic(null); setSel(null); };
  const pick = (id) => {
    setSel(id);
    setTimeout(() => cardRef.current && cardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" }), 30);
  };

  return (
    // the one top bar is in flow-spaced already (AppLayout spacer), so no extra top padding
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10" aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="flex-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="font-bold text-lg leading-tight">{text("SOP · Standard Operating Procedures")}</div>
          {/* The YHR quality organisation, reachable from the header itself. */}
          <button onClick={() => setView(view === "org" ? "chart" : "org")} aria-pressed={view === "org"} className={`rounded px-2.5 py-1 text-sm font-semibold ${view === "org" ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-200 hover:bg-white/15"}`}>{text("Organization")}</button>
          <SopLanguageFlags />
        </div>
        <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1"><ByIcon auto size={14} /> Yai / PA does it</span>
          <span className="flex items-center gap-1"><ByIcon auto={false} size={14} /> a person does it</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        <aside aria-label={qcScope ? "QC process topics and steps" : "Yai agents and sub-processes"} className="md:w-72 flex-shrink-0 border-b md:border-b-0 md:border-r border-white/10 p-2 max-h-[70vh] overflow-y-auto">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2 py-2">{qcScope ? "QC process · steps" : "Yai agents · sub-processes"}</div>
          {qcScope ? <>
            <button onClick={() => selectProcess("qa")} className={`w-full text-left rounded-lg px-3 py-2 text-sm ${!subProcess ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>{text("Quality overview")}</button>
            {QC_TOPICS.map(topic => (
              <div key={topic.name} className="mt-1">
                <button aria-expanded={openTopic === topic.name} aria-controls={`sop-topic-${topic.name}`} onClick={() => { const open = openTopic === topic.name; setView("chart"); setPid("qa"); setOpenTopic(open ? null : topic.name); setSubProcess(open ? null : topic); setCardFocus(null); setSel(null); }} className={`w-full text-left text-sm px-3 py-2 rounded-lg flex justify-between gap-2 ${subProcess?.name === topic.name || cardFocus?.topic === topic.name ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>
                  <span>{text(topic.name)}</span><span aria-hidden="true">{openTopic === topic.name ? "▾" : "▸"}</span>
                </button>
                {openTopic === topic.name && <div id={`sop-topic-${topic.name}`} className="ml-3 pl-2 border-l border-slate-700">
                  {topic.cards.map(card => <button key={card.action} aria-pressed={cardFocus?.action === card.action} onClick={() => { setView("chart"); setPid("qa"); setSubProcess(null); setSel(null); setCardFocus(cardFocus?.action === card.action ? null : card); }} className={`block w-full py-1.5 text-left text-xs ${cardFocus?.action === card.action ? "text-emerald-200 font-semibold" : "text-slate-400 hover:text-white"}`}>{text(card.title)}</button>)}
                  <div className="mt-1 border-t border-slate-700 pt-1">
                    {QMS.acts.filter(a => topic.ids.includes(a.id)).map(a => <button key={a.id} onClick={() => pick(a.id)} className={`block w-full py-1.5 text-left text-[11px] ${sel === a.id ? "text-emerald-200" : "text-slate-500 hover:text-white"}`}>{a.title}</button>)}
                  </div>
                </div>}
              </div>
            ))}
          </> : <>
          <button onClick={() => selectProcess("order")} className={`w-full text-left rounded-lg px-3 py-2 text-sm ${pid === "order" ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>Order → Ship overview</button>
          {AGENT_PROCESSES.map(p => (
            <div key={p.id} className="mt-1">
              <button aria-expanded={expanded === p.id} aria-controls={`sop-children-${p.id}`} onClick={() => { setExpanded(expanded === p.id ? null : p.id); selectProcess(p.id); }} className={`w-full text-left text-sm px-3 py-2 rounded-lg flex justify-between gap-2 ${pid === p.id ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>
                <span>{text(p.name)}</span><span aria-hidden="true">{expanded === p.id ? "▾" : "▸"}</span>
              </button>
              {expanded === p.id && <div id={`sop-children-${p.id}`} className="ml-3 pl-2 border-l border-slate-700">
                {p.children.map(child => <div key={child.name}>
                  <button aria-expanded={subProcess?.name === child.name} onClick={() => { setView("chart"); setPid(child.processId || p.id); setSubProcess(child.processId ? null : child); setSel(null); }} className={`block w-full text-left px-2 py-2 text-xs rounded-md ${subProcess?.name === child.name ? "bg-emerald-500/15 text-emerald-200" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>{text(child.name)}</button>
                  {subProcess?.name === child.name && <div className="ml-2 border-l border-slate-700 pl-2">{p.flow.acts.filter(a => child.ids?.includes(a.id)).map(a => <button key={a.id} onClick={() => pick(a.id)} className={`block w-full py-1.5 text-left text-xs ${sel === a.id ? "text-emerald-200" : "text-slate-400 hover:text-white"}`}>{a.title}</button>)}</div>}
                </div>)}
              </div>}
            </div>
          ))}
          </>}
        </aside>

        <main className="flex-1 min-w-0 p-4 overflow-y-auto">
          <div className="mb-3 flex flex-wrap gap-2">{[["chart", "Process chart"], ["list", "Master list"], ["org", "Organization"]].map(([key, label]) => (
            <button key={key} onClick={() => setView(key)} aria-pressed={view === key} className={`rounded-lg border px-3 py-1 text-sm ${view === key ? "border-emerald-400 text-emerald-200" : "border-slate-600"}`}>{text(label)}</button>
          ))}</div>
          <div className="mb-3">
            <div className="text-xl font-bold">{cardFocus ? `${AGENT_NAMES[pid] || proc.name} / ${text(cardFocus.title)}` : subProcess ? `${AGENT_NAMES[pid] || proc.name} / ${subProcess.name}` : proc.focus ? (AGENT_NAMES[pid] || proc.name) : flow.title}</div>
            {flow.ruler === false && <div className="text-sm text-slate-400">{flow.summary}</div>}
            {proc.focus && !subProcess && <div className="text-xs mt-1 text-slate-300">Showing this department's part of the order — hand-offs in and out stay visible.</div>}
            {cardFocus && <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-300">{cardFocus.stageOnly
                ? `No SOP step opens this screen yet — showing the ${cardFocus.topic} steps it belongs to; everything else is dimmed.`
                : "The steps that open this screen are lit, with what feeds them and what they feed. The rest of the SOP is dimmed."}</span>
              <button onClick={() => setCardFocus(null)} className="rounded-lg border border-emerald-400/40 px-2 py-0.5 text-emerald-200">Show the whole SOP</button>
            </div>}
          </div>

          {selectedRole && <section aria-label="Selected role jobs" className="mb-4 rounded-xl border-2 border-yellow-400 bg-yellow-400/10 p-4"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-yellow-200">{localizeRole({role:selectedRole.label}).role} · {text("All jobs")} ({roleJobs.length})</h2><button onClick={() => setSelectedRole(null)} className="rounded border border-yellow-400 px-3 py-1 text-sm">{text("Clear role highlight")}</button></div><div className="mt-3 grid gap-3">{roleJobs.map(({activity,processId,jobs}) => <article key={activity.id} className="rounded-lg bg-slate-900/70 p-3"><button onClick={() => {selectProcess(processId);setSel(activity.id);}} className="font-bold text-yellow-200 underline">{activity.title}</button>{jobs.map((job,index) => <p key={index} className="mt-1 text-sm text-slate-200">{localizeRole(job).does}</p>)}</article>)}</div></section>}
          {view === "org" ? <QmsOrganization /> : view === "list" ? <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr>{["Stage", "Process", "People & tasks", "UI / report / dashboard"].map(title => <th key={title} className="p-2 border-b border-slate-600">{title}</th>)}</tr></thead><tbody>{(proc.focus ? proc.flow.acts.filter(a => proc.focus.includes(a.lane)) : proc.flow.acts).map(a => <tr key={a.id} className="border-b border-slate-800"><td className="p-2 align-top">{a.stage || AGENT_NAMES[pid] || proc.name}</td><td className="p-2 align-top"><button className="text-emerald-200 underline" onClick={() => { setView("chart"); setSubProcess(null); pick(a.id); }}>{a.title}</button></td><td className="p-2 align-top">{a.roles.map((r,i) => <p key={i} className="mb-2"><strong>{r.role}:</strong> {r.does}</p>)}</td><td className="p-2 align-top">{a.screen && <button className="text-sky-200 underline" onClick={() => go(a.screen[1])}>{a.screen[0]}</button>}<p className="mt-1">{a.menu}</p><p className="mt-1">{a.outputs}</p></td></tr>)}</tbody></table></div> : flow.kind === "timeline"
            ? <Timeline flow={flow} focus={subProcess ? undefined : proc.focus} related={related} sel={sel} onSel={pick} selectedRole={selectedRole} onRoleSelect={selectRole} />
            : <Cycle flow={flow} sel={sel} onSel={pick} go={go} />}

          <div ref={cardRef}>
            {view === "org" ? null : act
              ? <ActivityCard flow={flow} act={act} onSel={pick} go={go} onProcess={selectProcess} selectedRole={selectedRole} onRoleSelect={selectRole} />
              : <div className="mt-4 text-sm text-slate-500">Click any box to see every role involved, what each one does, and where it goes next.</div>}
          </div>
        </main>
      </div>
    </div>
  );
};

export default function SOPMap(props) { return <SopLanguageProvider><SOPMapContent {...props} /></SopLanguageProvider>; }
