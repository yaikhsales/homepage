/* YHR → Leave Management (Gamini 2026-12-21), the HR side of leave. Demo company TEST FACTORY CO LTD, fake people only.
 * (The "Leave" tile in the left column stays the employee's own self-service page.)
 * Tabs:
 *   Leave requests   — Pending / Approved / Rejected / Cancelled with counts; filters department, line, leave type,
 *                      date range, search; Approve / Reject act on the current step (supervisor → HR records it).
 *   Leave balances   — every active person: annual (accrued, taken, deductions, pending, available) + sick, special,
 *                      maternity, unpaid used. Interns: N/A (no annual-leave entitlement), same contract rule as
 *                      Employee Information. Accrual = the Attendance daily report's Annual Leave card.
 *   Leave types & policy — Cambodian Labour Law defaults (Art. 166–167, 171, 71–72, 182–183); demo edits stay in this browser.
 *   Team calendar    — the shared leave calendar (who is on leave each day).
 * API: /api/hr-leave?register=YYYY (one call: requests + balances), PATCH /api/hr-leave to approve / reject.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarCheck2, Inbox, Wallet, BookOpenCheck, CalendarDays, Check, X, Search, Paperclip, Sparkles, RotateCcw, Users, Clock, CalendarX2 } from "lucide-react";
import { LeaveCalendar } from "./leave";
import { contractKind, KIND_LABEL, KIND_TONE } from "./EmployeeMaster";

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-leave";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const num = (n) => (n == null ? "—" : Number.isInteger(n) ? String(n) : Number(n).toFixed(1));

const TYPE_TONE = {
  annual: "bg-indigo-50 text-indigo-700 border-indigo-200",
  sick: "bg-amber-50 text-amber-700 border-amber-200",
  special: "bg-violet-50 text-violet-700 border-violet-200",
  maternity: "bg-pink-50 text-pink-700 border-pink-200",
  unpaid: "bg-rose-50 text-rose-700 border-rose-200",
};
const TYPE_LABEL = { annual: "Annual leave", sick: "Sick leave", special: "Special leave", maternity: "Maternity leave", unpaid: "Unpaid leave" };
const STAGE = {
  pending_supervisor: { label: "Waiting supervisor", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  pending_hr: { label: "Waiting HR", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  approved: { label: "Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  cancelled: { label: "Cancelled", cls: "bg-slate-50 text-slate-500 border-slate-200" },
};
const BUCKET = (s) => (String(s).startsWith("pending") ? "pending" : s);
const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;

/* Policy defaults — Cambodian Labour Law (1997); HR should confirm before going live. */
const POLICY_DEFAULT = [
  { key: "annual", days: 18, unit: "days / year", accrual: "1.5 days per month of service + 1 day per 3 years of seniority", paid: true, cert: false, law: "Art. 166–167" },
  { key: "sick", days: 180, unit: "days max", accrual: "Job kept up to 6 months; medical certificate required", paid: true, cert: true, law: "Art. 71–72" },
  { key: "special", days: 7, unit: "days / year", accrual: "Family events (wedding, birth, death); may be deducted from annual leave", paid: true, cert: false, law: "Art. 171 · Prakas 267/2001" },
  { key: "maternity", days: 90, unit: "days", accrual: "Half wage from the employer after 1 year of service; NSSF allowance on top", paid: true, cert: true, law: "Art. 182–183" },
  { key: "unpaid", days: 0, unit: "by agreement", accrual: "Deduction = basic ÷ working days in the month × unpaid days", paid: false, cert: false, law: "By agreement" },
];
const POLICY_KEY = "yai-demo-leave-policy";

