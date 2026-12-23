// CE v2 · AI Standing / AI Feeling — the measuring core (no React, no DOM; the same code runs in Node for tuning).
//
// POSE (AI Standing) — input per frame: people = [[{x,y,z,v}×33 MediaPipe pose landmarks], …] in 0..1 image units.
//   • posture per worker: standing · sitting · bending · reaching · walking · lying (fall), from joint geometry;
//   • a RULA-style ergonomic score 1–7 (upper arm, lower arm, neck, trunk, legs) per worker per frame;
//   • time in each posture, average / peak risk, and alerts (long bending, high risk held, a fall).
// FACE (AI Feeling) — input per frame: faces = [{ box:{x,y,w,h}, bs:{blendshape: score}, yaw, pitch }, …].
//   • emotion: happy · neutral · tired · stressed · angry, from the 52 face blendshapes;
//   • attention: eyes / head down on the work vs up and away;
//   • fatigue: eye closure (PERCLOS), blinks, long closures, yawns.
// These are machine estimates from body geometry and facial muscle movement, not statements about a person.

export const POSTURES = ["standing", "sitting", "bending", "reaching", "walking", "lying"];
export const POSTURE_COL = { standing: "#22c55e", sitting: "#3b82f6", bending: "#f59e0b", reaching: "#a855f7", walking: "#14b8a6", lying: "#ef4444" };
export const RISK_BAND = (s) => (s <= 2 ? { k: "ok", label: "Acceptable", col: "#22c55e" } : s <= 4 ? { k: "check", label: "Investigate", col: "#eab308" } : s <= 6 ? { k: "soon", label: "Change soon", col: "#f97316" } : { k: "now", label: "Change now", col: "#ef4444" });
export const EMOTIONS = ["happy", "neutral", "tired", "stressed", "angry"];
export const EMO_COL = { happy: "#22c55e", neutral: "#94a3b8", tired: "#8b5cf6", stressed: "#f59e0b", angry: "#ef4444" };

const AR = 16 / 9; // landmarks are normalised separately in x and y — correct x so angles are true on a 16:9 frame
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
const vec = (a, b) => ({ x: (b.x - a.x) * AR, y: b.y - a.y });
const len = (u) => Math.hypot(u.x, u.y);
const angBetween = (u, w) => { const d = len(u) * len(w); return d ? (Math.acos(clamp((u.x * w.x + u.y * w.y) / d, -1, 1)) * 180) / Math.PI : 0; };
const jointAng = (a, b, c) => angBetween(vec(b, a), vec(b, c));

// ------------------------------------------------------------------------------------------- POSE
export const POSE_LINKS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [0, 11], [0, 12]];
export const BEND_ALERT_S = 4;   // continuous bending longer than this raises an alert
export const RISK_ALERT_S = 3;   // RULA ≥ 5 held longer than this raises an alert

