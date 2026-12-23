// YTM machine plan — the decision board's engine (Gamini 2026-12-23, approved draft "decision board + YTM PA chat").
// One engine for the Machine request page (section 3 · Decision board) and the YTM PA chat on the right:
//   • the YTM PA writes its proposals onto the board as it answers (prop);
//   • a decision typed in the chat or made on the board (Accept / Change) is saved as dec — the same state;
//   • every proposal / decision / submit goes into the decision history (hist), who and via chat or board;
//   • "Submit all" (from the chat) raises in one step the PR (buy), the RR (rent), the borrows and the move
//     orders to the mechanics, and saves what it raised (sub).
// Saved per demo factory on the server (/api/ytm-plan, Mongo) so a reload or another browser keeps the board and
// its history. Fake demo data only; no outside AI.
import { act, getYtm, today0, ME } from "./ytmStore";
import { SUB, SUPPLIERS, MECHANICS, dayKey } from "./ytmSeed";
import { PRICE } from "./ytmSuggest";
import { machinePlan, planOf } from "./ytmPlan";

const OPEN = ["Requested", "Mechanic Assigned"];
const MECH = MECHANICS.filter((m) => m.role === "Mechanic");
const stamp = (pre) => pre + "-" + dayKey().replace(/-/g, "").slice(2) + "-" + String(Math.floor(Math.random() * 9000) + 1000);
// local mmOf (YtmMachineMgmt.mmOf seeds it; the page and the PA always load that first)
const mmOfState = (s) => s.mm;
const actPlan = (fn) => act((s) => fn(mmOfState(s), s));

// ---------- history ----------
function log(pl, who, via, k) { pl.hist = [...(pl.hist || []), { at: Date.now(), who, via, k }].slice(-200); }

// ---------- server copy ----------
let saveT = null;
export function savePlan() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try {
      const s = getYtm(); const mm = mmOfState(s); if (!mm) return; const pl = planOf(mm);
      fetch("/api/ytm-plan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: dayKey(), dec: pl.dec, prop: pl.prop, hist: pl.hist, sub: pl.sub }) }).catch(() => {});
    } catch (e) { /* demo keeps working in this browser */ }
  }, 300);
}
let hydrating = null;
/** Once per page load: take the saved board + history from the server (today's decisions; the history always). */
export function hydratePlan() {
  if (hydrating) return hydrating;
  hydrating = fetch("/api/ytm-plan").then((r) => (r.ok ? r.json() : null)).then((j) => {
    const doc = j && j.ok ? j.doc : null;
    const s = getYtm(); const mm = mmOfState(s); if (!mm) return;
    const pl = planOf(mm);
    if (!doc) { if (Object.keys(pl.dec).length || pl.hist.length) savePlan(); return; }
    const today = doc.day === dayKey();
    actPlan((x) => {
      const p = planOf(x);
      p.hist = Array.isArray(doc.hist) ? doc.hist : [];
      if (!today) return;
      p.dec = doc.dec || {}; p.prop = doc.prop || {};
      // the submit was made in another browser: raise the same PR / RR / moves here too, with the same ids
      if (doc.sub && !(x.prs || []).some((q) => q.id === doc.sub.pr || q.id === doc.sub.rr)) p.pendingSub = doc.sub;
    });
    const want = planOf(mmOfState(getYtm())).pendingSub;
    if (want) { delete planOf(mmOfState(getYtm())).pendingSub; submitAll({ ids: want, silent: true }); }
  }).catch(() => {});
  return hydrating;
}

