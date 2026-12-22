/* YHR → Onboarding → Contract Management (2026-12-16).
 *
 * Probation / FDC / UDC contracts issued at onboarding (/api/contracts, Mongo `contracts`).
 *  - Contract calendar (month view): a badge per day = contracts ending / renewing that day.
 *    Click a day → everyone renewing that date, by department, with the renewal flow.
 *  - Org tree by department (Sewing / Finishing by line) → each person's contract,
 *    days left and status; click a person → details + history.
 *  - Renewal approval: HR ticks people → Renew (same, or change type / length) or
 *    Not renew + reason → HR ✓ → department head (dept_heads) ✓ → HR finalises
 *    (new dates written). Approvers get a notification (bell).
 * Default lengths: workers 3 months, staff 6, management / executives 12.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import WrapSheet, { WrapButton } from "./wrap-sheet";
import { contractKind, KIND_LABEL, KIND_TONE } from "./EmployeeMaster";
import { Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronRight as Caret, FileSignature, Search, X, Users } from "lucide-react";

const TYPE_LABEL = { probation: "Probation", fdc: "FDC", udc: "UDC", internship: "Internship" };
const STATUS_CLS = {
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Expiring soon": "border-amber-200 bg-amber-50 text-amber-700",
  Expired: "border-rose-200 bg-rose-50 text-rose-600",
  "Renewal pending": "border-indigo-200 bg-indigo-50 text-indigo-700",
  Renewed: "border-sky-200 bg-sky-50 text-sky-700",
  "Not renewed": "border-slate-300 bg-slate-100 text-slate-600",
  Left: "border-slate-300 bg-slate-50 text-slate-500",
};
const STATUSES = Object.keys(STATUS_CLS);
/** No title on file → name it from section + skill grade (e.g. Sewing · line_leader → "Sewing Leader"). */
const GRADE_TITLE = { line_leader: "Leader", supervisor: "Supervisor", operator: "Operator", helper: "Helper", manager: "Manager" };
const gradeTitle = (p) => (p.section ? `${p.section} ${GRADE_TITLE[p.skill_grade] || "Staff"}` : "");
const DEPT_ORDER = ["Management", "Office", "Merchandising", "Warehouse", "Cutting", "Sewing", "Finishing", "QC"];
const DEFAULT_MONTHS = { worker: 3, staff: 6, management: 12 };
const api = async (url, opts) => (await fetch(url, opts)).json().catch(() => ({ ok: false }));
const post = (body) => api("/api/contracts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const fmt = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" }) : "—");
const lineSort = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });

const Chip = ({ s }) => <span className={`text-[10px] font-bold tracking-wide rounded border px-1.5 py-0.5 whitespace-nowrap ${STATUS_CLS[s] || ""}`}>{String(s).toUpperCase()}</span>;
const SignTag = ({ s }) => (s === "draft" ? <span className="text-[10px] font-bold rounded border border-amber-300 bg-amber-50 text-amber-700 px-1.5 py-0.5 whitespace-nowrap">DRAFT · TO SIGN</span> : s === "signed" ? <span className="text-[10px] font-bold rounded border border-emerald-200 bg-white text-emerald-700 px-1.5 py-0.5 whitespace-nowrap">SIGNED</span> : null);
const TypeTag = ({ t }) => <span className="text-[10px] font-bold rounded bg-slate-800 text-white px-1.5 py-0.5">{TYPE_LABEL[t] || t}</span>;

function Steps({ c }) {
  const r = c.renewal;
  const step = (on, label) => <span className={`text-[10px] font-bold rounded px-1.5 py-0.5 ${on ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400"}`}>{label}{on ? " ✓" : ""}</span>;
  if (!r && c.last_action !== "renewed" && c.last_action !== "not_renewed") return <span className="text-[11px] text-slate-400">—</span>;
  const final = !r && (c.last_action === "renewed" || c.last_action === "not_renewed");
  return (
    <span className="inline-flex gap-1 items-center">
      {step(!!r || final, "HR")}{step(r?.state === "approved" || final, "Head")}{step(final, "Final")}
      {r && <span className="text-[11px] text-slate-500 ml-1">{r.decision === "renew" ? `→ ${TYPE_LABEL[r.new_type] || ""}${r.new_type !== "udc" && r.new_months ? ` ${r.new_months}m` : ""}` : "not renew"}</span>}
    </span>
  );
}

