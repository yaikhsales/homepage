// WM Soft — the spare parts shop beside the repair board (Gamini 2026-12-30). Pure rules on the same book as Spare Parts
// and Purchase (ytmStock.js), so a bag prepared here, a PO made here or goods received there show the same everywhere.
//   mechanic asks → shop bags it (Prepared, still on hand but reserved) → the mechanic scans the bag's QR → stock goes down
//   no stock → one-tap PO (urgent: machine down, no approval step) → the request and the repair ticket show "arriving"
// Catalogue: YM existing stock (the ledger), web-crawled parts (a made-up list: nothing is fetched from the internet in this
// demo) and the parts people add themselves (photo and text stay in this browser).
import { SUB, MECHANICS, LINE_SETUP, SUPPLIERS } from "./ytmSeed";
import { ITEM, PEOPLE, CLOSED, REQ_OPEN, NEEDLE_PRICE, bin, binsOf, onHand, freeOf, itemOf, left, need, num, nextPr, once, requestPart, issuePart, receive, fitsMachine, mirror } from "./ytmStock";

const DAY = 864e5;
const bad = (err) => ({ err });
export const SOURCES = [["stock", "YM Existing Stock"], ["web", "Web-Crawled Parts"], ["custom", "User-Added Custom Part"]];
/** Demo model numbers of the parts we keep. */
const MODEL = { "SP-001": "HK-LS-100", "SP-002": "BC-LS-201", "SP-003": "BB-AL-202", "SP-004": "PF-STD-310", "SP-005": "NP-LS-315", "SP-006": "FD-4R-320", "SP-007": "LP-OL-404", "SP-008": "KN-OL-U11", "SP-009": "KN-OL-L12", "SP-010": "TS-06-501", "SP-011": "TU-LS-505", "SP-012": "SV-BOX-550", "SP-013": "VB-M42", "SP-014": "OS-KIT-7", "SP-015": "OIL-10W-1L", "SP-016": "CB-8IN", "SP-017": "LP-CS-412" };
const W = (code, name, model, fits, pic, price) => ({ code, name, model, fits, pic, price, source: "web" });
export const WEB = [
  W("WB-01", "Looper — flat-seamer, upper", "LP-FS-61U", ["SGOT-4N"], "looper", 34), W("WB-02", "Looper — flat-seamer, lower", "LP-FS-61L", ["SGOT-4N"], "looper", 31),
  W("WB-03", "Looper — double chainstitch", "LP-DC-27", ["SGDC", "SGOT-MN"], "looper", 24), W("WB-04", "Presser foot — coverstitch", "PF-CS-340", ["SGCS"], "foot", 16),
  W("WB-05", "Needle plate — overlock", "NP-OL-318", ["SGOL"], "plate", 14), W("WB-06", "Needle plate — coverstitch", "NP-CS-319", ["SGCS"], "plate", 18),
  W("WB-07", "Button clamp", "BC-BNS-08", ["SGOT-BN"], "foot", 21), W("WB-08", "Bartack work clamp", "WC-BT-15", ["SGOT-BT"], "foot", 26),
  W("WB-09", "Thread trimmer knife", "KN-TR-77", ["SGLS", "SGOT"], "knife", 12), W("WB-10", "Presser foot — zigzag", "PF-ZZ-352", ["SGZZ"], "foot", 9),
];
export const modelOf = (mm, code) => { const p = itemOf(mm, code) || WEB.find((x) => x.code === code) || {}; return p.model || MODEL[code] || "—"; };
export const rackOf = (mm, code) => { const bs = binsOf(mm, code); return bs.length ? bs.slice().sort((a, b) => b.qty - a.qty).map((b) => b.code).join(", ") : ""; };

