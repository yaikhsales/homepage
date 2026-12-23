// CSR · Air — the device wall behind the Air tiles: an air-quality detector AQ-… and a temperature / humidity
// sensor TH-… per zone, each a card with its picture, area, id and Online / Disconnected badge (disconnected =
// grey), readings over their limit in red. Click a card for its readings and hourly charts. The TH sensor only
// measures temperature and humidity, so its window adds CO₂ and PM2.5 from the detector of the same zone (the
// same number, AQ-…), named on the chart. Data: csr views air-sensors and air-series.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useView, useDeviceParam, num, Chip, Select, Screen } from "./csr";
import { PIC, Wall, Grid, Badge, DeviceCard, Modal, LazySeries, AreaChart, place } from "./aiot";

export const METRICS = ["co2", "pm25", "pm10", "ch2o", "tvoc", "temp", "rh"];
export const fmt = (k, v) => (v === null || v === undefined ? "—" : k === "ch2o" || k === "tvoc" ? Number(v).toFixed(k === "ch2o" ? 3 : 2) : k === "temp" ? Number(v).toFixed(1) : num(v));
export const overSet = (over) => new Set(String(over || "").split(/[,;]\s*/).filter(Boolean).map((s) => s.toLowerCase()));
const isOver = (lim, k, v, over) => (lim && lim[k] && typeof v === "number" && v > lim[k].limit) || overSet(over).has(String((lim && lim[k] && lim[k].name) || k).toLowerCase());

const COLOR = { co2: "#4f46e5", pm25: "#db2777", pm10: "#b45309", ch2o: "#7c3aed", tvoc: "#0f766e", temp: "#ea580c", rh: "#0284c7" };
const State = ({ r }) => (r.status === "online" ? <Badge tone="green">Online</Badge> : <Badge tone="grey">Disconnected</Badge>);

// today's series runs to midnight in the view: hours after the device was last seen have no reading yet
const seenOnly = (x, dev, k) => { const s = x.series || {}, [day, at] = String(dev.last_seen || "").split(" "); return (s[k] || []).map((v, i) => (day === x.date && at && String(s.t[i]) > at ? null : v)); };

const Readings = ({ r, pair, lim, onClose, onDay }) => {
  const [name, where] = place(r.zone);
  const parts = r.kind === "th" ? [[r, ["temp", "rh"]], ...(pair ? [[pair, ["co2", "pm25"]]] : [])] : [[r, METRICS]];
  return (
    <Modal title={<><span>{name}</span> <span className="text-sm font-bold text-slate-500">{where}</span></>} sub={<><span>{r.device}</span> · <span>Last seen</span> <span>{r.last_seen}</span></>} onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><State r={r} /><button onClick={onDay} className="ml-auto rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100">Open the full day</button></div>
      {parts.map(([dev, keys]) => (
        <LazySeries key={dev.device} body={{ view: "air-series", device: dev.device, interval: "1h" }} minHeight={180}>{(x) => (
          <div className="mb-3 grid gap-3 md:grid-cols-2">{keys.map((k) => { const l = lim[k] || {}; const red = isOver(lim, k, dev[k], dev.over); return (
            <div key={k} className="min-w-0 rounded-xl border border-slate-200 p-2.5">
              <div className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-bold">{l.name || k}</span><b className={`text-lg tabular-nums ${red ? "text-rose-600" : ""}`}>{fmt(k, dev[k])} <span className="text-xs font-normal text-slate-500">{l.unit}</span></b></div>
              <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-[11px] text-slate-500"><span>{dev.device}{dev.status !== "online" && <> · <span>Disconnected</span></>}</span>{l.limit !== undefined && <span><span>Limit</span> {l.limit} {l.unit}</span>}</div>
              <AreaChart t={(x.series || {}).t} series={[{ k, label: l.name || k, color: COLOR[k], v: seenOnly(x, dev, k) }]} unit={l.unit} limit={l.limit} zero={false} height={130} dd={k === "ch2o" ? 3 : k === "tvoc" ? 2 : 1} />
            </div>); })}</div>
        )}</LazySeries>
      ))}
      {r.kind === "th" && pair && <div className="text-[12px] text-slate-500">This sensor measures temperature and humidity. CO₂ and PM2.5 come from the air quality detector in the same area.</div>}
    </Modal>
  );
};

const AirSensors = ({ onBack, kind }) => {
  const navigate = useNavigate();
  const [f, setF] = useState({ factory: "", kind: kind || "", status: "" });
  const [open, setOpen] = useState(useDeviceParam());
  const { d, error, loading, reload } = useView({ view: "air-sensors", factory: f.factory || undefined, kind: f.kind || undefined, status: f.status || undefined });
  const aqd = useView({ view: "air-sensors", kind: "aqd" });
  const lim = d.limits || {};
  const rows = d.rows || [];
  const sel = rows.find((r) => r.device === open);
  const off = rows.filter((r) => r.status !== "online").length;
  // the view's own figures count both kinds of device; this page counts the sensors it lists
  const figures = kind === "th" ? (rows.length ? [{ label: "Total devices", value: rows.length }, { label: "Online", value: rows.length - off }, { label: "Disconnected", value: off }, { label: "Over a limit", value: rows.filter((r) => ["temp", "rh"].some((k) => isOver(lim, k, r[k], r.over))).length }] : []) : d.summary;
  const shown = METRICS.filter((k) => lim[k] && (kind !== "th" || k === "temp" || k === "rh"));
  return (
    <Screen onBack={onBack} heading={kind === "th" ? "Temperature and humidity device list" : "Air sensors"} sub={d.subtitle} summary={figures} loading={loading} error={error} onReload={reload}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select label="Factory" value={f.factory} onChange={(v) => setF({ ...f, factory: v })} options={(d.filters || {}).factory} />
        {!kind && <Select label="Kind" value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={(d.filters || {}).kind} />}
        <Select label="Status" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={(d.filters || {}).status} />
        <span className="flex flex-wrap gap-1.5 ml-auto">{shown.map((k) => <Chip key={k} tone="grey">{lim[k].name} ≤ {lim[k].limit} {lim[k].unit}</Chip>)}</span>
      </div>
      <Wall>
        {rows.length ? <Grid min={kind === "th" ? 210 : 240}>{rows.map((r) => {
          const [name, where] = place(r.zone);
          const keys = r.kind === "aqd" ? METRICS : ["temp", "rh"];
          const red = keys.filter((k) => isOver(lim, k, r[k], r.over));
          return <DeviceCard key={r.device} pic={PIC.monitor} name={name} place={where} id={r.device} off={r.status !== "online"} alert={red.length > 0} badge={<State r={r} />} onClick={() => setOpen(r.device)} figs={keys.map((k) => [(lim[k] && lim[k].name) || k, `${fmt(k, r[k])}${k === "temp" ? " °C" : k === "rh" ? " %" : ""}`, red.includes(k)])} />;
        })}</Grid> : <div className="p-3 text-sm text-slate-500">{error || (loading ? "Loading…" : "No devices match.")}</div>}
      </Wall>
      <div className="mt-2 text-xs text-slate-500">Red is a reading over its limit. A grey card is disconnected and shows its last reading. Click a card for its charts.</div>
      {sel && <Readings r={sel} pair={(aqd.d.rows || []).find((x) => x.device === sel.device.replace(/^TH-/, "AQ-") && x.zone === sel.zone)} lim={(aqd.d.limits && { ...aqd.d.limits, ...lim }) || lim} onClose={() => setOpen("")} onDay={() => navigate("/dashboard/air/series/" + encodeURIComponent(sel.device))} />}
    </Screen>
  );
};

export default AirSensors;
