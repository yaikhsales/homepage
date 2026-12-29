/* The records a PA sends to the M4, kept short.
 *
 * Gemma on the M4 answers one question at a time, and its time grows with the prompt: ~16 KB took 32–51 s, ~6 KB
 * 19–28 s (Mac M4 Admin, 2026-12-29). So: one line per record instead of indented JSON, the collections the question
 * is about first, and one summary line for each of the others. Pure functions, no database. */

export type PaRecords = { name: string; total: number; docs: Record<string, unknown>[] };

const SKIP = /^(_|createdAt$|updatedAt$|__v$)|attachment|photo|image|avatar|signature|thumb|base64|password|token/i;
const GROUP = /^(status|state|stage|type|category|severity)$/i;

/** Khmer and Chinese questions name a subject the English collection names cannot match. */
const TOPICS: [RegExp, RegExp][] = [
  [/absen|attend|late\b|clock|អវត្តមាន|វត្តមាន|យឺត|缺勤|考勤|迟到|出勤/i, /attendance/],
  [/leave|sick|maternity|ច្បាប់|សម្រាក|请假|假期|病假|产假/i, /leave/],
  [/pay|salary|wage|overtime|ប្រាក់ខែ|បៀវត្ស|ប្រាក់ឈ្នួល|工资|薪/i, /payroll|salary|benefit/],
  [/nssf|ប\.ស\.ស|社保/i, /nssf/],
  [/visa|passport|ទិដ្ឋាការ|签证/i, /visa/],
  [/permit|foreign|លិខិតអនុញ្ញាត|许可|外籍/i, /permit/],
  [/hire|recruit|candidate|applicant|interview|vacanc|\bjob|ជ្រើសរើស|បេក្ខជន|សម្ភាស|招聘|面试|候选/i, /candidate|interview|job_posting|onboarding/],
  [/train|បណ្តុះបណ្តាល|培训/i, /training/],
  [/complain|grievance|speak up|បណ្តឹង|投诉|申诉/i, /grievance/],
  [/employee|worker|staff|headcount|បុគ្គលិក|កម្មករ|员工|工人/i, /workforce/],
  [/invoice|supplier|purchase|quotation|\bpr\b|វិក្កយបត្រ|អ្នកផ្គត់ផ្គង់|ទិញ|发票|供应商|采购/i, /purchase/],
  [/claim|petty|reimburs|សំណង|报销/i, /claim/],
  [/shipping|customs|cargo|container|ដឹកជញ្ជូន|គយ|运输|海关|货/i, /shipping/],
  [/ticket|broken|repair|fix|ជួសជុល|ខូច|维修|工单/i, /ticket/],
  [/visitor|guest|ភ្ញៀវ|访客/i, /visitor|gate_pass/],
  [/meeting|room|ប្រជុំ|会议/i, /meeting/],
  [/\bcar\b|vehicle|van\b|driver|រថយន្ត|ឡាន|车/i, /car_booking/],
  [/fire|alarm|drill|អគ្គិភ័យ|火/i, /fire/],
  [/cctv|camera|កាមេរ៉ា|摄像/i, /cctv/],
  [/audit|certificate|សវនកម្ម|វិញ្ញាបនបត្រ|审核|证书/i, /audit|certificate|checklist/],
];

/** What a step name means, written next to it: Gemma does not reliably work out that "manager_approved" is still waiting. */
const MEANS: Record<string, Record<string, string>> = {
  purchase_requests: {
    submitted: "WAITING FOR APPROVAL", supervisor_approved: "WAITING FOR APPROVAL", manager_approved: "WAITING FOR APPROVAL", accounting_verified: "WAITING FOR APPROVAL",
    finance_approved: "approval finished, waiting for payment",
  },
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** One value in a few words; "" = nothing worth sending. */
function short(v: unknown, depth = 0): string {
  if (v === null || v === undefined || v === "") return "";
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : v.toISOString().slice(0, 10);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "string") {
    if (/^(data:|https?:\/\/)/.test(v)) return "";
    const s = v.replace(/\s+/g, " ").trim();
    return /^\d{4}-\d\d-\d\dT/.test(s) ? s.slice(0, 16).replace("T", " ") : clip(s, 70);
  }
  if (Array.isArray(v)) {
    if (!v.length || depth > 1) return "";
    const some = v.slice(0, 3).map((x) => short(x, depth + 1)).filter(Boolean);
    return some.length ? some.join("; ") + (v.length > 3 ? `; +${v.length - 3} more` : "") : "";
  }
  if (typeof v === "object") {
    if (depth > 1 || (v as { _bsontype?: string })._bsontype) return "";
    return Object.entries(v as Record<string, unknown>).filter(([k]) => !SKIP.test(k)).slice(0, 4)
      .map(([k, x]) => { const s = short(x, depth + 1); return s && `${k} ${s}`; }).filter(Boolean).join(", ");
  }
  return "";
}