// ---------- parts that are not in our stock list yet ----------
/** The parts people added or ordered from the web list are in this visitor's book; the shared item table learns them here. */
export function registerParts(mm) { mm.spares.forEach((p) => { if (p.source) ITEM[p.code] = { km: p.name, zh: p.name, min: 0, max: 10, fits: p.fitList, pic: p.pic, photo: p.photo || "" }; }); }
function adopt(mm, p) {
  if (itemOf(mm, p.code)) return p.code;
  const n = num(mm, "XB"); mm.spares.push({ code: p.code, name: p.name, model: p.model, fits: (p.fits[0] || "SG").slice(0, 2) || "SG", fitList: p.fits, pic: p.pic, photo: p.photo || "", note: p.note || "", source: p.source, qty: 0, min: 0, max: 10, unit: "pc", price: p.price || 0, bin: "" });
  mm.wh.bins.push({ code: "B" + (1 + Math.floor((n - 1) / 9)) + "-" + String(((n - 1) % 9) + 1).padStart(2, "0"), wh: "Store A", rack: "", item: p.code, qty: 0 }); registerParts(mm); mirror(mm); return p.code;
}
const known = (mm, code) => { if (itemOf(mm, code)) return code; const w = WEB.find((x) => x.code === code); return w ? adopt(mm, w) : code; };
export const askPart = (bk, a) => { const t = bk.repairs.find((r) => r.id === a.ticket); const m = t && bk.machines.find((x) => x.no === t.machine); const w = WEB.find((x) => x.code === a.item); if (w && !(m && w.fits.some((f) => m.sub.startsWith(f)))) return bad("noFit"); return requestPart(bk, { ...a, item: known(bk.mm, a.item) }); };
/** "+ Add Missing Part": joins the list at zero stock; from a repair ticket it is asked for at once. */
export function addPart(bk, { key, name, model, note, photo, ticket, at }) {
  const nm = String(name || "").trim().slice(0, 60); if (!nm) return bad("partName"); const t = ticket && bk.repairs.find((r) => r.id === ticket); const m = t && bk.machines.find((x) => x.no === t.machine);
  return once(bk.mm, key, () => { const code = "CU-" + String(num(bk.mm, "CU")).padStart(2, "0"); adopt(bk.mm, { code, name: nm, model: String(model || "").trim().slice(0, 40), note: String(note || "").trim().slice(0, 200), photo, fits: m ? [m.sub] : [""], pic: "box", source: "custom" }); if (t) { const r = requestPart(bk, { ticket, item: code, qty: 1, at }); if (r.err) return r; } return { id: code }; });
}
export const partsForMachine = (mm, m) => { const own = mm.spares.filter((p) => fitsMachine(p.code, m)); return { own, web: WEB.filter((w) => !itemOf(mm, w.code) && w.fits.some((f) => m.sub.startsWith(f))) }; };

