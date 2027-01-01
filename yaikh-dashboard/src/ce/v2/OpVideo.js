// CE v2 · Standard Time · Operation Video — the AI Vision hub and its four modules, laid out like the
// CE Dashboard V2 screens: AI Motion (video library, analysis stage, station time study, GSD, two-handed
// process chart, action timeline), Video (process videos → working-hours curve, scatter vs SMV, benchmark,
// PK), AI Standing (scene / station activity) and AI Feeling (pose / falling, emotion, still photo).
// AI Motion: the factory's own IE station videos (IE17–IE21) analysed live in the browser — LiveStage.js +
// cvEngine.js (MediaPipe hands + YOLOX-Nano) and the two-handed process chart in TwoHand.js. AI Standing / AI Feeling:
// Pexels stock clips analysed live — BodyStage.js + bodyEngine.js (MediaPipe Pose / Face Landmarker) + bodyCore.js.
// Written with React.createElement.
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Play, Pause, Search, Cloud, Archive, Pencil, Trash2, Video, ImageIcon } from "lucide-react";
import { h, KM, Shell, Chip, Heading, Card, Btn, Input, Select, Table, Modal, useToast, ST_OPS, IE_TEAM, OPERATORS, hash, rnd, fmt, daysAgo, today } from "./kit";
import { CeIcon } from "./icons";
import { TwoHandChart, handTotals, EL, SYM_CH, codeName, codeDesc } from "./TwoHand";
import "./codeSets";
import { POSTURES, POSTURE_COL, RISK_BAND, EMOTIONS, EMO_COL, BEND_ALERT_S, RISK_ALERT_S, readPose, readEmotion } from "./bodyCore";

const BASE = "/dashboard/ce/operation-video";
// The real engine (MediaPipe hands + YOLOX-Nano) only loads when a real video is opened.
const LiveStage = React.lazy(() => import("./LiveStage"));
const PUB = process.env.PUBLIC_URL || "";

// ===================================================================================================
// HUB
const MODULES = [
  { path: "analysis", tag: "MOTION & IE STUDY", tone: "blue", title: "AI Motion Analysis", km: "ការវិភាគចលនា AI", sub: "Real-time hand tracking, 2-handed process chart & IE time study", icon: "ai-motion", color: "#2563eb" },
  { path: "work-hours", go: "work-hours/TF-OP-0058/pk", tag: "WORK HOUR VIDEO", tone: "green", title: "Video Comparison", km: "ការប្រៀបធៀបវីដេអូ", sub: "Cycle time of every video: working-hours curve, scatter vs SMV, benchmark & PK compare", icon: "work-video", color: "#059669" },
  { path: "ai-standing", tag: "POSTURE & ACTION", tone: "amber", title: "AI Standing Analysis", km: "ការវិភាគឥរិយាបថ AI", sub: "Worker posture analysis, ergonomics, sitting vs standing time tracking", icon: "ai-standing", color: "#d97706" },
  { path: "ai-feeling", tag: "EMOTION & ATTENTION", tone: "violet", title: "AI Feeling Analysis", km: "ការវិភាគអារម្មណ៍ AI", sub: "Facial expression analysis, worker attention & emotion tracking", icon: "ai-feeling", color: "#7c3aed" },
];

