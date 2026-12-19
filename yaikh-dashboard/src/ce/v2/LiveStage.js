// CE v2 · AI Motion — the real analysis stage: a <video> (the factory's IE clips, an uploaded file or the live
// camera) with a canvas on top. Every frame goes through MediaPipe Hand Landmarker; every few frames through
// YOLOX-Nano. From the hand tracks it measures, live while the video plays:
//   • each hand's elements — reach · grasp · move · position · guide (sewing) · hold · release · idle — for the
//     two-handed process chart (TwoHand.js);
//   • the work / needle zone, located automatically from where the hands dwell (or drawn by the user);
//   • work cycles from the rhythm of the hands' motion (autocorrelation period + peaks), so SMV, CV, GSD and the
//     4-action timeline fill in as the video runs.
// Nothing leaves the browser.
import React, { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import { loadEngine, detectObjects, detectHands, HAND_LINKS } from "./cvEngine";
import { EL } from "./TwoHand";

const h = React.createElement;
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const BOX_COL = { person: "#22c55e", scissors: "#ef4444", cutter: "#ef4444", "sewing table": "#a855f7", "work bench": "#a855f7", bundle: "#ec4899", garment: "#ec4899", carton: "#f59e0b", machine: "#eab308", phone: "#06b6d4", chair: "#64748b", bottle: "#3b82f6", cup: "#3b82f6", hanger: "#f97316", "ticket / tag": "#14b8a6", spool: "#8b5cf6" };
const boxCol = (l) => BOX_COL[l] || "#f97316";
const HAND_COL = { L: "#38bdf8", R: "#fb923c" };
const MOVE = 0.08;       // hand speed (frame-widths / s) above which a hand counts as moving
const FAST = 0.5;        // fast motion inside the zone = position / align
const GRASP_MAX = 1.2;   // s a hand may pause away from the zone after a reach and still be grasping
const MIN_EL = 0.2;      // s — shorter elements are absorbed into the next one
const DEF_ZONE = { x: 0.45, y: 0.45, w: 0.24, h: 0.24 };
const G = 12;            // zone-finder grid
const PRIO = { guide: 6, hold: 6, position: 5, move: 4, grasp: 3, reach: 3, release: 2, inspect: 2, idle: 0 };

const inRect = (p, z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
const centroid = (lm) => { const ix = [0, 5, 9, 13, 17]; return { x: ix.reduce((a, i) => a + lm[i].x, 0) / 5, y: ix.reduce((a, i) => a + lm[i].y, 0) / 5 }; };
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
const mergeSegs = (segs) => {
  const out = [];
  segs.forEach((s) => {
    const last = out[out.length - 1];
    if (last && (last.k === s.k || s.to - s.from < 0.35)) last.to = s.to;
    else if (last && last.to - last.from < 0.35) { last.k = s.k; last.to = s.to; }
    else out.push({ ...s });
  });
  return out;
};

/** Work cycles from the hands' motion: resample speed to 30 Hz, smooth, autocorrelation period, then peaks ≥ 0.7 period apart. */
export function motionCycles(sig) {
  const none = { cycles: [], period: 0, marks: [] };
  if (sig.length < 30) return none;
  const t0 = sig[0].t, t1 = sig[sig.length - 1].t, span = t1 - t0; if (span < 7) return none;
  const N = Math.floor(span * 30), v = new Float32Array(N); let j = 0;
  for (let i = 0; i < N; i++) {
    const t = t0 + i / 30; while (j < sig.length - 2 && sig[j + 1].t < t) j++;
    const a = sig[j], b = sig[j + 1] || a, f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
    v[i] = a.v + (b.v - a.v) * Math.min(1, Math.max(0, f));
  }
  const K = 15, s = new Float32Array(N);
  for (let i = 0; i < N; i++) { let q = 0, n = 0; for (let k = Math.max(0, i - 7); k <= Math.min(N - 1, i + 7); k++) { q += v[k]; n++; } s[i] = q / n; }
  let mean = 0; for (let i = 0; i < N; i++) mean += s[i]; mean /= N;
  const x = new Float32Array(N); let a0 = 0; for (let i = 0; i < N; i++) { x[i] = s[i] - mean; a0 += x[i] * x[i]; }
  const lo = 75, hi = Math.min(450, Math.floor(N / 2)); if (hi <= lo || !a0) return none;
  let best = lo, bv = -1;
  for (let L = lo; L <= hi; L++) { let q = 0; for (let i = 0; i + L < N; i++) q += x[i] * x[i + L]; q /= a0; if (q > bv) { bv = q; best = L; } }
  const md = Math.floor(best * 0.7), order = Array.from({ length: N }, (_, i) => i).sort((p, q) => s[q] - s[p]), pk = [];
  for (const i of order) { if (i < 2 || i > N - 3 || s[i] < s[i - 1] || s[i] < s[i + 1]) continue; if (pk.some((p) => Math.abs(p - i) < md)) continue; pk.push(i); }
  pk.sort((p, q) => p - q);
  const marks = pk.map((i) => t0 + i / 30), cycles = [];
  for (let i = 1; i < marks.length; i++) cycles.push(marks[i] - marks[i - 1]);
  return { cycles, period: best / 30, marks, strength: bv, K };
}

export default function LiveStage({ src, opts, speed, loop, onLive, onPassDone, onTime, seekRef }) {
  const video = useRef(null), canvas = useRef(null);
  const eng = useRef(null), st = useRef(null);
  const [phase, setPhase] = useState("idle"); // idle | loading | ready | error
  const [prog, setProg] = useState({ p: 0, txt: "" });
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState(false);
  const [ui, setUi] = useState({ t: 0, len: 0, fps: 0, frame: 0, frames: 0 });
  const [aspect, setAspect] = useState(16 / 9);
  const [zoneDraw, setZoneDraw] = useState(false);
  const optsRef = useRef(opts); optsRef.current = opts;
  const onLiveRef = useRef(onLive); onLiveRef.current = onLive;
  const onPassRef = useRef(onPassDone); onPassRef.current = onPassDone;
  const isCam = src.kind === "camera";
  const phone = typeof window !== "undefined" && window.innerWidth < 768;

  const freshPass = () => ({
    segs: [], el: { L: [], R: [] }, cur: { L: "idle", R: "idle" }, sideP: { L: null, R: null }, seen: { L: -9, R: -9 }, inZ: { L: false, R: false },
    exitT: { L: -9, R: -9 }, dwell: { L: 0, R: 0 }, sig: [], prevC: null, prevN: 0, cyc: { cycles: [], period: 0, marks: [] }, lastCyc: 0, prevT: null, maxT: 0, labels: {},
  });
  const resetAll = () => {
    st.current = { zone: { ...DEF_ZONE }, zoneUser: false, hist: new Float32Array(G * G), histW: 0, lastZone: 0, prevVt: null, pass: 1, objs: [], lastYolo: 0, yoloBusy: false, lastHand: 0, hands: [], fpsT: [], phaseNow: "idle", ...freshPass() };
  };
  if (!st.current) resetAll();

  // ---- engine ----
  const start = async () => {
    setErr("");
    if (!eng.current) {
      setPhase("loading");
      try { eng.current = await loadEngine((p, txt) => setProg({ p, txt })); } catch (e) { setPhase("error"); setErr(String(e.message || e)); return; }
    }
    setPhase("ready");
    const v = video.current; if (v && !isCam) { v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  // ---- source ----
  useEffect(() => {
    const v = video.current; if (!v) return undefined;
    let stream = null, dead = false;
    resetAll(); setUi({ t: 0, len: 0, fps: 0, frame: 0, frames: 0 }); setPlaying(false);
    if (isCam) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        .then((s) => { if (dead) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; v.srcObject = s; v.play().catch(() => {}); start(); })
        .catch((e) => { setPhase("error"); setErr("Camera not available: " + (e.message || e.name)); });
    } else { v.srcObject = null; v.src = src.url; v.load(); if (src.autostart && !phone) start(); }
    return () => { dead = true; if (stream) stream.getTracks().forEach((t) => t.stop()); v.pause(); if (isCam) v.srcObject = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src.url, src.kind]);

  useEffect(() => { if (video.current) video.current.playbackRate = speed || 1; }, [speed, phase]);
  useEffect(() => { if (seekRef) seekRef.current = (s) => { const v = video.current; if (v && !isCam) { v.currentTime = Math.max(0, s); setUi((u) => ({ ...u, t: Math.max(0, s) })); } }; });

  // ---- per-frame analysis ----
  useEffect(() => {
    if (phase !== "ready") return undefined;
    const v = video.current; let stop = false, handle = null;
    const useVfc = typeof v.requestVideoFrameCallback === "function";
    const next = () => { if (stop) return; handle = useVfc ? v.requestVideoFrameCallback(step) : requestAnimationFrame(step); };
    const step = () => {
      if (stop) return;
      const S = st.current, now = performance.now(), o = optsRef.current;
      if (isCam && !S.camStart) S.camStart = now;
      const vt = isCam ? (now - S.camStart) / 1000 : v.currentTime;
      if (v.readyState >= 2 && !v.paused && !v.ended) {
        if (o.hand && now - S.lastHand >= (phone ? 66 : 0)) { try { S.hands = detectHands(eng.current, v, now); } catch (e) { S.hands = []; } S.lastHand = now; }
        else if (!o.hand) S.hands = [];
        if (o.yai && !S.yoloBusy && now - S.lastYolo > (phone ? 800 : 280)) {
          S.yoloBusy = true; S.lastYolo = now;
          detectObjects(eng.current, v).then((b) => { S.objs = b; b.forEach((x) => { S.labels[x.label] = 1; }); }).catch(() => {}).finally(() => { S.yoloBusy = false; });
        } else if (!o.yai) S.objs = [];
        analyse(S, vt);
        S.fpsT.push(now); while (S.fpsT.length && now - S.fpsT[0] > 1000) S.fpsT.shift();
      }
      S.prevVt = vt;
      draw(S);
      if (!S.lastPush || now - S.lastPush > 250) { S.lastPush = now; push(S, vt); }
      next();
    };
    next();
    return () => { stop = true; if (handle !== null) { if (useVfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(handle); else cancelAnimationFrame(handle); } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, src.url]);

  // camera behind / above the operator: the worker's left hand is on the image's left
  const assignSides = (S, vt) => {
    const hs = S.hands.map((hd) => ({ ...hd, c: centroid(hd.lm) }));
    if (hs.length >= 2) { hs.sort((a, b) => a.c.x - b.c.x); hs[0].side = "L"; hs[1].side = "R"; return hs.slice(0, 2); }
    if (hs.length === 1) {
      const c = hs[0].c, d = (s) => (S.sideP[s] && vt - S.seen[s] < 2 ? Math.hypot(c.x - S.sideP[s].x, c.y - S.sideP[s].y) : 9);
      const dl = d("L"), dr = d("R");
      hs[0].side = dl < 9 || dr < 9 ? (dl <= dr ? "L" : "R") : c.x < 0.5 ? "L" : "R";
    }
    return hs;
  };

  const analyse = (S, vt) => {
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
    const top = PRIO[S.cur.L] >= PRIO[S.cur.R] ? S.cur.L : S.cur.R; const k = hs.length ? EL[top].ph : "idle"; S.phaseNow = k;
    if (dt > 0) { const last = S.segs[S.segs.length - 1]; if (last && last.k === k && Math.abs(last.to - (vt - dt)) < 0.3) last.to = vt; else if (S.segs.length < 1200) S.segs.push({ k, from: vt - dt, to: vt }); }
    // motion signal → cycles
    if (hs.length) {
      const c = { x: hs.reduce((a, q) => a + q.c.x, 0) / hs.length, y: hs.reduce((a, q) => a + q.c.y, 0) / hs.length };
      if (S.prevC && S.prevN === hs.length && dt > 0) S.sig.push({ t: vt, v: Math.min(3, Math.hypot(c.x - S.prevC.x, c.y - S.prevC.y) / dt) });
      S.prevC = c; S.prevN = hs.length;
    }
    if (vt - S.lastCyc > 1) { S.lastCyc = vt; S.cyc = motionCycles(S.sig); }
  };

  const snapshot = (S, vt) => {
    const v = video.current; const len = isCam ? Math.max(1, vt) : v && v.duration ? v.duration : 0;
    return {
      live: true, t: vt, len, pass: S.pass, segs: mergeSegs(S.segs), lEl: S.el.L.map((e) => ({ ...e })), rEl: S.el.R.map((e) => ({ ...e })),
      cycles: S.cyc.cycles.slice(), cycleMarks: S.cyc.marks.slice(), period: S.cyc.period, cycleSource: "motion",
      fps: S.fpsT.length, hands: S.hands.length, handSides: S.hands.map((x) => x.side).join("+"), objects: S.objs.length,
      labels: Array.from(new Set(S.objs.map((b) => b.label))), allLabels: Object.keys(S.labels), inZone: S.inZ.L || S.inZ.R, zone: { ...S.zone }, zoneAuto: !S.zoneUser,
      phase: S.phaseNow, cur: { ...S.cur }, backend: eng.current ? eng.current.backend : "", camera: isCam,
    };
  };
  const passEnd = (S) => {
    const v = video.current; const snap = snapshot(S, (v && v.duration) || S.maxT || 0); snap.complete = true; snap.live = false; snap.t = 0;
    const covered = S.segs.reduce((q, x) => q + x.to - x.from, 0);
    if (covered >= 0.8 * snap.len) { window.ceLastStudy = snap; if (onPassRef.current) onPassRef.current(snap); }
    Object.assign(S, freshPass(), { pass: S.pass + 1 });
  };
  const push = (S, vt) => {
    const out = snapshot(S, vt);
    setUi({ t: vt, len: out.len, fps: out.fps, frame: Math.round(vt * 30), frames: Math.round(out.len * 30) });
    if (onLiveRef.current) onLiveRef.current(out);
  };

  const draw = (S) => {
    const c = canvas.current, v = video.current; if (!c || !v) return;
    const W = v.videoWidth || 1280, H = v.videoHeight || 720; if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    const o = optsRef.current, fs = Math.max(12, W / 60);
    g.lineWidth = Math.max(2, W / 400); g.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
    if (o.yai) {
      const z = S.zone, act = S.inZ.L || S.inZ.R; g.save(); g.setLineDash([10, 6]); g.strokeStyle = act ? "#22c55e" : "rgba(34,197,94,.7)"; g.lineWidth = Math.max(2, W / 320);
      g.strokeRect(z.x * W, z.y * H, z.w * W, z.h * H); g.restore();
      g.fillStyle = "rgba(34,197,94,.9)"; g.fillText((S.zoneUser ? "Needle zone" : "Work zone (auto)") + (act ? " · ACTIVE" : ""), z.x * W + 4, z.y * H + z.h * H - 6);
      S.objs.forEach((b) => {
        const col = boxCol(b.label), x = b.x * W, y = b.y * H, ww = b.w * W, hh = b.h * H, txt = b.label + " " + Math.round(b.score * 100) + "%";
        g.strokeStyle = col; g.strokeRect(x, y, ww, hh);
        const tw = g.measureText(txt).width + 8; g.fillStyle = col; g.fillRect(x, Math.max(0, y - fs - 6), tw, fs + 6);
        g.fillStyle = "#fff"; g.fillText(txt, x + 4, Math.max(fs, y - 5));
      });
      const head = "ONNX Local Engine · YOLOX-Nano (" + S.objs.length + " objects)";
      const tw = g.measureText(head).width + 16; g.fillStyle = "rgba(15,23,42,.8)"; g.fillRect(8, 8, tw, fs + 14);
      g.fillStyle = "#e2e8f0"; g.fillText(head, 16, 8 + fs + 3);
    }
    if (o.hand) S.hands.forEach((hd) => {
      if (!hd.side) return;
      const col = HAND_COL[hd.side]; g.strokeStyle = col; g.lineWidth = Math.max(2, W / 300);
      HAND_LINKS.forEach(([a, b]) => { g.beginPath(); g.moveTo(hd.lm[a].x * W, hd.lm[a].y * H); g.lineTo(hd.lm[b].x * W, hd.lm[b].y * H); g.stroke(); });
      hd.lm.forEach((p, i) => { g.beginPath(); g.fillStyle = i === 8 ? "#fde047" : "#fff"; g.arc(p.x * W, p.y * H, Math.max(2.5, W / 260), 0, 7); g.fill(); g.strokeStyle = col; g.stroke(); });
      const w0 = hd.lm[0], k = S.cur[hd.side] || "idle", e = EL[k] || EL.idle, tag = (hd.side === "L" ? "L/H " : "R/H ") + e.code + " · " + k;
      const tw = g.measureText(tag).width + 8, ty = Math.min(H - fs - 8, w0.y * H + 6);
      g.fillStyle = "rgba(15,23,42,.75)"; g.fillRect(w0.x * W + 4, ty, tw, fs + 6);
      g.fillStyle = col; g.fillText(tag, w0.x * W + 8, ty + fs);
    });
  };

  // ---- zone drawing ----
  const drag = useRef(null);
  const ptr = (e) => { const r = canvas.current.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if (optsRef.current.mirror) x = 1 - x; return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  const down = (e) => { if (!zoneDraw) return; drag.current = ptr(e); };
  const move = (e) => { if (!zoneDraw || !drag.current) return; const a = drag.current, b = ptr(e); st.current.zoneUser = true; st.current.zone = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.max(0.04, Math.abs(a.x - b.x)), h: Math.max(0.04, Math.abs(a.y - b.y)) }; draw(st.current); };
  const up = () => { if (drag.current) { drag.current = null; setZoneDraw(false); } };

  const toggle = () => { const v = video.current; if (!v) return; if (phase !== "ready") { start(); return; } if (v.paused || v.ended) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); } };
  const ended = () => { const v = video.current; if (!v) return; if (phase === "ready") passEnd(st.current); if (loop) { v.currentTime = 0; v.play(); } else setPlaying(false); };
  const meta = () => { const v = video.current; if (v && v.videoWidth) setAspect(v.videoWidth / v.videoHeight); setUi((u) => ({ ...u, len: (v && v.duration) || 0, frames: Math.round(((v && v.duration) || 0) * 30) })); draw(st.current); };
  const timeUpd = () => { const v = video.current; if (v && phase !== "ready") { setUi((u) => ({ ...u, t: v.currentTime })); if (onTime) onTime(v.currentTime); } };

  return h("div", null,
    h("div", { className: "relative bg-black mx-auto w-full", style: { aspectRatio: String(aspect), maxHeight: 460 } },
      h("div", { className: "absolute inset-0", style: { transform: opts.mirror ? "scaleX(-1)" : undefined } },
        h("video", { ref: video, className: "absolute inset-0 w-full h-full object-contain", playsInline: true, muted: true, crossOrigin: "anonymous", poster: src.poster, preload: "metadata", onLoadedMetadata: meta, onEnded: ended, onPause: () => setPlaying(false), onPlay: () => setPlaying(true), onTimeUpdate: timeUpd }),
        h("canvas", { ref: canvas, className: "absolute inset-0 w-full h-full object-contain " + (zoneDraw ? "cursor-crosshair" : ""), onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerLeave: up })),
      phase !== "ready" && h("div", { className: "absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center px-4" },
        phase === "loading" ? h("div", { className: "w-64 max-w-full" },
          h("div", { className: "text-[12px] text-slate-200 font-semibold mb-1" }, "Engine loading… ", Math.round(prog.p * 100) + "%"),
          h("div", { className: "h-2 rounded bg-slate-700 overflow-hidden" }, h("div", { className: "h-full bg-orange-500 transition-all", style: { width: Math.round(prog.p * 100) + "%" } })),
          h("div", { className: "mt-1 text-[10.5px] text-slate-400 font-mono" }, prog.txt),
          h("div", { className: "mt-2 text-[10px] text-slate-500" }, "MediaPipe Hand Landmarker + YOLOX-Nano ONNX · runs in your browser, nothing is uploaded"))
          : phase === "error" ? h("div", { className: "text-[12px] text-red-300" }, "⚠ ", err, h("div", null, h("button", { onClick: start, className: "mt-2 rounded bg-orange-500 px-3 py-1 text-white font-bold" }, "Retry")))
            : h("button", { onClick: start, className: "rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-3 text-white font-bold text-[14px] shadow-lg" }, "▶ Analyse live with AI", h("div", { className: "text-[10.5px] font-normal opacity-90" }, "Hand tracking + object detection on this video, in your browser"))),
      phase === "ready" && h("span", { className: "absolute top-2 right-2 rounded-full border border-slate-500 bg-black/60 px-2 py-0.5 text-[10px] text-slate-200" }, playing ? "● ANALYZING…" : "❚❚ PAUSED"),
      phase === "ready" && opts.hand && h("span", { className: "absolute bottom-2 left-2 rounded bg-black/60 px-1.5 text-[10px] text-amber-300 font-mono" }, "Hand tracking active (" + (eng.current ? eng.current.backend : "") + ")")),
    h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-800 text-[11px] text-slate-300" },
      h("button", { onClick: toggle, className: "w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center" }, h(playing ? Pause : Play, { size: 13 })),
      h("span", { className: "font-mono" }, mm(ui.t), " / ", isCam ? "LIVE" : mm(ui.len)),
      !isCam && h("input", { type: "range", min: 0, max: ui.len || 1, step: 0.04, value: ui.t, onChange: (e) => { if (video.current) video.current.currentTime = Number(e.target.value); setUi((u) => ({ ...u, t: Number(e.target.value) })); }, className: "flex-1 min-w-[120px] accent-blue-500" }),
      h("button", { onClick: () => setZoneDraw(!zoneDraw), className: "rounded px-2 py-0.5 border " + (zoneDraw ? "border-emerald-400 bg-emerald-600 text-white" : "border-slate-600 bg-slate-800") }, zoneDraw ? "Drag on the video…" : "✎ Draw needle zone"),
      h("span", { className: "w-full text-slate-500 font-mono" },
        (isCam ? "live camera" : Math.round((ui.t / (ui.len || 1)) * 100) + "% · frame " + ui.frame + "/" + ui.frames) + " · " + ui.fps + " fps analysed · Analyse on Browser" + (eng.current ? " (" + eng.current.backend + ")" : "") + (st.current.pass > 1 ? " · pass " + st.current.pass : ""))));
}
