// DO — Compliance › Document Management and Audit Management — the rules, shared by the pages (DocManagement.js, AuditWorkspace.js) and the CSR PA
// (chatbot/CSR-PA/csr-skills.js) so both always show the same figures.
//   • A document is evidence for a requirement when it is filed under the requirement's standard with the
//     requirement's clause, or when the requirement lists it in `docs` (attached by hand).
//   • Each requirement is counted once, under its most serious problem (PROBLEMS order below).
//   • Readiness % = complete requirements (verified + complete-not-verified) ÷ all requirements. Not an audit score.
//   • The categoriser files an upload by keyword rules per standard and clause (no outside AI).

export const STANDARDS = [
  { k: "GMP", folder: "GMP", full: "Good Manufacturing Practice", hint: "gmp good manufacturing needle metal sharp quality inspection aql pest calibration" },
  { k: "ILO", folder: "ILO", full: "ILO labour standards", hint: "ilo labour payroll wage overtime payslip contract seniority union harassment age working hours" },
  { k: "WRAP", folder: "WRAP", full: "WRAP 12 principles", hint: "wrap principle forced labour security" },
  { k: "BSCI", folder: "BSCI", full: "amfori BSCI", hint: "bsci amfori remuneration precarious" },
  { k: "GRS", folder: "GRS", full: "Global Recycled Standard", hint: "grs recycled transaction certificate" },
  { k: "HIGG", folder: "HIGG FEM", full: "Higg Facility Environmental Module", hint: "higg fem environment energy water wastewater waste chemical sds mrsl emission" },
  { k: "BPAF", folder: "BPAF", full: "Building, fire & electrical safety", hint: "bpaf building structural fire alarm electrical panel emergency exit" },
  { k: "ISO 9001", folder: "ISO 9001", full: "Quality Management", hint: "iso 9001 quality manual procedure shortage overage nonconforming calibration internal audit document control" },
  { k: "ISO 14001", folder: "ISO 14001", full: "Environmental Management", hint: "iso 14001 environmental compliance obligation aspect" },
  { k: "ISO 45001", folder: "ISO 45001", full: "Occupational Health & Safety", hint: "iso 45001 hazard risk incident accident occupational" },
  // checklists written from the scheme owners' public material (api/compliance/audit-schemes-seed.ts); each point says how sure it is
  { k: "C-TPAT", folder: "C-TPAT", full: "Supply-chain security (CTPAT)", hint: "ctpat tpat seal cargo smuggling" },
  { k: "OEKO-TEX", folder: "OEKO-TEX", full: "OEKO-TEX STeP, responsible production", hint: "oeko oekotex step" },
  { k: "FSLM", folder: "Higg FSLM", full: "Higg Facility Social & Labor Module", hint: "fslm slcp" },
  { k: "6S", folder: "6S", full: "6S & housekeeping (house method)", hint: "housekeeping seiri seiton seiso" },
];
export const FOLDER_ORDER = ["ISO 9001", "ISO 14001", "ISO 45001", "HIGG", "WRAP", "BSCI", "GRS", "ILO", "GMP", "BPAF", "C-TPAT", "OEKO-TEX", "FSLM", "6S"];
export const stdOf = (k) => STANDARDS.find((s) => s.k === k);

