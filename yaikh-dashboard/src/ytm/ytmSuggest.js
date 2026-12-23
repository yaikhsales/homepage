// YTM demo — "YAI suggestion" for the TV line board and the Machine request page (Gamini 2026-12-22/23).
// For every machine type asked for by open machine requests, compare demand with what the factory can free up
// itself: warehouse stock picked for the request, machines standing idle (not in use) on another line (borrow),
// and machines leaving a line at a style changeover before the needed date. What is still missing becomes a
// rent or buy suggestion. Numbers are computed here, deterministically, from the same demo data as the board;
// the wording is a fixed template (no external AI service). stockPlan() also says, per request, where its
// machine comes from — the Machine request page's Stock column and stock strip read it, so all screens agree.
import { SUB } from "./ytmSeed";

const D = 864e5;
export const typeCode = (sub) => (sub || "").replace(/^(SG|CG|OT)/, "").replace(/-/g, "");
const dm = (t) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
const ln = (l) => "L" + String(l).replace(/\D/g, "").padStart(2, "0");
// demo prices: buying a machine vs renting it per month (fake figures)
export const PRICE = { buy: 950, rentMonth: 65 };
const needOf = (r) => r.need || r.at + D;

/**
 * Per machine type: requested, in warehouse, borrowed / to borrow, freed by changeover, buy, rent, on order —
 * and alloc[requestId] = { kind: wh | borrow | borrowed | change | buy | rent | order, no?, why }.
 * Rule (Gamini 2026-12-23): borrow if another line has the machine idle; rent if it's needed for one style run
 * (< ~60 days) or fast; buy the lasting part when the type is short across several lines / styles (3+ months).
 */
export function stockPlan(s, mm, t0) {
  const byNo = new Map(s.machines.map((m) => [m.no, m]));
  const open = mm.mreqs.filter((r) => ["Requested", "Mechanic Assigned"].includes(r.status));
  const claimed = new Set(open.map((r) => r.machine).filter(Boolean));
  const groups = {}; const alloc = {};
  open.forEach((r) => {
    const g = groups[r.sub] || (groups[r.sub] = { sub: r.sub, reqs: [], picked: 0, ordered: 0, borrowed: 0, miss: [], lines: new Set(), styles: new Set(), need: Infinity });
    g.reqs.push(r); g.lines.add(r.line); if (r.style) g.styles.add(r.style); g.need = Math.min(g.need, needOf(r));
    const src = r.src || null;
    if (src && (src.kind === "buy" || src.kind === "rent")) { g.ordered += 1; alloc[r.id] = { kind: "order", mode: src.kind, pr: src.pr, why: (src.kind === "buy" ? "Purchase request " : "Rent request ") + src.pr + " raised" }; return; }
    if (src && src.kind === "borrow") { g.borrowed += 1; alloc[r.id] = { kind: "borrowed", no: r.machine, from: src.from, why: "Borrowed from " + src.from }; return; }
    const m = !r.unsourced && r.machine && byNo.get(r.machine);
    if (m && m.building === "WH") { g.picked += 1; alloc[r.id] = { kind: "wh", no: m.no, why: "Reserved in the machine warehouse" }; } else g.miss.push(r);
  });
  const plans = ((mm.change || {}).plans || []).filter((p) => p.status !== "Done");
  const idle = ((mm.change || {}).idle || []).map((no) => byNo.get(no)).filter(Boolean);
  Object.values(groups).forEach((g) => {
    // a visitor's new request with no machine yet: take a free warehouse machine of that type if there is one
    const free = s.machines.filter((m) => m.building === "WH" && m.state === "Normal" && m.sub === g.sub && !claimed.has(m.no));
    g.miss.sort((a, b) => needOf(a) - needOf(b) || String(a.id).localeCompare(String(b.id)));
    g.miss = g.miss.filter((r) => { if (r.machine || !free.length) return true; const m = free.shift(); claimed.add(m.no); g.picked += 1; alloc[r.id] = { kind: "wh", no: m.no, why: "Free in the machine warehouse" }; return false; });
    g.firstNeed = g.miss.length ? Math.min(...g.miss.map(needOf)) : g.need;
    const q = [...g.miss]; g.from = []; g.idleUse = 0; g.change = 0;
    const id = idle.filter((m) => m.sub === g.sub && !claimed.has(m.no));
    const useIdle = Math.min(id.length, q.length);
    if (useIdle) {
      g.idleUse = useIdle; g.from.push(`${useIdle} idle`);
      id.slice(0, useIdle).forEach((m) => { const r = q.shift(); alloc[r.id] = { kind: "borrow", no: m.no, from: m.line, building: m.building, why: `${m.no} stands idle on ${m.line} — borrow it` }; });
    }
    plans.forEach((p) => {
      if (!q.length || p.date > g.firstNeed) return;
      const ms = p.out.map((no) => byNo.get(no)).filter((m) => m && m.sub === g.sub); const use = Math.min(ms.length, q.length);
      if (use) {
        g.change += use; g.from.push(`${use} ${ln(p.line)} changeover ${dm(p.date)}`);
        ms.slice(0, use).forEach((m) => { const r = q.shift(); alloc[r.id] = { kind: "change", no: m.no, line: p.line, date: p.date, why: `Freed when ${p.line} changes style on ${dm(p.date)}` }; });
      }
    });
    g.left = q.length; g.buy = 0; g.rent = 0; g.why = "";
    if (g.left > 0) {
      const days = Math.max(0, Math.round((g.firstNeed - t0) / D));
      const chronic = g.lines.size >= 3; // short on many lines → part of it is a lasting gap, worth buying
      // split the whole gap (still open + already on order), then take off what was already ordered
      const ordBuy = g.reqs.filter((r) => r.src && r.src.kind === "buy").length; const ordRent = g.reqs.filter((r) => r.src && r.src.kind === "rent").length;
      const all = g.left + ordBuy + ordRent; const buyAll = chronic && all >= 2 ? Math.ceil(all / 2) : 0;
      g.buy = Math.min(g.left, Math.max(0, buyAll - ordBuy)); g.rent = g.left - g.buy;
      g.why = buyAll ? "lasting gap" : days <= 3 ? "fast, 2–3 days" : "style run only";
      // rent the earliest-needed (fast, covers the peak), buy the rest (the lasting part)
      q.forEach((r, i) => {
        const isRent = i < g.rent;
        alloc[r.id] = isRent
          ? { kind: "rent", why: buyAll ? `Rent covers the peak of this style run (< 60 days); ${buyAll} bought for the lasting gap` : days <= 3 ? `Needed in ${days} day(s) — renting is fastest (2–3 days)` : "Needed for one style run only (< 60 days) — rent" }
          : { kind: "buy", why: `Short on ${g.lines.size} lines / ${g.styles.size} styles — a lasting gap (3+ months): buy` };
      });
    }
  });
  return { groups: Object.values(groups), alloc };
}

