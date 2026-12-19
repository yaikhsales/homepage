// CE v2 · Standard Time · Operation Video — the AI Vision hub and its four modules, laid out like the
// CE Dashboard V2 screens: AI Motion (video library, analysis stage, station time study, GSD, two-handed
// process chart, action timeline), Video (process videos → working-hours curve, scatter vs SMV, benchmark,
// PK), AI Standing (scene / station activity) and AI Feeling (pose / falling, emotion, still photo).
// AI Motion opens on a REAL video analysed live in the browser (LiveStage.js + cvEngine.js: MediaPipe hands +
// YOLOX-Nano); the ST Ops / IE Mobile items still play the drawn station with generated cycles (kit.js). Written with React.createElement.
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Play, Pause, Search, Cloud, Archive, Pencil, Trash2, Video, ImageIcon } from "lucide-react";
import { h, KM, Shell, Chip, Heading, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, IE_TEAM, OPERATORS, hash, rnd, fmt, daysAgo, today } from "./kit";
import { CeIcon } from "./icons";

const BASE = "/dashboard/ce/operation-video";
// The real engine (MediaPipe hands + YOLOX-Nano) only loads when a real video is opened.
const LiveStage = React.lazy(() => import("./LiveStage"));
const PUB = process.env.PUBLIC_URL || "";
const SAMPLES = [
  { id: "sample-line", kind: "sample", file: "Sewing line · Station 05 (sample-line.mp4)", url: PUB + "/cv/samples/sewing-line.mp4", poster: PUB + "/cv/samples/sewing-line.jpg", op: "Join panel · single needle", machine: "SNLS · Juki DDL", part: "Panel · Woven shirt", by: "Sample clip (Pexels licence)" },
  { id: "sample-hands", kind: "sample", file: "Hands at needle · close-up (sample-hands.mp4)", url: PUB + "/cv/samples/sewing-hands.mp4", poster: PUB + "/cv/samples/sewing-hands.jpg", op: "Topstitch trim · close-up", machine: "SNLS", part: "Trim · Dress", by: "Sample clip (Pexels licence)" },
];

// ===================================================================================================
// HUB
const MODULES = [
  { path: "analysis", tag: "MOTION & IE STUDY", tone: "blue", title: "AI Motion", km: "ចលនា AI", sub: "Real-time hand tracking, 2-handed process chart & IE time study", icon: "ai-motion", color: "#2563eb" },
  { path: "work-hours", tag: "WORK HOUR VIDEO", tone: "green", title: "Video", km: "វីដេអូម៉ោងធ្វើការ", sub: "Cycle time of every video: working-hours curve, scatter vs SMV, benchmark & PK compare", icon: "work-video", color: "#059669" },
  { path: "ai-standing", tag: "POSTURE & ACTION", tone: "amber", title: "AI Standing", km: "ឥរិយាបថ AI", sub: "Worker posture analysis, ergonomics, sitting vs standing time tracking", icon: "ai-standing", color: "#d97706" },
  { path: "ai-feeling", tag: "EMOTION & ATTENTION", tone: "violet", title: "AI Feeling", km: "អារម្មណ៍ AI", sub: "Facial expression analysis, worker attention & emotion tracking", icon: "ai-feeling", color: "#7c3aed" },
];

export const OpVideoHub = () => {
  const navigate = useNavigate();
  return h(Shell, { km: "វីដេអូប្រតិបត្តិការ", title: "Operation Video" },
    h(Heading, { chip: "CE Standard Time · Operation Video", chipTone: "blue", km: "ម៉ូឌុលប្រតិបត្តិការ AI Vision", title: "AI Vision Operation Modules", sub: "Select an AI Vision analysis module to study, track and review worker motions in real time." }),
    h("div", { className: "rounded-2xl border-2 border-dashed border-gray-200 bg-white p-4 md:p-6 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" },
      MODULES.map((m) => h("button", { key: m.path, type: "button", onClick: () => navigate(BASE + "/" + m.path), className: "text-left rounded-xl border border-gray-200 bg-white hover:shadow-md transition-shadow p-4 flex flex-col" },
        h("div", { className: "flex items-center justify-between" }, h(Chip, { tone: m.tone }, m.tag), h("span", { className: "text-[11px] font-semibold text-blue-600" }, "Open →")),
        h("div", { className: "my-4 mx-auto" }, h(CeIcon, { name: m.icon, color: m.color, size: 104 })),
        h("div", { className: "border-t border-gray-100 pt-3 text-center" },
          h("div", { className: "text-[11px] text-gray-500", style: KM }, m.km),
          h("div", { className: "text-[17px] font-bold text-gray-900" }, m.title),
          h("div", { className: "mt-1 text-[12px] text-gray-600 leading-snug" }, m.sub))))),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "Training demo — the videos are drawn simulations of a sewing station; no camera is opened and nothing is uploaded."));
};

// ===================================================================================================
// shared: the drawn sewing station that "plays" a cycle. phase ∈ pick | adjust | sew | place
const PH_COL = { pick: "#6366f1", sew: "#3b82f6", adjust: "#10b981", place: "#14b8a6", idle: "#ef4444" };
const PH_LABEL = { pick: "Pick / Grasping Material (拿料)", adjust: "Adjust / Fabric Aligning (对位)", sew: "Sew / Sewing Stitch (车缝)", place: "Place / Disposing Output (放料)", idle: "Idle / Delay" };
const SEG_FR = [["pick", 0.2], ["adjust", 0.4], ["sew", 0.08], ["adjust", 0.2], ["place", 0.12]];
const segsFor = (len) => { let t = 0; return SEG_FR.map(([k, f]) => { const s = { k, from: t, to: t + f * len }; t += f * len; return s; }); };
const phaseAt = (segs, t) => (segs.find((s) => t >= s.from && t < s.to) || segs[segs.length - 1]).k;

const Station = ({ t, len, playing, tracking, zone }) => {
  const segs = segsFor(len);
  const ph = phaseAt(segs, t % len);
  const k = (t % len) / len;
  const wob = Math.sin(t * 6) * 4;
  const L = { pick: [70 + k * 40, 150], adjust: [150 + wob, 120], sew: [170, 112 + wob / 2], place: [250, 140] }[ph];
  const R = { pick: [110 + k * 30, 165], adjust: [205 - wob, 125], sew: [215, 118 - wob / 2], place: [290 - k * 20, 150] }[ph];
  const needle = ph === "sew" && playing ? Math.abs(Math.sin(t * 30)) * 10 : 0;
  const hand = (x, y, c, key) => h("g", { key }, h("circle", { cx: x, cy: y, r: 13, fill: "#fcd34d", opacity: 0.9 }),
    tracking && [0, 1, 2, 3, 4].map((i) => h("g", { key: i }, h("line", { x1: x, y1: y, x2: x - 10 + i * 5, y2: y - 16 - (i % 2) * 4, stroke: c, strokeWidth: 1.5 }), h("circle", { cx: x - 10 + i * 5, cy: y - 16 - (i % 2) * 4, r: 2.2, fill: c }))));
  return h("svg", { viewBox: "0 0 360 240", className: "w-full h-full" },
    h("rect", { x: 0, y: 0, width: 360, height: 240, fill: "#1f2937" }),
    h("rect", { x: 20, y: 95, width: 320, height: 110, rx: 6, fill: "#d6d3d1" }),
    h("rect", { x: 40, y: 130, width: 80, height: 50, rx: 4, fill: "#64748b", opacity: 0.8 }),
    h("text", { x: 80, y: 160, fill: "#e2e8f0", fontSize: 9, textAnchor: "middle" }, "bundle"),
    h("rect", { x: 230, y: 120, width: 90, height: 60, rx: 4, fill: "#475569", opacity: 0.8 }),
    h("text", { x: 275, y: 155, fill: "#e2e8f0", fontSize: 9, textAnchor: "middle" }, "done"),
    h("path", { d: "M150 40 h80 v30 h-14 v40 h-52 v-40 h-14 z", fill: "#f8fafc", stroke: "#94a3b8" }),
    h("rect", { x: 186, y: 108 + needle, width: 3, height: 12, fill: "#0f172a" }),
    h("rect", { x: 135 + (ph === "adjust" || ph === "sew" ? 20 : 0), y: 112, width: 80, height: 22, rx: 3, fill: "#2563eb", opacity: 0.75 }),
    zone && h("g", null, h("rect", { x: 160, y: 100, width: 60, height: 36, fill: "none", stroke: ph === "sew" ? "#22c55e" : "#64748b", strokeDasharray: "4 3" }),
      h("text", { x: 160, y: 96, fill: ph === "sew" ? "#22c55e" : "#94a3b8", fontSize: 8 }, "Needle Plate: " + (ph === "sew" ? "ACTIVE" : "idle"))),
    hand(L[0], L[1], "#38bdf8", "l"), hand(R[0], R[1], "#f472b6", "r"));
};