/** One person's posture + RULA-style score from 33 landmarks. prev = this worker's previous reading (for speed). */
export function readPose(lm, prev, dt) {
  const sh = mid(lm[11], lm[12]), hp = mid(lm[23], lm[24]), an = mid(lm[27], lm[28]), ear = mid(lm[7], lm[8]);
  const trunkV = vec(hp, sh), torso = len(trunkV) || 1e-3;
  const trunk = angBetween(trunkV, { x: 0, y: -1 });                       // 0 = upright
  const legRatio = (an.y - hp.y) / torso;                                    // ankle drop below the hip ÷ torso
  const kneesSeen = Math.min(lm[25].v, lm[26].v) > 0.6;
  const knee = Math.min(jointAng(lm[23], lm[25], lm[27]), jointAng(lm[24], lm[26], lm[28]));
  const maxTorso = Math.max(prev ? prev.maxTorso * 0.999 : torso, torso);    // torso shortens when leaning toward / away from the camera
  // base: sitting or standing — legs folded (ankles close below the hips) = sitting
  let base;
  if (kneesSeen) base = knee < 125 ? "sitting" : knee > 150 ? "standing" : prev ? prev.base : "standing";
  else base = legRatio >= 0.68 ? "standing" : legRatio <= 0.5 ? "sitting" : prev ? prev.base : "sitting";
  // arms
  const down = { x: -trunkV.x, y: -trunkV.y };
  const arm = (s, e, w) => {
    const seen = Math.min(lm[s].v, lm[e].v) > 0.5;
    const upper = seen ? angBetween(vec(lm[s], lm[e]), down) : 0;
    const elbow = seen && lm[w].v > 0.4 ? jointAng(lm[s], lm[e], lm[w]) : 120;
    const reachD = len(vec(lm[s], lm[w])) / torso;
    return { upper, elbow, reach: seen && lm[w].v > 0.4 && reachD > 1.05 && elbow > 135, raised: seen && lm[w].v > 0.4 && lm[w].y < lm[s].y - 0.02 };
  };
  const L = arm(11, 13, 15), R = arm(12, 14, 16);
  // speed of the hips across the floor, in torso lengths per second
  // the hip centre is smoothed over ~0.5 s first, so landmark jitter does not read as walking
  const a = prev && dt > 0 ? 1 - Math.exp(-dt / 0.5) : 1;
  const hs = prev && prev.hs ? { x: prev.hs.x + (hp.x - prev.hs.x) * a, y: prev.hs.y + (hp.y - prev.hs.y) * a } : { x: hp.x, y: hp.y };
  const speed = prev && prev.hs && dt > 0 ? (Math.abs(hs.x - prev.hs.x) * AR) / torso / dt : 0;
  const walkS = prev ? prev.walkS + (speed - prev.walkS) * (1 - Math.exp(-(dt || 0) / 0.6)) : 0;
  // walking needs real travel: net hip displacement over the last ≥1 s, in torso lengths per second
  // (enter above 0.6, stay above 0.35) — swaying or reaching at a table moves the hips back and forth, not away
  const tt = (prev ? prev.tt || 0 : 0) + (dt || 0);
  const trail = (prev && prev.trail ? prev.trail.filter((q) => tt - q.t <= 1.5) : []).concat([{ t: tt, x: hs.x * AR, y: hs.y }]);
  const span = tt - trail[0].t;
  const net = span >= 0.9 ? Math.hypot(trail[trail.length - 1].x - trail[0].x, trail[trail.length - 1].y - trail[0].y) / torso / span : 0;
  const walking = base === "standing" && net > (prev && prev.walking ? 0.35 : 0.6) && walkS > 0.2;
  const neck = angBetween(vec(sh, ear), trunkV);
  const bent = trunk > 25 || (base === "standing" && torso < 0.75 * maxTorso);
  // a fall needs the whole body in view and lying flat: hips and shoulders clearly seen and the body wider than tall
  // (a worker bent over a table, hips hidden behind it, is not a fall)
  const seenPts = lm.filter((p) => p.v > 0.5), bw = seenPts.length ? (Math.max(...seenPts.map((p) => p.x)) - Math.min(...seenPts.map((p) => p.x))) * AR : 0, bh = seenPts.length ? Math.max(...seenPts.map((p) => p.y)) - Math.min(...seenPts.map((p) => p.y)) : 1;
  const flat = Math.min(lm[23].v, lm[24].v, lm[11].v, lm[12].v) > 0.6 && bw > bh;
  let k = base;
  if (trunk > 60 && Math.abs(hp.y - sh.y) < 0.35 * torso && flat) k = "lying";
  else if (walking) k = "walking";
  else if (L.reach || R.reach || L.raised || R.raised) k = "reaching";
  else if (bent) k = "bending";
  // RULA-style: A = upper arm + lower arm + wrist(1), B = neck + trunk + legs, grand = round((A+B)/2 − 1)
  const upS = (a) => (a < 20 ? 1 : a < 45 ? 2 : a < 90 ? 3 : 4);
  const loS = (e) => { const f = 180 - e; return f >= 60 && f <= 100 ? 1 : 2; };
  const A = Math.max(upS(L.upper), upS(R.upper)) + Math.max(loS(L.elbow), loS(R.elbow)) + 1;
  const neckS = neck < 10 ? 1 : neck < 20 ? 2 : 3;
  const trunkS = trunk < 5 && base === "sitting" ? 1 : trunk < 20 ? 2 : trunk < 60 ? 3 : 4;
  const legS = k === "walking" || k === "lying" ? 2 : 1;
  const B = neckS + trunkS + legS;
  const rula = clamp(Math.round((A + B) / 2 - 1), 1, 7);
  const xs = lm.filter((p) => p.v > 0.3).map((p) => p.x), ys = lm.filter((p) => p.v > 0.3).map((p) => p.y);
  const box = xs.length ? { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } : null;
  return { k, base, trunk, neck, knee, legRatio, rula, A, B, hs, tt, trail, net, walking, parts: { upper: Math.max(upS(L.upper), upS(R.upper)), lower: Math.max(loS(L.elbow), loS(R.elbow)), neck: neckS, trunk: trunkS, legs: legS }, hp, sh, torso, maxTorso, walkS, box };
}

