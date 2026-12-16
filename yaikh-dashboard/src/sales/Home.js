/* Sales landing (Gamini 2026-12-17): two main parts —
 *   Part 1 Sales Force (5 stages: first contact → presentation → demo → test domain → billing & payment)
 *   Part 2 Contracting & Subscriptions (sales contracts, institutional & MOUs, renewals, subscriptions)
 * then the dashboards and the sales desk (clients, pipeline, contracts & packages, billing & finance). */
import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Gauge, BarChart3, Users, FileSignature, Filter, Landmark, CalendarDays, ArrowRight, Receipt, Rocket, Handshake, BellRing, Wallet, Globe, CalendarClock } from "lucide-react";
import { Shell, useSales, kmoney, mains, addDays, daysBetween } from "./shared";
import { useForce, SF_STAGE_META, followupsOf, subscriptions, renewals } from "./force";

export const GROUPS = [
  { key: "clients", title: "Clients", km: "អតិថិជន", sub: "Who we sell to", icon: Users, c: "emerald",
    topics: [["customers", "Customers"], ["main", "Companies"], ["group", "Partner sub-clients"]] },
  { key: "contracts", title: "Contracts & Packages", km: "កិច្ចសន្យា និងកញ្ចប់", sub: "What we sell and the paperwork behind it", icon: FileSignature, c: "violet",
    topics: [["customer", "Customer contracts"], ["generate", "Generate contract"], ["templates", "Contract templates"], ["packages", "Modules & plans"]] },
  { key: "pipeline", title: "Sales Pipeline", km: "ដំណើរការលក់", sub: "Requests, meetings, follow-ups · same 5 steps", icon: Filter, c: "blue",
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
  const { data: f, err: ferr, reload: freload } = useForce();
  const today = f?.today || data?.today || new Date().toISOString().slice(0, 10);

  const s = useMemo(() => {
    if (!data) return null;
    const yr = today.slice(0, 4);
    const inv = data.invoices || [];
    const next = String(Number(yr) + 1);
    const openDeals = (data.deals || []).filter((d) => !["won", "lost"].includes(d.stage));
    return {
      collected: inv.filter((i) => i.date.startsWith(yr)).reduce((a, i) => a + (i.paid || 0), 0), next,
      fc: mains(data).reduce((a, c) => a + [1, 2, 3, 4].reduce((b, q) => b + (c.forecast?.[`${next}Q${q}`] || 0), 0), 0),
      pipeline: openDeals.reduce((a, d) => a + d.value * (d.probability || 0) / 100, 0),
      counts: {
        clients: [(data.customers || []).length, mains(data).length, (data.clients || []).length - mains(data).length],
        contracts: [(data.contracts || []).length, (data.templates || []).length, (data.templates || []).length, (data.products || []).length + (data.packages || []).length],
        pipeline: [(data.requests || []).length, (data.meetings || []).length, (data.followups || []).length, (data.deals || []).length],
        finance: [inv.filter((i) => i.paid > 0).length, inv.length, inv.filter((i) => i.balance > 0).length, (data.expenses || []).length],
      },
    };
  }, [data, today]);

  const sf = useMemo(() => {
    if (!f) return null;
    const fu = followupsOf(f).filter((x) => x.status === "open");
    const subs = subscriptions(f);
    const ren = renewals(f);
    return {
      stages: SF_STAGE_META.map((m) => [m, f.companies.filter((c) => c.stage === m.k).length]),
      meet: f.meetings.filter((m) => m.status === "scheduled" && m.date >= today && m.date <= addDays(today, 7)).length,
      fuDue: fu.filter((x) => x.due <= addDays(today, 3)).length,
      demosEnding: f.companies.filter((c) => c.stage === "test" && c.domain?.test_to && daysBetween(today, c.domain.test_to) <= 14).length,
      overdue: f.invoices.filter((v) => v.status === "overdue"),
      mrr: subs.reduce((a, x) => a + x.fee, 0), subs,
      live: f.contracts.filter((c) => ["active", "expiring"].includes(c.status)).length,
      ndaPending: f.companies.filter((c) => c.nda?.status === "sent").length,
      renewDue: ren.filter((r) => r.alert !== "later").length, unpaid: subs.filter((x) => x.state !== "paid").length,
    };
  }, [f, today]);

  const go = (path) => navigate(`/dashboard/sales/${path}`);
  return (
    <Shell title="Sales" km="ការលក់" sub="Part 1 Sales Force · Part 2 Contracting & Subscriptions · TEST FACTORY CO LTD" err={err || ferr} onRetry={() => { reload(); freload(); }} loading={!data && !err}
      right={<button onClick={() => go("calendar")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><CalendarDays size={16} /> Sales calendar</button>}>
      {s && (
        <div className="space-y-3 max-w-[1400px]">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-3">
            {/* PART 1 */}
            <div className="rounded-2xl bg-white border-2 border-indigo-200 p-3.5">
              <button onClick={() => go("force")} className="w-full flex items-center gap-3 text-left">
                <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center"><Rocket size={19} /></span>
                <div className="min-w-0 flex-1"><div className="text-[10px] font-black uppercase tracking-wide text-indigo-500">Part 1</div><div className="font-black text-slate-800 text-lg leading-tight">Sales Force <span className="text-xs font-bold text-slate-400">កម្លាំងលក់</span></div><div className="text-xs text-slate-500">Every prospect from first contact to payment received</div></div>
                <ArrowRight size={18} className="text-indigo-300" />
              </button>
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {(sf?.stages || SF_STAGE_META.map((m) => [m, "…"])).map(([m, n]) => (
                  <button key={m.k} onClick={() => go("force?tab=board")} className="rounded-xl border border-slate-200 hover:border-indigo-300 px-2 py-2 text-left min-w-0">
                    <div className={`h-1 rounded-full ${m.bar} mb-1.5`} />
                    <div className="text-[10px] font-bold text-slate-400">{m.n}</div>
                    <div className="text-[11px] font-black text-slate-700 leading-tight truncate">{m.label}</div>
                    <div className="text-xl font-black text-slate-800">{n}</div>
                  </button>
                ))}
              </div>
              {sf && (
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[
                    { icon: CalendarClock, l: "Meetings in 7 days", v: sf.meet, to: "force?tab=meetings", c: "text-blue-600" },
                    { icon: Filter, l: "Follow-ups due", v: sf.fuDue, to: "force?tab=meetings", c: sf.fuDue ? "text-amber-600" : "text-slate-500" },
                    { icon: Globe, l: "Test demos ending ≤ 14d", v: sf.demosEnding, to: "force?tab=domains", c: sf.demosEnding ? "text-amber-600" : "text-slate-500" },
                    { icon: Receipt, l: "Invoices overdue", v: `${sf.overdue.length} · ${kmoney(sf.overdue.reduce((a, v) => a + v.amount, 0))}`, to: "force?tab=billing", c: sf.overdue.length ? "text-rose-600" : "text-slate-500" },
                  ].map((k) => (
                    <button key={k.l} onClick={() => go(k.to)} className="rounded-lg bg-slate-50 hover:bg-indigo-50 px-2 py-1.5 text-left min-w-0">
                      <div className="text-[9px] font-bold uppercase text-slate-400 truncate flex items-center gap-1"><k.icon size={11} /> {k.l}</div><div className={`text-sm font-black ${k.c}`}>{k.v}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* PART 2 */}
            <div className="rounded-2xl bg-white border-2 border-emerald-200 p-3.5">
              <button onClick={() => go("contracting")} className="w-full flex items-center gap-3 text-left">
                <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center"><Handshake size={19} /></span>
                <div className="min-w-0 flex-1"><div className="text-[10px] font-black uppercase tracking-wide text-emerald-600">Part 2</div><div className="font-black text-slate-800 text-lg leading-tight">Contracting & Subscriptions <span className="text-xs font-bold text-slate-400">កិច្ចសន្យា</span></div><div className="text-xs text-slate-500">NDA → system contract · MOUs · renewals · fees</div></div>
                <ArrowRight size={18} className="text-emerald-300" />
              </button>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                {[
                  { icon: FileSignature, l: "Sales contracts", v: sf ? `${sf.live} live` : "…", sub: sf ? `${sf.ndaPending} NDAs pending` : "", to: "contracting?tab=contracts" },
                  { icon: Landmark, l: "Institutional & MOUs", v: f ? f.institutional.length : "…", sub: "partnerships, MOUs, vendors", to: "contracting?tab=institutional" },
                  { icon: BellRing, l: "Renewals", v: sf ? `${sf.renewDue} due` : "…", sub: "90 / 60 / 30-day alerts", to: "contracting?tab=renewals", hot: sf?.renewDue },
                  { icon: Wallet, l: "Subscriptions", v: sf ? kmoney(sf.mrr) + "/mo" : "…", sub: sf ? `${sf.unpaid} unpaid or overdue` : "", to: "contracting?tab=subscriptions", hot: sf?.unpaid },
                ].map((k) => (
                  <button key={k.l} onClick={() => go(k.to)} className="rounded-xl border border-slate-200 hover:border-emerald-300 px-2.5 py-2 text-left min-w-0">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1 truncate"><k.icon size={12} /> {k.l}</div>
                    <div className={`text-lg font-black ${k.hot ? "text-amber-600" : "text-slate-800"}`}>{k.v}</div>
                    <div className="text-[10px] text-slate-500 truncate">{k.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wide text-slate-500 mb-1.5">Dashboards</div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => go("overview")} className="rounded-xl bg-slate-900 text-white p-3 text-left hover:ring-4 hover:ring-indigo-200">
                  <div className="flex items-center justify-between"><Gauge size={18} /><ArrowRight size={15} className="text-white/50" /></div>
                  <div className="mt-1.5 font-black">Sales Overview</div><div className="text-[10px] text-white/60">KPIs + 4-year forecast</div>
                  <div className="mt-1 text-xs"><span className="text-white/50">Collected {today.slice(0, 4)} </span><b>{kmoney(s.collected)}</b></div>
                  <div className="text-xs"><span className="text-white/50">Forecast {s.next} </span><b>{kmoney(s.fc)}</b></div>
                </button>
                <button onClick={() => go("reports")} className="rounded-xl bg-white border border-slate-200 p-3 text-left hover:ring-4 hover:ring-indigo-100">
                  <div className="flex items-center justify-between"><BarChart3 size={18} className="text-indigo-600" /><ArrowRight size={15} className="text-slate-300" /></div>
                  <div className="mt-1.5 font-black text-slate-800">Sales Reports</div><div className="text-[10px] text-slate-500">Income, costs, net by month</div>
                  <div className="mt-1.5 flex items-end gap-1 h-8">{[30, 52, 40, 66, 100].map((h, i) => <span key={i} className={`w-2.5 rounded-t ${i === 4 ? "bg-indigo-600" : "bg-indigo-200"}`} style={{ height: `${h}%` }} />)}</div>
                </button>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-black uppercase tracking-wide text-slate-500 mb-1.5">Sales desk <span className="font-normal normal-case text-slate-400">· the same companies and invoices as Sales Force</span></div>
              <div className="grid grid-cols-2 gap-2">
                {GROUPS.map((g) => (
                  <div key={g.key} className="rounded-xl bg-white border border-slate-200 p-2.5 hover:border-slate-300">
                    <button onClick={() => go(g.key)} className="w-full flex items-center gap-2 text-left">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${C[g.c]}`}><g.icon size={15} /></span>
                      <div className="min-w-0 flex-1 font-black text-sm text-slate-800 truncate">{g.title}</div><ArrowRight size={14} className="text-slate-300" />
                    </button>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {g.topics.map(([k, l], i) => (
                        <button key={k} onClick={() => go(`${g.key}?tab=${k}`)} className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${CHIP[g.c]}`}>{l} <span className="opacity-60">{s.counts[g.key][i]}</span></button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