// ===================================================================================================
// AI MOTION
const IE_MOBILE = [
  { id: "m1", code: "", op: "Neck rib attach — trial", by: IE_TEAM[0], len: 11.6 },
  { id: "m2", code: "", op: "Sleeve hem — line 03", by: IE_TEAM[1], len: 9.8 },
  { id: "m3", code: "", op: "Pocket attach — new style", by: IE_TEAM[0], len: 14.2 },
];
const LIB = ST_OPS.map((o, i) => ({ ...o, id: o.code, file: o.code + " - " + o.op + " (" + (1 + Math.floor(rnd(o.code, 1, 40))) + ".mp4)", len: Math.max(6, (o.smv * 60) / 1.15 * rnd(o.code + "l", 0.92, 1.05)), onServer: i % 7 !== 3 }));
const TMU = 27.78;
const GSD_L = [["BF1S", "Pick panel with one hand", "pick"], ["DZ1W", "Align parts to a position", "adjust"], ["TZYW", "Reaching to hanger area", "place"], ["IDLE", "Idle / Delay", "idle"]];
const GSD_R = [["TZFP", "Adjust panel / smooth", "adjust"], ["DZ2W", "Align parts in two positions", "adjust"], ["YZYJ", "Move panel under presser foot", "sew"], ["BF1S", "Pick panel with one hand", "pick"]];
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export const AiMotion = () => {
  const [toast, toastNode] = useToast();
  const [tab, setTab] = useState("real");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ op: "", machine: "", part: "", rating: 100, allow: 15 });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [opts, setOpts] = useState({ hand: true, yai: true, mirror: false, auto: true, sound: false });
  const [t, setT] = useState(0);
  const [cycles, setCycles] = useState([]);
  const [gsd, setGsd] = useState([]);
  const [autoGsd, setAutoGsd] = useState(true);
  const [confirmed, setConfirmed] = useState({});
  const [modal, setModal] = useState(null);
  const [src, setSrc] = useState(null);       // real video source (sample / upload / camera); null = drawn simulation
  const [liveD, setLiveD] = useState(null);   // live measurements from the engine
  const [uploads, setUploads] = useState([]);
  const seekRef = useRef(null);
  const fileRef = useRef(null);
  const stageRef = useRef(null);
  const last = useRef(0);
  const simLen = sel ? sel.len || 12 : 12;
  const len = src ? (liveD && liveD.len) || 1 : simLen;
  const tNow = src ? (liveD ? liveD.t : 0) : t;
  const cyc = src ? (liveD ? liveD.cycles : []) : cycles;
  const seek = (x) => (src ? seekRef.current && seekRef.current(x) : setT(x));

  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    const tick = (now) => {
      const dt = last.current ? (now - last.current) / 1000 : 0; last.current = now;
      setT((v) => {
        const nv = v + dt * speed;
        if (nv >= simLen) {
          setCycles((c) => [...c, simLen * rnd((sel ? sel.code || sel.id : "x") + c.length, 0.86, 1.16)]);
          if (!loop) { setPlaying(false); return simLen; }
          return nv - simLen;
        }
        return nv;
      });
      raf = requestAnimationFrame(tick);
    };
    last.current = 0; raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, loop, simLen, sel]);

  // the first video opens analysed (three cycles already timed), so a visitor sees a full study at once
  // the page opens on a REAL sample video; on a computer the engine starts by itself, on a phone after one tap
  useEffect(() => { loadReal(SAMPLES[0], true); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadReal = (v, autostart = true) => {
    setPlaying(false); setLiveD(null); setGsd([]); setAutoGsd(true); setConfirmed({}); setCycles([]);
    setSel({ ...v, len: 0 }); setSrc({ kind: v.kind, url: v.url, poster: v.poster, name: v.file, autostart });
    setForm((f) => ({ ...f, op: v.op, machine: v.machine || "", part: v.part || "" }));
  };
  const openCamera = () => loadReal({ id: "camera", kind: "camera", url: "camera:" + Date.now(), file: "Live camera", op: "Live station study", machine: "", part: "" });
  const onFile = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    const v = { id: "up-" + Date.now(), kind: "file", file: f.name, url: URL.createObjectURL(f), op: f.name.replace(/\.[^.]+$/, ""), machine: "", part: "", by: "Your file · stays in this browser" };
    setUploads((u) => [v, ...u]); setTab("real"); loadReal(v);
  };

  const load = (v, play = true) => {
    setSrc(null); setLiveD(null);
    setSel(v); setT(0); setCycles([]); setGsd([]); setAutoGsd(false); setConfirmed({}); setPlaying(play);
    setForm((f) => ({ ...f, op: v.op, machine: v.machine || "", part: v.garment ? v.part + " · " + v.garment : "" }));
  };
  const reset = () => { if (src && sel) { setSrc(null); setTimeout(() => loadReal(sel, true), 0); return; } setCycles([]); setGsd([]); setAutoGsd(false); setConfirmed({}); setT(0); };

  const st = useMemo(() => {
    const cycles = cyc;
    if (!cycles.length) return null;
    const avg = cycles.reduce((a, b) => a + b, 0) / cycles.length;
    const sd = Math.sqrt(cycles.reduce((a, b) => a + (b - avg) ** 2, 0) / cycles.length);
    const ot = avg / 60, bt = (ot * (Number(form.rating) || 100)) / 100, smv = bt * (1 + (Number(form.allow) || 0) / 100);
    return { avg, min: Math.min(...cycles), max: Math.max(...cycles), cv: (sd / avg) * 100, ot, bt, smv, pph: 60 / smv };
  }, [cyc, form.rating, form.allow]);

  const segs = src ? (liveD ? liveD.segs : []) : sel && cycles.length ? segsFor(len) : [];
  const byPh = ["pick", "sew", "adjust", "place"].map((k) => ({ k, s: segs.filter((x) => x.k === k).reduce((a, x) => a + x.to - x.from, 0), parts: segs.filter((x) => x.k === k) }));
  const hands = (rows, side) => rows.map(([code, desc, k], i) => { const s = k === "idle" ? len * (side === "L" ? 0.26 : 0.17) : ((byPh.find((p) => p.k === k) || { s: 0 }).s * (side === "L" ? 1 : 0.9)) / (i + 1); return { code, desc, s, k }; });
  const lh = src ? (liveD ? liveD.lh : []) : segs.length ? hands(GSD_L, "L") : [], rh = src ? (liveD ? liveD.rh : []) : segs.length ? hands(GSD_R, "R") : [];
  const buildGsd = () => [...lh, ...rh].filter((x) => x.k !== "idle").map((x, i) => ({ ...x, id: i, tmu: Math.round(x.s * TMU) }));
  const gsdRows = gsd.length ? gsd : autoGsd && segs.length ? buildGsd() : [];
  const lib = (tab === "st" ? LIB : tab === "real" ? [...uploads, ...SAMPLES] : IE_MOBILE).filter((v) => !q || (v.op + " " + (v.code || "") + " " + (v.machine || "")).toLowerCase().includes(q.toLowerCase()));
  const tile = (label, v) => h("div", { className: "rounded-lg bg-slate-800/80 border border-slate-700 px-2 py-2 text-center" }, h("div", { className: "text-[9px] uppercase tracking-wide text-slate-400 font-semibold" }, label), h("div", { className: "mt-0.5 font-mono font-bold text-[14px] text-orange-400" }, v));
  const dkBtn = (label, on, onClick, tone) => h("button", { type: "button", onClick, className: "rounded-md border px-2 py-1 text-[11px] font-semibold " + (on ? tone || "border-orange-500 bg-orange-500 text-white" : "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700") }, label);
  const chk = (label, key) => h("label", { className: "inline-flex items-center gap-1 text-[11px] text-slate-200 cursor-pointer" }, h("input", { type: "checkbox", checked: opts[key], onChange: () => setOpts((o) => ({ ...o, [key]: !o[key] })) }), label);

  return h(Shell, { km: "ការវិភាគចលនា AI និងការសិក្សាពេលវេលា IE", title: "AI Motion Analysis & IE Time Study", wide: true },
    toastNode,
    h(Heading, {
      chip: "Yai Vision Core", chipTone: "orange", title: "AI Motion Analysis & IE Time Study",
      sub: "Select a video from the library to run live hand tracking, object detection and SMV calculation directly on this screen.",
      right: h("div", { className: "flex flex-wrap gap-2" },
        h(Btn, { onClick: () => toast("Screen 2 opens on a second monitor in the factory — not in the training demo") }, "🪟 Pop Out to Screen 2"),
        h(Btn, { onClick: () => toast("Split view: library + stage side by side (shown here)") }, "Split View"),
        h(Btn, { tone: "orange", onClick: () => stageRef.current && stageRef.current.requestFullscreen && stageRef.current.requestFullscreen() }, "⚡ Studio Fullscreen →")),
    }),
    h("div", { className: "grid gap-3 grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_340px]" },
      // LEFT — library
      h("div", { className: "rounded-xl border border-gray-200 bg-white p-3 self-start" },
        h("div", { className: "flex items-center justify-between mb-2" }, h("div", { className: "text-[12px] font-bold text-gray-800 flex items-center gap-1.5" }, h(Video, { size: 14, className: "text-orange-500" }), "VIDEO LIBRARY"), h(Btn, { tone: "orange", small: true, onClick: () => toast("Add video: in the factory the IE uploads or syncs from the IE phone app") }, "+ Add")),
        h("div", { className: "rounded-lg border border-gray-200 p-2 text-[11px] space-y-1 mb-2" },
          h("div", { className: "flex justify-between font-semibold" }, "Video Storage", h("span", { className: "text-blue-600" }, "☁ Sync")),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", null, "Server"), h("span", { className: "text-red-600 font-semibold" }, "1.24 GB")),
          h("div", { className: "h-1.5 rounded bg-gray-100 overflow-hidden" }, h("div", { className: "h-full bg-red-400", style: { width: "38%" } })),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", null, "📹 " + (LIB.length + IE_MOBILE.length) + " total"), h("span", null, "☁ " + LIB.filter((v) => v.onServer).length + " server"), h("span", { className: "text-emerald-600" }, "● " + LIB.length + " local"))),
        h("div", { className: "grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1 mb-2" },
          [["real", "🎥 Real AI", SAMPLES.length + uploads.length], ["mobile", "IE Mobile", IE_MOBILE.length], ["st", "ST Ops", LIB.length]].map(([k, l, n]) => h("button", { key: k, onClick: () => setTab(k), className: "rounded-md py-1 text-[11px] font-semibold " + (tab === k ? "bg-white text-orange-600 shadow-sm" : "text-gray-600") }, l, " ", h("span", { className: "rounded bg-gray-200 px-1 text-[10px] text-gray-600" }, n)))),
        h("div", { className: "relative mb-2" }, h(Search, { size: 13, className: "absolute left-2 top-2 text-gray-400" }), h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search operation, code, machine...", className: "pl-7 text-[12px]" })),
        tab === "real" && h("div", { className: "rounded-lg border border-emerald-200 bg-emerald-50 p-2 mb-2 text-[10.5px] text-emerald-800" },
          h("b", null, "Real AI engine"), " — MediaPipe Hand Landmarker + YOLOX-Nano (ONNX) run in your browser. Play a sample, upload your own clip or open the camera; nothing is uploaded.",
          h("div", { className: "mt-1.5 flex flex-wrap gap-1" }, h(Btn, { small: true, tone: "orange", onClick: () => fileRef.current && fileRef.current.click() }, "⬆ Upload video"), h(Btn, { small: true, onClick: openCamera }, "📷 Live camera"))),
        tab === "mobile" && h("div", { className: "flex flex-wrap gap-1 mb-2" }, ["Sync Phone", "Pair Phone", "Install App"].map((b) => h(Btn, { key: b, small: true, onClick: () => toast(b + ": done on the IE's phone in the factory — not in the training demo") }, b))),
        h("div", { className: "space-y-2 max-h-[620px] overflow-y-auto pr-1" },
          lib.map((v) => h("div", { key: v.id, className: "rounded-lg border p-2 " + (sel && sel.id === v.id ? "border-orange-300 bg-orange-50/50" : "border-gray-100") },
            h("div", { className: "text-[12px] font-semibold text-gray-800 leading-tight" }, v.file || v.op),
            h("div", { className: "text-[10.5px] text-gray-500" }, v.code ? h("span", { className: "text-orange-600 font-semibold" }, v.code) : "by " + v.by, v.machine ? " · " + v.machine : "", v.garment ? " · " + v.garment : ""),
            v.code && h("div", { className: "mt-0.5 text-[10px] " + (v.onServer ? "text-emerald-600" : "text-gray-400") }, v.onServer ? "● On Server" : "○ Local only"),
            v.kind && h("div", { className: "mt-0.5 text-[10px] text-emerald-700 font-semibold" }, "● Real video · AI engine"),
            h("div", { className: "mt-1.5 flex items-center gap-1" },
              h(Btn, { small: true, onClick: () => (v.kind ? loadReal(v, false) : load(v, false)) }, "Preview"),
              h(Btn, { small: true, tone: "orange", onClick: () => (v.kind ? loadReal(v, true) : load(v)) }, "⚡ Analyze Mode"),
              [Cloud, Archive, Pencil, Trash2].map((I, i) => h("button", { key: i, onClick: () => toast("Training demo: the library is read-only"), className: "p-1 text-gray-400 hover:text-gray-700" }, h(I, { size: 12 })))))))),
      // CENTER
      h("div", { className: "space-y-3 min-w-0" },
        h("div", { className: "rounded-xl border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center gap-2 text-[12px]" },
          h(Chip, { tone: "orange" }, "Operation"),
          h("b", { className: "text-gray-800" }, sel ? sel.op + (sel.code ? " · " + sel.code : "") : "Ready for Motion Analysis — Select a video from library"),
          h("span", { className: "ml-auto flex gap-1.5" }, h(Chip, { tone: src ? "green" : "gray", dot: true }, src ? (liveD ? "Live AI · " + liveD.fps + " fps" : "Real video") : sel ? (playing ? "Analyzing" : "Paused") : "Awaiting Video"), h(Chip, { tone: "sky" }, "Object AI: " + (opts.yai ? "ON" : "OFF")), h(Chip, { tone: "violet" }, "Hand AI: " + (opts.hand ? "ON" : "OFF")))),
        h("div", { ref: stageRef, className: "rounded-xl bg-[#0b0f17] border border-slate-800 overflow-hidden" },
          h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-800" },
            h("input", { ref: fileRef, type: "file", accept: "video/*", className: "hidden", onChange: onFile }),
            dkBtn("📷 Live camera", src && src.kind === "camera", openCamera),
            dkBtn("Upload video", !src || src.kind !== "camera", () => fileRef.current && fileRef.current.click()),
            chk("Hand tracking", "hand"), chk("YAI AI", "yai"), chk("Mirror", "mirror"),
            dkBtn("🧠 Auto IE", opts.auto, () => setOpts((o) => ({ ...o, auto: !o.auto })), "border-emerald-500 bg-emerald-600/20 text-emerald-200"),
            dkBtn("🔈 Sound AI", opts.sound, () => setOpts((o) => ({ ...o, sound: !o.sound })), "border-amber-500 bg-amber-600/20 text-amber-200"),
            h("span", { className: "ml-auto" }, sel && !src && h("button", { onClick: () => setPlaying(!playing), className: "rounded-md px-3 py-1 text-[11px] font-bold text-white " + (playing ? "bg-red-600" : "bg-emerald-600") }, playing ? "Stop capture" : "Start capture"))),
          src ? h(Suspense, { fallback: h("div", { className: "aspect-video bg-black flex items-center justify-center text-slate-400 text-[12px]" }, "Loading the AI stage…") },
            h(LiveStage, { src, opts, speed, loop, seekRef, onLive: setLiveD })) :
          h("div", { className: "relative bg-black mx-auto", style: { aspectRatio: "3 / 2", maxHeight: 440 } },
            sel ? h("div", { className: "absolute inset-0", style: { transform: opts.mirror ? "scaleX(-1)" : undefined } }, h(Station, { t, len, playing, tracking: opts.hand, zone: opts.yai }))
              : h("div", { className: "absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-[12px]" }, h(Video, { size: 34, className: "mb-2 opacity-60" }), h("b", { className: "text-slate-300" }, "No Video Loaded"), "Click Analyze Mode on any video in the left library to start the AI."),
            sel && playing && h("span", { className: "absolute top-2 right-2 rounded-full border border-slate-500 bg-black/60 px-2 py-0.5 text-[10px] text-slate-200" }, "● ANALYZING…"),
            sel && opts.hand && h("span", { className: "absolute bottom-2 left-2 text-[10px] text-amber-300 font-mono" }, "Hand tracking active (GPU)")),
          sel && !src && h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-800 text-[11px] text-slate-300" },
            h("button", { onClick: () => setPlaying(!playing), className: "w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center" }, h(playing ? Pause : Play, { size: 13 })),
            h("span", { className: "font-mono" }, mm(t), " / ", mm(len)),
            h("input", { type: "range", min: 0, max: len, step: 0.05, value: t, onChange: (e) => setT(Number(e.target.value)), className: "flex-1 min-w-[120px] accent-blue-500" }),
            [0.25, 0.5, 1, 1.5, 2].map((s) => h("button", { key: s, onClick: () => setSpeed(s), className: "rounded px-1.5 py-0.5 " + (speed === s ? "bg-orange-500 text-white" : "bg-slate-800") }, s + "x")),
            h("label", { className: "inline-flex items-center gap-1" }, h("input", { type: "checkbox", checked: loop, onChange: () => setLoop(!loop) }), "Loop"),
            h("span", { className: "w-full text-slate-500 font-mono" }, Math.round((t / len) * 100) + "% · frame " + Math.round(t * 30) + "/" + Math.round(len * 30) + " · 30 fps")),
          h("div", { className: "flex flex-wrap justify-between gap-2 px-3 py-1.5 border-t border-slate-800 text-[11px] text-slate-400" },
            src ? h("span", null, "Active Zones: ", opts.yai ? "Needle zone" : "None", liveD && liveD.labels.length ? " · Objects: " + liveD.labels.join(", ") : "")
              : h("span", null, "Active Zones: ", sel && opts.yai ? "Needle plate" : "None"),
            src ? h("span", null, liveD && liveD.inZone ? "⚡ Needle: Active" : "💤 Needle: Idle", " · ", liveD && liveD.hands ? "Tracking: " + (liveD.hands === 2 ? "both hands" : liveD.handSides + " hand") : "No hands in frame", liveD ? " · Action: " + liveD.phase : "")
              : h("span", null, sel && phaseAt(segsFor(len), t % len) === "sew" ? "⚡ Needle: Active" : "💤 Needle: Idle", " · ", sel && opts.hand ? "Tracking: both hands" : "No hands in frame"))),
        segs.length > 0 && h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200" },
          h("div", { className: "flex flex-wrap items-center gap-2" }, h("b", { className: "text-[13px]" }, "● IE ACTION & MOTION TIMELINE"), h("span", { className: "rounded bg-blue-600/30 text-blue-200 text-[10px] px-1.5" }, segs.length + " SEGMENTS"),
            h("span", { className: "ml-auto flex flex-wrap gap-1" },
              dkBtn("⚡ Clean & Merge", false, () => toast("Short segments merged (demo)")), dkBtn("✂ Split at " + mm(tNow), false, () => toast("Split at " + mm(tNow) + " (demo)")),
              dkBtn("🧠 Teach AI", false, () => toast("Your corrections teach the model in the factory — not in the demo")), dkBtn("✓ Confirm All", false, () => setConfirmed(Object.fromEntries(segs.map((s, i) => [i, true])))))),
          h("div", { className: "text-[11px] text-slate-400 mb-2" }, "Step-by-step time interval breakdown — verify if AI detected action matches actual work."),
          h("div", { className: "flex h-7 rounded overflow-hidden text-[10px] font-bold" }, segs.map((s, i) => h("div", { key: i, onClick: () => seek(s.from), className: "flex items-center justify-center cursor-pointer", style: { width: ((s.to - s.from) / len) * 100 + "%", background: PH_COL[s.k] } }, fmt(s.to - s.from, 2) + "s"))),
          h("div", { className: "flex justify-between text-[10px] text-slate-500 font-mono mt-0.5" }, h("span", null, "0:00"), h("span", { className: "text-orange-300" }, "● Current: " + mm(tNow)), h("span", null, mm(len))),
          h("div", { className: "mt-3 text-[12px] font-bold" }, "FACTORY SECTION ANALYSIS (4-ACTION) ", h("span", { className: "font-normal text-slate-400" }, "Standard Motion Breakdown")),
          h("div", { className: "mt-2 grid grid-cols-2 md:grid-cols-4 gap-2" }, byPh.map((p) => h("div", { key: p.k, className: "rounded-lg border border-slate-700 bg-slate-900 p-2" },
            h("div", { className: "flex justify-between text-[10px] font-bold uppercase", style: { color: PH_COL[p.k] } }, PH_LABEL[p.k].split(" / ")[0] + " " + PH_LABEL[p.k].slice(PH_LABEL[p.k].indexOf("(")), h("span", { className: "text-slate-400" }, Math.round((p.s / len) * 100) + "%")),
            h("div", { className: "font-mono text-[18px] font-bold" }, fmt(p.s, 1) + "s"),
            h("button", { onClick: () => p.parts[0] && seek(p.parts[0].from), className: "text-[10px] text-slate-400" }, "▶ Click to play"),
            h("div", { className: "mt-1 flex flex-wrap gap-1" }, p.parts.map((x, i) => h("span", { key: i, className: "rounded border border-slate-700 px-1 text-[9.5px] font-mono text-slate-300" }, mm(x.from) + " → " + mm(x.to) + " (" + fmt(x.to - x.from, 2) + "s)")))))),
          h("div", { className: "mt-2 rounded-lg border border-emerald-700/50 bg-emerald-900/20 p-2 text-[11.5px]" }, h("b", { className: "text-emerald-300" }, "💡 AI DIAGNOSTIC SUGGESTION · ADJUST (调整/对位)"), h("div", null, "Improvement focus “Adjust” — " + fmt(byPh[2].s, 1) + "s (" + Math.round((byPh[2].s / len) * 100) + "% of cycle). Use an edge guide so the panel is aligned once; target −30% adjust time.")),
          h("div", { className: "mt-2 grid grid-cols-3 gap-2 text-center" },
            [["TOTAL MEASURED", fmt(len, 1) + "s", "text-white"], ["VALUE-ADDED (VA)", fmt(byPh[1].s + byPh[2].s * 0.5, 1) + "s", "text-emerald-400"], ["WASTE & DELAY (NVA)", fmt(len - byPh[1].s - byPh[2].s * 0.5, 1) + "s", "text-red-400"]].map(([l, v, c]) => h("div", { key: l, className: "rounded-lg bg-slate-900 border border-slate-700 py-2" }, h("div", { className: "text-[9px] text-slate-400 font-bold" }, l), h("div", { className: "font-mono font-bold " + c }, v)))),
          h("div", { className: "overflow-x-auto" }, h("table", { className: "mt-2 w-full text-[11.5px]" },
            h("thead", null, h("tr", { className: "text-[10px] text-slate-400 text-left" }, ["TIME INTERVAL (CLICK TO WATCH)", "DUR", "DETECTED ACTION (AI)", "ACTUAL ACTION (IE MATCH)", "STATUS"].map((c) => h("th", { key: c, className: "py-1 pr-2" }, c)))),
            h("tbody", null, segs.map((s, i) => h("tr", { key: i, className: "border-t border-slate-800" },
              h("td", { className: "py-1 pr-2" }, h("button", { onClick: () => seek(s.from), className: "rounded border border-orange-700 text-orange-300 px-1.5 font-mono" }, "▸ " + mm(s.from) + " → " + mm(s.to))),
              h("td", { className: "pr-2 font-mono" }, fmt(s.to - s.from, 2) + "s"),
              h("td", { className: "pr-2" }, h("span", { className: "rounded px-1.5 py-0.5 text-[10.5px] text-white whitespace-nowrap", style: { background: PH_COL[s.k] } }, PH_LABEL[s.k])),
              h("td", { className: "pr-2" }, h("select", { defaultValue: s.k, className: "bg-slate-900 border border-slate-700 rounded px-1 py-0.5" }, Object.keys(PH_LABEL).map((k) => h("option", { key: k, value: k }, PH_LABEL[k])))),
              h("td", null, h("button", { onClick: () => setConfirmed((c) => ({ ...c, [i]: !c[i] })), className: "rounded px-2 py-0.5 text-[10.5px] font-semibold " + (confirmed[i] ? "bg-emerald-600 text-white" : "bg-slate-700") }, confirmed[i] ? "✓ OK" : "Check"))))))))),
      // RIGHT — station time study
      h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200 space-y-3 self-start min-w-0 lg:col-span-2 xl:col-span-1" },
        h("div", { className: "flex flex-wrap items-center gap-1.5" }, h("b", { className: "text-[12.5px]" }, h("span", { className: "text-orange-500" }, "● "), "STATION TIME STUDY (SMV / SAM)"), h("span", { className: "rounded bg-orange-500/20 text-orange-300 text-[10px] px-1" }, "Setup"),
          h("span", { className: "ml-auto flex gap-1" }, dkBtn("🔄 Reset Study", false, reset))),
        h("div", { className: "grid grid-cols-2 gap-2 text-[11px]" },
          [["op", "Operation Name", "e.g. Attach collar", 2], ["machine", "Machine", "SNLS, Bartack…"], ["part", "Part / Garment", "Front, Back, Sleeve…"], ["rating", "Rating %"], ["allow", "Allowance %"]].map(([k, l, ph, span]) => h("label", { key: k, style: { gridColumn: span ? "span 2" : undefined } }, h("div", { className: "text-slate-400 mb-0.5" }, l),
            h("input", { value: form[k], placeholder: ph, onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })), className: "w-full rounded-md bg-slate-900 border border-slate-700 px-2 py-1.5 text-[12px] text-white" })))),
        h("div", { className: "grid grid-cols-2 gap-1.5" },
          tile("SMV / SAM", st ? fmt(st.smv, 3) + " min" : "—"), tile("PIECES / HOUR", st ? fmt(st.pph, 1) + " pcs" : "—"),
          tile("CYCLES DONE", String(cyc.length)), tile("AVG CYCLE", st ? fmt(st.avg, 2) + "s" : "—"),
          tile("MIN / MAX", st ? fmt(st.min, 2) + " / " + fmt(st.max, 2) : "—"), tile("CONSISTENCY (CV)", st ? fmt(st.cv, 1) + "%" : "—"),
          tile("OBSERVED TIME (OT)", st ? fmt(st.ot, 3) + " min" : "—"), tile("BASIC TIME (BT)", st ? fmt(st.bt, 3) + " min" : "—")),
        src && h("div", { className: "text-[10.5px] text-slate-400" }, liveD ? (liveD.cycles.length ? "Cycles measured from " + (liveD.cycleSource === "zone" ? "needle-zone entries" : "the hands' motion rhythm") + " — " + liveD.cycles.length + " so far" + (liveD.pass > 1 ? " (pass " + liveD.pass + ")" : "") + "." : "Measuring… cycles appear after the hands return to the needle zone twice.") : "Start the AI to measure this station."),
        h("div", { className: "flex items-center justify-between rounded-lg border border-slate-700 px-2 py-1.5 text-[11px]" }, h("span", null, h("span", { className: "text-blue-400" }, "● "), "CeSystem Sync Ready"), h("button", { disabled: !st, onClick: () => toast("SMV " + fmt(st.smv, 3) + " min sent to the Standard Time Library (demo)"), className: "rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white disabled:opacity-40" }, "Sync CeSMV")),
        h("div", { className: "rounded-lg border border-slate-700 p-2" },
          h("div", { className: "flex flex-wrap items-center gap-1" }, h("b", { className: "text-[12px]" }, h("span", { className: "text-emerald-400" }, "● "), "GSD STANDARD & EFFICIENCY"),
            h("span", { className: "ml-auto flex gap-1" },
              h("button", { disabled: cyc.length < 2, onClick: () => setGsd(buildGsd()), className: "rounded bg-emerald-600 px-2 py-0.5 text-[10.5px] font-semibold text-white disabled:opacity-40" }, "⚡ Build with Yai Ai"),
              dkBtn("+ Code", false, () => setModal("code")), dkBtn("ƒ Formulas", false, () => setModal("formulas")))),
          gsdRows.length === 0 ? h("div", { className: "mt-2 text-[11px] text-slate-400" }, "No GSD elements yet. 1. Run the video with Auto IE + YAI AI on and let at least 2 cycles finish. 2. Click ⚡ Build with Yai Ai — or add codes by hand with + Code. 3. Check each TMU against your company GSD code table.")
            : h("table", { className: "mt-2 w-full text-[11px]" }, h("tbody", null, gsdRows.map((g) => h("tr", { key: g.id, className: "border-t border-slate-800" }, h("td", { className: "py-0.5 font-mono text-sky-300" }, g.code), h("td", null, g.desc), h("td", { className: "text-right font-mono" }, g.tmu + " TMU"))),
              h("tr", { className: "border-t border-slate-600 font-bold" }, h("td", { colSpan: 2 }, "Σ GSD standard (+15%)"), h("td", { className: "text-right font-mono text-orange-300" }, fmt((gsdRows.reduce((a, g) => a + g.tmu, 0) / TMU / 60) * 1.15, 3) + " min"))))),
        h("div", { className: "rounded-lg border border-slate-700 p-2" },
          h("div", { className: "flex items-center justify-between gap-1" }, h("b", { className: "text-[12px]" }, h("span", { className: "text-indigo-400" }, "● "), "TWO-HANDED PROCESS BREAKDOWN"), h("span", { className: "rounded border border-orange-700 px-1.5 text-[10px] text-orange-300" }, segs.length ? "Total " + fmt(len, 1) + "s · " + fmt(len / 60, 3) + "min · " + Math.round(len * TMU) + " TMU" : "No motion")),
          h("div", { className: "mt-1.5 grid grid-cols-2 gap-2 text-[10.5px]" },
            [["L/H", lh, "text-sky-300"], ["R/H", rh, "text-emerald-300"]].map(([side, rows, c]) => h("div", { key: side },
              h("div", { className: "text-slate-400 font-bold mb-0.5" }, side + " DESC"),
              rows.length ? rows.map((r, i) => h("div", { key: i, className: "leading-tight mb-1" }, h("div", { className: r.k === "idle" ? "text-red-400" : c }, "[" + r.code + "] " + r.desc), h("div", { className: "font-mono text-slate-400" }, fmt(r.s, 1) + "s · " + fmt(r.s / 60, 3) + "min · " + Math.round(r.s * TMU) + " TMU")))
                : h("div", { className: "text-slate-500" }, "Idle 0.0s · Moving 0.0s"),
              h("div", { className: "mt-1 border-t border-slate-700 pt-1 font-mono" }, "Σ " + side + " " + fmt(rows.reduce((a, r) => a + r.s, 0), 1) + "s · " + Math.round(rows.reduce((a, r) => a + r.s, 0) * TMU) + " TMU"))))),
        h("button", { disabled: !st, onClick: () => setModal("save"), className: "w-full rounded-lg bg-orange-600 py-2 text-[13px] font-bold text-white disabled:opacity-40" }, "Review & Save Study"))),
    h(Modal, { open: modal === "formulas", onClose: () => setModal(null), title: "ƒ Formulas" },
      h("ul", { className: "text-[13px] space-y-1.5 list-disc pl-5" },
        h("li", null, "Observed Time OT = average cycle (s) ÷ 60"), h("li", null, "Basic Time BT = OT × Rating % ÷ 100"),
        h("li", null, "SMV / SAM = BT × (1 + Allowance % ÷ 100)"), h("li", null, "Pieces / hour = 60 ÷ SMV"),
        h("li", null, "Consistency CV = standard deviation ÷ average × 100 (≤ 10% is a steady operator)"), h("li", null, "1 TMU = 0.036 s (27.78 TMU per second)"))),
    h(Modal, { open: modal === "code", onClose: () => setModal(null), title: "+ GSD code" }, h(CodeForm, { onAdd: (g) => { setGsd((x) => [...(x.length ? x : gsdRows), { ...g, id: Date.now() }]); setModal(null); } })),
    h(Modal, { open: modal === "save", onClose: () => setModal(null), title: "Review & Save Study" },
      st && h("div", { className: "text-[13px] space-y-2" },
        h("div", { className: "grid grid-cols-2 gap-2" }, [["Operation", form.op], ["Machine", form.machine], ["Part / Garment", form.part], ["Cycles", cyc.length], ["Rating / Allowance", form.rating + "% / " + form.allow + "%"], ["SMV", fmt(st.smv, 3) + " min"], ["Pieces / hour", fmt(st.pph, 1)], ["Consistency", fmt(st.cv, 1) + "%"]].map(([l, v]) => h("div", { key: l }, h("div", { className: "text-[11px] text-gray-500" }, l), h("b", null, v)))),
        st.cv > 10 && h("div", { className: "rounded bg-amber-50 border border-amber-200 p-2 text-amber-800 text-[12px]" }, "Consistency is above 10% — study a few more cycles before you publish the SMV."),
        h("div", { className: "flex justify-end gap-2 pt-2" }, h(Btn, { onClick: () => setModal(null) }, "Cancel"), h(Btn, { tone: "orange", onClick: () => { setModal(null); toast("Study saved in the training demo (not stored)"); } }, "Save Study")))),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, src ? "Training demo — TEST FACTORY CO LTD. Real AI: MediaPipe Hand Landmarker + YOLOX-Nano run on this video inside your browser; every number on the right is measured from it. Sample clips: Pexels licence (see /experience/cv/NOTICE.txt)." : "Training demo — TEST FACTORY CO LTD. ST Ops / IE Mobile items play a drawn simulation with generated cycle times; open 🎥 Real AI for the live engine."));
};

