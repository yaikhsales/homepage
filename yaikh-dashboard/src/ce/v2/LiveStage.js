// CE v2 · AI Motion — the real analysis stage: a <video> (sample clip, uploaded file or live camera) with a
// canvas on top. Every frame goes through MediaPipe Hand Landmarker; every few frames through YOLOX-Nano.
// From the hand tracks it measures, for real: moving / idle per hand, needle-zone entries → cycles, and an
// action timeline (pick · adjust · sew · place · idle). The parent page turns that into SMV, CV, GSD and the
// two-handed chart. Nothing leaves the browser.
import React, { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import { loadEngine, detectObjects, detectHands, HAND_LINKS } from "./cvEngine";

const h = React.createElement;
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const BOX_COL = { person: "#22c55e", scissors: "#ef4444", cutter: "#ef4444", "sewing table": "#a855f7", "work bench": "#a855f7", bundle: "#ec4899", garment: "#ec4899", carton: "#f59e0b", machine: "#eab308", phone: "#06b6d4", chair: "#64748b", bottle: "#3b82f6", cup: "#3b82f6", hanger: "#f97316", "ticket / tag": "#14b8a6", spool: "#8b5cf6" };
const boxCol = (l) => BOX_COL[l] || "#f97316";
const HAND_COL = { L: "#38bdf8", R: "#fb923c" };
const GSD = {
  L: { pick: ["BF1S", "Pick panel with one hand"], adjust: ["DZ1W", "Align parts to a position"], sew: ["GD1H", "Guide fabric at presser foot"], place: ["TZYW", "Reaching to hanger area"], idle: ["IDLE", "Idle / Delay"] },
  R: { pick: ["BF1S", "Pick panel with one hand"], adjust: ["TZFP", "Adjust panel / smooth"], sew: ["YZYJ", "Move panel under presser foot"], place: ["FP1S", "Dispose finished part"], idle: ["IDLE", "Idle / Delay"] },
};
const PHASES = ["pick", "adjust", "sew", "place", "idle"];
const MOVE = 0.06;      // hand speed (frame-widths / s) above which a hand counts as moving
const FAST = 0.55;      // fast motion inside the zone = adjust, slow = sew
const MIN_CYCLE = 2.0;  // s — shorter gaps are hand jitter at the zone edge, not a new cycle
const DEF_ZONE = { x: 0.33, y: 0.3, w: 0.34, h: 0.42 };

const inRect = (p, z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
const newStats = () => ({ segs: [], hand: { L: Object.fromEntries(PHASES.map((p) => [p, 0])), R: Object.fromEntries(PHASES.map((p) => [p, 0])) } });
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

export default function LiveStage({ src, opts, speed, loop, onLive, seekRef, onEnd }) {
  const wrap = useRef(null), video = useRef(null), canvas = useRef(null);
  const eng = useRef(null), st = useRef(null), live = useRef(null);
  const [phase, setPhase] = useState("idle"); // idle | loading | ready | error
  const [prog, setProg] = useState({ p: 0, txt: "" });
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState(false);
  const [ui, setUi] = useState({ t: 0, len: 0, fps: 0, frame: 0, frames: 0 });
  const [aspect, setAspect] = useState(16 / 9);
  const [zoneDraw, setZoneDraw] = useState(false);
  const optsRef = useRef(opts); optsRef.current = opts;
  const onLiveRef = useRef(onLive); onLiveRef.current = onLive;
  const isCam = src.kind === "camera";
  const phone = typeof window !== "undefined" && window.innerWidth < 768;

  const resetAll = () => {
    st.current = {
      zone: { ...DEF_ZONE }, prevT: null, prevVt: null, prevHand: {}, cycles: [], pass: 1, inZone: false, zoneSince: 0, lastEntry: null,
      sig: [], lastPeak: null, peakCycles: [], objs: [], lastYolo: 0, yoloBusy: false, lastHand: 0, hands: [], fpsT: [], cur: "idle", ...newStats(),
    };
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
    const v = video.current; if (v) { v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  // ---- source ----
  useEffect(() => {
    const v = video.current; if (!v) return undefined;
    let stream = null, dead = false;
    resetAll(); setUi({ t: 0, len: 0, fps: 0, frame: 0, frames: 0 }); setPlaying(false);
    if (isCam) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        .then((s) => { if (dead) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; v.srcObject = s; start(); })
        .catch((e) => { setPhase("error"); setErr("Camera not available: " + (e.message || e.name)); });
    } else { v.srcObject = null; v.src = src.url; v.load(); if (src.autostart && !phone) start(); }
    return () => { dead = true; if (stream) stream.getTracks().forEach((t) => t.stop()); v.pause(); if (isCam) v.srcObject = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src.url, src.kind]);

  useEffect(() => { if (video.current) video.current.playbackRate = speed || 1; }, [speed, phase]);
  useEffect(() => { if (video.current) video.current.loop = false; }, []);
  useEffect(() => { if (seekRef) seekRef.current = (s) => { const v = video.current; if (v && !isCam) v.currentTime = Math.max(0, s); }; }, [seekRef, isCam]);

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
        // wrap of a looping file → new pass: keep cycles, restart timeline + per-pass hand totals
        if (S.prevVt !== null && vt + 0.25 < S.prevVt) { Object.assign(S, newStats(), { pass: S.pass + 1, lastEntry: null, prevHand: {}, sig: [], lastPeak: null }); }
        if (o.hand && now - S.lastHand >= (phone ? 66 : 0)) {
          try { S.hands = detectHands(eng.current, v, now); } catch (e) { S.hands = []; }
          S.lastHand = now;
        } else if (!o.hand) S.hands = [];
        if (o.yai && !S.yoloBusy && now - S.lastYolo > (phone ? 800 : 280)) {
          S.yoloBusy = true; S.lastYolo = now;
          detectObjects(eng.current, v).then((b) => { S.objs = b; }).catch(() => {}).finally(() => { S.yoloBusy = false; });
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

  const analyse = (S, vt) => {
    const dt = S.prevT === null ? 0 : Math.min(0.25, Math.max(0, vt - S.prevT)); S.prevT = vt;
    const z = S.zone, zc = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const seen = {};
    let anyMove = false, anyIn = false, maxSp = 0, approach = 0;
    S.hands.forEach((hd) => {
      const p = { x: (hd.lm[0].x + hd.lm[8].x + hd.lm[9].x) / 3, y: (hd.lm[0].y + hd.lm[8].y + hd.lm[9].y) / 3 };
      const prev = S.prevHand[hd.side];
      const sp = prev && dt > 0 ? Math.hypot(p.x - prev.x, p.y - prev.y) / dt : 0;
      const inZ = inRect(hd.lm[8], z) || inRect(p, z);
      const dz = Math.hypot(p.x - zc.x, p.y - zc.y), dzPrev = prev ? Math.hypot(prev.x - zc.x, prev.y - zc.y) : dz;
      hd.moving = sp > MOVE; hd.inZone = inZ; hd.speed = sp;
      if (hd.moving) anyMove = true; if (inZ) anyIn = true; maxSp = Math.max(maxSp, sp); approach += dzPrev - dz;
      seen[hd.side] = hd; S.prevHand[hd.side] = p;
    });
    ["L", "R"].forEach((s) => { if (!seen[s]) delete S.prevHand[s]; });
    let k = "idle";
    if (S.hands.length && anyMove) k = anyIn ? (maxSp > FAST ? "adjust" : "sew") : approach > 0 ? "pick" : "place";
    else if (S.hands.length && anyIn) k = "sew";
    S.cur = k;
    if (dt > 0) {
      const last = S.segs[S.segs.length - 1];
      if (last && last.k === k && Math.abs(last.to - (vt - dt)) < 0.3) last.to = vt; else if (S.segs.length < 900) S.segs.push({ k, from: vt - dt, to: vt });
      ["L", "R"].forEach((s) => {
        const hd = seen[s]; const hk = !hd || !hd.moving ? (hd && hd.inZone ? "sew" : "idle") : hd.inZone ? (hd.speed > FAST ? "adjust" : "sew") : k === "pick" || k === "place" ? k : "pick";
        S.hand[s][hk] += dt;
      });
    }
    // cycles: debounced needle-zone entries
    if (anyIn !== S.inZone) {
      if (!S.pend || S.pend.v !== anyIn) S.pend = { v: anyIn, t: vt };
      else if (vt - S.pend.t >= 0.4) {
        S.inZone = anyIn; S.pend = null;
        if (anyIn) { const te = vt; if (S.lastEntry !== null && te - S.lastEntry >= MIN_CYCLE) S.cycles.push(te - S.lastEntry); if (S.lastEntry === null || te - S.lastEntry >= MIN_CYCLE) S.lastEntry = te; }
      }
    } else S.pend = null;
    // fallback: periodicity of the hands' horizontal position (peaks), for close-ups where hands never leave the zone
    if (S.hands.length) {
      const x = S.hands.reduce((a, hd) => a + hd.lm[0].x, 0) / S.hands.length;
      const sm = S.sig.length ? S.sig[S.sig.length - 1].v * 0.8 + x * 0.2 : x;
      S.sig.push({ t: vt, v: sm }); if (S.sig.length > 400) S.sig.shift();
      const n = S.sig.length;
      if (n > 6) {
        const a = S.sig[n - 3], b = S.sig[n - 2], c = S.sig[n - 1];
        if (b.v >= a.v && b.v > c.v) {
          const since = S.sig.filter((q) => S.lastPeak === null || q.t > S.lastPeak.t);
          const low = Math.min(...since.map((q) => q.v));
          if (b.v - low > 0.035 && (S.lastPeak === null || b.t - S.lastPeak.t >= MIN_CYCLE)) { if (S.lastPeak) S.peakCycles.push(b.t - S.lastPeak.t); S.lastPeak = b; }
        }
      }
    }
  };

  const draw = (S) => {
    const c = canvas.current, v = video.current; if (!c || !v) return;
    const W = v.videoWidth || 960, H = v.videoHeight || 540; if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    const o = optsRef.current, fs = Math.max(12, W / 60);
    g.lineWidth = Math.max(2, W / 400); g.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
    if (o.yai) {
      // needle / work zone
      const z = S.zone; g.save(); g.setLineDash([10, 6]); g.strokeStyle = S.inZone ? "#22c55e" : "rgba(34,197,94,.7)"; g.lineWidth = Math.max(2, W / 320);
      g.strokeRect(z.x * W, z.y * H, z.w * W, z.h * H); g.restore();
      g.fillStyle = "rgba(34,197,94,.85)"; const zl = S.inZone ? "Needle zone · ACTIVE" : "Needle zone"; g.fillText(zl, z.x * W + 4, z.y * H + z.h * H - 6);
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
      const col = HAND_COL[hd.side]; g.strokeStyle = col; g.lineWidth = Math.max(2, W / 300);
      HAND_LINKS.forEach(([a, b]) => { g.beginPath(); g.moveTo(hd.lm[a].x * W, hd.lm[a].y * H); g.lineTo(hd.lm[b].x * W, hd.lm[b].y * H); g.stroke(); });
      hd.lm.forEach((p, i) => { g.beginPath(); g.fillStyle = i === 8 ? "#fde047" : "#fff"; g.arc(p.x * W, p.y * H, Math.max(2.5, W / 260), 0, 7); g.fill(); g.strokeStyle = col; g.stroke(); });
      const w0 = hd.lm[0]; const tag = (hd.side === "L" ? "L/H " : "R/H ") + (hd.moving ? "moving" : "idle");
      g.fillStyle = col; g.fillText(tag, w0.x * W + 6, Math.min(H - 6, w0.y * H + fs + 4));
    });
  };

  const push = (S, vt) => {
    const v = video.current; const len = isCam ? Math.max(1, vt) : v && v.duration ? v.duration : 0;
    const fps = S.fpsT.length;
    const zoneCycles = S.cycles, cycles = zoneCycles.length ? zoneCycles : S.peakCycles;
    const rows = (s) => PHASES.filter((p) => S.hand[s][p] > 0.05).map((p) => ({ code: GSD[s][p][0], desc: GSD[s][p][1], s: S.hand[s][p], k: p }));
    const out = {
      live: true, t: vt, len, segs: mergeSegs(S.segs), cycles: cycles.slice(), cycleSource: zoneCycles.length ? "zone" : "motion", pass: S.pass,
      lh: rows("L"), rh: rows("R"), fps, hands: S.hands.length, handSides: S.hands.map((x) => x.side).join("+"), objects: S.objs.length,
      labels: Array.from(new Set(S.objs.map((b) => b.label))), inZone: S.inZone, phase: S.cur, backend: eng.current ? eng.current.backend : "", camera: isCam,
    };
    live.current = out; setUi({ t: vt, len, fps, frame: Math.round(vt * 25), frames: Math.round(len * 25) });
    if (onLiveRef.current) onLiveRef.current(out);
  };

  // ---- zone drawing ----
  const drag = useRef(null);
  const ptr = (e) => { const r = canvas.current.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if (optsRef.current.mirror) x = 1 - x; return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  const down = (e) => { if (!zoneDraw) return; drag.current = ptr(e); };
  const move = (e) => { if (!zoneDraw || !drag.current) return; const a = drag.current, b = ptr(e); st.current.zone = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.max(0.04, Math.abs(a.x - b.x)), h: Math.max(0.04, Math.abs(a.y - b.y)) }; draw(st.current); };
  const up = () => { if (drag.current) { drag.current = null; setZoneDraw(false); st.current.lastEntry = null; } };

  const toggle = () => { const v = video.current; if (!v) return; if (phase !== "ready") { start(); return; } if (v.paused || v.ended) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); } };
  const ended = () => { const v = video.current; if (loop && v) { v.currentTime = 0; v.play(); } else { setPlaying(false); if (onEnd) onEnd(); } };
  const meta = () => { const v = video.current; if (v && v.videoWidth) setAspect(v.videoWidth / v.videoHeight); draw(st.current); };

  return h("div", null,
    h("div", { ref: wrap, className: "relative bg-black mx-auto w-full", style: { aspectRatio: String(aspect), maxHeight: 460 } },
      h("div", { className: "absolute inset-0", style: { transform: opts.mirror ? "scaleX(-1)" : undefined } },
        h("video", { ref: video, className: "absolute inset-0 w-full h-full object-contain", playsInline: true, muted: true, crossOrigin: "anonymous", poster: src.poster, onLoadedMetadata: meta, onEnded: ended, onPause: () => setPlaying(false), onPlay: () => setPlaying(true) }),
        h("canvas", { ref: canvas, className: "absolute inset-0 w-full h-full object-contain " + (zoneDraw ? "cursor-crosshair" : ""), onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerLeave: up })),
      phase !== "ready" && h("div", { className: "absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center px-4" },
        phase === "loading" ? h("div", { className: "w-64 max-w-full" },
          h("div", { className: "text-[12px] text-slate-200 font-semibold mb-1" }, "Engine loading… ", Math.round(prog.p * 100) + "%"),
          h("div", { className: "h-2 rounded bg-slate-700 overflow-hidden" }, h("div", { className: "h-full bg-orange-500 transition-all", style: { width: Math.round(prog.p * 100) + "%" } })),
          h("div", { className: "mt-1 text-[10.5px] text-slate-400 font-mono" }, prog.txt),
          h("div", { className: "mt-2 text-[10px] text-slate-500" }, "MediaPipe Hand Landmarker + YOLOX-Nano ONNX · runs in your browser, nothing is uploaded"))
          : phase === "error" ? h("div", { className: "text-[12px] text-red-300" }, "⚠ ", err, h("div", null, h("button", { onClick: start, className: "mt-2 rounded bg-orange-500 px-3 py-1 text-white font-bold" }, "Retry")))
            : h("button", { onClick: start, className: "rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-3 text-white font-bold text-[14px] shadow-lg" }, "▶ Run real AI analysis", h("div", { className: "text-[10.5px] font-normal opacity-90" }, "Hand tracking + object detection in your browser (~12 MB first time)"))),
      phase === "ready" && h("span", { className: "absolute top-2 right-2 rounded-full border border-slate-500 bg-black/60 px-2 py-0.5 text-[10px] text-slate-200" }, playing ? "● ANALYZING…" : "❚❚ PAUSED"),
      phase === "ready" && opts.hand && h("span", { className: "absolute bottom-2 left-2 rounded bg-black/60 px-1.5 text-[10px] text-amber-300 font-mono" }, "Hand tracking active (" + (eng.current ? eng.current.backend : "") + ")")),
    h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-800 text-[11px] text-slate-300" },
      h("button", { onClick: toggle, className: "w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center" }, h(playing ? Pause : Play, { size: 13 })),
      h("span", { className: "font-mono" }, mm(ui.t), " / ", isCam ? "LIVE" : mm(ui.len)),
      !isCam && h("input", { type: "range", min: 0, max: ui.len || 1, step: 0.04, value: ui.t, onChange: (e) => { if (video.current) video.current.currentTime = Number(e.target.value); }, className: "flex-1 min-w-[120px] accent-blue-500" }),
      h("button", { onClick: () => setZoneDraw(!zoneDraw), className: "rounded px-2 py-0.5 border " + (zoneDraw ? "border-emerald-400 bg-emerald-600 text-white" : "border-slate-600 bg-slate-800") }, zoneDraw ? "Drag on the video…" : "✎ Draw needle zone"),
      h("span", { className: "w-full text-slate-500 font-mono" },
        (isCam ? "live camera" : Math.round((ui.t / (ui.len || 1)) * 100) + "% · frame " + ui.frame + "/" + ui.frames) + " · " + ui.fps + " fps analysed · Analyse on Browser" + (eng.current ? " (" + eng.current.backend + ")" : "") + (st.current.pass > 1 ? " · pass " + st.current.pass : ""))));
}
