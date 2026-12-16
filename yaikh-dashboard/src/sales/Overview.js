/* Sales Overview — income KPIs + the 4-year (2026–2029) quarter-by-quarter forecast per company. Same data as Sales Force:
 * the 35 companies, the IEWS invoices (2026 = actual invoiced) and the plan fees; a partner expands to its sub-clients. Views: one year by quarter or month, or all 4 years side by side. */
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DollarSign, Users, Receipt, TrendingUp, Target, ChevronRight, ChevronDown, Download } from "lucide-react";
import { Shell, useSales, Kpi, Chip, money0, kmoney, mains, groupsOf, inputCls, MONTHS, csvDownload, match } from "./shared";

const YEARS = [2026, 2027, 2028, 2029];

export default function Overview() {
  const navigate = useNavigate();
  const { data, err, reload } = useSales();
  const [year, setYear] = useState(2026);
  const [all, setAll] = useState(false);
  const [monthly, setMonthly] = useState(false);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState({});
  const today = data?.today || "2026-12-17";

  const k = useMemo(() => {
    if (!data) return null;
    const yr = today.slice(0, 4);
    const inv = (data.invoices || []).filter((i) => i.date.startsWith(yr));
    const collected = inv.reduce((a, i) => a + (i.paid || 0), 0);
    const invoiced = inv.reduce((a, i) => a + i.amount, 0);
    const ms = mains(data);
    const fYear = (c, y) => [1, 2, 3, 4].reduce((a, qq) => a + (c.forecast?.[`${y}Q${qq}`] || 0), 0);
    return {
      collected, invoiced, n: inv.length, avg: inv.length ? invoiced / inv.length : 0,
      mainsN: ms.length, groupsN: (data.clients || []).length - ms.length, paying: ms.filter((c) => c.status === "active").length,
      test: ms.filter((c) => c.status === "pending").length, pipe: ms.filter((c) => c.status === "prospect").length,
      runRate: ms.filter((c) => c.status === "active").reduce((a, c) => a + (c.pricing_mo || 0), 0),
      fYear, fcThis: ms.reduce((a, c) => a + fYear(c, Number(yr)), 0),
    };
  }, [data, today]);

  const cols = useMemo(() => {
    if (all) return YEARS.map((y) => ({ key: String(y), label: String(y), sub: "Q1–Q4", val: (fc) => [1, 2, 3, 4].reduce((a, qq) => a + (fc?.[`${y}Q${qq}`] || 0), 0) }));
    if (monthly) return MONTHS.map((m, i) => ({ key: m, label: `${m} ${String(year).slice(2)}`, sub: "", val: (fc) => (fc?.[`${year}Q${Math.floor(i / 3) + 1}`] || 0) / 3 }));
    return [1, 2, 3, 4].map((qq) => ({ key: `Q${qq}`, label: `Q${qq} ${year}`, sub: ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"][qq - 1], val: (fc) => fc?.[`${year}Q${qq}`] || 0 }));
  }, [all, monthly, year]);

  const rows = useMemo(() => {
    if (!data) return [];
    return mains(data).filter((c) => {
      if (["active", "pending", "prospect"].includes(filter) && c.status !== filter) return false;
      return match(q, c.name, c.legal, c.code, c.short, ...groupsOf(data, c.code).map((g) => g.name));
    }).map((c) => ({ c, t: YEARS.filter((y) => all || y === year).reduce((a, y) => a + [1, 2, 3, 4].reduce((b, qq) => b + (c.forecast?.[`${y}Q${qq}`] || 0), 0), 0) }))
      .sort((a, b) => b.t - a.t || a.c.code.localeCompare(b.c.code)).map((x) => x.c); // biggest first: paying, then test, then pipeline
  }, [data, filter, q, all, year]);

  const total = (fc) => (all ? YEARS.reduce((a, y) => a + k.fYear({ forecast: fc }, y), 0) : k.fYear({ forecast: fc }, year));
  const growth = (fc) => {
    if (all) { const a = k.fYear({ forecast: fc }, 2026), b = k.fYear({ forecast: fc }, 2029); return a ? (Math.pow(b / a, 1 / 3) - 1) * 100 : null; }
    if (year === 2026) return null;
    const a = k.fYear({ forecast: fc }, year - 1), b = k.fYear({ forecast: fc }, year); return a ? ((b - a) / a) * 100 : null;
  };
  const scaled = (fc, share) => Object.fromEntries(Object.entries(fc || {}).map(([kk, v]) => [kk, v * share]));
  const sumFc = useMemo(() => {
    const out = {};
    rows.forEach((c) => Object.entries(c.forecast || {}).forEach(([kk, v]) => { out[kk] = (out[kk] || 0) + v; }));
    return out;
  }, [rows]);

  const exportCsv = () => {
    const head = ["Client", "Code", ...cols.map((c) => c.label), "Total"];
    const body = rows.flatMap((c) => [[c.name, c.code, ...cols.map((x) => Math.round(x.val(c.forecast))), Math.round(total(c.forecast))],
      ...groupsOf(data, c.code).map((g) => [`  ${g.name}`, g.code, ...cols.map((x) => Math.round(x.val(scaled(c.forecast, g.share)))), Math.round(total(scaled(c.forecast, g.share)))])]);
    csvDownload(`sales-forecast-${all ? "2026-2029" : year}.csv`, [head, ...body]);
  };

  const ms = data ? mains(data) : [];
  return (
    <Shell title="Sales Overview" km="ទិដ្ឋភាពទូទៅការលក់" sub="Client income, accounts and the 4-year quarter-to-quarter forecast" err={err} onRetry={reload} loading={!data && !err}
      right={<>
        <button onClick={() => navigate("/dashboard/sales/finance?tab=records")} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50">Sales records</button>
        <button onClick={() => navigate("/dashboard/sales/reports")} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white hover:bg-slate-700">Sales reports</button>
      </>}>
      {k && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 xl:grid-cols-5 gap-2">
            <Kpi icon={DollarSign} label={`Income collected ${today.slice(0, 4)}`} value={kmoney(k.collected)} sub={`${k.n} invoices · ${kmoney(k.invoiced)} invoiced`} c="text-emerald-600" />
            <Kpi icon={Users} label="Client companies" value={k.mainsN} sub={`${k.paying} paying · ${k.test} test · ${k.pipe} pipeline`} c="text-indigo-600" />
            <Kpi icon={Receipt} label="Average invoice" value={kmoney(k.avg)} sub="monthly subscription (IEWS)" c="text-slate-800" />
            <Kpi icon={TrendingUp} label="Monthly run-rate" value={kmoney(k.runRate)} sub={`${k.paying} paying plans · = Subscriptions`} c="text-violet-600" />
            <Kpi icon={Target} label={`Forecast ${today.slice(0, 4)}`} value={kmoney(k.fcThis)} sub={`actual invoiced ${k.fcThis ? Math.round((k.invoiced / k.fcThis) * 100) : 0}% of it`} c="text-amber-600" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="p-3 border-b border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="mr-2"><div className="font-black text-slate-800">Sales forecast summary</div><div className="text-[11px] text-slate-400">2026 = invoiced from IEWS · 2027–29 = plan fees + pipeline × chance of signing</div></div>
                <div className="ml-auto flex items-center gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter client…" className={`${inputCls} w-44`} /><button onClick={exportCsv} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Download size={14} /> CSV</button></div>
              </div>
              <div className="flex flex-wrap gap-1">
                {[["all", `All companies (${ms.length})`], ["active", `Paying (${k.paying})`], ["pending", `Test domain (${k.test})`], ["prospect", `Pipeline (${k.pipe})`]].map(([kk, l]) => (
                  <button key={kk} onClick={() => setFilter(kk)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${filter === kk ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{l}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-black uppercase text-slate-400 mr-1">Forecast view</span>
                {YEARS.map((y) => <button key={y} onClick={() => { setYear(y); setAll(false); }} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${!all && year === y ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{y} (Q1–Q4)</button>)}
                <button onClick={() => setAll(true)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${all ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>All 4 years</button>
                {!all && <div className="ml-auto flex rounded-lg border border-slate-200 overflow-hidden">{[[false, "Quarterly"], [true, "Monthly"]].map(([v, l]) => <button key={l} onClick={() => setMonthly(v)} className={`px-2.5 py-1 text-xs font-bold ${monthly === v ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}</div>}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-2.5 py-2 text-left text-[10px] font-black uppercase text-slate-400 sticky left-0 bg-slate-50">Company</th>
                    <th className="px-2 py-2 text-center text-[10px] font-black uppercase text-slate-400">Sub-clients</th>
                    {cols.map((c) => <th key={c.key} className="px-2 py-2 text-right text-[10px] font-black uppercase text-indigo-600 whitespace-nowrap">{c.label}{c.sub && <div className="font-normal normal-case text-slate-400">{c.sub}</div>}</th>)}
                    <th className="px-2 py-2 text-right text-[10px] font-black uppercase text-slate-700 bg-emerald-50">{all ? "2026–29 total" : `${year} total`}</th>
                    <th className="px-2 py-2 text-right text-[10px] font-black uppercase text-slate-400">{all ? "CAGR" : "vs last year"}</th>
                    <th className="px-2 py-2 text-left text-[10px] font-black uppercase text-slate-400">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  <tr className="bg-slate-900 text-white font-bold">
                    <td className="px-2.5 py-2 sticky left-0 bg-slate-900">Σ Grand total · {rows.length} companies</td>
                    <td className="px-2 py-2 text-center">{rows.reduce((a, c) => a + (c.groups || 0), 0)}</td>
                    {cols.map((c) => <td key={c.key} className="px-2 py-2 text-right tabular-nums">{money0(c.val(sumFc))}</td>)}
                    <td className="px-2 py-2 text-right tabular-nums bg-emerald-700">{money0(total(sumFc))}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{growth(sumFc) == null ? "—" : `${growth(sumFc).toFixed(1)}%`}</td><td />
                  </tr>
                  {rows.map((c) => {
                    const gs = groupsOf(data, c.code);
                    const g = growth(c.forecast);
                    return (
                      <React.Fragment key={c.code}>
                        <tr className="hover:bg-slate-50">
                          <td className="px-2.5 py-2 sticky left-0 bg-white">
                            <button onClick={() => gs.length && setOpen({ ...open, [c.code]: !open[c.code] })} className="flex items-center gap-2 text-left">
                              {gs.length ? (open[c.code] ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />) : <span className="w-3.5" />}
                              <span className="w-9 h-7 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black flex items-center justify-center shrink-0">{c.short}</span>
                              <span className="min-w-0"><span className="block font-bold text-slate-800 truncate">{c.name}</span><span className="block text-[10px] text-slate-400 truncate">{c.code} · {c.incoterm}{c.domain ? ` · ${c.domain}` : ""}</span></span>
                            </button>
                          </td>
                          <td className="px-2 py-2 text-center">{c.groups || "—"}</td>
                          {cols.map((x) => { const v = x.val(c.forecast); return <td key={x.key} className={`px-2 py-2 text-right tabular-nums ${v ? "text-slate-700" : "text-slate-300"}`}>{money0(v)}</td>; })}
                          <td className="px-2 py-2 text-right tabular-nums font-bold bg-emerald-50/60">{money0(total(c.forecast))}</td>
                          <td className={`px-2 py-2 text-right tabular-nums ${g == null ? "text-slate-300" : g >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{g == null ? "—" : `${g >= 0 ? "+" : ""}${g.toFixed(1)}%`}</td>
                          <td className="px-2 py-2">{c.status === "active" ? (c.end && c.end <= new Date(Date.parse(`${today}T00:00:00Z`) + 90 * 864e5).toISOString().slice(0, 10) ? <Chip tone="amber">ends {c.end.slice(0, 7)}</Chip> : <Chip tone="emerald">Paying</Chip>) : c.status === "pending" ? <Chip tone="amber">Test domain</Chip> : <Chip tone="blue">Pipeline</Chip>}</td>
                        </tr>
                        {open[c.code] && gs.map((gr) => {
                          const fc = scaled(c.forecast, gr.share);
                          return (
                            <tr key={gr.code} className="bg-slate-50/70">
                              <td className="pl-14 pr-2 py-1.5 sticky left-0 bg-slate-50"><span className="font-bold text-slate-700">{gr.name}</span> <span className="text-[10px] text-slate-400">{gr.code} · {Math.round(gr.share * 100)}% of {c.short}</span></td>
                              <td className="px-2 py-1.5 text-center text-slate-400">1</td>
                              {cols.map((x) => <td key={x.key} className="px-2 py-1.5 text-right tabular-nums text-slate-500">{money0(x.val(fc))}</td>)}
                              <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">{money0(total(fc))}</td><td /><td />
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
              {!rows.length && <div className="text-center text-xs text-slate-400 py-6">No client matches.</div>}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
