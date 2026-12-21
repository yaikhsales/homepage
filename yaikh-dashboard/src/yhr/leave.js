/* YHR → Leave (Gamini 2026-12-16), demo company TEST FACTORY CO LTD — fake people only.
 * Tabs:
 *   My leave        — "Viewing as" picks the person (demo has no login). Balances (annual entitled /
 *                     used / pending / remaining, sick, special, unpaid), unpaid days this month and the
 *                     pay deduction (basic ÷ working days × unpaid days, basic from /api/benefit-profiles),
 *                     apply form (type, from–to, half day, reason, certificate), history with the approver chain.
 *   Approvals       — inbox: supervisor / head step, then HR records it. Approve or reject (reason required).
 *   Leave calendar  — month grid: who is on leave each day, filter by department / line; counts per day.
 *   Departments     — leave days per department this month, on leave today, pending, unpaid days.
 *   Public holidays — Cambodia 2026 / 2027; lunar dates marked "to confirm".
 * API: /api/hr-leave (spec in yaikh-com/lib/hr-leave.ts). No in-page back arrow — the top bar has it.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  CalendarX2, CalendarDays, Check, X, Clock, Paperclip, Send, ChevronLeft, ChevronRight, Inbox, BarChart3, Sun, Sparkles, User, AlertTriangle,
} from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-leave";
const DEFAULT_EMP = "EMP-2026-0002";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(2, 4)}` : "—");
const fmtShort = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : "—");
const D = (s) => new Date(`${s}T00:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const ymAdd = (ym, n) => { const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1)); return iso(d).slice(0, 7); };
const lastDay = (ym) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
const ymLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
const usd = (n) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
const num = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const TYPE_STYLE = {
  annual: { chip: "bg-indigo-50 text-indigo-700 border-indigo-200", cell: "bg-indigo-500", dot: "bg-indigo-500" },
  sick: { chip: "bg-amber-50 text-amber-700 border-amber-200", cell: "bg-amber-400", dot: "bg-amber-400" },
  special: { chip: "bg-violet-50 text-violet-700 border-violet-200", cell: "bg-violet-500", dot: "bg-violet-500" },
  maternity: { chip: "bg-pink-50 text-pink-700 border-pink-200", cell: "bg-pink-400", dot: "bg-pink-400" },
  unpaid: { chip: "bg-rose-50 text-rose-700 border-rose-200", cell: "bg-rose-500", dot: "bg-rose-500" },
};
const STATUS = {
  pending_supervisor: { en: "Waiting supervisor", km: "រង់ចាំប្រធាន", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  pending_hr: { en: "Waiting HR", km: "រង់ចាំធនធានមនុស្ស", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  approved: { en: "Approved", km: "បានអនុម័ត", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { en: "Rejected", km: "បានបដិសេធ", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  cancelled: { en: "Cancelled", km: "បានលុបចោល", cls: "bg-slate-50 text-slate-500 border-slate-200" },
};
const HALF = { am: "Morning", pm: "Afternoon" };

const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
const L = ({ km, en, className = "" }) => (
  <div className={className}><div className="text-[11px] text-slate-400 leading-tight">{km}</div><div className="text-xs font-bold text-slate-600 leading-tight">{en}</div></div>
);

/** Employee → Supervisor → HR, with who and when. */
export function Chain({ it }) {
  const by = (step) => [...(it.chain || [])].reverse().find((c) => c.step === step);
  const sup = by("supervisor"); const hr = by("hr");
  const cancelled = it.status === "cancelled";
  const node = (label, who, c, waiting) => {
    const ok = c && (c.action === "approved" || c.action === "recorded" || c.action === "applied");
    const no = c && c.action === "rejected";
    return (
      <div className="flex items-center gap-1.5 min-w-0" title={c?.note || ""}>
        <span className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${ok ? "bg-emerald-500 text-white" : no ? "bg-rose-500 text-white" : waiting ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-400"}`}>
          {ok ? <Check size={12} /> : no ? <X size={12} /> : <Clock size={11} />}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
          <div className="text-[11px] font-semibold text-slate-700 truncate">{c ? `${c.by}${c.at ? ` · ${fmtShort(String(c.at).slice(0, 10))}` : ""}` : who}</div>
        </div>
      </div>
    );
  };
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {node("Employee", it.name_en, (it.chain || [])[0])}
      <span className="text-slate-300">→</span>
      {node("Supervisor", it.supervisor?.name || "Department head", sup, !cancelled && it.status === "pending_supervisor")}
      <span className="text-slate-300">→</span>
      {node("HR records", "HR", hr, !cancelled && it.status === "pending_hr")}
      {cancelled && <Chip cls={STATUS.cancelled.cls}>Cancelled</Chip>}
      {[sup, hr].filter((c) => c?.note).map((c, i) => <span key={i} className="text-[11px] text-rose-600 italic">“{c.note}”</span>)}
    </div>
  );
}