export default function LeaveManagement() {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get("tab") || "requests");
  const [data, setData] = useState(null);
  const [wf, setWf] = useState(() => new Map());
  const [err, setErr] = useState("");
  const year = new Date().getFullYear();

  const load = useCallback(() => {
    setErr("");
    fetch(`${API}?register=${year}`).then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error(j?.error || "load failed");
      setData(j);
    }).catch(() => setErr("Could not load leave records."));
  }, [year]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((j) => setWf(new Map((j.items || []).map((p) => [p.no, p])))).catch(() => {});
  }, []);

  const kindOf = useCallback((no) => { const p = wf.get(no); return p ? contractKind(p) : ""; }, [wf]);

  const act = async (it, action) => {
    let note = "";
    if (action === "reject") {
      note = window.prompt(`Reason for rejecting ${it.name_en}'s ${TYPE_LABEL[it.type] || it.type}:`, "") || "";
      if (!note.trim()) return;
    }
    const by = it.status === "pending_supervisor" ? (it.supervisor?.name || "Supervisor") : "HR officer";
    const r = await fetch(API, json("PATCH", { no: it.no, action, note, by })).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); return; }
    setData((d) => d && { ...d, items: d.items.map((x) => (x.no === it.no ? { ...x, ...r.item } : x)) });
    load();
  };

  const items = useMemo(() => data?.items || [], [data]);
  const today = data?.today || new Date().toISOString().slice(0, 10);
  const kpi = useMemo(() => {
    const pending = items.filter((i) => BUCKET(i.status) === "pending").length;
    const onLeave = (data?.balances || []).filter((b) => b.on_leave_today).length;
    const ym = today.slice(0, 7);
    const monthDays = items.filter((i) => i.status === "approved" && String(i.from).startsWith(ym)).reduce((a, i) => a + (Number(i.days) || 0), 0);
    const unpaid = items.filter((i) => i.status === "approved" && i.type === "unpaid" && String(i.from).startsWith(ym)).reduce((a, i) => a + (Number(i.days) || 0), 0);
    return { pending, onLeave, monthDays, unpaid, staff: (data?.balances || []).length };
  }, [items, data, today]);

  const askPa = () => {
    const text = `Leave Management check for ${COMPANY}: ${kpi.onLeave} on leave today, ${kpi.pending} requests pending, ${num(kpi.monthDays)} leave days approved this month (${num(kpi.unpaid)} unpaid). Who should HR follow up?`;
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const TABS = [
    ["requests", "Leave requests", Inbox, kpi.pending],
    ["balances", "Leave balances", Wallet, null],
    ["policy", "Leave types & policy", BookOpenCheck, null],
    ["calendar", "Team calendar", CalendarDays, null],
  ];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm"><CalendarCheck2 size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Leave Management</h2>
          <div className="text-xs text-slate-400">ការគ្រប់គ្រងច្បាប់ឈប់សម្រាក · {COMPANY}</div>
        </div>
        <div className="w-full md:w-auto md:ml-auto grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            ["On leave today", kpi.onLeave, Users, "text-violet-700"],
            ["Pending requests", kpi.pending, Clock, "text-amber-600"],
            ["Leave days this month", num(kpi.monthDays), CalendarDays, "text-indigo-700"],
            ["Unpaid days this month", num(kpi.unpaid), CalendarX2, "text-rose-600"],
          ].map(([l, v, Icon, tone]) => (
            <div key={l} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 min-w-[120px]">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"><Icon size={12} /><span>{l}</span></div>
              <div className={`text-xl font-black leading-tight ${tone}`}>{data ? v : "…"}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center gap-1 md:gap-2 overflow-x-auto md:flex-wrap">
          {TABS.map(([k, l, Icon, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`shrink-0 flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon size={15} /><span>{l}</span>{n ? <span className={`ml-0.5 rounded-full px-1.5 text-[11px] ${tab === k ? "bg-white/25" : "bg-amber-100 text-amber-700"}`}>{n}</span> : null}
            </button>
          ))}
        </div>
        <button onClick={askPa} className="shrink-0 flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"><Sparkles size={15} /><span>Ask HR PA</span></button>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3">
        {err && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3"><span>{err}</span><button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {data && tab === "requests" && <Requests items={items} act={act} />}
        {data && tab === "balances" && <Balances balances={data.balances} kindOf={kindOf} year={data.year} />}
        {tab === "policy" && <Policy />}
        {tab === "calendar" && <LeaveCalendar today={today} />}
      </div>
    </div>
  );
}

/* ---------------- Leave requests (HR inbox) ---------------- */
function Requests({ items, act }) {
  const [bucket, setBucket] = useState("pending");
  const [dept, setDept] = useState("");
  const [line, setLine] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const PER = 50;

  const depts = useMemo(() => [...new Set(items.map((i) => i.department).filter(Boolean))].sort(), [items]);
  const lines = useMemo(() => [...new Set(items.filter((i) => !dept || i.department === dept).map((i) => i.line).filter(Boolean))].sort(), [items, dept]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((i) => (!dept || i.department === dept) && (!line || i.line === line) && (!type || i.type === type)
      && (!from || String(i.to) >= from) && (!to || String(i.from) <= to)
      && (!s || [i.name_en, i.name_kh, i.employee_no, i.no, i.reason].some((x) => String(x || "").toLowerCase().includes(s))));
  }, [items, dept, line, type, from, to, q]);
  const counts = useMemo(() => { const m = { pending: 0, approved: 0, rejected: 0, cancelled: 0 }; filtered.forEach((i) => { m[BUCKET(i.status)] = (m[BUCKET(i.status)] || 0) + 1; }); return m; }, [filtered]);
  const shown = useMemo(() => {
    const l = filtered.filter((i) => BUCKET(i.status) === bucket);
    return bucket === "pending" ? [...l].sort((a, b) => String(a.from).localeCompare(String(b.from))) : l;
  }, [filtered, bucket]);
  useEffect(() => setPage(1), [bucket, dept, line, type, from, to, q]);
  const pages = Math.max(1, Math.ceil(shown.length / PER));
  const rows = shown.slice((page - 1) * PER, page * PER);
  const reset = () => { setDept(""); setLine(""); setType(""); setFrom(""); setTo(""); setQ(""); };

  const pill = (k, l, tone) => (
    <button key={k} onClick={() => setBucket(k)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border ${bucket === k ? `${tone} text-white border-transparent` : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}>
      <span>{l}</span><span className={`rounded-full px-1.5 text-[11px] ${bucket === k ? "bg-white/25" : "bg-slate-100"}`}>{counts[k] || 0}</span>
    </button>
  );
  const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm";
  const lab = "block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1";

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        {pill("pending", "Pending", "bg-amber-500")}
        {pill("approved", "Approved", "bg-emerald-600")}
        {pill("rejected", "Rejected", "bg-rose-600")}
        {pill("cancelled", "Cancelled", "bg-slate-500")}
        <span className="ml-auto text-xs text-slate-400">Supervisor approves first, then HR records it.</span>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-3 grid grid-cols-2 md:grid-cols-4 xl:grid-cols-[1fr_1fr_1fr_150px_150px_1.4fr_auto] gap-2 items-end">
        <label><span className={lab}>Department</span><select value={dept} onChange={(e) => { setDept(e.target.value); setLine(""); }} className={`${sel} w-full`}><option value="">All departments</option>{depts.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
        <label><span className={lab}>Section</span><select value={line} onChange={(e) => setLine(e.target.value)} className={`${sel} w-full`} disabled={!lines.length}><option value="">All sections</option>{lines.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
        <label><span className={lab}>Leave type</span><select value={type} onChange={(e) => setType(e.target.value)} className={`${sel} w-full`}><option value="">All types</option>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label><span className={lab}>From date</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${sel} w-full`} /></label>
        <label><span className={lab}>To date</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${sel} w-full`} /></label>
        <label><span className={lab}>Search employee</span>
          <span className="relative block"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID or reason…" className={`${sel} w-full pl-8`} /></span>
        </label>
        <button onClick={reset} title="Clear filters" className="h-[34px] w-[34px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50"><RotateCcw size={15} /></button>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[1100px]">
          <thead>
            <tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider">
              {["Request", "Employee", "Department", "Leave type", "Dates", "Days", "Reason", "Stage", "Action"].map((h) => <th key={h} className="text-left px-3 py-2.5 font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.no} className="border-t border-slate-100 hover:bg-indigo-50/40 align-top">
                <td className="px-3 py-2 font-mono text-xs text-slate-500 whitespace-nowrap">{i.no}</td>
                <td className="px-3 py-2"><div className="font-bold text-slate-800">{i.name_en}</div><div className="text-xs text-slate-400">{i.name_kh ? `${i.name_kh} · ` : ""}{i.employee_no}</div></td>
                <td className="px-3 py-2 text-xs"><div className="font-semibold text-slate-700">{i.department}</div><div className="text-slate-400">{[i.line, i.position].filter(Boolean).join(" · ")}</div></td>
                <td className="px-3 py-2"><Chip cls={TYPE_TONE[i.type] || TYPE_TONE.annual}>{TYPE_LABEL[i.type] || i.type}</Chip></td>
                <td className="px-3 py-2 text-xs whitespace-nowrap">{fmt(i.from)}{i.to !== i.from ? <> → {fmt(i.to)}</> : null}{i.half_day ? <div className="text-slate-400">{i.half_day === "am" ? "Morning" : "Afternoon"}</div> : null}</td>
                <td className="px-3 py-2 font-bold text-slate-700">{num(i.days)}</td>
                <td className="px-3 py-2 text-xs text-slate-600 max-w-[240px]">{i.reason}{i.attachment ? <div className="mt-0.5 flex items-center gap-1 text-emerald-700"><Paperclip size={11} /><span>Certificate attached</span></div> : (i.type === "sick" || i.type === "maternity") ? <div className="mt-0.5 text-amber-600">No certificate</div> : null}</td>
                <td className="px-3 py-2"><Chip cls={STAGE[i.status]?.cls || ""}>{STAGE[i.status]?.label || i.status}</Chip></td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {String(i.status).startsWith("pending") ? (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => act(i, "approve")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"><Check size={13} /><span>{i.status === "pending_hr" ? "Approve (HR)" : "Approve (supervisor)"}</span></button>
                      <button onClick={() => act(i, "reject")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border border-rose-200 text-rose-700 hover:bg-rose-50"><X size={13} /><span>Reject</span></button>
                    </div>
                  ) : <span className="text-xs text-slate-400">{[...(i.chain || [])].reverse().find((c) => c.step !== "employee")?.by || "—"}</span>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="px-3 py-12 text-center text-slate-400"><div className="font-bold text-slate-600">No requests here</div><div className="text-xs">Everything is clear for now.</div></td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Showing {shown.length ? (page - 1) * PER + 1 : 0}–{Math.min(page * PER, shown.length)} of {shown.length}</span>
        <div className="flex items-center gap-1">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40">‹ Prev</button>
          <span className="px-2 font-bold">{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40">Next ›</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Leave balances ---------------- */
function Balances({ balances, kindOf, year }) {
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [low, setLow] = useState(false);
  const [page, setPage] = useState(1);
  const PER = 50;
  const depts = useMemo(() => [...new Set(balances.map((b) => b.department))].sort(), [balances]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return balances
      .filter((b) => (!dept || b.department === dept) && (!s || [b.name_en, b.name_kh, b.no].some((x) => String(x || "").toLowerCase().includes(s))))
      .filter((b) => !low || (kindOf(b.no) !== "intern" && b.annual.available <= 2))
      .sort((a, b) => String(a.department).localeCompare(String(b.department)) || String(a.name_en).localeCompare(String(b.name_en)));
  }, [balances, dept, q, low, kindOf]);
  useEffect(() => setPage(1), [dept, q, low]);
  const pages = Math.max(1, Math.ceil(shown.length / PER));
  const rows = shown.slice((page - 1) * PER, page * PER);
  const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm";
  const th = "px-3 py-2 font-bold text-left";

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={sel}><option value="">All departments</option>{depts.map((d) => <option key={d} value={d}>{d}</option>)}</select>
        <span className="relative"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ID…" className={`${sel} pl-8 w-56`} /></span>
        <label className="flex items-center gap-1.5 text-sm text-slate-600"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /><span>2 days or less left</span></label>
        <span className="ml-auto text-xs text-slate-400">Year {year} · accrued 1.5 days per month (Art. 166) · special leave is deducted from annual leave</span>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[1150px]">
          <thead>
            <tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider">
              <th className={th} rowSpan={2}>Employee</th><th className={th} rowSpan={2}>Department</th><th className={th} rowSpan={2}>Contract</th>
              <th className="px-3 py-1.5 font-bold text-center bg-indigo-700" colSpan={5}>Annual leave</th>
              <th className={`${th} text-center`} rowSpan={2}>Sick</th><th className={`${th} text-center`} rowSpan={2}>Special</th><th className={`${th} text-center`} rowSpan={2}>Maternity</th><th className={`${th} text-center`} rowSpan={2}>Unpaid</th><th className={th} rowSpan={2}>Today</th>
            </tr>
            <tr className="bg-indigo-500 text-white text-[10px] uppercase tracking-wider">
              {["Accrued to date", "Leave taken", "Deductions", "Pending", "Available"].map((h) => <th key={h} className="px-2 py-1.5 font-bold text-center">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const kind = kindOf(b.no);
              const intern = kind === "intern";
              const a = b.annual;
              return (
                <tr key={b.no} className="border-t border-slate-100 hover:bg-indigo-50/40">
                  <td className="px-3 py-2"><div className="font-bold text-slate-800">{b.name_en}</div><div className="text-xs text-slate-400">{b.name_kh ? `${b.name_kh} · ` : ""}{b.no}</div></td>
                  <td className="px-3 py-2 text-xs"><div className="font-semibold text-slate-700">{b.department}</div><div className="text-slate-400">{[b.line, b.position].filter(Boolean).join(" · ")}</div></td>
                  <td className="px-3 py-2">{kind ? <Chip cls={KIND_TONE[kind]}>{KIND_LABEL[kind]}</Chip> : "—"}</td>
                  {intern ? (
                    <td colSpan={5} className="px-2 py-2 text-center text-xs font-bold text-slate-400 bg-slate-50">N/A · Internship · No AL entitlement</td>
                  ) : (
                    <>
                      <td className="px-2 py-2 text-center text-indigo-700 font-bold">{num(a.accrued)}d</td>
                      <td className="px-2 py-2 text-center text-rose-600 font-bold">{num(a.taken)}d</td>
                      <td className="px-2 py-2 text-center text-rose-500">{a.deductions ? `${num(a.deductions)}d` : "—"}</td>
                      <td className="px-2 py-2 text-center text-amber-600">{a.pending ? `${num(a.pending)}d` : "—"}</td>
                      <td className="px-2 py-2 text-center"><span className={`inline-block min-w-[44px] rounded-md px-2 py-0.5 font-black ${a.available <= 0 ? "bg-rose-50 text-rose-700" : a.available <= 2 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{num(a.available)}d</span></td>
                    </>
                  )}
                  <td className="px-2 py-2 text-center">{b.sick ? `${num(b.sick)}d` : "—"}</td>
                  <td className="px-2 py-2 text-center">{b.special ? `${num(b.special)}d` : "—"}</td>
                  <td className="px-2 py-2 text-center">{b.maternity ? `${num(b.maternity)}d` : "—"}</td>
                  <td className="px-2 py-2 text-center text-rose-600">{b.unpaid ? `${num(b.unpaid)}d` : "—"}</td>
                  <td className="px-3 py-2">{b.on_leave_today ? <Chip cls={TYPE_TONE[b.on_leave_today.type] || TYPE_TONE.annual}>{TYPE_LABEL[b.on_leave_today.type] || "On leave"}</Chip> : <span className="text-xs text-slate-400">At work</span>}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={13} className="px-3 py-10 text-center text-slate-400">No one matches.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Showing {shown.length ? (page - 1) * PER + 1 : 0}–{Math.min(page * PER, shown.length)} of {shown.length} employees</span>
        <div className="flex items-center gap-1">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40">‹ Prev</button>
          <span className="px-2 font-bold">{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40">Next ›</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Leave types & policy ---------------- */
function Policy() {
  const [rows, setRows] = useState(() => {
    try { const s = JSON.parse(localStorage.getItem(POLICY_KEY) || "null"); if (Array.isArray(s) && s.length === POLICY_DEFAULT.length) return s; } catch { /* default */ }
    return POLICY_DEFAULT;
  });
  const [edit, setEdit] = useState(false);
  const [saved, setSaved] = useState("");
  const set = (k, patch) => setRows((r) => r.map((x) => (x.key === k ? { ...x, ...patch } : x)));
  const save = () => { localStorage.setItem(POLICY_KEY, JSON.stringify(rows)); setEdit(false); setSaved("Saved (demo: kept in this browser)."); setTimeout(() => setSaved(""), 3000); };
  const reset = () => { localStorage.removeItem(POLICY_KEY); setRows(POLICY_DEFAULT); setEdit(false); };
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        <div>
          <div className="font-black text-slate-800">Leave types & policy</div>
          <div className="text-xs text-slate-500">Cambodian Labour Law defaults · HR confirms before going live</div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {saved && <span className="text-xs text-emerald-700">{saved}</span>}
          {edit ? (
            <>
              <button onClick={reset} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600"><span>Reset to law defaults</span></button>
              <button onClick={save} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white"><span>Save</span></button>
            </>
          ) : <button onClick={() => setEdit(true)} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white"><span>Edit policy</span></button>}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {rows.map((r) => (
          <div key={r.key} className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2"><Chip cls={TYPE_TONE[r.key]}>{TYPE_LABEL[r.key]}</Chip><span className="text-[11px] text-slate-400">{r.law}</span></div>
            <div className="flex items-baseline gap-1.5">
              {edit && r.key !== "unpaid" ? <input type="number" min={0} value={r.days} onChange={(e) => set(r.key, { days: Number(e.target.value) || 0 })} className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-2xl font-black" /> : <span className="text-3xl font-black text-slate-800">{r.key === "unpaid" ? "—" : r.days}</span>}
              <span className="text-sm text-slate-500">{r.unit}</span>
            </div>
            <div className="text-xs text-slate-600 leading-snug">{r.accrual}</div>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
              <label className={`flex items-center gap-1 text-[11px] font-bold rounded-md border px-2 py-0.5 ${r.paid ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
                {edit && <input type="checkbox" checked={r.paid} onChange={(e) => set(r.key, { paid: e.target.checked })} />}<span>{r.paid ? "Paid" : "Unpaid"}</span>
              </label>
              <label className={`flex items-center gap-1 text-[11px] font-bold rounded-md border px-2 py-0.5 ${r.cert ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                {edit && <input type="checkbox" checked={r.cert} onChange={(e) => set(r.key, { cert: e.target.checked })} />}<span>{r.cert ? "Certificate required" : "No certificate"}</span>
              </label>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
        <div className="font-bold text-slate-800">Rules used in this demo</div>
        <div>Working week Monday–Saturday (48 h), Sunday off; public holidays are not counted as leave days.</div>
        <div>Approval: employee applies → supervisor / head approves → HR records it. A rejection needs a reason.</div>
        <div>Unpaid leave is deducted in payroll: basic ÷ working days in the month × unpaid days.</div>
        <div>Interns have no annual-leave entitlement.</div>
      </div>
    </div>
  );
}
