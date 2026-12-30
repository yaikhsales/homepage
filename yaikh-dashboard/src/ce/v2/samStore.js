// CE v2 · the SAM flow: every order's way from the sales allocation to the post-costing SAM (Gamini's design, 2026-12-30).
// Rules and made-up demo data only; the board is in SamBoard.js. Kept in this tab, nothing is stored or sent.
// An order's minutes come from its own operations (samOf), so the board, the Operation List and the sample page agree.
import { useEffect, useState } from "react";
import { rnd } from "./kit";
import { samOf } from "./Present";

export const MAX_REV = 4; // quotation revisions: two are drawn, a third and fourth appear when an order needs them
const rev = (n) => ({ k: "q" + n, group: "quote", rev: n, title: "Quotation revision " + n, who: "IE", text: "The buyer asked for a change, so IE gives a new SAM." });
const FLOW = [
  { k: "alloc", title: "Sales allocation", who: "Merchandise", text: "Merchandise gives the order to the factory." },
  { k: "request", title: "SAM requested", who: "Merchandise", text: "Merchandise asks IE for the SAM." },
  { k: "process", title: "SAM in process", who: "IE", text: "IE is calculating the SAM." },
  { k: "sample", title: "Sample testing", who: "Sample room", text: "The sample is sewn and the time is tested." },
  { k: "quote", group: "quote", title: "First quotation SAM", who: "IE", text: "The first SAM for the buyer's price." },
  ...[1, 2, 3, 4].map(rev),
  { k: "pp", group: "prod", title: "Pre-production SAM", who: "IE", text: "The SMV is released to production." },
  { k: "p1", group: "prod", rev: 1, title: "Production revision 1", who: "IE", text: "The SAM is corrected after the line has started." },
  { k: "p2", group: "prod", rev: 2, title: "Production revision 2", who: "IE", text: "The SAM is corrected a second time." },
  { k: "conf", group: "prod", title: "Confirmed production SAM", who: "IE", text: "The final SAM of the line." },
  { k: "post", group: "post", title: "Post-costing SAM", who: "Costing", text: "The real minutes are compared with the quotation." },
];
export const at = (k) => FLOW.findIndex((s) => s.k === k);
export const stageBy = (k) => FLOW[at(k)];
export const released = (k) => at(k) >= at("pp"); // from here the SMV is with production
export const quoted = (k) => at(k) >= at("quote"); // from here the order has a SAM

/** The minutes of an order at a stage. gsd = its operations now; quote and production as on the Operation List. */
export const samAt = (fsn, gsd, k) => {
  const t = samOf({ fsn }, gsd), cut = (n) => t.quote * (1 - n * rnd(fsn + "rv", 0.03, 0.055));
  if (k === "quote") return t.quote;
  if (/^q\d$/.test(k)) return cut(Number(k[1]));
  if (k === "pp") return t.gsd;
  if (k === "p1") return t.gsd - (t.gsd - t.prod) * 0.4;
  if (k === "p2") return t.gsd - (t.gsd - t.prod) * 0.75;
  if (k === "conf") return t.prod;
  if (k === "post") return t.prod * rnd(fsn + "po", 0.98, 1.04);
  return null;
};

// ---- the orders of the demo ----------------------------------------------------------------------------------------
const GARMENTS = { AA: ["T-Shirt", "Swimwear", "Trousers"], BB: ["Polo Shirt", "Jacket", "T-Shirt"], CC: ["Outerwear", "T-Shirt", "Trousers"], DD: ["Trousers", "Jacket", "Polo Shirt"] };
const SEED = { alloc: "AA91 BB72 CC61 DD44 AA92 CC62", request: "BB70 CC59 AA89 DD43", process: "BB41 AA88 CC57 DD42 BB69", sample: "DD20 CC56 AA86 BB67", quote: "AA85 CC55 DD41 BB66 AA84", q1: "CC54 DD39 BB65", q2: "AA83 CC53 BB64", pp: "DD15 AA71 BB63 CC49 DD35 BB50", p1: "CC47 AA69 DD32", p2: "BB47 DD22 CC41", conf: "AA59 BB37 CC22 AA58 CC32", post: "AA80 CC24 AA46" };
const mk = (c, stage, status, days) => { const fsn = "YAI" + c, g = GARMENTS[c.slice(0, 2)]; return { fsn, b: ["AA", "BB", "CC", "DD"].indexOf(c.slice(0, 2)), garment: g[Math.floor(rnd(fsn + "g", 0, g.length))], qty: Math.round(rnd(fsn + "q", 24, 150)) * 100, stage, status, days, path: pathTo(fsn, stage) }; };
// the stages an order went through; not every order needs a revision
const pathTo = (fsn, stage) => FLOW.map((s) => s.k).filter((k) => at(k) <= at(stage) && (k === stage || !stageBy(k).rev || (stageBy(k).rev <= 2 && ((stageBy(k).group === stageBy(stage).group && stageBy(stage).rev) || rnd(fsn + k[0], 0, 1) > 0.35 * stageBy(k).rev))));
const seed = () => Object.entries(SEED).flatMap(([stage, l]) => l.split(" ").map((c, i) => mk(c, stage, i % 4 === 1 ? "work" : i % 4 === 3 ? (rnd(c, 0, 1) > 0.6 ? "late" : "wait") : i % 4 === 2 ? "done" : "wait", 1 + Math.floor(rnd(c + "d", 0, 5)))));

