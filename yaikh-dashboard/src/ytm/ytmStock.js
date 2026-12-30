// YTM stock ledger — Needle Control, Spare Parts and Purchase share this ONE book (Gamini 2026-12-29, "YTM Foundation").
// Pure rules on a plain "book" { mm, needles, repairs, machines }: the pages run them on the visitor's own demo data
// (localStorage), the guided demo runs them on a fresh copy, so replaying the story never touches the visitor's stock.
//   · stock lives in bins; an item's on-hand is the sum of its bins (needleStock / spares .qty is only a mirror of it)
//   · only a confirmed issue, an accepted GRN quantity or a transfer moves stock — PR, approval and PO never do
//   · every posting carries a key: the same key twice posts once
// The rules follow the supervisor's review file; its five questions are not answered yet, so they are demo rules.
import { SUB } from "./ytmSeed";

export const WH = "WH-01";
export const RACKS = [["N", "Needle Control", "needle"], ["S", "Spare Parts", "spare"]];
export const NEEDLE_PRICE = 0.18;
// item → name in Khmer / Chinese, min, max, machine subtypes it fits (prefixes), picture
const IT = (km, zh, min, max, fits, pic, bin0) => ({ km, zh, min, max, fits, pic, bin0 });
const LS = ["SGLS", "SGZZ"], OL = ["SGOL"], SG = ["SG"];
export const ITEM = {
  "ND-DB11": IT("ម្ជុល DBx1 #11", "机针 DBx1 #11", 50, 200, LS, "needle"), "ND-DB14": IT("ម្ជុល DBx1 #14", "机针 DBx1 #14", 30, 150, LS, "needle"),
  "ND-DB16": IT("ម្ជុល DBx1 #16", "机针 DBx1 #16", 25, 120, LS, "needle"), "ND-DC11": IT("ម្ជុល DCx27 #11", "机针 DCx27 #11", 15, 100, OL, "needle"),
  "ND-DC14": IT("ម្ជុល DCx27 #14", "机针 DCx27 #14", 20, 100, OL, "needle"), "ND-DP16": IT("ម្ជុល DPx5 #16", "机针 DPx5 #16", 20, 80, ["SGOT-B", "SGAT"], "needle"),
  "ND-UY11": IT("ម្ជុល UYx128GAS #11", "机针 UYx128GAS #11", 100, 400, ["SGCS", "SGOT-4N"], "needle", "A5-01"), "ND-TV14": IT("ម្ជុល TVx7 #14", "机针 TVx7 #14", 40, 150, ["SGOT-MN", "SGDC"], "needle", "A5-02"),
  "SP-001": IT("ក្បាលត្រឡុក", "旋梭", 10, 40, LS, "hook"), "SP-002": IT("ស្រោមបូប៊ីន", "梭壳", 20, 80, LS, "bobbin"), "SP-003": IT("បូប៊ីន", "梭芯", 200, 800, LS, "bobbin", "A1-03"),
  "SP-004": IT("ជើងសង្កត់ក្រណាត់", "压脚", 15, 50, LS, "foot"), "SP-005": IT("បន្ទះម្ជុល", "针板", 8, 30, LS, "plate"), "SP-006": IT("ធ្មេញរុញក្រណាត់", "送布牙", 5, 30, SG, "feed"),
  "SP-007": IT("លូពើ អ៊ូវឡុក", "弯针", 6, 20, OL, "looper", "A2-03"), "SP-008": IT("កាំបិតលើ", "上刀", 4, 24, OL, "knife"), "SP-009": IT("កាំបិតក្រោម", "下刀", 6, 24, OL, "knife", "A3-01"),
  "SP-010": IT("រ៉ឺស័រតឹងអំបោះ", "夹线弹簧", 40, 150, SG, "spring", "A3-02"), "SP-011": IT("ដងទាញអំបោះ", "挑线杆", 5, 20, SG, "hook", "A3-03"), "SP-012": IT("ប្រអប់បញ្ជាម៉ូទ័រ Servo", "伺服电机控制箱", 2, 6, SG, "box", "A3-04"),
  "SP-013": IT("ខ្សែពាន V", "三角皮带", 10, 40, ["CG"], "spring", "A4-01"), "SP-014": IT("ឈុតកៅស៊ូទប់ប្រេង", "油封套件", 10, 40, SG, "spring", "A4-02"), "SP-015": IT("ប្រេងម៉ាស៊ីនដេរ", "缝纫机油", 20, 60, [""], "oil", "A4-03"),
  "SP-016": IT("ផ្លែកាំបិតកាត់", "裁刀片", 5, 20, ["CG"], "knife", "A4-04"), "SP-017": IT("លូពើ ម៉ាស៊ីនអូស", "冚车弯针", 2, 8, ["SGCS"], "looper", "A2-04"),
};
// WH-01, front view, top level (03) first: item, pieces. The 18 addresses are the review file's demo addresses.
const PLAN = {
  N: [["ND-DC11", 48], ["ND-DC14", 38], ["", 0], ["ND-DB11", 12], ["ND-DB11", 8], ["ND-DB14", 75], ["ND-DB16", 40], ["ND-DP16", 0], ["", 0]],
  S: [["SP-001", 14], ["SP-002", 32], ["", 0], ["SP-005", 6], ["SP-005", 0], ["SP-004", 18], ["SP-006", 3], ["SP-008", 0], ["", 0]],
};
const CAP = { N: 300, S: 100 };
export const PEOPLE = {
  controller: "Sok Dalin", storekeeper: "Nou Chantha", manager: "Keo Sokha", buyer: "Lay Sovann", qa: "Srey Leakhena", supervisor: "Meas Davy",
};
export const ROLE_NAME = { controller: "Needle controller", storekeeper: "Storekeeper", manager: "Manager", buyer: "Buyer", qa: "QA", supervisor: "Line supervisor", mechanic: "Mechanic" };
export const CLOSED = ["Received", "Rejected", "Cancelled"];

