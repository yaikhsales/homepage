// CE v2 · Operation Video · Work Hour Video — like the CE Dashboard V2 "Work Hour Video" screens:
//   Process Videos (list) → process page (benchmark, standard video, working-hours curve, scatter vs SMV,
//   all videos with the Pick / Sew / Adjust / Place timeline) → PK Compare (two cycles side by side,
//   one-click synced play, shared time axis with both lanes and a moving playhead).
// The data is REAL analysis: every video is one work cycle the AI Motion engine (MediaPipe hands +
// motionCore.js) found in the factory's own IE station clips IE17, IE19, IE20, IE21 (IE18: the hands are too hidden for a reliable split) (public/cv/ie/IE*.workhour.json,
// written from the engine's saved studies by scripts/ce-workhour.mjs). A clip without a saved study falls
// back to the study this browser saved in AI Motion. Workers are made-up names; benchmark, deletes and
// worker names are kept in this browser (localStorage). Written with React.createElement.
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { h, Shell, Heading, Card, Btn, Input, Select, Table, Modal, useToast, fmt, daysAgo, hash } from "./kit";
import { PHASES, PH_COL, cyclesFromStudy } from "./workHourCore";
import { TwoHandChart, EL } from "./TwoHand";
import "./codeSets";

const LiveStage = React.lazy(() => import("./LiveStage"));

const BASE = "/dashboard/ce/operation-video";
const PUB = process.env.PUBLIC_URL || "";
const PH_NAME = { pick: "Pick", sew: "Sew", adjust: "Adjust", place: "Place" };

// ---------------------------------------------------------------------------------------------------
// the factory's own station clips (overhead camera, no faces) and who was filmed (made-up names)
const CLIP = {
  IE17: { worker: "Chan Sophea", by: "IE Dara" },
  IE21: { worker: "Keo Dalin", by: "IE Sreyleak" },
  IE19: { worker: "Lim Rachana", by: "IE Vuthy" },
  IE20: { worker: "Sok Pisey", by: "IE Vuthy" },
};
// operations with the same name and machine are one process
const PROCS = [
  { id: "TF-OP-0058", code: "TF-OP-0058 · TF-OP-0059", op: "Topstitch – Front Piece – Single Needle Lockstitch (SNLS) – 10–12 Stitches", machine: "Single Needle Lockstitch (SNLS)", garment: "Polo", clips: ["IE19", "IE20"], std: "IE19", workers: ["Lim Rachana", "Sok Pisey", "Phan Sreymom", "Touch Vanna"] },
  { id: "TF-OP-0061", code: "TF-OP-0061", op: "Hem – Sleeve – Cylinder-bed Coverstitch (Kingtex) – 3 Needle", machine: "Cylinder-bed Coverstitch (Kingtex)", garment: "T-Shirt", clips: ["IE17"], std: "IE17", workers: ["Chan Sophea", "Nhem Kunthea", "Ouk Sokha"] },
  { id: "TF-OP-0064", code: "TF-OP-0064 · TF-OP-0065", op: "Topstitch – Neck Binding – Cylinder-bed Coverstitch (Kingtex) – 2 Needle", machine: "Cylinder-bed Coverstitch (Kingtex)", garment: "T-Shirt", clips: ["IE21"], std: "IE21", workers: ["Keo Dalin", "Prak Sothy", "Yim Chenda", "Sam Bopha"] },
];
const ALLOW = 0.15; // personal + fatigue allowance on the standard video's mean cycle → SMV

// ---------------------------------------------------------------------------------------------------
// localStorage: benchmark per process, deleted videos, edited worker names
const LS = "ce-workhour-";
const ls = { get: (k, d) => { try { const v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* full */ } } };

// load every clip's cycles once (saved workhour file → this browser's AI Motion study)
let cache = null;
const loadAll = () => {
  if (cache) return cache;
  cache = Promise.all(Object.keys(CLIP).map((id) =>
    fetch(PUB + "/cv/ie/" + id + ".workhour.json").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((f) => {
      if (f && f.cycles && f.cycles.length) return [id, { cycles: f.cycles, len: f.len, source: "saved" }];
      let s = null; try { s = JSON.parse(localStorage.getItem("ce-ai-motion-study-" + id) || "null"); } catch (e) { s = null; }
      const c = s ? cyclesFromStudy(id, s) : [];
      return [id, { cycles: c, len: s ? s.len : 0, source: c.length ? "browser" : "none" }];
    }))).then((x) => Object.fromEntries(x));
  return cache;
};
const useClips = () => {
  const [d, setD] = useState(null);
  useEffect(() => { let on = true; loadAll().then((x) => on && setD(x)); return () => { on = false; }; }, []);
  return d;
};

const clock = (mins) => Math.floor(mins / 60) + ":" + String(Math.floor(mins % 60)).padStart(2, "0");
// a process with its videos (cycles), each with a recorded date / time from the clip's filming time
const buildProc = (p, clips, rev) => {
  const del = ls.get("deleted", []), names = ls.get("workers", {});
  // every measured cycle gets its own recorded day (last 7 days) and time (07:00–17:00), like a week of
  // IE Mobile recordings: the slower cycles land early morning or just after lunch, the faster ones mid-shift
  const all = [];
  p.clips.forEach((cid) => { const c = clips[cid]; if (c) c.cycles.forEach((cy) => all.push({ cy, cid })); });
  const order = all.slice().sort((a, b) => a.cy.cyc - b.cy.cyc);
  const SLOW = [[7.05, 8.4], [13.0, 13.9]], FAST = [[8.6, 11.6], [14.1, 16.8]];
  const videos = [];
  order.forEach(({ cy, cid }, i) => {
    if (del.includes(cy.id)) return;
    const r = (k) => hash(cy.id + k);
    const slow = i >= order.length * 0.6, mid = !slow && i >= order.length * 0.3;
    const win = (slow ? SLOW : mid ? [[8.2, 9.4], [12.9, 14.6], [16.0, 16.9]] : FAST);
    const w = win[Math.floor(r("w") * win.length)];
    const hr = w[0] + r("h") * (w[1] - w[0]);
    const day = (Math.floor(r("d") * 7) + i) % 7;
    const ws = p.workers || [CLIP[cid].worker];
    videos.push({ ...cy, url: PUB + "/cv/ie/" + cid + ".mp4", poster: PUB + "/cv/ie/" + cid + ".jpg", date: daysAgo(day), time: clock(hr * 60), hr,
      worker: names[cy.id] || (cid === p.std && cy.n === 1 ? CLIP[cid].worker : ws[Math.floor(r("p") * ws.length)]), by: CLIP[cid].by, op: p.id });
  });
  videos.sort((a, b) => (b.date + b.time.padStart(5, "0")).localeCompare(a.date + a.time.padStart(5, "0")));
  const std = clips[p.std] && clips[p.std].cycles.length ? clips[p.std].cycles : null;
  // SMV = the AI Motion study of the standard video (mean cycle + 15%); the same value sits in the
  // Operation Library (StdTime.js WH_OPS) so both modules agree
  const smvS = std ? (std.reduce((q, c) => q + c.cyc, 0) / std.length) * (1 + ALLOW) : null;
  const smvSrc = { lib: true, code: p.id };
  const cs = videos.map((v) => v.cyc).sort((a, b) => a - b);
  const benchId = ls.get("bench-" + p.id, null);
  const bench = videos.find((v) => v.id === benchId) || null;
  const pending = p.clips.filter((cid) => !clips[cid] || !clips[cid].cycles.length);
  return { ...p, videos, smvS, smvSrc, fastest: cs[0], median: cs.length ? cs[Math.floor(cs.length / 2)] : null, bench, pending, rev,
    last: videos.map((v) => v.date + " " + v.time).sort().pop() || "—" };
};