const CodeForm = ({ onAdd }) => {
  const [g, setG] = useState({ code: "", desc: "", tmu: 20 });
  return h("div", { className: "space-y-2 text-[13px]" },
    h("label", { className: "block" }, "GSD code", h(Input, { value: g.code, onChange: (e) => setG({ ...g, code: e.target.value.toUpperCase() }), placeholder: "e.g. BF1S" })),
    h("label", { className: "block" }, "Description", h(Input, { value: g.desc, onChange: (e) => setG({ ...g, desc: e.target.value }), placeholder: "e.g. Pick panel with one hand" })),
    h("label", { className: "block" }, "TMU", h(Input, { type: "number", value: g.tmu, onChange: (e) => setG({ ...g, tmu: Number(e.target.value) }) })),
    h("div", { className: "flex justify-end" }, h(Btn, { tone: "orange", disabled: !g.code, onClick: () => onAdd(g) }, "Add code")));
};

// ===================================================================================================
// VIDEO — process videos / work hours
const procVideos = (o) => {
  const n = 3 + Math.floor(rnd(o.code + "n", 0, 14));
  const base = (o.smv * 60) / 1.15;
  const w0 = Math.floor(rnd(o.code, 0, OPERATORS.length - 4));
  return Array.from({ length: n }, (_, i) => {
    const day = Math.floor(rnd(o.code + i + "d", 0, 7));
    const worker = OPERATORS[w0 + Math.floor(rnd(o.code + i + "w", 0, 4))];
    const cyc = base * rnd(o.code + i + "c", 0.82, 1.28);
    const checked = rnd(o.code + i + "k", 0, 1) > 0.35;
    const hr = 7 + rnd(o.code + i + "h", 0, 9.5);
    return { id: o.code + "-" + i, date: daysAgo(day), time: Math.floor(hr) + ":" + String(Math.floor((hr % 1) * 60)).padStart(2, "0"), hr, worker, by: IE_TEAM[i % IE_TEAM.length], cyc, checked,
      split: checked ? [0.2, 0.1, 0.55, 0.15].map((f, j) => cyc * f * rnd(o.code + i + j, 0.85, 1.15)) : null };
  });
};
const PROCS = ST_OPS.map((o) => { const v = procVideos(o); const cs = v.map((x) => x.cyc).sort((a, b) => a - b); return { ...o, videos: v, fastest: cs[0], median: cs[Math.floor(cs.length / 2)], unchecked: v.filter((x) => !x.checked).length, last: v.map((x) => x.date + " " + x.time).sort().pop(), smvS: o.smv * 60 }; });