function Calendar({ month, setMonth, counts, today, selected, onPick }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const shift = (d) => { const t = new Date(Date.UTC(y, m - 1 + d, 1)); setMonth(t.toISOString().slice(0, 7)); };
  const tone = (n) => (n >= 15 ? "bg-rose-600 text-white" : n >= 6 ? "bg-amber-500 text-white" : "bg-blue-600 text-white");
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 w-[340px] shrink-0">
      <div className="flex items-center mb-2">
        <CalendarDays size={16} className="text-blue-600 mr-1.5" />
        <div className="font-bold text-slate-800 text-sm">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</div>
        <div className="ml-auto flex gap-1">
          <button onClick={() => shift(-1)} className="p-1 rounded hover:bg-slate-100"><ChevronLeft size={16} /></button>
          <button onClick={() => shift(1)} className="p-1 rounded hover:bg-slate-100"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <div key={d} className="text-[10px] font-bold text-slate-400">{d}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />;
          const n = counts[d] || 0;
          return (
            <button key={d} onClick={() => n && onPick(d)} className={`relative h-9 rounded-lg text-[12px] border ${selected === d ? "border-blue-600 ring-2 ring-blue-200" : d === today ? "border-slate-400" : "border-slate-100"} ${n ? "hover:bg-blue-50 cursor-pointer" : "cursor-default text-slate-400"}`}>
              <span className="absolute left-1 top-0.5">{Number(d.slice(8))}</span>
              {n > 0 && <span className={`absolute right-0.5 bottom-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-[18px] ${tone(n)}`}>{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-2 text-[11px] text-slate-500">Badge = contracts ending / renewing that day. Click a day to renew.</div>
    </div>
  );
}

function PersonModal({ no, onClose, onChanged, onWrap }) {
  const [c, setC] = useState(null);
  useEffect(() => { api(`/api/contracts?employee_no=${no}`).then((r) => r.ok && setC(r.item)); }, [no]);
  return (
    <div className="fixed inset-0 z-[150] bg-black/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
        {!c ? <div className="text-slate-400 text-center py-8">Loading…</div> : (
          <>
            <div className="flex items-start gap-3">
              <div className="min-w-0">
                <div className="font-bold text-lg text-slate-900">{c.name_en} <span className="font-normal text-slate-500">· {c.name_kh}</span></div>
                <div className="text-[13px] text-slate-500">{c.employee_no} · {c.position || "—"} · {c.department}{c.line ? ` · ${c.line}` : ""} · {c.cls}</div>
              </div>
              {onWrap && <span className="ml-auto shrink-0"><WrapButton onClick={() => onWrap(c.employee_no)} /></span>}
              <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-700"><X size={20} /></button>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3 text-sm">
              <div><div className="text-[11px] text-slate-400 font-semibold">Type</div><span className="inline-flex gap-1 flex-wrap"><TypeTag t={c.type} /><SignTag s={c.sign_state} /></span></div>
              <div><div className="text-[11px] text-slate-400 font-semibold">Start</div>{fmt(c.start)}</div>
              <div><div className="text-[11px] text-slate-400 font-semibold">End</div>{c.end ? fmt(c.end) : "Open-ended"}</div>
              <div><div className="text-[11px] text-slate-400 font-semibold">Days left</div>{c.days_left ?? "—"}</div>
            </div>
            <div className="mt-3 flex items-center gap-2"><Chip s={c.status} /><Steps c={c} />
              {c.sign_state === "draft" && <button onClick={async () => { const r = await post({ action: "sign", employee_nos: [c.employee_no], by: "HR" }); if (r.ok) { setC({ ...c, sign_state: "signed" }); onChanged && onChanged(); } }} className="ml-auto rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-[13px] font-bold">Mark signed</button>}
            </div>
            {c.renewal && (
              <div className="mt-3 rounded-lg bg-indigo-50 border border-indigo-100 p-3 text-[13px] text-indigo-900">
                {c.renewal.decision === "renew" ? `Renew as ${TYPE_LABEL[c.renewal.new_type]}${c.renewal.new_type !== "udc" ? `, ${c.renewal.new_months} months` : ""}` : `Not renew — ${c.renewal.reason}`}
                <div className="text-indigo-700 mt-1">HR ✓ {c.renewal.hr_by} · Head: {c.renewal.head_name}{c.renewal.head_title ? ` (${c.renewal.head_title})` : ""} {c.renewal.state === "approved" ? "✓" : "— waiting"}</div>
              </div>
            )}
            <h4 className="mt-4 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">History</h4>
            <div className="space-y-1.5">
              {(c.history || []).slice().reverse().map((h, i) => (
                <div key={i} className="flex items-center gap-2 text-[13px] border-l-2 border-slate-200 pl-3">
                  <span className="font-semibold capitalize w-24">{String(h.action).replace("_", " ")}</span>
                  <TypeTag t={h.type} />
                  <span className="text-slate-600">{fmt(h.start)} → {h.end ? fmt(h.end) : "open"}</span>
                  <span className="ml-auto text-slate-400 text-[12px] truncate max-w-[180px]">{h.note || h.by}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* Day view: everyone renewing that date, by department, with the approval flow. */
function DayPanel({ day, rows, heads, onClose, onDone, openPerson }) {
  const [sel, setSel] = useState(new Set());
  const [decision, setDecision] = useState("same");
  const [newType, setNewType] = useState("udc");
  const [months, setMonths] = useState(6);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const groups = useMemo(() => {
    const m = new Map();
    rows.forEach((r) => { if (!m.has(r.department)) m.set(r.department, []); m.get(r.department).push(r); });
    return [...m.entries()].sort((a, b) => (DEPT_ORDER.indexOf(a[0]) + 99) % 99 - (DEPT_ORDER.indexOf(b[0]) + 99) % 99);
  }, [rows]);
  const toggle = (no) => setSel((s) => { const n = new Set(s); n.has(no) ? n.delete(no) : n.add(no); return n; });
  const chosen = rows.filter((r) => sel.has(r.employee_no));
  const canHR = chosen.filter((r) => !r.renewal && r.last_action !== "not_renewed");
  const atHead = chosen.filter((r) => r.renewal?.state === "head");
  const approved = chosen.filter((r) => r.renewal?.state === "approved");
  const headOf = (d) => heads.find((h) => h.department === d) || heads.find((h) => h.department === "Other");

  const run = async (body, ok) => {
    setBusy(true); setMsg(null);
    const r = await post(body);
    setBusy(false);
    if (!r.ok) return setMsg({ bad: true, text: r.error || "Could not save." });
    setMsg({ text: ok(r) }); setSel(new Set()); onDone();
  };
  const hrConfirm = () => {
    if (!canHR.length) return setMsg({ bad: true, text: "Tick people who are not already in approval." });
    if (decision === "not" && !reason.trim()) return setMsg({ bad: true, text: "Give a reason for not renewing." });
    run({
      action: "hr_submit", employee_nos: canHR.map((r) => r.employee_no), by: "HR",
      decision: decision === "not" ? "not_renew" : "renew",
      new_type: decision === "change" ? newType : undefined,
      new_months: decision === "change" && newType !== "udc" ? months : undefined,
      reason: decision === "not" ? reason : undefined,
    }, (r) => `HR ✓ — sent to ${(r.sent || []).map((s) => `${s.head} (${s.count})`).join(", ")} to confirm.`);
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-white flex flex-col min-h-0 flex-1">
      <div className="flex items-center px-4 py-2.5 border-b border-slate-100">
        <div className="font-bold text-slate-800">Renewing {fmt(day)} <span className="font-normal text-slate-500">· {rows.length} people</span></div>
        <button onClick={() => setSel(sel.size === rows.length ? new Set() : new Set(rows.map((r) => r.employee_no)))} className="ml-4 text-[13px] font-semibold text-blue-600">{sel.size === rows.length ? "Clear" : "Tick all"}</button>
        <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-700"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {groups.map(([dept, list]) => (
          <div key={dept}>
            <div className="sticky top-0 bg-slate-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex">
              {dept} · {list.length}<span className="ml-auto normal-case font-semibold tracking-normal">Head: {headOf(dept)?.head_name} ({headOf(dept)?.title})</span>
            </div>
            {list.map((r) => (
              <div key={r.employee_no} className="flex items-center gap-2 px-4 py-1.5 border-t border-slate-50 text-[13px]">
                <input type="checkbox" checked={sel.has(r.employee_no)} onChange={() => toggle(r.employee_no)} />
                <button onClick={() => openPerson(r.employee_no)} className="font-semibold text-slate-800 hover:text-blue-600 w-40 text-left truncate">{r.name_en}</button>
                <span className="text-slate-500 w-36 truncate">{r.position}{r.line ? ` · ${r.line}` : ""}</span>
                <TypeTag t={r.type} />
                <span className="text-slate-400 text-[12px] w-10">{r.cls === "management" ? "12m" : r.cls === "staff" ? "6m" : "3m"}</span>
                <Chip s={r.status} />
                <span className="ml-auto"><Steps c={r} /></span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 px-4 py-2.5 space-y-2 bg-slate-50/60">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="font-semibold text-slate-700">HR decision for {canHR.length} ticked:</span>
          {[["same", "Renew · same type & length"], ["change", "Renew · change"], ["not", "Not renew"]].map(([k, l]) => (
            <button key={k} onClick={() => setDecision(k)} className={`rounded-full border px-3 py-1 font-semibold ${decision === k ? (k === "not" ? "bg-rose-600 border-rose-600 text-white" : "bg-blue-600 border-blue-600 text-white") : "border-slate-300 text-slate-600"}`}>{l}</button>
          ))}
          {decision === "change" && (
            <>
              <select value={newType} onChange={(e) => setNewType(e.target.value)} className="h-8 rounded-lg border border-slate-300 px-2">{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              {newType !== "udc" && <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="h-8 rounded-lg border border-slate-300 px-2">{[1, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} months</option>)}</select>}
            </>
          )}
          {decision === "not" && <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" className="h-8 flex-1 min-w-[160px] rounded-lg border border-slate-300 px-2" />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={busy} onClick={hrConfirm} className="rounded-lg bg-blue-600 text-white px-3 py-1.5 text-[13px] font-bold disabled:opacity-50">HR confirm → send to heads</button>
          <button disabled={busy || !atHead.length} onClick={() => run({ action: "head_decide", employee_nos: atHead.map((r) => r.employee_no), approve: true }, (r) => `Head ✓ ${r.count} — back to HR to finalise.`)} className="rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 px-3 py-1.5 text-[13px] font-bold disabled:opacity-40">Head approve ({atHead.length})</button>
          <button disabled={busy || !atHead.length} onClick={() => run({ action: "head_decide", employee_nos: atHead.map((r) => r.employee_no), approve: false, note: "Sent back by head" }, (r) => `Sent back ${r.count} to HR.`)} className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-3 py-1.5 text-[13px] font-bold disabled:opacity-40">Head send back</button>
          <button disabled={busy || !approved.length} onClick={() => run({ action: "finalise", employee_nos: approved.map((r) => r.employee_no), by: "HR" }, (r) => `Finalised ${r.count} — new contract dates written.`)} className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-[13px] font-bold disabled:opacity-40">HR finalise ({approved.length})</button>
          {msg && <span className={`text-[13px] ${msg.bad ? "text-rose-600" : "text-emerald-700"}`}>{msg.text}</span>}
        </div>
      </div>
    </div>
  );
}

/** Contract Management rows (also read by the HR PA so its counts match this page): contracts + workforce +
 * resignations → one row per person with kind (Probation / Intern / FDC / UDC), status, Resigning / Left. */
export function buildContractItems(dataItems, wf, rsg, todayPP) {
  const reasonEn = (k) => ((rsg.reasons || []).find((x) => x.key === k) || {}).en || k || "";
  const rsBy = new Map(rsg.items.map((x) => [x.employee_no, x]));
  const reqBy = new Map(rsg.reqs.filter((x) => ["pending_supervisor", "pending_hr"].includes(x.status)).map((x) => [x.employee_no, x]));
  const leftRow = (c, x) => ({ ...c, status: "Left", end: x.last_day, days_left: null, renewal: null, resigned: { no: x.no, type: x.type, reason: x.confidential ? "Confidential" : reasonEn(x.reason) } });
  const list = dataItems.map((c) => {
    const p = wf.get(c.employee_no);
    const kind = p ? contractKind(p) : ({ internship: "intern" }[c.type] || c.type);
    c = { ...c, kind, position: c.position || p?.position || gradeTitle(p || { section: c.department }) };
    const x = rsBy.get(c.employee_no);
    // Left from the day after the last working day; until then the contract stays Active with a "Resigning" badge.
    if (x && x.last_day && x.last_day < todayPP) return leftRow(c, x);
    if (x) c = { ...c, resigning: `Resigning · last day ${fmt(x.last_day)}` };
    else if (reqBy.has(c.employee_no)) c = { ...c, resigning: "Resign requested" };
    if (kind !== "udc") return c;
    // UDC has no end date: no days left, nothing expiring.
    return { ...c, end: null, days_left: null, status: ["Expiring soon", "Expired"].includes(c.status) ? "Active" : c.status };
  });
  // People who already left but had no contract record here: their contract is shown as Left (end = last working day).
  const have = new Set(dataItems.map((c) => c.employee_no));
  rsg.items.filter((x) => !have.has(x.employee_no) && x.last_day && x.last_day < todayPP).forEach((x) => {
    const p = { no: x.employee_no, section: x.department, position: x.position, hire_date: x.join_date, contract_type: "fixed" };
    list.push(leftRow({ employee_no: x.employee_no, name_en: x.name_en, name_kh: x.name_kh, department: x.department || "Other", line: x.line || null, position: x.position || gradeTitle(p), cls: "worker", kind: contractKind(p), start: x.join_date, last_action: "left", sign_state: "signed" }, x));
  });
  // Still working, resignation in progress, no contract record here yet: show them Active with the Resigning badge.
  const pend = new Map();
  rsg.items.filter((x) => x.last_day && x.last_day >= todayPP).forEach((x) => pend.set(x.employee_no, { x, label: `Resigning · last day ${fmt(x.last_day)}` }));
  reqBy.forEach((x, no) => !pend.has(no) && pend.set(no, { x, label: "Resign requested" }));
  pend.forEach(({ x, label }, no) => {
    if (have.has(no)) return;
    const p = wf.get(no) || { no, section: x.department, position: x.position, hire_date: x.join_date, contract_type: "fixed" };
    const kind = contractKind(p);
    list.push({ employee_no: no, name_en: x.name_en, name_kh: x.name_kh, department: x.department || p.section || "Other", line: x.line || p.line || null, position: x.position || p.position || gradeTitle(p), cls: "worker", kind, start: x.join_date || p.hire_date, end: null, days_left: null, status: "Active", sign_state: "signed", resigning: label, resignLink: true });
  });
  return list;
}

export default function ContractManagement() {
  const [data, setData] = useState({ items: [], heads: [], notifications: [], today: "" });
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [day, setDay] = useState(null);
  const [open, setOpen] = useState(() => new Set());
  const [person, setPerson] = useState(null);
  const [wrap, setWrap] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [bell, setBell] = useState(false);
  const load = useCallback(() => api("/api/contracts").then((r) => r.ok && setData(r)), []);
  useEffect(() => { load(); }, [load]);
  // Contract type = the same rule as Employee Information's badges (one source: the workforce record).
  const [wf, setWf] = useState(() => new Map());
  useEffect(() => { api("/api/workforce-master?status=active").then((r) => setWf(new Map((r.items || []).map((p) => [p.no, p])))); }, []);
  // Resignations: the contract becomes "Left" from the day after the last working day (derived on load — no cron).
  // Same resign data as the Resign tab: hr_resignations (approved / left) + hr_resign_requests (still waiting).
  const navigate = useNavigate();
  const [rsg, setRsg] = useState({ items: [], reasons: [], reqs: [] });
  useEffect(() => {
    Promise.all([api("/api/hr-resignations"), api("/api/hr-resign-requests")]).then(([r, q]) => setRsg({ items: r.items || [], reasons: r.reasons || [], reqs: q.items || [] }));
  }, []);
  const todayPP = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

  const items = useMemo(() => buildContractItems(data.items, wf, rsg, todayPP), [data.items, wf, rsg, todayPP]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kindF, setKindF] = useState("");
  const kindTotals = useMemo(() => { const m = {}; items.forEach((c) => (m[c.kind] = (m[c.kind] || 0) + 1)); return m; }, [items]);
  const ofKind = kindF ? items.filter((c) => c.kind === kindF) : items;
  const counts = useMemo(() => { const m = {}; items.forEach((c) => c.end && !c.resigned && c.last_action !== "not_renewed" && (m[c.end] = (m[c.end] || 0) + 1)); return m; }, [items]);
  const totals = useMemo(() => { const m = {}; ofKind.forEach((c) => (m[c.status] = (m[c.status] || 0) + 1)); return m; }, [ofKind]);
  const unread = data.notifications.filter((n) => !n.read);

  const s = q.trim().toLowerCase();
  const shown = items.filter((c) => (!kindF || c.kind === kindF) && (!filter || (filter === "__draft" ? c.sign_state === "draft" : c.status === filter)) && (!s || [c.name_en, c.name_kh, c.employee_no, c.position].some((x) => String(x || "").toLowerCase().includes(s))));
  const tree = useMemo(() => {
    const d = new Map();
    shown.forEach((c) => {
      if (!d.has(c.department)) d.set(c.department, new Map());
      const key = c.line || "";
      const lm = d.get(c.department);
      if (!lm.has(key)) lm.set(key, []);
      lm.get(key).push(c);
    });
    return [...d.entries()].sort((a, b) => ((DEPT_ORDER.indexOf(a[0]) + 99) % 99) - ((DEPT_ORDER.indexOf(b[0]) + 99) % 99));
  }, [shown]);
  const tog = (k) => setOpen((o) => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const forced = !!(s || filter || kindF);

  const Row = (c) => (
    <div key={c.employee_no} onClick={() => (c.resigned || c.resignLink ? navigate(`/dashboard/onboarding?view=resign&emp=${c.employee_no}`) : setPerson(c.employee_no))} className="grid grid-cols-[1.4fr_1.2fr_80px_70px_80px_80px_60px_120px_1fr] max-md:grid-cols-[minmax(0,1fr)_auto_auto_auto] max-md:px-2 items-center gap-2 px-4 py-1.5 border-t border-slate-50 text-[13px] hover:bg-blue-50/40 cursor-pointer">
      <span className="min-w-0"><span className="block font-semibold text-slate-800 truncate">{c.name_en} <span className="font-normal text-slate-400">{c.employee_no.slice(-4)}</span></span><span className="md:hidden block text-[11px] text-slate-500 truncate">{c.position || "—"} · ends {c.end ? fmt(c.end) : "open"}</span></span>
      <span className="text-slate-500 truncate max-md:hidden">{c.position || "—"}</span>
      <span>{!c.resigned && !c.resignLink && <WrapButton onClick={() => setWrap(c.employee_no)} />}</span>
      <span className="flex items-center gap-1 min-w-0"><span className={`text-[10px] font-extrabold rounded border px-1.5 py-0.5 ${KIND_TONE[c.kind] || "bg-slate-800 text-white"}`}>{KIND_LABEL[c.kind] || TYPE_LABEL[c.kind] || c.kind}</span>{c.sign_state === "draft" && <span className="text-[10px] font-bold text-amber-600" title="Draft — to sign">✎</span>}</span>
      <span className="text-slate-600 max-md:hidden">{fmt(c.start)}</span>
      <span className="text-slate-600 max-md:hidden">{c.end ? fmt(c.end) : "open"}</span>
      <span className={`max-md:hidden font-bold ${c.days_left !== null && c.days_left <= 30 ? (c.days_left < 0 ? "text-rose-600" : "text-amber-600") : "text-slate-500"}`}>{c.days_left ?? "—"}</span>
      <span className="flex flex-col items-start gap-0.5"><Chip s={c.status} />{c.resigning && <span className="text-[9px] font-extrabold rounded bg-orange-500 text-white px-1.5 py-px whitespace-nowrap">{c.resigning}</span>}</span>
      <span className="max-md:hidden">{c.resigned ? <span className="text-[11px] text-slate-500 truncate">{c.resigned.type === "resigned" ? "Resigned" : c.resigned.type.replace("_", " ").replace(/^./, (m) => m.toUpperCase())} · {c.resigned.reason}</span> : <Steps c={c} />}</span>
    </div>
  );

  return (
    <div className="p-4 max-md:p-2 flex flex-col gap-3 h-[calc(100vh-112px)] max-md:h-auto min-h-0">
      <div className="flex max-md:flex-col gap-3 items-start max-md:items-stretch">
        <Calendar month={month} setMonth={setMonth} counts={counts} today={data.today} selected={day} onPick={setDay} />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 mr-1">CONTRACT TYPE</span>
            {["probation", "intern", "fdc", "udc"].map((k) => (
              <button key={k} onClick={() => setKindF(kindF === k ? "" : k)} className={`rounded-full border px-3 max-md:px-2 py-1 text-[13px] max-md:text-[12px] font-bold ${KIND_TONE[k]} ${kindF === k ? "ring-2 ring-blue-400" : ""}`}>{KIND_LABEL[k]} <span className="font-semibold opacity-80">({kindTotals[k] || 0})</span></button>
            ))}
            {kindF && <button onClick={() => setKindF("")} className="text-[12px] font-semibold text-slate-500 underline ml-1">clear</button>}
          </div>
          <div className="text-[12px] text-slate-500">
            <span className="font-bold text-slate-700">Contracts issued at onboarding: {items.length}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setFilter("")} className={`rounded-full border px-3 max-md:px-2 py-1 text-[13px] max-md:text-[12px] font-semibold ${!filter ? "bg-slate-800 border-slate-800 text-white" : "border-slate-300 text-slate-600"}`}>All {ofKind.length}</button>
            <button onClick={() => setFilter(filter === "__draft" ? "" : "__draft")} className={`rounded-full border px-3 max-md:px-2 py-1 text-[13px] max-md:text-[12px] font-semibold border-amber-300 bg-amber-50 text-amber-700 ${filter === "__draft" ? "ring-2 ring-blue-300" : ""}`}>Draft · to sign {ofKind.filter((c) => c.sign_state === "draft").length}</button>
            {STATUSES.map((st) => (
              <button key={st} onClick={() => setFilter(filter === st ? "" : st)} className={`rounded-full border px-3 max-md:px-2 py-1 text-[13px] max-md:text-[12px] font-semibold ${filter === st ? "ring-2 ring-blue-300" : ""} ${STATUS_CLS[st]}`}>{st} {totals[st] || 0}</button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative max-md:flex-1 max-md:min-w-0"><Search size={15} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / EMP no…" className="h-9 w-56 max-md:w-full rounded-lg border border-slate-300 pl-8 pr-2 text-sm" /></div>
            <div className="relative ml-auto">
              <button onClick={() => setBell((b) => !b)} className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700">
                <Bell size={16} /> Approvals
                {unread.length > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-bold leading-[18px] px-1">{unread.length}</span>}
              </button>
              {bell && (
                <div className="absolute right-0 top-11 z-20 w-80 max-md:w-[calc(100vw-24px)] rounded-xl border border-slate-200 bg-white shadow-xl p-2 max-h-80 overflow-y-auto">
                  {!data.notifications.length && <div className="text-sm text-slate-400 p-3">No approvals.</div>}
                  {data.notifications.map((n) => (
                    <button key={n.id} onClick={async () => { await post({ action: "read", id: n.id }); load(); }} className={`w-full text-left rounded-lg p-2 text-[13px] ${n.read ? "text-slate-400" : "bg-indigo-50 text-slate-800"}`}>
                      <div className="font-semibold">To: {n.to_name}{n.to_title ? ` (${n.to_title})` : ""}</div>
                      <div>{n.text}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-[12px] text-slate-600 grid grid-cols-3 gap-2 max-md:hidden">
            <div><b className="text-slate-800">Default lengths</b><br />Workers {DEFAULT_MONTHS.worker} months · Staff {DEFAULT_MONTHS.staff} · Management / executives {DEFAULT_MONTHS.management}</div>
            <div><b className="text-slate-800">Approval</b><br />HR ✓ → department head ✓ → HR finalise (new dates written)</div>
            <div><b className="text-slate-800">Heads</b><br />{data.heads.filter((h) => h.department !== "Other").map((h) => `${h.department}: ${h.title}`).slice(0, 4).join(" · ")}…</div>
          </div>
        </div>
      </div>

      {day ? (
        <DayPanel day={day} rows={items.filter((c) => c.end === day)} heads={data.heads} onClose={() => setDay(null)} onDone={load} openPerson={setPerson} />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white flex-1 min-h-0 overflow-y-auto">
          <div className="sticky top-0 z-10 grid grid-cols-[1.4fr_1.2fr_80px_70px_80px_80px_60px_120px_1fr] max-md:grid-cols-[minmax(0,1fr)_auto_auto_auto] max-md:px-2 gap-2 px-4 py-2 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
            <span>Employee</span><span className="max-md:hidden">Position</span><span>Profile</span><span>Type</span><span className="max-md:hidden">Start</span><span className="max-md:hidden">End</span><span className="max-md:hidden">Days</span><span>Status</span><span className="max-md:hidden">Approval</span>
          </div>
          {tree.map(([dept, lines]) => {
            const people = [...lines.values()].flat();
            const soon = people.filter((c) => c.status === "Expiring soon" || c.status === "Expired").length;
            const isOpen = forced || open.has(dept);
            const hasLines = [...lines.keys()].some(Boolean);
            return (
              <div key={dept}>
                <button onClick={() => tog(dept)} className="w-full flex items-center gap-2 px-3 py-2 border-t border-slate-100 bg-white hover:bg-slate-50 text-left">
                  {isOpen ? <ChevronDown size={16} /> : <Caret size={16} />}
                  <Users size={15} className="text-blue-600" />
                  <span className="font-bold text-slate-800">{dept}</span>
                  <span className="text-[12px] text-slate-500">{people.length} people{hasLines ? ` · ${lines.size} lines` : ""}</span>
                  {soon > 0 && <span className="text-[11px] font-bold rounded border border-amber-200 bg-amber-50 text-amber-700 px-1.5">{soon} ending ≤30d</span>}
                  <span className="ml-auto text-[12px] text-slate-400">Head: {(data.heads.find((h) => h.department === dept) || {}).head_name || "—"}</span>
                </button>
                {isOpen && [...lines.entries()].sort((a, b) => lineSort(a[0], b[0])).map(([line, list]) => (
                  line ? (
                    <div key={line}>
                      <button onClick={() => tog(`${dept}/${line}`)} className="w-full flex items-center gap-2 pl-9 pr-3 py-1.5 border-t border-slate-50 text-left text-[13px] hover:bg-slate-50">
                        {forced || open.has(`${dept}/${line}`) ? <ChevronDown size={14} /> : <Caret size={14} />}
                        <span className="font-semibold text-slate-700">{line}</span><span className="text-slate-400">{list.length}</span>
                      </button>
                      {(forced || open.has(`${dept}/${line}`)) && list.map(Row)}
                    </div>
                  ) : <React.Fragment key="none">{list.map(Row)}</React.Fragment>
                ))}
              </div>
            );
          })}
          {!items.length && <div className="p-8 text-center text-slate-400"><FileSignature className="mx-auto mb-2" />Loading contracts…</div>}
        </div>
      )}
      {person && <PersonModal no={person} onClose={() => setPerson(null)} onChanged={load} onWrap={(n) => { setPerson(null); setWrap(n); }} />}
      {wrap && <WrapSheet no={wrap} onClose={() => setWrap(null)} />}
    </div>
  );
}
