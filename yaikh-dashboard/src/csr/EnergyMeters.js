// CSR · Energy › Meters — the 30 sub-meters by area on a day: kWh per phase, total, phase imbalance; the
// phase gauge and the hourly chart for the whole site (no meter picked) or for one meter (click a row);
// the meters add up to the Energy screen's day. Data: csr view energy-meters.
// "Device list" (first tab, Gamini 2026-12-23): the total with the site's hourly A / B / C / total, then one row
// per meter with its picture, id and own hourly chart, and the two Excel exports.
import React, { useState } from "react";
import { Download } from "lucide-react";
import { useView, useDeviceParam, num, pct, Chip, Panel, Select, Table, Tabs, Screen } from "./csr";
import { LineChart, Legend, Gauge } from "./charts";
import { PIC, Pic, Wall, AreaChart, Dots, LazySeries, getSeries, phaseSeries, saveExcel } from "./aiot";

const Devices = ({ d, loading, error, reload, date }) => {
  const rows = d.rows || [];
  const [busy, setBusy] = useState("");
  const site = phaseSeries(d.series);
  const total = rows.reduce((t, r) => t + (Number(r.kwh_total) || 0), 0);
  const day = d.date || "";
  const body = (m) => ({ view: "energy-meters", date: date || undefined, meter: m, interval: "1h" });
  const all = () => saveExcel(`meters-${day}`, [["Meters", [...rows.map((r) => ({ Date: day, Meter: r.meter, Area: r.area, Building: r.factory, "Switch board": r.board, "Phase A kWh": r.phase_a_kwh, "Phase B kWh": r.phase_b_kwh, "Phase C kWh": r.phase_c_kwh, "Total kWh": r.kwh_total, "Imbalance %": r.imbalance_pct })), { Date: day, Meter: "All meters", "Total kWh": total }]]]);
  const hourly = async () => {
    try {
      let n = 0; setBusy(`0 / ${rows.length}`);
      const got = await Promise.all(rows.map((r) => getSeries(body(r.meter)).then((x) => { n += 1; setBusy(`${n} / ${rows.length}`); return x; })));
      await saveExcel(`meters-hourly-${day}`, [["Hourly", rows.flatMap((r, i) => ((got[i].series || {}).t || []).map((h, k) => { const s = got[i].series; return { Date: day, Hour: h, Meter: r.meter, Area: r.area, Building: r.factory, "Phase A kWh": s.a[k], "Phase B kWh": s.b[k], "Phase C kWh": s.c[k], "Total kWh": s.total[k] }; }))]]);
      setBusy("");
    } catch (e) { setBusy("failed"); }
  };
  const btn = "inline-flex items-center gap-1.5 rounded-lg border border-orange-600 px-3 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-50 disabled:opacity-50";
  const wait = busy !== "" && busy !== "failed";
  if (!rows.length) return <Wall><div className="p-3 text-sm text-slate-500">{error ? <>{error} <button onClick={reload} className="rounded border border-slate-300 px-2 py-0.5 text-xs font-bold">Retry</button></> : loading ? "Loading…" : "No devices match."}</div></Wall>;
  return (
    <Wall>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[15px] font-black">Meter device list</span>
        <span className="flex flex-wrap items-center gap-2">
          {busy === "failed" && <span className="text-xs text-rose-600">The export did not finish. Try again.</span>}
          {wait && <span className="text-xs text-slate-500"><span>Reading meters</span> <span>{busy}</span></span>}
          <button onClick={all} className={btn}><span>Export all meter records</span><Download size={13} /></button>
          <button onClick={hourly} disabled={wait} className={btn}><span>Hourly export</span><Download size={13} /></button>
        </span>
      </div>
      <div className="grid items-center gap-3 border-b border-slate-200 pb-4 md:grid-cols-[12rem,minmax(0,1fr)]">
        <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-xs text-slate-500">Total devices</div><div className="text-2xl font-black tabular-nums">{rows.length}</div><div className="mt-2 text-xs text-slate-500">Total energy used</div><div className="text-xl font-black tabular-nums">{num(total)} kWh</div><div className="text-[11px] text-slate-500">{day}</div></div>
        {site.length ? <div className="min-w-0"><AreaChart t={d.series.t} series={site} unit="kWh" height={200} /><Dots series={site} /></div> : <div className="p-3 text-sm text-slate-400">{loading ? "Loading…" : "No data"}</div>}
      </div>
      {rows.map((r, i) => (
        <div key={r.meter} className="grid items-center gap-3 border-b border-slate-200 py-3 last:border-0 md:grid-cols-[12rem,minmax(0,1fr)]">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 p-3 text-center"><Pic src={PIC.meter} className="h-20" /><div className="mt-1.5 text-[13px] font-bold leading-tight">{i + 1}. <span>{r.area}</span></div><div className="text-[11px] text-slate-600"><span>Building</span> {r.factory} · {r.board}</div><div className="text-[11px] italic text-slate-500">{r.meter}</div><div className="mt-1 text-sm font-black tabular-nums">{num(r.kwh_total)} kWh</div></div>
          <LazySeries body={body(r.meter)} minHeight={190}>{(x) => { const s = phaseSeries(x.series); return <><AreaChart t={(x.series || {}).t} series={s} unit="kWh" /><Dots series={s} /></>; }}</LazySeries>
        </div>
      ))}
    </Wall>
  );
};