/** What went wrong, in words the page shows (translated with the rest of YTM). */
export const ERR = {
  qty: "Enter a whole number above zero.", sum: "Delivered must equal accepted + rejected.", over: "That is more than the PO still has to receive.", noPo: "This PO is not open for receiving.",
  poItem: "This item is not on the PO.", itemMismatch: "The scanned item does not match the PO line.", noBin: "Scan or pick a bin first.", unknownBin: "This bin is not in WH-01.", wrongWh: "This label belongs to another warehouse.",
  badQr: "This is not a YTM bin label.", wrongRack: "Wrong rack: needles go in rack N, spare parts in rack S.", otherItem: "This bin already holds another item.", emptyBin: "There is no item in this bin.",
  short: "Not enough stock in this bin.", full: "The bin has no room for that many.", sameBin: "Pick two different bins.", noTicket: "Pick an open repair ticket.", noFit: "This part does not fit the machine on the ticket.",
  needleFit: "This needle does not fit the machine.", noMachine: "Pick the machine first.", role: "This role may not do this step.", ownPr: "The person who asked cannot approve it.", status: "This step is already done.",
  covered: "Already covered: the open requests and orders fill the need.", price: "Enter the supplier, price and delivery date.", hold: "This case is on hold until QA and the supervisor both sign.", reason: "Write why the goods were rejected.",
  reserved: "The rest of this part is bagged for another mechanic.", badCode: "This QR code belongs to another bag.", partName: "Write the part name.",
  repeat: "Already posted once — nothing was added.",
};
const bad = (err) => ({ err });
const whole = (n) => Number.isInteger(n) && n > 0;
const int0 = (n) => Number.isInteger(n) && n >= 0;