// most serious first · tone: risk chip
export const PROBLEMS = [
  { k: "nc", label: "Potential NC", risk: "Critical", group: "missing", dot: "bg-rose-700", title: (n) => `${n} requirement${n === 1 ? "" : "s"} flagged as a potential non-conformity`, fix: "Open the requirement, add the corrective action and the evidence that closes it." },
  { k: "noAttach", label: "No attachment", risk: "Critical", group: "missing", dot: "bg-rose-500", title: (n) => `${n} requirement${n === 1 ? "" : "s"} with no evidence attached`, fix: "Upload the policy, record or photo that proves the requirement is met." },
  { k: "outOfDate", label: "Out of date", risk: "High", group: "work", dot: "bg-orange-500", title: (n) => `${n} requirement${n === 1 ? "" : "s"} with out-of-date evidence`, fix: "Replace the expired or older-than-a-year document with the current one." },
  { k: "noLegal", label: "No legal reference", risk: "High", group: "work", dot: "bg-orange-500", title: (n) => `${n} requirement${n === 1 ? "" : "s"} without a legal reference`, fix: "Add the law, Prakas or convention article the requirement comes from." },
  { k: "noExpl", label: "No explanation", risk: "Medium", group: "work", dot: "bg-amber-500", title: (n) => `${n} requirement${n === 1 ? "" : "s"} without an explanation`, fix: "Write two lines on how the factory meets the requirement." },
  { k: "noSource", label: "No source consulted", risk: "Medium", group: "work", dot: "bg-amber-500", title: (n) => `${n} requirement${n === 1 ? "" : "s"} with no source consulted`, fix: "Name where the legal reference was checked (legal register, ministry, lawyer)." },
  { k: "review", label: "Needs review", risk: "Medium", group: "work", dot: "bg-orange-400", title: (n) => `${n} requirement${n === 1 ? "" : "s"} waiting for review`, fix: "Check the attached evidence still answers the question and mark it reviewed." },
  { k: "lawOnly", label: "Law only", risk: "Medium", group: "work", dot: "bg-orange-400", title: (n) => `${n} requirement${n === 1 ? "" : "s"} backed by a law only`, fix: "Add a factory record that shows the law is applied." },
  { k: "noIssue", label: "No issue title", risk: "Medium", group: "work", dot: "bg-yellow-400", title: (n) => `${n} finding${n === 1 ? "" : "s"} without an issue title`, fix: "Give the finding a short title so it can be tracked as a CAP." },
  { k: "complete", label: "Complete, not verified", risk: "", group: "complete", dot: "bg-sky-500" },
  { k: "verified", label: "Verified", risk: "", group: "complete", dot: "bg-emerald-500" },
];
export const PROBLEM = Object.fromEntries(PROBLEMS.map((p) => [p.k, p]));
// a requirement the factory marked "Not applicable": listed, never counted
PROBLEM.na = { k: "na", label: "Not applicable", risk: "", group: "na", dot: "bg-slate-300" };

const dnum = (s) => (s ? Date.parse(String(s).slice(0, 10) + "T00:00:00Z") / 864e5 : NaN);
export const docOutOfDate = (doc, t) => (doc.expires ? dnum(doc.expires) < dnum(t) : !!doc.doc_date && dnum(t) - dnum(doc.doc_date) > 365);

// Document Management (2026-12-29): one status per document. Valid + Expiring soon + Expired + (Needs review or
// Unclassified) = every active document; "Expired" is the same rule as docOutOfDate, so both workspaces agree.
export const SOON_DAYS = 30;
export function docStatus(d, t) {
  if (d.archived) return "Archived";
  if (!d.std) return d.ai_std ? "Needs review" : "Unclassified";
  if (docOutOfDate(d, t)) return "Expired";
  return d.expires && dnum(d.expires) - dnum(t) <= SOON_DAYS ? "Expiring soon" : "Valid";
}
export const docVersion = (d) => String(d.version || "1");
/** The review of one document for one requirement (kind evidence_review). A new version of the file needs a new review. */
export const reviewOf = (reviews, req, d) => reviews.find((x) => x.req_id === req.id && x.doc_id === d.id && String(x.version || "1") === docVersion(d)) || null;

export const evidenceOf = (req, docs) => docs.filter((d) => (d.std === req.std && (d.clauses || []).includes(req.clause)) || (req.docs || []).includes(d.id));

/** The most serious problem of one requirement (a PROBLEMS key). */
export function problemOf(req, ev, t) {
  if (req.na) return "na";
  if (req.nc) return req.issue_title ? "nc" : "noIssue";
  if (!ev.length) return req.legal_ref && req.law_only ? "lawOnly" : "noAttach";
  if (!ev.some((d) => !docOutOfDate(d, t))) return "outOfDate";
  if (req.needs_legal && !req.legal_ref) return "noLegal";
  if (req.needs_explanation && !req.explanation) return "noExpl";
  if (req.legal_ref && !req.source) return "noSource";
  if (req.reviewed === false || req.ai_status === "not_relevant") return "review";
  return req.ai_status === "verified" ? "verified" : "complete";
}