const EnergyMeters = ({ onBack }) => {
  const asked = useDeviceParam();
  const [tab, setTab] = useState(asked ? "phases" : "devices");
  const [f, setF] = useState({ date: "", factory: "", meter: asked, interval: "1h" });
  const { d, error, loading, reload } = useView({ view: "energy-meters", date: f.date || undefined, factory: f.factory || undefined, meter: f.meter || undefined, interval: f.interval });
  const rows = d.rows || [];
  const s = d.series || {};
  const sel = f.meter ? rows.find((r) => r.meter === f.meter) : null;
  const a = sel ? sel.phase_a_kwh : (d.summary || []).find((x) => x.label === "Phase A kWh")?.value, b = sel ? sel.phase_b_kwh : (d.summary || []).find((x) => x.label === "Phase B kWh")?.value, c = sel ? sel.phase_c_kwh : (d.summary || []).find((x) => x.label === "Phase C kWh")?.value;
  const tot = (Number(a) || 0) + (Number(b) || 0) + (Number(c) || 0);
  const imb = sel ? sel.imbalance_pct : tot ? ((Math.max(a, b, c) - Math.min(a, b, c)) / (tot / 3)) * 100 : 0;
  const series = [["a", "Phase A", "#38bdf8"], ["b", "Phase B", "#fbbf24"], ["c", "Phase C", "#34d399"], ["total", "Total", "#f8fafc"]].filter(([k]) => Array.isArray(s[k])).map(([k, label, color]) => ({ k, label, color, v: s[k] }));
  return (
    <Screen onBack={onBack} heading="Energy meters" sub={d.subtitle} summary={d.summary} loading={loading} error={error} onReload={reload}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Tabs tabs={[["devices", "Device list"], ["phases", "Phases and table"]]} value={tab} onChange={(k) => { setTab(k); if (k === "devices") setF({ ...f, meter: "", interval: "1h" }); }} />
        <label className="inline-flex items-center gap-1 text-xs text-slate-400">Date <input type="date" value={f.date || d.date || ""} onChange={(e) => setF({ ...f, date: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-md px-1.5 py-1 text-xs text-white" /></label>
        <Select label="Factory" value={f.factory} onChange={(v) => setF({ ...f, factory: v, meter: "" })} options={(d.filters || {}).factory} />
        {tab === "phases" && <><Select label="Meter" value={f.meter} onChange={(v) => setF({ ...f, meter: v })} options={(d.filters || {}).meter} all="all meters (site total)" />
        <div className="inline-flex rounded-lg border border-slate-700 overflow-hidden text-xs">{((d.filters || {}).interval || ["15m", "30m", "1h", "day"]).map((k) => <button key={k} onClick={() => setF({ ...f, interval: k })} className={`px-2.5 py-1 font-bold ${f.interval === k ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>{k}</button>)}</div></>}
        {d.tie && <Chip tone={d.tie.match ? "green" : "red"}>{d.tie.match ? "ties" : "does not tie"} to the Energy screen · {num(d.tie.energy_view_kwh)} kWh</Chip>}
        {d.basis && <Chip tone={d.basis === "metered" ? "green" : "grey"}>{d.basis}</Chip>}
      </div>
      {tab === "devices" ? <Devices d={d} loading={loading} error={error} reload={reload} date={f.date} /> : <>
      <div className="csr-cols grid gap-3 lg:grid-cols-[14rem,1fr] items-start mb-3">
        <Panel title={sel ? `Phases — ${sel.meter}` : "Phases — all meters"} info="The gauge shows the day's kWh split across the three phases; the figure is the phase imbalance (max − min over the mean).">
          <div className="flex flex-col items-center">
            <Gauge value={tot ? Math.min(imb, 30) : 0} max={30} label={`${num(imb, 1)}%`} sub="phase imbalance" tone={imb > 15 ? "#f43f5e" : imb > 8 ? "#fbbf24" : "#34d399"} />
            <div className="mt-1 grid grid-cols-3 gap-2 text-center text-xs">{[["A", a, "#38bdf8"], ["B", b, "#fbbf24"], ["C", c, "#34d399"]].map(([k, v, col]) => <div key={k}><div className="text-[10px] text-slate-500">Phase {k}</div><div className="font-black tabular-nums" style={{ color: col }}>{num(v)}</div><div className="text-[10px] text-slate-500">{tot ? pct((Number(v) / tot) * 100) : "—"}</div></div>)}</div>
            <div className="mt-1 text-xs text-slate-400">{num(tot)} kWh on the day</div>
          </div>
        </Panel>
        <Panel className="csr-first" title={`${sel ? sel.meter + " · " + sel.area : "All meters (site total)"} — kWh every ${d.interval || f.interval}`} right={<Legend series={series} />}>
          {series.length ? <LineChart t={s.t} series={series} unit="kWh" /> : <div className="text-sm text-slate-500 p-2">{loading ? "Loading…" : "no series for this selection"}</div>}
        </Panel>
      </div>
      <div className="text-xs text-slate-500 mb-1">{rows.length} meters · click a meter for its own phases and series</div>
      <Table columns={d.columns} rows={rows} max={520} loading={loading} error={error} onRetry={reload} onRow={(r) => setF({ ...f, meter: f.meter === r.meter ? "" : r.meter })} labels={{ phase_a_kwh: "Phase A kWh", phase_b_kwh: "Phase B kWh", phase_c_kwh: "Phase C kWh", kwh_total: "Total kWh", imbalance_pct: "Imbalance %" }} widths={{ area: "16rem" }} render={{
        meter: (v) => <span className={`font-bold ${v === f.meter ? "text-sky-300" : "text-white"}`}>{v}</span>,
        imbalance_pct: (v) => <span className={`tabular-nums font-bold ${v > 15 ? "text-rose-300" : v > 8 ? "text-amber-300" : "text-emerald-300"}`}>{pct(v)}</span>,
        kwh_total: (v) => <span className="tabular-nums font-bold text-white">{num(v)}</span>,
      }} />
      </>}
    </Screen>
  );
};

export default EnergyMeters;