export const OpVideoHub = () => {
  const navigate = useNavigate();
  return h(Shell, { km: "វីដេអូប្រតិបត្តិការ", title: "Operation Video" },
    h(Heading, { chip: "CE Standard Time · Operation Video", chipTone: "blue", km: "ម៉ូឌុលប្រតិបត្តិការ AI Vision", title: "AI Vision Operation Modules", sub: "Select an AI Vision analysis module to study, track and review worker motions in real time." }),
    h("div", { className: "rounded-2xl border-2 border-dashed border-gray-200 bg-white p-4 md:p-6 grid gap-4", style: { gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" } },
      MODULES.map((m) => h("button", { key: m.path, type: "button", onClick: () => navigate(BASE + "/" + (m.go || m.path)), className: "text-left rounded-xl border border-gray-200 bg-white hover:shadow-md transition-shadow p-4 flex flex-col" },
        h("div", { className: "flex items-center" }, h(Chip, { tone: m.tone }, m.tag)),
        h("div", { className: "my-3 mx-auto w-full max-w-[160px] h-28 flex items-center justify-center overflow-hidden" }, h(CeIcon, { name: m.icon, color: m.color, size: 104 })),
        h("div", { className: "border-t border-gray-100 pt-3 text-center" },
          h("div", { className: "text-[11px] text-gray-500", style: KM }, m.km),
          h("div", { className: "text-[17px] font-bold text-gray-900" }, m.title),
          h("div", { className: "mt-1 text-[12px] text-gray-600 leading-snug" }, m.sub))))),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "Training demo — real AI analysis of recorded sewing clips; nothing is uploaded."));
};

// ===================================================================================================
// shared: IE action phase colours and names (pick | adjust | sew | place | idle)
const PH_COL = { pick: "#6366f1", sew: "#3b82f6", adjust: "#10b981", place: "#14b8a6", idle: "#ef4444" };
const PH_LABEL = { pick: "Pick / Grasping Material (拿料)", adjust: "Adjust / Fabric Aligning (对位)", sew: "Sew / Sewing Stitch (车缝)", place: "Place / Disposing Output (放料)", idle: "Idle / Delay" };


// ===================================================================================================
// AI MOTION
const IE_MOBILE = [
  { id: "m1", code: "", op: "Neck rib attach — trial", by: IE_TEAM[0], len: 11.6 },
  { id: "m2", code: "", op: "Sleeve hem — line 03", by: IE_TEAM[1], len: 9.8 },
  { id: "m3", code: "", op: "Pocket attach — new style", by: IE_TEAM[0], len: 14.2 },
];
const TMU = 27.78;
const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
// The factory's own IE station videos (overhead camera, no faces). Analysed live by the engine; IE17, IE19 and
// IE20 also ship a saved study (the engine's own result on that clip, /cv/ie/IE*.study.json).
const CLIPS = [
  { id: "IE17", dur: 46.3, mb: 7.4, machine: "Kingtex", saved: true },
  { id: "IE18", dur: 63.0, mb: 10.4, machine: "Overlock", saved: false },
  { id: "IE19", dur: 25.7, mb: 4.0, machine: "SNLS · computer", saved: true },
  { id: "IE20", dur: 21.1, mb: 3.5, machine: "SNLS · computer", saved: true },
  { id: "IE21", dur: 58.8, mb: 9.1, machine: "Kingtex", saved: false },
].map((c) => ({ ...c, kind: "clip", file: c.id + ".mp4", url: PUB + "/cv/ie/" + c.id + ".mp4", poster: PUB + "/cv/ie/" + c.id + ".jpg", study: PUB + "/cv/ie/" + c.id + ".study.json", op: "Station study · " + c.id, part: "" }));
const LS_KEY = "ce-ai-motion-study-";
const readLocal = (id) => { try { return JSON.parse(localStorage.getItem(LS_KEY + id) || "null"); } catch (e) { return null; } };
const writeLocal = (id, v) => { try { localStorage.setItem(LS_KEY + id, JSON.stringify(v)); } catch (e) { /* storage full — keep in memory */ } };

export const AiMotion = () => {
  const [toast, toastNode] = useToast();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ op: "", machine: "", part: "", rating: 100, allow: 15 });
  const [speed, setSpeed] = useState(1);
  const [opts, setOpts] = useState({ hand: true, yai: true, mirror: false, auto: true, sound: false });
  const [confirmed, setConfirmed] = useState({});
  const [modal, setModal] = useState(null);
  const [src, setSrc] = useState(null);
  const [study, setStudy] = useState(null);     // what the panels show: the live run, or a saved study until the engine runs
  const [tView, setTView] = useState(0);
  const [done, setDone] = useState(() => Object.fromEntries(CLIPS.map((c) => [c.id, c.saved || !!readLocal(c.id)])));
  const [uploads, setUploads] = useState([]);
  const [extraGsd, setExtraGsd] = useState([]);
  const seekRef = useRef(null), fileRef = useRef(null), stageRef = useRef(null), liveSeen = useRef(false);

  const loadReal = (v, autostart = true) => {
    liveSeen.current = false; setStudy(null); setConfirmed({}); setExtraGsd([]); setTView(0);
    setSel(v); setSrc({ kind: v.kind, url: v.url, poster: v.poster, name: v.file, autostart });
    setForm((f) => ({ ...f, op: v.op, machine: v.machine || "", part: v.part || "" }));
    if (v.kind === "clip" && (v.saved || readLocal(v.id))) {
      const local = readLocal(v.id);
      (local ? Promise.resolve(local) : fetch(v.study).then((r) => (r.ok ? r.json() : null))).then((s) => { if (s && !liveSeen.current) setStudy({ ...s, live: false, saved: false }); }).catch(() => {});
    }
  };
  // opens on IE17 (saved study shown at once); on a computer the engine starts analysing it live straight away
  useEffect(() => { loadReal(CLIPS[0], true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onLive = (d) => { liveSeen.current = true; setStudy(d); setTView(d.t); };
  const onPassDone = (snap) => {
    if (!sel || sel.kind !== "clip") return;
    writeLocal(sel.id, snap); setDone((x) => ({ ...x, [sel.id]: true }));
    toast(sel.id + " analysed — study saved in this browser");
  };
  const openCamera = () => loadReal({ id: "camera", kind: "camera", url: "camera:" + Date.now(), file: "Live camera", op: "Live station study", machine: "", part: "" });
  const onFile = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    const v = { id: "up-" + Date.now(), kind: "file", file: f.name, url: URL.createObjectURL(f), op: f.name.replace(/\.[^.]+$/, ""), machine: "", part: "", mb: f.size / 1e6 };
    setUploads((u) => [v, ...u]); loadReal(v);
  };
  const seek = (x) => { if (seekRef.current) seekRef.current(x); setTView(x); };
  const reset = () => { if (sel) { setSrc(null); setTimeout(() => loadReal({ ...sel, saved: false }, true), 0); } };

  const D = study || { len: sel ? sel.dur || 0 : 0, cycles: [], segs: [], lEl: [], rEl: [], t: 0 };
  const live = !!(study && study.live);
  const tNow = live ? D.t : tView;
  const len = D.len || (sel && sel.dur) || 1;
  const cyc = D.cycles || [];
  const st = useMemo(() => {
    if (!cyc.length) return null;
    const avg = cyc.reduce((a, b) => a + b, 0) / cyc.length;
    const sd = Math.sqrt(cyc.reduce((a, b) => a + (b - avg) ** 2, 0) / cyc.length);
    const rating = Number(form.rating) || 100, allow = Number(form.allow) || 0;
    const ot = avg / 60, bt = (ot * rating) / 100, smv = bt * (1 + allow / 100);
    return { avg, min: Math.min(...cyc), max: Math.max(...cyc), cv: (sd / avg) * 100, ot, bt, smv, pph: 60 / smv, rating, allow };
  }, [cyc, form.rating, form.allow]);

  const segs = D.segs || [];
  const byPh = ["pick", "sew", "adjust", "place"].map((k) => ({ k, s: segs.filter((x) => x.k === k).reduce((a, x) => a + x.to - x.from, 0), parts: segs.filter((x) => x.k === k) }));
  const L = handTotals(D.lEl), R = handTotals(D.rEl);
  // GSD: the busier hand's value-added elements, per average cycle
  const elapsed = live ? Math.max(1, D.t) : len;
  const dom = L.sum - L.idle >= R.sum - R.idle ? L : R;
  const perCycle = st ? st.avg / elapsed : 0;
  const gsdRows = [...Object.keys(EL).filter((k) => k !== "idle" && dom.per[k]).map((k) => ({ id: k, code: codeName(k), desc: codeDesc(k), sym: SYM_CH[EL[k].sym], tmu: Math.round(dom.per[k] * perCycle * TMU) })), ...extraGsd].filter((g) => g.tmu > 0);
  const gsdTmu = gsdRows.reduce((a, g) => a + g.tmu, 0), gsdStd = (gsdTmu / TMU / 60) * 1.15;
  const libAll = [...uploads, ...CLIPS];
  const lib = libAll.filter((v) => !q || (v.id + " " + v.file + " " + (v.machine || "")).toLowerCase().includes(q.toLowerCase()));
  const totalMb = libAll.reduce((a, v) => a + (v.mb || 0), 0);
  const tile = (label, v) => h("div", { className: "rounded-lg bg-slate-800/80 border border-slate-700 px-2 py-2 text-center" }, h("div", { className: "text-[9px] uppercase tracking-wide text-slate-400 font-semibold" }, label), h("div", { className: "mt-0.5 font-mono font-bold text-[14px] text-orange-400" }, v));
  const dkBtn = (label, on, onClick, tone) => h("button", { type: "button", onClick, className: "rounded-md border px-2 py-1 text-[11px] font-semibold " + (on ? tone || "border-orange-500 bg-orange-500 text-white" : "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700") }, label);
  const chk = (label, key) => h("label", { className: "inline-flex items-center gap-1 text-[11px] text-slate-200 cursor-pointer" }, h("input", { type: "checkbox", checked: opts[key], onChange: () => setOpts((o) => ({ ...o, [key]: !o[key] })) }), label);
  const pill = (v) => (v.kind !== "clip" ? h("span", { className: "rounded-full bg-slate-100 text-slate-600 px-1.5 text-[10px] font-semibold" }, "your file")
    : done[v.id] ? h("span", { className: "rounded-full bg-emerald-100 text-emerald-700 px-1.5 text-[10px] font-semibold" }, "✓ analysed")
      : h("span", { className: "rounded-full bg-orange-100 text-orange-700 px-1.5 text-[10px] font-semibold" }, "● to analyse"));
  const curL = D.cur ? D.cur.L : null, curR = D.cur ? D.cur.R : null;

  return h(Shell, { km: "ការវិភាគចលនា AI និងការសិក្សាពេលវេលា IE", title: "AI Motion Analysis & IE Time Study", wide: true },
    toastNode,
    h(Heading, {
      chip: "Yai Vision Core", chipTone: "orange", title: "AI Motion Analysis & IE Time Study",
      sub: "Select a video from the library to run live MediaPipe hand tracking, YOLOX object detection and SMV calculation directly on this screen.",
      right: h("div", { className: "flex flex-wrap gap-2" },
        h(Btn, { onClick: () => toast("Screen 2 opens on a second monitor in the factory — not in the training demo") }, "🪟 Pop Out to Screen 2"),
        h(Btn, { onClick: () => toast("Split view: library + stage side by side (shown here)") }, "Split View"),
        h(Btn, { tone: "orange", onClick: () => stageRef.current && stageRef.current.requestFullscreen && stageRef.current.requestFullscreen() }, "⚡ Studio Fullscreen →")),
    }),
    h("div", { className: "grid gap-3 grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_minmax(470px,560px)]" },
      // LEFT — library: only the factory's own clips (+ the visitor's uploads)
      h("div", { className: "rounded-xl border border-gray-200 bg-white p-3 self-start min-w-0 overflow-hidden" },
        h("input", { ref: fileRef, type: "file", accept: "video/*", className: "hidden", onChange: onFile }),
        h("div", { className: "flex items-center justify-between mb-2" }, h("div", { className: "text-[12px] font-bold text-gray-800 flex items-center gap-1.5" }, h(Video, { size: 14, className: "text-orange-500" }), "VIDEO LIBRARY"), h(Btn, { tone: "orange", small: true, onClick: () => fileRef.current && fileRef.current.click() }, "+ Add")),
        h("div", { className: "rounded-lg border border-gray-200 p-2 text-[11px] space-y-1 mb-2" },
          h("div", { className: "flex justify-between font-semibold" }, "Video Storage", h("span", { className: "text-emerald-600" }, "● Local engine")),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", null, "Library"), h("span", { className: "font-semibold text-gray-700" }, fmt(totalMb, 1) + " MB")),
          h("div", { className: "h-1.5 rounded bg-gray-100 overflow-hidden" }, h("div", { className: "h-full bg-orange-400", style: { width: Math.min(100, (totalMb / 100) * 100) + "%" } })),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", null, "📹 " + libAll.length + " videos"), h("span", { className: "text-emerald-600" }, "✓ " + CLIPS.filter((c) => done[c.id]).length + " analysed"), h("span", { className: "text-orange-600" }, "● " + CLIPS.filter((c) => !done[c.id]).length + " to do"))),
        h("div", { className: "flex flex-wrap gap-1 mb-2" }, h(Btn, { small: true, tone: "orange", onClick: () => fileRef.current && fileRef.current.click() }, "⬆ Upload video"), h(Btn, { small: true, onClick: openCamera }, "📷 Live camera")),
        h("div", { className: "relative mb-2" }, h(Search, { size: 13, className: "absolute left-2 top-2 text-gray-400" }), h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search video, machine…", className: "pl-7 text-[12px]" })),
        h("div", { className: "space-y-2 max-h-[640px] overflow-y-auto overflow-x-hidden pr-1" },
          lib.map((v) => h("div", { key: v.id, className: "rounded-lg border p-2 " + (sel && sel.id === v.id ? "border-orange-300 bg-orange-50/50" : "border-gray-100") },
            h("div", { className: "flex gap-2 min-w-0" },
              v.poster ? h("img", { src: v.poster, alt: v.id, className: "w-20 h-12 object-cover rounded shrink-0 bg-slate-200" }) : h("div", { className: "w-20 h-12 rounded shrink-0 bg-slate-200 flex items-center justify-center" }, h(Video, { size: 16, className: "text-slate-400" })),
              h("div", { className: "min-w-0" },
                h("div", { className: "text-[12px] font-bold text-gray-800 truncate" }, v.kind === "clip" ? v.id : v.file),
                h("div", { className: "text-[10.5px] text-gray-500 truncate" }, (v.dur ? mm(v.dur) + " · " : "") + (v.mb ? fmt(v.mb, 1) + " MB" : "") + (v.machine ? " · " + v.machine : "")),
                h("div", { className: "mt-0.5" }, pill(v)))),
            h("div", { className: "mt-1.5 flex flex-wrap items-center gap-1" },
              h(Btn, { small: true, onClick: () => loadReal(v, false) }, "Preview"),
              h(Btn, { small: true, tone: "orange", onClick: () => loadReal(v, true) }, done[v.id] ? "⚡ Re-analyse" : "⚡ Analyze Mode")))))),
      // CENTER
      h("div", { className: "space-y-3 min-w-0" },
        h("div", { className: "rounded-xl border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center gap-2 text-[12px]" },
          h(Chip, { tone: "orange" }, "Operation"),
          h("b", { className: "text-gray-800" }, sel ? sel.file : "Select a video from the library"),
          h("span", { className: "ml-auto flex flex-wrap gap-1.5" }, h(Chip, { tone: live ? "green" : "gray", dot: true }, live ? "Live AI · " + D.fps + " fps" : study && study.saved ? "Saved study" : "Ready"), h(Chip, { tone: "sky" }, "Object AI: " + (opts.yai ? "ON" : "OFF")), h(Chip, { tone: "violet" }, "Hand AI: " + (opts.hand ? "ON" : "OFF")))),
        h("div", { ref: stageRef, className: "rounded-xl bg-[#0b0f17] border border-slate-800 overflow-hidden" },
          h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-800" },
            dkBtn("📷 Live camera", src && src.kind === "camera", openCamera),
            dkBtn("Upload video", !src || src.kind !== "camera", () => fileRef.current && fileRef.current.click()),
            chk("Hand tracking", "hand"), chk("YAI AI", "yai"), chk("Mirror", "mirror"),
            dkBtn("🧠 Auto IE", opts.auto, () => setOpts((o) => ({ ...o, auto: !o.auto })), "border-emerald-500 bg-emerald-600/20 text-emerald-200"),
            h("span", { className: "ml-auto flex gap-1" }, [0.5, 1, 1.5, 2].map((s) => h("button", { key: s, onClick: () => setSpeed(s), className: "rounded px-1.5 py-0.5 text-[11px] " + (speed === s ? "bg-orange-500 text-white" : "bg-slate-800 text-slate-300") }, s + "x")))),
          src ? h(Suspense, { fallback: h("div", { className: "aspect-video bg-black flex items-center justify-center text-slate-400 text-[12px]" }, "Loading the AI stage…") },
            h(LiveStage, { src, opts, speed, loop: true, seekRef, onLive, onPassDone, onTime: setTView }))
            : h("div", { className: "aspect-video bg-black flex items-center justify-center text-slate-400 text-[12px]" }, "No video loaded"),
          h("div", { className: "flex flex-wrap justify-between gap-2 px-3 py-1.5 border-t border-slate-800 text-[11px] text-slate-400" },
            h("span", null, "Active Zones: ", opts.yai ? (D.zoneAuto === false ? "Needle zone (drawn)" : "Work zone (auto)") : "None", D.allLabels && D.allLabels.length ? [" · ", h("span", { key: "os" }, "Objects seen"), ": ", ...D.allLabels.flatMap((l, i) => [i ? ", " : "", h("span", { key: "o" + l }, l)])] : ""),
            h("span", null, live && D.inZone ? "⚡ Needle: Active" : "💤 Needle: Idle", " · ", live && D.hands ? "Tracking: " + (D.hands === 2 ? "both hands" : D.handSides + " hand") : "No hands in frame", live ? [" · ", h("span", { key: "lh" }, "L/H " + curL), " · ", h("span", { key: "rh" }, "R/H " + curR)] : ""))),
        // BELOW THE VIDEO — station time study (all live), laid out wide
        h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200 space-y-3 min-w-0" },
        h("div", { className: "flex flex-wrap items-center gap-1.5" }, h("b", { className: "text-[12.5px]" }, h("span", { className: "text-orange-500" }, "● "), "STATION TIME STUDY (SMV / SAM)"), live && h("span", { className: "rounded bg-emerald-500/20 text-emerald-300 text-[10px] px-1" }, "● LIVE"),
          h("span", { className: "ml-auto flex gap-1" }, dkBtn("🔄 Reset Study", false, reset), h("button", { disabled: !st, onClick: () => setModal("save"), className: "rounded-md bg-orange-600 px-3 py-1 text-[11.5px] font-bold text-white disabled:opacity-40" }, "Review & Save Study"))),
        h("div", { className: "grid grid-cols-2 md:grid-cols-[2fr_1fr_1.4fr_90px_90px] gap-2 text-[11px]" },
          [["op", "Operation Name", "e.g. Attach collar", 2], ["machine", "Machine", "SNLS, Bartack…"], ["part", "Part / Garment", "Front, Back, Sleeve…"], ["rating", "Rating %"], ["allow", "Allowance %"]].map(([k, l, ph, span]) => h("label", { key: k, style: { gridColumn: undefined } }, h("div", { className: "text-slate-400 mb-0.5" }, l),
            h("input", { value: form[k], placeholder: ph, inputMode: k === "rating" || k === "allow" ? "decimal" : undefined, onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })), className: "w-full rounded-md bg-slate-900 border border-slate-700 px-2 py-1.5 text-[12px] text-white" })))),
        h("div", { className: "grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8 gap-1.5" },
          tile("SMV / SAM", st ? fmt(st.smv, 3) + " min" : "—"), tile("PIECES / HOUR", st ? fmt(st.pph, 1) + " pcs" : "—"),
          tile("CYCLES DONE", String(cyc.length)), tile("AVG CYCLE", st ? fmt(st.avg, 2) + "s" : "—"),
          tile("MIN / MAX", st ? fmt(st.min, 2) + " / " + fmt(st.max, 2) : "—"), tile("CONSISTENCY (CV)", st ? fmt(st.cv, 1) + "%" : "—"),
          tile("OBSERVED TIME (OT)", st ? fmt(st.ot, 3) + " min" : "—"), tile("BASIC TIME (BT)", st ? fmt(st.bt, 3) + " min" : "—")),
          h("div", { className: "grid gap-2 lg:grid-cols-3 items-start" },
            h("div", { className: "space-y-2 min-w-0" },
        st && h("div", { className: "rounded-lg border border-slate-700 bg-slate-900/60 px-2 py-1.5 font-mono text-[10.5px] text-slate-300 leading-relaxed" },
          "OT = " + fmt(st.avg, 2) + "s ÷ 60 = " + fmt(st.ot, 3) + " min", h("br"),
          "BT = OT × " + st.rating + "% = " + fmt(st.bt, 3) + " min", h("br"),
          "SMV = BT × (1 + " + st.allow + "%) = " + fmt(st.smv, 3) + " min", h("br"),
          "Pieces/h = 60 ÷ SMV = " + fmt(st.pph, 1)),
        h("div", { className: "text-[10.5px] text-slate-400" }, cyc.length ? [h("span", { key: "a" }, "Cycles from the rhythm of the hands' motion (period ≈"), " " + fmt(D.period, 1) + "s) — " + cyc.length + " ", h("span", { key: "b" }, live ? "measured so far, updating as the video plays." : "measured in the saved study.")] : live ? "Measuring… the cycle time appears once the operator has done one or two pieces (about 10–20 s)." : "Press ▶ on the video to analyse it live."),
        h("div", { className: "flex items-center justify-between rounded-lg border border-slate-700 px-2 py-1.5 text-[11px]" }, h("span", null, h("span", { className: "text-blue-400" }, "● "), "CeSystem Sync Ready"), h("button", { disabled: !st, onClick: () => toast("SMV " + fmt(st.smv, 3) + " min sent to the Operation Library (demo)"), className: "rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white disabled:opacity-40" }, "Sync CeSMV"))),
        h("div", { className: "rounded-lg border border-slate-700 p-2" },
          h("div", { className: "flex flex-wrap items-center gap-1" }, h("b", { className: "text-[12px]" }, h("span", { className: "text-emerald-400" }, "● "), "MOTION STANDARD & EFFICIENCY"),
            h("span", { className: "ml-auto flex gap-1" }, dkBtn("+ Code", false, () => setModal("code")), dkBtn("ƒ Formulas", false, () => setModal("formulas")))),
          gsdRows.length === 0 ? h("div", { className: "mt-2 text-[11px] text-slate-400" }, "The motions build themselves from the hand tracker once the first cycles are measured. Add your own with + Code.")
            : h("table", { className: "mt-2 w-full text-[11px]" }, h("tbody", null,
              gsdRows.map((g) => h("tr", { key: g.id, className: "border-t border-slate-800" }, h("td", { className: "py-0.5 font-mono text-sky-300" }, g.code), h("td", null, (g.sym ? g.sym + " " : "") + g.desc), h("td", { className: "text-right font-mono whitespace-nowrap" }, g.tmu + " TMU"))),
              h("tr", { className: "border-t border-slate-600 font-bold" }, h("td", { colSpan: 2 }, "Σ " + gsdTmu + " TMU · Motion SAM (+15%)"), h("td", { className: "text-right font-mono text-orange-300" }, fmt(gsdStd, 3) + " min")))),
          st && gsdRows.length > 0 && h("div", { className: "mt-1.5 text-[10.5px] text-slate-400" }, h("span", null, "Motion SAM"), " " + fmt(gsdStd, 3) + " ", h("span", null, "vs observed SMV"), " " + fmt(st.smv, 3) + " ", h("span", null, "min → method efficiency"), " " + fmt((gsdStd / st.smv) * 100, 0) + "%. ", h("span", null, "This counts the busier hand's value-added elements per cycle; idle / delay is the gap."))),
        h("div", { className: "rounded-lg border border-slate-700 p-2" },
          h("div", { className: "flex items-center justify-between gap-1" }, h("b", { className: "text-[12px]" }, h("span", { className: "text-indigo-400" }, "● "), "TWO-HANDED PROCESS BREAKDOWN"), h("span", { className: "rounded border border-orange-700 px-1.5 text-[10px] text-orange-300 font-mono" }, fmt(len, 1) + "s · " + Math.round(len * TMU) + " TMU")),
          h("div", { className: "mt-1.5 grid grid-cols-2 gap-2 text-[10.5px]" },
            [["L/H", L, "text-sky-300", curL], ["R/H", R, "text-orange-300", curR]].map(([side, x, c, cur]) => h("div", { key: side, className: "min-w-0" },
              h("div", { className: "font-bold " + c }, side + (live && cur ? " · " + cur : "")),
              h("div", { className: "font-mono text-slate-300" }, "Σ " + fmt(x.sum, 1) + "s · " + Math.round(x.sum * TMU) + " TMU"),
              h("div", { className: "font-mono text-slate-400" }, "idle " + fmt(x.idle, 1) + "s"),
              h("div", { className: "mt-0.5 h-1.5 rounded bg-slate-700 overflow-hidden" }, h("div", { className: "h-full " + (side === "L/H" ? "bg-sky-400" : "bg-orange-400"), style: { width: fmt(x.util, 0) + "%" } })),
              h("div", { className: "text-slate-400" }, "utilisation " + fmt(x.util, 0) + "%")))),
          h("div", { className: "mt-1.5 text-[10.5px] text-slate-500" }, "Full element-by-element chart with symbols is beside the video.")))),
        segs.length > 0 && h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200" },
          h("div", { className: "flex flex-wrap items-center gap-2" }, h("b", { className: "text-[13px]" }, "● IE ACTION & MOTION TIMELINE"), h("span", { className: "rounded bg-blue-600/30 text-blue-200 text-[10px] px-1.5" }, segs.length + " SEGMENTS"),
            h("span", { className: "ml-auto flex flex-wrap gap-1" },
              dkBtn("✂ Split at " + mm(tNow), false, () => toast("Split at " + mm(tNow) + " (demo)")),
              dkBtn("🧠 Teach AI", false, () => toast("Your corrections teach the model in the factory — not in the demo")), dkBtn("✓ Confirm All", false, () => setConfirmed(Object.fromEntries(segs.map((s, i) => [i, true])))))),
          h("div", { className: "text-[11px] text-slate-400 mb-2" }, "Step-by-step time interval breakdown from the hand tracker — verify if the detected action matches the actual work."),
          h("div", { className: "relative flex h-7 rounded overflow-hidden text-[10px] font-bold bg-slate-800" }, segs.map((s, i) => h("div", { key: i, onClick: () => seek(s.from), title: PH_LABEL[s.k] + " " + fmt(s.to - s.from, 2) + "s", className: "flex items-center justify-center cursor-pointer overflow-hidden", style: { width: ((s.to - s.from) / len) * 100 + "%", background: PH_COL[s.k] } }, s.to - s.from > len / 25 ? fmt(s.to - s.from, 1) + "s" : "")),
            h("div", { className: "absolute top-0 bottom-0 w-0.5 bg-yellow-300", style: { left: Math.min(100, (tNow / len) * 100) + "%" } })),
          h("div", { className: "flex justify-between text-[10px] text-slate-500 font-mono mt-0.5" }, h("span", null, "0:00"), h("span", { className: "text-orange-300" }, "● Current: " + mm(tNow)), h("span", null, mm(len))),
          h("div", { className: "mt-3 text-[12px] font-bold" }, "FACTORY SECTION ANALYSIS (4-ACTION) ", h("span", { className: "font-normal text-slate-400" }, "Standard Motion Breakdown")),
          h("div", { className: "mt-2 grid grid-cols-2 md:grid-cols-4 gap-2" }, byPh.map((p) => h("div", { key: p.k, className: "rounded-lg border border-slate-700 bg-slate-900 p-2 min-w-0" },
            h("div", { className: "flex justify-between text-[10px] font-bold uppercase", style: { color: PH_COL[p.k] } }, PH_LABEL[p.k].split(" / ")[0] + " " + PH_LABEL[p.k].slice(PH_LABEL[p.k].indexOf("(")), h("span", { className: "text-slate-400" }, Math.round((p.s / len) * 100) + "%")),
            h("div", { className: "font-mono text-[18px] font-bold" }, fmt(p.s, 1) + "s"),
            h("button", { onClick: () => p.parts[0] && seek(p.parts[0].from), className: "text-[10px] text-slate-400" }, "▶ Click to play · " + p.parts.length + "×")))),
          (() => { const w = [...byPh].filter((p) => p.k !== "sew").sort((a, b) => b.s - a.s)[0]; return w && w.s > 0 ? h("div", { className: "mt-2 rounded-lg border border-emerald-700/50 bg-emerald-900/20 p-2 text-[11.5px]" }, h("b", { className: "text-emerald-300" }, "💡 AI DIAGNOSTIC SUGGESTION · " + PH_LABEL[w.k].split(" / ")[0].toUpperCase()), h("div", null, h("span", null, "Biggest non-sewing share: “"), h("span", null, PH_LABEL[w.k]), "” — " + fmt(w.s, 1) + "s (" + Math.round((w.s / len) * 100) + "% ", h("span", null, "of the video)."), " ", h("span", null, w.k === "pick" ? "Put the next bundle within 30 cm of the left hand." : w.k === "adjust" ? "Use an edge guide so the panel is aligned once." : "Drop finished parts into a chute instead of placing them."))) : null; })(),
          h("div", { className: "mt-2 grid grid-cols-3 gap-2 text-center" },
            [["TOTAL MEASURED", fmt(len, 1) + "s", "text-white"], ["VALUE-ADDED (VA)", fmt(byPh[1].s + byPh[2].s * 0.5, 1) + "s", "text-emerald-400"], ["WASTE & DELAY (NVA)", fmt(Math.max(0, len - byPh[1].s - byPh[2].s * 0.5), 1) + "s", "text-red-400"]].map(([l, v, c]) => h("div", { key: l, className: "rounded-lg bg-slate-900 border border-slate-700 py-2" }, h("div", { className: "text-[9px] text-slate-400 font-bold" }, l), h("div", { className: "font-mono font-bold " + c }, v)))),
          h("div", { className: "overflow-x-auto max-h-[320px] overflow-y-auto mt-2" }, h("table", { className: "w-full text-[11.5px]" },
            h("thead", null, h("tr", { className: "text-[10px] text-slate-400 text-left" }, ["TIME INTERVAL (CLICK TO WATCH)", "DUR", "DETECTED ACTION (AI)", "ACTUAL ACTION (IE MATCH)", "STATUS"].map((c) => h("th", { key: c, className: "py-1 pr-2 whitespace-nowrap" }, c)))),
            h("tbody", null, segs.map((s, i) => h("tr", { key: i, className: "border-t border-slate-800 " + (tNow >= s.from && tNow < s.to ? "bg-yellow-400/10" : "") },
              h("td", { className: "py-1 pr-2" }, h("button", { onClick: () => seek(s.from), className: "rounded border border-orange-700 text-orange-300 px-1.5 font-mono whitespace-nowrap" }, "▸ " + mm(s.from) + " → " + mm(s.to))),
              h("td", { className: "pr-2 font-mono" }, fmt(s.to - s.from, 2) + "s"),
              h("td", { className: "pr-2" }, h("span", { className: "rounded px-1.5 py-0.5 text-[10.5px] text-white whitespace-nowrap", style: { background: PH_COL[s.k] } }, PH_LABEL[s.k])),
              h("td", { className: "pr-2" }, h("select", { defaultValue: s.k, className: "bg-slate-900 border border-slate-700 rounded px-1 py-0.5" }, Object.keys(PH_LABEL).map((k) => h("option", { key: k, value: k }, PH_LABEL[k])))),
              h("td", null, h("button", { onClick: () => setConfirmed((c) => ({ ...c, [i]: !c[i] })), className: "rounded px-2 py-0.5 text-[10.5px] font-semibold " + (confirmed[i] ? "bg-emerald-600 text-white" : "bg-slate-700") }, confirmed[i] ? "✓ OK" : "Check"))))))))),
      // RIGHT — two-handed process chart beside the video (yellow row follows playback)
      h("div", { className: "min-w-0 self-start lg:col-span-2 xl:col-span-1 xl:sticky xl:top-2" },
        h(TwoHandChart, { lEl: D.lEl, rEl: D.rEl, t: tNow, onSeek: seek, live, len, side: true }))),
    h(Modal, { open: modal === "formulas", onClose: () => setModal(null), title: "ƒ Formulas" },
      h("ul", { className: "text-[13px] space-y-1.5 list-disc pl-5" },
        h("li", null, "Observed Time OT = average cycle (s) ÷ 60"), h("li", null, "Basic Time BT = OT × Rating % ÷ 100"),
        h("li", null, "SMV / SAM = BT × (1 + Allowance % ÷ 100)"), h("li", null, "Pieces / hour = 60 ÷ SMV"),
        h("li", null, "Consistency CV = standard deviation ÷ average × 100 (≤ 10% is a steady operator)"), h("li", null, "1 TMU = 0.036 s (27.78 TMU per second)"),
        h("li", null, "Motion SAM = Σ element TMU per cycle ÷ 27.78 ÷ 60 × 1.15"))),
    h(Modal, { open: modal === "code", onClose: () => setModal(null), title: "Add code" }, h(CodeForm, { onAdd: (g) => { setExtraGsd((x) => [...x, { ...g, id: "x" + Date.now() }]); setModal(null); } })),
    h(Modal, { open: modal === "save", onClose: () => setModal(null), title: "Review & Save Study" },
      st && h("div", { className: "text-[13px] space-y-2" },
        h("div", { className: "grid grid-cols-2 gap-2" }, [["Video", sel ? sel.file : ""], ["Operation", form.op], ["Machine", form.machine], ["Cycles", cyc.length], ["Rating / Allowance", form.rating + "% / " + form.allow + "%"], ["SMV", fmt(st.smv, 3) + " min"], ["Pieces / hour", fmt(st.pph, 1)], ["Consistency", fmt(st.cv, 1) + "%"], ["L/H utilisation", fmt(L.util, 0) + "%"], ["R/H utilisation", fmt(R.util, 0) + "%"]].map(([l, v]) => h("div", { key: l }, h("div", { className: "text-[11px] text-gray-500" }, l), h("b", null, v)))),
        st.cv > 25 && h("div", { className: "rounded bg-amber-50 border border-amber-200 p-2 text-amber-800 text-[12px]" }, "Consistency is above 25% — study more cycles before you publish the SMV."),
        h("div", { className: "flex justify-end gap-2 pt-2" }, h(Btn, { onClick: () => setModal(null) }, "Cancel"), h(Btn, { tone: "orange", onClick: () => { setModal(null); toast("Study saved in the training demo (not stored on a server)"); } }, "Save Study")))),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "Training demo — the factory's own station videos (IE17–IE21), analysed live in your browser by MediaPipe Hand Landmarker + YOLOX-Nano. Every number above is measured from the video; nothing is uploaded."),
    h("div", { className: "h-24" }));
};