// ───────────── Audits (kind audit_sched) — ONE record per audit. Audit Schedule, Audit Program, Audit Management,
// the Overview, the sidebar badges and the CSR PA all read them through the functions below, so their figures agree. ─────────────
export const AUDIT_TYPES = ["Internal", "2nd-party customer", "3rd-party certification", "Surveillance", "Re-certification"];
export const SCHED_STATUS = ["Planned", "Confirmed", "Done", "Closed", "Cancelled"];
export const REPEATS = [["none", "Does not repeat"], ["yearly", "Every year"], ["6m", "Every 6 months"], ["3m", "Every 3 months"], ["1m", "Every month"]];
export const RESULTS = ["Pass", "Conditional", "Fail"];
export const repeatMonths = (r) => ({ yearly: 12, "6m": 6, "3m": 3, "1m": 1 }[r?.repeat] || 0);
// audited standards that have no document checklist (yet) in Audit Management
export const EXTRA_STDS = {}; // none since 2026-12-23: C-TPAT, OEKO-TEX, Higg FSLM and 6S have their checklist now
export const stdName = (k) => stdOf(k)?.folder || k;
const FINISHED = ["Done", "Closed", "Cancelled"];
/** Overdue = not finished and its last day has passed; otherwise the stored status. */
export const schedStatus = (s, t) => (!FINISHED.includes(s.status) && (s.end_date || s.date) && dnum(s.end_date || s.date) < dnum(t) ? "Overdue" : s.status || "Planned");
export const addMonths = (s, n) => { // the 31st + 1 month is the last day of a shorter month, never a day in the month after
  const d = new Date(String(s).slice(0, 10) + "T00:00:00Z"); const day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
};
export const addDays = (s, n) => { const d = new Date(String(s).slice(0, 10) + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysTo = (t, s) => Math.round(dnum(s) - dnum(t));
export const findingLate = (f, t) => f.status !== "Closed" && !!f.due && dnum(f.due) < dnum(t);
/** What an audit is called in a list: its own title, or standard + type. */
export const auditTitle = (r) => r.title || `${stdName(r.std)} · ${r.type}`;

// The life of one audit: Planned → Prepare documents → Audit day → Findings → Corrective actions → Closed.
export const STEPS = [["plan", "Planned"], ["prepare", "Prepare documents"], ["audit", "Audit day"], ["findings", "Findings"], ["capa", "Corrective actions"], ["closed", "Closed"]];
/** The step an audit is at — worked out from its status, dates and findings, never stored twice. */
export function stepOf(r, t) {
  if (r.status === "Cancelled") return "cancelled";
  if (r.status === "Closed") return "closed";
  if (r.status === "Done") return r.finds?.length || r.no_findings ? "capa" : "findings";
  if (r.date && dnum(r.date) <= dnum(t)) return "audit";
  return r.status === "Confirmed" ? "prepare" : "plan";
}
/** When a step should be finished: a month before, a week before, the audit day, a week after, the last CAP date. */
export function stepDue(r, k) {
  if (!r.date) return "";
  const end = r.end_date || r.date;
  if (k === "plan") return addDays(r.date, -30);
  if (k === "prepare") return addDays(r.date, -7);
  if (k === "audit") return end;
  if (k === "findings") return addDays(end, 7);
  const last = (r.finds || []).map((f) => f.due).filter(Boolean).sort().pop();
  return last || addDays(end, 30);
}
/** Every audit with its live status, days to go, findings and step; the next one, what is due in 30 days, what is overdue. */
export function schedule(items, t) {
  const finds = items.filter((x) => x.kind === "finding");
  const rows = items.filter((x) => x.kind === "audit_sched").map((s) => {
    const r = { ...s, st: schedStatus(s, t), days: s.date ? daysTo(t, s.date) : null, finds: finds.filter((f) => f.audit_id && f.audit_id === s.id) };
    return { ...r, openF: r.finds.filter((f) => f.status !== "Closed"), step: stepOf(r, t) };
  }).sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const upcoming = rows.filter((r) => !FINISHED.includes(r.st) && r.st !== "Overdue" && r.days !== null && (r.days >= 0 || dnum(r.end_date || r.date) >= dnum(t)));
  return { rows, upcoming, next: upcoming[0] || null, due30: upcoming.filter((r) => r.days <= 30), overdue: rows.filter((r) => r.st === "Overdue"), done: rows.filter((r) => r.st === "Done" || r.st === "Closed") };
}
/** The occurrence after `r` that is already saved, if any. */
const laterOf = (rows, r) => rows.find((x) => x.id !== r.id && x.std === r.std && x.type === r.type && x.st !== "Cancelled" && x.date > r.date);
/** The next audit to add when a repeating audit is finished (null: does not repeat, or the next one is already there). */
export function nextOccurrence(rows, r) {
  const step = repeatMonths(r);
  if (!step || !r.date || laterOf(rows, r)) return null;
  return { std: r.std, type: r.type, title: r.title || "", brand: r.brand || "", building: r.building || "All", notice: r.notice || "", date: addMonths(r.date, step), end_date: addMonths(r.end_date || r.date, step),
    auditor: r.auditor || "", owner: r.owner || "", status: "Planned", repeat: r.repeat, notes: "" };
}
/** Repeating audits shown ahead in the calendar (not saved): the next occurrences up to `until`. */
export function projected(rows, until) {
  const out = [];
  for (const r of rows) {
    const step = repeatMonths(r);
    if (!step || !r.date || r.st === "Cancelled" || laterOf(rows, r)) continue;
    for (let i = 1; i < 37; i++) { const dt = addMonths(r.date, step * i); if (dt > until) break; out.push({ ...r, id: `${r.id}~${i}`, date: dt, end_date: r.end_date ? addMonths(r.end_date, step * i) : dt, st: "Repeat", projected: true, finds: [], openF: [] }); }
  }
  return out;
}
/** The audit figures of the Overview, the sidebar badge, the function counts and the CSR PA. */
export function auditFigures(items, t, sch = schedule(items, t)) {
  const year = t.slice(0, 4);
  const finds = items.filter((x) => x.kind === "finding").sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  const openF = finds.filter((f) => f.status !== "Closed");
  const findLate = openF.filter((f) => findingLate(f, t));
  // a programme's last and next audit are read from the audits of its standard
  const progs = items.filter((x) => x.kind === "program").map((p) => {
    const mine = sch.rows.filter((r) => r.std === p.std && r.st !== "Cancelled");
    const late = mine.filter((r) => r.st === "Overdue");
    const last = mine.filter((r) => r.st === "Done" || r.st === "Closed").pop() || null;
    return { ...p, last, next: late[0] || sch.upcoming.find((r) => r.std === p.std) || null, late, score: [...mine].reverse().find((r) => r.score)?.score || p.score || "", openCap: openF.filter((f) => mine.some((r) => r.id === f.audit_id)).length };
  });
  return {
    year, sch, audits: sch.rows, upcoming: sch.upcoming, next: sch.next, in60: sch.upcoming.filter((r) => r.days <= 60), auditsYear: sch.rows.filter((r) => String(r.date).startsWith(year) && r.st !== "Cancelled"),
    overdue: sch.overdue, active: sch.rows.filter((r) => r.st !== "Closed" && r.st !== "Cancelled"),
    progs, progLate: progs.filter((p) => p.late.length), finds, openF, findLate, findAwait: openF.filter((f) => f.status === "Awaiting verification"),
    badge: sch.overdue.length + findLate.length,
  };
}

/** Everything the readiness page and the PA show, from the compliance records. */
export function readiness(items, t) {
  const reqs = items.filter((x) => x.kind === "audit_req");
  const allDocs = items.filter((x) => x.kind === "audit_doc");
  const docs = allDocs.filter((x) => !x.archived); // an archived document is kept, but is no evidence
  const reviews = items.filter((x) => x.kind === "evidence_review");
  const versions = items.filter((x) => x.kind === "doc_version");
  const msgs = items.filter((x) => x.kind === "audit_msg");
  const plans = items.filter((x) => x.kind === "audit_plan");
  const sch = schedule(items, t);
  const rows = reqs.map((r) => { const links = evidenceOf(r, docs).map((d) => ({ d, rev: reviewOf(reviews, r, d) }));
    const ev = links.filter((x) => x.rev?.status !== "rejected").map((x) => x.d); // evidence a reviewer turned down does not count
    return { ...r, links, ev, problem: problemOf(r, ev, t) }; });
  const keys = [...new Set([...STANDARDS.map((s) => s.k), ...reqs.map((r) => r.std), ...plans.map((p) => p.std)].filter(Boolean))];
  const audits = keys.map((k, i) => {
    const mine = rows.filter((r) => r.std === k); const rs = mine.filter((r) => !r.na);
    const count = Object.fromEntries(PROBLEMS.map((p) => [p.k, rs.filter((r) => r.problem === p.k).length]));
    const complete = count.verified + count.complete;
    const missing = count.nc + count.noAttach;
    const work = rs.length - complete - missing;
    const sections = [...new Set(rs.map((r) => r.section))].map((s) => {
      const x = rs.filter((r) => r.section === s); const g = (n) => x.filter((r) => PROBLEM[r.problem].group === n).length; const c = g("complete");
      return { name: s, total: x.length, complete: c, missing: g("missing"), work: g("work"), pct: x.length ? Math.round((c / x.length) * 1000) / 10 : 0 };
    });
    const outDocs = docs.filter((d) => d.std === k && docOutOfDate(d, t)).length;
    const plan = plans.find((p) => p.std === k) || null;
    const nx = sch.upcoming.find((r) => r.std === k) || null; // the schedule wins over the old one-date plan
    const date = nx?.date || plan?.audit_date || "";
    return { k, n: i + 1, name: (plan?.name && plan.name !== k && plan.name) || stdName(k), full: plan?.full || stdOf(k)?.full || k, plan, date, auditor: nx?.auditor || plan?.auditor || "", days: date ? Math.round(dnum(date) - dnum(t)) : null, nextType: nx?.type || "", next: nx,
      rows: rs, naRows: mine.filter((r) => r.na), total: rs.length, count, complete, missing, work, outDocs, verified: count.verified, sections,
      pct: rs.length ? Math.round((complete / rs.length) * 1000) / 10 : 0 };
  }).filter((a) => a.total || a.plan || a.naRows.length);
  // each audit carries its standard's readiness (null: no document checklist for that standard)
  sch.rows.forEach((r) => { r.rd = audits.find((a) => a.k === r.std && a.total) || null; });
  const all = rows.filter((r) => !r.na).length;
  const allComplete = audits.reduce((s, a) => s + a.complete, 0);
  const outOfDateDocs = docs.filter((d) => d.std && docOutOfDate(d, t));
  return {
    reqs: rows, docs, archived: allDocs.filter((x) => x.archived), reviews, versions, msgs, plans, audits, sch,
    total: all, complete: allComplete, missing: audits.reduce((s, a) => s + a.missing, 0), work: audits.reduce((s, a) => s + a.work, 0),
    pct: all ? Math.round((allComplete / all) * 1000) / 10 : 0, outOfDateDocs, uncategorised: docs.filter((d) => !d.std),
  };
}

/** Priority actions for one audit: requirements grouped by problem, highest risk first. */
/** Title words without the count (the count goes in its own span so the DOM translator can match the words). */
export const headOf = (p, n) => p.title(n).replace(/^\d+\s+/, "");

export function priorityActions(audit) {
  const RANK = { Critical: 0, High: 1, Medium: 2 };
  return PROBLEMS.filter((p) => p.risk).map((p) => ({ ...p, reqs: audit.rows.filter((r) => r.problem === p.k) })).filter((g) => g.reqs.length)
    .sort((a, b) => RANK[a.risk] - RANK[b.risk] || b.reqs.length - a.reqs.length);
}

/** Library folders: every standard on record, with its files and how many requirements have in-date evidence. */
export function folders(R, t) {
  const keys = [...FOLDER_ORDER, ...R.audits.map((a) => a.k).filter((k) => !FOLDER_ORDER.includes(k)), ...R.docs.map((d) => d.std).filter((k) => k && !FOLDER_ORDER.includes(k) && !R.audits.some((a) => a.k === k))];
  return [...new Set(keys)].map((k) => {
    const a = R.audits.find((x) => x.k === k); const files = R.docs.filter((d) => d.std === k); const rs = a?.rows || [];
    return { k, label: stdOf(k) ? stdName(k) : a?.name || k, full: a?.full || stdOf(k)?.full || k, files, total: rs.length, covered: rs.filter((r) => r.ev.some((d) => !docOutOfDate(d, t))).length };
  });
}

// ───────────── categoriser: file name + text → standard and clauses (keyword rules, no outside AI) ─────────────
const STOP = new Set(["and", "the", "for", "with", "from", "all", "are", "has", "have", "does", "every", "into", "2025", "2026", "2027", "kh-en", "pdf", "docx", "xlsx"]);
const SHORT = new Set(["aql", "sds", "fdc", "udc", "mrsl", "ilo", "gmp", "grs", "fem", "wrap", "bsci", "bpaf", "iso", "kwh"]);
const toks = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9.\- ]+/g, " ").split(/[\s\-_.]+/).filter((w) => w && !STOP.has(w) && (w.length >= 4 || SHORT.has(w) || /^\d{4,5}$/.test(w)));

