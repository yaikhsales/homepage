// CSR · Waste › Waste — waste generated each day by main category (Direct Production Waste / General
// Waste) and type, the day trend (last 7 vs previous 7 days), the totals by type (bars and pie), the kg per day and
// the day rows. The filters and a click on a card, bar or slice work on all of them.
// Data: csr view waste-daily.
import React, { useMemo, useState } from "react";
import { useView, num, Chip, Select, Table, Screen } from "./csr";
import { PIC, Wall, Grid, Badge, DeviceCard } from "./aiot";
import { WasteBars, WastePie, WasteDays } from "./wasteCharts";

const PHOTO = (process.env.PUBLIC_URL || "") + "/IMG/aiot/waste-recording.webp";
const isDirect = (v) => /direct/i.test(v);

const WasteDaily = ({ onBack }) => {
  const [f, setF] = useState({ from: "", to: "", main: "", sub: "" });
  const { d, error, loading, reload } = useView({ view: "waste-daily", from: f.from || undefined, to: f.to || undefined });
  const rows = (d.rows || []).filter((r) => (!f.main || r.main_category === f.main) && (!f.sub || r.sub_category === f.sub));
  const tr = d.trend || {};
  const byType = (d.tables || []).find((t) => t.key === "by_type");
  const pick = (name) => setF((x) => ({ ...x, sub: x.sub === name ? "" : name }));
  const none = loading ? "Loading…" : "No rows match.";
  const types = ((byType && byType.rows) || []).filter((r) => !f.main || r.main_category === f.main).map((r) => ({ name: r.sub_category, kg: Number(r.kg) || 0, direct: isDirect(r.main_category) })).sort((a, b) => b.kg - a.kg);
  // kg per day from the day rows, so the columns follow the filters too
  const days = useMemo(() => {
    const by = new Map(((d.trend || {}).t || []).map((t) => [t, { date: t, direct: 0, general: 0 }]));
    (d.rows || []).forEach((r) => { const x = by.get(r.date); if (x && (!f.main || r.main_category === f.main) && (!f.sub || r.sub_category === f.sub)) x[isDirect(r.main_category) ? "direct" : "general"] += Number(r.kg) || 0; });
    return [...by.values()];
  }, [d, f.main, f.sub]);
  return (
    <Screen onBack={onBack} heading="Waste by day" sub={d.subtitle} summary={d.summary} loading={loading} error={error} onReload={reload}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <label className="inline-flex items-center gap-1 text-xs text-slate-400">From <input type="date" value={f.from || d.from || ""} onChange={(e) => setF({ ...f, from: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-md px-1.5 py-1 text-xs text-white" /></label>
        <label className="inline-flex items-center gap-1 text-xs text-slate-400">To <input type="date" value={f.to || d.to || ""} onChange={(e) => setF({ ...f, to: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-md px-1.5 py-1 text-xs text-white" /></label>
        <Select label="Main category" value={f.main} onChange={(v) => setF({ ...f, main: v })} options={(d.filters || {}).main_category} />
        <Select label="Type" value={f.sub} onChange={(v) => setF({ ...f, sub: v })} options={(d.filters || {}).sub_category} />
        {tr.direction && <Chip tone={tr.direction === "up" ? "red" : tr.direction === "down" ? "green" : "grey"}>trend {tr.direction} · last 7 days {num(tr.last7_avg_kg)} kg/day vs {num(tr.prev7_avg_kg)} before</Chip>}
      </div>
      {byType && <Wall className="mb-3"><div className="flex flex-col gap-3 xl:flex-row"><div className="min-w-0 flex-1"><Grid>{byType.rows.map((r) => <DeviceCard key={r.sub_category} pic={PIC.waste} name={r.sub_category} on={f.sub === r.sub_category} onClick={() => pick(r.sub_category)} badge={<Badge tone={isDirect(r.main_category) ? "sky" : "amber"}>{isDirect(r.main_category) ? "Direct" : "General"}</Badge>} figs={[["Total", `${num(r.kg)} kg`]]} />)}</Grid></div>
        <figure className="relative h-72 shrink-0 overflow-hidden rounded-xl border border-slate-200 xl:h-auto xl:min-h-[230px] xl:w-[300px]"><img src={PHOTO} alt="Worker recording a cage of cutting waste on a tablet" loading="lazy" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 50%" }} /><figcaption className="absolute inset-x-0 bottom-0 bg-slate-900/75 px-3 py-1.5 text-[12px] font-semibold text-white">Waste is recorded on a tablet, cage by cage</figcaption></figure></div></Wall>}
      {(byType || Array.isArray(tr.t)) && <div className="mb-3 space-y-3">
        <div className="csr-cols grid gap-3 lg:grid-cols-[1fr,26rem]">
          <WasteBars rows={types} from={d.from} to={d.to} picked={f.sub} onPick={pick} empty={none} />
          <WastePie rows={types} picked={f.sub} onPick={pick} empty={none} />
        </div>
        <WasteDays days={days} tracked={`${num(d.days_tracked)} days tracked`} empty={none} />
      </div>}
      <div className="text-xs text-slate-500 mb-1">{rows.length} day rows</div>
      <Table columns={d.columns} rows={rows} max={480} loading={loading} error={error} onRetry={reload} empty="No rows match." widths={{ treatment: "20rem" }} render={{
        main_category: (v) => <Chip tone={isDirect(v) ? "sky" : "amber"}>{v}</Chip>,
        kg: (v) => <span className="tabular-nums font-bold text-white">{num(v)}</span>,
      }} />
    </Screen>
  );
};

export default WasteDaily;