const CodeForm = ({ onAdd }) => {
  const [g, setG] = useState({ code: "", desc: "", tmu: 20 });
  return h("div", { className: "space-y-2 text-[13px]" },
    h("label", { className: "block" }, "Code", h(Input, { value: g.code, onChange: (e) => setG({ ...g, code: e.target.value.toUpperCase() }), placeholder: "e.g. TAKE1" })),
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
  return h(Shell, { km: "ការប្រៀបធៀបវីដេអូ", title: "Video Comparison" },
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

  return h(Shell, { km: "ការប្រៀបធៀបវីដេអូ", title: "Video Comparison" },
    toastNode,
    h("div", { className: "text-[11px] font-bold text-emerald-700" }, p.code),
    h("h1", { className: "text-[22px] font-extrabold text-gray-900" }, p.op + " — " + p.part + " · " + p.machine),
    h("div", { className: "flex flex-wrap gap-2 text-[11.5px] text-gray-600 mb-4" }, [p.machine, "Sewing", p.garment, p.videos.length + " videos"].map((x) => h("span", { key: x, className: "rounded bg-white border border-gray-200 px-2 py-0.5" }, x))),
    h("div", { className: "grid gap-3 md:grid-cols-2 mb-3" },
      h(Card, { title: "Process Benchmark Video", right: h("span", { className: "text-[10.5px] text-gray-400" }, "the best way to do this operation") },
        bench ? h("div", { className: "text-[13px]" }, "★ Benchmark: ", h("b", null, fmt(bench.cyc, 1) + " s"), " ", h("span", null, "by"), " " + bench.worker + " ", h("span", null, "on"), " " + bench.date + " " + bench.time, h("div", { className: "mt-2 flex gap-1" }, h(Btn, { small: true, onClick: () => navigate(BASE + "/analysis") }, "▶ Play in AI Motion"), h(Btn, { small: true, onClick: () => setBench(null) }, "Clear")))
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
          { key: "d", label: "Recorded", render: (r) => r.date + " " + r.time }, { key: "w", label: "Worker", render: (r) => h("span", null, r.worker, h("span", { className: "text-gray-400 text-[11px]" }, " (", h("span", null, "by"), " " + r.by + ")")) },
          { key: "c", label: "Cycle", right: true, render: (r) => h("div", null, h("b", null, fmt(r.cyc, 1) + " s"), r.checked ? h("div", { className: "text-[10px] font-semibold text-green-700 whitespace-nowrap" }, "✓ analysed") : h("div", { className: "text-[10px] font-semibold text-orange-600 whitespace-nowrap" }, "● to analyse · video length")) },
          { key: "t", label: "Timeline", render: (r) => (r.split ? h(TimeBar, { v: r }) : h("span", { className: "text-[11.5px] text-orange-600 font-semibold" }, "Not checked yet: open in AI Motion")) },
          ...["Pick", "Sew", "Adjust", "Place"].map((l, j) => ({ key: l, label: l, right: true, render: (r) => (r.split ? fmt(r.split[j], 1) : "—") })),
          { key: "a", label: "", render: () => h("span", { className: "text-blue-600 text-[12px] font-semibold whitespace-nowrap" }, h("button", { onClick: () => navigate(BASE + "/analysis") }, "Play"), " | ", h("button", { onClick: () => navigate(BASE + "/analysis") }, "AI")) },
        ],
      })));
};

