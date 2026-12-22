/* Org chart engine for the demo — a port of mac.tl's OrgTree (yai-cloud web/src/apps/OrgTree.jsx:
 * buildTree + layout) so the yaikh.com chart reads exactly like the real one (Gamini 2026-12-17).
 * Levels sit in bands (gm → management → supervisory → leader → staff → worker); reporting lines are
 * derived from departments: a department head reports to the head of the nearest parent department
 * that has one (else the root); everyone else to the nearest higher level in their own department,
 * the head first, else spread evenly. Tidy tree: each boss centred over the reports; leaf people
 * stack per level in one column of small cards.
 * Unit shape: { people:[{id,name,title,level,deptId,tOrder?}], depts:[{id,name,side:"admin"|"production",parentId,headId}] }
 */
export const LV = ["corporate", "gm", "management", "supervisory", "leader", "staff", "worker"];
export const BAND = ["corporate", "gm", "management", "supervisory", "leader", "staff", "worker", "x"];
export const BAND_NAME = { corporate: "Corporate", gm: "General Management & Directors", management: "Management", supervisory: "Supervisory", leader: "Leader", staff: "Staff", worker: "Worker", x: "Other" };
export const BAND_KM = { corporate: "សាជីវកម្ម", gm: "គណៈគ្រប់គ្រង", management: "ការគ្រប់គ្រង", supervisory: "អ្នកត្រួតពិនិត្យ", leader: "ប្រធានក្រុម", staff: "បុគ្គលិក", worker: "កម្មករ", x: "ផ្សេងៗ" };
export const BAND_SHORT = { corporate: "Corp.", gm: "GM & Dir.", management: "Mgmt", supervisory: "Superv.", leader: "Leader", staff: "Staff", worker: "Worker", x: "Other" };
const rank = (p) => { const i = LV.indexOf(p?.level); return i < 0 ? 9 : i; };
const bandOf = (lv) => (BAND.includes(lv) ? lv : "x");

export const BW = 176, BH = 146, SH = 48, SG = 4, SP = 6, GX = 14, TG = 44, LEFT = 112, TOP = 14;
const DIMS = { BW, BH, SH, SG, SP, GX, TG, LEFT, TOP };