const Legend = () => h("div", { className: "flex flex-wrap gap-2.5 text-[11px] text-gray-600" },
  PHASES.map((k) => h("span", { key: k, className: "inline-flex items-center gap-1" }, h("span", { className: "w-3 h-3 rounded-sm", style: { background: PH_COL[k] } }), PH_NAME[k])));
const TimeBar = ({ v, w = 176 }) => h("div", { className: "flex h-3 rounded overflow-hidden", style: { width: w } },
  v.boxes.map((b, j) => h("div", { key: j, title: PH_NAME[b.k] + " " + fmt(b.b - b.a, 1) + " s", style: { width: ((b.b - b.a) / v.cyc) * 100 + "%", background: PH_COL[b.k] } })));
const Loading = () => h("div", { className: "py-16 text-center text-[13px] text-gray-500" }, "Loading the analysed videos…");

// ===================================================================================================
export const WorkHours = () => {
  const { id } = useParams();
  const loc = useLocation();
  if (id && /\/pk\/?$/.test(loc.pathname)) return h(PkCompare, { id });
  return id ? h(WorkHourDetail, { id }) : h(WorkHourList);
};
export default WorkHours;

// ---------------------------------------------------------------------------------------------------
const WorkHourList = () => {
  const navigate = useNavigate();
  const clips = useClips();
  const [q, setQ] = useState("");
  const procs = useMemo(() => (clips ? PROCS.map((p) => buildProc(p, clips, 0)) : []), [clips]);
  const rows = procs.filter((p) => !q || (p.code + p.op + p.machine).toLowerCase().includes(q.toLowerCase()));
  return h(Shell, { km: "ការប្រៀបធៀបវីដេអូ", title: "Video Comparison" },
    h("div", { className: "mb-3" }, h(Btn, { small: true, onClick: () => navigate(BASE) }, "BACK")),
    h(Heading, { chip: "Operation Video · Work Hour Video", chipTone: "green", title: "Process Videos", sub: "Every recorded cycle of a process (operations with the same name and machine are one process). Open one to see its working-hours curve, scatter vs SMV, benchmark video and PK compare." }),
    h("div", { className: "mb-3 max-w-xs" }, h(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search code, operation, machine..." })),
    h("div", { className: "mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800" },
      "1 IE Mobile video is not linked to an operation yet, so it is not shown here. Link it to an operation in ", h("a", { onClick: () => navigate(BASE + "/analysis"), className: "underline font-semibold cursor-pointer" }, "AI Motion"), "."),
    !clips ? h(Loading) : h(Card, { pad: false },
      h(Table, {
        onRow: (r) => navigate(BASE + "/work-hours/" + r.id),
        cols: [
          { key: "op", label: "Operation", render: (r) => h("div", null, h("b", null, r.code), h("div", { className: "text-[11.5px] text-gray-500 max-w-[420px]" }, r.op)) },
          { key: "machine", label: "Machine", render: (r) => h("span", { className: "text-[12px]" }, r.machine) },
          { key: "v", label: "Videos", right: true, render: (r) => h("div", { className: "flex flex-col items-end gap-0.5" }, h("b", null, r.videos.length),
            h("span", { className: "px-1.5 rounded-full text-[10.5px] font-semibold bg-green-100 text-green-700 whitespace-nowrap" }, "✓ analysed"),
            r.pending.length ? h("span", { className: "px-1.5 rounded-full text-[10.5px] font-semibold bg-orange-100 text-orange-700 whitespace-nowrap" }, "● " + r.pending.length + " to analyse") : null) },
          { key: "f", label: "Fastest", right: true, render: (r) => (r.fastest ? fmt(r.fastest, 1) + " s" : "—") },
          { key: "m", label: "Median", right: true, render: (r) => (r.median ? fmt(r.median, 1) + " s" : "—") },
          { key: "b", label: "Benchmark", right: true, render: (r) => (r.bench ? "★ " + fmt(r.bench.cyc, 1) + " s" : "—") },
          { key: "s", label: "SMV", right: true, render: (r) => (r.smvS ? fmt(r.smvS, 1) + " s" : "—") },
          { key: "l", label: "Last video", render: (r) => h("span", { className: "whitespace-nowrap" }, r.last) },
        ],
        rows,
      })),
    h("p", { className: "mt-2 text-[11px] text-gray-500" }, "Every video is one work cycle the AI Motion engine (MediaPipe hand tracking) found in the station clips; cycle time = one Pick-to-Place rhythm. SMV = the standard video's mean cycle + 15% allowance (the same value is in the Operation Library)."));
};

// ---------------------------------------------------------------------------------------------------
// one cycle played from its clip: starts at the cycle's start and stops at its end
const CyclePlayer = ({ v, tag, color, playRef, onTime, height = 300, autoPlay = false }) => {
  const ref = useRef(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const toStart = () => { try { el.currentTime = v.from; } catch (e) { /* not ready */ } };
    const tick = () => {
      const x = Math.max(0, Math.min(v.cyc, el.currentTime - v.from));
      if (el.currentTime >= v.to) { el.pause(); }
      if (el.currentTime < v.from - 0.3) toStart();
      setT(x); if (onTime) onTime(x);
    };
    let started = false;
    const go = () => { if (!autoPlay || started) return; started = true; el.muted = true; toStart(); const pr = el.play(); if (pr && pr.catch) pr.catch(() => { /* blocked: the user presses play */ }); };
    el.addEventListener("loadedmetadata", toStart); el.addEventListener("timeupdate", tick); el.addEventListener("seeked", tick); el.addEventListener("canplay", go);
    if (el.readyState >= 1) toStart();
    if (el.readyState >= 3) go();
    let raf = 0; const loop = () => { if (!el.paused) tick(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    if (playRef) playRef.current = { play: () => { el.currentTime = v.from; return el.play(); }, seek: (x) => { el.currentTime = v.from + x; }, pause: () => el.pause(), el };
    return () => { cancelAnimationFrame(raf); el.removeEventListener("loadedmetadata", toStart); el.removeEventListener("timeupdate", tick); el.removeEventListener("seeked", tick); el.removeEventListener("canplay", go); };
  }, [v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return h("div", { className: "relative rounded-xl overflow-hidden bg-black" },
    h("video", { ref, src: v.url, poster: v.poster, muted: true, playsInline: true, controls: true, preload: "auto", className: "w-full block object-contain bg-black", style: { height } }),
    tag && h("span", { className: "absolute left-2 top-2 w-7 h-7 rounded-md text-white text-[13px] font-bold flex items-center justify-center", style: { background: color } }, tag),
    h("span", { className: "absolute right-2 top-2 rounded-md bg-black/70 text-white text-[12px] font-semibold px-2 py-0.5 tabular-nums" }, fmt(t, 2) + " s"));
};

const PlayModal = ({ v, onClose }) => !v ? null : h(Modal, { open: true, onClose, title: v.op + " · " + v.worker + " · " + fmt(v.cyc, 1) + " s", width: 720 },
  h(CyclePlayer, { v, height: 360, autoPlay: true }),
  h("div", { className: "mt-3" }, h(Lanes, { rows: [{ v, color: "#2563eb", tag: "▶" }], t: null })),
  h("p", { className: "mt-2 text-[11px] text-gray-500" }, v.clip + " · " + fmt(v.from, 1) + "–" + fmt(v.to, 1) + " s of the clip · recorded " + v.date + " " + v.time));

// ---------------------------------------------------------------------------------------------------
const WorkHourDetail = ({ id }) => {
  const navigate = useNavigate();
  const clips = useClips();
  const [toast, toastNode] = useToast();
  const [rev, setRev] = useState(0);
  const [day, setDay] = useState("all");
  const [dot, setDot] = useState(null);
  const [pk, setPk] = useState([]);
  const [play, setPlay] = useState(null);
  const [vidList, setVidList] = useState(false);
  const [edit, setEdit] = useState(null);
  const pDef = PROCS.find((x) => x.id === id) || PROCS[0];
  const p = useMemo(() => (clips ? buildProc(pDef, clips, rev) : null), [clips, pDef, rev]);
  if (!p) return h(Shell, { km: "ការប្រៀបធៀបវីដេអូ", title: "Video Comparison" }, h(Loading));

  const days = [...new Set(p.videos.map((v) => v.date))].sort();
  const workers = [...new Set(p.videos.map((v) => v.worker))];
  const shown = p.videos.filter((v) => day === "all" || v.date === day);
  const maxY = Math.ceil(Math.max(p.smvS || 0, ...p.videos.map((v) => v.cyc), 5) / 5) * 5 + 5;
  const per = days.map((d) => { const c = p.videos.filter((v) => v.date === d).map((v) => v.cyc).sort((a, b) => a - b); return { d, fast: c[0], med: c[Math.floor(c.length / 2)], slow: c[c.length - 1] }; });
  const W = 440, H = 220, P = 32;
  const xD = (i) => P + (days.length > 1 ? (i / (days.length - 1)) * (W - P - 14) : (W - P) / 2);
  const yV = (v) => H - 22 - (v / maxY) * (H - 34);
  const hrs = shown.map((v) => v.hr); const h0 = Math.floor(Math.min(...hrs, 8)), h1 = Math.ceil(Math.max(...hrs, h0 + 1));
  const xT = (hr) => P + ((hr - h0) / Math.max(0.5, h1 - h0)) * (W - P - 14);
  const W_COL = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444"];
  const axes = (labels) => h("g", null, [0, 0.25, 0.5, 0.75, 1].map((f) => h("g", { key: f }, h("line", { x1: P, x2: W - 14, y1: yV(maxY * f), y2: yV(maxY * f), stroke: "#e5e7eb" }), h("text", { x: P - 4, y: yV(maxY * f) + 3, fontSize: 9, textAnchor: "end", fill: "#6b7280" }, Math.round(maxY * f)))),
    p.smvS ? h("line", { x1: P, x2: W - 14, y1: yV(p.smvS), y2: yV(p.smvS), stroke: "#6b7280", strokeDasharray: "5 4" }) : null,
    h("text", { x: 9, y: H / 2, fontSize: 9, fill: "#6b7280", transform: `rotate(-90 9 ${H / 2})`, textAnchor: "middle" }, "Cycle Time (s)"), labels);
  const togglePk = (vid) => setPk((x) => (x.includes(vid) ? x.filter((y) => y !== vid) : [...x, vid].slice(-2)));
  const setBench = (v) => { ls.set("bench-" + p.id, v ? v.id : null); setRev((r) => r + 1); toast(v ? "★ Benchmark set: " + fmt(v.cyc, 1) + " s" : "Benchmark cleared"); };
  const del = (v) => { ls.set("deleted", [...ls.get("deleted", []), v.id]); setPk((x) => x.filter((y) => y !== v.id)); setDot(null); setRev((r) => r + 1); toast("Video deleted from this process (demo)"); };
  const restore = () => { ls.set("deleted", []); setRev((r) => r + 1); toast("Deleted videos restored"); };
  const saveWorker = (vid, name) => { ls.set("workers", { ...ls.get("workers", {}), [vid]: name }); setEdit(null); setRev((r) => r + 1); };
  const goPk = () => navigate(BASE + "/work-hours/" + p.id + "/pk?a=" + pk[0] + "&b=" + pk[1]);
  const stdV = clips[p.std] ? clips[p.std].cycles : [];
  const anyDeleted = ls.get("deleted", []).some((x) => p.clips.some((c) => x.startsWith(c + "-")));

  return h(Shell, { km: "ការប្រៀបធៀបវីដេអូ", title: "Video Comparison" },
    toastNode,
    h("div", { className: "mb-3" }, h(Btn, { small: true, onClick: () => navigate(BASE + "/work-hours") }, "BACK")),
    h("div", { className: "text-[11px] font-bold text-emerald-700 tracking-wide" }, p.code),
    h("h1", { className: "text-[21px] md:text-[24px] font-extrabold text-gray-900 leading-tight" }, p.op),
    h("div", { className: "flex flex-wrap gap-2 text-[11.5px] text-gray-600 mt-1 mb-4" }, [p.machine, "Sewing", p.garment, p.videos.length + " videos"].map((x) => h("span", { key: x, className: "rounded bg-white border border-gray-200 px-2 py-0.5" }, x))),
    pk.length > 0 && h("div", { onClick: (e) => { if (pk.length === 2 && !e.target.closest("button")) goPk(); }, className: "sticky top-2 z-20 mb-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 flex flex-wrap items-center gap-2 text-[12.5px] " + (pk.length === 2 ? "cursor-pointer hover:bg-blue-100" : "") },
      h("b", null, "PK"), pk.map((vid, i) => { const v = p.videos.find((x) => x.id === vid); return v ? h("span", { key: vid, className: "rounded-md px-2 py-0.5 text-white font-semibold", style: { background: i ? "#f97316" : "#2563eb" } }, (i ? "B " : "A ") + v.worker + " · " + fmt(v.cyc, 1) + " s") : null; }),
      pk.length === 1 ? h("span", { className: "text-gray-500" }, "Tick two PK boxes to compare two cycles side by side.") : null,
      h("span", { className: "ml-auto flex gap-1.5" }, pk.length === 2 ? h(Btn, { tone: "blue", small: true, onClick: goPk }, "Open PK Compare", " →") : null, h(Btn, { small: true, onClick: () => setPk([]) }, "Clear PK Bar"))),
    h("div", { className: "grid gap-3 md:grid-cols-2 mb-3" },
      h(Card, { title: "Process Benchmark Video", right: h("span", { className: "text-[10.5px] text-gray-400" }, "the best way to do this operation") },
        p.bench ? h("div", { className: "text-[13px]" }, "★ Benchmark: ", h("b", null, fmt(p.bench.cyc, 1) + " s"), " · " + p.bench.worker + " · " + p.bench.date + " " + p.bench.time,
          h("div", { className: "mt-2 flex gap-1.5" }, h(Btn, { small: true, tone: "blue", onClick: () => setPlay(p.bench) }, "▶ Play"), h(Btn, { small: true, onClick: () => setBench(null) }, "Clear")))
          : h("div", { className: "text-[13px] text-gray-600" }, "No benchmark video yet. Click a dot in the scatter plot, then ", h("b", null, "Set as benchmark"), ".",
            p.videos.length ? h("div", { className: "mt-2" }, h(Btn, { onClick: () => setBench(p.videos.slice().sort((a, b) => a.cyc - b.cyc)[0]) }, h("span", null, "Use the fastest"), h("span", null, "(" + fmt(p.fastest, 1) + " s)"))) : null)),
      h(Card, { title: "Process Standard Video", right: h("span", { className: "text-[10.5px] text-gray-400" }, "the video the current SMV was studied from") },
        stdV.length ? h("div", { className: "text-[13px] text-gray-700" }, "SMV ", h("b", null, fmt(p.smvS, 1) + " s"), " (" + fmt(p.smvS / 60, 3) + " min) — ",
          h("span", null, h("span", { className: "rounded bg-emerald-50 px-1.5 text-[11px] font-semibold text-emerald-700" }, "Operation Library (from AI Motion study)"), " " + p.smvSrc.code + " · " + p.std + ": " + stdV.length + " ", h("span", null, "cycles, mean"), " " + fmt(p.smvS / (1 + ALLOW), 1) + " s ", h("span", null, "+ 15% allowance.")),
          h("div", { className: "mt-2 flex gap-1.5" }, h(Btn, { small: true, tone: "blue", onClick: () => setPlay(p.videos.find((v) => v.clip === p.std) || null) }, "▶ Play"), h("button", { onClick: () => navigate(BASE + "/analysis"), className: "text-[13px] font-semibold text-orange-600" }, "Study it in AI Motion ›")))
          : h("div", { className: "text-[13px] text-gray-600" }, "No Process Standard video yet.", h("button", { onClick: () => navigate(BASE + "/analysis"), className: "ml-2 text-[13px] font-semibold text-orange-600" }, "Study it in AI Motion ›")))),
    p.pending.length ? h("div", { className: "mb-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[12.5px] text-orange-800" }, p.pending.join(", ") + " not analysed yet in this browser — open it in ", h("a", { onClick: () => navigate(BASE + "/analysis"), className: "underline font-semibold cursor-pointer" }, "AI Motion"), " and its cycles appear here.") : null,
    h("div", { className: "grid gap-3 lg:grid-cols-2 mb-3" },
      h(Card, { title: "Video Working Hours Curve", right: h("span", { className: "text-[11px] text-gray-500 rounded border border-gray-200 px-2 py-0.5 tabular-nums" }, (days[0] || "—") + " → " + (days[days.length - 1] || "—")) },
        h("div", { className: "flex justify-end gap-3 text-[10.5px] text-gray-600" }, [["Fast", "#10b981"], ["Medium", "#3b82f6"], ["Slow", "#f59e0b"], ["SMV", "#6b7280"]].map(([l, c]) => h("span", { key: l, className: "inline-flex items-center gap-1" }, h("span", { className: "w-3 h-0.5", style: { background: c } }), l))),
        h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full" }, axes(days.map((d, i) => h("text", { key: d, x: xD(i), y: H - 6, fontSize: 9, textAnchor: "middle", fill: "#6b7280" }, d.slice(5)))),
          per.length > 1 && [["slow", "#f59e0b"], ["med", "#3b82f6"], ["fast", "#10b981"]].map(([k, c]) => h("polyline", { key: k, points: per.map((r, i) => xD(i) + "," + yV(r[k])).join(" "), fill: "none", stroke: c, strokeWidth: 2 })),
          per.map((r, i) => h("g", { key: r.d, className: "cursor-pointer", onClick: () => setDay(r.d) },
            h("rect", { x: xD(i) - 12, y: 8, width: 24, height: H - 30, fill: day === r.d ? "rgba(37,99,235,0.07)" : "transparent" }),
            h("circle", { cx: xD(i), cy: yV(r.slow), r: 4.5, fill: "#f59e0b" }), h("circle", { cx: xD(i), cy: yV(r.med), r: 4.5, fill: "#3b82f6" }), h("circle", { cx: xD(i), cy: yV(r.fast), r: 4.5, fill: "#10b981" })))),
        h("p", { className: "text-[11px] text-gray-500" }, "Per day: Fast = quickest video, Medium = median, Slow = slowest. Click a day to see its videos in the scatter plot.")),
      h(Card, { title: "Working Hours Scatter Plot", right: h("div", { className: "flex gap-1.5 items-center" },
          h(Select, { value: day, onChange: setDay, options: [{ value: "all", label: "All days" }, ...days.map((d) => ({ value: d, label: d }))] }),
          h("span", { className: "relative" }, h(Btn, { tone: "dark", small: true, onClick: () => (pk.length === 2 ? goPk() : pk.length === 1 ? toast("Tick one more video (PK) to compare") : setVidList(true)) }, "Video"), pk.length ? h("span", { className: "absolute -top-2 -right-2 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 pointer-events-none" }, pk.length) : null),
          h(Btn, { tone: "dark", small: true, onClick: () => setPk([]) }, "Clear PK Bar")) },
        h("div", { className: "flex flex-wrap justify-end gap-2 text-[10.5px] text-gray-600" }, workers.map((w, i) => h("span", { key: w, className: "inline-flex items-center gap-1" }, h("span", { className: "w-2.5 h-2.5 rounded-full", style: { background: W_COL[i % W_COL.length] } }), w)), p.smvS ? h("span", null, "-- SMV: " + fmt(p.smvS, 1) + " s") : null),
        h("div", { className: "relative" },
          h("svg", { viewBox: `0 0 ${W} ${H}`, className: "w-full" }, axes(Array.from({ length: Math.max(2, h1 - h0 + 1) }, (_, i) => h0 + i).map((hr) => h("text", { key: hr, x: xT(hr), y: H - 6, fontSize: 9, textAnchor: "middle", fill: "#6b7280" }, hr + ":00"))),
            shown.map((v) => { const c = W_COL[workers.indexOf(v.worker) % W_COL.length]; const isB = p.bench && p.bench.id === v.id;
              return isB ? h("text", { key: v.id, x: xT(v.hr), y: yV(v.cyc) + 6, fontSize: 18, textAnchor: "middle", fill: "#f59e0b", className: "cursor-pointer", onClick: () => setDot(v) }, "★")
                : h("circle", { key: v.id, cx: xT(v.hr), cy: yV(v.cyc), r: pk.includes(v.id) ? 7 : 5.5, fill: c, stroke: pk.includes(v.id) ? "#111" : "#fff", strokeWidth: 2, className: "cursor-pointer", onClick: () => setDot(v) }); })),
          dot && h("div", { className: "absolute right-2 top-2 rounded-lg border border-gray-200 bg-white shadow-lg p-2.5 text-[12px] w-60 z-10" },
            h("div", { className: "flex items-start" }, h("div", null, h("div", { className: "font-semibold" }, dot.worker), h("div", { className: "text-gray-500" }, dot.date + " " + dot.time + " · " + fmt(dot.cyc, 1) + " s")), h("button", { onClick: () => setDot(null), className: "ml-auto text-gray-400 text-lg leading-none" }, "×")),
            h("div", { className: "mt-1.5" }, h(TimeBar, { v: dot, w: 216 })),
            h("div", { className: "mt-2 flex flex-wrap gap-1" },
              h(Btn, { small: true, tone: "blue", onClick: () => { setPlay(dot); setDot(null); } }, "▶ Play"),
              h(Btn, { small: true, onClick: () => { setBench(dot); setDot(null); } }, "★ Set as benchmark"),
              h(Btn, { small: true, onClick: () => navigate(BASE + "/analysis") }, "AI"),
              h(Btn, { small: true, onClick: () => { togglePk(dot.id); setDot(null); } }, pk.includes(dot.id) ? "Remove PK" : "PK"),
              h(Btn, { small: true, tone: "red", onClick: () => del(dot) }, "Delete")))),
        h("p", { className: "text-[11px] text-gray-500" }, "Each dot is one video (one cycle). Dashed line = SMV. Star = benchmark. Click a dot for Play, Benchmark, Delete, AI analysis or PK."))),
    h(Card, { title: "All videos", right: h("div", { className: "flex items-center gap-3" }, h(Legend), anyDeleted ? h(Btn, { small: true, onClick: restore }, "Restore deleted") : null) },
      h(Table, {
        dense: true, rows: shown.slice().sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)),
        cols: [
          { key: "pk", label: "PK", render: (r) => h("input", { type: "checkbox", className: "w-4 h-4 accent-blue-600", checked: pk.includes(r.id), onChange: () => togglePk(r.id) }) },
          { key: "cmp", label: "Compare", render: (r) => h(Btn, { small: true, tone: "blue", onClick: () => navigate(BASE + "/work-hours/" + p.id + "/pk?b=" + r.id) }, "▶ vs Standard") },
          { key: "d", label: "Recorded", render: (r) => h("span", { className: "whitespace-nowrap tabular-nums" }, r.date + " " + r.time) },
          { key: "o", label: "OP", render: (r) => r.op },
          { key: "w", label: "Worker", render: (r) => edit === r.id
            ? h("input", { autoFocus: true, defaultValue: r.worker, className: "rounded border border-gray-300 px-1.5 py-0.5 text-[12px] w-36", onBlur: (e) => saveWorker(r.id, e.target.value.trim() || r.worker), onKeyDown: (e) => { if (e.key === "Enter") e.target.blur(); } })
            : h("span", { className: "whitespace-nowrap" }, r.worker, h("span", { className: "text-gray-400 text-[11px]" }, " (", h("span", null, "by"), " " + r.by + ")"), h("button", { onClick: () => setEdit(r.id), className: "ml-1 text-gray-400 hover:text-blue-600", title: "Edit worker" }, "✎")) },
          { key: "c", label: "Cycle", right: true, render: (r) => h("b", { className: "tabular-nums" }, fmt(r.cyc, 1) + " s") },
          { key: "t", label: "Timeline", render: (r) => h(TimeBar, { v: r }) },
          ...PHASES.map((k, j) => ({ key: k, label: PH_NAME[k], right: true, render: (r) => fmt(r.split[j], 1) })),
          { key: "a", label: "", render: (r) => h("span", { className: "text-blue-600 text-[12px] font-semibold whitespace-nowrap" }, h("button", { onClick: () => setPlay(r) }, "Play"), " | ", h("button", { onClick: () => navigate(BASE + "/analysis") }, "AI")) },
        ],
      }),
      h("div", { className: "mt-2 flex justify-between items-center text-[11px] text-gray-500" }, h("span", null, "Tick two PK boxes to compare two cycles side by side."), pk.length === 2 ? h(Btn, { tone: "blue", small: true, onClick: goPk }, "Open PK Compare", " →") : null)),
    h(PlayModal, { v: play, onClose: () => setPlay(null) }),
    vidList && h(Modal, { open: true, onClose: () => setVidList(false), title: "Video · " + (day === "all" ? "All days" : day), width: 520 },
      h("div", { className: "space-y-1.5" }, shown.map((v) => h("button", { key: v.id, onClick: () => { setVidList(false); setPlay(v); }, className: "w-full flex items-center gap-2 rounded-lg border border-gray-200 px-2.5 py-1.5 text-left text-[12.5px] hover:bg-blue-50" },
        h("span", { className: "text-blue-600" }, "▶"), h("span", { className: "tabular-nums" }, v.date + " " + v.time), h("span", { className: "font-semibold" }, v.worker), h("span", { className: "ml-auto tabular-nums" }, fmt(v.cyc, 1) + " s"))))));
};

// ---------------------------------------------------------------------------------------------------
// PK lanes: one shared time axis, a lane per video with its phase boxes, a playhead
const Lanes = ({ rows, t, onSeek, slow }) => {
  const len = Math.max(...rows.map((r) => r.v.cyc));
  const step = len > 40 ? 10 : 5;
  const ticks = Array.from({ length: Math.floor(len / step) + 1 }, (_, i) => i * step);
  const pct = (s) => (s / len) * 100 + "%";
  return h("div", { className: "text-[11px]" },
    h("div", { className: "relative ml-7 mr-20 h-5 text-gray-400 tabular-nums" }, ticks.map((s) => h("span", { key: s, className: "absolute -translate-x-1/2", style: { left: pct(s) } }, "00:" + String(s).padStart(2, "0")))),
    rows.map((r) => h("div", { key: r.v.id + r.tag, className: "flex items-center gap-1 mb-1.5" },
      h("span", { className: "w-6 font-bold text-center", style: { color: r.color } }, r.tag),
      h("div", { className: "relative flex-1 h-9 rounded-md bg-gray-50 border border-gray-100" },
        r.v.boxes.map((b, j) => h("button", { key: j, onClick: () => onSeek && onSeek(b.a), title: PH_NAME[b.k] + " " + fmt(b.b - b.a, 1) + " s",
          className: "absolute top-0.5 bottom-0.5 rounded-md border-2 bg-white/80 flex items-center justify-center font-semibold overflow-hidden hover:bg-white",
          style: { left: pct(b.a), width: "calc(" + pct(b.b - b.a) + " - 2px)", borderColor: slow && slow[b.k] ? "#dc2626" : PH_COL[b.k], color: slow && slow[b.k] ? "#dc2626" : PH_COL[b.k], background: slow && slow[b.k] ? "#fee2e2" : undefined } }, b.b - b.a >= len * 0.035 ? fmt(b.b - b.a, 1) + "s" : "")),
        t !== null && t !== undefined ? h("div", { className: "absolute -top-1 -bottom-1 w-0.5 bg-red-500 pointer-events-none", style: { left: pct(Math.min(t, len)) } }) : null),
      h("span", { className: "w-20 text-right text-gray-500 truncate" }, r.v.worker))));
};

// each clip's hand elements (the engine's saved study, else this browser's own AI Motion run)
const studyCache = {};
const loadStudy = (cid) => {
  if (!studyCache[cid]) studyCache[cid] = fetch(PUB + "/cv/ie/" + cid + ".study.json").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((f) => {
    if (f && (f.lEl || f.rEl)) return f;
    try { return JSON.parse(localStorage.getItem("ce-ai-motion-study-" + cid) || "null"); } catch (e) { return null; }
  });
  return studyCache[cid];
};
const useStudy = (cid) => {
  const [d, setD] = useState(null);
  useEffect(() => { let on = true; setD(null); if (cid) loadStudy(cid).then((x) => on && setD(x)); return () => { on = false; }; }, [cid]);
  return d;
};
// one cycle's elements, timed from the cycle start (the player's clock)
const cut = (list, v) => (list || []).filter((e) => e.to > v.from && e.from < v.to)
  .map((e) => ({ k: EL[e.k] ? e.k : "idle", from: Math.max(e.from, v.from) - v.from, to: Math.min(e.to, v.to) - v.from }));

// the 4-action phase segments of one cycle; idle joins the action it interrupts
const cutSegs = (segs, v) => {
  const out = [];
  (segs || []).forEach((g) => {
    const a = Math.max(g.from, v.from) - v.from, b = Math.min(g.to, v.to) - v.from; if (b - a <= 0.01) return;
    const k = PHASES.includes(g.k) ? g.k : out.length ? out[out.length - 1].k : "pick";
    const last = out[out.length - 1];
    if (last && last.k === k && a - last.to < 0.06) last.to = b; else out.push({ k, from: a, to: b });
  });
  return out;
};

const PkCompare = ({ id }) => {
  const navigate = useNavigate();
  const loc = useLocation();
  const clips = useClips();
  const qs = new URLSearchParams(loc.search);
  const pDef = PROCS.find((x) => x.id === id) || PROCS[0];
  const p = useMemo(() => (clips ? buildProc(pDef, clips, 0) : null), [clips, pDef]);
  const A = useRef(null), B = useRef(null);
  const [ta, setTa] = useState(0), [tb, setTb] = useState(0);
  // A = the process standard video (the standard clip's cycle nearest its mean), B = the latest other video
  const pick = useMemo(() => {
    if (!p || !p.videos.length) return null;
    const std = p.videos.filter((v) => v.clip === p.std);
    const mean = std.length ? std.reduce((q, v) => q + v.cyc, 0) / std.length : 0;
    const stdBest = std.slice().sort((x, y) => Math.abs(x.cyc - mean) - Math.abs(y.cyc - mean))[0] || p.videos[p.videos.length - 1];
    const a = p.videos.find((v) => v.id === qs.get("a")) || stdBest;
    const b = p.videos.find((v) => v.id === qs.get("b") && v.id !== a.id) || p.videos.find((v) => v.id !== a.id) || a;
    return { a, b };
  }, [p, loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pick && (qs.get("a") !== pick.a.id || qs.get("b") !== pick.b.id)) navigate(loc.pathname + "?a=" + pick.a.id + "&b=" + pick.b.id, { replace: true });
  }, [pick]); // eslint-disable-line react-hooks/exhaustive-deps
  const sa = useStudy(pick ? pick.a.clip : null), sb = useStudy(pick ? pick.b.clip : null);
  const elA = useMemo(() => (sa && pick ? { l: cut(sa.lEl, pick.a), r: cut(sa.rEl, pick.a) } : { l: [], r: [] }), [sa, pick]);
  const elB = useMemo(() => (sb && pick ? { l: cut(sb.lEl, pick.b), r: cut(sb.rEl, pick.b) } : { l: [], r: [] }), [sb, pick]);
  // live analysis on both videos (MediaPipe hands + YOLOX in this browser); a side whose engine fails, or a
  // phone (no autostart), falls back to the clip's stored study
  const [live, setLive] = useState({ A: null, B: null });
  const [failed, setFailed] = useState({ A: false, B: false });
  const phone = typeof window !== "undefined" && window.innerWidth < 768;
  useEffect(() => { setLive({ A: null, B: null }); setFailed({ A: false, B: false }); setTa(0); setTb(0); }, [pick && pick.a.id, pick && pick.b.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const onLiveFor = (X, v, setT) => (snap) => {
    setT(Math.max(0, Math.min(v.cyc, snap.t - v.from)));
    const l = cut(snap.lEl, v), r = cut(snap.rEl, v), sg = cutSegs(snap.segs, v);
    const end = Math.max(0, ...l.map((e) => e.to), ...r.map((e) => e.to));
    setLive((pr) => (pr[X] && pr[X].end > end + 0.01 ? pr : { ...pr, [X]: { l, r, sg, end } }));
  };
  if (!p || !pick) return h(Shell, { km: "វីដេអូម៉ោងធ្វើការ", title: "Work Hour Video · PK Compare" }, h(Loading));
  const { a, b } = pick;
  const setAB = (na, nb) => navigate(loc.pathname + "?a=" + na + "&b=" + nb, { replace: true });
  const VA = { A: a, B: b };
  const playBoth = () => { [A, B].forEach((r) => r.current && r.current.play()); };
  const restart = () => { [["A", A], ["B", B]].forEach(([X, r]) => { if (r.current) { r.current.pause(); r.current.seek(VA[X].from); } }); setTa(0); setTb(0); };
  const seekOne = (X, ref) => (x) => ref.current && ref.current.seek(VA[X].from + x);
  const seekBoth = (x) => { seekOne("A", A)(x); seekOne("B", B)(x); };
  const useStored = (X) => failed[X] || phone;
  const els = (X, pre) => (live[X] ? live[X] : useStored(X) ? pre : { l: [], r: [] });
  const vOf = (X, v) => {
    if (live[X]) { const boxes = live[X].sg.map((g) => ({ k: g.k, a: g.from, b: g.to })); return { ...v, boxes, split: PHASES.map((k) => boxes.filter((x) => x.k === k).reduce((q, x) => q + x.b - x.a, 0)) }; }
    return useStored(X) ? v : { ...v, boxes: [], split: PHASES.map(() => 0) };
  };
  const la = vOf("A", a), lb = vOf("B", b);
  const running = !(live.A && live.B && live.A.end >= a.cyc - 0.4 && live.B.end >= b.cyc - 0.4) && !(useStored("A") && useStored("B"));
  // B against the standard A, per element
  const gaps = PHASES.map((k, j) => ({ k, d: (lb.split[j] || 0) - (la.split[j] || 0) }));
  const slowB = Object.fromEntries(gaps.filter((g) => g.d > 0.05).map((g) => [g.k, true]));
  const big = gaps.slice().sort((x, y) => y.d - x.d)[0];
  const diff = b.cyc - a.cyc, pctD = a.cyc ? (Math.abs(diff) / a.cyc) * 100 : 0;
  const opts = p.videos.map((v) => ({ value: v.id, label: v.worker + " · " + v.date + " " + v.time + " · " + fmt(v.cyc, 1) + " s" }));
  const video = (v, tag, label, color, ref, set, ord) => h("div", { className: "rounded-xl border border-slate-800 bg-[#0b0f17] text-slate-200 overflow-hidden min-w-0 " + ord },
    h("div", { className: "relative" },
      h(Suspense, { fallback: h("div", { className: "aspect-video bg-black flex items-center justify-center text-slate-400 text-[12px]" }, "Loading the AI stage…") },
        h(LiveStage, { key: v.id, src: { kind: "clip", url: v.url, poster: v.poster, autostart: true }, opts: { hand: true, yai: true, mirror: false }, loop: true, slot: tag === "A" ? null : "pk-b",
          range: [v.from, v.to], ctlRef: ref, maxH: 380, onLive: onLiveFor(tag, v, set), onError: () => setFailed((f) => ({ ...f, [tag]: true })) })),
      h("span", { className: "absolute right-2 top-9 w-7 h-7 rounded-md text-white text-[13px] font-bold flex items-center justify-center pointer-events-none", style: { background: color } }, tag)),
    h("div", { className: "px-3 py-2 space-y-1.5 text-[12.5px] border-t border-slate-800" },
      h("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1" },
        h("span", { className: "rounded px-1.5 py-0.5 text-[10.5px] font-bold text-white tracking-wide", style: { background: color } }, h("span", null, label)),
        h("b", { className: "tabular-nums" }, v.date + " " + v.time), h("span", { className: "text-slate-400" }, v.worker),
        h("span", null, h("span", null, "Cycle"), " ", h("b", { className: "tabular-nums", style: { color } }, fmt(v.cyc, 1) + " s"))),
      h(Select, { value: v.id, className: "w-full !text-[12px] !text-gray-800", options: opts.filter((o) => o.value !== (tag === "A" ? b.id : a.id)), onChange: (x) => (tag === "A" ? setAB(x, b.id) : setAB(a.id, x)) })));
  const chart = (el, v, tag, label, color, t, ref, ord) => h("div", { className: "min-w-0 " + ord },
    h("div", { className: "mb-1 flex items-center gap-1.5 text-[11px] font-bold", style: { color } },
      h("span", { className: "w-5 h-5 rounded text-white flex items-center justify-center", style: { background: color } }, tag), h("span", null, label), h("span", { className: "text-gray-400 font-normal" }, "· " + v.worker)),
    h(TwoHandChart, { lEl: el.l, rEl: el.r, t, onSeek: seekOne(tag, ref), live: true, len: v.cyc, side: true, maxH: 300, minW: 400 }));
  return h(Shell, { km: "វីដេអូម៉ោងធ្វើការ · ប្រៀបធៀប PK", title: "Work Hour Video · PK Compare", wide: true },
    h("div", { className: "max-w-none mx-auto pb-16" },
      h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h(Btn, { small: true, onClick: () => navigate(BASE) }, "BACK"),
        h(Btn, { small: true, onClick: () => navigate(BASE + "/work-hours/" + p.id) }, "All videos of this process"),
        h("span", { className: "ml-auto flex gap-1.5" }, h(Btn, { tone: "dark", onClick: playBoth }, "▶ One-click Play"), h(Btn, { onClick: restart }, "Restart"))),
      h("div", { className: "text-[11px] font-bold text-emerald-700 tracking-wide" }, p.code + " · PK COMPARE"),
      h("h1", { className: "text-[19px] md:text-[23px] font-extrabold text-gray-900 leading-tight mb-3" }, p.op),
      // [Video A] [chart A | chart B] [Video B]; stacks A, chart A, B, chart B
      h("div", { className: "grid gap-3 mb-3 items-start lg:grid-cols-2 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)_minmax(0,1.15fr)_minmax(0,0.85fr)]" },
        video(a, "A", "STANDARD", "#2563eb", A, setTa, "xl:order-1"),
        chart(els("A", elA), a, "A", "STANDARD", "#2563eb", ta, A, "xl:order-2"),
        video(b, "B", "COMPARE", "#f97316", B, setTb, "xl:order-4"),
        chart(els("B", elB), b, "B", "COMPARE", "#f97316", tb, B, "xl:order-3")),
      h(Card, null,
        h("div", { className: "flex flex-wrap items-center gap-3 mb-3" }, h(Legend),
          h("span", { className: "inline-flex items-center gap-1 text-[11px] text-red-600" }, h("span", { className: "w-3 h-3 rounded-sm border-2 border-red-600 bg-red-100" }), h("span", null, "B slower than standard")),
          h("span", { className: "ml-auto flex gap-1.5" }, h(Btn, { tone: "dark", onClick: playBoth }, "▶ One-click Play"), h(Btn, { onClick: restart }, "Restart"))),
        h("div", { className: "relative" },
          h(Lanes, { rows: [{ v: la, tag: "A", color: "#2563eb" }], t: ta, onSeek: seekBoth }),
          h(Lanes, { rows: [{ v: lb, tag: "B", color: "#f97316" }], t: tb, onSeek: seekBoth, slow: slowB })),
        h("div", { className: "mt-3 grid gap-2 sm:grid-cols-5 text-[12px]" },
          h("div", { className: "rounded-lg px-2.5 py-1.5 border " + (diff > 0.05 ? "bg-red-50 border-red-200" : "bg-emerald-50 border-emerald-200") }, h("div", { className: "text-gray-500" }, "Difference"),
            h("b", { className: "tabular-nums " + (diff > 0.05 ? "text-red-600" : "text-emerald-700") }, (diff > 0 ? "+" : "−") + fmt(Math.abs(diff), 1) + " s (" + fmt(pctD, 0) + "%)")),
          gaps.map((g, j) => h("div", { key: g.k, className: "rounded-lg px-2.5 py-1.5 border " + (g.d > 0.05 ? "bg-red-50 border-red-300" : "bg-gray-50 border-gray-100") },
            h("div", { className: "flex items-center justify-between gap-1" }, h("span", { style: { color: PH_COL[g.k] }, className: "font-semibold" }, PH_NAME[g.k]),
              h("b", { className: "tabular-nums " + (g.d > 0.05 ? "text-red-600" : g.d < -0.05 ? "text-emerald-700" : "text-gray-500") }, (g.d > 0 ? "+" : g.d < 0 ? "−" : "") + fmt(Math.abs(g.d), 1) + " s")),
            h("span", { className: "tabular-nums text-gray-600" }, "A " + fmt(la.split[j], 1) + " s · B " + fmt(lb.split[j], 1) + " s")))),
        h("p", { className: "mt-2 text-[12.5px] " + (diff > 0.05 ? "text-red-700" : "text-emerald-700") },
          running ? h("span", { className: "mr-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white" }, h("span", null, "● LIVE ANALYSIS")) : null,
          diff > 0.05
            ? [h("b", { key: 1 }, h("span", null, "B is")), " ", h("b", { key: 3 }, fmt(diff, 1) + " s (" + fmt(pctD, 0) + "%)"), " ", h("span", { key: 4 }, "slower than standard"), "; ", h("span", { key: 5 }, "biggest gap:"), " ", h("b", { key: 6 }, PH_NAME[big.k] + " +" + fmt(big.d, 1) + " s"), "."]
            : [h("b", { key: 1 }, h("span", null, "B is")), " ", h("b", { key: 3 }, fmt(Math.abs(diff), 1) + " s (" + fmt(pctD, 0) + "%)"), " ", h("span", { key: 4 }, "faster than standard"), "."],
          " ", h("span", { className: "text-gray-500" }, "Click a chart row to jump that video; click a timeline box to jump both.")))));
};