// ===================================================================================================
// AI STANDING / AI FEELING — real analysis in the browser (BodyStage.js + bodyEngine.js + bodyCore.js):
// MediaPipe Pose → posture + RULA-style risk per worker; MediaPipe Face Landmarker → emotion, attention, fatigue.
// Library = the factory's own floor clips (faces shown with the workers' consent; ID badges and the client logo blurred on-device, sound removed) + your own upload or the live camera.
const BodyStage = React.lazy(() => import("./BodyStage"));
const OWN = { by: "shown with consent" };
const SCENE_CLIPS = {
  pose: [
    { id: "AS01", title: "Packing table · folding & bagging", dur: 36, mb: 5.7, saved: true, ...OWN },
    { id: "AS02", title: "Pressing station · ironing panels", dur: 40, mb: 6.4, saved: true, ...OWN },
  ],
  face: [
    { id: "AF01", title: "Finishing table · labels & hand iron", dur: 36, mb: 6.1, saved: true, ...OWN },
    { id: "AF02", title: "Fusing press · feeding cut parts", dur: 25.6, mb: 3.8, saved: true, ...OWN },
  ],
};
// each clip carries the analysis of its ORIGINAL (unblurred) footage, recorded on our own computer with the same
// MediaPipe models: <id>.pose.json (every clip) and <id>.face.json (AI Feeling clips) — replayed over the blurred video
Object.values(SCENE_CLIPS).forEach((l) => l.forEach((c) => Object.assign(c, { kind: "clip", file: c.id + ".mp4", url: PUB + "/cv/body/" + c.id + ".mp4", poster: PUB + "/cv/body/" + c.id + ".jpg", study: PUB + "/cv/body/" + c.id + ".study.json",
  tracks: { pose: PUB + "/cv/body/" + c.id + ".pose.json", ...(c.id.startsWith("AF") ? { face: PUB + "/cv/body/" + c.id + ".face.json" } : {}) } })));