// ---------- where a part or a request stands (worked out from the book, so every page agrees) ----------
export const orderOf = (mm, code) => { const xs = mm.prs.filter((p) => !CLOSED.includes(p.status) && p.items.some((i) => i.code === code && left(i) > 0)); return xs.find((p) => p.status === "PO Issued") || xs[0] || null; };
const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const weekEnd = (t) => { const d = day0(t); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return d.getTime(); }; // Sunday of this week
export const thisWeek = (eta, now = Date.now()) => !!eta && new Date(eta + "T00:00:00").getTime() <= weekEnd(now);
/** Goods ordered now: three days on, but no later than Saturday; on a weekend, early next week. */
function etaFrom(now) { const d = day0(now); const sat = weekEnd(now) - DAY; const e = new Date(Math.min(d.getTime() + 3 * DAY, sat > d.getTime() ? sat : Infinity)); return e.getFullYear() + "-" + String(e.getMonth() + 1).padStart(2, "0") + "-" + String(e.getDate()).padStart(2, "0"); }
/** prep · bagged · picked · closed · po · pr · out · missing (never in our stock) */
export function partState(mm, code, qty = 1, but = "") {
  const p = itemOf(mm, code); if (p && freeOf(mm, code, but) >= qty) return { k: "prep" };
  const o = orderOf(mm, code); if (o) return o.status === "PO Issued" ? { k: "po", po: o.po, pr: o.id, eta: o.eta, week: thisWeek(o.eta) } : { k: "pr", pr: o.id };
  return { k: p && !p.source ? "out" : "missing" };
}
export function reqState(mm, r) { if (r.status === "Issued") return { k: "picked" }; if (r.status === "Prepared") return { k: "bagged" }; if (!REQ_OPEN.includes(r.status)) return { k: "closed" }; return partState(mm, r.item, r.qty, r.id); }
export const stateText = (x) => ({ prep: "Waiting Shop Prep", bagged: "Bagged — ready to pick up", picked: "Picked up", closed: "Cancelled", po: x.week ? "PO Created / Arriving This Week" : "PO Created / Arriving Later", pr: "Purchase request sent", out: "Out of Stock", missing: "Missing — not in our stock" }[x.k]);
/** Requests of repairs that are still open, newest first. */
export const queueOf = (s) => { const open = new Map(s.repairs.filter((r) => r.status !== "Completed").map((r) => [r.id, r])); return s.mm.wh.reqs.filter((q) => REQ_OPEN.includes(q.status) && open.has(q.ticket)).map((q) => ({ q, t: open.get(q.ticket), x: reqState(s.mm, q) })); };
/** What the shop has to act on now: bag it, or order it. */
export const toDo = (rows) => rows.filter((r) => ["prep", "out", "missing"].includes(r.x.k)).length;
export const waitingTickets = (s) => { const o = new Set(s.repairs.filter((r) => r.status === "Repairing" && r.waitingPart).map((r) => r.id)); queueOf(s).forEach((r) => { if (r.t.status === "Repairing") o.add(r.q.ticket); }); return o; };

// ---------- the shop's steps ----------
const reqOf = (bk, id) => bk.mm.wh.reqs.find((x) => x.id === id);
const codeFor = (id) => String((Number(String(id).replace(/\D/g, "")) * 7919 + 1234) % 9000 + 1000);
export const bagQr = (r) => `YTM:BAG:${r.id}:${r.code}`;
export function preparePart(bk, { id, by = PEOPLE.storekeeper, at }) {
  const r = reqOf(bk, id); if (!r || !["Requested", "Waiting Spare Part"].includes(r.status)) return bad("status"); if (freeOf(bk.mm, r.item) < r.qty) return bad("short");
  const b = binsOf(bk.mm, r.item).slice().sort((a, c) => c.qty - a.qty)[0]; if (!b || b.qty < r.qty) return bad("short");
  Object.assign(r, { status: "Prepared", from: b.code, code: codeFor(r.id), prepBy: by, prepAt: at || Date.now() }); return { id };
}
export function unbagPart(bk, { id }) { const r = reqOf(bk, id); if (!r || r.status !== "Prepared") return bad("status"); r.status = "Requested"; r.code = ""; return { id }; }
/** The mechanic scans the bag: the ledger issues the part from its bin and the repair ticket stops waiting. */
export function handOver(bk, { key, id, code, at }) {
  const r = reqOf(bk, id); if (r && r.status === "Issued" && key && bk.mm.wh.keys[key]) return { err: "repeat", dup: true }; if (!r || r.status !== "Prepared") return bad("status"); if (code !== r.code) return bad("badCode");
  const b = bin(bk.mm, r.from); const from = b && b.item === r.item && b.qty >= r.qty ? r.from : (binsOf(bk.mm, r.item).find((x) => x.qty >= r.qty) || {}).code;
  return issuePart(bk, { key, ticket: r.ticket, item: r.item, qty: r.qty, from, req: id, at });
}
/** One tap on "Create Purchase Order (PO)": an urgent order while a machine stands still. It says so in its paper trail. */
export function createPo(bk, { key, code: c0, qty = 1, ticket = "", by = PEOPLE.storekeeper, at }) {
  const { mm } = bk; const t = at || Date.now();
  return once(mm, key, () => {
    const code = known(mm, c0); const p = itemOf(mm, code); if (!p) return bad("poItem"); if (orderOf(mm, code)) return bad("covered");
    const n = need(mm, code); const q = Math.max(qty, n.suggest || (p.source ? qty : Math.min(3, n.room))); const id = "PR-" + nextPr(mm); const po = "PO-" + id.slice(3); const eta = etaFrom(t); const sup = SUPPLIERS[p.source === "web" ? 4 : 1].name;
    mm.prs.unshift({ id, at: t, kind: "Spare part", supplier: sup, items: [{ code, name: p.name, qty: q, price: p.price ?? NEEDLE_PRICE, had: onHand(mm, code), min: p.min }], status: "PO Issued", po, eta, by, reason: p.note || "Urgent — machine down", required: eta, ticket, source: "Breakdown", log: [{ at: t, what: "Urgent PO, no approval step", by }, { at: t, what: "PO issued", by }] });
    return { id, po, qty: q };
  });
}
/** The ordered goods are here: everything still to come goes into the part's bin (one GRN). */
export function goodsIn(bk, { key, code, at }) {
  const o = orderOf(bk.mm, code); if (!o || o.status !== "PO Issued") return bad("noPo"); const l = o.items.find((i) => i.code === code); const n = left(l); const b = binsOf(bk.mm, code)[0];
  return receive(bk, { key, po: o.po, item: code, delivered: n, accepted: n, rejected: 0, to: b && b.code, at });
}

