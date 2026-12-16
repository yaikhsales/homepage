/* Sales Reports — income, sales costs and net for every year (2026–2029) and every month.
 * Income: invoiced (actual) up to the current month, forecast (quarter ÷ 3) after it. Sales costs: Sales expenses by date.
 * Click a year header to open its 12 months; pick a client to see only its income and the costs booked to it. */
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TrendingUp, Wallet, Percent, Trophy, Download, ChevronRight, ChevronDown } from "lucide-react";
import { Shell, useSales, Kpi, money0, kmoney, mains, MONTHS, csvDownload } from "./shared";

const YEARS = [2026, 2027, 2028, 2029];
const ym = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

export default function Reports() {
  const navigate = useNavigate();
  const { data, err, reload } = useSales();
  const [client, setClient] = useState("all");
  const [period, setPeriod] = useState("all");
  const [openYears, setOpenYears] = useState({});
  const today = data?.today || "2026-12-17";
  const nowYm = today.slice(0, 7);

  const m = useMemo(() => {
    if (!data) return null;
    const inc = {}; // client → ym → amount
    const actual = {};
    (data.invoices || []).forEach((i) => { const k = i.date.slice(0, 7); actual[i.client] = actual[i.client] || {}; actual[i.client][k] = (actual[i.client][k] || 0) + i.amount; });
    mains(data).forEach((c) => {
      inc[c.code] = {};
      YEARS.forEach((y) => { for (let mm = 1; mm <= 12; mm++) { const k = ym(y, mm); inc[c.code][k] = k <= nowYm ? (actual[c.code]?.[k] || 0) : (c.forecast?.[`${y}Q${Math.ceil(mm / 3)}`] || 0) / 3; } });
    });
    const exp = {};
    (data.expenses || []).forEach((e) => { if (client !== "all" && e.client !== client) return; const k = e.date.slice(0, 7); exp[k] = (exp[k] || 0) + e.amount; });
    return { inc, exp, expN: (data.expenses || []).filter((e) => client === "all" || e.client === client).length };
  }, [data, client, nowYm]);

  const years = period === "all" ? YEARS : [Number(period)];
  const months = years.flatMap((y) => Array.from({ length: 12 }, (_, i) => ym(y, i + 1)));
  const clients = data ? mains(data).filter((c) => client === "all" || c.code === client) : [];
  const incOf = (code, keys) => keys.reduce((a, k) => a + (m?.inc[code]?.[k] || 0), 0);
  const incAll = (keys) => clients.reduce((a, c) => a + incOf(c.code, keys), 0);
  const expAll = (keys) => keys.reduce((a, k) => a + (m?.exp[k] || 0), 0);
  const yKeys = (y) => Array.from({ length: 12 }, (_, i) => ym(y, i + 1));

  const kpi = useMemo(() => {
    if (!m) return null;
    const income = incAll(months), cost = expAll(months);
    let best = null;
    months.forEach((k) => { const n = incAll([k]) - expAll([k]); if (!best || n > best.n) best = { k, n }; });
    return { income, cost, net: income - cost, best };
  }, [m, months.join(","), clients.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // header columns: each year collapsed (YEAR SUM) or opened into its months
  const colGroups = years.map((y) => ({ y, keys: openYears[y] ? yKeys(y).map((k) => [k]) : [yKeys(y)] }));
  const label = (keys) => (keys.length === 1 ? MONTHS[Number(keys[0].slice(5)) - 1] : "Year sum");

  const exportCsv = () => {
    const head = ["Client", ...colGroups.flatMap((g) => g.keys.map((ks) => `${g.y} ${label(ks)}`)), "Total"];
    const line = (name, f) => [name, ...colGroups.flatMap((g) => g.keys.map((ks) => Math.round(f(ks)))), Math.round(f(months))];
    csvDownload(`sales-report-${period}.csv`, [head, ...clients.map((c) => line(c.name, (ks) => incOf(c.code, ks))), line("TOTAL INCOME", incAll), line("SALES COSTS", expAll), line("NET", (ks) => incAll(ks) - expAll(ks))]);
  };

  const maxBar = Math.max(1, ...months.map((k) => Math.max(incAll([k]), expAll([k]))));
  return (
    <Shell title="Sales Reports" km="របាយការណ៍លក់" sub="Income, sales costs and net for every year and month" err={err} onRetry={reload} loading={!data && !err}
      right={<>
        <button onClick={() => navigate("/dashboard/sales/finance?tab=expenses")} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50">Sales expenses</button>
        <button onClick={exportCsv} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white hover:bg-slate-700"><Download size={15} /> Export</button>
      </>}>
      {kpi && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1">
            <button onClick={() => setClient("all")} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${client === "all" ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600 bg-white"}`}>Entire portfolio ({mains(data).length})</button>
            {mains(data).map((c) => <button key={c.code} onClick={() => setClient(c.code)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${client === c.code ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600 bg-white"}`}>{c.name}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-black uppercase text-slate-400 mr-1">Period</span>
            {[["all", "All years (2026–2029)"], ...YEARS.map((y) => [String(y), String(y)])].map(([k, l]) => <button key={k} onClick={() => setPeriod(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${period === k ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l}</button>)}
            <span className="ml-auto text-[10px] text-slate-400">Income: invoiced up to {nowYm}, forecast after · Sales costs: by date</span>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
            <Kpi icon={TrendingUp} label={`Income · ${period === "all" ? "2026–2029" : period}`} value={kmoney(kpi.income)} sub={client === "all" ? "entire portfolio" : clients[0]?.name} c="text-emerald-600" />
            <Kpi icon={Wallet} label="Sales costs" value={kmoney(kpi.cost)} sub={`${m.expN} expense records`} c="text-rose-600" />
            <Kpi icon={Percent} label="Net after sales costs" value={kmoney(kpi.net)} sub={`${kpi.income ? ((kpi.net / kpi.income) * 100).toFixed(1) : 0}% of income`} c="text-indigo-600" />
            <Kpi icon={Trophy} label="Best month (net)" value={kmoney(kpi.best?.n)} sub={kpi.best ? `${MONTHS[Number(kpi.best.k.slice(5)) - 1]} ${kpi.best.k.slice(0, 4)}` : ""} c="text-amber-600" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="p-3 border-b border-slate-100 flex items-center justify-between"><div><div className="font-black text-slate-800">Client & monthly report</div><div className="text-[11px] text-slate-400">Click a year header (▸ 2026) to open Jan–Dec</div></div></div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[640px]">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th rowSpan={2} className="px-2.5 py-2 text-left text-[10px] font-black uppercase text-slate-400 sticky left-0 bg-slate-50">Client</th>
                    {colGroups.map((g) => <th key={g.y} colSpan={g.keys.length} className="px-2 py-1.5 text-center border-l border-slate-100"><button onClick={() => setOpenYears({ ...openYears, [g.y]: !openYears[g.y] })} className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-600">{openYears[g.y] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{g.y}</button></th>)}
                    <th rowSpan={2} className="px-2 py-2 text-right text-[10px] font-black uppercase text-slate-700 bg-emerald-50">Total</th>
                  </tr>
                  <tr>{colGroups.flatMap((g) => g.keys.map((ks) => <th key={`${g.y}${ks[0]}${ks.length}`} className={`px-2 py-1 text-right text-[9px] font-bold uppercase ${ks.length === 1 && ks[0] > nowYm ? "text-slate-300" : "text-slate-400"}`}>{label(ks)}</th>))}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clients.map((c) => (
                    <tr key={c.code} className="hover:bg-slate-50">
                      <td className="px-2.5 py-1.5 sticky left-0 bg-white"><span className="font-bold text-slate-800">{c.name}</span> <span className="text-[10px] text-slate-400">{c.code}{c.groups ? ` · ${c.groups} groups` : ""}</span></td>
                      {colGroups.flatMap((g) => g.keys.map((ks) => { const v = incOf(c.code, ks); return <td key={`${g.y}${ks[0]}${ks.length}`} className={`px-2 py-1.5 text-right tabular-nums ${v ? (ks[0] > nowYm ? "text-slate-400 italic" : "text-slate-700") : "text-slate-300"}`}>{money0(v)}</td>; }))}
                      <td className="px-2 py-1.5 text-right tabular-nums font-bold bg-emerald-50/60">{money0(incOf(c.code, months))}</td>
                    </tr>
                  ))}
                  {[["Total income", incAll, "text-emerald-700"], ["Sales costs", expAll, "text-rose-600"], ["Net", (ks) => incAll(ks) - expAll(ks), "text-indigo-700"]].map(([l, f, cl]) => (
                    <tr key={l} className="bg-slate-50 font-black">
                      <td className={`px-2.5 py-1.5 sticky left-0 bg-slate-50 uppercase text-[11px] ${cl}`}>{l}</td>
                      {colGroups.flatMap((g) => g.keys.map((ks) => <td key={`${g.y}${ks[0]}${ks.length}`} className={`px-2 py-1.5 text-right tabular-nums ${cl}`}>{money0(f(ks))}</td>))}
                      <td className={`px-2 py-1.5 text-right tabular-nums ${cl}`}>{money0(f(months))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between mb-2"><div className="font-black text-slate-800 text-sm">Income vs sales costs by month</div><div className="flex items-center gap-3 text-[10px] text-slate-500"><span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Income</span><span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-200" /> Forecast</span><span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Costs</span><span>max {kmoney(maxBar)}</span></div></div>
            <div className="flex items-end gap-[2px] h-40">
              {months.map((k) => {
                const i = incAll([k]), e = expAll([k]);
                return (
                  <div key={k} className="flex-1 h-full flex items-end gap-[1px] group relative" title={`${MONTHS[Number(k.slice(5)) - 1]} ${k.slice(0, 4)} · income ${money0(i)} · costs ${money0(e)}`}>
                    <span className={`flex-1 rounded-t ${k > nowYm ? "bg-emerald-200" : "bg-emerald-500"}`} style={{ height: `${(i / maxBar) * 100}%` }} />
                    <span className="flex-1 rounded-t bg-rose-400" style={{ height: `${Math.max(e ? 1.5 : 0, (e / maxBar) * 100)}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="flex gap-[2px] mt-1">{months.map((k) => <span key={k} className="flex-1 text-center text-[8px] text-slate-400">{k.endsWith("-01") ? k.slice(0, 4) : years.length === 1 ? MONTHS[Number(k.slice(5)) - 1][0] : ""}</span>)}</div>
          </div>
        </div>
      )}
    </Shell>
  );
}