/** Number, status, people and amounts first: a long item list must never push the status off the line. */
const rank = (k: string, v: unknown) =>
  /^(no|code|id|[a-z]+_?no)$/i.test(k) ? 0 : GROUP.test(k) ? 1 : v !== null && typeof v === "object" && !(v instanceof Date) ? 4 : /desc|note|remark|reason|detail/i.test(k) ? 3 : 2;

export function recordLine(doc: Record<string, unknown>, max = 260, name = ""): string {
  const parts = Object.entries(doc).filter(([k]) => !SKIP.test(k) && k !== "demo").sort((a, b) => rank(...a) - rank(...b))
    .map(([k, v]) => { const s = short(v), m = k === "status" && MEANS[name]?.[s]; return s && `${k}: ${s}${m ? ` = ${m}` : ""}`; }).filter(Boolean);
  return clip(`- ${parts.join(" | ")}`, max);
}

/** "status: open 3, closed 9" over the records read. */
function groups(docs: Record<string, unknown>[]): string {
  const out: string[] = [];
  for (const k of Object.keys(docs[0] ?? {}).filter((x) => GROUP.test(x)).slice(0, 2)) {
    const n = new Map<string, number>();
    for (const d of docs) { const s = short(d[k]); if (s) n.set(s, (n.get(s) ?? 0) + 1); }
    if (n.size && n.size <= 8) out.push(`${k}: ${[...n].sort((a, b) => b[1] - a[1]).map(([s, c]) => `${s} ${c}`).join(", ")}`);
  }
  return out.join(" · ");
}

/** The data block for one question, at most `budget` characters. */
export function packRecords(sets: PaRecords[], question: string, budget: number): string {
  const q = question.toLowerCase();
  const words = [...new Set(q.match(/[a-z0-9][a-z0-9-]{3,}/g) ?? [])];
  const topics = TOPICS.filter(([ask]) => ask.test(question)).map(([, name]) => name);
  const ranked = sets.map((s, i) => {
    const lines = s.docs.map((d) => recordLine(d, 260, s.name));
    const hit = lines.map((l) => { const t = l.toLowerCase(); return words.filter((w) => t.includes(w)).length; });
    const inName = s.name.split("_").some((w) => w.length > 3 && q.includes(w.replace(/s$/, "")));
    // "How many workers are absent": attendance before the staff list, which nearly every HR question names.
    const score = (topics.some((t) => t.test(s.name)) ? (s.name === "workforce_master" ? 60 : 100) : 0) + (inName ? 50 : 0) + Math.min(20, Math.max(0, ...hit) * 5);
    // Records that share words with the question first; newest first otherwise (the order they came in).
    const order = lines.map((l, j) => ({ l, h: hit[j], j })).sort((a, b) => b.h - a.h || a.j - b.j).map((x) => x.l);
    const g = groups(s.docs);
    const head = s.docs.length
      ? `## ${s.name}: ${s.total} records${s.total > s.docs.length ? `, the ${s.docs.length} newest read` : ""}${g ? ` (${g})` : ""}`
      : `## ${s.name}: no records`;
    return { i, score, order, head: clip(head, 220), rows: [] as string[] };
  }).sort((a, b) => b.score - a.score || a.i - b.i);

  const intro = "Your records, newest first. This is the ground truth; a list may show only some of the records, so use the counts for totals.";
  let room = budget - intro.length - 2 - ranked.reduce((n, r) => n + r.head.length + 1, 0);
  const about = ranked.filter((r) => r.score >= 50);
  // First the collections the question is about, then the others, one record from each in turn.
  for (const group of [about.length ? about : ranked, about.length ? ranked.filter((r) => r.score < 50) : []]) {
    for (let turn = 0, added = true; added; turn++) {
      added = false;
      for (const r of group) {
        const l = r.order[turn];
        if (l && l.length + 1 <= room) { r.rows.push(l); room -= l.length + 1; added = true; }
      }
    }
  }
  return clip([intro, ...ranked.map((r) => [r.head, ...r.rows].join("\n"))].join("\n"), budget);
}
