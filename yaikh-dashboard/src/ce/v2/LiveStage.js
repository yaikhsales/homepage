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
import { loadEngineFor, detectObjects, detectHands, HAND_LINKS } from "./cvEngine";
import { EL, codeName } from "./TwoHand";
import "./codeSets";
import { freshPass, newState, analyse, mergeSegs } from "./motionCore";

const h = React.createElement;
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const BOX_COL = { person: "#22c55e", fabric: "#ec4899", scissors: "#ef4444", cutter: "#ef4444", "sewing table": "#a855f7", "work bench": "#a855f7", bundle: "#ec4899", garment: "#ec4899", carton: "#f59e0b", machine: "#eab308", phone: "#06b6d4", chair: "#64748b", bottle: "#3b82f6", cup: "#3b82f6", hanger: "#f97316", "ticket / tag": "#14b8a6", spool: "#8b5cf6" };
const boxCol = (l) => BOX_COL[l] || "#f97316";
const HAND_COL = { L: "#38bdf8", R: "#fb923c" };


export default function LiveStage({ src, opts, speed, loop, onLive, onPassDone, onTime, seekRef, slot, range, ctlRef, onError, maxH }) {
  const rangeRef = useRef(range); rangeRef.current = range;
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

  const resetAll = () => { st.current = newState(); };
  if (!st.current) resetAll();

  // ---- engine ----
  const start = async () => {
    setErr("");
    if (!eng.current) {
      setPhase("loading");
      try { eng.current = await loadEngineFor(slot, (p, txt) => setProg({ p, txt })); } catch (e) { setPhase("error"); setErr(String(e.message || e)); if (onError) onError(e); return; }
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
  // a cycle window [from, to] inside the clip: start there and loop it
  const inRange = (v) => { const r = rangeRef.current; if (!r || isCam || !v) return; if (v.currentTime >= r[1] || v.currentTime < r[0] - 0.25) v.currentTime = r[0]; };
  useEffect(() => { if (ctlRef) ctlRef.current = {
    play: () => { const v = video.current; if (!v) return; if (rangeRef.current) v.currentTime = rangeRef.current[0]; if (phase !== "ready") start(); else { v.muted = true; v.play().catch(() => {}); } },
    pause: () => { if (video.current) video.current.pause(); },
    seek: (s) => { const v = video.current; if (v) v.currentTime = Math.max(0, s); },
  }; });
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
      inRange(v);
      const vt = isCam ? (now - S.camStart) / 1000 : v.currentTime;
      if (v.readyState >= 2 && !v.paused && !v.ended) {
        let fresh = !o.hand;
        if (o.hand && now - S.lastHand >= (phone ? 66 : 0)) { try { S.hands = detectHands(eng.current, v, now); } catch (e) { S.hands = []; } S.lastHand = now; fresh = true; }
        else if (!o.hand) S.hands = [];
        if (o.yai && !S.yoloBusy && now - S.lastYolo > (phone ? 800 : 280)) {
          S.yoloBusy = true; S.lastYolo = now;
          detectObjects(eng.current, v).then((b) => { S.objs = b; b.forEach((x) => { S.labels[x.label] = 1; }); }).catch(() => {}).finally(() => { S.yoloBusy = false; });
        } else if (!o.yai) S.objs = [];
        if (fresh) analyse(S, vt); // on a phone hands are found every other frame — measure only on those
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
      const w0 = hd.lm[0], k = S.cur[hd.side] || "idle", e = EL[k] || EL.idle, tag = (hd.side === "L" ? "L/H " : "R/H ") + codeName(EL[k] ? k : "idle") + " · " + k;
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
  const meta = () => { const v = video.current; inRange(v); if (v && v.videoWidth) setAspect(v.videoWidth / v.videoHeight); setUi((u) => ({ ...u, len: (v && v.duration) || 0, frames: Math.round(((v && v.duration) || 0) * 30) })); draw(st.current); };
  const timeUpd = () => { const v = video.current; if (v && phase !== "ready") { setUi((u) => ({ ...u, t: v.currentTime })); if (onTime) onTime(v.currentTime); } };

  return h("div", null,
    h("div", { className: "relative bg-black mx-auto w-full", style: { aspectRatio: String(aspect), maxHeight: maxH || 460 } },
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
