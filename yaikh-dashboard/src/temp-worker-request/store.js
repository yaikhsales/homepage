// Temporary Worker requests — demo store shared by the request form and the request list.
// Audit 2026-12-21: the list was a hard-coded table of Western placeholder names dated 2025, its
// Search / Approve / Reject / Monthly Report / Export / View buttons only logged to the console, the
// approval columns were blank and M/F showed 1/0 instead of the number of workers; the form's Submit
// did nothing. Requests now live in the browser (localStorage), seeded with TEST FACTORY demo rows
// dated around today; a submitted form appears in the list. Nothing is sent anywhere.

const KEY = "yai.tempWorkerRequests.v2";

const pad = (n) => String(n).padStart(2, "0");
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoDay(d); };

// Approval chain: HR check → HR approval → GM. Each step is "pending" | "approved" | "rejected" | null (not reached).
const seed = () => [
  { no: "TWR-2026-031", requestor: "Sok Dara · Sewing Line 2 supervisor", department: "Sewing", workerType: "Temporary", shift: "Full Day", male: 2, female: 6, hourlyRate: 1.15, startDate: dayOffset(2), endDate: dayOffset(30), reason: "Order YAIAA80 peak — line 2 short of 8 operators for 4 weeks", requestDate: dayOffset(0), hrCheck: "pending", hrApproval: null, gm: null },
  { no: "TWR-2026-030", requestor: "Chan Sophea · Packing supervisor", department: "Packaging", workerType: "Temporary", shift: "Morning Shift", male: 1, female: 4, hourlyRate: 1.1, startDate: dayOffset(1), endDate: dayOffset(14), reason: "Year-end shipment — folding and polybag backlog", requestDate: dayOffset(-1), hrCheck: "approved", hrApproval: "pending", gm: null },
  { no: "TWR-2026-029", requestor: "Meas Kanha · QA Manager", department: "Quality Assurance", workerType: "Contract", shift: "Full Day", male: 1, female: 2, hourlyRate: 1.3, startDate: dayOffset(3), endDate: dayOffset(45), reason: "Extra final inspection for the buyer's AQL 1.5 audit", requestDate: dayOffset(-2), hrCheck: "approved", hrApproval: "approved", gm: "pending" },
  { no: "TWR-2026-028", requestor: "Heng Sopheap · Cutting supervisor", department: "Cutting", workerType: "Part-time", shift: "Afternoon Shift", male: 3, female: 0, hourlyRate: 1.15, startDate: dayOffset(-5), endDate: dayOffset(10), reason: "Spreading and bundling for two new styles", requestDate: dayOffset(-6), hrCheck: "approved", hrApproval: "approved", gm: "approved" },
  { no: "TWR-2026-027", requestor: "Touch Thida · Warehouse lead", department: "Admin", workerType: "Temporary", shift: "Morning Shift", male: 2, female: 0, hourlyRate: 1.1, startDate: dayOffset(-8), endDate: dayOffset(-1), reason: "Year-end stock count", requestDate: dayOffset(-9), hrCheck: "approved", hrApproval: "rejected", gm: null },
  { no: "TWR-2026-026", requestor: "Ouk Vibol · Planning", department: "Pressing", workerType: "Temporary", shift: "Night Shift", male: 2, female: 2, hourlyRate: 1.25, startDate: dayOffset(-12), endDate: dayOffset(-2), reason: "Pressing catch-up after the steam boiler stop", requestDate: dayOffset(-14), hrCheck: "approved", hrApproval: "approved", gm: "approved" },
];

export function loadRequests() {
  try {
    const raw = localStorage.getItem(KEY);
    const rows = raw ? JSON.parse(raw) : null;
    if (Array.isArray(rows) && rows.length) return rows;
  } catch (e) { /* fall back to the seed */ }
  const rows = seed();
  saveRequests(rows);
  return rows;
}

export function saveRequests(rows) {
  try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) { /* private mode: keep in memory only */ }
}

export function addRequest(form) {
  const rows = loadRequests();
  const nums = rows.map((r) => Number(String(r.no).split("-").pop()) || 0);
  const next = Math.max(0, ...nums) + 1;
  const count = Math.max(1, Number(form.numberOfWorkers) || 1);
  const g = form.gender;
  const row = {
    no: `TWR-2026-${String(next).padStart(3, "0")}`,
    requestor: form.requestor,
    department: form.department,
    workerType: form.workerType,
    shift: form.shift,
    male: g === "Male" ? count : g === "Female" ? 0 : Math.ceil(count / 2),
    female: g === "Female" ? count : g === "Male" ? 0 : Math.floor(count / 2),
    hourlyRate: Number(form.hourlyRate) || null,
    startDate: form.startDate,
    endDate: form.endDate,
    reason: form.reason,
    requestDate: isoDay(new Date()),
    hrCheck: "pending",
    hrApproval: null,
    gm: null,
  };
  saveRequests([row, ...rows]);
  return row;
}

/** Where a request is in the chain: the step waiting now, or its final result. */
export function stageOf(r) {
  if ([r.hrCheck, r.hrApproval, r.gm].includes("rejected")) return "rejected";
  if (r.gm === "approved") return "approved";
  if (r.hrCheck === "pending") return "hrCheck";
  if (r.hrApproval === "pending") return "hrApproval";
  if (r.gm === "pending") return "gm";
  return "pending";
}

/** Approve (or reject) the step that is waiting now; approving moves the request to the next step. */
export function decide(r, ok) {
  const s = stageOf(r);
  if (!["hrCheck", "hrApproval", "gm"].includes(s)) return r;
  const out = { ...r, [s]: ok ? "approved" : "rejected" };
  if (ok && s === "hrCheck") out.hrApproval = "pending";
  if (ok && s === "hrApproval") out.gm = "pending";
  return out;
}