let ST = { orders: seed(), play: true, tick: 0, next: { AA: 93, BB: 73, CC: 63, DD: 45 } };
const subs = new Set();
const set = (p) => { ST = { ...ST, ...p }; subs.forEach((f) => f()); };
export const samNow = () => ST;
export const useSam = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return ST; };
export const setPlay = (play) => set({ play });
export const orderOf = (fsn) => ST.orders.find((o) => o.fsn === fsn);
/** The columns on the board: a third or fourth quotation revision only when an order is or was there. */
export const columns = (orders) => { const most = Math.max(2, ...orders.flatMap((o) => o.path.filter((k) => /^q\d$/.test(k)).map((k) => Number(k[1])))); return FLOW.filter((s) => !(s.group === "quote" && s.rev > most)); };

/** What can happen next to an order: [stage, button, main]. */
export const nextOf = (o) => {
  const s = stageBy(o.stage), r = s.rev || 0;
  if (s.group === "quote") return [...(r < MAX_REV ? [["q" + (r + 1), "Buyer asks for a revision"]] : []), ["pp", "Release SMV to production", true]];
  if (s.group === "prod" && s.k !== "conf") return [...(r < 2 ? [["p" + (r + 1), "Revise the production SAM"]] : []), ["conf", "Confirm production SAM", true]];
  return { alloc: [["request", "Ask IE for the SAM", true]], request: [["process", "Start the SAM", true]], process: [["sample", "Send to sample testing", true]], sample: [["quote", "Give the first quotation SAM", true]], conf: [["post", "Go to post costing", true]] }[s.k] || [];
};
const put = (fsn, p) => ST.orders.map((o) => (o.fsn === fsn ? { ...o, ...p } : o));
export const moveTo = (fsn, k) => { const o = orderOf(fsn); if (o) set({ orders: [...ST.orders.filter((x) => x !== o), { ...o, stage: k, status: "wait", days: 0, path: [...o.path, k] }] }); };

/** One small event of the demo: a waiting order is started, finished, or goes on to its next stage. The open order stays. */
export const step = (open) => {
  const t = ST.tick + 1, r = (s, a = 0, b = 1) => rnd("sam" + t + s, a, b); ST = { ...ST, tick: t };
  const by = columns(ST.orders).map((c) => ST.orders.filter((o) => o.stage === c.k && o.fsn !== open)).filter((l) => l.length), w = by.map((l) => l.length ** 2);
  let x = r("c", 0, w.reduce((a, b) => a + b, 0)), i = 0; while (i < w.length - 1 && x >= w[i]) { x -= w[i]; i += 1; }
  const l = by[i] || [], o = l[Math.floor(r("o", 0, l.length))];
  if (!o) return null;
  if (o.status === "wait") { set({ orders: put(o.fsn, r("l") > 0.92 ? { status: "late", days: 4 + Math.floor(r("d", 0, 4)) } : { status: "work" }) }); return null; }
  if (o.status === "late") { set({ orders: put(o.fsn, { status: "work" }) }); return null; }
  if (o.status === "work") { set({ orders: put(o.fsn, { status: "done" }) }); return null; }
  const go = nextOf(o);
  if (go.length) { const again = go.length > 1 && (stageBy(o.stage).rev || 0) < 2 && r("n") < 0.5; const k = (again ? go[0] : go[go.length - 1])[0]; moveTo(o.fsn, k); return { fsn: o.fsn, stage: k }; }
  // the order is closed: it leaves the board and Merchandise brings a new one
  const c = o.fsn.slice(3, 5); let n = ST.next[c]; while (ST.orders.some((y) => y.fsn === "YAI" + c + n)) n = n > 98 ? 10 : n + 1;
  set({ next: { ...ST.next, [c]: n > 98 ? 10 : n + 1 }, orders: [...ST.orders.filter((y) => y !== o), mk(c + n, "alloc", "wait", 0)] });
  return null;
};
/** One line for the PA and the page. */
export const samSummary = () => { const c = columns(ST.orders), late = ST.orders.filter((o) => o.status === "late"); return "SAM flow, " + ST.orders.length + " orders: " + c.map((s) => s.title + " " + ST.orders.filter((o) => o.stage === s.k).length).join(", ") + "; late: " + (late.map((o) => o.fsn + " at " + stageBy(o.stage).title).join(", ") || "none"); };
export const samFacts = () => ({ total: ST.orders.length, stages: columns(ST.orders).map((c) => ({ title: c.title, orders: ST.orders.filter((o) => o.stage === c.k) })), late: ST.orders.filter((o) => o.status === "late").map((o) => o.fsn + " (" + stageBy(o.stage).title + ")") });