// ---------- reading the book ----------
export const bin = (mm, code) => mm.wh.bins.find((b) => b.code === code) || null;
export const binsOf = (mm, item) => mm.wh.bins.filter((b) => b.item === item);
export const onHand = (mm, item) => binsOf(mm, item).reduce((a, b) => a + b.qty, 0);
/** Pieces bagged by the shop and not picked up yet (still on hand, no longer free). */
export const reserved = (mm, item, but = "") => mm.wh.reqs.filter((r) => r.item === item && r.status === "Prepared" && r.id !== but).reduce((a, r) => a + r.qty, 0);
export const freeOf = (mm, item, but = "") => onHand(mm, item) - reserved(mm, item, but);
/** Requests the shop still has to finish. */
export const REQ_OPEN = ["Requested", "Waiting Spare Part", "Prepared"];
export const itemOf = (mm, code) => mm.needleStock.find((p) => p.code === code) || mm.spares.find((p) => p.code === code) || null;
export const isNeedle = (code) => String(code).startsWith("ND-");
export const rackFor = (code) => (isNeedle(code) ? "N" : "S");
export const unitOf = (mm, code) => { const p = itemOf(mm, code); return (p && p.unit) || "pc"; };
export const catalogue = (mm, cat) => [...(cat !== "spare" ? mm.needleStock : []), ...(cat !== "needle" ? mm.spares : [])];
export const left = (it) => Math.max(0, it.qty - (it.acc || 0));
/** Pieces already asked for or ordered and not received yet; each PR line counts once, before and after it becomes a PO. */
export const coverage = (mm, code) => mm.prs.filter((p) => !CLOSED.includes(p.status)).reduce((a, p) => a + p.items.filter((i) => i.code === code).reduce((x, i) => x + left(i), 0), 0);
export function need(mm, code) {
  const p = itemOf(mm, code); const qty = onHand(mm, code); const cov = coverage(mm, code); const low = qty < p.min;
  return { code, name: p.name, qty, min: p.min, max: p.max, unit: p.unit || "pc", cov, low, suggest: low ? Math.max(0, p.max - qty - cov) : 0, room: Math.max(0, p.max - qty - cov) };
}
export const shortages = (mm, cat) => catalogue(mm, cat).map((p) => need(mm, p.code)).filter((n) => n.low);
/** empty (no item) · out (item, 0 here) · low (warehouse total under the minimum) · normal */
export function binState(mm, b) { if (!b.item) return "empty"; if (!b.qty) return "out"; const p = itemOf(mm, b.item); return onHand(mm, b.item) < p.min ? "low" : "normal"; }
export const STATE_LABEL = { normal: "In stock", low: "Low", out: "Out of stock", empty: "Empty bin" };
export const fitsMachine = (code, m) => !!m && (ITEM[code] || { fits: [] }).fits.some((f) => m.sub.startsWith(f));
export const needlesFor = (mm, m) => mm.needleStock.filter((p) => fitsMachine(p.code, m));
export const partsFor = (mm, m) => mm.spares.filter((p) => fitsMachine(p.code, m));
export const binText = (code) => { const [r, l, s] = code.split("-"); return { r, l, s }; };
const norm = (x) => String(x || "").toLowerCase().replace(/[\s#./_-]/g, "");
/** Search by item code, name, size, Khmer / English / Chinese name, bin address or state. */
export function binMatches(mm, b, q) {
  const k = norm(q); if (!k) return true; const p = b.item ? itemOf(mm, b.item) : null; const x = ITEM[b.item] || {};
  return [b.code, WH + b.code, b.item, p && p.name, p && p.use, x.km, x.zh, STATE_LABEL[binState(mm, b)]].some((v) => norm(v).includes(k));
}
export const movesOf = (mm, f) => mm.wh.moves.filter((m) => (!f.bin || m.from === f.bin || m.to === f.bin) && (!f.item || m.item === f.item));

// ---------- labels ----------
export const binQr = (code) => `YTM:BIN:${WH}:${code}`;
/** A scanned or typed text → { code } of one of the 18 bins, or { err }. The text is only read, never run or opened. */
export function readBin(mm, text) {
  const t = String(text || "").trim().toUpperCase(); if (!t) return bad("noBin");
  let code = t;
  if (t.includes(":")) { const m = t.match(/^YTM:BIN:([A-Z0-9-]{2,12}):([A-Z]-\d{2}-\d{2})$/); if (!m) return bad("badQr"); if (m[1] !== WH) return bad("wrongWh"); code = m[2]; }
  else if (!/^[A-Z]-?\d{2}-?\d{2}$/.test(t)) return bad("badQr");
  else code = t.replace(/^([A-Z])-?(\d{2})-?(\d{2})$/, "$1-$2-$3");
  const b = bin(mm, code); return b && b.wh === WH ? { code } : bad("unknownBin");
}

// ---------- posting ----------
export const num = (mm, k) => { mm.wh.seq[k] = (mm.wh.seq[k] || 0) + 1; return mm.wh.seq[k]; };
const pad = (n, w = 4) => String(n).padStart(w, "0");
export function nextPr(mm) { const n = mm.prs.reduce((a, p) => { const m = /^PR-(\d{4})$/.exec(p.id); return m ? Math.max(a, +m[1]) : a; }, 100) + 1; return pad(n); }
/** needleStock.qty and spares.qty / .bin follow the bins (the hub, the exports and the YTM PA read them). */
export function mirror(mm) { catalogue(mm).forEach((p) => { p.qty = onHand(mm, p.code); const bs = binsOf(mm, p.code); if (bs.length) p.bin = bs.map((b) => b.code).join(", "); }); return mm; }
const canHold = (b, item, qty) => {
  if (!b) return "unknownBin"; if (b.item && b.item !== item) return "otherItem"; if (b.wh === WH && b.rack !== rackFor(item)) return "wrongRack";
  return b.cap && b.qty + qty > b.cap ? "full" : "";
};
/** All-or-nothing: every bin is checked first, then all change together with one movement record. */
function post(mm, { op, item, qty, from, to, ref, by, role, at, link }) {
  const a = from ? bin(mm, from) : null; const b = to ? bin(mm, to) : null;
  if (from) { if (!a) return bad("unknownBin"); if (!a.item) return bad("emptyBin"); if (a.item !== item) return bad("otherItem"); if (a.qty < qty) return bad("short"); }
  if (to) { const e = canHold(b, item, qty); if (e) return bad(e); }
  const t0 = onHand(mm, item); const m = { id: "SM-" + pad(num(mm, "SM")), at: at || Date.now(), op, item, qty, unit: unitOf(mm, item), from: from || "", to: to || "", ref, link: link || "", by, role, bal: {} };
  if (a) { m.bal[from] = [a.qty, a.qty - qty]; a.qty -= qty; }
  if (b) { m.bal[to] = [b.qty, b.qty + qty]; b.item = item; b.qty += qty; }
  m.total = [t0, onHand(mm, item)]; mm.wh.moves.unshift(m); mirror(mm); return { move: m };
}
/** Runs a posting once per key: a double tap or a repeated scan gets the first answer back and changes nothing. */
export const once = (mm, key, fn) => { if (key && mm.wh.keys[key]) return { err: "repeat", dup: true, id: mm.wh.keys[key] }; const r = fn(); if (!r.err && key) { mm.wh.keys[key] = r.id || (r.move && r.move.id); const ks = Object.keys(mm.wh.keys); if (ks.length > 400) delete mm.wh.keys[ks[0]]; } return r; };

// ---------- 1 · needles ----------
export const OLD = { first: "None (first issue)", whole: "Blunt — whole needle", broken: "Broken — all pieces found", missing: "Broken — piece missing" };
/** Issue or exchange one needle. A missing piece opens a Hold: nothing leaves the store until QA and the supervisor sign. */
export function issueNeedle(bk, { key, machine, operator, item, kind, from, by = PEOPLE.controller, at }) {
  const { mm } = bk; const m = bk.machines.find((x) => x.no === machine); if (!m) return bad("noMachine"); if (!fitsMachine(item, m)) return bad("needleFit");
  return once(mm, key, () => {
    const p = itemOf(mm, item); const missing = kind === "missing"; const t = at || Date.now(); let mv = null;
    if (!missing) { const b = from && bin(mm, from); if (!b) return bad("noBin"); if (b.item !== item) return bad(b.item ? "otherItem" : "emptyBin"); if (b.qty < 1) return bad("short"); }
    const id = "NI-" + pad(num(mm, "NI"));
    if (!missing) { mv = post(mm, { op: "Issue", item, qty: 1, from, ref: id, link: machine, by, role: "controller", at: t }); if (mv.err) return mv; }
    const rec = { id, at: t, building: m.building, line: m.line, station: m.station, machine, operator, needle: p.name, item, kind: kind === "first" ? "New issue" : "Exchange", old: OLD[kind], status: missing ? "Quarantine" : "OK", by, move: mv ? mv.move.id : "", ...(missing ? { sign: {}, needs: true } : {}) };
    mm.issues.unshift(rec);
    if (kind === "broken" || missing) bk.needles.unshift({ id: "BN-" + id.slice(3), machine, line: m.line, station: m.station, at: t, pieces: missing ? "Piece missing — on hold" : "All pieces found", reporter: operator, mechanic: by, qc: PEOPLE.qa, issue: id });
    return { id, rec, move: mv && mv.move, hold: missing };
  });
}
/** QA and the line supervisor sign separately; the hold opens only with both. Nobody else and nothing automatic clears it. */
export function signHold(bk, { id, role, at }) {
  const r = bk.mm.issues.find((x) => x.id === id); if (!r || r.status !== "Quarantine") return bad("status"); if (!["qa", "supervisor"].includes(role)) return bad("role");
  r.sign = { ...(r.sign || {}), [role]: { by: PEOPLE[role], at: at || Date.now() } };
  if (r.sign.qa && r.sign.supervisor) { r.status = "OK"; r.old = "Broken — piece found after metal detection"; const b = bk.needles.find((x) => x.issue === id); if (b) b.pieces = "Found after metal detection"; }
  return { id, rec: r };
}
/** After a cleared hold the operator still has no needle: this issues it (once). */
export function issueAfterHold(bk, { key, id, from, at }) {
  const r = bk.mm.issues.find((x) => x.id === id); if (!r) return bad("status"); if (r.status === "Quarantine") return bad("hold"); if (!r.needs || r.move) return bad("status");
  return once(bk.mm, key, () => { const mv = post(bk.mm, { op: "Issue", item: r.item, qty: 1, from, ref: r.id, link: r.machine, by: PEOPLE.controller, role: "controller", at }); if (mv.err) return mv; r.move = mv.move.id; r.needs = false; return { id: r.id, move: mv.move }; });
}

// ---------- 2 · spare parts ----------
const openTicket = (bk, id) => bk.repairs.find((r) => r.id === id && r.status !== "Completed");
function partCheck(bk, { ticket, item, qty }) {
  const t = openTicket(bk, ticket); if (!t) return "noTicket"; if (!itemOf(bk.mm, item)) return "poItem"; if (!fitsMachine(item, bk.machines.find((m) => m.no === t.machine))) return "noFit"; return whole(qty) ? "" : "qty";
}
/** The mechanic asks for a part on a repair ticket. No stock → the ticket waits for the part. */
export function requestPart(bk, { key, ticket, item, qty, at }) {
  const e = partCheck(bk, { ticket, item, qty }); if (e) return bad(e); const t = openTicket(bk, ticket);
  return once(bk.mm, key, () => { const out = freeOf(bk.mm, item) < qty; const id = "RQ-" + pad(num(bk.mm, "RQ")); bk.mm.wh.reqs.unshift({ id, at: at || Date.now(), ticket, machine: t.machine, item, name: itemOf(bk.mm, item).name, qty, by: t.mechanic || "Ouk Piseth", status: out ? "Waiting Spare Part" : "Requested" }); if (out) t.waitingPart = at || Date.now(); return { id, out }; });
}
/** The storekeeper confirms: stock goes down by the confirmed quantity and the movement carries the ticket. The repair itself stays open. */
export function issuePart(bk, { key, ticket, item, qty, from, req, by = PEOPLE.storekeeper, at }) {
  const e = partCheck(bk, { ticket, item, qty }); if (e) return bad(e); if (!from) return bad("noBin"); const t = openTicket(bk, ticket);
  return once(bk.mm, key, () => {
    const r = req ? bk.mm.wh.reqs.find((x) => x.id === req) : bk.mm.wh.reqs.find((x) => x.ticket === ticket && x.item === item && REQ_OPEN.includes(x.status));
    if (req && (!r || !REQ_OPEN.includes(r.status))) return bad("status"); if (onHand(bk.mm, item) >= qty && freeOf(bk.mm, item, r ? r.id : "") < qty) return bad("reserved");
    const id = "SI-" + pad(num(bk.mm, "SI")); const mv = post(bk.mm, { op: "Issue", item, qty, from, ref: ticket, link: id, by, role: "storekeeper", at }); if (mv.err) return mv;
    bk.mm.spareOut.unshift({ id, at: at || Date.now(), code: item, name: itemOf(bk.mm, item).name, qty, ticket, machine: t.machine, by: t.mechanic || "Ouk Piseth", move: mv.move.id, bin: from });
    if (r) { r.status = "Issued"; r.move = mv.move.id; r.doneAt = at || Date.now(); } if (t.waitingPart && !bk.mm.wh.reqs.some((x) => x.ticket === ticket && x.status === "Waiting Spare Part")) t.waitingPart = null;
    return { id, move: mv.move };
  });
}
export function dropRequest(bk, { id }) { const r = bk.mm.wh.reqs.find((x) => x.id === id); if (!r || r.status === "Issued") return bad("status"); r.status = "Rejected"; const t = openTicket(bk, r.ticket); if (t && !bk.mm.wh.reqs.some((x) => x.ticket === r.ticket && x.status === "Waiting Spare Part")) t.waitingPart = null; return { id }; }

// ---------- 3 · low stock → PR → approval → PO ----------
/** Raise a PR. Stock items are limited to what still fills the shelf, so one need is never asked for twice. */
export function raisePr(bk, { key, items, reason = "", required = "", ticket = "", supplier = "", source = "Request", by = PEOPLE.storekeeper, kind, price, at }) {
  const { mm } = bk; if (!items.length) return bad("covered");
  for (const i of items) { if (!whole(i.qty)) return bad("qty"); if (itemOf(mm, i.code) && i.qty > need(mm, i.code).room) return bad("covered"); }
  return once(mm, key, () => {
    const id = "PR-" + nextPr(mm); const lines = items.map((i) => { const p = itemOf(mm, i.code); return { code: i.code, name: p ? p.name : i.name, qty: i.qty, price: i.price ?? price ?? (p && p.price) ?? NEEDLE_PRICE, had: p ? onHand(mm, i.code) : undefined, min: p ? p.min : undefined }; });
    mm.prs.unshift({ id, at: at || Date.now(), kind: kind || (isNeedle(items[0].code) ? "Needle" : "Spare part"), supplier, items: lines, status: "PR Raised", po: "", by, reason, required, ticket, source, log: [{ at: at || Date.now(), what: "PR sent for approval", by }] });
    return { id };
  });
}
export function decidePr(bk, { id, action, role, by = PEOPLE[role], note = "", at }) {
  const p = bk.mm.prs.find((x) => x.id === id); if (!p) return bad("status"); if (role !== "manager") return bad("role");
  const ok = p.status === "PR Raised" || (p.status === "Approved" && action === "reject"); if (!ok) return bad("status"); if (action === "approve" && p.by === by) return bad("ownPr");
  p.status = { approve: "Approved", return: "Returned", reject: "Rejected" }[action]; p.note = note; (p.log = p.log || []).push({ at: at || Date.now(), what: { approve: "Approved", return: "Returned for a change", reject: "Rejected" }[action], by, note }); return { id };
}
export function resubmitPr(bk, { id, qtys, by = PEOPLE.storekeeper, at }) {
  const p = bk.mm.prs.find((x) => x.id === id); if (!p || p.status !== "Returned") return bad("status");
  for (let k = 0; k < p.items.length; k += 1) { const i = p.items[k]; if (!whole(qtys[k])) return bad("qty"); if (itemOf(bk.mm, i.code) && qtys[k] > need(bk.mm, i.code).room + i.qty) return bad("covered"); }
  p.items.forEach((i, k) => { i.qty = qtys[k]; }); p.status = "PR Raised"; (p.log = p.log || []).push({ at: at || Date.now(), what: "Changed and sent again", by }); return { id };
}
export function issuePo(bk, { id, role, supplier, prices, eta, by = PEOPLE.buyer, at }) {
  const p = bk.mm.prs.find((x) => x.id === id); if (!p || p.status !== "Approved") return bad("status"); if (role !== "buyer") return bad("role");
  if (!supplier || !eta || !prices.every((v) => Number(v) > 0)) return bad("price");
  p.supplier = supplier; p.eta = eta; p.items.forEach((i, k) => { i.price = Number(prices[k]); }); p.po = "PO-" + p.id.split("-").pop(); p.status = "PO Issued"; (p.log = p.log || []).push({ at: at || Date.now(), what: "PO issued", by }); return { id, po: p.po };
}
/** Cancels only what has not arrived; accepted goods stay in stock and the need counts as open again. */
export function cancelPo(bk, { id, role, by = PEOPLE.buyer, at }) {
  const p = bk.mm.prs.find((x) => x.id === id); if (!p || !["PO Issued"].includes(p.status)) return bad("status"); if (role !== "buyer") return bad("role");
  p.status = "Cancelled"; (p.log = p.log || []).push({ at: at || Date.now(), what: "PO cancelled", by }); return { id };
}

// ---------- 4 · receiving (GRN) ----------
export function receive(bk, { key, po, item, scanned, delivered, accepted, rejected, reason = "", to, by = PEOPLE.storekeeper, at }) {
  const { mm } = bk; const p = mm.prs.find((x) => x.po === po); if (!p || p.status !== "PO Issued") return key && mm.wh.keys[key] ? { err: "repeat", dup: true } : bad("noPo");
  const l = p.items.find((i) => i.code === item); if (!l) return bad("poItem"); if (scanned !== undefined && String(scanned).trim().toUpperCase() !== item) return bad("itemMismatch");
  if (!whole(delivered) || !int0(accepted) || !int0(rejected)) return bad("qty"); if (delivered !== accepted + rejected) return bad("sum");
  return once(mm, key, () => {
    if (delivered > left(l)) return bad("over"); if (rejected && !reason) return bad("reason"); const stock = !!itemOf(mm, item); let mv = null;
    if (accepted && stock) { if (!to) return bad("noBin"); const e = canHold(bin(mm, to), item, accepted); if (e) return bad(e); }
    const id = "GRN-" + pad(num(mm, "GRN"), 2);
    if (accepted && stock) { mv = post(mm, { op: "Receive", item, qty: accepted, to, ref: id, link: po, by, role: "storekeeper", at }); if (mv.err) return mv; }
    l.acc = (l.acc || 0) + accepted; l.rej = (l.rej || 0) + rejected; const rest = left(l);
    mm.wh.grns.unshift({ id, at: at || Date.now(), po, pr: p.id, item, name: l.name, delivered, accepted, rejected, reason, to: accepted ? to : "", by, left: rest, move: mv ? mv.move.id : "" });
    if (p.items.every((i) => left(i) === 0)) p.status = "Received"; (p.log = p.log || []).push({ at: at || Date.now(), what: "Goods received", by, note: id });
    return { id, move: mv && mv.move, left: rest };
  });
}

// ---------- 5 · transfer ----------
export function transfer(bk, { key, from, to, qty, by = PEOPLE.storekeeper, at }) {
  const { mm } = bk; if (!from || !to) return bad("noBin"); if (from === to) return bad("sameBin"); if (!whole(qty)) return bad("qty"); const a = bin(mm, from); const b = bin(mm, to); if (!a || !b) return bad("unknownBin"); if (a.wh !== b.wh) return bad("wrongWh"); if (!a.item) return bad("emptyBin");
  return once(mm, key, () => { const id = "TR-" + pad(num(mm, "TR")); const r = post(mm, { op: "Transfer", item: a.item, qty, from, to, ref: id, by, role: "storekeeper", at }); return r.err ? r : { id, move: r.move }; });
}

/** The whole paper trail of one PR: shortage → PR → decision → PO → GRNs → stock movements. */
export function trail(mm, p) {
  const out = []; const l = p.items[0];
  if (l && l.had !== undefined && l.min !== undefined && l.had < l.min) out.push({ k: "short", doc: l.code, text: `${l.had} < ${l.min}`, at: p.at });
  (p.log || []).forEach((x) => { if (x.what !== "Goods received") out.push({ k: "step", doc: x.what === "PO issued" ? p.po : p.id, what: x.what, by: x.by, at: x.at, note: x.note }); });
  mm.wh.grns.filter((g) => g.pr === p.id).slice().reverse().forEach((g) => out.push({ k: "grn", doc: g.id, what: "Goods received", by: g.by, at: g.at, note: `+${g.accepted}${g.rejected ? " / −" + g.rejected : ""}`, move: g.move, to: g.to }));
  return out;
}

// ---------- the opening book ----------
const openBins = (over = {}) => {
  const bins = []; Object.entries(PLAN).forEach(([rack, xs]) => xs.forEach(([item, qty], i) => { const code = `${rack}-0${3 - Math.floor(i / 3)}-0${(i % 3) + 1}`; bins.push({ code, wh: WH, rack, item, qty: over[code] ?? qty, cap: CAP[rack] }); }));
  return bins;
};
/** The visitor's book: the review file's stock after its two example issues, with its PO for 24 needle plates open. */
export function openBook(mm, bk, t0, names) {
  const H = 3600000; const D = 864e5;
  mm.wh = { v: 1, bins: openBins(), moves: [], grns: [], reqs: [], keys: {}, seq: { NI: 100, SI: 100 } };
  catalogue(mm).forEach((p) => { const x = ITEM[p.code]; p.min = x.min; p.max = x.max; p.unit = p.unit || "pc"; if (x.bin0) mm.wh.bins.push({ code: x.bin0, wh: "Store A", rack: "", item: p.code, qty: p.qty }); });
  const hist = (item, from, a, ref, link, by, role, h) => mm.wh.moves.unshift({ id: "SM-" + pad(num(mm, "SM")), at: t0 + h * H, op: "Issue", item, qty: 1, unit: "pc", from, to: "", ref, link, by, role, bal: { [from]: [a, a - 1] }, total: item === "ND-DB11" ? [21, 20] : [7, 6] });
  const ls = (r) => fitsMachine("SP-005", bk.machines.find((m) => m.no === r.machine)); const m0 = bk.machines.find((m) => m.sub === "SGLS-1N" && m.line === "Line 1") || bk.machines.find((m) => m.sub === "SGLS-1N");
  if (m0 && mm.issues[0]) { Object.assign(mm.issues[0], { machine: m0.no, building: m0.building, line: m0.line, station: m0.station, needle: "DBx1 #11", item: "ND-DB11", kind: "Exchange", old: OLD.whole, status: "OK" }); hist("ND-DB11", "N-02-01", 13, mm.issues[0].id, m0.no, PEOPLE.controller, "controller", 7.5); }
  const out = mm.spareOut.find((x) => x.code === "SP-005") || (() => { const r = bk.repairs.find(ls); const row = r && { id: "SI-0100", at: t0 + 8 * H, code: "SP-005", name: itemOf(mm, "SP-005").name, qty: 1, ticket: r.id, machine: r.machine, by: r.mechanic || names.mech }; if (row) mm.spareOut.unshift(row); return row; })();
  if (out) hist("SP-005", "S-02-01", 7, out.ticket, out.id, PEOPLE.storekeeper, "storekeeper", 8);
  const pr = (n, d, kind, supplier, items, status, by, extra = {}) => ({ id: "PR-" + n, at: t0 - d * D + 7 * H, kind, supplier, items: items.map(([code, qty, price, acc]) => ({ code, name: (itemOf(mm, code) || {}).name, qty, price, ...(acc ? { acc } : {}) })), status, po: ["PO Issued", "Received"].includes(status) ? "PO-" + n : "", by, source: "Low stock", log: [{ at: t0 - d * D + 7 * H, what: "PR sent for approval", by }, ...(status === "PR Raised" ? [] : [{ at: t0 - d * D + 9 * H, what: "Approved", by: PEOPLE.manager }]), ...(["PO Issued", "Received"].includes(status) ? [{ at: t0 - d * D + 11 * H, what: "PO issued", by: PEOPLE.buyer }] : [])], ...extra });
  const eta = (d) => new Date(t0 + d * D).toISOString().slice(0, 10); const sp5 = pr("0103", 2, "Spare part", names.sup[1], [["SP-005", 24, 7.5]], "PO Issued", PEOPLE.storekeeper, { eta: eta(2) }); Object.assign(sp5.items[0], { had: 6, min: 8 });
  const keep = mm.prs.filter((p) => !/^PR-010[1-4]$/.test(p.id));
  mm.prs = [...keep, pr("0105", 0, "Spare part", names.sup[0], [["SP-011", 10, 12]], "PR Raised", PEOPLE.storekeeper), pr("0104", 1, "Spare part", names.sup[4], [["SP-006", 27, 6]], "Approved", PEOPLE.storekeeper), sp5,
    pr("0102", 3, "Needle", names.sup[2], [["ND-DC14", 60, NEEDLE_PRICE]], "PO Issued", PEOPLE.controller, { eta: eta(1) }), pr("0101", 6, "Spare part", names.sup[0], [["SP-009", 12, 8, 12], ["SP-013", 15, 2.8, 15]], "Received", PEOPLE.storekeeper)];
  return mirror(mm);
}
/** The guided demo's own book: 21 needles DBx1 #11 and 7 needle plates, nothing ordered, one repair ticket. */
export function storyBook(needles, parts, machine, ticket) {
  const clone = (xs) => xs.map((x) => ({ ...x, min: ITEM[x.code].min, max: ITEM[x.code].max, unit: x.unit || "pc" }));
  const mm = { needleStock: clone(needles), spares: clone(parts), issues: [], spareOut: [], prs: [], wh: { v: 1, bins: openBins({ "N-02-01": 13, "S-02-01": 7 }), moves: [], grns: [], reqs: [], keys: {}, seq: {} } };
  mirror(mm); return { mm, needles: [], repairs: [{ ...ticket }], machines: [{ ...machine }] };
}
export const machineName = (m) => (m && SUB[m.sub] ? SUB[m.sub].en : "");