const SLS = (sk, id) => "ce-ai-" + sk + "-study3-" + id;   // study3: the Dec 2026 clips (packing, pressing, finishing, fusing)
const readSL = (sk, id) => { try { return JSON.parse(localStorage.getItem(SLS(sk, id)) || "null"); } catch (e) { return null; } };
const writeSL = (sk, id, v) => { try { localStorage.setItem(SLS(sk, id), JSON.stringify(v)); } catch (e) { /* full */ } };
const secs = (s) => (s >= 60 ? Math.floor(s / 60) + "m " + String(Math.round(s % 60)).padStart(2, "0") + "s" : fmt(s, 1) + "s");

const PostureBar = ({ per, total }) => h("div", { className: "flex h-2.5 w-full rounded overflow-hidden bg-slate-800" },
  POSTURES.filter((k) => per[k] > 0).map((k) => h("div", { key: k, title: k + " " + secs(per[k]), style: { width: (per[k] / (total || 1)) * 100 + "%", background: POSTURE_COL[k] } })));

// per-worker posture timeline (click to watch)
const PostureTimeline = ({ workers, len, t, onSeek }) => h("div", { className: "space-y-1.5" },
  workers.map((w) => h("div", { key: w.id, className: "flex items-center gap-2" },
    h("span", { className: "w-8 text-[11px] font-bold text-slate-300" }, w.id),
    h("div", { className: "relative flex-1 h-5 rounded bg-slate-800 overflow-hidden" },
      w.segs.map((s, i) => h("div", { key: i, onClick: () => onSeek(s.from), title: s.k + " " + fmt(s.to - s.from, 1) + "s @ " + mm(s.from), className: "absolute top-0 bottom-0 cursor-pointer", style: { left: (s.from / len) * 100 + "%", width: Math.max(0.3, ((s.to - s.from) / len) * 100) + "%", background: POSTURE_COL[s.k] } })),
      h("div", { className: "absolute top-0 bottom-0 w-0.5 bg-yellow-300", style: { left: Math.min(100, (t / len) * 100) + "%" } })))));

// emotion trend (stacked shares per second) + attention + eyes-closed strips
const EmotionTrend = ({ bins, len, t, onSeek }) => {
  const W = 600, H = 120, n = Math.max(1, Math.ceil(len)), bw = W / n;
  return h("div", null,
    h("svg", { viewBox: `0 0 ${W} ${H + 34}`, className: "w-full block", style: { height: 150 }, preserveAspectRatio: "none" },
      bins.map((b) => { let y = H; return h("g", { key: b.t, onClick: () => onSeek(b.t), style: { cursor: "pointer" } },
        b.face ? EMOTIONS.map((k) => { const hh = b.p[k] * H * b.face; y -= hh; return h("rect", { key: k, x: b.t * bw, y, width: bw + 0.5, height: hh, fill: EMO_COL[k] }); }) : null,
        h("rect", { x: b.t * bw, y: H + 6, width: bw + 0.5, height: 10, fill: b.face ? (b.on > 0.5 ? "#22c55e" : "#64748b") : "#1e293b" }),
        h("rect", { x: b.t * bw, y: H + 20, width: bw + 0.5, height: 10, fill: b.closed > 0.3 ? "#8b5cf6" : "#1e293b" })); }),
      h("line", { x1: (t / n) * W, x2: (t / n) * W, y1: 0, y2: H + 30, stroke: "#fde047", strokeWidth: 2 })),
    h("div", { className: "flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 mt-1" },
      EMOTIONS.map((k) => h("span", { key: k }, h("span", { style: { color: EMO_COL[k] } }, "■ "), k)),
      h("span", null, h("span", { className: "text-emerald-500" }, "■ "), "on work / ", h("span", { className: "text-slate-500" }, "■ "), "away (middle strip)"),
      h("span", null, h("span", { className: "text-violet-500" }, "■ "), "eyes closed (bottom strip)")));
};

