/* Sales landing: Dashboards (Overview, Reports) + 4 work areas, each listing its topics so one click opens the topic. */
import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Gauge, BarChart3, Users, FileSignature, Filter, Landmark, CalendarDays, ArrowRight, AlertTriangle, Clock, Inbox, Receipt } from "lucide-react";
import { Shell, useSales, kmoney, mains, addDays } from "./shared";

export const GROUPS = [
  { key: "clients", title: "Clients", km: "អតិថិជន", sub: "Who we sell to", icon: Users, c: "emerald",
    topics: [["customers", "Customers"], ["main", "Main clients"], ["group", "Group clients"]] },
  { key: "contracts", title: "Contracts & Packages", km: "កិច្ចសន្យា និងកញ្ចប់", sub: "What we sell and the paperwork behind it", icon: FileSignature, c: "violet",
    topics: [["customer", "Customer contracts"], ["generate", "Generate contract"], ["templates", "Contract templates"], ["packages", "Services & packages"]] },
  { key: "pipeline", title: "Sales Pipeline", km: "ដំណើរការលក់", sub: "From first request to confirmed order", icon: Filter, c: "blue",
    topics: [["requests", "Sale requests"], ["meetings", "Meetings"], ["followups", "Follow-ups"], ["process", "Sales process"]] },
  { key: "finance", title: "Billing & Finance", km: "វិក្កយបត្រ និងហិរញ្ញវត្ថុ", sub: "Money in and sales costs", icon: Landmark, c: "amber",
    topics: [["records", "Sales records"], ["invoices", "Invoices"], ["reminders", "Invoice reminders"], ["expenses", "Sales expenses"]] },
];
const C = {
  emerald: "bg-emerald-50 text-emerald-600", violet: "bg-violet-50 text-violet-600", blue: "bg-blue-50 text-blue-600", amber: "bg-amber-50 text-amber-600",
};
const CHIP = {
  emerald: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100", violet: "bg-violet-50 text-violet-700 hover:bg-violet-100", blue: "bg-blue-50 text-blue-700 hover:bg-blue-100", amber: "bg-amber-50 text-amber-700 hover:bg-amber-100",
};