export const WorkHours = () => {
  const { id } = useParams();
  return id ? h(WorkHourDetail, { id }) : h(WorkHourList);
};

const WorkHourList = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const rows = PROCS.filter((p) => !q || (p.code + p.op + p.machine).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.last < b.last ? 1 : -1));
  return h(Shell, { km: "វីដេអូម៉ោងធ្វើការ", title: "Work Hour Video" },
    h(Heading, { chip: "Operation Video · Work Hour Video", chipTone: "green", km: "វីដេអូដំណើរការ", title: "Process Videos", sub: "Every recorded cycle of a process (operations with the same name and machine are one process). Open one to see its working-hours curve, scatter vs SMV, benchmark video and PK compare." }),
    h("div", { className: "mb-3 max-w-xs" }, h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search code, operation, machine..." })),
    h("div", { className: "mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800" }, IE_MOBILE.length + " IE Mobile videos are not linked to an operation yet, so they are not shown here. Link them to an operation in ", h("a", { onClick: () => navigate(BASE + "/analysis"), className: "underline font-semibold cursor-pointer" }, "AI Motion"), "."),
    h(Card, { pad: false },
      h(Table, {
        onRow: (r) => navigate(BASE + "/work-hours/" + r.code),
        cols: [
          { key: "op", label: "Operation", render: (r) => h("div", null, h("b", null, r.code), h("div", { className: "text-[11.5px] text-gray-500" }, r.op + " — " + r.part + " · " + r.garment)) },
          { key: "machine", label: "Machine", render: (r) => h("span", { className: "text-[12px]" }, r.machine) },
          { key: "v", label: "Videos", right: true, render: (r) => h("div", { className: "flex flex-col items-end gap-0.5" }, h("b", null, r.videos.length), h("span", { className: "px-1.5 rounded-full text-[10.5px] font-semibold bg-green-100 text-green-700 whitespace-nowrap" }, "✓ " + (r.videos.length - r.unchecked) + " analysed"), r.unchecked ? h("span", { className: "px-1.5 rounded-full text-[10.5px] font-semibold bg-orange-100 text-orange-700 whitespace-nowrap" }, "● " + r.unchecked + " to analyse") : null) },
          { key: "f", label: "Fastest", right: true, render: (r) => fmt(r.fastest, 1) + " s" }, { key: "m", label: "Median", right: true, render: (r) => fmt(r.median, 1) + " s" },
          { key: "b", label: "Benchmark", right: true, render: (r) => (hash(r.code) > 0.5 ? fmt(r.fastest * 1.02, 1) + " s" : "—") },
          { key: "s", label: "SMV", right: true, render: (r) => fmt(r.smvS, 1) + " s" }, { key: "l", label: "Last video", render: (r) => r.last },
        ],
        rows,
      })),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Cycle time = first Pick to last Place of the IE-verified timeline. SMV comes from the operation's current study."));
};

const W_COL = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#84cc16", "#ec4899"];
const SPLIT_COL = ["#6366f1", "#3b82f6", "#10b981", "#14b8a6"];
const TimeBar = ({ v }) => (v.split ? h("div", { className: "flex h-3 w-40 rounded overflow-hidden mt-1" }, v.split.map((s, j) => h("div", { key: j, style: { width: (s / v.split.reduce((a, b) => a + b, 0)) * 100 + "%", background: SPLIT_COL[j] } }))) : null);

const WorkHourDetail = ({ id }) => {
  const navigate = useNavigate();
  const [toast, toastNode] = useToast();
  const p = PROCS.find((x) => x.code === id) || PROCS[0];
  const [bench, setBench] = useState(null);
  const [day, setDay] = useState("all");
  const [dot, setDot] = useState(null);
  const [pk, setPk] = useState([]);
  const days = [...new Set(p.videos.map((v) => v.date))].sort();
  const workers = [...new Set(p.videos.map((v) => v.worker))];
  const shown = p.videos.filter((v) => day === "all" || v.date === day);
  const maxY = Math.ceil(Math.max(p.smvS, ...p.videos.map((v) => v.cyc)) / 5) * 5 + 5;
  const per = days.map((d) => { const c = p.videos.filter((v) => v.date === d).map((v) => v.cyc).sort((a, b) => a - b); return { d, fast: c[0], med: c[Math.floor(c.length / 2)], slow: c[c.length - 1] }; });
  const W = 420, H = 200, P = 30;
  const xD = (i) => P + (days.length > 1 ? (i / (days.length - 1)) * (W - P - 10) : (W - P) / 2);
  const yV = (v) => H - 20 - (v / maxY) * (H - 30);
  const xT = (hr) => P + ((hr - 7) / 10) * (W - P - 10);
  const line = (k, c) => h("polyline", { points: per.map((r, i) => xD(i) + "," + yV(r[k])).join(" "), fill: "none", stroke: c, strokeWidth: 2 });
  const axes = (labels) => h("g", null, [0, 0.25, 0.5, 0.75, 1].map((f) => h("g", { key: f }, h("line", { x1: P, x2: W - 10, y1: yV(maxY * f), y2: yV(maxY * f), stroke: "#e5e7eb" }), h("text", { x: P - 4, y: yV(maxY * f) + 3, fontSize: 9, textAnchor: "end", fill: "#6b7280" }, Math.round(maxY * f)))),
    h("line", { x1: P, x2: W - 10, y1: yV(p.smvS), y2: yV(p.smvS), stroke: "#6b7280", strokeDasharray: "5 4" }), labels);
  const togglePk = (vid) => setPk((x) => (x.includes(vid) ? x.filter((y) => y !== vid) : [...x, vid].slice(-2)));

  return h(Shell, { km: "វីដេអូម៉ោងធ្វើការ", title: "Work Hour Video" },
    toastNode,
    h("div", { className: "text-[11px] font-bold text-emerald-700" }, p.code),
    h("h1", { className: "text-[22px] font-extrabold text-gray-900" }, p.op + " — " + p.part + " · " + p.machine),
    h("div", { className: "flex flex-wrap gap-2 text-[11.5px] text-gray-600 mb-4" }, [p.machine, "Sewing", p.garment, p.videos.length + " videos"].map((x) => h("span", { key: x, className: "rounded bg-white border border-gray-200 px-2 py-0.5" }, x))),
    h("div", { className: "grid gap-3 md:grid-cols-2 mb-3" },
      h(Card, { title: "Process Benchmark Video", right: h("span", { className: "text-[10.5px] text-gray-400" }, "the best way to do this operation") },
        bench ? h("div", { className: "text-[13px]" }, "★ Benchmark: ", h("b", null, fmt(bench.cyc, 1) + " s"), " by " + bench.worker + " on " + bench.date + " " + bench.time, h("div", { className: "mt-2 flex gap-1" }, h(Btn, { small: true, onClick: () => navigate(BASE + "/analysis") }, "▶ Play in AI Motion"), h(Btn, { small: true, onClick: () => setBench(null) }, "Clear")))
          : h("div", { className: "text-[13px] text-gray-600" }, "No benchmark video yet. Click a dot in the scatter plot, then ", h("b", null, "Set as benchmark"), ".", h("div", { className: "mt-2" }, h(Btn, { onClick: () => setBench(p.videos.slice().sort((a, b) => a.cyc - b.cyc)[0]) }, "Use the fastest (" + fmt(p.fastest, 1) + " s)")))),
      h(Card, { title: "Process Standard Video", right: h("span", { className: "text-[10.5px] text-gray-400" }, "the video the current SMV was studied from") },
        h("div", { className: "text-[13px] text-gray-600" }, "SMV " + fmt(p.smvS, 1) + " s, but it was not studied from one of these videos."),
        h("button", { onClick: () => navigate(BASE + "/analysis"), className: "mt-2 text-[13px] font-semibold text-orange-600" }, "Study it in AI Motion ›"))),
    h("div", { className: "grid gap-3 md:grid-cols-2 mb-3" },
      h(Card, { title: "Video Working Hours Curve", right: h("span", { className: "text-[11px] text-gray-500 rounded border border-gray-200 px-2 py-0.5" }, days[0] + " → " + days[days.length - 1]) },
        h("div", { className: "flex justify-end gap-3 text-[10.5px] text-gray-600" }, [["Fast", "#10b981"], ["Medium", "#3b82f6"], ["Slow", "#f59e0b"], ["SMV", "#6b7280"]].map(([l, c]) => h("span", { key: l, className: "inline-flex items-center gap-1" }, h("span", { className: "w-3 h-0.5", style: { background: c } }), l))),
        h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full" }, axes(days.map((d, i) => h("text", { key: d, x: xD(i), y: H - 6, fontSize: 9, textAnchor: "middle", fill: "#6b7280" }, d.slice(5)))),
          line("slow", "#f59e0b"), line("med", "#3b82f6"), line("fast", "#10b981"),
          per.map((r, i) => h("circle", { key: r.d, cx: xD(i), cy: yV(r.fast), r: day === r.d ? 6 : 4, fill: "#10b981", className: "cursor-pointer", onClick: () => setDay(r.d) }))),
        h("p", { className: "text-[11px] text-gray-500" }, "Per day: Fast = quickest video, Medium = median, Slow = slowest. Click a day to see its videos in the scatter plot.")),
      h(Card, { title: "Working Hours Scatter Plot", right: h("div", { className: "flex gap-1.5" }, h(Select, { value: day, onChange: setDay, options: [{ value: "all", label: "All days" }, ...days.map((d) => ({ value: d, label: d }))] }), h(Btn, { tone: "dark", small: true, onClick: () => toast("Video mode: click a dot to play its cycle") }, "Video"), h(Btn, { tone: "dark", small: true, onClick: () => setPk([]) }, "Clear PK Bar")) },
        h("div", { className: "flex flex-wrap justify-end gap-2 text-[10.5px] text-gray-600" }, workers.map((w, i) => h("span", { key: w, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-full", style: { background: W_COL[i % W_COL.length] } }), w)), h("span", null, "-- SMV: " + fmt(p.smvS, 1) + " s")),
        h("div", { className: "relative" },
          h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full" }, axes([7, 9, 11, 13, 15, 17].map((hr) => h("text", { key: hr, x: xT(hr), y: H - 6, fontSize: 9, textAnchor: "middle", fill: "#6b7280" }, hr + ":00"))),
            shown.map((v) => { const c = W_COL[workers.indexOf(v.worker) % W_COL.length]; return bench && bench.id === v.id ? h("text", { key: v.id, x: xT(v.hr), y: yV(v.cyc) + 5, fontSize: 16, textAnchor: "middle", fill: c, className: "cursor-pointer", onClick: () => setDot(v) }, "★")
              : h("circle", { key: v.id, cx: xT(v.hr), cy: yV(v.cyc), r: pk.includes(v.id) ? 7 : 5, fill: c, stroke: pk.includes(v.id) ? "#111" : "none", strokeWidth: 2, className: "cursor-pointer", onClick: () => setDot(v) }); })),
          dot && h("div", { className: "absolute right-2 top-2 rounded-lg border border-gray-200 bg-white shadow-lg p-2 text-[12px] w-56" },
            h("div", { className: "font-semibold" }, dot.worker), h("div", { className: "text-gray-500" }, dot.date + " " + dot.time + " · " + fmt(dot.cyc, 1) + " s"),
            h("div", { className: "mt-1.5 flex flex-wrap gap-1" }, h(Btn, { small: true, onClick: () => navigate(BASE + "/analysis") }, "▶ Play"), h(Btn, { small: true, onClick: () => { setBench(dot); setDot(null); } }, "★ Set as benchmark"),
              h(Btn, { small: true, onClick: () => navigate(BASE + "/analysis") }, "AI"), h(Btn, { small: true, onClick: () => { togglePk(dot.id); setDot(null); } }, "PK"), h("button", { onClick: () => setDot(null), className: "ml-auto text-gray-400" }, "×")))),
        h("p", { className: "text-[11px] text-gray-500" }, "Each dot is one video (one cycle). Dashed line = SMV. Star = benchmark. Click a dot for Play, Benchmark, AI analysis or PK."))),
    pk.length === 2 && h(Card, { title: "PK compare", className: "mb-3" },
      h("div", { className: "grid gap-3 md:grid-cols-2" }, pk.map((pid) => { const v = p.videos.find((x) => x.id === pid); return h("div", { key: pid, className: "rounded-lg border border-gray-200 p-2 text-[12.5px]" }, h("b", null, v.worker), " · " + fmt(v.cyc, 1) + " s · " + v.date + " " + v.time, h(TimeBar, { v })); })),
      h("div", { className: "mt-2 text-[12.5px]" }, (() => { const [a, b] = pk.map((pid) => p.videos.find((x) => x.id === pid)); const f = a.cyc < b.cyc ? a : b; return h("span", null, h("b", null, f.worker), " is " + fmt(Math.abs(a.cyc - b.cyc), 1) + " s faster a cycle — " + fmt((Math.abs(a.cyc - b.cyc) / Math.max(a.cyc, b.cyc)) * 100, 0) + "%."); })())),
    h(Card, { title: "All videos", right: h("div", { className: "flex gap-2 text-[10.5px]" }, ["Pick", "Sew", "Adjust", "Place"].map((l, i) => h("span", { key: l, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-sm", style: { background: SPLIT_COL[i] } }), l))) },
      h(Table, {
        dense: true, rows: shown.slice().sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)),
        cols: [
          { key: "pk", label: "PK", render: (r) => h("input", { type: "checkbox", checked: pk.includes(r.id), onChange: () => togglePk(r.id) }) },
          { key: "d", label: "Recorded", render: (r) => r.date + " " + r.time }, { key: "w", label: "Worker", render: (r) => h("span", null, r.worker, h("span", { className: "text-gray-400 text-[11px]" }, " (by " + r.by + ")")) },
          { key: "c", label: "Cycle", right: true, render: (r) => h("div", null, h("b", null, fmt(r.cyc, 1) + " s"), r.checked ? h("div", { className: "text-[10px] font-semibold text-green-700 whitespace-nowrap" }, "✓ analysed") : h("div", { className: "text-[10px] font-semibold text-orange-600 whitespace-nowrap" }, "● to analyse · video length")) },
          { key: "t", label: "Timeline", render: (r) => (r.split ? h(TimeBar, { v: r }) : h("span", { className: "text-[11.5px] text-orange-600 font-semibold" }, "Not checked yet: open in AI Motion")) },
          ...["Pick", "Sew", "Adjust", "Place"].map((l, j) => ({ key: l, label: l, right: true, render: (r) => (r.split ? fmt(r.split[j], 1) : "—") })),
          { key: "a", label: "", render: () => h("span", { className: "text-blue-600 text-[12px] font-semibold whitespace-nowrap" }, h("button", { onClick: () => navigate(BASE + "/analysis") }, "Play"), " | ", h("button", { onClick: () => navigate(BASE + "/analysis") }, "AI")) },
        ],
      })));
};

// ===================================================================================================
// AI STANDING / AI FEELING — camera scene analysis (simulated)
const CAMERAS = ["Line 01 · Station 05", "Line 01 · End line QC", "Line 03 · Station 12", "Line 03 · Station 18", "Cutting · Table 2", "Finishing · Iron 4", "Packing · Table 1", "Sample room"].map((n, i) => ({ value: String(i), label: n + " (10.20.1." + (21 + i) + ")" }));
const ACTIVITIES = ["sewing", "cutting", "ironing", "packing", "trimming", "inspecting", "idle", "walking"];
const STATIONS = Array.from({ length: 8 }, (_, i) => { const s = "D" + i; const sit = Math.round(rnd(s + "s", 180, 380)); const stand = Math.round(rnd(s + "t", 40, 200)); return { id: s, station: ["L01-S05", "L01-QC", "L03-S12", "L03-S18", "CUT-T2", "FIN-I4", "PCK-T1", "SMP-01"][i], cam: CAMERAS[i].label.split(" (")[0], act: ACTIVITIES[i], sit, stand, idle: Math.round(rnd(s + "i", 8, 55)), ergo: ["upright — good", "leaning forward — raise chair 3 cm", "reaching across the table — tray closer", "upright — good", "standing — anti-fatigue mat OK", "standing 6 h — add a rest stool", "upright — good", "twisting to pick — bundle on the left"][i] }; });

// drawn sample "photo" so the still-photo panel opens with a result already shown
const SamplePhoto = ({ kind }) => h("svg", { viewBox: "0 0 200 140", className: "w-56 rounded bg-slate-200" },
  h("rect", { x: 0, y: 95, width: 200, height: 45, fill: "#a8a29e" }),
  kind === "pose"
    ? h("g", { stroke: "#22c55e", strokeWidth: 3, fill: "none" }, h("circle", { cx: 100, cy: 32, r: 11, fill: "#fcd34d", stroke: "#22c55e" }), h("path", { d: "M100 43 v34 M100 52 l-22 16 M100 52 l22 16 M100 77 l-14 30 M100 77 l14 30" }),
      h("rect", { x: 66, y: 16, width: 68, height: 98, strokeDasharray: "4 3" }))
    : h("g", null, h("circle", { cx: 100, cy: 62, r: 34, fill: "#fcd34d" }), h("circle", { cx: 88, cy: 56, r: 3.5, fill: "#334155" }), h("circle", { cx: 112, cy: 56, r: 3.5, fill: "#334155" }),
      h("path", { d: "M86 76 q14 8 28 0", stroke: "#334155", strokeWidth: 3, fill: "none" }), h("rect", { x: 60, y: 22, width: 80, height: 82, fill: "none", stroke: "#8b5cf6", strokeWidth: 2.5, strokeDasharray: "4 3" })));

const SceneModule = ({ kind }) => {
  const [toast, toastNode] = useToast();
  const [cam, setCam] = useState("");
  const [running, setRunning] = useState(true);
  const [frames, setFrames] = useState(6);
  const [mode, setMode] = useState("pose");
  const [conf, setConf] = useState(kind === "standing" ? 0.25 : 0.35);
  const [photoTab, setPhotoTab] = useState("pose");
  const [photo, setPhoto] = useState({ pose: "sample", emotion: "sample" });
  const [result, setResult] = useState({ pose: true, emotion: true });
  useEffect(() => { if (!running) return undefined; const id = setInterval(() => setFrames((f) => f + 1), 900); return () => clearInterval(id); }, [running]);
  const camLabel = (CAMERAS.find((c) => c.value === cam) || { label: "sample clip (demo)" }).label.split(" (")[0];
  const detections = running && frames > 0 ? (kind === "standing"
    ? [["person · sitting", 0.94], ["sewing machine", 0.91], ["hands at needle zone", 0.88], ["bundle tray", 0.72]].map(([l, c], i) => [l, Math.min(0.99, c + Math.sin(frames + i) * 0.03)])
    : mode === "pose" ? [["upright posture", 0.93], ["no fall detected", 0.99], ["head tilt 12°", 0.81]].map(([l, c], i) => [l, Math.min(0.99, c + Math.sin(frames + i) * 0.02)])
      : [["focused", 0.71], ["neutral", 0.22], ["tired", 0.05], ["stressed", 0.02]].map(([l, c], i) => [l, Math.max(0.01, c + Math.sin(frames * 0.7 + i) * 0.05)])) : [];
  const title = kind === "standing" ? "AI Standing" : "AI Feeling";

  return h(Shell, { km: kind === "standing" ? "ឥរិយាបថ AI" : "អារម្មណ៍ AI", title, wide: true },
    toastNode,
    h("div", { className: "rounded-xl border border-gray-200 bg-white p-3 mb-3 flex flex-wrap items-end gap-3" },
      h("label", { className: "flex-1 min-w-[220px]" }, h("div", { className: "text-[12px] font-semibold text-gray-700 mb-1" }, "Select Camera"), h(Select, { value: cam, onChange: setCam, className: "w-full", options: [{ value: "", label: "-- Choose a Camera --" }, ...CAMERAS] })),
      h("div", { className: "text-[12px] text-gray-600 pb-2" }, "Total Cameras: ", h("b", null, CAMERAS.length))),
    h("div", { className: "text-[10.5px] font-bold uppercase tracking-wide text-orange-600" }, "CE Standard Time · Operation Video"),
    h("h1", { className: "text-[22px] font-extrabold text-gray-900 mb-3" }, title),
    h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 overflow-hidden text-slate-200" },
      h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2.5 border-b border-slate-800" },
        h("div", { className: "mr-auto" }, h("div", { className: "font-bold text-[14px]" }, h("span", { className: "text-orange-500" }, "● "), kind === "standing" ? "Live / Video action scene" : "Live / Video pose & feeling"),
          h("div", { className: "text-[11px] text-slate-400" }, kind === "standing" ? "Real-time scene detection from camera/video. Station labels below come from the station cameras." : "Real-time pose / falling and emotion analysis from camera or video.")),
        h("span", { className: "rounded-md bg-orange-500 text-white px-2 py-1 text-[11px] font-semibold" }, "Sample media"),
        kind === "feeling" && h("select", { value: mode, onChange: (e) => setMode(e.target.value), className: "rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-[11px]" }, h("option", { value: "pose" }, "Pose / Falling"), h("option", { value: "emotion" }, "Feeling / Emotion")),
        h("label", { className: "text-[11px] inline-flex items-center gap-1" }, "Conf", h("input", { type: "number", step: 0.05, min: 0.05, max: 0.95, value: conf, onChange: (e) => setConf(e.target.value), className: "w-16 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5" })),
        h("button", { onClick: () => toast("Screen 2 opens on a second monitor in the factory — not in the training demo"), className: "rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-[11px] font-semibold" }, "🪟 Pop Out Screen 2"),
        h("button", { onClick: () => { setRunning(!running); if (running) setFrames(0); }, className: "rounded-md px-3 py-1 text-[11px] font-bold text-white " + (running ? "bg-red-600" : "bg-emerald-600") }, running ? "■ Stop analysis" : "▶ Start analysis")),
      h("div", { className: "grid md:grid-cols-[2fr_1fr]" },
        h("div", { className: "relative bg-black", style: { aspectRatio: "16 / 9", maxHeight: 420 } },
          running ? h("div", { className: "absolute inset-0" }, h(Station, { t: frames * 0.9, len: 10, playing: true, tracking: true, zone: true }),
            h("div", { className: "absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-[10.5px]" }, "● " + camLabel),
            h("div", { className: "absolute border-2 border-emerald-400 rounded", style: { left: "36%", top: "38%", width: "34%", height: "40%" } }, h("span", { className: "absolute -top-4 left-0 text-[10px] bg-emerald-500 text-black px-1" }, kind === "standing" ? "sitting · sewing" : mode === "pose" ? "upright" : "focused")))
            : h("div", { className: "absolute inset-0 flex flex-col items-center justify-center text-[12px] text-slate-400 text-center px-6" }, h(Video, { size: 34, className: "mb-2 opacity-60" }), h("b", { className: "text-slate-200 text-[14px]" }, "Camera Ready (demo)"), "Click ▶ Start analysis to play the sample station clip, or select a camera from the list above.")),
        h("div", { className: "border-l border-slate-800 p-3 flex flex-col gap-3" },
          h("div", { className: "flex items-center justify-between text-[11px] font-bold" }, h("span", null, "● LIVE INTELLIGENCE"), h("span", { className: "rounded border border-orange-700 px-1.5 text-orange-300 font-mono" }, kind === "standing" ? "Detect scene" : mode === "pose" ? "Pose / Falling" : "Feeling / Emotion")),
          h("div", { className: "rounded-lg border border-slate-700 p-2 min-h-[120px]" },
            detections.length ? detections.map(([l, c]) => h("div", { key: l, className: "mb-1.5" }, h("div", { className: "flex justify-between text-[11.5px]" }, l, h("span", { className: "font-mono" }, fmt(c * 100, 0) + "%")), h("div", { className: "h-1.5 rounded bg-slate-800" }, h("div", { className: "h-full rounded bg-emerald-500", style: { width: c * 100 + "%" } }))))
              : h("div", { className: "text-center text-[11.5px] italic text-slate-400 py-6" }, "No frame analyzed yet.", h("br"), "Click Start analysis to stream detections.")),
          h("div", null, h("div", { className: "text-[10px] font-bold text-slate-400 mb-1" }, "STREAM METRICS"),
            h("div", { className: "grid grid-cols-2 gap-2" }, h("div", { className: "rounded border border-slate-700 p-2" }, h("div", { className: "text-[9px] text-slate-400" }, "FRAMES SENT"), h("b", { className: "text-orange-400 font-mono" }, frames)),
              h("div", { className: "rounded border border-slate-700 p-2" }, h("div", { className: "text-[9px] text-slate-400" }, "LATENCY"), h("b", { className: "text-emerald-400 font-mono" }, running && frames ? Math.round(120 + Math.sin(frames) * 30) + " ms" : "—"))))))),
    kind === "standing"
      ? h(Card, { title: "Station activity", sub: "Live station classification from the station cameras.", className: "mt-3", right: h(Btn, { onClick: () => toast("Refreshed (demo)") }, "Refresh") },
        h("div", { className: "grid grid-cols-3 gap-2 mb-3" }, [["DATE", today()], ["ACTIVE STATIONS", STATIONS.length], ["ACTIVITY LABELS", ACTIVITIES.length]].map(([l, v]) => h("div", { key: l, className: "rounded-lg border border-gray-200 bg-gray-50 p-2.5" }, h("div", { className: "text-[10px] font-bold text-gray-500" }, l), h("b", { className: "text-[18px] " + (l === "ACTIVE STATIONS" ? "text-orange-600" : "") }, v)))),
        h("div", { className: "text-[10.5px] font-bold text-gray-500 mb-1" }, "KNOWN ACTIVITIES"),
        h("div", { className: "flex flex-wrap gap-1 mb-3" }, ACTIVITIES.map((a) => h(Chip, { key: a, tone: a === "idle" ? "red" : "gray" }, a))),
        h("div", { className: "text-[10.5px] font-bold text-gray-500 mb-1" }, "STATION SUMMARY"),
        h(Table, { dense: true, rows: STATIONS, cols: [
          { key: "station", label: "Station" }, { key: "cam", label: "Camera" }, { key: "act", label: "Now", render: (r) => h(Chip, { tone: r.act === "idle" ? "red" : "green" }, r.act) },
          { key: "sit", label: "Sitting min", right: true }, { key: "stand", label: "Standing min", right: true }, { key: "idle", label: "Idle min", right: true },
          { key: "ratio", label: "Sit : stand", right: true, render: (r) => Math.round((r.sit / (r.sit + r.stand)) * 100) + " : " + Math.round((r.stand / (r.sit + r.stand)) * 100) }, { key: "ergo", label: "Ergonomics" },
        ] }))
      : h(Card, { title: "Still photo analysis", className: "mt-3" },
        h("div", { className: "flex gap-1 mb-3" }, [["pose", "Pose / Falling"], ["emotion", "Feeling / Emotion"]].map(([k, l]) => h("button", { key: k, onClick: () => setPhotoTab(k), className: "rounded-md px-3 py-1.5 text-[12px] font-semibold " + (photoTab === k ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-700") }, l))),
        h("div", { className: "grid gap-3 md:grid-cols-2 rounded-lg border border-gray-200 p-3" },
          h("div", { className: "space-y-2 text-[13px]" },
            h("div", null, photoTab === "pose" ? "One-shot pose / falling check from a still photo." : "One-shot emotion / feeling from a face photo."),
            h("label", { className: "block" }, h("div", { className: "font-semibold text-[12px]" }, "Select Photo"),
              h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", className: "block w-full text-[12px] mt-1", onChange: (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => setPhoto((p) => ({ ...p, [photoTab]: r.result })); r.readAsDataURL(f); } }),
              h("div", { className: "text-[10.5px] text-gray-500" }, "JPEG, PNG, or WebP. Max 10MB. Stays in your browser — nothing is uploaded.")),
            photoTab === "pose" && h("label", { className: "block" }, h("div", { className: "font-semibold text-[12px]" }, "Confidence"), h(Input, { type: "number", step: 0.05, value: conf, onChange: (e) => setConf(e.target.value) }), h("div", { className: "text-[10.5px] text-gray-500" }, "Minimum pose confidence (0.05 – 0.95).")),
            h(Btn, { tone: "orange", disabled: !photo[photoTab], onClick: () => setResult((r) => ({ ...r, [photoTab]: true })) }, photoTab === "pose" ? "Analyze Pose" : "Analyze Emotion")),
          h("div", { className: "rounded-lg border border-gray-200 bg-gray-50 min-h-[180px] flex flex-col items-center justify-center p-2 text-center" },
            photo[photoTab] === "sample" ? h(SamplePhoto, { kind: photoTab }) : photo[photoTab] ? h("img", { src: photo[photoTab], alt: "", className: "max-h-48 rounded" }) : h(ImageIcon, { size: 28, className: "text-gray-300" }),
            result[photoTab] && photo[photoTab] ? h("div", { className: "mt-2 text-[12px] text-left w-full" }, (photoTab === "pose" ? [["Person found", "yes (demo)"], ["Posture", "upright"], ["Fall risk", "none"]] : [["Face found", "yes (demo)"], ["Feeling", "focused 68%"], ["Attention", "on task"]]).map(([l, v]) => h("div", { key: l, className: "flex justify-between border-t border-gray-200 py-0.5" }, h("span", { className: "text-gray-500" }, l), h("b", null, v))))
              : h("div", null, h("b", { className: "text-[12.5px] text-gray-700" }, "Photo preview & inspection results"), h("div", { className: "text-[11px] text-gray-500" }, "Pick an image to preview and view the AI analysis here"))))),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "Training demo — cameras, stations and readings are made up; no camera is opened."));
};
export const AiStanding = () => h(SceneModule, { kind: "standing" });
export const AiFeeling = () => h(SceneModule, { kind: "feeling" });
