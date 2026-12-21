/* The demo factory snapshot (2026-12-21) — a read-only copy of what the retired M1 demo guard served for the
 * simulated TEST FACTORY: sim/view screens, Icom team chats, the PAs' tasks / alerts / reminders / forecasts and the
 * Big Brain chart examples. Used by /api/m1 when the M4 demo service (DEMO_AI_BASE) is not set or does not answer,
 * so the demo never shows an empty or stuck screen. Demo data only — no real person, customer or supplier.
 *
 * Chats and PA feeds are kept current: every date in them moves forward by the days since the snapshot. */

import fs from "fs";
import path from "path";
import zlib from "zlib";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Snap = { as_of: string; sim: Record<string, Json>; icom: Record<string, Json>; skills: Record<string, Json>; charts: { catalog: Json; examples: { request: string; resp: Json }[] }; boss: { q: string; resp: Json }[] };

let SNAP: Snap | null = null;
export function snapshot(): Snap | null {
  if (SNAP) return SNAP;
  try {
    const f = path.join(process.cwd(), "data", "demo-snapshot.json.gz");
    SNAP = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString("utf8")) as Snap;
  } catch (err) {
    console.error("[demo-snapshot] not loaded:", err instanceof Error ? err.message : String(err));
    SNAP = null;
  }
  return SNAP;
}

/* ---------- moving dates forward ---------- */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PP_OFFSET = 7 * 3600e3; // Phnom Penh
const ppDay = (ms: number) => Math.floor((ms + PP_OFFSET) / 864e5);
const SNAP_DAY = ppDay(Date.parse("2026-12-21T12:00:00+07:00"));
export const shiftDays = () => Math.max(0, ppDay(Date.now()) - SNAP_DAY);

const pp = (ms: number) => new Date(ms + PP_OFFSET); // read with getUTC*
const two = (n: number) => String(n).padStart(2, "0");
const dayLabel = (ms: number) => {
  const d = ppDay(ms), today = ppDay(Date.now());
  if (d === today) return "Today";
  if (d === today - 1) return "Yesterday";
  const x = pp(ms);
  return `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`;
};

function shiftString(s: string, days: number): string {
  if (!days) return s;
  const add = days * 864e5;
  return s
    .replace(/\b(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2})?)([+-]\d{2}:\d{2}|Z)?/g, (m, d, t, z) => {
      const ms = Date.parse(`${d}T${t}${z || "+07:00"}`);
      if (Number.isNaN(ms)) return m;
      const x = pp(ms + add);
      return `${x.getUTCFullYear()}-${two(x.getUTCMonth() + 1)}-${two(x.getUTCDate())}T${two(x.getUTCHours())}:${two(x.getUTCMinutes())}${t.length > 5 ? `:${two(x.getUTCSeconds())}` : ""}${z || ""}`;
    })
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b(?!T)/g, (m, y, mo, d) => {
      const ms = Date.UTC(+y, +mo - 1, +d) + add;
      if (Number.isNaN(ms)) return m;
      const x = new Date(ms);
      return `${x.getUTCFullYear()}-${two(x.getUTCMonth() + 1)}-${two(x.getUTCDate())}`;
    })
    .replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m, d, mon) => {
      const base = Date.UTC(2026 + (MON.indexOf(mon) < 6 ? 1 : 0), MON.indexOf(mon), +d) + add;
      const x = new Date(base);
      return `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`;
    });
}

/** A deep copy with every date moved forward by `days` (ISO, YYYY-MM-DD and "21 Dec" labels). */
export function shifted<T>(v: T, days = shiftDays()): T {
  if (!days) return JSON.parse(JSON.stringify(v));
  return JSON.parse(JSON.stringify(v), (_k, x) => (typeof x === "string" ? shiftString(x, days) : x));
}

