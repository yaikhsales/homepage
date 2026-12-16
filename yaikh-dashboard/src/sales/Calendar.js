/* Sales calendar — a read-only view of every dated item across the Sales module: sale requests, meetings, follow-ups,
 * presentations, samples, invoices issued and due, expenses, contracts and renewals. Month or list view. */
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Shell, useSales, money0, dLabel, clientName, MONTHS, addDays } from "./shared";

const TYPES = [
  ["request", "Sale requests", "bg-blue-500", "pipeline?tab=requests"], ["meeting", "Meetings", "bg-violet-500", "pipeline?tab=meetings"],
  ["followup", "Follow-ups", "bg-cyan-500", "pipeline?tab=followups"], ["presentation", "Presentations", "bg-indigo-500", "pipeline?tab=process"],
  ["sample", "Demos & test domains", "bg-fuchsia-500", "pipeline?tab=process"], ["invoice", "Invoices issued", "bg-emerald-500", "finance?tab=invoices"],
  ["due", "Invoices due", "bg-amber-500", "finance?tab=reminders"], ["expense", "Expenses", "bg-rose-500", "finance?tab=expenses"],
  ["contract", "Contracts", "bg-slate-600", "contracts?tab=customer"], ["renewal", "Renewals", "bg-orange-500", "finance?tab=reminders"],
];
const COLOR = Object.fromEntries(TYPES.map(([k, , c]) => [k, c]));