// what the IE team does with the result: allowance, workstation, line balance, rest (estimates from this clip)
const IEValue = ({ kind, workers, faces }) => {
  const row = (icon, head, txt, val) => h("div", { key: head, className: "rounded-lg border border-slate-200 bg-white p-2.5" },
    h("div", { className: "flex items-center gap-2" }, h("span", { className: "text-[16px]" }, icon), h("b", { className: "text-[12.5px] text-slate-800" }, head), val ? h("span", { className: "ml-auto rounded bg-orange-50 text-orange-700 px-1.5 py-0.5 text-[11px] font-bold" }, val) : null),
    h("p", { className: "mt-1 text-[11.5px] leading-snug text-slate-600" }, txt));
  let items;
  if (kind === "standing") {
    const tot = workers.reduce((a, w) => a + POSTURES.reduce((b, k) => b + (w.per[k] || 0), 0), 0) || 0;
    const awk = workers.reduce((a, w) => a + (w.per.bending || 0) + (w.per.reaching || 0), 0);
    const share = tot ? Math.round((awk / tot) * 100) : null;
    const peak = workers.reduce((a, w) => Math.max(a, w.maxRisk || 0), 0);
    const extra = share == null ? null : (share > 30 ? 4 : share > 15 ? 2 : 0) + (peak >= 5 ? 2 : 0);
    items = [
      row("⏱", "Fatigue allowance in the SMV", "Time spent bending or reaching adds strain. IE sets the fatigue (PFD) allowance from this, instead of one flat % for every operation.", extra == null ? "" : "bend/reach " + share + "% → +" + extra + "% allowance"),
      row("🛠", "Workstation design", "Long reaching means the bundle or table is too far; bending means the table is too low. Fix the layout and the SMV drops without the worker going faster.", peak ? "peak RULA " + peak : ""),
      row("⚖", "Line balance", "Stations with high RULA and long awkward time are slower over a shift. Give them fewer seconds of work, or a second operator, when balancing the line."),
      row("🔄", "Rotation & rest", "Workers who stand at RULA 5 or above for long periods rotate to a lighter station or take a short break. This cuts injury, absence and turnover."),
    ];
  } else {
    const seen = faces.reduce((a, f) => a + (f.onT || 0) + (f.awayT || 0), 0), on = faces.reduce((a, f) => a + (f.onT || 0), 0);
    const onPct = seen ? Math.round((on / seen) * 100) : null;
    const tired = faces.filter((f) => f.fatigue && f.fatigue.level !== "alert").length;
    items = [
      row("👀", "Attention = real working time", "The time eyes are on the work compared with the time looking away. When looking away is high, check the method, the material supply or waiting time, not only the worker.", onPct == null ? "" : "on work " + onPct + "%"),
      row("😴", "Fatigue → rest and allowance", "Blinking, eyes closing and yawning rise before output falls. IE plans rest breaks and the fatigue allowance from the hour when this starts, not from a guess.", faces.length ? tired + " of " + faces.length + " watch/fatigued" : ""),
      row("🙂", "Feeling → efficiency and quality", "Stress or frustration at one operation often means a hard method, bad tools or a training gap. Fix the cause, and both quality and SMV improve."),
      row("🤝", "Welfare, not discipline", "Use these results for the team (break plan, training, workstation), never to punish one person. Face analysis needs the workers' informed consent."),
    ];
  }
  return h(Card, { title: "How this helps IE", sub: kind === "standing" ? "Posture results feed the SMV, workstation design and line balance." : "Feeling results feed rest planning, attention (real working time) and the method.", className: "mt-3" },
    h("div", { className: "grid gap-2 sm:grid-cols-2" }, items));
};