export default function SalesHome() {
  const navigate = useNavigate();
  const { data, err, reload } = useSales();
  const today = data?.today || new Date().toISOString().slice(0, 10);

  const s = useMemo(() => {
    if (!data) return null;
    const yr = today.slice(0, 4);
    const inv = data.invoices || [];
    const collected = inv.filter((i) => i.date.startsWith(yr)).reduce((a, i) => a + (i.paid || 0), 0);
    const next = String(Number(yr) + 1);
    const fc = mains(data).reduce((a, c) => a + [1, 2, 3, 4].reduce((b, q) => b + (c.forecast?.[`${next}Q${q}`] || 0), 0), 0);
    const overdueInv = inv.filter((i) => i.balance > 0 && i.due < today);
    const fuOver = (data.followups || []).filter((f) => f.status === "pending" && f.due < today).length;
    const week = addDays(today, 7);
    const meet = (data.meetings || []).filter((m) => ["scheduled", "rescheduled"].includes(m.status) && m.date >= today && m.date <= week).length;
    const newReq = (data.requests || []).filter((r) => r.status === "new").length;
    const openDeals = (data.deals || []).filter((d) => !["won", "lost"].includes(d.stage));
    return {
      collected, fc, next, overdueAmt: overdueInv.reduce((a, i) => a + i.balance, 0), overdueN: overdueInv.length, fuOver, meet, newReq,
      pipeline: openDeals.reduce((a, d) => a + d.value * (d.probability || 0) / 100, 0), openN: openDeals.length,
      counts: {
        clients: [(data.customers || []).length, mains(data).length, (data.clients || []).length - mains(data).length],
        contracts: [(data.contracts || []).length, (data.templates || []).length, (data.templates || []).length, (data.products || []).length + (data.packages || []).length],
        pipeline: [(data.requests || []).length, (data.meetings || []).length, (data.followups || []).length, (data.deals || []).length],
        finance: [inv.filter((i) => i.paid > 0).length, inv.length, inv.filter((i) => i.balance > 0).length, (data.expenses || []).length],
      },
    };
  }, [data, today]);

  const go = (path) => navigate(`/dashboard/sales/${path}`);
  return (
    <Shell title="Sales" km="ការលក់" sub="17 topics across 5 groups · TEST FACTORY CO LTD" err={err} onRetry={reload} loading={!data && !err}
      right={<button onClick={() => go("calendar")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><CalendarDays size={16} /> Sales calendar</button>}>
      {s && (
        <div className="space-y-4 max-w-[1400px]">
          {/* today strip: what needs a hand now */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
            {[
              { icon: Inbox, label: "New sale requests", v: s.newReq, to: "pipeline?tab=requests", c: "text-blue-600" },
              { icon: Clock, label: "Meetings in 7 days", v: s.meet, to: "pipeline?tab=meetings", c: "text-violet-600" },
              { icon: AlertTriangle, label: "Overdue follow-ups", v: s.fuOver, to: "pipeline?tab=followups", c: s.fuOver ? "text-rose-600" : "text-slate-500" },
              { icon: Receipt, label: "Overdue invoices", v: `${s.overdueN} · ${kmoney(s.overdueAmt)}`, to: "finance?tab=invoices&f=overdue", c: s.overdueN ? "text-rose-600" : "text-slate-500" },
            ].map((k) => (
              <button key={k.label} onClick={() => go(k.to)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 flex items-center gap-3 text-left hover:border-indigo-300">
                <k.icon size={20} className={k.c} /><div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-base font-black ${k.c}`}>{k.v}</div></div>
              </button>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-black uppercase tracking-wide text-slate-500 mb-2">Dashboards <span className="font-normal normal-case text-slate-400">· income, forecast and profit at a glance</span></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <button onClick={() => go("overview")} className="rounded-2xl bg-slate-900 text-white p-4 text-left relative overflow-hidden hover:ring-4 hover:ring-indigo-200 min-h-[150px]">
                <div className="flex items-start justify-between"><span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"><Gauge size={20} /></span><ArrowRight size={18} className="text-white/60" /></div>
                <div className="mt-3 text-xl font-black">Sales Overview <span className="text-sm font-bold text-white/50">ទិដ្ឋភាពទូទៅ</span></div>
                <div className="text-xs text-white/60">Income KPIs and the 4-year quarterly forecast</div>
                <div className="mt-2 flex gap-5 text-sm"><div><div className="text-[10px] uppercase text-white/50">Collected {today.slice(0, 4)}</div><b>{kmoney(s.collected)}</b></div><div><div className="text-[10px] uppercase text-white/50">Forecast {s.next}</div><b>{kmoney(s.fc)}</b></div><div><div className="text-[10px] uppercase text-white/50">Weighted pipeline</div><b>{kmoney(s.pipeline)}</b></div></div>
                <svg viewBox="0 0 120 40" className="absolute right-4 bottom-4 w-36 opacity-90"><polyline fill="none" stroke="#818cf8" strokeWidth="2.5" points="0,34 22,26 40,30 62,18 84,22 104,10 120,4" /></svg>
              </button>
              <button onClick={() => go("reports")} className="rounded-2xl bg-white border border-slate-200 p-4 text-left relative overflow-hidden hover:ring-4 hover:ring-indigo-100 min-h-[150px]">
                <div className="flex items-start justify-between"><span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><BarChart3 size={20} /></span><ArrowRight size={18} className="text-slate-300" /></div>
                <div className="mt-3 text-xl font-black text-slate-800">Sales Reports <span className="text-sm font-bold text-slate-400">របាយការណ៍</span></div>
                <div className="text-xs text-slate-500">Income, sales costs and net by year and month</div>
                <div className="absolute right-5 bottom-4 flex items-end gap-1.5 h-14">{[30, 52, 40, 66, 100].map((h, i) => <span key={i} className={`w-3 rounded-t ${i === 4 ? "bg-indigo-600" : "bg-indigo-200"}`} style={{ height: `${h}%` }} />)}</div>
              </button>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-black uppercase tracking-wide text-slate-500 mb-2">Work areas</div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {GROUPS.map((g) => (
                <div key={g.key} className="rounded-2xl bg-white border border-slate-200 p-3.5 hover:border-slate-300">
                  <button onClick={() => go(g.key)} className="w-full flex items-center gap-3 text-left">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${C[g.c]}`}><g.icon size={19} /></span>
                    <div className="min-w-0 flex-1"><div className="font-black text-slate-800">{g.title} <span className="text-xs font-bold text-slate-400">{g.km}</span></div><div className="text-xs text-slate-500">{g.sub}</div></div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CHIP[g.c]}`}>{g.topics.length} topics</span><ArrowRight size={16} className="text-slate-300" />
                  </button>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 pl-[52px]">
                    {g.topics.map(([k, l], i) => (
                      <button key={k} onClick={() => go(`${g.key}?tab=${k}`)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${CHIP[g.c]}`}>{l} <span className="opacity-60">{s.counts[g.key][i]}</span></button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