// ---------- decisions ----------
const clean = (d) => ({ internal: d.internal || 0, borrow: d.borrow || 0, rent: d.rent || 0, buy: d.buy || 0 });
export function decide(sub, d, who = "you", via = "board") {
  actPlan((x) => { const pl = planOf(x); if (pl.sub) return; const c = clean(d); pl.dec[sub] = { ...c, at: Date.now(), by: who, via }; log(pl, who, via, [["hDecided", { sub, i: c.internal, b: c.borrow, r: c.rent, y: c.buy }]]); });
  savePlan();
}
/** The YTM PA's proposals (YAI split) for the given plan rows that have a gap and no decision yet. */
export function propose(rows) {
  let added = [];
  actPlan((x) => {
    const pl = planOf(x); if (pl.sub) return;
    rows.filter((r) => r.gap > 0 && !(pl.dec[r.sub] && !pl.dec[r.sub].auto)).forEach((r) => {
      const y = clean(r.yai); const old = pl.prop[r.sub];
      if (old && old.internal === y.internal && old.borrow === y.borrow && old.rent === y.rent && old.buy === y.buy) return;
      pl.prop[r.sub] = { ...y, at: Date.now() }; added.push(r.sub);
    });
    if (added.length) log(pl, "pa", "chat", [["hProposed", { subs: added }]]);
  });
  if (added.length) savePlan();
  return added;
}
/** Accept the PA's proposals (all, or the given types). */
export function acceptProposals(subs, who = "you", via = "board") {
  const done = [];
  actPlan((x) => {
    const pl = planOf(x); if (pl.sub) return;
    Object.entries(pl.prop).forEach(([sub, p]) => {
      if (subs && !subs.includes(sub)) return; if (pl.dec[sub]) return;
      pl.dec[sub] = { ...clean(p), at: Date.now(), by: who, via }; done.push(sub);
    });
    if (done.length) log(pl, who, via, [["hAccepted", { subs: done }]]);
  });
  if (done.length) savePlan();
  return done;
}

/** Take back what the plan raised: its PR / RR, the requests marked "on order", borrows and move orders. */
function revert(x, sub) {
  const pl = planOf(x);
  const drop = new Set(x.prs.filter((p) => p.fromPlan && (!sub || p.sub === sub || (p.subs || []).includes(sub))).map((p) => p.id));
  x.mreqs.forEach((r) => {
    if (r.plMove && (!sub || r.sub === sub)) { r.status = r.plMove.prevStatus; r.mechanic = r.plMove.prevMech; delete r.plMove; }
    if (!r.src || !OPEN.includes(r.status)) return;
    if (r.src.pr && drop.has(r.src.pr)) delete r.src;
    else if (r.src.kind === "borrow" && r.src.fromPlan && (!sub || r.sub === sub)) { r.machine = r.src.prev || ""; r.unsourced = !!r.src.prevUnsourced; delete r.src; }
  });
  Object.keys(pl.ord2).forEach((k) => { if (drop.has(pl.ord2[k].pr)) delete pl.ord2[k]; });
  x.prs = x.prs.filter((p) => !drop.has(p.id));
}
export function undoLast(via = "chat") {
  let sub = null;
  actPlan((x) => {
    const pl = planOf(x); if (pl.sub) return;
    const last = Object.entries(pl.dec).sort((a, b) => b[1].at - a[1].at)[0]; if (!last) return;
    sub = last[0]; revert(x, sub); delete pl.dec[sub]; log(pl, "you", via, [["hUndone", { sub }]]);
  });
  if (sub) savePlan();
  return sub;
}
/** "Reset demo": local plan, PRs / RRs / borrows / moves it raised, and the server copy (backed up first). */
export function resetPlan() {
  actPlan((x) => { revert(x, null); x.plan = { v: 1, dec: {}, ord2: {}, chat: [], seq: 0, prop: {}, hist: [], sub: null }; });
  clearTimeout(saveT);
  fetch("/api/ytm-plan", { method: "DELETE" }).catch(() => {});
}

// ---------- the plan as the board shows it ----------
export function currentPlan() { const s = getYtm(); return machinePlan(s, mmOfState(s), today0()); }
/** Board rows: every machine type with a gap, or one you decided. */
export function boardRows(plan, pl) {
  return plan.rows.filter((r) => r.total > 0 && (r.gap > 0 || (pl.dec[r.sub] && !pl.dec[r.sub].auto))).map((r) => {
    const d = pl.dec[r.sub] && !pl.dec[r.sub].auto ? pl.dec[r.sub] : null; const p = !d ? pl.prop[r.sub] || null : null;
    const v = d || p || null;
    return { r, sub: r.sub, need: r.total, gap: r.gap, v, state: d ? "decided" : p ? "prop" : "open", open: d ? r.undecided : r.gap, by: d ? d.by : "pa", via: d ? d.via : "chat" };
  });
}
/** What "Submit all" would raise now. */
export function submitSummary(plan) {
  const raise = plan.toRaise; const buy = raise.filter((u) => u.mode === "buy"); const rent = raise.filter((u) => u.mode === "rent");
  const w1 = plan.units.filter((u) => u.wave === 1 && (u.mode === "internal" || u.mode === "borrow") && u.req && u.req.status === "Requested");
  const weeks = plan.weeks.filter((w) => w.rent || w.buy || w.internal || w.borrow).map((w) => w.label.split(" ")[0]);
  return { buyN: buy.length, buyCost: buy.length * PRICE.buy, rentN: rent.length, rentCost: rent.length * PRICE.rentMonth, moves: w1.length, borrow: plan.toBorrow.length, weeks, any: raise.length + w1.length + plan.toBorrow.length > 0 };
}
/**
 * Submit once: one PR for every "buy", one RR for every "rent", the borrows and the move orders to the mechanics.
 * opts.ids reuses the ids saved on the server (another browser); opts.silent skips the history entry.
 */