export const newPoseState = () => ({ workers: [], nextId: 1, prevT: null, maxT: 0, alerts: [], timeline: [], lastBin: -1 });
const newWorker = (id) => ({ id: "W" + id, n: id, per: Object.fromEntries(POSTURES.map((k) => [k, 0])), riskT: 0, riskSum: 0, riskMax: 0, hiRisk: 0, seenT: 0, last: null, lastSeen: 0, cur: null, run: { k: null, from: 0 }, riskRun: 0, alerted: {}, segs: [] });

/** Feed one frame. people = array of 33-landmark arrays ({x,y,z,v}). Returns the matched readings. */
export function analysePose(S, people, t) {
  if (t < S.maxT - 0.15) { S.prevT = null; return matchOnly(S, people, t); } // seeking back: replay, keep the study
  const dt = S.prevT === null || Math.abs(t - S.prevT) > 0.5 ? 0 : clamp(t - S.prevT, 0, 0.25); S.prevT = t; S.maxT = Math.max(S.maxT, t);
  const seen = matchOnly(S, people, t);
  seen.forEach(({ w, r }) => {
    w.last = r; w.cur = r; w.lastSeen = t; if (dt <= 0) return;
    w.seenT += dt; w.per[r.k] += dt; w.riskSum += r.rula * dt; w.riskMax = Math.max(w.riskMax, r.rula); if (r.rula >= 5) w.hiRisk += dt;
    const sg = w.segs[w.segs.length - 1];
    if (sg && sg.k === r.k && t - dt - sg.to < 0.3) sg.to = t; else if (w.segs.length < 800) w.segs.push({ k: r.k, from: t - dt, to: t });
    if (w.run.k !== r.k) w.run = { k: r.k, from: t - dt };
    const runS = t - w.run.from;
    if (r.k === "bending" && runS > BEND_ALERT_S && !w.alerted["bend" + w.run.from]) { w.alerted["bend" + w.run.from] = 1; pushAlert(S, t, w.id, "Bending for " + Math.round(runS) + " s — back strain", "soon"); }
    if (r.k === "lying" && runS > 0.8 && !w.alerted["fall" + w.run.from]) { w.alerted["fall" + w.run.from] = 1; pushAlert(S, t, w.id, "Possible fall — body horizontal", "now"); }
    w.riskRun = r.rula >= 5 ? w.riskRun + dt : 0;
    if (w.riskRun > RISK_ALERT_S && !w.alerted.risk) { w.alerted.risk = 1; pushAlert(S, t, w.id, "RULA " + r.rula + " held " + Math.round(w.riskRun) + " s — " + RISK_BAND(r.rula).label.toLowerCase(), r.rula >= 7 ? "now" : "soon"); }
    if (r.rula < 5 && w.riskRun === 0) w.alerted.risk = 0;
  });
  const bin = Math.floor(t);
  if (dt > 0 && bin !== S.lastBin) { S.lastBin = bin; if (S.timeline.length < 900) S.timeline.push({ t: bin, w: S.workers.filter((w) => t - w.lastSeen < 0.5).map((w) => ({ id: w.id, k: w.cur ? w.cur.k : null, r: w.cur ? w.cur.rula : 0 })) }); }
  return seen;
}
const pushAlert = (S, t, who, text, lvl) => { if (S.alerts.length < 200) S.alerts.push({ t, who, text, lvl }); };