const SceneModule = ({ kind }) => {
  const [toast, toastNode] = useToast();
  const [mode, setMode] = useState(kind === "standing" ? "pose" : "face");
  const sk = kind === "standing" ? "pose" : mode;               // which engine the stage runs
  const clips = SCENE_CLIPS[kind === "standing" ? "pose" : "face"];
  const [sel, setSel] = useState(null);
  const [src, setSrc] = useState(null);
  const [study, setStudy] = useState(null);
  const [tView, setTView] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [mirror, setMirror] = useState(false);
  const [q, setQ] = useState("");
  const [uploads, setUploads] = useState([]);
  const [done, setDone] = useState(() => Object.fromEntries(clips.map((c) => [c.id, c.saved || !!readSL(kind === "standing" ? "pose" : "face", c.id)])));
  const seekRef = useRef(null), fileRef = useRef(null), liveSeen = useRef(false);
  const lib = [...uploads, ...clips].filter((v) => !q || (v.id + " " + (v.title || v.file)).toLowerCase().includes(q.toLowerCase()));
  const totalMb = [...uploads, ...clips].reduce((a, v) => a + (v.mb || 0), 0);

  const open = (v, autostart = true, m = sk) => {
    liveSeen.current = false; setStudy(null); setTView(0); setSel(v);
    setSrc({ kind: v.kind, url: v.url, poster: v.poster, autostart, sk: m, tracks: v.tracks });
    const saved = v.kind === "clip" && m === (kind === "standing" ? "pose" : "face") ? readSL(m, v.id) : null;
    if (saved) setStudy({ ...saved, live: false, saved: true });
    else if (v.kind === "clip" && v.saved && m === (kind === "standing" ? "pose" : "face")) fetch(v.study).then((r) => (r.ok ? r.json() : null)).then((s) => { if (s && !liveSeen.current) setStudy({ ...s, live: false, saved: true }); }).catch(() => {});
  };
  useEffect(() => { open(clips[0], true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const switchMode = (m) => { setMode(m); if (sel) open(sel, true, m); };
  const onLive = (d) => { liveSeen.current = true; setStudy(d); setTView(d.t); };
  const onPassDone = (s) => { if (!sel || sel.kind !== "clip" || src.sk !== (kind === "standing" ? "pose" : "face")) return; writeSL(src.sk, sel.id, s); setDone((x) => ({ ...x, [sel.id]: true })); toast(sel.id + " analysed — result kept in this browser"); };
  const openCamera = () => open({ id: "camera", kind: "camera", url: "camera:" + Date.now(), file: "Live camera" });
  const onFile = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; const v = { id: "up-" + Date.now(), kind: "file", file: f.name, title: f.name, url: URL.createObjectURL(f), mb: f.size / 1e6 }; setUploads((u) => [v, ...u]); open(v); };
  const seek = (x) => { if (seekRef.current) seekRef.current(x); setTView(x); };

  const D = study;
  const live = !!(D && D.live);
  const len = (D && D.len) || (sel && sel.dur) || 1;
  const tNow = live ? D.t : tView;
  const pill = (v) => (v.kind !== "clip" ? h("span", { className: "rounded-full bg-slate-100 text-slate-600 px-1.5 text-[10px] font-semibold" }, "your file")
    : done[v.id] ? h("span", { className: "rounded-full bg-emerald-100 text-emerald-700 px-1.5 text-[10px] font-semibold" }, "✓ analysed")
      : h("span", { className: "rounded-full bg-orange-100 text-orange-700 px-1.5 text-[10px] font-semibold" }, "● to analyse"));
  const dkBtn = (label, on, onClick) => h("button", { type: "button", onClick, className: "rounded-md border px-2 py-1 text-[11px] font-semibold " + (on ? "border-orange-500 bg-orange-500 text-white" : "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700") }, label);
  const title = kind === "standing" ? "AI Standing Analysis" : "AI Feeling Analysis";
  const workers = D && D.kind === "pose" ? D.workers : [];
  const faces = D && D.kind === "face" ? D.faces : [];
  const alerts = D ? D.alerts || [] : [];

  // ---------- right panel ----------
  const posePanel = () => h("div", { className: "space-y-2" },
    workers.length === 0 && h("div", { className: "text-center text-[11.5px] italic text-slate-400 py-6" }, live ? "Looking for people…" : "Press ▶ on the video to analyse it live."),
    workers.map((w) => { const n = w.now, band = RISK_BAND(n ? n.rula : Math.round(w.avgRisk)); return h("div", { key: w.id, className: "rounded-lg border border-slate-700 p-2" },
      h("div", { className: "flex items-center gap-2" },
        h("b", { className: "text-[12px]" }, w.id),
        n ? h("span", { className: "rounded px-1.5 text-[10.5px] font-bold text-white", style: { background: POSTURE_COL[n.k] } }, n.k) : h("span", { className: "text-[10.5px] text-slate-500" }, "not in view"),
        h("span", { className: "ml-auto rounded px-1.5 py-0.5 text-[10.5px] font-bold text-black", style: { background: band.col } }, "RULA " + (n ? n.rula : fmt(w.avgRisk, 1)) + " · " + band.label)),
      n && h("div", { className: "mt-1 grid grid-cols-5 gap-1 text-center text-[9.5px] text-slate-400" }, [["Upper arm", n.parts.upper], ["Lower arm", n.parts.lower], ["Neck", n.parts.neck], ["Trunk", n.parts.trunk], ["Legs", n.parts.legs]].map(([l, v]) => h("div", { key: l, className: "rounded bg-slate-900 py-0.5" }, l, h("div", { className: "font-mono font-bold text-[12px] text-orange-300" }, v)))),
      n && h("div", { className: "mt-1 text-[10px] text-slate-500 font-mono" }, "trunk " + n.trunk + "° · neck " + n.neck + "°"),
      h("div", { className: "mt-1.5" }, h(PostureBar, { per: w.per, total: w.seen })),
      h("div", { className: "mt-1 flex flex-wrap gap-x-2 text-[10px] text-slate-400" }, POSTURES.filter((k) => w.per[k] > 0.2).map((k) => h("span", { key: k }, h("span", { style: { color: POSTURE_COL[k] } }, "■ "), k + " " + secs(w.per[k])))),
      h("div", { className: "mt-1 text-[10px] text-slate-400" }, "avg RULA " + fmt(w.avgRisk, 1) + " · peak " + w.maxRisk + " · at risk (≥5) " + secs(w.hiRisk))); }));
  const facePanel = () => h("div", { className: "space-y-2" },
    faces.length === 0 && h("div", { className: "text-center text-[11.5px] italic text-slate-400 py-6" }, live ? "Looking for a face… (workers looking down at the work often hide it)" : "Press ▶ on the video to analyse it live."),
    faces.map((f) => { const n = f.now, fat = f.fatigue, top = n ? n.emo : EMOTIONS.reduce((b, k) => (f.emoT[k] > f.emoT[b] ? k : b), "neutral"); return h("div", { key: f.id, className: "rounded-lg border border-slate-700 p-2" },
      h("div", { className: "flex items-center gap-2" }, h("b", { className: "text-[12px]" }, f.id),
        h("span", { className: "rounded px-1.5 text-[10.5px] font-bold text-white", style: { background: EMO_COL[top] } }, top),
        n ? h("span", { className: "text-[10.5px] " + (n.onWork ? "text-emerald-400" : "text-slate-400") }, n.closed ? "eyes closed" : n.onWork ? "● on work" : "○ looking away") : h("span", { className: "text-[10.5px] text-slate-500" }, "not in view"),
        h("span", { className: "ml-auto rounded px-1.5 py-0.5 text-[10px] font-bold " + (fat.level === "alert" ? "bg-emerald-600 text-white" : fat.level === "watch" ? "bg-amber-400 text-black" : "bg-red-600 text-white") }, "fatigue " + Math.round(fat.idx) + " · " + fat.level)),
      n && h("div", { className: "mt-1.5 space-y-0.5" }, EMOTIONS.map((k) => h("div", { key: k, className: "flex items-center gap-1.5 text-[10.5px]" }, h("span", { className: "w-14 text-slate-400" }, k), h("div", { className: "flex-1 h-1.5 rounded bg-slate-800" }, h("div", { className: "h-full rounded", style: { width: Math.round(n.p[k] * 100) + "%", background: EMO_COL[k] } })), h("span", { className: "w-8 text-right font-mono" }, Math.round(n.p[k] * 100) + "%")))),
      h("div", { className: "mt-1.5 grid grid-cols-4 gap-1 text-center text-[9.5px] text-slate-400" }, [["On work", f.onT + f.awayT ? Math.round((f.onT / (f.onT + f.awayT)) * 100) + "%" : "—"], ["PERCLOS", Math.round(fat.perclos * 100) + "%"], ["Blinks/min", fat.blinkRate ? fmt(fat.blinkRate, 0) : "—"], ["Yawns", f.yawns]].map(([l, v]) => h("div", { key: l, className: "rounded bg-slate-900 py-0.5" }, l, h("div", { className: "font-mono font-bold text-[12px] text-orange-300" }, v)))),
      n && h("div", { className: "mt-1 text-[10px] text-slate-500 font-mono" }, "head yaw " + Math.round(n.yaw) + "° · pitch " + Math.round(n.pitch) + "° · eyes " + Math.round(n.blink * 100) + "% closed")); }),
    D && D.kind === "face" && h("div", { className: "text-[10.5px] text-slate-500" }, "Face not visible: " + secs(D.noFace || 0)));

  return h(Shell, { km: kind === "standing" ? "ការវិភាគឥរិយាបថ AI" : "ការវិភាគអារម្មណ៍ AI", title, wide: true },
    toastNode,
    h(Heading, { chip: "Yai Vision Core", chipTone: "orange", title,
      sub: kind === "standing" ? "Live posture of every worker in view — standing, sitting, bending, reaching, walking — with time in each posture and a RULA-style ergonomic risk score, measured by MediaPipe Pose on this screen."
        : "Live feeling, attention and fatigue from the face — emotion from 52 facial muscle signals, eyes on the work or away, eye closure and yawns — measured by MediaPipe Face Landmarker on this screen." }),
    h("div", { className: "grid gap-3 grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_330px]" },
      // LEFT — library
      h("div", { className: "rounded-xl border border-gray-200 bg-white p-3 self-start min-w-0 overflow-hidden" },
        h("input", { ref: fileRef, type: "file", accept: "video/*", className: "hidden", onChange: onFile }),
        h("div", { className: "flex items-center justify-between mb-2" }, h("div", { className: "text-[12px] font-bold text-gray-800 flex items-center gap-1.5" }, h(Video, { size: 14, className: "text-orange-500" }), "VIDEO LIBRARY"), h(Btn, { tone: "orange", small: true, onClick: () => fileRef.current && fileRef.current.click() }, "+ Add")),
        h("div", { className: "rounded-lg border border-gray-200 p-2 text-[11px] space-y-1 mb-2" },
          h("div", { className: "flex justify-between font-semibold" }, "Video Storage", h("span", { className: "text-emerald-600" }, "● Local engine")),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", null, "📹 " + (clips.length + uploads.length) + " videos"), h("span", { className: "font-semibold text-gray-700" }, fmt(totalMb, 1) + " MB")),
          h("div", { className: "flex justify-between text-gray-500" }, h("span", { className: "text-emerald-600" }, "✓ " + clips.filter((c) => done[c.id]).length + " analysed"), h("span", { className: "text-orange-600" }, "● " + clips.filter((c) => !done[c.id]).length + " to do"))),
        h("div", { className: "flex flex-wrap gap-1 mb-2" }, h(Btn, { small: true, tone: "orange", onClick: () => fileRef.current && fileRef.current.click() }, "⬆ Upload video"), h(Btn, { small: true, onClick: openCamera }, "📷 Live camera")),
        h("div", { className: "relative mb-2" }, h(Search, { size: 13, className: "absolute left-2 top-2 text-gray-400" }), h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search video…", className: "pl-7 text-[12px]" })),
        h("div", { className: "space-y-2 max-h-[560px] overflow-y-auto overflow-x-hidden pr-1" },
          lib.map((v) => h("div", { key: v.id, className: "rounded-lg border p-2 " + (sel && sel.id === v.id ? "border-orange-300 bg-orange-50/50" : "border-gray-100") },
            h("div", { className: "flex gap-2 min-w-0" },
              v.poster ? h("img", { src: v.poster, alt: v.id, className: "w-20 h-12 object-cover rounded shrink-0 bg-slate-200" }) : h("div", { className: "w-20 h-12 rounded shrink-0 bg-slate-200 flex items-center justify-center" }, h(Video, { size: 16, className: "text-slate-400" })),
              h("div", { className: "min-w-0" },
                h("div", { className: "text-[12px] font-bold text-gray-800 truncate" }, v.kind === "clip" ? v.id + " · " + v.title : v.file),
                h("div", { className: "text-[10.5px] text-gray-500 truncate" }, (v.dur ? mm(v.dur) + " · " : "") + (v.mb ? fmt(v.mb, 1) + " MB" : "") + (v.by ? " · " + v.by : "")),
                h("div", { className: "mt-0.5" }, pill(v)))),
            h("div", { className: "mt-1.5 flex flex-wrap gap-1" },
              h(Btn, { small: true, onClick: () => open(v, false) }, "Preview"),
              h(Btn, { small: true, tone: "orange", onClick: () => open(v, true) }, done[v.id] ? "⚡ Re-analyse" : "⚡ Analyze Mode")))))),
      // CENTER
      h("div", { className: "space-y-3 min-w-0" },
        h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 overflow-hidden text-slate-200" },
          h("div", { className: "flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-800" },
            h("div", { className: "mr-auto min-w-0" }, h("div", { className: "font-bold text-[13px] truncate" }, h("span", { className: "text-orange-500" }, "● "), sel ? (sel.kind === "clip" ? sel.id + " · " + sel.title : sel.file) : "Select a video"),
              h("div", { className: "text-[10.5px] text-slate-400" }, live ? "Live AI · " + D.fps + " fps · " + (D.backend || "") : D && D.saved ? "Saved study — press ▶ to analyse live" : "Ready")),
            kind === "feeling" && h("select", { value: mode, onChange: (e) => switchMode(e.target.value), className: "rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-[11px]" }, h("option", { value: "face" }, "Feeling / Emotion"), h("option", { value: "pose" }, "Pose / Falling")),
            dkBtn("📷 Live camera", src && src.kind === "camera", openCamera), dkBtn("Upload video", false, () => fileRef.current && fileRef.current.click()), dkBtn("Mirror", mirror, () => setMirror(!mirror)),
            h("span", { className: "flex gap-1" }, [0.5, 1, 1.5].map((s) => h("button", { key: s, onClick: () => setSpeed(s), className: "rounded px-1.5 py-0.5 text-[11px] " + (speed === s ? "bg-orange-500 text-white" : "bg-slate-800 text-slate-300") }, s + "x")))),
          src ? h(Suspense, { fallback: h("div", { className: "aspect-video bg-black flex items-center justify-center text-slate-400 text-[12px]" }, "Loading the AI stage…") },
            h(BodyStage, { key: src.sk + src.url, kind: src.sk, src, mirror, speed, seekRef, onLive, onPassDone }))
            : h("div", { className: "aspect-video bg-black" })),
        sk === "pose" ? h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200" },
          h("div", { className: "flex flex-wrap items-center gap-2 mb-2" }, h("b", { className: "text-[13px]" }, "● POSTURE TIMELINE"), live && h("span", { className: "rounded bg-emerald-500/20 text-emerald-300 text-[10px] px-1" }, "● LIVE"),
            h("span", { className: "ml-auto flex flex-wrap gap-2 text-[10px] text-slate-400" }, POSTURES.map((k) => h("span", { key: k }, h("span", { style: { color: POSTURE_COL[k] } }, "■ "), k)))),
          workers.length ? h(PostureTimeline, { workers, len, t: tNow, onSeek: seek }) : h("div", { className: "text-[11px] text-slate-500" }, "Each worker's posture, second by second, appears here as the video is analysed. Click a block to watch it."),
          h("div", { className: "mt-1 flex justify-between text-[10px] text-slate-500 font-mono" }, h("span", null, "0:00"), h("span", { className: "text-orange-300" }, "● " + mm(tNow)), h("span", null, mm(len))))
          : h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200" },
            h("div", { className: "flex flex-wrap items-center gap-2 mb-2" }, h("b", { className: "text-[13px]" }, "● FEELING & ATTENTION TREND"), live && h("span", { className: "rounded bg-emerald-500/20 text-emerald-300 text-[10px] px-1" }, "● LIVE"), h("span", { className: "ml-auto text-[10px] text-slate-400" }, "per second · click to watch")),
            D && D.bins && D.bins.length ? h(EmotionTrend, { bins: D.bins, len, t: tNow, onSeek: seek }) : h("div", { className: "text-[11px] text-slate-500" }, "Emotion shares, attention and eye closure, second by second, appear here as the video is analysed."))),
      // RIGHT — live intelligence
      h("div", { className: "rounded-xl bg-[#0b0f17] border border-slate-800 p-3 text-slate-200 space-y-3 self-start min-w-0 lg:col-span-2 xl:col-span-1" },
        h("div", { className: "flex items-center justify-between text-[11.5px] font-bold" }, h("span", null, "● LIVE INTELLIGENCE"), h("span", { className: "rounded border border-orange-700 px-1.5 text-orange-300 font-mono text-[10px]" }, sk === "pose" ? (kind === "standing" ? "Posture · RULA" : "Pose / Falling") : "Feeling · Attention · Fatigue")),
        sk === "pose" ? posePanel() : facePanel(),
        h("div", null, h("div", { className: "text-[10px] font-bold text-slate-400 mb-1" }, "ALERTS"),
          alerts.length ? h("div", { className: "space-y-1 max-h-40 overflow-y-auto" }, alerts.slice().reverse().map((a, i) => h("button", { key: i, onClick: () => seek(Math.max(0, a.t - 2)), className: "w-full text-left rounded border px-2 py-1 text-[10.5px] " + (a.lvl === "now" ? "border-red-700 bg-red-900/30 text-red-200" : a.lvl === "soon" ? "border-orange-700 bg-orange-900/20 text-orange-200" : "border-amber-700 bg-amber-900/10 text-amber-200") }, h("span", { className: "font-mono" }, mm(a.t)), " · " + a.who + " · " + a.text)))
            : h("div", { className: "text-[10.5px] text-slate-500" }, sk === "pose" ? "None. Alerts fire for bending longer than " + BEND_ALERT_S + " s, RULA ≥ 5 held longer than " + RISK_ALERT_S + " s, or a possible fall." : "None. Alerts fire for eyes closed longer than 0.5 s and yawns.")))),
    sk === "pose"
      ? h(Card, { title: "Station activity", sub: "Per worker, from this video — time in each posture and ergonomic risk.", className: "mt-3" },
        h(Table, { dense: true, rows: workers.map((w) => ({ ...w, key: w.id })), empty: "Analyse a video to fill this table.", cols: [
          { key: "id", label: "Worker" },
          { key: "now", label: "Now", render: (r) => (r.now ? h(Chip, { tone: r.now.k === "lying" ? "red" : r.now.k === "bending" ? "amber" : "green" }, r.now.k) : "—") },
          { key: "sit", label: "Sitting", right: true, render: (r) => secs(r.per.sitting) }, { key: "stand", label: "Standing", right: true, render: (r) => secs(r.per.standing + r.per.walking) },
          { key: "bend", label: "Bending", right: true, render: (r) => secs(r.per.bending) }, { key: "reach", label: "Reaching", right: true, render: (r) => secs(r.per.reaching) },
          { key: "ratio", label: "Sit : stand", right: true, render: (r) => { const s = r.per.sitting, st2 = r.per.standing + r.per.walking + r.per.bending + r.per.reaching; return s + st2 ? Math.round((s / (s + st2)) * 100) + " : " + Math.round((st2 / (s + st2)) * 100) : "—"; } },
          { key: "risk", label: "Ergonomics", render: (r) => { const b = RISK_BAND(Math.round(r.avgRisk)); return h("span", { className: "font-semibold", style: { color: b.col } }, "RULA " + fmt(r.avgRisk, 1) + " · " + b.label); } },
          { key: "peak", label: "Peak", right: true, render: (r) => r.maxRisk }, { key: "hi", label: "At risk", right: true, render: (r) => secs(r.hiRisk) },
        ] }))
      : h(Card, { title: "Feeling summary", sub: "Per face, from this video.", className: "mt-3" },
        h(Table, { dense: true, rows: faces.map((f) => ({ ...f, key: f.id })), empty: "Analyse a video to fill this table.", cols: [
          { key: "id", label: "Face" }, { key: "seen", label: "Seen", right: true, render: (r) => secs(r.seen) },
          ...EMOTIONS.map((k) => ({ key: k, label: k[0].toUpperCase() + k.slice(1), right: true, render: (r) => (r.seen ? Math.round((r.emoT[k] / r.seen) * 100) + "%" : "—") })),
          { key: "on", label: "On work", right: true, render: (r) => (r.onT + r.awayT ? Math.round((r.onT / (r.onT + r.awayT)) * 100) + "%" : "—") },
          { key: "fat", label: "Fatigue", render: (r) => r.fatigue.level + " (" + Math.round(r.fatigue.idx) + ")" },
        ] })),
    h(IEValue, { kind, workers, faces }),
    h(StillPhoto, { kind }),
    h("p", { className: "mt-3 text-[11px] text-gray-500" }, "Training demo — real factory clips, shown with the workers' consent (ID badges and logo blurred, sound removed). Their AI results were measured on the original footage on our own computer and replay over the video; your own upload or the live camera is analysed live in your browser, and nothing is uploaded. ",
      kind === "feeling" ? "Emotion and fatigue are machine estimates from facial muscle movement, not facts about a person — in a factory, face analysis needs the workers' informed consent and is for welfare, not discipline." : "RULA-style scores are a screening aid from 2-D video, not a full ergonomic assessment."),
    h("div", { className: "h-24" }));
};