/** Icom messages: recompute the "Today / Yesterday / 19 Dec" labels and hide anything later than now. */
export function relabelMessages(msgs: Json[]): Json[] {
  return (msgs || [])
    .map((m) => (m?.at ? { ...m, day_label: dayLabel(Date.parse(m.at)) } : m));
}
export const lastAtLabel = (iso: string) => {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const x = pp(ms);
  return `${x.getUTCDate()} ${MON[x.getUTCMonth()]} ${two(x.getUTCHours())}:${two(x.getUTCMinutes())}`;
};
export const timeLabel = (ms: number) => { const x = pp(ms); return `${two(x.getUTCHours())}:${two(x.getUTCMinutes())}`; };
export const dayLabelOf = (ms: number) => dayLabel(ms);

/* ---------- sim/view ---------- */
const IGNORE = new Set(["module", "view", "lang", "visitor", "history"]);
export function simView(body: Record<string, Json>): Json | null {
  const s = snapshot();
  if (!s) return null;
  const module = String(body.module || "").toLowerCase();
  const view = String(body.view || "").toLowerCase();
  if (!module || !view) return null;
  const params = Object.entries(body)
    .filter(([k, v]) => !IGNORE.has(k) && v != null && v !== "" && typeof v !== "object")
    .map(([k, v]) => [k, String(v)] as [string, string])
    .sort(([a], [b]) => a.localeCompare(b));
  const exact = [module, view, ...params.map(([k, v]) => `${k}=${v}`)].join("|");
  if (s.sim[exact]) return s.sim[exact];
  // the same screen without its optional filters (page / month / department …)
  for (let n = params.length - 1; n >= 0; n--) {
    const k = [module, view, ...params.slice(0, n).map(([a, b]) => `${a}=${b}`)].join("|");
    if (s.sim[k]) return s.sim[k];
  }
  return null;
}

/* ---------- pa/skills ---------- */
const SKILL_SLUG: Record<string, string> = { finance: "accounting", fc: "fc" };
export function snapSkills(pa: string): Json | null {
  const s = snapshot();
  const slug = SKILL_SLUG[pa] || pa;
  const v = s?.skills?.[slug];
  if (!v) return null;
  const out = shifted(v);
  return { ...out, as_of: new Date().toISOString(), source: "snapshot" };
}

/* ---------- Big Brain charts ---------- */
const words = (t: string) => new Set(String(t).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !["the", "and", "for", "show", "chart", "last", "this", "by", "me"].includes(w)));
export function snapChart(request: string): Json | null {
  const s = snapshot();
  if (!s || !request) return null;
  const q = words(request);
  let best: { score: number; resp: Json } | null = null;
  for (const e of s.charts.examples) {
    const w = words(e.request);
    const score = [...q].filter((x) => w.has(x)).length / Math.max(1, Math.min(q.size, w.size));
    if (!best || score > best.score) best = { score, resp: e.resp };
  }
  return best && best.score >= 0.5 ? { ...best.resp, source: "snapshot" } : null;
}
/** The chart catalog, limited to the charts the snapshot can draw (so no catalog button leads nowhere). */
export function chartCatalog(): Json | null {
  const s = snapshot();
  const cat = s?.charts?.catalog;
  if (!cat) return null;
  const have = new Set(s!.charts.examples.map((e) => e.resp?.source));
  return { ...cat, charts: (cat.charts || []).filter((c: Json) => have.has(c.key)), source: "snapshot" };
}
export function chartByKey(key: string): Json | null {
  const e = snapshot()?.charts?.examples.find((x) => x.resp?.source === key || x.resp?.query?.key === key);
  return e ? { ...shifted(e.resp), source: "snapshot" } : null;
}

