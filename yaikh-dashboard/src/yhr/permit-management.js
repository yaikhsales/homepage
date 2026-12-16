/* YHR → Permit Management (Gamini 2026-12-17), demo company TEST FACTORY CO LTD.
 * Was the "Permit Fee" tile. A company-wide register of permits: each department applies for its own
 * (HR: OT, holiday work, worker / NSSF registration, foreigner quota & work permits, MoLVT approvals;
 * Compliance: fire, hazardous, environment; Admin; Maintenance). HR / payroll see everything read-only.
 * Tabs: By department · All permits · Renewal calendar (60 / 30 / 14-day alerts).
 * "Viewing as" picks the acting department in the demo: only the owner can apply / approve / renew / edit.
 * Foreigner permits link to Visa & Work Permit (summary only); worker registration links to the LACMS / NSSF agents.
 * API: /api/hr-permits (OT check for payroll: /api/hr-permits?ot=1&date=&dept=&line=).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, BadgeCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, ExternalLink, FileText, Hourglass, Plus, Search, Sparkles, X, XCircle } from "lucide-react";

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-permits";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(2, 4)}` : "—");
const iso = (d) => d.toISOString().slice(0, 10);
const VIEWERS = [["HR", "HR"], ["Compliance", "Compliance"], ["Admin", "Admin"], ["Maintenance", "Maintenance"], ["Payroll", "HR payroll (read-only)"]];

const STATE = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  applied: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  expiring: "bg-amber-50 text-amber-700 border-amber-200",
  expired: "bg-rose-50 text-rose-700 border-rose-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  renewed: "bg-violet-50 text-violet-700 border-violet-200",
};
const Chip = ({ s }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${STATE[s] || STATE.draft}`}>{s}</span>;
const leftTone = (d) => (d == null ? "text-slate-400" : d < 0 ? "text-rose-600 font-bold" : d <= 14 ? "text-rose-600 font-bold" : d <= 30 ? "text-amber-600 font-bold" : d <= 60 ? "text-yellow-600" : "text-slate-500");
const RANK = { expired: 0, expiring: 1, rejected: 2, applied: 3, draft: 4, approved: 5, renewed: 6 };
const byUrgency = (a, b) => (RANK[a.live_status] - RANK[b.live_status]) || ((a.days_left ?? 9999) - (b.days_left ?? 9999)) || (a.no < b.no ? 1 : -1);
const window_ = (d) => (d == null ? null : d < 0 ? "expired" : d <= 14 ? 14 : d <= 30 ? 30 : d <= 60 ? 60 : null);

function Card({ title, sub, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      {title && <div className="flex items-baseline justify-between mb-2"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600">{title}</h3>{sub && <span className="text-[10px] text-slate-400">{sub}</span>}</div>}
      {children}
    </div>
  );
}

export default function PermitManagement() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("dept");
  const [as, setAs] = useState("HR");
  const [dept, setDept] = useState("HR");
  const [f, setF] = useState({ q: "", type: "", dept: "", status: "" });
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(null);
  const [day, setDay] = useState(null);

  const load = useCallback(() => {
    fetch(API).then((r) => r.json()).then((d) => {
      if (!d.ok) throw new Error(d.error || "Could not load");
      setData(d); setErr(""); setMonth((m) => m || d.today.slice(0, 7));
      setOpen((o) => (o ? d.items.find((x) => x.no === o.no) || null : o));
    }).catch((e) => setErr(`Could not load permits — ${e.message}`));
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (method, body) => {
    setBusy(true);
    try {
      const r = await fetch(API, json(method, { as, ...body })); const d = await r.json();
      if (!d.ok) { alert(d.error || "Could not save"); return null; }
      load(); return d;
    } catch (e) { alert("Network problem — try again."); return null; } finally { setBusy(false); }
  };

  const items = useMemo(() => data?.items || [], [data]);
  const types = useMemo(() => new Map((data?.types || []).map((t) => [t.key, t])), [data]);
  const today = data?.today;
  const canEdit = (p) => p && as === p.dept;
  const depts = data?.depts || [];
  const byDept = useMemo(() => Object.fromEntries(depts.map((d) => [d, items.filter((p) => p.dept === d).sort(byUrgency)])), [items, depts]);
  const list = useMemo(() => {
    const s = f.q.trim().toLowerCase();
    return items.filter((p) => (!s || [p.no, p.title, p.authority, p.ref_no, p.responsible].some((x) => String(x || "").toLowerCase().includes(s)))
      && (!f.type || p.type === f.type) && (!f.dept || p.dept === f.dept) && (!f.status || p.live_status === f.status)).sort(byUrgency);
  }, [items, f]);
  const alerts = useMemo(() => items.filter((p) => p.live_status !== "renewed" && !p.renewed_by && p.valid_to && p.days_left <= 60 && p.days_left >= -60 && (p.status === "approved"))
    .sort((a, b) => a.days_left - b.days_left), [items]);

  const askPa = () => {
    const c = data.counts;
    const text = [
      `Permit register for ${COMPANY} on ${today}: ${c.active} active, ${c.expiring30} expiring in 30 days, ${c.expired} expired, ${c.pending} waiting for approval.`,
      `Ending soon: ${alerts.map((p) => `${p.title} (${p.dept}, ${p.days_left < 0 ? `expired ${-p.days_left} d ago` : `${p.days_left} d`})`).join("; ") || "none"}.`,
      `OT today: ${data.ot_today.map((o) => `${o.dept} ${o.valid ? "covered" : "NOT covered"}`).join(", ")}.`,
      "Which permits should each department act on this week?",
    ].join("\n");
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const ownTypes = (data?.types || []).filter((t) => t.dept === as);

  const PermitTable = ({ rows, showDept }) => (
    <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 whitespace-nowrap"><tr>
          {["Permit", ...(showDept ? ["Dept"] : []), "Authority", "Applied", "Approved", "Valid", "Left", "Fee", "Status", "Responsible"].map((h) => <th key={h} className="text-left font-bold px-2 py-2">{h}</th>)}
        </tr></thead>
        <tbody>
          {!rows.length && <tr><td colSpan={10} className="px-2 py-8 text-center text-slate-400">No permits here yet.</td></tr>}
          {rows.map((p) => (
            <tr key={p.no} onClick={() => setOpen(p)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
              <td className="px-2 py-1.5 min-w-[230px]"><div className="font-bold text-slate-800">{p.title}</div><div className="text-[10px] text-slate-400">{p.no} · {types.get(p.type)?.en.split(" (")[0]}{p.scope ? ` · ${p.scope.headcount} staff` : ""}</div></td>
              {showDept && <td className="px-2 py-1.5">{p.dept}</td>}
              <td className="px-2 py-1.5 text-slate-600 text-[11px] whitespace-nowrap">{p.authority.replace(" — ", " · ")}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{fmt(p.applied_on)}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{fmt(p.approved_on)}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{p.valid_from || p.valid_to ? `${fmt(p.valid_from)} → ${p.valid_to ? fmt(p.valid_to) : "no expiry"}` : "—"}</td>
              <td className={`px-2 py-1.5 whitespace-nowrap ${leftTone(p.status === "approved" ? p.days_left : null)}`}>{p.status === "approved" && p.days_left != null ? (p.days_left < 0 ? `${-p.days_left} d ago` : `${p.days_left} d`) : "—"}</td>
              <td className="px-2 py-1.5">{p.fee ? `$${p.fee}` : "—"}</td>
              <td className="px-2 py-1.5"><Chip s={p.live_status} /></td>
              <td className="px-2 py-1.5 text-slate-600 whitespace-nowrap">{(p.responsible || "").replace(/ \(.*\)$/, "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["dept", "By department"], ["all", `All permits (${items.length})`], ["cal", "Renewal calendar"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        <label className="ml-2 flex items-center gap-1.5 text-xs text-slate-500">Viewing as
          <select value={as} onChange={(e) => { setAs(e.target.value); if (e.target.value !== "Payroll") setDept(e.target.value); }} className={inputCls}>
            {VIEWERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={askPa} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
          {ownTypes.length > 0 && <button onClick={() => setAdding(true)} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> New permit</button>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {data && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
              {[
                { icon: BadgeCheck, label: "Active", value: data.counts.active, sub: "approved and in date", c: "text-emerald-600", go: () => { setTab("all"); setF({ ...f, status: "approved" }); } },
                { icon: Clock, label: "Expiring ≤ 30 days", value: data.counts.expiring30, sub: `${alerts.filter((p) => p.days_left >= 0).length} within 60 days`, c: "text-amber-600", go: () => setTab("cal") },
                { icon: AlertTriangle, label: "Expired", value: data.counts.expired, sub: "approved but past end date", c: "text-rose-600", go: () => { setTab("all"); setF({ ...f, status: "expired" }); } },
                { icon: Hourglass, label: "Pending approval", value: data.counts.pending, sub: "applied, waiting", c: "text-blue-600", go: () => { setTab("all"); setF({ ...f, status: "applied" }); } },
              ].map((k) => (
                <button key={k.label} onClick={k.go} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3 text-left hover:border-indigo-200">
                  <k.icon size={22} className={k.c} />
                  <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-xl font-black ${k.c}`}>{k.value}</div><div className="text-[10px] text-slate-400 truncate">{k.sub}</div></div>
                </button>
              ))}
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 col-span-2 xl:col-span-1" title="Payroll reads this from /api/hr-permits?ot=1">
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">OT permit today</div>
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  {data.ot_today.map((o) => (
                    <span key={o.dept} className={`flex items-center gap-0.5 text-[11px] font-bold ${o.valid ? "text-emerald-700" : "text-rose-600"}`}>{o.valid ? <CheckCircle2 size={12} /> : <XCircle size={12} />}{o.dept}</span>
                  ))}
                </div>
              </div>
            </div>

            {tab === "dept" && (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">
                <div className="space-y-2">
                  {depts.map((d) => {
                    const rows = byDept[d] || [];
                    const warn = rows.filter((p) => p.live_status === "expired" || (p.live_status === "expiring" && p.days_left <= 30)).length;
                    return (
                      <button key={d} onClick={() => setDept(d)} className={`w-full rounded-xl border px-3 py-2 text-left ${dept === d ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                        <div className="flex items-center"><b className="text-sm">{d}</b>{as === d && <span className="ml-2 text-[10px] font-bold text-indigo-600">YOU</span>}<span className="ml-auto text-xs text-slate-500">{rows.length}</span></div>
                        <div className="text-[10px] text-slate-500">{rows.filter((p) => p.live_status === "approved" || p.live_status === "expiring").length} active · {rows.filter((p) => p.live_status === "applied").length} pending{warn ? <span className="text-rose-600 font-bold"> · {warn} need action</span> : ""}</div>
                        <div className="text-[10px] text-slate-400 truncate">{(data.types || []).filter((t) => t.dept === d).map((t) => t.en.split(" (")[0]).join(" · ")}</div>
                      </button>
                    );
                  })}
                  <div className="text-[10px] text-slate-400 px-1">{as === "Payroll" ? "HR payroll sees every department read-only." : `As ${as} you can apply and edit ${as} permits; other departments are read-only.`}</div>
                </div>
                <div className="xl:col-span-4 space-y-3">
                  {dept === "HR" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <button onClick={() => navigate(data.links.visa.to)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-indigo-200">
                        <div className="flex items-center text-[10px] font-bold uppercase text-slate-400">Foreigners · Visa & Work Permit<ExternalLink size={11} className="ml-auto" /></div>
                        <div className="text-sm font-black text-slate-800">{data.links.visa.foreigners} foreign staff</div>
                        <div className="text-[10px] text-slate-500">{data.links.visa.permits_applied}/{data.links.visa.foreigners} employment cards applied for {data.links.visa.next_year}</div>
                      </button>
                      <button onClick={() => navigate(data.links.lacms.to)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-indigo-200">
                        <div className="flex items-center text-[10px] font-bold uppercase text-slate-400">Worker registration · LACMS agent<ExternalLink size={11} className="ml-auto" /></div>
                        <div className="text-sm font-black text-slate-800">Hire / leave declarations</div>
                        <div className="text-[10px] text-slate-500">Monthly filing runs through the LACMS agent</div>
                      </button>
                      <button onClick={() => navigate(data.links.nssf.to)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-indigo-200">
                        <div className="flex items-center text-[10px] font-bold uppercase text-slate-400">NSSF registration · NSSF agent<ExternalLink size={11} className="ml-auto" /></div>
                        <div className="text-sm font-black text-slate-800">New hires to NSSF</div>
                        <div className="text-[10px] text-slate-500">Registration runs through the NSSF agent</div>
                      </button>
                    </div>
                  )}
                  <PermitTable rows={byDept[dept] || []} />
                </div>
              </div>
            )}

            {tab === "all" && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative"><Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" /><input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search permit, authority, ref no" className={`${inputCls} pl-7 w-56`} /></div>
                  <select value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value })} className={inputCls}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
                  <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={inputCls}><option value="">All types</option>{(data.types || []).map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select>
                  <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={inputCls}><option value="">All statuses</option>{data.statuses.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                  {Object.values(f).some(Boolean) && <button onClick={() => setF({ q: "", type: "", dept: "", status: "" })} className="text-xs text-slate-500 underline">Clear</button>}
                  <span className="text-xs text-slate-400">{list.length} shown</span>
                </div>
                <PermitTable rows={list} showDept />
              </>
            )}

            {tab === "cal" && month && (() => {
              const [y, m] = month.split("-").map(Number);
              const first = new Date(Date.UTC(y, m - 1, 1));
              const start = (first.getUTCDay() + 6) % 7;
              const nDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
              const cells = [...Array(start).fill(null), ...Array.from({ length: nDays }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
              const ends = new Map();
              items.filter((p) => p.valid_to && (p.status === "approved")).forEach((p) => { if (!ends.has(p.valid_to)) ends.set(p.valid_to, []); ends.get(p.valid_to).push(p); });
              const go = (k) => { const d = new Date(Date.UTC(y, m - 1 + k, 1)); setMonth(iso(d).slice(0, 7)); setDay(null); };
              const ty = Number(today.slice(0, 4)), tm = Number(today.slice(5, 7)) - 1;
              const strip = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(ty, tm + i, 1)); const k = iso(d).slice(0, 7); return { k, label: `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`, n: items.filter((p) => p.status === "approved" && p.valid_to?.startsWith(k)).length }; });
              const dayRows = day ? ends.get(day) || [] : [];
              const tone = { expired: "bg-rose-600", 14: "bg-rose-500", 30: "bg-amber-500", 60: "bg-yellow-400" };
              return (
                <>
                  <Card title="Permits ending by month" sub="approved permits; click a month">
                    <div className="grid grid-cols-12 gap-1">
                      {strip.map((s) => (
                        <button key={s.k} onClick={() => { setMonth(s.k); setDay(null); }} className={`rounded-lg border px-1 py-1 text-center ${s.k === month ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
                          <div className="text-[10px] text-slate-500">{s.label}</div><div className="text-sm font-black text-slate-800">{s.n || "·"}</div>
                        </button>
                      ))}
                    </div>
                  </Card>
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                    <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <button onClick={() => go(-1)} className="p-1 rounded hover:bg-slate-100"><ChevronLeft size={16} /></button>
                        <div className="font-black text-sm w-28 text-center">{MONTHS[m - 1]} {y}</div>
                        <button onClick={() => go(1)} className="p-1 rounded hover:bg-slate-100"><ChevronRight size={16} /></button>
                        <div className="ml-auto flex gap-2 text-[10px] text-slate-500">{[["expired", "expired"], [14, "≤14 d"], [30, "≤30 d"], [60, "≤60 d"]].map(([k, l]) => <span key={k} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${tone[k]}`} />{l}</span>)}<span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" />later</span></div>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-[10px] text-slate-400 font-bold mb-1">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="text-center">{d}</div>)}</div>
                      <div className="grid grid-cols-7 gap-1">
                        {cells.map((c, i) => {
                          if (!c) return <div key={`e${i}`} />;
                          const ps = ends.get(c) || [];
                          return (
                            <button key={c} onClick={() => setDay(c)} className={`h-[54px] rounded-lg border text-left p-1 flex flex-col ${c === day ? "border-indigo-500 bg-indigo-50" : c === today ? "border-indigo-300" : "border-slate-100 hover:bg-slate-50"}`}>
                              <span className={`text-[11px] font-bold ${c === today ? "text-indigo-600" : "text-slate-600"}`}>{Number(c.slice(8))}</span>
                              <span className="flex flex-wrap gap-0.5 mt-auto">{ps.map((p) => <span key={p.no} title={p.title} className={`w-2.5 h-2.5 rounded-full ${tone[window_(p.days_left)] || "bg-slate-400"}`} />)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Card title={day ? `Ending ${fmt(day)}` : "Renewal alerts"} sub={day ? `${dayRows.length} permit${dayRows.length === 1 ? "" : "s"}` : "60 / 30 / 14 days"}>
                      {day ? (
                        <div className="space-y-1.5">
                          {!dayRows.length && <div className="text-xs text-slate-400">Nothing ends on this day.</div>}
                          {dayRows.map((p) => <button key={p.no} onClick={() => setOpen(p)} className="block text-left text-xs hover:underline"><b>{p.title}</b><div className="text-[10px] text-slate-500">{p.dept} · {p.authority}</div></button>)}
                          <button onClick={() => setDay(null)} className="text-[11px] text-indigo-600 font-bold">← All alerts</button>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                          {[["expired", "Expired — act now"], [14, "Within 14 days"], [30, "Within 30 days"], [60, "Within 60 days"]].map(([k, l]) => {
                            const rows = alerts.filter((p) => window_(p.days_left) === k);
                            if (!rows.length) return null;
                            return (
                              <div key={k}>
                                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-slate-500 mb-0.5"><span className={`w-2 h-2 rounded-full ${tone[k]}`} />{l}</div>
                                {rows.map((p) => (
                                  <button key={p.no} onClick={() => setOpen(p)} className="w-full flex items-start gap-2 text-left text-xs py-0.5 hover:bg-slate-50 rounded px-1">
                                    <span className="flex-1"><b>{p.title}</b><span className="block text-[10px] text-slate-500">{p.dept} · ends {fmt(p.valid_to)}</span></span>
                                    <span className={`text-[11px] whitespace-nowrap ${leftTone(p.days_left)}`}>{p.days_left < 0 ? `${-p.days_left} d ago` : `${p.days_left} d`}</span>
                                  </button>
                                ))}
                              </div>
                            );
                          })}
                          {!alerts.length && <div className="text-xs text-slate-400">Nothing ends in the next 60 days.</div>}
                        </div>
                      )}
                    </Card>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {open && <PermitDrawer p={open} t={types.get(open.type)} canEdit={canEdit(open)} as={as} busy={busy} act={act} onClose={() => setOpen(null)} navigate={navigate} all={items} />}
      {adding && <NewPermit types={ownTypes} as={as} busy={busy} today={today} onClose={() => setAdding(false)} onSave={async (body) => { const d = await act("POST", body); if (d) setAdding(false); }} />}
    </div>
  );
}

function PermitDrawer({ p, t, canEdit, as, busy, act, onClose, navigate, all }) {
  const [approve, setApprove] = useState(null);
  const [notes, setNotes] = useState(p.notes || "");
  useEffect(() => { setNotes(p.notes || ""); setApprove(null); }, [p.no, p.notes]);
  const row = (k, v) => <div className="flex gap-2 py-0.5"><span className="w-28 shrink-0 text-slate-400">{k}</span><span className="text-slate-800">{v || "—"}</span></div>;
  const linked = [p.renewal_of, p.renewed_by].filter(Boolean).map((n) => all.find((x) => x.no === n)).filter(Boolean);
  return (
    <div className="fixed inset-0 z-[300] bg-black/30 flex justify-start" onClick={onClose}>
      {/* opens on the left so the docked HR PA panel on the right never covers it */}
      <div className="bg-white w-full max-w-md h-full overflow-y-auto shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-2 mb-2">
          <div className="flex-1"><div className="text-[10px] text-slate-400">{p.no} · {t?.en}</div><h3 className="font-black text-slate-800">{p.title}</h3></div>
          <Chip s={p.live_status} /><button onClick={onClose} className="p-1 rounded hover:bg-slate-100"><X size={16} /></button>
        </div>
        {!canEdit && <div className="mb-2 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] text-slate-500">Read-only — {p.dept} owns this permit (viewing as {as}).</div>}
        <div className="text-xs">
          {row("Department", p.dept)}{row("Authority", p.authority)}{row("Authority ref.", p.ref_no)}
          {row("Applied", fmt(p.applied_on))}{row("Approved", fmt(p.approved_on))}
          {row("Valid", p.valid_from || p.valid_to ? `${fmt(p.valid_from)} → ${p.valid_to ? fmt(p.valid_to) : "no expiry"}${p.status === "approved" && p.days_left != null ? ` (${p.days_left < 0 ? `${-p.days_left} d ago` : `${p.days_left} d left`})` : ""}` : "")}
          {row("Fee", p.fee ? `$${p.fee}` : "")}{row("Responsible", p.responsible)}
        </div>
        {p.scope && (
          <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 text-xs">
            <div className="text-[10px] font-black uppercase text-indigo-700 mb-0.5">{p.type === "ot" ? "OT covered" : "Holiday work covered"} — payroll checks this</div>
            <div>{fmt(p.scope.from)} → {fmt(p.scope.to)} · <b>{p.scope.headcount}</b> staff</div>
            <div className="text-slate-600">{p.scope.departments.join(", ")}{p.scope.lines.length ? ` — ${p.scope.lines.join(", ")}` : " — all lines"}</div>
          </div>
        )}
        {t?.link && <button onClick={() => navigate(t.link.to)} className="mt-2 flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"><ExternalLink size={12} /> Open {t.link.label}</button>}
        {linked.map((x) => <div key={x.no} className="mt-1 text-[11px] text-slate-500">{x.no === p.renewal_of ? "Renews" : "Renewed by"} {x.no} — {x.title} <Chip s={x.live_status} /></div>)}
        <div className="mt-3">
          <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Documents</div>
          {(p.documents || []).map((d) => <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600 py-0.5"><FileText size={12} className="text-slate-400" />{d.name}<span className="text-[10px] text-slate-400">(demo placeholder)</span></div>)}
          {!(p.documents || []).length && <div className="text-xs text-slate-400">No documents yet.</div>}
        </div>
        <div className="mt-3">
          <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Notes</div>
          {canEdit ? (
            <div><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 p-2 text-xs" />{notes !== (p.notes || "") && <button disabled={busy} onClick={() => act("PATCH", { no: p.no, action: "edit", notes })} className="mt-1 px-2 py-1 rounded bg-indigo-600 text-white text-[11px] font-bold">Save notes</button>}</div>
          ) : <div className="text-xs text-slate-600">{p.notes || "—"}</div>}
        </div>
        {canEdit && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(p.status === "draft" || p.status === "rejected") && <button disabled={busy} onClick={() => act("PATCH", { no: p.no, action: "apply" })} className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold">Mark applied today</button>}
            {p.status === "applied" && !approve && <button disabled={busy} onClick={() => setApprove({ approved_on: "", valid_from: p.valid_from || "", valid_to: p.valid_to || "", ref_no: p.ref_no || "" })} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">Record approval</button>}
            {p.status === "applied" && <button disabled={busy} onClick={() => { const note = window.prompt("Reason for rejection?"); if (note != null) act("PATCH", { no: p.no, action: "reject", note }); }} className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold">Rejected</button>}
            {p.status === "approved" && !p.renewed_by && p.valid_to && <button disabled={busy} onClick={() => act("PATCH", { no: p.no, action: "renew" })} className="px-2.5 py-1 rounded-lg border border-indigo-300 text-indigo-700 text-xs font-bold">Start renewal</button>}
          </div>
        )}
        {approve && (
          <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-2 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
            {[["approved_on", "Approved on"], ["ref_no", "Authority ref."], ["valid_from", "Valid from"], ["valid_to", "Valid to"]].map(([k, l]) => (
              <label key={k}>{l}<input type={k === "ref_no" ? "text" : "date"} value={approve[k]} onChange={(e) => setApprove({ ...approve, [k]: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white" /></label>
            ))}
            <button disabled={busy} onClick={() => act("PATCH", { no: p.no, action: "approve", ...approve })} className="col-span-2 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save approval</button>
          </div>
        )}
        <div className="mt-3">
          <div className="text-[10px] font-black uppercase text-slate-500 mb-1">History</div>
          {(p.history || []).map((h, i) => <div key={i} className="text-[11px] text-slate-600 py-0.5"><b>{fmt(h.at)}</b> · {h.action}{h.note ? ` — ${h.note}` : ""} <span className="text-slate-400">({h.by})</span></div>)}
        </div>
      </div>
    </div>
  );
}

function NewPermit({ types, as, busy, today, onClose, onSave }) {
  const [v, setV] = useState({ type: types[0]?.key || "", title: "", applied_on: "", valid_from: "", valid_to: "", fee: "", responsible: "", notes: "", scope: { from: "", to: "", departments: "", lines: "", headcount: "" } });
  const t = types.find((x) => x.key === v.type);
  const scoped = t && (t.kind === "ot" || t.kind === "holiday");
  const cls = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const save = () => onSave({
    type: v.type, title: v.title, applied_on: v.applied_on || null, valid_from: v.valid_from || null, valid_to: v.valid_to || null,
    fee: v.fee === "" ? undefined : Number(v.fee), responsible: v.responsible, notes: v.notes,
    scope: scoped ? { from: v.scope.from, to: v.scope.to, departments: v.scope.departments.split(",").map((s) => s.trim()).filter(Boolean), lines: v.scope.lines.split(",").map((s) => s.trim()).filter(Boolean), headcount: Number(v.scope.headcount) || 0 } : undefined,
  });
  return (
    <div className="fixed inset-0 z-[300] bg-black/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-3"><h3 className="font-black">New {as} permit</h3><button onClick={onClose} className="ml-auto p-1 rounded hover:bg-slate-100"><X size={16} /></button></div>
        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
          <label className="col-span-2">Type<select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })} className={cls}>{types.map((x) => <option key={x.key} value={x.key}>{x.en} — {x.authority}</option>)}</select></label>
          <label className="col-span-2">Title<input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder={t?.en} className={cls} /></label>
          <label>Applied on (blank = draft)<input type="date" value={v.applied_on} max={today} onChange={(e) => setV({ ...v, applied_on: e.target.value })} className={cls} /></label>
          <label>Fee (USD)<input type="number" value={v.fee} placeholder={String(t?.fee ?? 0)} onChange={(e) => setV({ ...v, fee: e.target.value })} className={cls} /></label>
          <label>Valid from<input type="date" value={v.valid_from} onChange={(e) => setV({ ...v, valid_from: e.target.value })} className={cls} /></label>
          <label>Valid to<input type="date" value={v.valid_to} onChange={(e) => setV({ ...v, valid_to: e.target.value })} className={cls} /></label>
          {scoped && (
            <div className="col-span-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 grid grid-cols-2 gap-2">
              <div className="col-span-2 text-[10px] font-black uppercase text-indigo-700">{t.kind === "ot" ? "OT" : "Holiday work"} covered</div>
              <label>Period from<input type="date" value={v.scope.from} onChange={(e) => setV({ ...v, scope: { ...v.scope, from: e.target.value } })} className={cls} /></label>
              <label>Period to<input type="date" value={v.scope.to} onChange={(e) => setV({ ...v, scope: { ...v.scope, to: e.target.value } })} className={cls} /></label>
              <label>Departments (comma)<input value={v.scope.departments} placeholder="Sewing, Finishing" onChange={(e) => setV({ ...v, scope: { ...v.scope, departments: e.target.value } })} className={cls} /></label>
              <label>Lines (blank = all)<input value={v.scope.lines} placeholder="Line-1, Line-2" onChange={(e) => setV({ ...v, scope: { ...v.scope, lines: e.target.value } })} className={cls} /></label>
              <label>Headcount<input type="number" value={v.scope.headcount} onChange={(e) => setV({ ...v, scope: { ...v.scope, headcount: e.target.value } })} className={cls} /></label>
            </div>
          )}
          <label className="col-span-2">Responsible<input value={v.responsible} onChange={(e) => setV({ ...v, responsible: e.target.value })} className={cls} /></label>
          <label className="col-span-2">Notes<textarea value={v.notes} rows={2} onChange={(e) => setV({ ...v, notes: e.target.value })} className={cls} /></label>
        </div>
        <button disabled={busy || !v.type} onClick={save} className="mt-3 w-full py-2 rounded-lg bg-indigo-600 text-white text-sm font-bold disabled:opacity-50">{v.applied_on ? "Save as applied" : "Save draft"}</button>
      </div>
    </div>
  );
}