export function machineSuggestions(s, mm, t0) {
  const { groups } = stockPlan(s, mm, t0);
  const out = [];
  groups.forEach((g) => {
    const t = typeCode(g.sub); const lines = [...g.lines].sort().map(ln).join(" "); const wl = g.lines.size > 3 ? g.lines.size + " lines" : lines;
    const done = [g.borrowed ? `${g.borrowed} borrowed` : "", g.ordered ? `${g.ordered} on order` : ""].filter(Boolean);
    if (!g.miss.length && !done.length) { out.push({ kind: "ok", sub: g.sub, need: g.need, n: g.picked, text: `Covered from warehouse: ${g.picked} × ${t} for ${wl}` }); return; }
    const wh = g.picked ? `${g.picked} warehouse, ` : "";
    if (g.left <= 0) { const from = [...g.from, ...done]; out.push({ kind: "ok", sub: g.sub, need: g.firstNeed, n: g.reqs.length, text: `Covered: ${g.reqs.length} × ${t} for ${wl} — ${wh}${from.join(" + ")}`.replace(/, $/, "") }); return; }
    const plan = (g.buy ? `Buy ${g.buy}` : "") + (g.buy && g.rent ? " + " : "") + (g.rent ? `Rent ${g.rent}` : "");
    const have = [wh.replace(/, $/, ""), ...g.from, ...done].filter(Boolean).join(" + ");
    out.push({ kind: "short", sub: g.sub, need: g.firstNeed, buy: g.buy, rent: g.rent, left: g.left, name: (SUB[g.sub] || {}).en || t,
      text: `Short ${g.left} × ${t} by ${dm(g.firstNeed)} · ${wl}${have ? " · have " + have : ""} → ${plan} (${g.why})` });
  });
  const shorts = out.filter((x) => x.kind === "short").sort((a, b) => a.need - b.need).slice(0, 3);
  const oks = out.filter((x) => x.kind === "ok").sort((a, b) => a.need - b.need || b.n - a.n).slice(0, 5 - shorts.length);
  return [...shorts, ...oks].sort((a, b) => a.need - b.need || (a.kind === "short" ? -1 : 1));
}