/** Big Brain's FACTS: every department's open work, the red alerts and the forecasts, from the PAs' own feeds. */
export function bigBrainFacts(): string {
  const all = snapSkills("all");
  if (!all) return "";
  const byDept: Record<string, number> = {};
  for (const t of all.tasks || []) byDept[t.dept] = (byDept[t.dept] || 0) + 1;
  const reds = (all.alerts || []).filter((a: Json) => a.severity === "red");
  const lines = [
    `TEST FACTORY CO LTD — as of ${new Date().toISOString().slice(0, 10)} (demo data).`,
    `Open tasks by department: ${Object.entries(byDept).map(([d, n]) => `${d.toUpperCase()} ${n}`).join(", ")} (total ${all.tasks_count}, approvals ${all.approvals_count}).`,
    `Alerts: ${(all.alerts || []).length} (${reds.length} red). Top red alerts:`,
    ...reds.slice(0, 10).map((a: Json) => `- [${String(a.dept).toUpperCase()}] ${a.label}`),
    "Forecasts:",
    ...(all.forecasts || []).map((f: Json) => `- [${String(f.dept).toUpperCase()}] ${f.metric}: ${f.value} ${f.unit || ""} — ${f.text}`),
    "Reminders due soon:",
    ...(all.reminders || []).slice(0, 8).map((r: Json) => `- [${String(r.dept).toUpperCase()}] ${r.when || ""} ${r.time || ""} ${r.title}`),

    "Department PA reports this morning:",
    ...(snapshot()?.boss || []).filter((b) => b.resp?.answer && !/busy/i.test(b.resp.answer)).slice(0, 2)
      .map((b) => `- ${String(shifted(b.resp.answer)).replace(/\s+/g, " ").slice(0, 700)}`),
  ];
  return lines.join("\n").slice(0, 7000);
}

/** A chart from a PA forecast when no Big Brain chart example matches. */
export function forecastChart(request: string): Json | null {
  const all = snapSkills("all");
  if (!all) return null;
  const q = words(request);
  let best: { score: number; f: Json } | null = null;
  for (const f of all.forecasts || []) {
    if (!f.chart?.x?.length) continue;
    const w = words(`${f.metric} ${f.text} ${f.dept}`);
    const score = [...q].filter((x) => w.has(x)).length;
    if (score > 0 && (!best || score > best.score)) best = { score, f };
  }
  if (!best) return null;
  const f = best.f;
  return { ok: true, title: f.metric, type: f.chart.type || "bar", x: f.chart.x, y: f.chart.y, unit: f.chart.unit || f.unit, note: f.text, link: f.link, routed_to: [f.dept], source: "forecast" };
}

/** Admin PA topics when the yaikh-com Admin collections are empty: the snapshot's own Admin screens. */
export function adminSnapshotItems(topic: string): Json[] | null {
  const s = snapshot();
  if (!s) return null;
  const rows = (k: string) => (shifted(s.sim[`admin|${k}`]?.rows || []) as Json[]);
  if (topic === "Meeting room bookings")
    return rows("meeting-rooms").map((r, i) => ({ _id: `mr-${i}`, no: `${r.day === "TODAY" ? "Today" : "Tomorrow"} ${r.slot}`, title: r.room, description: `${r.room} · ${r.dept} · ${r.purpose}`, date: r.date, status: "confirmed" }));
  if (topic === "Gate passes today")
    return rows("gate-pass").filter((r) => r.status !== "closed").map((r, i) => ({ _id: `gp-${i}`, no: r.pass, description: `${r.type} · ${r.company} · ${r.purpose}${r.items ? ` · ${r.items}` : ""}`, date: r.date, status: "open" }));
  if (topic === "Open support tickets")
    return rows("tickets").filter((r) => !/resolved|closed/i.test(r.status)).map((r, i) => ({ _id: `tk-${i}`, no: r.ref, description: `${r.category} · ${r.place} · SLA ${r.sla_due} · ${r.owner}`, status: r.status }));
  if (topic === "Visitors today")
    return rows("gate-pass").filter((r) => r.status !== "closed" && /visitor/i.test(r.type)).map((r, i) => ({ _id: `vi-${i}`, no: r.pass, description: `${r.company} · ${r.purpose}`, status: "in" }));
  return null;
}
