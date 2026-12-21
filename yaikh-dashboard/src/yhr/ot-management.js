/* YHR → OT Management (Gamini 2026-12-21). Demo company TEST FACTORY CO LTD, fake people only.
 * Tabs:
 *   OT requests       — Pending / Approved / Rejected with counts; filters department, line, date range, search;
 *                       Approve / Reject (one or many, optimistic); "Plan OT for a line" creates pending requests.
 *   OT actuals        — per person per day: planned vs actual OT from the face-scan OT IN / OUT (same days as the
 *                       Attendance Daily report's TOTAL OT), variance, rate 150% / 200%, cost.
 *   By department / line — hours and cost, chart + table, top OT staff.
 *   Compliance alerts — over 2 h a day (worked or planned), OT without an approved request, 3+ heavy-OT days in a row.
 * API: GET /api/hr-attendance?ot=1&from=&to= · POST { action: "ot_decide", nos, decision } · POST { action: "ot_plan", line, date, start, end, reason, employee_nos }
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ClockPlus, Inbox, ListChecks, BarChart3, ShieldAlert, Check, X, Search, RotateCcw, Users, Clock, DollarSign, CalendarRange, Sparkles, Plus, Timer } from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-attendance";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtD = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
/** Hours → hh:mm (never mm ≥ 60), same as the Daily report. */
export const hhmm = (h) => {
  if (h == null || Number.isNaN(Number(h))) return "—";
  const neg = Number(h) < 0; const m = Math.round(Math.abs(Number(h)) * 60);
  return `${neg ? "−" : ""}${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm";
const lab = "block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1";
const STATUS = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};
const RATE = { normal: ["150%", "bg-indigo-50 text-indigo-700 border-indigo-200"], night: ["200% night", "bg-violet-50 text-violet-700 border-violet-200"], "rest day": ["200% rest day", "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200"], holiday: ["200% holiday", "bg-pink-50 text-pink-700 border-pink-200"] };
const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
const Person = ({ p, no }) => (
  <div className="min-w-0">
    <div className="font-bold text-slate-800 truncate">{p?.name || no}</div>
    <div className="text-[11px] text-slate-400 truncate">{p?.name_kh ? `${p.name_kh} · ` : ""}{no}</div>
  </div>
);

export default function OtManagement() {
  const qs = new URLSearchParams(window.location.search);
  const [tab, setTab] = useState(qs.get("tab") || "requests");
  const [range, setRange] = useState({ from: qs.get("from") || "", to: qs.get("to") || "" });
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);

  const load = useCallback(() => {
    setErr(""); setLoading(true);
    const p = new URLSearchParams({ ot: "1" });
    if (range.from) p.set("from", range.from);
    if (range.to) p.set("to", range.to);
    fetch(`${API}?${p}`).then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error(j?.error || "load failed");
      setData(j);
      if (!range.from) setRange({ from: j.from, to: j.to });
    }).catch((e) => setErr(`Could not load OT records. ${e.message || ""}`)).finally(() => setLoading(false));
  }, [range.from, range.to]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const people = useMemo(() => new Map((data?.people || []).map((p) => [p.no, p])), [data]);
  const kpi = data?.kpi;

  const decide = async (nos, decision) => {
    if (!nos.length) return;
    let note = "";
    if (decision === "reject") { note = window.prompt(`Reason for rejecting ${nos.length} OT request(s):`, "") || ""; if (!note.trim()) return; }
    const status = decision === "approve" ? "approved" : "rejected"; const set = new Set(nos);
    setData((d) => d && { ...d, kpi: { ...d.kpi, pending: Math.max(0, d.kpi.pending - d.requests.filter((r) => set.has(r.no) && r.status === "pending").length) }, requests: d.requests.map((r) => (set.has(r.no) && r.status === "pending" ? { ...r, status, decided_by: "HR officer", note: note || null } : r)) });
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "ot_decide", nos, decision, note, by: "HR officer" }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); load(); }
  };

  const askPa = () => {
    if (!kpi) return;
    const text = `OT check for ${COMPANY}: ${hhmm(kpi.week_h)} OT this week, ${hhmm(kpi.month_h)} this month costing ${usd(kpi.month_cost)}, ${kpi.today_staff} staff on OT today, ${kpi.pending} OT requests pending, ${kpi.near_cap} staff near the 2 h/day cap. Which lines should HR watch?`;
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const pendingInRange = (data?.requests || []).filter((r) => r.status === "pending").length;
  const TABS = [
    ["requests", "OT requests", Inbox, pendingInRange],
    ["actuals", "OT actuals", ListChecks, null],
    ["breakdown", "By department / line", BarChart3, null],
    ["alerts", "Compliance alerts", ShieldAlert, data?.alerts?.length || null],
  ];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-700 text-white flex items-center justify-center shadow-sm"><ClockPlus size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">OT Management</h2>
          <div className="text-xs text-slate-400">ការគ្រប់គ្រងម៉ោងបន្ថែម · {COMPANY}</div>
        </div>
        <div className="w-full xl:w-auto xl:ml-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[
            ["OT hours this week", kpi ? hhmm(kpi.week_h) : "…", Clock, "text-indigo-700"],
            ["OT hours this month", kpi ? hhmm(kpi.month_h) : "…", CalendarRange, "text-violet-700"],
            ["Staff on OT today", kpi ? kpi.today_staff : "…", Users, "text-sky-700"],
            ["Pending OT requests", kpi ? kpi.pending : "…", Inbox, "text-amber-600"],
            ["OT cost this month", kpi ? usd(kpi.month_cost) : "…", DollarSign, "text-emerald-700"],
            ["Staff near the cap", kpi ? kpi.near_cap : "…", ShieldAlert, "text-rose-600"],
          ].map(([l, v, Icon, tone]) => (
            <div key={l} title={l === "Staff near the cap" ? data?.near_cap_rule || "" : ""} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 min-w-[120px]">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400"><Icon size={12} /><span>{l}</span></div>
              <div className={`text-xl font-black leading-tight ${tone}`}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center gap-1 md:gap-2 overflow-x-auto md:flex-wrap">
          {TABS.map(([k, l, Icon, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`shrink-0 flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon size={15} /><span>{l}</span>{n ? <span className={`ml-0.5 rounded-full px-1.5 text-[11px] ${tab === k ? "bg-white/25" : k === "alerts" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{n}</span> : null}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <label className="text-xs"><span className={lab}>From date</span><input type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className={sel} /></label>
          <label className="text-xs"><span className={lab}>To date</span><input type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className={sel} /></label>
        </div>
        <button onClick={() => setPlanOpen(true)} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap"><Plus size={15} /><span>Plan OT for a line</span></button>
        <button onClick={askPa} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"><Sparkles size={15} /><span>Ask HR PA</span></button>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3">
        <div className="mb-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-[12px] text-indigo-900">
          <b>Cambodian Labour Law:</b> OT is voluntary · 150% on normal working days · 200% at night, on the weekly rest day and on public holidays (Art. 139, Prakas 112/25) · demo cap: 2 h a day · hours and OT from the AI CAM face scan, the same as the Attendance Daily report and payroll.
        </div>
        {err && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3"><span>{err}</span><button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading OT records…</div>}
        {data && loading && <div className="mb-2 text-xs text-slate-400">Updating…</div>}
        {data && tab === "requests" && <Requests data={data} people={people} decide={decide} />}
        {data && tab === "actuals" && <Actuals data={data} people={people} emp={qs.get("emp") || ""} />}
        {data && tab === "breakdown" && <Breakdown data={data} people={people} />}
        {data && tab === "alerts" && <Alerts data={data} people={people} />}
      </div>
      {planOpen && data && <PlanModal data={data} onClose={() => setPlanOpen(false)} onDone={() => { setPlanOpen(false); setTab("requests"); load(); }} />}
    </div>
  );
}

/* ---------------- shared filters ---------------- */
function useFilters(data, people, rows, extra) {
  const [dept, setDept] = useState("");
  const [line, setLine] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState(extra?.q || "");
  const depts = useMemo(() => (data.departments || []).map((d) => d.name), [data]);
  const lines = useMemo(() => [...new Set((data.people || []).filter((p) => p.line && (!dept || p.dept === dept)).map((p) => p.line))].sort(), [data, dept]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => {
      const p = people.get(r.employee_no || r.no);
      return (!dept || p?.dept === dept) && (!line || p?.line === line) && (!from || r.date >= from) && (!to || r.date <= to)
        && (!s || [p?.name, p?.name_kh, r.employee_no || r.no, r.reason, r.requested_by?.name].some((x) => String(x || "").toLowerCase().includes(s)));
    });
  }, [rows, people, dept, line, from, to, q]);
  const bar = (
    <div className="rounded-xl bg-white border border-slate-200 p-3 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
      <label><span className={lab}>Department</span><select value={dept} onChange={(e) => { setDept(e.target.value); setLine(""); }} className={`${sel} w-full`}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select></label>
      <label><span className={lab}>Section / line</span><select value={line} onChange={(e) => setLine(e.target.value)} className={`${sel} w-full`}><option value="">All lines</option>{lines.map((l) => <option key={l}>{l}</option>)}</select></label>
      <label><span className={lab}>From</span><input type="date" value={from} min={data.from} max={data.to} onChange={(e) => setFrom(e.target.value)} className={`${sel} w-full`} /></label>
      <label><span className={lab}>To</span><input type="date" value={to} min={data.from} max={data.to} onChange={(e) => setTo(e.target.value)} className={`${sel} w-full`} /></label>
      <label className="col-span-2 md:col-span-1"><span className={lab}>Search employee</span><span className="relative block"><Search size={14} className="absolute left-2 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ID…" className={`${sel} w-full pl-7`} /></span></label>
      <button onClick={() => { setDept(""); setLine(""); setFrom(""); setTo(""); setQ(""); }} className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"><RotateCcw size={14} /><span>Reset</span></button>
    </div>
  );
  return { filtered, bar, key: [dept, line, from, to, q].join("|") };
}
function Pager({ page, pages, setPage, total }) {
  return (
    <div className="flex items-center justify-between text-xs text-slate-500 px-1">
      <span>Showing {total ? (page - 1) * 50 + 1 : 0} to {Math.min(page * 50, total)} of {total}</span>
      <span className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40">‹ Prev</button>
        <span className="font-bold">{page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-2 py-1 rounded border border-slate-200 bg-white disabled:opacity-40">Next ›</button>
      </span>
    </div>
  );
}

/* ---------------- OT requests ---------------- */
function Requests({ data, people, decide }) {
  const [bucket, setBucket] = useState("pending");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState(() => new Set());
  const { filtered, bar, key } = useFilters(data, people, data.requests);
  const counts = useMemo(() => { const m = { pending: 0, approved: 0, rejected: 0 }; filtered.forEach((r) => { m[r.status] = (m[r.status] || 0) + 1; }); return m; }, [filtered]);
  const shown = useMemo(() => { const l = filtered.filter((r) => r.status === bucket); return bucket === "pending" ? [...l].sort((a, b) => a.date.localeCompare(b.date)) : l; }, [filtered, bucket]);
  useEffect(() => { setPage(1); setPicked(new Set()); }, [bucket, key]);
  const pages = Math.max(1, Math.ceil(shown.length / 50));
  const rows = shown.slice((page - 1) * 50, page * 50);
  const allOn = rows.length > 0 && rows.every((r) => picked.has(r.no));
  const toggle = (no) => setPicked((s) => { const n = new Set(s); n.has(no) ? n.delete(no) : n.add(no); return n; });
  const pill = (k, l, tone) => (
    <button key={k} onClick={() => setBucket(k)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border ${bucket === k ? `${tone} text-white border-transparent` : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}>
      <span>{l}</span><span className={`rounded-full px-1.5 text-[11px] ${bucket === k ? "bg-white/25" : "bg-slate-100"}`}>{counts[k] || 0}</span>
    </button>
  );
  const go = (nos, d) => { decide(nos, d); setPicked(new Set()); };
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        {pill("pending", "Pending", "bg-amber-500")}
        {pill("approved", "Approved", "bg-emerald-600")}
        {pill("rejected", "Rejected", "bg-rose-600")}
        {bucket === "pending" && picked.size > 0 && (
          <span className="ml-auto flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">{picked.size} selected</span>
            <button onClick={() => go([...picked], "approve")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"><Check size={14} /><span>Approve</span></button>
            <button onClick={() => go([...picked], "reject")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"><X size={14} /><span>Reject</span></button>
          </span>
        )}
      </div>
      {bar}
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[1000px]">
          <thead><tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider">
            {bucket === "pending" && <th className="px-3 py-2 w-8"><input type="checkbox" checked={allOn} onChange={() => setPicked(allOn ? new Set() : new Set(rows.map((r) => r.no)))} /></th>}
            <th className="px-3 py-2 text-left">Employee</th><th className="px-3 py-2 text-left">Line</th><th className="px-3 py-2 text-left">Date</th>
            <th className="px-3 py-2 text-left">Planned OT window</th><th className="px-3 py-2 text-right">Hours</th><th className="px-3 py-2 text-left">Reason</th>
            <th className="px-3 py-2 text-left">Requested by</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-right">Action</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => { const p = people.get(r.employee_no); const over = Number(r.planned_h) > data.cap_h; return (
              <tr key={r.no} className="border-t border-slate-100 hover:bg-slate-50">
                {bucket === "pending" && <td className="px-3 py-2"><input type="checkbox" checked={picked.has(r.no)} onChange={() => toggle(r.no)} /></td>}
                <td className="px-3 py-2"><Person p={p} no={r.employee_no} /></td>
                <td className="px-3 py-2 text-xs text-slate-600">{p?.line || p?.dept || "—"}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtD(r.date)}</td>
                <td className="px-3 py-2 font-mono text-xs">{r.start}–{r.end}</td>
                <td className={`px-3 py-2 text-right font-mono font-bold ${over ? "text-rose-600" : "text-slate-800"}`}>{hhmm(r.planned_h)}{over && <span className="ml-1 text-[10px]">over cap</span>}</td>
                <td className="px-3 py-2 text-xs">{r.reason}</td>
                <td className="px-3 py-2 text-xs"><div className="font-semibold text-slate-700">{r.requested_by?.name || "—"}</div><div className="text-slate-400">{r.requested_by?.title || ""}</div></td>
                <td className="px-3 py-2"><Chip cls={STATUS[r.status]}>{r.status}</Chip>{r.note && <div className="text-[11px] text-slate-400 mt-0.5 max-w-[180px] truncate" title={r.note}>{r.note}</div>}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">{r.status === "pending" ? (<>
                  <button onClick={() => go([r.no], "approve")} className="px-2 py-1 rounded-md bg-emerald-600 text-white text-xs font-bold mr-1">Approve</button>
                  <button onClick={() => go([r.no], "reject")} className="px-2 py-1 rounded-md bg-rose-600 text-white text-xs font-bold">Reject</button>
                </>) : <span className="text-[11px] text-slate-400">{r.decided_by || ""}</span>}</td>
              </tr>
            ); })}
            {!rows.length && <tr><td colSpan={10} className="text-center text-slate-400 py-10">No {bucket} OT requests for these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} setPage={setPage} total={shown.length} />
    </div>
  );
}

/* ---------------- OT actuals ---------------- */
function Actuals({ data, people, emp }) {
  const [page, setPage] = useState(1);
  const { filtered, bar, key } = useFilters(data, people, data.actuals, { q: emp });
  const rows0 = useMemo(() => [...filtered].sort((a, b) => b.date.localeCompare(a.date) || a.no.localeCompare(b.no)), [filtered]);
  useEffect(() => setPage(1), [key]);
  const pages = Math.max(1, Math.ceil(rows0.length / 50));
  const rows = rows0.slice((page - 1) * 50, page * 50);
  const tot = useMemo(() => rows0.reduce((a, r) => ({ h: a.h + r.ot_h, p: a.p + (r.planned_h || 0), c: a.c + r.cost }), { h: 0, p: 0, c: 0 }), [rows0]);
  return (
    <div className="space-y-3">
      {bar}
      <div className="grid grid-cols-3 gap-2">
        {[["Actual OT", hhmm(tot.h), "text-indigo-700"], ["Planned OT", hhmm(tot.p), "text-slate-700"], ["OT cost", usd(tot.c), "text-emerald-700"]].map(([l, v, t]) => (
          <div key={l} className="rounded-xl bg-white border border-slate-200 px-3 py-2"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{l}</div><div className={`text-lg font-black ${t}`}>{v}</div></div>
        ))}
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[1000px]">
          <thead><tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider">
            <th className="px-3 py-2 text-left">Employee</th><th className="px-3 py-2 text-left">Line</th><th className="px-3 py-2 text-left">Date</th>
            <th className="px-3 py-2 text-left">Planned window</th><th className="px-3 py-2 text-center">OT in</th><th className="px-3 py-2 text-center">OT out</th>
            <th className="px-3 py-2 text-right">Planned</th><th className="px-3 py-2 text-right">Actual</th><th className="px-3 py-2 text-right">Variance</th>
            <th className="px-3 py-2 text-left">Rate</th><th className="px-3 py-2 text-right">Cost</th><th className="px-3 py-2 text-left">Request</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => { const p = people.get(r.no); const v = r.planned_h == null ? null : r.ot_h - r.planned_h; const [rl, rc] = RATE[r.rate_why] || RATE.normal; return (
              <tr key={`${r.no}|${r.date}`} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2"><Person p={p} no={r.no} /></td>
                <td className="px-3 py-2 text-xs text-slate-600">{p?.line || p?.dept || "—"}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtD(r.date)}</td>
                <td className="px-3 py-2 font-mono text-xs">{r.planned_window || "—"}</td>
                <td className="px-3 py-2 text-center font-mono">{r.ot_in || "—"}</td>
                <td className="px-3 py-2 text-center font-mono">{r.ot_out || "—"}</td>
                <td className="px-3 py-2 text-right font-mono">{r.planned_h == null ? "—" : hhmm(r.planned_h)}</td>
                <td className="px-3 py-2 text-right font-mono font-bold text-indigo-700">{hhmm(r.ot_h)}</td>
                <td className={`px-3 py-2 text-right font-mono ${v == null ? "text-slate-400" : v > 0 ? "text-rose-600" : v < 0 ? "text-amber-600" : "text-emerald-600"}`}>{v == null ? "—" : v === 0 ? "00:00" : `${v > 0 ? "+" : ""}${hhmm(v)}`}</td>
                <td className="px-3 py-2"><Chip cls={rc}>{rl}</Chip></td>
                <td className="px-3 py-2 text-right font-mono">{usd(r.cost)}</td>
                <td className="px-3 py-2">{r.req_status ? <Chip cls={STATUS[r.req_status]}>{r.req_status}</Chip> : <Chip cls="bg-rose-50 text-rose-700 border-rose-200">no request</Chip>}</td>
              </tr>
            ); })}
            {!rows.length && <tr><td colSpan={12} className="text-center text-slate-400 py-10">No OT worked for these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} setPage={setPage} total={rows0.length} />
    </div>
  );
}

/* ---------------- By department / line ---------------- */
function Breakdown({ data, people }) {
  const { filtered, bar } = useFilters(data, people, data.actuals);
  const agg = useMemo(() => {
    const d = new Map(), l = new Map(), p = new Map();
    for (const r of filtered) {
      const x = people.get(r.no); const dk = x?.dept || "Other"; const lk = x?.line || dk;
      for (const [m, k] of [[d, dk], [l, lk], [p, r.no]]) { const o = m.get(k) || { k, h: 0, c: 0, staff: new Set(), days: 0 }; o.h += r.ot_h; o.c += r.cost; o.staff.add(r.no); o.days += 1; m.set(k, o); }
    }
    const arr = (m) => [...m.values()].sort((a, b) => b.h - a.h);
    return { d: arr(d), l: arr(l), p: arr(p).slice(0, 10) };
  }, [filtered, people]);
  const max = Math.max(1, ...agg.d.map((x) => x.h));
  return (
    <div className="space-y-3">
      {bar}
      <div className="grid lg:grid-cols-2 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="font-black text-slate-800 mb-2">OT hours by department</div>
          <div className="space-y-1.5">
            {agg.d.map((x) => (
              <div key={x.k} className="flex items-center gap-2 text-xs">
                <span className="w-36 truncate font-semibold text-slate-600">{x.k}</span>
                <span className="flex-1 h-4 rounded bg-slate-100 overflow-hidden"><span className="block h-full rounded bg-gradient-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${(x.h / max) * 100}%` }} /></span>
                <span className="w-16 text-right font-mono font-bold">{hhmm(x.h)}</span>
                <span className="w-20 text-right font-mono text-emerald-700">{usd(x.c)}</span>
              </div>
            ))}
            {!agg.d.length && <div className="text-slate-400 text-sm py-6 text-center">No OT for these filters.</div>}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="font-black text-slate-800 mb-2 flex items-center gap-1.5"><Timer size={16} className="text-fuchsia-600" />Top OT staff</div>
          <table className="w-full text-sm"><tbody>
            {agg.p.map((x, i) => { const p = people.get(x.k); return (
              <tr key={x.k} className="border-t border-slate-100"><td className="py-1.5 pr-2 text-slate-400 font-bold">{i + 1}</td><td className="py-1.5"><Person p={p} no={x.k} /></td><td className="py-1.5 text-xs text-slate-500">{p?.line || p?.dept}</td><td className="py-1.5 text-right text-xs text-slate-500">{x.days} days</td><td className="py-1.5 text-right font-mono font-bold">{hhmm(x.h)}</td><td className="py-1.5 text-right font-mono text-emerald-700">{usd(x.c)}</td></tr>
            ); })}
          </tbody></table>
        </div>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead><tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider"><th className="px-3 py-2 text-left">Line / section</th><th className="px-3 py-2 text-right">Staff on OT</th><th className="px-3 py-2 text-right">OT person-days</th><th className="px-3 py-2 text-right">OT hours</th><th className="px-3 py-2 text-right">Avg per person</th><th className="px-3 py-2 text-right">OT cost</th></tr></thead>
          <tbody>
            {agg.l.map((x) => (
              <tr key={x.k} className="border-t border-slate-100"><td className="px-3 py-2 font-semibold">{x.k}</td><td className="px-3 py-2 text-right">{x.staff.size}</td><td className="px-3 py-2 text-right">{x.days}</td><td className="px-3 py-2 text-right font-mono font-bold">{hhmm(x.h)}</td><td className="px-3 py-2 text-right font-mono">{hhmm(x.h / Math.max(1, x.staff.size))}</td><td className="px-3 py-2 text-right font-mono text-emerald-700">{usd(x.c)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- Compliance alerts ---------------- */
const ALERT = {
  over_cap: ["Over 2 h a day", "bg-rose-50 text-rose-700 border-rose-200"],
  no_request: ["OT without an approved request", "bg-amber-50 text-amber-700 border-amber-200"],
  streak: ["Heavy OT days in a row", "bg-violet-50 text-violet-700 border-violet-200"],
};
function Alerts({ data, people }) {
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const rowsAll = useMemo(() => data.alerts.map((a) => ({ ...a, employee_no: a.no })), [data]);
  const { filtered, bar, key } = useFilters(data, people, rowsAll);
  const counts = useMemo(() => { const m = {}; filtered.forEach((a) => { m[a.kind] = (m[a.kind] || 0) + 1; }); return m; }, [filtered]);
  const shown = useMemo(() => filtered.filter((a) => !kind || a.kind === kind).sort((a, b) => b.date.localeCompare(a.date)), [filtered, kind]);
  useEffect(() => setPage(1), [kind, key]);
  const pages = Math.max(1, Math.ceil(shown.length / 50));
  const rows = shown.slice((page - 1) * 50, page * 50);
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-3 gap-2">
        {Object.entries(ALERT).map(([k, [l, c]]) => (
          <button key={k} onClick={() => setKind(kind === k ? "" : k)} className={`rounded-xl border px-3 py-2 text-left ${c} ${kind === k ? "ring-2 ring-indigo-400" : ""}`}>
            <div className="text-[11px] font-bold uppercase tracking-wider">{l}</div><div className="text-2xl font-black">{counts[k] || 0}</div>
          </button>
        ))}
      </div>
      {bar}
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead><tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider"><th className="px-3 py-2 text-left">Alert</th><th className="px-3 py-2 text-left">Employee</th><th className="px-3 py-2 text-left">Line</th><th className="px-3 py-2 text-left">Date</th><th className="px-3 py-2 text-right">Hours</th><th className="px-3 py-2 text-left">Detail</th></tr></thead>
          <tbody>
            {rows.map((a, i) => { const p = people.get(a.no); const [l, c] = ALERT[a.kind]; return (
              <tr key={`${a.kind}|${a.no}|${a.date}|${i}`} className="border-t border-slate-100"><td className="px-3 py-2"><Chip cls={c}>{l}</Chip></td><td className="px-3 py-2"><Person p={p} no={a.no} /></td><td className="px-3 py-2 text-xs text-slate-600">{p?.line || p?.dept}</td><td className="px-3 py-2 whitespace-nowrap">{fmtD(a.date)}{a.to ? ` → ${fmtD(a.to)}` : ""}</td><td className="px-3 py-2 text-right font-mono font-bold">{hhmm(a.hours)}</td><td className="px-3 py-2 text-xs text-slate-600">{a.detail}</td></tr>
            ); })}
            {!rows.length && <tr><td colSpan={6} className="text-center text-emerald-600 font-semibold py-10">No compliance alerts for these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} setPage={setPage} total={shown.length} />
    </div>
  );
}

/* ---------------- Plan OT for a line ---------------- */
function PlanModal({ data, onClose, onDone }) {
  const lines = useMemo(() => [...new Set((data.people || []).map((p) => p.line).filter(Boolean))].sort(), [data]);
  const [line, setLine] = useState(lines[0] || "");
  const [date, setDate] = useState(addDays(data.today, 1));
  const [start, setStart] = useState("16:05");
  const [end, setEnd] = useState("18:05");
  const [reason, setReason] = useState("Shipment deadline");
  const staff = useMemo(() => (data.people || []).filter((p) => p.line === line), [data, line]);
  const [picked, setPicked] = useState(() => new Set());
  useEffect(() => setPicked(new Set(staff.map((p) => p.no))), [staff]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const mins = (() => { const t = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)); let m = t(end) - t(start); if (m <= 0) m += 1440; return m; })();
  const save = async () => {
    setBusy(true); setMsg("");
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "ot_plan", line, date, start, end, reason, employee_nos: [...picked], by: "HR officer" }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error || "Failed"); return; }
    alert(`${r.created} OT request(s) created for ${line} on ${fmtD(date)}${r.skipped ? ` · ${r.skipped} already had a request` : ""}.`);
    onDone();
  };
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2"><ClockPlus size={18} className="text-fuchsia-600" /><div className="font-black text-slate-800">Plan OT for a line</div><button onClick={onClose} className="ml-auto p-1 rounded hover:bg-slate-100"><X size={18} /></button></div>
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          <label><span className={lab}>Line</span><select value={line} onChange={(e) => setLine(e.target.value)} className={`${sel} w-full`}>{lines.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label><span className={lab}>Date</span><input type="date" value={date} min={data.today} onChange={(e) => setDate(e.target.value)} className={`${sel} w-full`} /></label>
          <label><span className={lab}>OT from</span><input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={`${sel} w-full`} /></label>
          <label><span className={lab}>OT to</span><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={`${sel} w-full`} /></label>
          <label className="col-span-2"><span className={lab}>Reason</span><select value={reason} onChange={(e) => setReason(e.target.value)} className={`${sel} w-full`}>{["Shipment deadline", "Rework", "Line balancing", "Urgent sample", "Inventory count", "Machine breakdown catch-up"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <div className="col-span-2 flex items-end"><div className={`text-sm font-bold ${mins / 60 > data.cap_h ? "text-rose-600" : "text-slate-700"}`}>{hhmm(mins / 60)} per person{mins / 60 > data.cap_h ? " — over the 2 h daily cap" : ""}</div></div>
        </div>
        <div className="px-4 pb-2 flex items-center gap-2 text-xs"><span className="font-bold text-slate-500">Staff ({picked.size}/{staff.length})</span><button onClick={() => setPicked(new Set(staff.map((p) => p.no)))} className="text-indigo-600 font-bold">All</button><button onClick={() => setPicked(new Set())} className="text-slate-500 font-bold">None</button></div>
        <div className="px-4 flex-1 overflow-y-auto grid sm:grid-cols-2 gap-1 pb-3">
          {staff.map((p) => (
            <label key={p.no} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2 py-1.5 text-sm hover:bg-slate-50">
              <input type="checkbox" checked={picked.has(p.no)} onChange={() => setPicked((s) => { const n = new Set(s); n.has(p.no) ? n.delete(p.no) : n.add(p.no); return n; })} />
              <span className="truncate font-semibold">{p.name}</span><span className="ml-auto text-[11px] text-slate-400">{p.no}</span>
            </label>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-2">
          {msg && <span className="text-xs text-rose-600">{msg}</span>}
          <button onClick={onClose} className="ml-auto px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold">Cancel</button>
          <button disabled={busy || !picked.size} onClick={save} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold disabled:opacity-50">{busy ? "Creating…" : `Create ${picked.size} request(s)`}</button>
        </div>
      </div>
    </div>
  );
}