export default function Leave() {
  const location = useLocation();
  const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [tab, setTab] = useState(qs.get("tab") || "me");
  const [people, setPeople] = useState([]);
  const [emp, setEmp] = useState(qs.get("emp") || DEFAULT_EMP);
  const [me, setMe] = useState(null);
  const [basic, setBasic] = useState(null);
  const [err, setErr] = useState("");
  const [inbox, setInbox] = useState(null);
  const [today, setToday] = useState(iso(new Date()));

  useEffect(() => {
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error();
      const list = (j.items || []).filter((e) => e.status === "active").sort((a, b) => String(a.name_en).localeCompare(String(b.name_en)));
      setPeople(list);
      if (!list.some((p) => p.no === emp) && list.length) setEmp(list[0].no);
    }).catch(() => setErr("Could not load the people list."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMe = useCallback(() => {
    if (!emp) return;
    setMe(null); setBasic(null);
    fetch(`${API}?employee_no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((j) => {
      if (!j?.ok) throw new Error(j?.error || "load failed");
      setMe(j); setToday(j.today);
      fetch(`/api/benefit-profiles?employee_no=${encodeURIComponent(emp)}&month=${j.month.ym}`).then((r) => r.json()).then((b) => {
        const end = `${j.month.ym}-31`; const start = `${j.month.ym}-01`;
        const row = (b?.items || []).find((x) => String(x.effective_from || "") <= end && (!x.effective_to || String(x.effective_to) >= start)) || (b?.items || [])[0];
        setBasic(row ? Number(row.base_salary_usd) || 0 : 0);
      }).catch(() => setBasic(0));
    }).catch((e) => setErr(e.message || "Could not load leave."));
  }, [emp]);
  useEffect(() => { loadMe(); }, [loadMe]);

  const loadInbox = useCallback(() => {
    fetch(`${API}?inbox=all`).then((r) => r.json()).then((j) => setInbox(j?.ok ? j.items : [])).catch(() => setInbox([]));
  }, []);
  useEffect(() => { loadInbox(); }, [loadInbox]);

  const act = async (no, action, note = "", by = "") => {
    const r = await fetch(API, json("PATCH", { no, action, note, by })).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); return false; }
    loadInbox(); loadMe();
    return true;
  };

  const askPa = () => {
    const p = me?.person; const b = me?.balance;
    const text = p ? `Leave check for ${p.name_en} (${p.no}, ${p.section || ""}): annual ${num(b.annual.remaining)} of ${num(b.annual.entitled)} days left, ${b.pending_count} pending, unpaid ${num(me.month.unpaid_days)} day(s) in ${ymLabel(me.month.ym)}. What should HR watch?` : "Leave overview for TEST FACTORY CO LTD — who has too much leave pending?";
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const TABS = [
    ["me", "My leave", User], ["inbox", `Approvals${inbox ? ` (${inbox.length})` : ""}`, Inbox], ["cal", "Leave calendar", CalendarDays],
    ["dept", "Departments", BarChart3], ["hol", "Public holidays", Sun],
  ];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-3 md:px-6 lg:px-8 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center shadow-sm"><CalendarX2 size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Leave</h2>
          <div className="text-xs text-slate-400">ច្បាប់ឈប់សម្រាក · {COMPANY}</div>
        </div>
        <div className="w-full md:w-auto md:ml-auto flex items-center gap-2 min-w-0">
          <span className="text-xs text-slate-500 shrink-0">Viewing as</span>
          <select value={emp} onChange={(e) => setEmp(e.target.value)} className="flex-1 md:flex-none min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 md:max-w-[260px]" title="Demo: pick whose leave to see">
            {people.map((p) => <option key={p.no} value={p.no}>{p.name_en} · {p.no}</option>)}
          </select>
        </div>
      </div>

      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center gap-1 md:gap-2 overflow-x-auto md:flex-wrap">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{l}</button>
        ))}
        </div>
        <button onClick={askPa} className="shrink-0 flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"><Sparkles size={15} /> Ask<span className="hidden md:inline"> HR</span> PA</button>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-2.5 md:px-4 lg:px-6 py-3">
        {err && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); loadMe(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {tab === "me" && <MyLeave me={me} basic={basic} onDone={() => { loadMe(); loadInbox(); }} act={act} />}
        {tab === "inbox" && <Approvals items={inbox} act={act} />}
        {tab === "cal" && <LeaveCalendar today={today} />}
        {tab === "dept" && <DeptSummary today={today} />}
        {tab === "hol" && <Holidays holidays={me?.holidays} today={today} />}
      </div>
    </div>
  );
}

/* ---------------- My leave ---------------- */
function MyLeave({ me, basic, onDone, act }) {
  if (!me) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const { person, balance: b, month, items, types } = me;
  const a = b.annual;
  const deduction = basic && month.working_days ? (basic / month.working_days) * month.unpaid_days : 0;
  const pct = a.entitled ? Math.min(100, (a.used / a.entitled) * 100) : 0;
  const pendPct = a.entitled ? Math.min(100 - pct, (a.pending / a.entitled) * 100) : 0;
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="font-black text-slate-800">{person.name_en}</span>
        <span className="text-slate-500">{person.name_kh}</span>
        <span className="text-slate-500">{person.no}</span>
        <span className="text-slate-500">{[person.section, person.line, person.position].filter(Boolean).join(" · ")}</span>
        <span className="text-slate-500">Joined {fmt(person.hire_date)} · {a.years} yr</span>
        <span className="text-slate-500">Approver: <b className="text-slate-700">{me.supervisor?.name || "Department head"}</b> → HR</span>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="col-span-2 rounded-xl bg-white border border-slate-200 p-3">
          <div className="flex items-start justify-between">
            <L km="ច្បាប់ប្រចាំឆ្នាំ នៅសល់" en={`Annual leave left · ${b.year}`} />
            <div className="text-right"><span className="text-3xl font-black text-indigo-600">{num(a.remaining)}</span><span className="text-sm text-slate-400"> / {num(a.entitled)} days</span></div>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-slate-100 overflow-hidden flex"><div className="bg-indigo-500" style={{ width: `${pct}%` }} /><div className="bg-amber-300" style={{ width: `${pendPct}%` }} /></div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 text-[11px] text-slate-500">
            <span><b className="text-slate-700">{num(a.used)}</b> used{a.opening_used ? ` (incl. ${a.opening_used} before the system)` : ""}</span>
            <span><b className="text-amber-600">{num(a.pending)}</b> pending</span>
            <span>18 days/yr{a.seniority_extra ? ` + ${a.seniority_extra} seniority` : ""}{a.entitled < 18 + a.seniority_extra ? " (pro-rated, joined this year)" : ""}</span>
            <span>accrued to date {num(a.accrued)}</span>
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3"><L km="ច្បាប់ឈឺ បានប្រើ" en="Sick leave used" /><div className="text-2xl font-black text-amber-500 mt-1">{num(b.sick_used)} <span className="text-xs text-slate-400 font-semibold">days</span></div><div className="text-[11px] text-slate-400">certificate needed · Art. 71</div></div>
        <div className="rounded-xl bg-white border border-slate-200 p-3"><L km="សំណើរង់ចាំ" en="Pending requests" /><div className="text-2xl font-black text-blue-600 mt-1">{b.pending_count}</div><div className="text-[11px] text-slate-400">special {num(b.special_used)} · maternity {num(b.maternity_used)}</div></div>
        <div className={`rounded-xl border p-3 ${month.unpaid_days ? "bg-rose-50 border-rose-200" : "bg-white border-slate-200"}`}>
          <L km={`គ្មានប្រាក់ឈ្នួល ខែ${ymLabel(month.ym)}`} en={`Unpaid · ${ymLabel(month.ym)}`} />
          <div className="text-2xl font-black text-rose-600 mt-1">{num(month.unpaid_days)} <span className="text-xs font-semibold text-slate-400">days</span></div>
          <div className="text-[11px] text-slate-600">{basic == null ? "…" : month.unpaid_days ? <>− <b>{usd(deduction)}</b> = {usd(basic)} ÷ {month.working_days} × {num(month.unpaid_days)}</> : `No deduction · basic ${usd(basic || 0)}`}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-3 items-start">
        <ApplyForm person={person} types={types} remaining={a.remaining} onDone={onDone} />
        <div className="rounded-xl bg-white border border-slate-200">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
            <L km="ប្រវត្តិច្បាប់ឈប់សម្រាក" en={`Leave history (${items.length})`} />
            <div className="flex gap-2 text-[11px] text-slate-500">{types.map((t) => <span key={t.key} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${TYPE_STYLE[t.key]?.dot}`} />{t.en.replace(/ \(.*\)/, "")}</span>)}</div>
          </div>
          {!items.length && <div className="p-6 text-center text-sm text-slate-400">No leave yet.</div>}
          <div className="divide-y divide-slate-100">
            {items.map((it) => (
              <div key={it.no} className="px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip cls={TYPE_STYLE[it.type]?.chip}>{types.find((t) => t.key === it.type)?.en || it.type}</Chip>
                  <span className="text-sm font-bold text-slate-800">{it.from === it.to ? fmt(it.from) : `${fmt(it.from)} → ${fmt(it.to)}`}</span>
                  <span className="text-xs text-slate-500">{num(it.days)} day{it.days === 1 ? "" : "s"}{it.half_day ? ` · ${HALF[it.half_day]}` : ""}</span>
                  <span className="text-xs text-slate-400">{it.no}</span>
                  {it.attachment && <span className="flex items-center gap-1 text-[11px] text-slate-500"><Paperclip size={12} />{it.attachment.name}</span>}
                  <span className="ml-auto"><Chip cls={STATUS[it.status]?.cls}>{STATUS[it.status]?.en}</Chip></span>
                  {["pending_supervisor", "pending_hr"].includes(it.status) && <button onClick={() => window.confirm(`Cancel ${it.no}?`) && act(it.no, "cancel")} className="text-[11px] font-bold text-slate-500 hover:text-rose-600 underline">Cancel</button>}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 mb-1.5">{it.reason}</div>
                <Chain it={it} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ApplyForm({ person, types, remaining, onDone }) {
  const [f, setF] = useState({ type: "annual", from: "", to: "", half: "", reason: "", file: null });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const t = types.find((x) => x.key === f.type);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const estDays = useMemo(() => {
    if (!f.from) return 0;
    if (f.half) return 0.5;
    const to = f.to || f.from; if (to < f.from) return 0;
    let n = 0; for (let d = D(f.from); d <= D(to); d = new Date(d.getTime() + 864e5)) if (d.getUTCDay() !== 0) n++;
    return n;
  }, [f.from, f.to, f.half]);
  const submit = async () => {
    setMsg(null);
    if (!f.from || !f.reason.trim()) { setMsg({ bad: true, text: "Pick the dates and give a reason." }); return; }
    setBusy(true);
    const body = { employee_no: person.no, type: f.type, from: f.from, to: f.half ? f.from : f.to || f.from, half_day: f.half || null, reason: f.reason, attachment: f.file ? { name: f.file.name, size: f.file.size } : null };
    const r = await fetch(API, json("POST", body)).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setMsg({ bad: true, text: r.error || "Failed" }); return; }
    setMsg({ bad: false, text: `${r.item.no} sent to ${r.item.supervisor?.name || "your supervisor"} — ${num(r.item.days)} day(s).` });
    setF({ type: f.type, from: "", to: "", half: "", reason: "", file: null });
    onDone();
  };
  const inp = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm bg-white";
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
      <L km="ស្នើសុំច្បាប់ឈប់សម្រាក" en="Apply for leave" />
      <div>
        <div className="text-[11px] font-bold text-slate-500 mb-1">Type · ប្រភេទ</div>
        <div className="grid grid-cols-2 gap-1.5">
          {types.filter((x) => x.key !== "maternity" || person.sex === "F").map((x) => (
            <button key={x.key} onClick={() => setF({ ...f, type: x.key })} className={`text-left rounded-lg border px-2 py-1.5 ${f.type === x.key ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
              <div className="text-[10px] text-slate-400 leading-tight">{x.km}</div>
              <div className="text-xs font-bold text-slate-700 leading-tight">{x.en}</div>
            </button>
          ))}
        </div>
        {t && <div className="text-[11px] text-slate-400 mt-1">{t.law}{t.paid ? " · paid" : " · not paid"}</div>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[11px] font-bold text-slate-500">From · ពី<input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: f.to && f.to < e.target.value ? e.target.value : f.to })} className={inp} /></label>
        <label className="text-[11px] font-bold text-slate-500">To · ដល់<input type="date" value={f.half ? f.from : f.to} min={f.from} disabled={!!f.half} onChange={set("to")} className={`${inp} disabled:bg-slate-50`} /></label>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        <span className="font-bold text-slate-500 mr-1">Half day</span>
        {[["", "No"], ["am", "Morning"], ["pm", "Afternoon"]].map(([k, l]) => (
          <button key={k} onClick={() => setF({ ...f, half: k })} disabled={f.type === "maternity"} className={`px-2 py-1 rounded-md border font-bold ${f.half === k ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{l}</button>
        ))}
        <span className="ml-auto text-slate-500">≈ <b>{num(estDays)}</b> day(s)</span>
      </div>
      {f.type === "annual" && estDays > remaining && <div className="text-[11px] text-amber-700 flex items-center gap-1"><AlertTriangle size={12} /> More than the {num(remaining)} annual days left — HR may ask to take the rest as unpaid.</div>}
      <label className="block text-[11px] font-bold text-slate-500">Reason · មូលហេតុ<textarea value={f.reason} onChange={set("reason")} rows={2} className={inp} placeholder="e.g. visit family in the province" /></label>
      <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
        <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 hover:bg-slate-50 font-bold"><Paperclip size={13} />{t?.cert ? "Medical certificate" : "Attachment"}</span>
        <span className="truncate text-slate-500">{f.file ? f.file.name : t?.cert ? "needed for sick / maternity" : "optional"}</span>
        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setF({ ...f, file: e.target.files?.[0] || null })} />
      </label>
      <button onClick={submit} disabled={busy} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50"><Send size={15} />{busy ? "Sending…" : "Send to supervisor"}</button>
      {msg && <div className={`text-xs rounded-lg px-2.5 py-1.5 ${msg.bad ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{msg.text}</div>}
      <div className="text-[10px] text-slate-400">Demo: the file name is kept; the real system stores the file.</div>
    </div>
  );
}

/* ---------------- Approvals ---------------- */
function Approvals({ items, act }) {
  const [step, setStep] = useState("all");
  const [dept, setDept] = useState("");
  const [rej, setRej] = useState(null);
  const [note, setNote] = useState("");
  if (!items) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const depts = [...new Set(items.map((i) => i.department))].sort();
  const list = items.filter((i) => (step === "all" || i.status === (step === "sup" ? "pending_supervisor" : "pending_hr")) && (!dept || i.department === dept));
  const nSup = items.filter((i) => i.status === "pending_supervisor").length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {[["all", `All (${items.length})`], ["sup", `Supervisor / head (${nSup})`], ["hr", `HR to record (${items.length - nSup})`]].map(([k, l]) => (
          <button key={k} onClick={() => setStep(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${step === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
        ))}
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white"><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
        <span className="text-[11px] text-slate-400 ml-auto">Flow: employee applies → supervisor / head approves → HR records. Demo: anyone can act.</span>
      </div>
      {!list.length && <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-400">Nothing waiting.</div>}
      <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
        {list.map((it) => (
          <div key={it.no} className="px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-slate-800">{it.name_en}</span>
              <span className="text-xs text-slate-400">{it.employee_no} · {[it.department, it.line].filter(Boolean).join(" · ")}</span>
              <Chip cls={TYPE_STYLE[it.type]?.chip}>{it.type}</Chip>
              <span className="text-sm font-semibold text-slate-700">{it.from === it.to ? fmt(it.from) : `${fmt(it.from)} → ${fmt(it.to)}`}</span>
              <span className="text-xs text-slate-500">{num(it.days)} d{it.half_day ? ` · ${HALF[it.half_day]}` : ""}</span>
              {it.attachment && <span className="flex items-center gap-1 text-[11px] text-slate-500"><Paperclip size={12} />{it.attachment.name}</span>}
              <span className="ml-auto flex items-center gap-1.5">
                <Chip cls={STATUS[it.status]?.cls}>{STATUS[it.status]?.en}</Chip>
                <button onClick={() => act(it.no, "approve")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"><Check size={13} />{it.status === "pending_hr" ? "Record" : "Approve"}</button>
                <button onClick={() => { setRej(rej === it.no ? null : it.no); setNote(""); }} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold"><X size={13} />Reject</button>
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5 mb-1.5">{it.reason}</div>
            <Chain it={it} />
            {rej === it.no && (
              <div className="mt-2 flex gap-2">
                <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for rejecting (the employee sees it)" className="flex-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-sm" />
                <button disabled={!note.trim()} onClick={async () => { if (await act(it.no, "reject", note)) setRej(null); }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold disabled:opacity-40">Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Leave calendar ---------------- */
function useRange(from, to, extra = "") {
  const [data, setData] = useState(null);
  useEffect(() => {
    setData(null);
    fetch(`${API}?from=${from}&to=${to}${extra}`).then((r) => r.json()).then((j) => setData(j?.ok ? j : { items: [], holidays: [], headcount: { byDept: {} }, departments: [], lines: {} })).catch(() => setData({ items: [], holidays: [], headcount: { byDept: {} }, departments: [], lines: {} }));
  }, [from, to, extra]);
  return data;
}

export function LeaveCalendar({ today }) {
  const [ym, setYm] = useState(today.slice(0, 7));
  const [dept, setDept] = useState("");
  const [line, setLine] = useState("");
  const [pend, setPend] = useState(true);
  const [pick, setPick] = useState(null);
  const n = lastDay(ym);
  const data = useRange(`${ym}-01`, `${ym}-${String(n).padStart(2, "0")}`, pend ? "&status=approved,pending" : "&status=approved");
  if (!data) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const holi = new Map((data.holidays || []).map((h) => [h.date, h]));
  const days = Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
  const items = data.items.filter((i) => (!dept || i.department === dept) && (!line || i.line === line));
  const rows = new Map();
  for (const it of items) { const r = rows.get(it.employee_no) || { no: it.employee_no, name: it.name_en, dept: it.department, line: it.line, reqs: [] }; r.reqs.push(it); rows.set(it.employee_no, r); }
  const list = [...rows.values()].sort((a, b) => (a.dept + (a.line || "") + a.name).localeCompare(b.dept + (b.line || "") + b.name));
  const on = (r, d) => r.reqs.find((q) => q.from <= d && q.to >= d);
  const count = (d) => list.filter((r) => on(r, d)).length;
  const hc = dept ? data.headcount.byDept[dept] || 0 : data.headcount.total;
  const pickList = pick ? list.filter((r) => on(r, pick)) : [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setYm(ymAdd(ym, -1))} className="p-1.5 rounded-lg border border-slate-200 bg-white"><ChevronLeft size={16} /></button>
        <div className="text-sm font-black text-slate-800 w-24 text-center">{ymLabel(ym)}</div>
        <button onClick={() => setYm(ymAdd(ym, 1))} className="p-1.5 rounded-lg border border-slate-200 bg-white"><ChevronRight size={16} /></button>
        <select value={dept} onChange={(e) => { setDept(e.target.value); setLine(""); }} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white"><option value="">All departments</option>{data.departments.map((d) => <option key={d}>{d}</option>)}</select>
        {dept && (data.lines[dept] || []).length > 0 && <select value={line} onChange={(e) => setLine(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white"><option value="">All lines</option>{data.lines[dept].map((l) => <option key={l}>{l}</option>)}</select>}
        <label className="flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={pend} onChange={(e) => setPend(e.target.checked)} />show pending (striped)</label>
        <span className="ml-auto text-xs text-slate-500">{list.length} people with leave · headcount {hc}</span>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-auto max-h-[calc(100vh-260px)]">
        <table className="text-[11px] border-collapse">
          <thead className="sticky top-0 z-10 bg-white">
            <tr>
              <th className="sticky left-0 bg-white z-20 text-left px-2 py-1 min-w-[180px] border-b border-slate-200">Person</th>
              {days.map((d) => { const dow = D(d).getUTCDay(); const h = holi.get(d); return (
                <th key={d} onClick={() => setPick(d)} title={h ? `${h.en}${h.to_confirm ? " (to confirm)" : ""}` : ""} className={`w-7 min-w-[28px] px-0 py-1 border-b border-slate-200 cursor-pointer ${d === today ? "text-indigo-700" : ""} ${h ? "bg-emerald-50 text-emerald-700" : dow === 0 ? "bg-slate-100 text-slate-400" : ""} ${pick === d ? "ring-2 ring-inset ring-indigo-400" : ""}`}>
                  <div className="font-bold">{Number(d.slice(8))}</div><div className="font-normal text-[9px]">{"SMTWTFS"[dow]}</div>
                </th>); })}
            </tr>
            <tr className="bg-slate-50">
              <td className="sticky left-0 bg-slate-50 z-20 px-2 py-0.5 font-bold text-slate-500">Off that day</td>
              {days.map((d) => { const c = count(d); return <td key={d} onClick={() => setPick(d)} className={`text-center font-black cursor-pointer ${c >= 6 ? "text-rose-600" : c ? "text-slate-700" : "text-slate-300"}`}>{c || "·"}</td>; })}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.no} className="hover:bg-slate-50">
                <td className="sticky left-0 bg-white z-[5] px-2 py-0.5 border-b border-slate-100 whitespace-nowrap"><span className="font-semibold text-slate-700">{r.name}</span> <span className="text-slate-400">{r.line || r.dept}</span></td>
                {days.map((d) => { const q = on(r, d); const off = D(d).getUTCDay() === 0 || holi.has(d); return (
                  <td key={d} className={`border-b border-slate-100 p-0.5 ${off ? "bg-slate-50" : ""}`} title={q ? `${q.type} · ${STATUS[q.status]?.en}` : ""}>
                    {q && !off && <div className={`h-4 rounded-sm ${TYPE_STYLE[q.type]?.cell} ${q.status !== "approved" ? "opacity-40" : ""} ${q.half_day ? "w-1/2" : ""}`} style={q.status !== "approved" ? { backgroundImage: "repeating-linear-gradient(45deg,transparent 0 3px,rgba(255,255,255,.7) 3px 5px)" } : undefined} />}
                  </td>); })}
              </tr>
            ))}
            {!list.length && <tr><td colSpan={n + 1} className="p-6 text-center text-slate-400">No leave this month.</td></tr>}
          </tbody>
        </table>
      </div>
      {pick && (
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="flex items-center gap-2 mb-1.5"><b className="text-sm">{fmt(pick)}</b>{holi.get(pick) && <Chip cls="bg-emerald-50 text-emerald-700 border-emerald-200">{holi.get(pick).en}</Chip>}<span className="text-xs text-slate-500">{pickList.length} on leave</span><button onClick={() => setPick(null)} className="ml-auto text-slate-400"><X size={14} /></button></div>
          <div className="flex flex-wrap gap-1.5">{pickList.map((r) => { const q = on(r, pick); return <span key={r.no} className={`text-[11px] px-2 py-0.5 rounded-md border ${TYPE_STYLE[q.type]?.chip}`}>{r.name} · {r.line || r.dept} · {q.type}{q.status !== "approved" ? " (pending)" : ""}</span>; })}</div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Department summary ---------------- */
function DeptSummary({ today }) {
  const [ym, setYm] = useState(today.slice(0, 7));
  const n = lastDay(ym);
  const data = useRange(`${ym}-01`, `${ym}-${String(n).padStart(2, "0")}`, "&status=approved,pending");
  if (!data) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const holi = new Set((data.holidays || []).map((h) => h.date));
  const work = (d) => D(d).getUTCDay() !== 0 && !holi.has(d);
  const days = Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`).filter(work);
  const rows = new Map();
  for (const it of data.items) {
    const r = rows.get(it.department) || { dept: it.department, byType: {}, today: 0, pending: 0, unpaid: 0, total: 0 };
    if (it.status !== "approved") { r.pending++; rows.set(it.department, r); continue; }
    const inM = days.filter((d) => it.from <= d && it.to >= d).length * (it.half_day ? 0.5 : 1);
    r.byType[it.type] = (r.byType[it.type] || 0) + inM; r.total += inM;
    if (it.type === "unpaid") r.unpaid += inM;
    if (it.from <= today && it.to >= today) r.today++;
    rows.set(it.department, r);
  }
  const list = data.departments.map((d) => ({ ...(rows.get(d) || { dept: d, byType: {}, today: 0, pending: 0, unpaid: 0, total: 0 }), hc: data.headcount.byDept[d] || 0 }))
    .map((r) => ({ ...r, rate: r.hc && days.length ? (r.total / (r.hc * days.length)) * 100 : 0 })).sort((a, b) => b.total - a.total);
  const T = ["annual", "sick", "special", "maternity", "unpaid"];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button onClick={() => setYm(ymAdd(ym, -1))} className="p-1.5 rounded-lg border border-slate-200 bg-white"><ChevronLeft size={16} /></button>
        <div className="text-sm font-black text-slate-800 w-24 text-center">{ymLabel(ym)}</div>
        <button onClick={() => setYm(ymAdd(ym, 1))} className="p-1.5 rounded-lg border border-slate-200 bg-white"><ChevronRight size={16} /></button>
        <span className="text-xs text-slate-500 ml-2">{days.length} working days (Mon–Sat, less public holidays)</span>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500"><tr>
            <th className="text-left px-3 py-2">Department</th><th className="px-2">Headcount</th><th className="px-2">On leave today</th>
            {T.map((t) => <th key={t} className="px-2 capitalize">{t}</th>)}<th className="px-2">Total days</th><th className="px-2">Leave rate</th><th className="px-2">Pending</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r) => (
              <tr key={r.dept}>
                <td className="px-3 py-1.5 font-bold text-slate-700">{r.dept}</td><td className="text-center">{r.hc}</td>
                <td className="text-center font-bold">{r.today || "·"}</td>
                {T.map((t) => <td key={t} className={`text-center ${t === "unpaid" && r.byType[t] ? "text-rose-600 font-bold" : ""}`}>{r.byType[t] ? num(r.byType[t]) : "·"}</td>)}
                <td className="text-center font-black">{num(r.total)}</td>
                <td className="px-2"><div className="flex items-center gap-1.5"><div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${r.rate > 4 ? "bg-rose-500" : "bg-indigo-500"}`} style={{ width: `${Math.min(100, r.rate * 10)}%` }} /></div>{r.rate.toFixed(1)}%</div></td>
                <td className="text-center text-amber-600 font-bold">{r.pending || "·"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-[11px] text-slate-400">Leave rate = approved leave days ÷ (headcount × working days). Over 4% shows red.</div>
    </div>
  );
}

/* ---------------- Public holidays ---------------- */
function Holidays({ holidays, today }) {
  if (!holidays) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const years = [...new Set(holidays.map((h) => h.date.slice(0, 4)))];
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500">Cambodia public holidays — paid days off, not counted as annual leave (Labour Law Art. 161). Lunar dates (Visak Bochea, Royal Ploughing, Pchum Ben, Water Festival) move each year: <b>to confirm</b> against the Royal Government sub-decree for the year.</div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {years.map((y) => (
          <div key={y} className="rounded-xl bg-white border border-slate-200">
            <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between"><b className="text-sm">{y}</b><span className="text-xs text-slate-500">{holidays.filter((h) => h.date.startsWith(y)).length} days</span></div>
            <div className="divide-y divide-slate-100">
              {holidays.filter((h) => h.date.startsWith(y)).map((h) => (
                <div key={h.date} className={`px-4 py-1.5 flex items-center gap-3 text-sm ${h.date < today ? "text-slate-400" : ""}`}>
                  <span className="w-24 font-bold">{fmt(h.date)}</span>
                  <span className="w-10 text-xs text-slate-400">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][D(h.date).getUTCDay()]}</span>
                  <span className="flex-1">{h.km && <span className="text-slate-500 mr-2">{h.km}</span>}{h.en}</span>
                  {h.to_confirm && <Chip cls="bg-amber-50 text-amber-700 border-amber-200">to confirm</Chip>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
