// YTM demo — "AI suggestion" for the TV line board (Gamini 2026-12-22).
// For every machine type asked for by open machine requests, compare demand with what the factory can free up
// itself: warehouse stock already picked for the request, machines standing idle (not in use) on a line, and
// machines leaving a line at a style changeover before the needed date. What is still missing becomes a
// rent or buy suggestion. Numbers are computed here, deterministically, from the same demo data as the board;
// the wording is a fixed template (no external AI service).
import { SUB } from "./ytmSeed";

const D = 864e5;
export const typeCode = (sub) => (sub || "").replace(/^(SG|CG|OT)/, "").replace(/-/g, "");
const dm = (t) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" });
const ln = (l) => "L" + String(l).replace(/\D/g, "").padStart(2, "0");
// demo prices: buying a machine vs renting it per month (fake figures)
export const PRICE = { buy: 950, rentMonth: 65 };

export function machineSuggestions(s, mm, t0) {
  const byNo = new Map(s.machines.map((m) => [m.no, m]));
  const open = mm.mreqs.filter((r) => ["Requested", "Mechanic Assigned"].includes(r.status));
  const groups = {};
  open.forEach((r) => {
    const g = groups[r.sub] || (groups[r.sub] = { sub: r.sub, picked: 0, miss: [], lines: new Set(), need: Infinity });
    if (r.machine && byNo.get(r.machine) && byNo.get(r.machine).building === "WH") g.picked += 1; else g.miss.push(r);
    g.lines.add(r.line); g.need = Math.min(g.need, r.need || r.at + D);
  });
  const plans = ((mm.change || {}).plans || []).filter((p) => p.status !== "Done");
  const idle = ((mm.change || {}).idle || []).map((no) => byNo.get(no)).filter(Boolean);
  const out = [];
  Object.values(groups).forEach((g) => {
    const t = typeCode(g.sub); const lines = [...g.lines].sort().map(ln).join(" "); const wl = g.lines.size > 3 ? g.lines.size + " lines" : lines;
    if (!g.miss.length) { out.push({ kind: "ok", sub: g.sub, need: g.need, n: g.picked, text: `Covered from warehouse: ${g.picked} × ${t} for ${wl}` }); return; }
    let left = g.miss.length; const from = [];
    const firstNeed = Math.min(...g.miss.map((r) => r.need || r.at + D));
    const id = idle.filter((m) => m.sub === g.sub).length; const useIdle = Math.min(id, left);
    if (useIdle) { left -= useIdle; from.push(`${useIdle} not in use`); }
    plans.forEach((p) => {
      if (!left || p.date > firstNeed) return;
      const free = p.out.map((no) => byNo.get(no)).filter((m) => m && m.sub === g.sub).length; const use = Math.min(free, left);
      if (use) { left -= use; from.push(`${use} from ${ln(p.line)} changeover (free ${dm(p.date)})`); }
    });
    const wh = g.picked ? `${g.picked} from warehouse, ` : "";
    if (left <= 0) { out.push({ kind: "ok", sub: g.sub, need: firstNeed, n: g.miss.length + g.picked, text: `Covered: ${g.miss.length + g.picked} × ${t} for ${wl} — ${wh}${from.join(" + ")}` }); return; }
    const days = Math.max(0, Math.round((firstNeed - t0) / D));
    const chronic = g.lines.size >= 3; // short on many lines → part of it is a lasting gap, worth buying
    const buy = chronic && left >= 2 ? Math.ceil(left / 2) : 0; const rent = left - buy;
    const why = buy ? "lasting gap; rent for the style run" : days <= 3 ? "fast, 2–3 days" : "only for the style run";
    const plan = (buy ? `Buy ${buy}` : "") + (buy && rent ? " + " : "") + (rent ? `Rent ${rent}` : "");
    const have = [wh.replace(/, $/, ""), ...from].filter(Boolean).join(" + ");
    const where = g.lines.size > 3 ? g.lines.size + " lines" : lines;
    out.push({ kind: "short", sub: g.sub, need: firstNeed, buy, rent, left, name: (SUB[g.sub] || {}).en || t,
      text: `Short ${left} × ${t} by ${dm(firstNeed)} · ${where}${have ? " · after " + have : ""} → ${plan} (${why})` });
  });
  const shorts = out.filter((x) => x.kind === "short").sort((a, b) => a.need - b.need).slice(0, 3);
  const oks = out.filter((x) => x.kind === "ok").sort((a, b) => a.need - b.need || b.n - a.n).slice(0, 5 - shorts.length);
  return [...shorts, ...oks].sort((a, b) => a.need - b.need || (a.kind === "short" ? -1 : 1));
}
