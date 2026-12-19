// CE v2 · AI Motion — the measuring core (no React, no DOM): from the hand landmarks of each frame it keeps the
// per-hand elements (two-handed process chart), the 4-action phase timeline, the auto work zone and the work
// cycles (motion rhythm). LiveStage.js feeds it frames from MediaPipe; the same code runs in Node for tuning.
export const EL_PH = { reach: "pick", grasp: "pick", move: "adjust", position: "adjust", guide: "sew", hold: "sew", inspect: "sew", release: "place", idle: "idle" };
const MOVE = 0.08;       // hand speed (frame-widths / s) above which a hand counts as moving
const FAST = 0.5;        // fast motion inside the zone = position / align
const GRASP_MAX = 1.2;   // s a hand may pause away from the zone after a reach and still be grasping
const MIN_EL = 0.2;      // s — shorter elements are absorbed into the next one
export const DEF_ZONE = { x: 0.45, y: 0.45, w: 0.24, h: 0.24 };
export const G = 12;            // zone-finder grid
const PRIO = { position: 6, move: 5, reach: 5, grasp: 4, release: 4, guide: 3, hold: 2, inspect: 2, idle: 0 };

const inRect = (p, z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
export const centroid = (lm) => { const ix = [0, 5, 9, 13, 17]; return { x: ix.reduce((a, i) => a + lm[i].x, 0) / 5, y: ix.reduce((a, i) => a + lm[i].y, 0) / 5 }; };
const pushEl = (list, k, from, to) => {
  const last = list[list.length - 1];
  if (last && last.k === k && from - last.to < 0.3) { last.to = to; return; }
  if (last && last.to - last.from < MIN_EL) {
    const prev = list[list.length - 2];
    if (prev && prev.k === k) { list.pop(); prev.to = to; return; }
    last.k = k; last.to = to; return;
  }
  if (list.length < 1500) list.push({ k, from: last ? last.to : from, to });
};
export const mergeSegs = (segs) => {
  const out = [];
  segs.forEach((s) => {
    const last = out[out.length - 1];
    if (last && (last.k === s.k || s.to - s.from < 0.35)) last.to = s.to;
    else if (last && last.to - last.from < 0.35) { last.k = s.k; last.to = s.to; }
    else out.push({ ...s });
  });
  return out;
};

const HARM = 0.8;   // shortest autocorrelation peak at ≥ 80% of the best = the period, not a multiple of it
/** Work cycles from the hands' motion. Three signals per frame — how far the hands are from the work zone, how
 * high they are in the picture, and how fast they move — are resampled to 30 Hz and smoothed over ~1 s. Their
 * averaged autocorrelation gives the period (first strong peak after the first zero crossing, so not a multiple
 * of it); the cycle marks are the moments the hands are farthest from the zone (reaching out to pick / dispose),
 * at least 0.7 period apart. */
export function motionCycles(sig) {
  const none = { cycles: [], period: 0, marks: [] };
  if (sig.length < 30) return none;
  const t0 = sig[0].t, span = sig[sig.length - 1].t - t0; if (span < 7) return none;
  const N = Math.floor(span * 30), W = 15;
  const prep = (key) => {
    const v = new Float32Array(N); let j = 0;
    for (let i = 0; i < N; i++) {
      const t = t0 + i / 30; while (j < sig.length - 2 && sig[j + 1].t < t) j++;
      const a = sig[j], b = sig[j + 1] || a, f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
      v[i] = a[key] + (b[key] - a[key]) * Math.min(1, Math.max(0, f));
    }
    const s = new Float32Array(N);
    for (let i = 0; i < N; i++) { let q = 0, n = 0; for (let k = Math.max(0, i - W); k <= Math.min(N - 1, i + W); k++) { q += v[k]; n++; } s[i] = q / n; }
    let m = 0; for (let i = 0; i < N; i++) m += s[i]; m /= N;
    const x = new Float32Array(N); let a0 = 0; for (let i = 0; i < N; i++) { x[i] = s[i] - m; a0 += x[i] * x[i]; }
    return { s, x, a0 };
  };
  const P = ["zd", "y", "sp"].map(prep).filter((p) => p.a0 > 0); if (!P.length) return none;
  const hi = Math.min(450, Math.floor(N / 2)); if (hi <= 60) return none;
  const ac = new Float32Array(hi + 2);
  P.forEach(({ x, a0 }) => { for (let L = 1; L <= hi + 1; L++) { let q = 0; for (let i = 0; i + L < N; i++) q += x[i] * x[i + L]; ac[L] += q / a0 / P.length; } });
  let z = 1; while (z < hi && ac[z] > 0) z++;
  const lo = Math.max(60, z); if (lo >= hi) return none;
  let best = lo, bv = -9;
  for (let L = lo; L <= hi; L++) if (ac[L] > bv) { bv = ac[L]; best = L; }
  for (let L = lo + 1; L < best; L++) if (ac[L] >= ac[L - 1] && ac[L] >= ac[L + 1] && ac[L] >= HARM * bv) { best = L; break; }
  const s = new Float32Array(N); P.forEach(({ x, a0 }) => { const sd = Math.sqrt(a0 / N); for (let i = 0; i < N; i++) s[i] += x[i] / sd; });
  const md = Math.floor(best * 0.7), order = Array.from({ length: N }, (_, i) => i).sort((p, q) => s[q] - s[p]), pk = [];
  for (const i of order) { if (i < 2 || i > N - 3 || s[i] < s[i - 1] || s[i] < s[i + 1]) continue; if (pk.some((p) => Math.abs(p - i) < md)) continue; pk.push(i); }
  pk.sort((p, q) => p - q);
  const marks = pk.map((i) => t0 + i / 30), cycles = [];
  for (let i = 1; i < marks.length; i++) cycles.push(marks[i] - marks[i - 1]);
  return { cycles, period: best / 30, marks, strength: bv };
}

export const freshPass = () => ({
  segs: [], el: { L: [], R: [] }, cur: { L: "idle", R: "idle" }, sideP: { L: null, R: null }, seen: { L: -9, R: -9 }, inZ: { L: false, R: false },
  exitT: { L: -9, R: -9 }, dwell: { L: 0, R: 0 }, sig: [], prevC: null, prevN: 0, cyc: { cycles: [], period: 0, marks: [] }, lastCyc: 0, prevT: null, maxT: 0, labels: {},
});
export const newState = () => ({ zone: { ...DEF_ZONE }, zoneUser: false, hist: new Float32Array(G * G), histW: 0, lastZone: 0, prevVt: null, pass: 1, objs: [], lastYolo: 0, yoloBusy: false, lastHand: 0, hands: [], fpsT: [], phaseNow: "idle", ...freshPass() });

// camera behind / above the operator: the worker's left hand is on the image's left
export const assignSides = (S, vt) => {
  const hs = S.hands.map((hd) => ({ ...hd, c: centroid(hd.lm) }));
  if (hs.length >= 2) { hs.sort((a, b) => a.c.x - b.c.x); hs[0].side = "L"; hs[1].side = "R"; return hs.slice(0, 2); }
  if (hs.length === 1) {
    const c = hs[0].c, d = (s) => (S.sideP[s] && vt - S.seen[s] < 2 ? Math.hypot(c.x - S.sideP[s].x, c.y - S.sideP[s].y) : 9);
    const dl = d("L"), dr = d("R");
    hs[0].side = dl < 9 || dr < 9 ? (dl <= dr ? "L" : "R") : c.x < 0.5 ? "L" : "R";
  }
  return hs;
};

export const analyse = (S, vt) => {
  // a seek back into the part already measured (e.g. a click on a chart row) only replays it — the study is kept
  if (vt < S.maxT - 0.15) { S.hands = assignSides(S, vt); S.prevT = null; S.prevC = null; return; }
  const jump = S.prevT !== null && Math.abs(vt - S.prevT) > 0.5;
  const dt = S.prevT === null || jump ? 0 : Math.min(0.25, Math.max(0, vt - S.prevT)); S.prevT = vt; S.maxT = Math.max(S.maxT, vt);
  if (jump) S.prevC = null;
  const hs = assignSides(S, vt); S.hands = hs;
  // auto work zone: where the hands dwell
  hs.forEach((hd) => { const gx = Math.min(G - 1, Math.max(0, Math.floor(hd.c.x * G))), gy = Math.min(G - 1, Math.max(0, Math.floor(hd.c.y * G))); S.hist[gy * G + gx] += dt; S.histW += dt; });
  if (!S.zoneUser && S.histW > 2 && vt - S.lastZone > 1) {
    S.lastZone = vt; let mi = 0; for (let i = 1; i < G * G; i++) if (S.hist[i] > S.hist[mi]) mi = i;
    const my = Math.floor(mi / G), mx = mi % G, m = S.hist[mi]; let x0 = mx, x1 = mx, y0 = my, y1 = my;
    for (let y = Math.max(0, my - 2); y <= Math.min(G - 1, my + 2); y++) for (let x = Math.max(0, mx - 2); x <= Math.min(G - 1, mx + 2); x++) if (S.hist[y * G + x] >= 0.4 * m) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    let zx = x0 / G - 0.03, zy = y0 / G - 0.03, zw = (x1 + 1 - x0) / G + 0.06, zh = (y1 + 1 - y0) / G + 0.06;
    if (zw < 0.2) { zx -= (0.2 - zw) / 2; zw = 0.2; } if (zh < 0.2) { zy -= (0.2 - zh) / 2; zh = 0.2; }
    S.zone = { x: Math.max(0, zx), y: Math.max(0, zy), w: Math.min(1, zw), h: Math.min(1, zh) };
  }
  const z = S.zone, zc = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
  const info = {};
  hs.forEach((hd) => {
    const s = hd.side, prev = S.sideP[s], gap = vt - S.seen[s], fresh = prev && gap < 0.35;
    const sp = fresh && gap > 0 ? Math.hypot(hd.c.x - prev.x, hd.c.y - prev.y) / gap : 0;
    const dz = Math.hypot(hd.c.x - zc.x, hd.c.y - zc.y), dzp = fresh ? Math.hypot(prev.x - zc.x, prev.y - zc.y) : dz;
    info[s] = { sp, inZ: inRect(hd.c, z) || inRect(hd.lm[8], z), appr: dzp - dz };
    hd.moving = sp > MOVE; hd.inZone = info[s].inZ;
    S.sideP[s] = hd.c; S.seen[s] = vt;
  });
  ["L", "R"].forEach((s) => {
    const i = info[s], other = info[s === "L" ? "R" : "L"]; let k;
    if (!i) k = vt - S.seen[s] < 0.5 ? S.cur[s] : "idle";
    else if (i.inZ) k = i.sp > FAST ? "position" : i.sp < 0.03 && other && other.sp > 0.25 ? "hold" : "guide";
    else if (i.sp >= MOVE) { S.dwell[s] = 0; k = vt - S.exitT[s] < 0.6 ? "release" : i.appr > 0 ? "move" : "reach"; }
    else { S.dwell[s] += dt; k = (S.cur[s] === "reach" || S.cur[s] === "grasp") && S.dwell[s] < GRASP_MAX ? "grasp" : "idle"; }
    if (i) { if (S.inZ[s] && !i.inZ) S.exitT[s] = vt; S.inZ[s] = i.inZ; }
    S.cur[s] = k;
    if (dt > 0) pushEl(S.el[s], k, vt - dt, vt);
  });
  // 4-action phase for the IE action timeline: the more significant hand wins
  const top = PRIO[S.cur.L] >= PRIO[S.cur.R] ? S.cur.L : S.cur.R; const k = hs.length ? EL_PH[top] : "idle"; S.phaseNow = k;
  if (dt > 0) { const last = S.segs[S.segs.length - 1]; if (last && last.k === k && Math.abs(last.to - (vt - dt)) < 0.3) last.to = vt; else if (S.segs.length < 1200) S.segs.push({ k, from: vt - dt, to: vt }); }
  // motion signals → cycles (see motionCycles); only frames with a hand in view
  if (dt > 0 && hs.length) {
    const zd = hs.reduce((q, hd) => q + Math.hypot(hd.c.x - zc.x, hd.c.y - zc.y), 0) / hs.length, y = hs.reduce((q, hd) => q + hd.c.y, 0) / hs.length;
    S.sig.push({ t: vt, zd, y, sp: Math.min(2, (info.L ? info.L.sp : 0) + (info.R ? info.R.sp : 0)) });
  }
  if (vt - S.lastCyc > 1) { S.lastCyc = vt; S.cyc = motionCycles(S.sig); }
};