// one shown label and one shown RULA per worker, used by the overlay, the panel, the table and the timeline alike:
// a new posture must hold ≥1 s (a fall ≥0.5 s) before the label changes; RULA is averaged over ~1 s and the shown
// score moves only when that average is ≥0.75 away from it
function steady(w, r, t) {
  r.rawK = r.k; r.rawRula = r.rula;
  if (!w.lab || t - w.lastSeen > 2) { w.lab = r.k; w.cand = null; }
  else if (r.k !== w.lab) { if (w.cand !== r.k) { w.cand = r.k; w.candFrom = t; } if (t - w.candFrom >= (r.k === "lying" ? 0.5 : 1)) { w.lab = r.k; w.cand = null; } }
  else w.cand = null;
  const dt = w.lastSeen && t > w.lastSeen ? Math.min(0.25, t - w.lastSeen) : 0;
  if (w.rE == null || t - w.lastSeen > 2) { w.rE = r.rula; w.rShown = r.rula; }
  else { w.rE += (r.rula - w.rE) * (1 - Math.exp(-dt / 1)); if (Math.abs(w.rE - w.rShown) >= 0.75) w.rShown = clamp(Math.round(w.rE), 1, 7); }
  r.k = w.lab; r.rula = w.rShown;
  return r;
}
// match people to tracked workers by the nearest shoulder/hip centre
function matchOnly(S, people, t) {
  const cand = people.map((lm) => ({ lm, c: mid(mid(lm[11], lm[12]), mid(lm[23], lm[24])) }));
  const free = S.workers.filter((w) => t - w.lastSeen < 2 && w.last);
  const out = [];
  cand.sort((a, b) => a.c.x - b.c.x).forEach(({ lm, c }) => {
    let best = null, bd = 0.14;
    free.forEach((w) => { const lc = mid(w.last.sh, w.last.hp), d = Math.hypot(lc.x - c.x, lc.y - c.y); if (d < bd && !out.some((o) => o.w === w)) { bd = d; best = w; } });
    if (!best) { if (S.workers.length >= 8) return; best = newWorker(S.nextId++); S.workers.push(best); }
    const r = steady(best, readPose(lm, best.last, best.last ? t - best.lastSeen : 0), t);
    out.push({ w: best, r, lm });
  });
  return out;
}

export function poseSnapshot(S, t) {
  const workers = S.workers.filter((w) => w.seenT > 0.8).map((w) => ({
    id: w.id, per: { ...w.per }, seen: w.seenT, avgRisk: w.seenT ? w.riskSum / w.seenT : 0, maxRisk: w.riskMax, hiRisk: w.hiRisk,
    now: t - w.lastSeen < 0.5 && w.cur ? { k: w.cur.k, rula: w.cur.rula, trunk: Math.round(w.cur.trunk), neck: Math.round(w.cur.neck), parts: w.cur.parts } : null,
    segs: w.segs.map((s) => ({ ...s })),
  }));
  const tot = Object.fromEntries(POSTURES.map((k) => [k, workers.reduce((a, w) => a + w.per[k], 0)]));
  return { kind: "pose", t, workers, tot, alerts: S.alerts.slice(), timeline: S.timeline.slice() };
}