/** Every standard that matches, best first, with the words it matched on: [{ std, score, conf, words, clauses: [{ clause, words }] }]. */
export function rankStandards(name, text, reqs) {
  const words = new Set(toks(`${name} ${text}`));
  const hay = `${name} ${text}`.toLowerCase();
  const extra = [...new Set(reqs.map((r) => r.std))].filter((k) => k && !stdOf(k)).map((k) => ({ k, hint: "" })); // audits added by hand
  return [...STANDARDS, ...extra].map((s) => {
    let score = 0; const why = new Set();
    if (s.k === "6S" ? /(^|[^a-z0-9])6s([^a-z0-9]|$)/.test(hay) : hay.includes(s.k.toLowerCase())) { score += 4; why.add(s.k); } // "iso 9001", "wrap", "bsci" in the name or text
    if (s.k.startsWith("ISO") && hay.includes(s.k.slice(4))) { score += 3; why.add(s.k.slice(4)); } // "9001" alone
    for (const w of new Set(toks(s.hint))) if (words.has(w)) { score += 1; why.add(w); }
    const clauses = [];
    for (const r of reqs.filter((x) => x.std === s.k && !x.na)) {
      const kw = toks(r.kw); const hit = kw.filter((w) => words.has(w));
      if (hit.length) { score += hit.length; clauses.push({ clause: r.clause, words: hit, w: hit.length / kw.length + hit.length }); }
    }
    clauses.sort((a, b) => b.w - a.w);
    return { std: s.k, score, conf: score >= 9 ? "High" : score >= 5 ? "Medium" : "Low", words: [...why].slice(0, 6), clauses: clauses.slice(0, 3) };
  }).filter((x) => x.score >= 3).sort((a, b) => b.score - a.score);
}
export function categorise(name, text, reqs) {
  const [best] = rankStandards(name, text, reqs);
  return best ? { std: best.std, score: best.score, clauses: best.clauses.map((c) => c.clause) } : { std: "", score: 0, clauses: [] };
}

