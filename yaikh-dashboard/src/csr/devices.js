/* CSR · Sustainability/ESG › AiOT — every connected device in one list (Gamini 2026-12-23: "put name AiOT in card with
 * icon"). No second set of data: the rows come from the seven views the device pages show, so the counts here are the
 * sum of those pages. Used by the AiOT card and list (DeviceList.js) and by the CSR PA ("which devices are offline?").
 * Switch boards are panels read through the energy meters, so they are not counted as devices. */
import { probesOf, show, PARAMS } from "./waterFacts";

// type → [label, picture key]
export const TYPES = {
  meter: ["Energy meter", "meter"], source: ["Power supply meter", "transformer"],
  aqd: ["Air quality detector", "monitor"], th: ["Temperature and humidity sensor", "monitor"], switch: ["Fan and pump switch", "switch"],
  water: ["Water meter", "water"], probe: ["Water quality sensor", "probe"], tank: ["Tank level sensor", "tank"],
};
export const DEVICE_VIEWS = ["energy-meters", "energy-source", "air-sensors", "air-switches", "water-meters", "water-quality", "water-tanks"];

const n = (v, dd = 0) => (typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: dd }) : "—");
const has = (v) => typeof v === "number";
const up = (s) => !/offline|disconnect/i.test(s || "");
const site = (f) => (f === "HQ" ? "Head office (shared)" : f ? `Bldg ${f}` : "");
const split = (z) => { const [a, ...b] = String(z || "").split(" — "); return b.length ? [b.join(" — "), a] : [a, ""]; };
const page = (path, id) => `/dashboard/${path}?device=${encodeURIComponent(id)}`;

/** v = { view name: its answer }. A device with a status uses it; a meter or switch is online when it sent a reading. */
export const devicesOf = (v) => {
  const rows = (k) => (v[k] || {}).rows || [], day = (k) => (v[k] || {}).date || "";
  const list = [
    ...rows("energy-meters").map((r) => ({ id: r.meter, type: "meter", name: r.area, place: site(r.factory), online: up(r.status) && has(r.kwh_total), last: [`${n(r.kwh_total)} kWh`], at: day("energy-meters"), to: page("energy/meters", r.meter) })),
    ...rows("energy-source").map((r) => ({ id: r.device, type: "source", name: r.source, place: "", online: up(r.status) && has(r.kwh_day), last: [`${n(r.kwh_day)} kWh`], at: day("energy-source"), to: page("energy/energy-source", r.device) })),
    ...rows("air-sensors").map((r) => { const [name, place] = split(r.zone); return { id: r.device, type: r.kind === "aqd" ? "aqd" : "th", name, place, online: r.status === "online", last: [...(r.kind === "aqd" ? [`CO₂ ${n(r.co2)} ppm`] : []), `${n(r.temp, 1)} °C`, `${n(r.rh)}% RH`], at: r.last_seen || "", to: page(r.kind === "aqd" ? "air/quality" : "air/temperature", r.device) }; }),
    ...rows("air-switches").map((r) => { const [name, place] = split(r.area); return { id: r.device, type: "switch", name, place, online: up(r.status) && Boolean(r.state), last: [r.kind === "pump" ? "Pump" : "Fan", r.state === "on" ? "Switched on" : "Switched off"], at: day("air-switches"), to: page("air/switch", r.device) }; }),
    ...rows("water-meters").map((r) => ({ id: r.meter, type: "water", name: r.name, place: "", online: up(r.status) && has(r.m3_day), last: [`${n(r.m3_day, 1)} m³`], at: day("water-meters"), to: page(r.category === "discharge" ? "water/wastewater" : "water/overview", r.meter) })),
    ...probesOf(v["water-quality"]).map((s) => ({ id: s.id, type: "probe", name: s.name, place: "", online: s.online, last: ["ph", "temp"].filter((k) => has(s.latest[k])).map((k) => `${k === "ph" ? "pH " : ""}${show(k, s.latest[k])}${k === "temp" ? ` ${PARAMS.temp[1]}` : ""}`), at: s.day, to: page("water/quality", s.id) })),
    ...rows("water-tanks").map((r) => ({ id: r.tank, type: "tank", name: r.name, place: "", online: up(r.status) && has(r.level_pct), last: [`${n(r.level_pct)}%`, `${n(r.volume_m3, 1)} m³`], at: day("water-tanks"), to: page("water/overview", r.tank) })),
  ];
  return list.sort((a, b) => a.online - b.online); // disconnected first; the sort keeps the rest in type order
};