// ------------------------------------------------------------------------------------------- FACE
/** Emotion scores 0..1 from blendshapes (both sides averaged). */
export function readEmotion(bs, base) {
  const g = (k) => bs[k] || 0, av = (a) => (g(a + "Left") + g(a + "Right")) / 2;
  const smile = av("mouthSmile"), browDown = av("browDown"), inner = g("browInnerUp"), frown = av("mouthFrown"), press = av("mouthPress");
  const blink = av("eyeBlink"), look = av("eyeLookDown"), jaw = g("jawOpen"), sneer = av("noseSneer"), stretch = av("mouthStretch");
  const raw = {
    // some faces rest with a high "smile" score — compare with this face's own resting level as well
    happy: clamp(Math.max(0, smile - 0.35) * 1.6 + Math.max(0, smile - (base ? base.smile : 0.3)) * 0.8),
    angry: clamp(browDown * 1.1 + sneer * 1.5 + press * 0.6 - smile * 1.2 - 0.15),
    stressed: clamp(inner * 1.4 + frown * 2.5 + stretch * 1.5 + press * 0.5 - smile * 0.8 - 0.1),
    tired: clamp((blink - 0.55 * look - 0.2) * 1.8 + Math.max(0, jaw - 0.35) * 1.5),
  };
  const top = Math.max(...Object.values(raw));
  raw.neutral = clamp(0.5 - top + 0.15);
  const sum = EMOTIONS.reduce((a, k) => a + raw[k], 0) || 1;
  const p = Object.fromEntries(EMOTIONS.map((k) => [k, raw[k] / sum]));
  return { p, blink, look, jaw, smile, squint: av("eyeSquint") };
}

export const newFaceState = () => ({ faces: [], nextId: 1, prevT: null, maxT: 0, bins: [], lastBin: -1, acc: null, noFace: 0, alerts: [] });
const newFace = (n) => ({ id: "F" + n, ema: null, seenT: 0, onT: 0, awayT: 0, closedT: 0, closed: false, closeFrom: 0, blinks: 0, longClose: 0, yawn: false, yawnFrom: 0, yawns: 0, emoT: Object.fromEntries(EMOTIONS.map((k) => [k, 0])), lastSeen: 0, box: null, cur: null, win: [] });