/** Text of a PDF in the browser: inflate its FlateDecode streams and read the (…) Tj / TJ strings. Best effort. */
export async function pdfText(file, max = 4000) {
  try {
    const buf = new Uint8Array(await file.slice(0, 3 * 1024 * 1024).arrayBuffer());
    const bin = Array.from(buf.subarray(0, buf.length), (c) => String.fromCharCode(c)).join("");
    const out = [];
    const take = (s) => { const m = s.match(/\((?:\\.|[^\\)])*\)\s*T[jJ]|\[(?:[^\]])*\]\s*TJ/g) || []; for (const x of m) out.push(x.replace(/\)\s*-?\d+(\.\d+)?\s*\(/g, "").replace(/^\[|\]\s*TJ$|\s*T[jJ]$/g, "").replace(/[()]/g, "").replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, "$1")); };
    take(bin);
    const re = /stream\r?\n/g; let m; let n = 0;
    while ((m = re.exec(bin)) && n < 40 && out.join(" ").length < max) {
      const start = m.index + m[0].length; const end = bin.indexOf("endstream", start); if (end < 0) break;
      n += 1;
      if (typeof DecompressionStream === "undefined") break;
      let e = end; while (e > start && (bin[e - 1] === "\n" || bin[e - 1] === "\r")) e -= 1; // the EOL before "endstream" is not data
      const parts = [];
      try { // read chunk by chunk and keep what inflated even if the stream ends with junk
        const rd = new Blob([buf.subarray(start, e)]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
        for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); }
      } catch { /* not a deflate stream, or junk after the data */ }
      if (parts.length) take(parts.map((u) => Array.from(u, (c) => String.fromCharCode(c)).join("")).join(""));
      re.lastIndex = end;
    }
    return out.join(" ").replace(/\s+/g, " ").trim().slice(0, max);
  } catch { return ""; }
}

