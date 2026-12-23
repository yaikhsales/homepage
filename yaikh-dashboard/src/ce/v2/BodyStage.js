// CE v2 · AI Standing / AI Feeling — the live analysis stage: a <video> (stock clips, an uploaded file or the camera)
// with a canvas on top. kind "pose": MediaPipe Pose every frame → posture + RULA-style risk per worker (bodyCore).
// kind "face": MediaPipe Face Landmarker every frame → emotion, attention and fatigue per face (bodyCore).
// Snapshots go to the page 4× a second; a finished pass (the clip played through) goes to onPassDone.
// Library clips with a saved track (src.tracks[kind], recorded with the same MediaPipe models on the ORIGINAL,
// unblurred footage on our own computer) replay that track instead: the page shows the face-blurred video and the
// same measuring core reads the saved landmarks in step with it, so no face ever has to be shown or analysed here.
import React, { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import { loadBody, detectPose, detectFace } from "./bodyEngine";
import { newPoseState, analysePose, poseSnapshot, newFaceState, analyseFace, faceSnapshot, POSE_LINKS, RISK_BAND, POSTURE_COL, EMO_COL } from "./bodyCore";

const h = React.createElement;
const unpack = (a) => { const o = []; for (let i = 0; i + 1 < (a || []).length; i += 2) o.push({ x: a[i], y: a[i + 1] }); return o; };
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export default function BodyStage({ kind, src, mirror, speed, onLive, onPassDone, seekRef }) {
  const video = useRef(null), canvas = useRef(null), eng = useRef(null), st = useRef(null), last = useRef([]), track = useRef(null);
  const trackUrl = src.tracks && src.tracks[kind];
  const [phase, setPhase] = useState("idle");
  const [prog, setProg] = useState({ p: 0, txt: "" });
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState(false);
  const [ui, setUi] = useState({ t: 0, len: 0, fps: 0 });
  const [aspect, setAspect] = useState(16 / 9);
  const onLiveRef = useRef(onLive); onLiveRef.current = onLive;
  const onPassRef = useRef(onPassDone); onPassRef.current = onPassDone;
  const isCam = src.kind === "camera";
  const phone = typeof window !== "undefined" && window.innerWidth < 768;
  const fresh = () => (kind === "pose" ? newPoseState() : newFaceState());
  if (!st.current) st.current = { S: fresh(), fpsT: [], pass: 1, lastDet: 0 };

  const start = async () => {
    setErr("");
    if (trackUrl) {
      if (!track.current || track.current.url !== trackUrl) {
        setPhase("loading"); setProg({ p: 0.3, txt: "Loading the saved analysis…" });
        try { const r = await fetch(trackUrl); if (!r.ok) throw new Error("saved analysis " + r.status); track.current = { url: trackUrl, ...(await r.json()) }; } catch (e) { setPhase("error"); setErr(String(e.message || e)); return; }
      }
      setPhase("ready");
      const v = video.current; if (v) { v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}); }
      return;
    }
    if (!eng.current) {
      setPhase("loading");
      try { eng.current = await loadBody(kind, (p, txt) => setProg({ p, txt })); } catch (e) { setPhase("error"); setErr(String(e.message || e)); return; }
    }
    setPhase("ready");
    const v = video.current; if (v && !isCam) { v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  useEffect(() => {
    const v = video.current; if (!v) return undefined;
    let stream = null, dead = false;
    st.current = { S: fresh(), fpsT: [], pass: 1, lastDet: 0, lastFrame: -1 }; last.current = []; setUi({ t: 0, len: 0, fps: 0 }); setPlaying(false);
    if (isCam) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: kind === "face" ? "user" : "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        .then((s) => { if (dead) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; v.srcObject = s; v.play().catch(() => {}); start(); })
        .catch((e) => { setPhase("error"); setErr("Camera not available: " + (e.message || e.name)); });
    } else { v.srcObject = null; v.src = src.url; v.load(); if (src.autostart && !phone) start(); }
    return () => { dead = true; if (stream) stream.getTracks().forEach((t) => t.stop()); v.pause(); if (isCam) v.srcObject = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src.url, src.kind, kind, trackUrl]);

  useEffect(() => { if (video.current) video.current.playbackRate = speed || 1; }, [speed, phase]);
  useEffect(() => { if (seekRef) seekRef.current = (s) => { const v = video.current; if (v && !isCam) v.currentTime = Math.max(0, s); }; });

  const snap = (t) => { const S = st.current.S; return kind === "pose" ? poseSnapshot(S, t) : faceSnapshot(S, t); };
  const passEnd = () => {
    const v = video.current, R = st.current, len = (v && v.duration) || R.S.maxT;
    if (R.S.maxT >= 0.8 * len) { const s = { ...snap(len), len, complete: true }; window.ceLastBodyStudy = s; if (onPassRef.current) onPassRef.current(s); }
    R.S = fresh(); R.pass += 1; R.lastFrame = -1;
  };

  useEffect(() => {
    if (phase !== "ready") return undefined;
    const v = video.current; let stop = false, handle = null, lastPush = 0, camStart = 0, lastSig = "";
    const useVfc = typeof v.requestVideoFrameCallback === "function";
    const next = () => { if (stop) return; handle = useVfc ? v.requestVideoFrameCallback(step) : requestAnimationFrame(step); };
    const step = () => {
      if (stop) return;
      const R = st.current, now = performance.now();
      if (isCam && !camStart) camStart = now;
      const t = isCam ? (now - camStart) / 1000 : v.currentTime;
      const T = track.current && track.current.url === trackUrl ? track.current : null;
      if (T && v.readyState >= 2 && !v.paused && !v.ended) {
        // saved track: feed the frame recorded nearest this video time (once per recorded frame)
        const i = Math.max(0, Math.min(T.frames.length - 1, Math.round(t * T.fps)));
        if (i !== R.lastFrame) {
          R.lastFrame = i; const F = T.frames[i];
          try {
            if (kind === "pose") last.current = analysePose(R.S, (F.p || []).map((lm) => lm.map(([x, y, z, vv]) => ({ x, y, z, v: vv }))), t);
            else { const faces = (F.f || []).map((f) => ({ box: { x: f.box[0], y: f.box[1], w: f.box[2], h: f.box[3] }, bs: f.bs, yaw: f.yaw, pitch: f.pitch, lm: unpack(f.lm), links: T.links })); last.current = analyseFace(R.S, faces, t); last.current.faces = faces; }
          } catch (e) { last.current = []; }
          R.fpsT.push(now); while (R.fpsT.length && now - R.fpsT[0] > 1000) R.fpsT.shift();
        }
      } else if (!T && v.readyState >= 2 && !v.paused && !v.ended && now - R.lastDet >= (phone ? 66 : 0)) {
        R.lastDet = now;
        try {
          if (kind === "pose") last.current = analysePose(R.S, detectPose(eng.current, v, now), t);
          else { const faces = detectFace(eng.current, v, now); last.current = analyseFace(R.S, faces, t); last.current.faces = faces; }
        } catch (e) { last.current = []; }
        R.fpsT.push(now); while (R.fpsT.length && now - R.fpsT[0] > 1000) R.fpsT.shift();
      }
      draw();
      // push at once when a shown label / score changes, so the panel never shows a different value from the overlay
      const sig = (last.current || []).map((m) => (m.w ? m.w.id + m.r.k + m.r.rula : m.f ? m.f.id + (m.r && m.r.emo) : "")).join("|");
      if (now - lastPush > 250 || sig !== lastSig) {
        lastSig = sig; lastPush = now; const s = snap(t); s.live = true; s.len = isCam ? Math.max(1, t) : v.duration || 0; s.fps = R.fpsT.length; s.backend = T ? "saved analysis" : eng.current ? eng.current.backend : ""; s.pass = R.pass; setUi({ t, len: s.len, fps: s.fps }); if (onLiveRef.current) onLiveRef.current(s); }
      next();
    };
    next();
    return () => { stop = true; if (handle !== null) { if (useVfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(handle); else cancelAnimationFrame(handle); } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, src.url]);

  const draw = () => {
    const c = canvas.current, v = video.current; if (!c || !v) return;
    const W = v.videoWidth || 1280, H = v.videoHeight || 720; if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    const fs = Math.max(12, W / 60); g.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
    const tag = (txt, x0, y, col) => { const tw = g.measureText(txt).width + 10; const x = Math.max(0, Math.min(W - tw, x0)); const ty = Math.max(0, Math.min(H - fs - 8, y)); g.fillStyle = "rgba(15,23,42,.78)"; g.fillRect(x, ty, tw, fs + 8); g.fillStyle = col; g.fillText(txt, x + 5, ty + fs + 1); };
    if (kind === "pose") {
      (last.current || []).forEach((m) => {
        const lm = m.lm; if (!lm) return;
        const band = RISK_BAND(m.r.rula), col = band.col;
        g.strokeStyle = col; g.lineWidth = Math.max(2.5, W / 320);
        POSE_LINKS.forEach(([a, b]) => { if (lm[a].v < 0.3 || lm[b].v < 0.3) return; g.beginPath(); g.moveTo(lm[a].x * W, lm[a].y * H); g.lineTo(lm[b].x * W, lm[b].y * H); g.stroke(); });
        [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((k) => { if (lm[k].v < 0.3) return; g.beginPath(); g.fillStyle = "#fff"; g.arc(lm[k].x * W, lm[k].y * H, Math.max(3, W / 300), 0, 7); g.fill(); });
        if (m.r.box) { g.save(); g.setLineDash([8, 6]); g.lineWidth = 1.5; g.strokeRect(m.r.box.x * W - 6, m.r.box.y * H - 6, m.r.box.w * W + 12, m.r.box.h * H + 12); g.restore(); }
        const x = m.r.box ? m.r.box.x * W - 6 : lm[0].x * W, y = m.r.box ? m.r.box.y * H - fs - 16 : lm[0].y * H - 30;
        tag(m.w.id + " · " + m.r.k + " · RULA " + m.r.rula, x, y, POSTURE_COL[m.r.k] || col);
      });
      const head = "MediaPipe Pose · " + ((last.current && last.current.length) || 0) + " worker(s)" + (track.current && trackUrl ? " · saved analysis" : "");
      tag(head, 8, 8, "#e2e8f0");
    } else {
      const faces = (last.current && last.current.faces) || [];
      (last.current || []).forEach((m) => {
        const x = m.x, r = m.r; if (!x || !r) return;
        const col = EMO_COL[r.emo] || "#94a3b8";
        g.strokeStyle = col; g.lineWidth = Math.max(2, W / 400);
        g.strokeRect(x.box.x * W, x.box.y * H, x.box.w * W, x.box.h * H);
        if (x.lm && x.links) {
          g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.2;
          x.links.forEach(([i, j]) => { const a = x.lm[i], b = x.lm[j]; if (!a || !b) return; g.beginPath(); g.moveTo(a.x * W, a.y * H); g.lineTo(b.x * W, b.y * H); g.stroke(); });
        } else if (x.lm && eng.current && eng.current.vision) {
          const FL = eng.current.vision.FaceLandmarker, sets = [FL.FACE_LANDMARKS_LEFT_EYE, FL.FACE_LANDMARKS_RIGHT_EYE, FL.FACE_LANDMARKS_LIPS, FL.FACE_LANDMARKS_LEFT_EYEBROW, FL.FACE_LANDMARKS_RIGHT_EYEBROW, FL.FACE_LANDMARKS_FACE_OVAL].filter(Boolean);
          g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.2;
          sets.forEach((set) => set.forEach(({ start, end }) => { const a = x.lm[start], b = x.lm[end]; if (!a || !b) return; g.beginPath(); g.moveTo(a.x * W, a.y * H); g.lineTo(b.x * W, b.y * H); g.stroke(); }));
        }
        const pct = Math.round((r.p[r.emo] || 0) * 100);
        tag(m.f.id + " · " + r.emo + " " + pct + "% · " + (r.closed ? "eyes closed" : r.onWork ? "on work" : "looking away"), x.box.x * W, x.box.y * H - fs - 12, col);
      });
      tag("MediaPipe Face · " + faces.length + " face(s)" + (faces.length ? "" : " — face not visible") + (track.current && trackUrl ? " · saved analysis" : ""), 8, 8, "#e2e8f0");
    }
  };

  const toggle = () => { const v = video.current; if (!v) return; if (phase !== "ready") { start(); return; } if (v.paused || v.ended) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); } };
  const ended = () => { const v = video.current; if (!v) return; if (phase === "ready") passEnd(); v.currentTime = 0; v.play().catch(() => {}); };
  const meta = () => { const v = video.current; if (v && v.videoWidth) setAspect(v.videoWidth / v.videoHeight); setUi((u) => ({ ...u, len: (v && v.duration) || 0 })); };
  const timeUpd = () => { const v = video.current; if (v && phase !== "ready") setUi((u) => ({ ...u, t: v.currentTime })); };

  return h("div", null,
    h("div", { className: "relative bg-black mx-auto w-full", style: { aspectRatio: String(aspect), maxHeight: 460 } },
      h("div", { className: "absolute inset-0", style: { transform: mirror ? "scaleX(-1)" : undefined } },
        h("video", { ref: video, className: "absolute inset-0 w-full h-full object-contain", playsInline: true, muted: true, crossOrigin: "anonymous", poster: src.poster, preload: "metadata", onLoadedMetadata: meta, onEnded: ended, onPause: () => setPlaying(false), onPlay: () => setPlaying(true), onTimeUpdate: timeUpd }),
        h("canvas", { ref: canvas, className: "absolute inset-0 w-full h-full object-contain pointer-events-none" })),
      phase !== "ready" && h("div", { className: "absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center px-4" },
        phase === "loading" ? h("div", { className: "w-64 max-w-full" },
          h("div", { className: "text-[12px] text-slate-200 font-semibold mb-1" }, "Engine loading… ", Math.round(prog.p * 100) + "%"),
          h("div", { className: "h-2 rounded bg-slate-700 overflow-hidden" }, h("div", { className: "h-full bg-orange-500 transition-all", style: { width: Math.round(prog.p * 100) + "%" } })),
          h("div", { className: "mt-1 text-[10.5px] text-slate-400 font-mono" }, prog.txt),
          h("div", { className: "mt-2 text-[10px] text-slate-500" }, (kind === "pose" ? "MediaPipe Pose Landmarker" : "MediaPipe Face Landmarker + blendshapes") + " · runs in your browser, nothing is uploaded"))
          : phase === "error" ? h("div", { className: "text-[12px] text-red-300" }, "⚠ ", err, h("div", null, h("button", { onClick: start, className: "mt-2 rounded bg-orange-500 px-3 py-1 text-white font-bold" }, "Retry")))
            : h("button", { onClick: start, className: "rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-3 text-white font-bold text-[14px] shadow-lg" }, "▶ Analyse live with AI", h("div", { className: "text-[10.5px] font-normal opacity-90" }, kind === "pose" ? "Body pose, posture and ergonomic risk on this video, in your browser" : "Face, emotion, attention and fatigue on this video, in your browser"))),
      phase === "ready" && h("span", { className: "absolute top-2 right-2 rounded-full border border-slate-500 bg-black/60 px-2 py-0.5 text-[10px] text-slate-200" }, playing ? "● ANALYZING…" : "❚❚ PAUSED")),
    h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-800 text-[11px] text-slate-300" },
      h("button", { onClick: toggle, className: "w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center" }, h(playing ? Pause : Play, { size: 13 })),
      h("span", { className: "font-mono" }, mm(ui.t), " / ", isCam ? "LIVE" : mm(ui.len)),
      !isCam && h("input", { type: "range", min: 0, max: ui.len || 1, step: 0.04, value: ui.t, onChange: (e) => { if (video.current) video.current.currentTime = Number(e.target.value); setUi((u) => ({ ...u, t: Number(e.target.value) })); }, className: "flex-1 min-w-[120px] accent-blue-500" }),
      h("span", { className: "w-full text-slate-500 font-mono" }, (isCam ? "live camera" : Math.round((ui.t / (ui.len || 1)) * 100) + "%") + " · " + ui.fps + " fps analysed · " + (trackUrl ? "Saved analysis of the original clip" : "Analyse on Browser" + (eng.current ? " (" + eng.current.backend + ")" : "")) + (st.current.pass > 1 ? " · pass " + st.current.pass : ""))));
}