// ---------- mechanics ----------
export const mechOf = (id) => MECHANICS.find((m) => m.id === id) || null;
export const assigned = (r) => mechOf(r.mechanicId) || mechOf(r.assignedId) || LINE_SETUP[r.line] || null;
/** The other machine this mechanic is repairing right now, if any. */
export const busyWith = (s, id, but) => s.repairs.find((r) => r.status === "Repairing" && r.mechanicId === id && r.id !== but) || null;
/** The nearest line mechanic who is free: same building first, then the closest line. */
export function freeMechanic(s, r) {
  const cur = (assigned(r) || {}).id; const n = (l) => Number(String(l).replace(/\D/g, "")) || 0; const bld = (LINE_SETUP[r.line] || {}).building;
  return Object.entries(LINE_SETUP).filter(([, m]) => m.id !== cur && !busyWith(s, m.id, r.id) && !s.repairs.some((x) => x.id !== r.id && x.status === "Waiting Repair" && (assigned(x) || {}).id === m.id))
    .sort((a, b) => (b[1].building === bld) - (a[1].building === bld) || Math.abs(n(a[0]) - n(r.line)) - Math.abs(n(b[0]) - n(r.line))).map(([line, m]) => ({ line, m }))[0] || null;
}
export function reassign(s, { id, to, by, at }) {
  const r = s.repairs.find((x) => x.id === id); const m = mechOf(to); if (!r || !m || r.status === "Completed") return bad("status"); const was = assigned(r);
  r.assignedId = m.id; if (r.status === "Repairing") { r.mechanic = m.name; r.mechanicId = m.id; } (r.moves = r.moves || []).push({ at: at || Date.now(), from: was ? was.name : "", to: m.name, by });
  ((s.mm && s.mm.wh && s.mm.wh.reqs) || []).forEach((q) => { if (q.ticket === id && REQ_OPEN.includes(q.status)) q.by = m.name; }); return { id };
}

/** The opening queue: the two repairs of the day that already asked for a part. */
export function openShop(bk) { bk.mm.shop = { v: 1 }; bk.repairs.filter((r) => r.part && r.status === "Repairing").forEach((r) => requestPart(bk, { ticket: r.id, item: r.part, qty: 1, at: r.arrivedAt + 6 * 60000 })); }
export const subName = (sub) => (SUB[sub] || {}).en || sub;