/** AI evidence check (deterministic): per requirement with evidence — present, in date, about the requirement. */
export function evidenceCheck(audit, t) {
  return audit.rows.filter((r) => r.ev.length).map((r) => {
    const fresh = r.ev.filter((d) => !docOutOfDate(d, t));
    const kw = toks(r.kw);
    const relevant = fresh.some((d) => (d.std === r.std && (d.clauses || []).includes(r.clause)) || kw.some((w) => toks(`${d.name} ${d.extract || ""}`).includes(w)));
    return { id: r.id, ai_status: fresh.length && relevant ? "verified" : fresh.length ? "not_relevant" : "out_of_date", ai_at: t };
  });
}

/** Colour of a readiness %: green from 80, orange from 50, red below. */
export const pctTone = (p) => (p >= 80 ? "text-emerald-600" : p >= 50 ? "text-orange-600" : "text-rose-600");

/** Requirements in a filtered view: by section, by group (complete / work / missing), by problem, or all. */
export function filterRows(a, f) {
  if (!f) return a.rows;
  if (f.kind === "section") return a.rows.filter((r) => r.section === f.v);
  if (f.kind === "group") return a.rows.filter((r) => PROBLEM[r.problem].group === f.v);
  if (f.kind === "problem") return a.rows.filter((r) => r.problem === f.v);
  return a.rows;
}