export default function SalesCalendar() {
  const navigate = useNavigate();
  const { data, err, reload } = useSales();
  const today = data?.today || "2026-12-17";
  const [month, setMonth] = useState(today.slice(0, 7));
  const [on, setOn] = useState(() => Object.fromEntries(TYPES.map(([k]) => [k, k !== "invoice" && k !== "expense"])));
  const [view, setView] = useState("month");
  const [pick, setPick] = useState(null);

  const events = useMemo(() => {
    if (!data) return [];
    const cn = (c) => clientName(data, c);
    const ev = [];
    data.requests.forEach((r) => ev.push({ type: "request", date: r.date, title: `${r.no} · ${cn(r.client)}`, sub: `${r.product} · ${r.status}`, ref: r.no }));
    data.meetings.forEach((m) => ev.push({ type: "meeting", date: m.date, time: m.time, title: `${m.time} ${m.agenda}`, sub: `${cn(m.client)} · ${m.type} · ${m.status}`, ref: m.no }));
    data.followups.forEach((f) => ev.push({ type: "followup", date: f.due, title: `${f.method}: ${cn(f.client)}`, sub: `${f.notes} · ${f.status === "pending" && f.due < today ? "overdue" : f.status}`, ref: f.no }));
    data.deals.forEach((d) => {
      (d.timeline?.presentations || []).forEach((p) => ev.push({ type: "presentation", date: p.date, title: `Presentation · ${cn(d.client)}`, sub: `${d.title} · ${p.type}`, ref: d.no }));
      (d.timeline?.samples || []).forEach((s) => ev.push({ type: "sample", date: s.date, title: `${s.kind} · ${cn(d.client)}`, sub: `${d.title} · ${s.status}`, ref: d.no }));
      if (d.stage === "won" && d.end >= today && d.end <= addDays(today, 365)) ev.push({ type: "renewal", date: d.end, title: `Renewal · ${cn(d.client)}`, sub: d.title, ref: d.no });
    });
    data.invoices.forEach((i) => {
      ev.push({ type: "invoice", date: i.date, title: `${i.no} · ${cn(i.client)}`, sub: `${money0(i.amount)} issued`, ref: i.no });
      if (i.balance > 0) ev.push({ type: "due", date: i.due, title: `Due ${i.no} · ${cn(i.client)}`, sub: `${money0(i.balance)} ${i.due < today ? "overdue" : "to collect"}`, ref: i.no });
    });
    data.expenses.forEach((e) => ev.push({ type: "expense", date: e.date, title: `${e.category}`, sub: `${e.description} · ${money0(e.amount)}`, ref: e.no }));
    data.contracts.forEach((c) => ev.push({ type: "contract", date: c.date, title: `${c.type} · ${cn(c.client)}`, sub: `${c.no} · ${c.status}`, ref: c.no }));
    return ev.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  }, [data, today]);

  const years = useMemo(() => [...new Set(events.map((e) => e.date.slice(0, 4)))].sort(), [events]);
  const shown = events.filter((e) => on[e.type]);
  const count = (k) => events.filter((e) => e.type === k).length;
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + dim) / 7) * 7 }, (_, k) => { const d = k - lead + 1; return d >= 1 && d <= dim ? `${month}-${String(d).padStart(2, "0")}` : null; });
  const step = (n) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const inMonth = shown.filter((e) => e.date.startsWith(month));

  return (
    <Shell title="Sales Calendar" km="ប្រតិទិនលក់" sub={`Every dated item across the Sales module (${events.length} events)`} err={err} onRetry={reload} loading={!data && !err}>
      {data && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex flex-wrap gap-1">
              <button onClick={() => setOn(Object.fromEntries(TYPES.map(([k]) => [k, true])))} className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-900 text-white">All {events.length}</button>
              {TYPES.map(([k, l, c]) => (
                <button key={k} onClick={() => setOn({ ...on, [k]: !on[k] })} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold border ${on[k] ? "border-slate-300 bg-white text-slate-700" : "border-slate-100 bg-slate-50 text-slate-400"}`}>
                  <span className={`w-2 h-2 rounded-full ${on[k] ? c : "bg-slate-300"}`} />{l} <span className="text-slate-400">{count(k)}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[11px]"><span className="font-black uppercase text-slate-400 mr-1">Years with records</span>{years.map((yy) => <button key={yy} onClick={() => setMonth(`${yy}-${yy === today.slice(0, 4) ? today.slice(5, 7) : "01"}`)} className={`px-2 py-0.5 rounded-md font-bold ${month.startsWith(yy) ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{yy} <span className="opacity-60">{events.filter((e) => e.date.startsWith(yy)).length}</span></button>)}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1"><button onClick={() => step(-1)} className="p-1 rounded-md hover:bg-slate-100"><ChevronLeft size={16} /></button><button onClick={() => step(1)} className="p-1 rounded-md hover:bg-slate-100"><ChevronRight size={16} /></button><button onClick={() => setMonth(today.slice(0, 7))} className="ml-1 px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100">Today</button></div>
              <div className="font-black text-slate-800">{MONTHS[m - 1]} {y} <span className="text-xs text-slate-400 font-bold">· {inMonth.length} items</span></div>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden">{[["month", "Month"], ["list", "List"]].map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`px-2.5 py-1 text-xs font-bold ${view === k ? "bg-indigo-600 text-white" : "text-slate-600"}`}>{l}</button>)}</div>
            </div>
            {view === "month" ? (
              <>
                <div className="grid grid-cols-7 text-[10px] font-black uppercase text-slate-400 text-center mb-1">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}</div>
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((d, k) => {
                    const evs = d ? inMonth.filter((e) => e.date === d) : [];
                    return (
                      <div key={k} className={`min-h-[84px] rounded-lg border p-1 ${!d ? "border-transparent" : d === today ? "border-indigo-300 bg-indigo-50/60" : "border-slate-100"}`}>
                        {d && <div className={`text-[10px] font-bold ${d === today ? "text-indigo-700" : "text-slate-500"}`}>{Number(d.slice(8))}</div>}
                        {evs.slice(0, 3).map((e, i) => <button key={i} onClick={() => setPick(e)} className={`block w-full text-left text-[9px] text-white truncate rounded px-1 mt-0.5 ${COLOR[e.type]}`} title={`${e.title} · ${e.sub}`}>{e.title}</button>)}
                        {evs.length > 3 && <button onClick={() => { setView("list"); }} className="text-[9px] text-slate-500 font-bold">+{evs.length - 3} more</button>}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="divide-y divide-slate-100">
                {inMonth.map((e, i) => (
                  <button key={i} onClick={() => setPick(e)} className="w-full flex items-center gap-3 py-1.5 text-left hover:bg-slate-50 px-1">
                    <span className="w-20 text-[11px] text-slate-500 shrink-0">{dLabel(e.date).slice(0, 6)}</span><span className={`w-2 h-2 rounded-full shrink-0 ${COLOR[e.type]}`} />
                    <span className="text-xs font-bold text-slate-700 truncate">{e.title}</span><span className="text-[11px] text-slate-400 truncate">{e.sub}</span>
                  </button>
                ))}
                {!inMonth.length && <div className="text-center text-xs text-slate-400 py-6">Nothing this month for the chosen types.</div>}
              </div>
            )}
          </div>
          {pick && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-white rounded-xl shadow-xl border border-slate-200 p-3 w-[360px]">
              <div className="flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${COLOR[pick.type]}`} /><span className="text-[10px] font-black uppercase text-slate-400">{TYPES.find((t) => t[0] === pick.type)?.[1]} · {dLabel(pick.date)}</span><button onClick={() => setPick(null)} className="ml-auto text-xs text-slate-400 hover:text-slate-700">Close</button></div>
              <div className="font-bold text-sm text-slate-800 mt-1">{pick.title}</div><div className="text-xs text-slate-500">{pick.sub}</div>
              <button onClick={() => navigate(`/dashboard/sales/${TYPES.find((t) => t[0] === pick.type)?.[3]}`)} className="mt-2 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white">Open {pick.ref}</button>
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}