export function submitAll(opts = {}) {
  const plan = currentPlan(); const ids = opts.ids || {};
  const buy = plan.toRaise.filter((u) => u.mode === "buy"); const rent = plan.toRaise.filter((u) => u.mode === "rent");
  const out = { pr: "", rr: "", mo: "", moves: 0, borrow: 0 };
  actPlan((x) => {
    const pl = planOf(x); if (pl.sub && !opts.ids) return;
    const make = (us, mode, id) => {
      if (!us.length) return "";
      const by = {}; us.forEach((u) => { by[u.sub] = (by[u.sub] || 0) + 1; });
      x.prs.unshift({ id, at: Date.now(), kind: mode === "buy" ? "Machine — Buy" : "Machine — Rent", supplier: mode === "buy" ? SUPPLIERS[0].name : SUPPLIERS[3].name,
        items: Object.entries(by).map(([sub, n]) => ({ code: (mode === "buy" ? "M-BUY-" : "M-RENT-") + sub, name: ((SUB[sub] || {}).en || sub) + (mode === "buy" ? " (buy)" : " (rent, per month)"), qty: n, price: mode === "buy" ? PRICE.buy : PRICE.rentMonth })),
        status: "PR Raised", po: "", by: ME.name, mr: us.filter((u) => u.wave === 1).map((u) => u.id), fromPlan: true, subs: Object.keys(by), note: "Machine adding plan · submitted from the YTM PA chat" });
      us.forEach((u) => { if (u.wave === 1) { const q = x.mreqs.find((r) => r.id === u.id); if (q) q.src = { kind: mode, pr: id }; } else pl.ord2[u.id] = { mode, pr: id }; });
      return id;
    };
    out.pr = make(buy, "buy", ids.pr || stamp("PR"));
    out.rr = make(rent, "rent", ids.rr || stamp("RR"));
    plan.toBorrow.forEach((u) => { const q = x.mreqs.find((r) => r.id === u.id); if (!q || !u.a || !u.a.no) return; q.src = { kind: "borrow", from: u.a.from, prev: q.machine, prevUnsourced: !!q.unsourced, fromPlan: true }; q.machine = u.a.no; q.unsourced = false; out.borrow += 1; });
    // move orders: the next-style requests served from inside the factory go to the mechanics now
    out.mo = ids.mo || stamp("MO");
    plan.units.filter((u) => u.wave === 1 && (u.mode === "internal" || u.mode === "borrow")).forEach((u, i) => {
      const q = x.mreqs.find((r) => r.id === u.id); if (!q || q.status !== "Requested") return;
      q.plMove = { prevStatus: q.status, prevMech: q.mechanic || "", mo: out.mo }; q.status = "Mechanic Assigned"; q.mechanic = MECH[i % MECH.length].name; out.moves += 1;
    });
    const sm = submitSummary(plan);
    pl.sub = { at: Date.now(), pr: out.pr, rr: out.rr, mo: out.mo, moves: out.moves, borrow: out.borrow, buyN: buy.length, buyCost: sm.buyCost, rentN: rent.length, rentCost: sm.rentCost, weeks: sm.weeks };
    if (!opts.silent) log(pl, "you", "chat", [["hSubmitted", { pr: out.pr, rr: out.rr, m: out.moves }]]);
  });
  if (!opts.silent) savePlan();
  return out;
}
export { OPEN as DECIDE_OPEN };