// one-shot analysis of a still photo, with the same engines (Pose for posture / fall, Face for feeling)
const StillPhoto = ({ kind }) => {
  const [tab, setTab] = useState(kind === "standing" ? "pose" : "face");
  const [img, setImg] = useState(null);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState("");
  const imgRef = useRef(null);
  const run = async () => {
    setBusy("Loading engine…"); setRes(null);
    try {
      const { loadBody, detectPose, detectFace } = await import("./bodyEngine");
      const eng = await loadBody(tab, (p, txt) => setBusy(txt));
      const ts = performance.now() + 1e6;
      if (tab === "pose") { const people = detectPose(eng, imgRef.current, ts); setRes({ tab, people: people.map((lm, i) => ({ id: "P" + (i + 1), r: readPose(lm, null, 0) })) }); }
      else { const fs2 = detectFace(eng, imgRef.current, ts); setRes({ tab, faces: fs2.map((x, i) => ({ id: "F" + (i + 1), e: readEmotion(x.bs), x })) }); }
      setBusy("");
    } catch (e) { setBusy("⚠ " + (e.message || e)); }
  };
  return h(Card, { title: "Still photo analysis", className: "mt-3" },
    h("div", { className: "flex gap-1 mb-3" }, [["pose", "Pose / Posture"], ["face", "Feeling / Emotion"]].map(([k, l]) => h("button", { key: k, onClick: () => { setTab(k); setRes(null); }, className: "rounded-md px-3 py-1.5 text-[12px] font-semibold " + (tab === k ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-700") }, l))),
    h("div", { className: "grid gap-3 md:grid-cols-2 rounded-lg border border-gray-200 p-3" },
      h("div", { className: "space-y-2 text-[13px]" },
        h("div", null, tab === "pose" ? "One-shot posture, fall and RULA-style check from a still photo." : "One-shot emotion, attention and eye state from a face photo."),
        h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", className: "block w-full text-[12px]", onChange: (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; setRes(null); setImg(URL.createObjectURL(f)); } }),
        h("div", { className: "text-[10.5px] text-gray-500" }, "JPEG, PNG or WebP. Stays in your browser — nothing is uploaded."),
        h(Btn, { tone: "orange", disabled: !img || !!busy && !busy.startsWith("⚠"), onClick: run }, tab === "pose" ? "Analyze Pose" : "Analyze Emotion"),
        busy && h("div", { className: "text-[11px] text-gray-500" }, busy)),
      h("div", { className: "rounded-lg border border-gray-200 bg-gray-50 min-h-[180px] flex flex-col items-center justify-center p-2 text-center" },
        img ? h("img", { ref: imgRef, src: img, alt: "", className: "max-h-56 rounded" }) : h(ImageIcon, { size: 28, className: "text-gray-300" }),
        res && h("div", { className: "mt-2 text-[12px] text-left w-full" },
          res.tab === "pose" ? (res.people.length ? res.people.map((p) => h("div", { key: p.id, className: "flex justify-between border-t border-gray-200 py-0.5" }, h("span", null, p.id + " · " + p.r.k + (p.r.k === "lying" ? " (possible fall)" : "")), h("b", { style: { color: RISK_BAND(p.r.rula).col } }, "RULA " + p.r.rula + " · " + RISK_BAND(p.r.rula).label))) : h("div", null, "No person found."))
            : (res.faces.length ? res.faces.map((f) => { const top = EMOTIONS.reduce((b, k) => (f.e.p[k] > f.e.p[b] ? k : b), "neutral"); return h("div", { key: f.id, className: "flex justify-between border-t border-gray-200 py-0.5" }, h("span", null, f.id + " · " + top + " " + Math.round(f.e.p[top] * 100) + "%"), h("b", null, (f.e.look > 0.3 || f.x.pitch > 15 ? "on work" : "looking up / away") + " · eyes " + Math.round(f.e.blink * 100) + "% closed")); }) : h("div", null, "No face found."))),
        !img && h("div", null, h("b", { className: "text-[12.5px] text-gray-700" }, "Photo preview & inspection results"), h("div", { className: "text-[11px] text-gray-500" }, "Pick an image to preview and run the AI here")))));
};
export const AiStanding = () => h(SceneModule, { kind: "standing" });
export const AiFeeling = () => h(SceneModule, { kind: "feeling" });