/** Add Audit templates. ISO ones copy the seeded requirements of that standard; SMETA picks from the seeded
 *  social / safety / environment requirements; Custom starts empty (add requirements with Edit Audit). */
export const TEMPLATES = [
  { k: "ISO 9001", full: "Quality Management" },
  { k: "ISO 14001", full: "Environmental Management" },
  { k: "ISO 45001", full: "Occupational Health & Safety" },
  { k: "SMETA", full: "SMETA 4-pillar ethical trade audit" },
  { k: "Custom", full: "Custom audit" },
];
const SMETA = [
  ["ILO", "1.1", "Labour standards", "1.1"], ["ILO", "1.2", "Labour standards", "1.2"], ["ILO", "2.1", "Labour standards", "1.3"], ["ILO", "3.1", "Labour standards", "1.4"], ["ILO", "7.1", "Labour standards", "1.5"],
  ["ILO", "5.1", "Health & safety", "2.1"], ["BPAF", "B4", "Health & safety", "2.2"], ["HIGG", "H6", "Environment", "3.1"], ["WRAP", "W11", "Business ethics", "4.1"],
];
const pickReq = (r) => ({ section: r.section, clause: r.clause, question: r.question, kw: r.kw || "", legal_ref: r.legal_ref || "", source: r.legal_ref ? "Factory legal register" : "", needs_legal: !!r.needs_legal, needs_explanation: !!r.needs_explanation });
export function templateReqs(key, reqs) {
  if (key.startsWith("ISO")) return reqs.filter((r) => r.std === key && /-s\d+$/.test(r.id)).map(pickReq);
  if (key === "SMETA") {
    const out = SMETA.map(([std, clause, section, nc]) => { const r = reqs.find((x) => x.std === std && x.clause === clause); return r ? { ...pickReq(r), section, clause: nc } : null; }).filter(Boolean);
    out.push({ section: "Business ethics", clause: "4.2", question: "Is there an anti-bribery policy known to all managers?", kw: "bribery ethics policy", legal_ref: "", source: "", needs_legal: false, needs_explanation: true });
    return out;
  }
  return [];
}
