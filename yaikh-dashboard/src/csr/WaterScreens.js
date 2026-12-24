// CSR · AiOT › Water — three screens (Gamini 2026-12-23): Water (what Water In and Water by area hold: intake by
// source, use by area, day and month m³; plus tank levels, unusual use and leak alert), Wastewater (what Water Out
// holds: discharge against the simulated permit; plus the plant step by step with its sensors, reuse, sludge, lab
// records) and Water quality sensors (device wall, the last 7 days of readings with their limit line, calibration). The three older
// screens stay on their own routes. Rules, limits and sources: waterFacts.js.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowDown, AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react";
import { useView, useDeviceParam, num, pct, Chip, Panel, Table, Screen } from "./csr";
import { PIC, Pic, Wall, Grid, Badge, DeviceCard, Modal, AreaChart, Dots, LazySeries, getSeries, PhotoCredits } from "./aiot";
import { probesOf, readingOf, samplesOf, balanceOf, sludgeOf, unusual, STEPS, LAB, PARAMS, SOURCES, KH, ZDHC, WHO_CL, LEAK_PCT, limitText, outside, show } from "./waterFacts";
import LabCompare from "./LabCompare";

const COLOR = { ph: "#7c3aed", temp: "#ea580c", cond: "#0f766e", turb: "#b45309", cl: "#0284c7", do: "#0d9488" };
const STATUS = { green: ["green", "Good"], amber: ["amber", "Check"], red: ["red", "Over limit"], grey: ["grey", "Disconnected"] };
const Waiting = ({ v }) => <div className="p-3 text-sm text-slate-500">{v.error || (v.loading ? "Loading…" : "No data")}</div>;
const Head = ({ children }) => <div className="mb-2 text-[15px] font-black">{children}</div>;
const Links = ({ items }) => { const navigate = useNavigate(); return <div className="mt-3 flex flex-wrap gap-2 text-xs">{items.map(([l, p]) => <button key={p} onClick={() => navigate(p)} className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1.5 font-bold text-slate-200 hover:bg-slate-700">{l}</button>)}</div>; };
const Sources = ({ keys }) => <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400"><span>Limits from</span>{keys.map((k) => <a key={k} href={SOURCES[k].url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-300 hover:underline"><span>{SOURCES[k].name}</span><ExternalLink size={11} /></a>)}</div>;

const MeterCard = ({ r, onClick }) => <DeviceCard pic={PIC.water} name={r.name} id={r.meter} onClick={onClick} figs={[["m³ a day", num(r.m3_day, 1)]]} />;
const MeterWindow = ({ r, date, onClose }) => (
  <Modal title={r.name} sub={<><span>{r.meter}</span> · <span>{date}</span> · <b>{num(r.m3_day, 1)} m³</b></>} onClose={onClose}>
    <LazySeries body={{ view: "water-meters", meter: r.meter }} minHeight={210}>{(x) => { const s = [{ k: "m3", label: "m³ per hour", color: "#0284c7", v: (x.series || {}).m3 }]; return <><AreaChart t={(x.series || {}).t} series={s} unit="m³" height={200} dd={2} /><Dots series={s} /></>; }}</LazySeries>
  </Modal>
);

const SensorCard = ({ s, onClick }) => (
  <DeviceCard pic={PIC.probe} name={s.name} id={s.id} off={!s.online} alert={s.status === "red"} onClick={onClick}
    badge={<span className="flex flex-wrap justify-center gap-1.5">{s.online && <Badge tone="green">Online</Badge>}<Badge tone={STATUS[s.status][0]}>{STATUS[s.status][1]}</Badge></span>}
    figs={Object.keys(s.latest).map((k) => [PARAMS[k][0], `${show(k, s.latest[k])} ${PARAMS[k][1]}`.trim(), s.flags[k] === "red"])} />
);
// the last 7 days of one probe, one reading a day, straight from the same view
const useWeek = (s) => {
  const [rows, setRows] = useState(null);
  const { id, day } = s;
  useEffect(() => {
    let live = true;
    const days = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${day}T00:00:00Z`) - (6 - i) * 864e5).toISOString().slice(0, 10));
    Promise.all(days.map((date) => getSeries({ view: "water-quality", date }).then((d) => (d.date === date ? (d.rows || []).find((r) => r.probe === id) : null), () => null))).then((r) => live && setRows({ t: days.map((d) => d.slice(5)), r }));
    return () => { live = false; };
  }, [id, day]);
  return rows;
};
const SensorWindow = ({ s, onClose }) => {
  const week = useWeek(s);
  return (
    <Modal title={s.name} sub={<><span>{s.id}</span> · <span>Reading of</span> <span>{s.day}</span></>} onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-600">
        <Badge tone={STATUS[s.status][0]}>{STATUS[s.status][1]}</Badge>
        <span><span>Last calibration</span> <b>{s.calLast}</b></span><span className={s.calLate ? "font-bold text-rose-600" : s.calSoon ? "font-bold text-amber-700" : ""}><span>{s.calLate ? "Calibration overdue since" : "Next calibration"}</span> <b>{s.calDue}</b></span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">{Object.keys(s.latest).map((k) => { const l = s.limits[k]; return (
        <div key={k} className="min-w-0 rounded-xl border border-slate-200 p-2.5">
          <div className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-bold">{PARAMS[k][0]}</span><b className={`text-lg tabular-nums ${s.flags[k] === "red" ? "text-rose-600" : ""}`}>{show(k, s.latest[k])} <span className="text-xs font-normal text-slate-500">{PARAMS[k][1]}</span></b></div>
          <div className="mb-1 text-[11px] text-slate-500"><span>Limit</span> {l && <><b>{limitText(l.range, l.strict)} {PARAMS[k][1]}</b> · </>}<span>{SOURCES[l ? l.src : "factory"].short}</span>{k === "cl" && <> · <span>{SOURCES.who.short}</span> <b>{WHO_CL} mg/L</b></>}</div>
          {week ? <AreaChart t={week.t} series={[{ k, label: PARAMS[k][0], color: COLOR[k], v: week.r.map((r) => readingOf(r, k)) }]} unit={PARAMS[k][1]} limit={l ? l.range[1] : undefined} zero={false} height={130} dd={PARAMS[k][2]} /> : <div className="p-3 text-xs text-slate-400">Loading…</div>}
        </div>); })}</div>
    </Modal>
  );
};

/* ───────────── Water ───────────── */
export const WaterHome = ({ onBack }) => {
  const [open, setOpen] = useState(useDeviceParam());
  const m = useView({ view: "water-meters" }), w = useView({ view: "water" }), k = useView({ view: "water-tanks" });
  const rows = m.d.rows || [], days = [...(w.d.rows || [])].reverse(), rec = m.d.reconciliation || {};
  const month = ((w.d.summary || []).find((x) => /Intake to date/.test(x.label)) || {}).value;
  const u = unusual(w.d), bad = u && (u.high.length > 0 || u.leak);
  const lines = [["well", "Deep well", "#0284c7"], ["municipal", "Municipal supply", "#0d9488"], ["intake", "Total", "#db2777"]].map(([k, label, color]) => ({ k, label, color, v: days.map((r) => Number(r[k])) }));
  const sel = rows.find((r) => r.meter === open);
  const cards = (f) => (rows.length ? <Grid>{rows.filter(f).map((r) => <MeterCard key={r.meter} r={r} onClick={() => setOpen(r.meter)} />)}</Grid> : <Waiting v={m} />);
  return (
    <Screen onBack={onBack} heading="Water" loading={m.loading || w.loading} error={m.error || w.error || k.error} onReload={() => { m.reload(); w.reload(); k.reload(); }} summary={rows.length ? [{ label: "Intake m³ (in)", value: rec.in_m3 }, { label: "Metered use m³ (out)", value: rec.out_m3 }, { label: "Losses m³", value: rec.loss_m3 }, { label: "Intake this month m³", value: month }] : []}>
      {u && <div className={`mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-sm ${bad ? "border-amber-500/50 bg-amber-500/10 text-amber-100" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"}`}>
        {bad ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
        {u.high.length ? <><b>Unusual use</b>{u.high.map((x) => <span key={x.k}><span>{x.name}</span> <b>{num(x.use, 1)} m³</b> (+{Math.round(x.pct)}%)</span>)}</> : <b>No unusual use</b>}
        <b>{u.leak ? "Possible leak" : "No leak sign"}</b><span><span>Water losses</span> {pct(u.loss)}</span><span>{u.date}</span>
        <span className="w-full text-xs opacity-80">{`Alerts: an area 25% above its own average, or losses above ${LEAK_PCT}% of intake. Both are set by the factory.`}</span></div>}
      <Wall className="mb-3">
        <div className="grid items-center gap-3 md:grid-cols-[12rem,minmax(0,1fr)]">
          <div className="rounded-xl border border-slate-200 p-3 text-center"><Pic src={PIC.tap} className="mx-auto h-16" /><div className="mt-1 text-xs text-slate-500">Intake</div><div className="text-2xl font-black tabular-nums">{num(rec.in_m3, 1)} m³</div><div className="text-[11px] text-slate-500">{m.d.date}</div><div className="mt-1 text-xs text-slate-500">This month</div><div className="text-lg font-black tabular-nums">{num(month)} m³</div></div>
          {days.length ? <div className="min-w-0"><AreaChart t={days.map((r) => String(r.date).slice(0, 6))} series={lines} unit="m³" height={200} /><Dots series={lines} /></div> : <Waiting v={w} />}
        </div>
      </Wall>
      <Wall className="mb-3"><Head>Intake by source</Head>{cards((r) => r.direction === "in")}<div className="h-4" /><Head>Use by area</Head>{cards((r) => r.direction === "out" && r.category !== "discharge")}</Wall>
      <Wall><Head>Tank levels</Head>{(k.d.rows || []).length ? <Grid>{k.d.rows.map((r) => <DeviceCard key={r.tank} on={r.tank === open} pic={PIC.tank} name={r.name} id={r.tank} alert={r.status !== "normal"} badge={<span className="block h-2 w-28 overflow-hidden rounded-full bg-slate-200"><span className="block h-full bg-sky-500" style={{ width: `${r.level_pct}%` }} /></span>} figs={[["Water level", `${num(r.level_pct)}%`], ["Volume", `${num(r.volume_m3)} / ${num(r.capacity_m3)} m³`]]} />)}</Grid> : <Waiting v={k} />}</Wall>
      <Links items={[["Water In", "/dashboard/water/in"], ["Water by area", "/dashboard/esg/water-areas"]]} />
      {sel && <MeterWindow r={sel} date={m.d.date} onClose={() => setOpen("")} />}
      <PhotoCredits />
    </Screen>
  );
};

/* ───────────── Wastewater ───────────── */
const Verdict = ({ src, over, names }) => <Chip tone={over.length ? (src === "kh" ? "red" : "amber") : "green"}><span>{src === "kh" ? (over.length ? "Over the legal limit" : "Within the legal limit") : over.length ? "Above ZDHC Foundational" : "Meets ZDHC Foundational"}</span>{names && over.length > 0 && <span> ({over.map((k) => PARAMS[k][0]).join(", ")})</span>}</Chip>;
const Box = ({ label, value, note, tone }) => <div className="rounded-xl border border-slate-200 p-3 text-center"><div className="text-xs text-slate-500">{label}</div><div className={`text-xl font-black tabular-nums ${tone || ""}`}>{value}</div>{note && <div className="text-[11px] text-slate-500">{note}</div>}</div>;
export const Wastewater = ({ onBack }) => {
  const [open, setOpen] = useState(useDeviceParam());
  const m = useView({ view: "water-meters" }), w = useView({ view: "water" }), g = useView({ view: "waste-daily" }), q = useView({ view: "water-quality" });
  const lab = samplesOf(w.d), b = balanceOf(m.d), sl = sludgeOf(g.d), last = lab[0], rec = m.d.reconciliation || {};
  const list = probesOf(q.d);
  const sel = list.find((s) => s.id === open), outlet = (m.d.rows || []).find((r) => r.category === "discharge");
  return (
    <Screen onBack={onBack} heading="Wastewater" loading={m.loading || w.loading} error={m.error || w.error || q.error} onReload={() => { m.reload(); w.reload(); g.reload(); q.reload(); }} summary={b ? [{ label: "Metered use m³ (out)", value: rec.out_m3 }, { label: "Discharge m³", value: b.discharge }, { label: "Discharge permit m³/day (simulated)", value: b.permit }] : []}>
      {last && <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-200"><b>Last lab sample</b><span>{last.sample} · {last.date}</span><Verdict src="kh" over={last.kh} names /><Verdict src="zdhc" over={last.zdhc} names /></div>}
      <Wall className="mb-3">
        {b ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Box label="Drained to the plant" value={`${num(b.drained, 1)} m³`} note={b.date} /><Box label="Discharge" value={`${num(b.discharge, 1)} m³`} note={b.date} />
          <Box label="Reused, sludge and losses" value={`${num(b.rest, 1)} m³`} note={pct(b.share)} /><Box label="Sludge this month" value={sl ? `${num(sl.total)} kg` : "—"} note={sl ? `${sl.last.date} · ${num(sl.last.kg)} kg` : undefined} />
          <Box label="Permit used" value={pct(b.permitUsed)} note={<><span>{num(b.permit)} m³</span> · <span>Simulated figure</span></>} /></div> : <Waiting v={m} />}
        {b && <p className="mt-2 text-[12px] text-slate-500">Drained is the sum of the toilet, canteen, cleaning and lab meters. Drained minus discharge is what was reused, left as sludge or lost. No meter measures the reused part on its own yet.</p>}
      </Wall>
      <Wall className="mb-3">
        <div className="mb-3 flex items-center gap-3"><Pic src={PIC.plant} className="h-12" /><span className="text-[15px] font-black">Treatment steps</span></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">{STEPS.map(([k, name, text], i) => { const ss = list.filter((s) => s.step === k); return (
          <div key={k} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2"><span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-black text-white">{i + 1}</span><b className="text-[14px]">{name}</b>{i < 4 && <><ArrowRight size={16} className="ml-auto hidden text-sky-600 md:block" /><ArrowDown size={16} className="ml-auto text-sky-600 md:hidden" /></>}</div>
            <p className="mb-2 mt-1 text-[12px] leading-snug text-slate-600">{text}</p>
            <div className="grid gap-2">{ss.map((s) => <SensorCard key={s.id} s={s} onClick={() => setOpen(s.id)} />)}{k === "discharge" && outlet && <MeterCard r={outlet} onClick={() => setOpen(outlet.meter)} />}{!ss.length && (q.loading && !list.length ? <span className="text-xs text-slate-500">Loading…</span> : <div className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500"><div>No sensor on this step</div>{k === "collect" && b && <div className="mt-1 text-slate-800"><span>Drained to the plant</span> <b>{num(b.drained, 1)} m³</b></div>}{k === "settle" && sl && <div className="mt-1 text-slate-800"><span>Sludge this month</span> <b>{num(sl.total)} kg</b></div>}</div>)}</div>
          </div>); })}</div>
      </Wall>
      <LabCompare samples={lab} />
      <Panel title="Lab test records">
        <Table columns={[["sample", "Lab sample"], ["date", "Date"], ...LAB.map((k) => [k, <span key={k}><span>{PARAMS[k][0]}</span> {PARAMS[k][1]}</span>]), ["kh", SOURCES.kh.short], ["zdhc", SOURCES.zdhc.short]]} rows={lab} max={420} loading={w.loading} error={w.error} onRetry={w.reload} render={{
          sample: (v) => <b className="text-white">{v}</b>,
          ...Object.fromEntries(LAB.map((k) => [k, (v) => <span className={`tabular-nums ${KH[k] && outside(KH[k], v, true) ? "font-bold text-rose-300" : ZDHC[k] && outside(ZDHC[k], v) ? "font-bold text-amber-300" : ""}`}>{show(k, v)}</span>])),
          kh: (v) => <Verdict src="kh" over={v} />, zdhc: (v) => <Verdict src="zdhc" over={v} />,
        }} />
        <div className="mt-2 overflow-x-auto"><table className="text-xs text-slate-300"><thead><tr className="text-left text-slate-400"><th className="pr-4 font-normal">Limit</th>{LAB.map((k) => <th key={k} className="whitespace-nowrap pr-4 font-normal"><span>{PARAMS[k][0]}</span> {PARAMS[k][1]}</th>)}</tr></thead><tbody>{[["kh", KH], ["zdhc", ZDHC]].map(([k, L]) => <tr key={k}><td className="whitespace-nowrap pr-4">{SOURCES[k].short}</td>{LAB.map((p) => <td key={p} className="whitespace-nowrap pr-4 tabular-nums">{L[p] ? limitText(L[p], k === "kh") : "—"}</td>)}</tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-slate-400">The legal limits here are for discharge to open water (category 2). This is an assumption: the factory must confirm which category its permit uses.</p>
        <p className="mt-1 text-xs text-slate-400">ZDHC is a voluntary industry guideline, not law. A sample can pass the legal limit and still be above ZDHC Foundational.</p>
        <p className="mt-1 text-xs text-slate-400">BOD₅, oil, heavy metals and ZDHC MRSL substances need a lab test.</p>
      </Panel>
      <Sources keys={["kh", "zdhc"]} />
      <Links items={[["Water Out", "/dashboard/water/out"], ["Water quality sensors", "/dashboard/water/quality"]]} />
      {sel && <SensorWindow s={sel} onClose={() => setOpen("")} />}
      {outlet && open === outlet.meter && <MeterWindow r={outlet} date={m.d.date} onClose={() => setOpen("")} />}
      <PhotoCredits />
    </Screen>
  );
};

/* ───────────── Water quality sensors ───────────── */
export const WaterQuality = ({ onBack }) => {
  const [open, setOpen] = useState(useDeviceParam()), [only, setOnly] = useState("");
  const w = useView({ view: "water-quality" });
  const list = probesOf(w.d);
  const count = (k) => list.filter((s) => s.status === k).length;
  const sel = list.find((s) => s.id === open);
  return (
    <Screen onBack={onBack} heading="Water quality sensors" loading={w.loading} error={w.error} onReload={w.reload} summary={list.length ? [{ label: "Total devices", value: list.length }, { label: "Online", value: list.filter((s) => s.online).length }, { label: "Disconnected", value: count("grey") }, { label: "Over a limit", value: count("red") }, { label: "Calibration overdue", value: list.filter((s) => s.calLate).length }] : []}>
      <div className="mb-3 flex flex-wrap gap-1.5">{[["", "All"], ...Object.entries(STATUS).map(([k, v]) => [k, v[1]])].map(([k, l]) => <button key={k} onClick={() => setOnly(k)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${only === k ? "bg-white text-slate-900" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}><span>{l}</span> <span>{k ? count(k) : list.length}</span></button>)}</div>
      <Wall>{!list.length ? <Waiting v={w} /> : only && !count(only) ? <div className="p-3 text-sm text-slate-500">No devices match.</div> : <Grid min={220}>{list.filter((s) => !only || s.status === only).map((s) => <SensorCard key={s.id} s={s} onClick={() => setOpen(s.id)} />)}</Grid>}</Wall>
      <p className="mt-2 text-xs text-slate-400">Red is over a limit. Amber is close to a limit or due for calibration. Grey is disconnected. All readings are simulated, one a day.</p>
      <Panel title="Calibration" className="mt-3"><Table columns={[["id", "Device"], ["name", "Area"], ["calLast", "Last calibration"], ["calDue", "Next calibration"], ["status", "Status"]]} rows={list} max={420} loading={w.loading} render={{
        id: (v) => <b className="text-white">{v}</b>, name: (v) => <span>{v}</span>,
        calDue: (v, s) => <span className={s.calLate ? "font-bold text-rose-300" : s.calSoon ? "font-bold text-amber-300" : ""}>{v}</span>,
        status: (v, s) => <Chip tone={s.calLate ? "red" : s.calSoon ? "amber" : "green"}>{s.calLate ? "Overdue" : s.calSoon ? "Due soon" : "In date"}</Chip>,
      }} /></Panel>
      <Sources keys={["kh", "who"]} />
      {sel && <SensorWindow s={sel} onClose={() => setOpen("")} />}
      <PhotoCredits />
    </Screen>
  );
};