export function analyseFace(S, faces, t) {
  if (t < S.maxT - 0.15) { S.prevT = null; return matchFaces(S, faces, t).map(({ f, x }) => ({ f, x, r: f.cur })); }
  const dt = S.prevT === null || Math.abs(t - S.prevT) > 0.5 ? 0 : clamp(t - S.prevT, 0, 0.25); S.prevT = t; S.maxT = Math.max(S.maxT, t);
  const seen = matchFaces(S, faces, t);
  if (!seen.length && dt > 0) S.noFace += dt;
  seen.forEach(({ f, x }) => {
    const e = readEmotion(x.bs, f.base), a = 1 - Math.exp(-(dt || 0.04) / 0.35);
    f.base = f.base ? { smile: f.base.smile + (e.smile - f.base.smile) * (e.smile < f.base.smile ? 0.2 : 0.005) } : { smile: Math.min(e.smile, 0.3) };
    f.ema = f.ema ? Object.fromEntries(EMOTIONS.map((k) => [k, f.ema[k] + (e.p[k] - f.ema[k]) * a])) : e.p;
    const top = EMOTIONS.reduce((b, k) => (f.ema[k] > f.ema[b] ? k : b), "neutral");
    const onWork = (e.look > 0.3 || x.pitch > 15) && Math.abs(x.yaw) < 70;
    // eyelids drop when looking down at the work and when smiling (squint) — discount both; hysteresis 0.5 / 0.3
    const lid = e.blink - 0.5 * e.look - 0.7 * e.squint, closed = f.closed ? lid > 0.3 : lid > 0.5;
    f.cur = { emo: top, p: f.ema, onWork, closed, yaw: x.yaw, pitch: x.pitch, blink: e.blink, look: e.look, jaw: e.jaw };
    f.box = x.box; f.lastSeen = t;
    if (dt <= 0) return;
    f.seenT += dt; f.emoT[top] += dt; if (onWork) f.onT += dt; else f.awayT += dt;
    if (closed) { if (!f.closed) f.closeFrom = t; f.closedT += dt; } else if (f.closed) { const d = t - f.closeFrom; if (d < 0.08) { /* one-frame flicker */ } else if (d < 0.5) f.blinks++; else { f.longClose++; pushF(S, t, f.id, "Eyes closed " + d.toFixed(1) + " s", "soon"); } }
    f.closed = closed;
    const yawning = e.jaw > 0.5; if (yawning && !f.yawn) f.yawnFrom = t; if (!yawning && f.yawn && t - f.yawnFrom > 0.8) { f.yawns++; pushF(S, t, f.id, "Yawn", "check"); } f.yawn = yawning;
    f.win.push({ t, c: closed ? 1 : 0, dt }); while (f.win.length && t - f.win[0].t > 60) f.win.shift();
  });
  const bin = Math.floor(t);
  if (dt > 0) {
    if (!S.acc || S.acc.t !== bin) { if (S.acc && S.bins.length < 900) S.bins.push(closeBin(S.acc)); S.acc = { t: bin, n: 0, p: Object.fromEntries(EMOTIONS.map((k) => [k, 0])), on: 0, closed: 0, face: 0 }; }
    const f0 = seen[0] && seen[0].f.cur; S.acc.n++;
    if (f0) { S.acc.face++; EMOTIONS.forEach((k) => { S.acc.p[k] += f0.p[k]; }); if (f0.onWork) S.acc.on++; if (f0.closed) S.acc.closed++; }
  }
  return seen.map(({ f, x }) => ({ f, x, r: f.cur }));
}
const closeBin = (b) => ({ t: b.t, face: b.face / b.n, on: b.face ? b.on / b.face : 0, closed: b.face ? b.closed / b.face : 0, p: Object.fromEntries(EMOTIONS.map((k) => [k, b.face ? b.p[k] / b.face : 0])) });
const pushF = (S, t, who, text, lvl) => { if (S.alerts.length < 200) S.alerts.push({ t, who, text, lvl }); };
function matchFaces(S, faces, t) {
  const out = [];
  [...faces].sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h).slice(0, 3).forEach((x) => {
    const c = { x: x.box.x + x.box.w / 2, y: x.box.y + x.box.h / 2 };
    // same face = nearest known face within ~1.5 face widths (a face that was hidden comes back with its old id)
    let best = null, bd = Infinity; const lim = Math.max(0.2, 1.5 * x.box.w);
    S.faces.forEach((f) => { if (!f.box || out.some((o) => o.f === f)) return; const d = Math.hypot(f.box.x + f.box.w / 2 - c.x, f.box.y + f.box.h / 2 - c.y) + Math.min(3, t - f.lastSeen) * 0.02; if (d < lim && d < bd) { bd = d; best = f; } });
    if (!best) { if (S.faces.length >= 6) return; best = newFace(S.nextId++); S.faces.push(best); }
    out.push({ f: best, x });
  });
  return out;
}

export const fatigueOf = (f) => {
  const w = f.win.reduce((a, s) => a + s.dt, 0), c = f.win.reduce((a, s) => a + s.c * s.dt, 0), perclos = w > 2 ? c / w : 0;
  const idx = clamp(perclos * 300 + f.yawns * 10 + f.longClose * 15, 0, 100);
  return { perclos, idx, level: idx < 25 ? "alert" : idx < 50 ? "watch" : "fatigued", blinkRate: f.seenT > 5 ? (f.blinks / f.seenT) * 60 : 0 };
};

export function faceSnapshot(S, t) {
  const faces = S.faces.filter((f) => f.seenT > 0.5).map((f) => ({
    id: f.id, seen: f.seenT, emoT: { ...f.emoT }, onT: f.onT, awayT: f.awayT, blinks: f.blinks, longClose: f.longClose, yawns: f.yawns,
    fatigue: fatigueOf(f), now: t - f.lastSeen < 0.5 ? f.cur : null,
  }));
  const bins = S.bins.slice(); if (S.acc) bins.push(closeBin(S.acc));
  return { kind: "face", t, faces, bins, noFace: S.noFace, alerts: S.alerts.slice() };
}