export function buildTree(u) {
  const byId = new Map(u.people.map((p) => [p.id, p]));
  const dById = new Map(u.depts.map((x) => [x.id, x]));
  const dIdx = new Map(u.depts.map((x, i) => [x.id, i]));
  const headOf = (x) => (x?.headId && byId.has(x.headId) ? x.headId : null);
  const tops = u.depts.filter((x) => !x.parentId || !dById.has(x.parentId));
  const root = tops.map(headOf).filter(Boolean).map((id) => byId.get(id)).sort((a, b) => rank(a) - rank(b))[0]
    || [...u.people].filter((p) => p.deptId).sort((a, b) => rank(a) - rank(b))[0];
  if (!root) return null;
  const co = u.people.filter((p) => p.id !== root.id && p.deptId && p.deptId === root.deptId && p.level === root.level).map((p) => p.id);
  const coSet = new Set(co);
  const boss = new Map();
  const headBoss = (x) => {
    for (let p = x.parentId && dById.get(x.parentId); p; p = p.parentId && dById.get(p.parentId)) { const h = headOf(p); if (h) return h; }
    return root.id;
  };
  const headed = new Map();
  for (const x of u.depts) { const h = headOf(x); if (h && !headed.has(h)) headed.set(h, x); if (h && h !== root.id && !boss.has(h)) boss.set(h, headBoss(x)); }
  for (const x of u.depts) {
    const h = headOf(x);
    const members = u.people.filter((p) => p.deptId === x.id && p.id !== root.id && !coSet.has(p.id) && !boss.has(p.id))
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    const turn = {};
    for (const p of members) {
      const higher = [h && byId.get(h), ...members].filter((q) => q && q.id !== p.id && rank(q) < rank(p));
      if (!higher.length) { boss.set(p.id, h && h !== p.id ? h : headBoss(x)); continue; }
      const near = Math.max(...higher.map(rank));
      const near1 = higher.filter((q) => rank(q) === near);
      // Demo addition: same sewing line first (a line's workers sit under that line's leader).
      const sameLine = near1.filter((q) => q.line && q.line === p.line);
      const pool = near1.some((q) => q.id === h) ? [byId.get(h)] : sameLine.length ? sameLine : near1;
      turn[near] = (turn[near] ?? -1) + 1;
      boss.set(p.id, pool[turn[near] % pool.length].id);
    }
  }
  const side = (p) => (dById.get(p.deptId)?.side === "production" ? 1 : 0);
  const kids = new Map();
  for (const [id, b] of boss) { if (!kids.has(b)) kids.set(b, []); kids.get(b).push(id); }
  for (const [, list] of kids) list.sort((a, b) => {
    const A = byId.get(a), B = byId.get(b);
    return side(A) - side(B) || rank(A) - rank(B) || (dIdx.get(A.deptId) ?? 99) - (dIdx.get(B.deptId) ?? 99) || (A.tOrder ?? 999) - (B.tOrder ?? 999) || A.name.localeCompare(B.name);
  });
  const loose = u.people.filter((p) => p.id !== root.id && !coSet.has(p.id) && !boss.has(p.id)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const sideOf = (id) => dById.get(byId.get(id)?.deptId)?.side || null;
  return { root: root.id, co, byId, kids, boss, headed, loose, sideOf };
}

/** Everyone under `id` (inclusive). */
export function subtree(t, id) {
  const out = [];
  const q = [id];
  while (q.length) { const x = q.shift(); out.push(x); (t.kids.get(x) || []).forEach((k) => q.push(k)); }
  return out;
}

/** opts.fold: leaf stacks shrink to one "+N people" tile (mac.tl folds staff when a view has over 40).
 *  opts.dims: card sizes (the dark Master org chart uses smaller cards); opts.collapsed: Set of ids whose
 *  subtree is hidden (n.hidden = how many people are under it); opts.side: "admin" | "production" keeps
 *  only that side under the top box. */
export function layout(t, focus, opts = {}) {
  const { BW, BH, SH, SG, SP, GX, TG, LEFT, TOP } = { ...DIMS, ...(opts.dims || {}) }; // eslint-disable-line no-shadow
  const col = opts.collapsed;
  const kidsOf0 = (id) => t.kids.get(id) || [];
  const topId = focus || t.root;
  const kidsOf = (id) => (col && col.has(id) ? [] : id === topId && opts.side ? kidsOf0(id).filter((k) => t.sideOf(k) === opts.side) : kidsOf0(id));
  const under = (id) => subtree(t, id).length - 1;
  const lvOf = (id) => bandOf(t.byId.get(id)?.level);
  const make = (id) => {
    const out = []; const groups = new Map();
    for (const k of kidsOf(id)) {
      // folded: a leader whose team is only staff/workers sits in a stack like a leaf (its team count on the card)
      const leafLeader = opts.fold && lvOf(k) === "leader" && kidsOf(k).every((c) => !kidsOf(c).length && ["staff", "worker"].includes(lvOf(c)));
      if (col && col.has(k) && kidsOf0(k).length) { out.push({ kind: "box", id: k, level: lvOf(k), kids: [], hidden: under(k) }); continue; }
      if (kidsOf(k).length && !leafLeader) { out.push(make(k)); continue; }
      const lv = lvOf(k);
      if (!groups.has(lv)) { const g = { kind: "stack", ids: [], level: lv, kids: [] }; groups.set(lv, g); out.push(g); }
      groups.get(lv).ids.push(k);
    }
    const kids = out.map((o) => (o.kind !== "stack" ? o : opts.fold && (o.level === "staff" || o.level === "worker") ? { ...o, folded: true } : o.ids.length === 1 ? { kind: "box", id: o.ids[0], level: o.level, kids: [] } : o));
    return { kind: "box", id, level: lvOf(id), kids, hidden: col && col.has(id) ? under(id) : 0 };
  };
  const gmGroup = (kids) => ({ kind: "group", ids: [t.root, ...t.co], level: lvOf(t.root), kids });
  let top = make(focus || t.root);
  if (!focus && t.co.length) top = gmGroup(top.kids);
  const chain = []; for (let b = focus && t.boss.get(focus); b; b = t.boss.get(b)) chain.unshift(b);
  for (let i = chain.length - 1; i >= 0; i--) top = chain[i] === t.root && t.co.length ? gmGroup([top]) : { kind: "box", id: chain[i], level: lvOf(chain[i]), kids: [top] };
  const all = []; const q = [[top, null]];
  while (q.length) { const [n, p] = q.shift(); n.parent = p; all.push(n); for (const k of n.kids) q.push([k, n]); }
  // opts.maxRows: a long stack wraps into columns of at most maxRows cards (n.cols, n.rows)
  const MR = opts.maxRows || 0;
  const colsOf = (n) => (MR && !n.folded && n.ids.length > MR ? Math.ceil(n.ids.length / MR) : 1);
  const rowsOf = (n) => (n.folded ? 1 : Math.ceil(n.ids.length / colsOf(n)));
  const hOf = (n) => (n.kind === "stack" ? rowsOf(n) * SH + (rowsOf(n) - 1) * SG + 2 * SP : n.kind === "group" ? BH + 12 : BH);
  const wOf = (n) => (n.kind === "stack" ? colsOf(n) * BW + (colsOf(n) - 1) * SG + 2 * SP : n.kind === "group" ? n.ids.length * (BW + 8) + 4 : BW);
  for (const n of all) if (n.kind === "stack") { n.cols = colsOf(n); n.rows = rowsOf(n); }
  const bs = Object.fromEntries(BAND.map((b) => [b, 0]));
  for (let it = 0; it < 40; it++) {
    for (const n of all) n.tier = Math.max(bs[n.level], n.parent ? n.parent.tier + 1 : 0);
    let changed = false, cur = 0;
    for (const b of BAND) {
      const ts = all.filter((n) => n.level === b).map((n) => n.tier);
      if (!ts.length) continue;
      if (bs[b] < cur) { bs[b] = cur; changed = true; }
      cur = Math.max(...ts) + 1;
    }
    if (!changed) break;
  }
  const nT = Math.max(...all.map((n) => n.tier)) + 1;
  const th = Array(nT).fill(0); for (const n of all) th[n.tier] = Math.max(th[n.tier], hOf(n));
  const ty = []; let y = TOP; for (let i = 0; i < nT; i++) { ty[i] = y; if (th[i]) y += th[i] + TG; }
  const width = (n) => { n.kw = n.kids.reduce((a, k) => a + width(k), 0) + GX * Math.max(0, n.kids.length - 1); n.w = Math.max(wOf(n), n.kw); return n.w; };
  width(top);
  const place = (n, x0) => {
    let x = x0 + (n.w - n.kw) / 2;
    for (const k of n.kids) { place(k, x); x += k.w + GX; }
    n.cx = n.kids.length ? (n.kids[0].cx + n.kids[n.kids.length - 1].cx) / 2 : x0 + n.w / 2;
    n.bw = wOf(n); n.h = hOf(n); n.x = n.cx - n.bw / 2; n.y = ty[n.tier];
  };
  place(top, LEFT);
  const bands = [];
  for (const b of BAND) {
    const ts = all.filter((n) => n.level === b).map((n) => n.tier);
    if (!ts.length) continue;
    const a = Math.min(...ts), z = Math.max(...ts);
    bands.push({ level: b, y0: ty[a] - TG / 2 + 4, y1: ty[z] + th[z] + TG / 2 - 4 });
  }
  let split = null;
  const gmNode = all.find((n) => (n.kind === "box" && n.id === t.root) || n.kind === "group");
  if (gmNode && gmNode.kids.length) {
    const ext = (n, acc) => { acc.push(n.x, n.x + n.bw); n.kids.forEach((k) => ext(k, acc)); return acc; };
    const sideKids = (sd) => gmNode.kids.filter((k) => k.kind === "box" && t.sideOf(k.id) === sd);
    const range = (list) => { if (!list.length) return null; const xs = list.flatMap((k) => ext(k, [])); return [Math.min(...xs), Math.max(...xs)]; };
    const a = range(sideKids("admin")), o = range(sideKids("production"));
    if (a && o) split = { x: (a[1] + o[0]) / 2, admin: a, ops: o, y: gmNode.kids[0].y - 34 };
  }
  const links = [];
  for (const n of all) for (const k of n.kids) {
    const bus = n.y + n.h + 16;
    const r = Math.min(8, Math.abs(k.cx - n.cx) / 2), dir = k.cx > n.cx ? 1 : -1;
    links.push(Math.abs(k.cx - n.cx) < 1 ? `M${n.cx},${n.y + n.h}V${k.y}` : `M${n.cx},${n.y + n.h}V${bus - r}Q${n.cx},${bus} ${n.cx + dir * r},${bus}H${k.cx - dir * r}Q${k.cx},${bus} ${k.cx},${bus + r}V${k.y}`);
  }
  return { all, bands, W: LEFT + top.w + 24, H: y, split, links: links.join("") };
}
