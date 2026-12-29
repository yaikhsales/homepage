// YTM guided demos — shared kit (Gamini 2026-12-24): the factory stage (a Cambodian garment line drawn in SVG, with
// shaded, life-proportioned people: a sewing operator, a mechanic and a supervisor), the phone frame, the player
// controls (Start · Prev · Play/Pause · Next · Skip · Reset · Close) and the EN / ខ្មែរ / 中文 subtitles.
// Loaded only when a demo opens (React.lazy), so the normal YTM pages stay light.
import React, { useContext, useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, Play, Pause, SkipForward, RotateCcw } from "lucide-react";
import { LangCtx } from "../ytmUi";

export const CSS = `
@keyframes ytd-legA { 0%,100% { transform: rotate(18deg) } 50% { transform: rotate(-18deg) } }
@keyframes ytd-legB { 0%,100% { transform: rotate(-18deg) } 50% { transform: rotate(18deg) } }
@keyframes ytd-arm { 0%,100% { transform: rotate(-14deg) } 50% { transform: rotate(14deg) } }
@keyframes ytd-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2px) } }
@keyframes ytd-sew { 0%,100% { transform: translateY(0) } 50% { transform: translateY(5px) } }
@keyframes ytd-tool { 0%,100% { transform: rotate(-10deg) } 50% { transform: rotate(16deg) } }
@keyframes ytd-blink { 0%,49% { opacity: 1 } 50%,100% { opacity: .25 } }
@keyframes ytd-beam { 0% { transform: translateY(-9px); opacity: .2 } 50% { opacity: 1 } 100% { transform: translateY(9px); opacity: .2 } }
@keyframes ytd-drop { 0% { transform: translateY(0); opacity: 1 } 100% { transform: translateY(26px); opacity: 0 } }
@keyframes ytd-dust { 0% { transform: translate(0,0); opacity: .9 } 100% { transform: translate(18px,-26px); opacity: 0 } }
@keyframes ytd-pulse { 0%,100% { opacity: .35 } 50% { opacity: .95 } }
@keyframes ytd-in { from { transform: translateY(6px) } to { transform: none } }
@keyframes ytd-buzz { 0%,100% { transform: rotate(0) } 25% { transform: rotate(-6deg) } 75% { transform: rotate(6deg) } }
@keyframes ytd-fabric { from { transform: translateX(0) } to { transform: translateX(-24px) } }
.ytd-walk .ytd-legA { animation: ytd-legA .9s ease-in-out infinite; }
.ytd-walk .ytd-legB { animation: ytd-legB .9s ease-in-out infinite; }
.ytd-walk .ytd-armF { animation: ytd-arm .9s ease-in-out infinite reverse; }
.ytd-walk .ytd-body { animation: ytd-bob .45s ease-in-out infinite; }
.ytd-in { animation: ytd-in .35s ease-out both; }
`;

// ---------- people ----------
const LOOK = {
  operator: { skin: ["#c99470", "#a86f4b"], hair: "#1d1612", top: ["#2f9c94", "#21756f"], low: ["#2b2f3a", "#1b1e26"], shoe: "#3a2d27", cap: "#bfe1f2", female: true },
  mechanic: { skin: ["#b98463", "#8f5d40"], hair: "#151110", top: ["#2c4f7a", "#1d3657"], low: ["#5d6470", "#434852"], shoe: "#1d1d1d", female: false },
  supervisor: { skin: ["#cf9e7c", "#ad7856"], hair: "#211813", top: ["#f4f5f7", "#cdd3dc"], low: ["#2d3442", "#1d2230"], shoe: "#2a2220", female: true, lanyard: "#2469df" },
  controller: { skin: ["#c99470", "#a86f4b"], hair: "#1d1612", top: ["#e07a3f", "#b5561f"], low: ["#2b2f3a", "#1b1e26"], shoe: "#2a2220", female: true },
  storekeeper: { skin: ["#b98463", "#8f5d40"], hair: "#151110", top: ["#3f8f5b", "#2b6841"], low: ["#4a4f5c", "#343843"], shoe: "#1d1d1d", female: false },
  manager: { skin: ["#c08d6c", "#996748"], hair: "#1a1512", top: ["#eef1f6", "#c5ccd8"], low: ["#27303f", "#191f2a"], shoe: "#1d1d1d", female: false },
  buyer: { skin: ["#cf9e7c", "#ad7856"], hair: "#211813", top: ["#8a6fc0", "#67509a"], low: ["#2d3442", "#1d2230"], shoe: "#2a2220", female: true },
};
/** Shared gradients for the people and the machines (put once in the stage <defs>). */
export function Defs() {
  return <defs>
    {Object.entries(LOOK).map(([k, l]) => <React.Fragment key={k}>
      <linearGradient id={"ytd-skin-" + k} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={l.skin[1]} /><stop offset=".55" stopColor={l.skin[0]} /><stop offset="1" stopColor={l.skin[1]} /></linearGradient>
      <linearGradient id={"ytd-top-" + k} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={l.top[1]} /><stop offset=".6" stopColor={l.top[0]} /><stop offset="1" stopColor={l.top[1]} /></linearGradient>
      <linearGradient id={"ytd-low-" + k} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={l.low[1]} /><stop offset=".6" stopColor={l.low[0]} /><stop offset="1" stopColor={l.low[1]} /></linearGradient>
    </React.Fragment>)}
    <linearGradient id="ytd-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dfe5ea" /><stop offset="1" stopColor="#c4ccd4" /></linearGradient>
    <linearGradient id="ytd-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9aa4ad" /><stop offset="1" stopColor="#6f7a84" /></linearGradient>
    <linearGradient id="ytd-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9dcc5" /><stop offset="1" stopColor="#b9a684" /></linearGradient>
    <linearGradient id="ytd-mach" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f3f2" /><stop offset=".5" stopColor="#d7dbd9" /><stop offset="1" stopColor="#a9b0ad" /></linearGradient>
    <radialGradient id="ytd-glow"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <filter id="ytd-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2" /></filter>
    <filter id="ytd-far"><feGaussianBlur stdDeviation="0.8" /></filter>
  </defs>;
}

/** A person in side view, feet at (0,0), about 180 units tall, facing right (flip faces left).
 *  pose: stand | walk | sit | scan | work | bend | point | tablet */
export function Person({ kind = "operator", pose = "stand", x = 0, y = 0, s = 1, flip = false, phone = false, tool = null, style }) {
  const l = LOOK[kind]; const sk = "url(#ytd-skin-" + kind + ")", tp = "url(#ytd-top-" + kind + ")", lw = "url(#ytd-low-" + kind + ")";
  const walk = pose === "walk"; const sit = pose === "sit"; const bend = pose === "bend" || pose === "work";
  const hipY = sit ? -64 : -92;
  // arm angles (degrees forward from hanging): [upper, fore]
  const A = { stand: [[6, 8], [-6, 6]], walk: [[0, 10], [0, 10]], sit: [[48, 40], [40, 46]], scan: [[70, 35], [-4, 8]], work: [[62, 22], [40, 30]], bend: [[55, 15], [35, 20]], point: [[85, 0], [-4, 8]], tablet: [[40, 70], [30, 72]] }[pose] || [[6, 8], [-6, 6]];
  const leg = (cls, dx, shade, k) => sit
    ? <g key={k}><path d={`M${dx - 7},${hipY} L${dx + 32},${hipY - 2} L${dx + 33},${hipY + 11} L${dx - 6},${hipY + 13} Z`} fill={lw} opacity={shade} /><path d={`M${dx + 24},${hipY + 4} L${dx + 34},${hipY + 4} L${dx + 32},-7 L${dx + 23},-7 Z`} fill={lw} opacity={shade} /><path d={`M${dx + 21},-8 h14 q8,0 9,6 v2 h-23 Z`} fill={l.shoe} /></g>
    : <g key={k} className={cls} style={{ transformOrigin: "50% 0%", transformBox: "fill-box" }}><path d={`M${dx - 7},${hipY} L${dx + 7},${hipY} L${dx + 6},${hipY + 46} L${dx + 4},-7 L${dx - 5},-7 L${dx - 6},${hipY + 46} Z`} fill={lw} opacity={shade} /><path d={`M${dx - 6},-8 h12 q9,0 11,6 v2 h-23 Z`} fill={l.shoe} /></g>;
  const arm = (cls, [u, f], shade, front, k) => (
    <g key={k} className={cls} style={walk ? { transformOrigin: "50% 0%", transformBox: "fill-box" } : null} transform={`rotate(${-u} 0 -140)`}>
      <path d="M-5,-142 q5,-3 10,0 l-1,31 h-8 Z" fill={tp} opacity={shade} />
      <g transform={`rotate(${-f} 0 -111)`}>
        <path d="M-4,-112 h8 l-1,26 h-6 Z" fill={l.female || kind === "supervisor" ? sk : tp} opacity={shade} />
        {kind === "mechanic" && <path d="M-4,-112 h8 l-1,10 h-6 Z" fill={tp} opacity={shade} />}
        <ellipse cx="0" cy="-82" rx="4.2" ry="5.5" fill={sk} opacity={shade} />
        {front && phone && <g transform="translate(2,-86) rotate(-10)"><rect x="-1" y="-11" width="7" height="13" rx="1.6" fill="#111827" /><rect x="0" y="-10" width="5" height="10" rx="1" fill="#60a5fa" /></g>}
        {front && tool === "screwdriver" && <g style={{ animation: "ytd-tool .7s ease-in-out infinite", transformOrigin: "50% 0%", transformBox: "fill-box" }}><rect x="-1.5" y="-84" width="3" height="10" rx="1" fill="#f59e0b" /><rect x="-.6" y="-74" width="1.2" height="12" fill="#9ca3af" /></g>}
        {front && tool === "brush" && <g style={{ animation: "ytd-tool .5s ease-in-out infinite", transformOrigin: "50% 0%", transformBox: "fill-box" }}><rect x="-1.2" y="-84" width="2.4" height="12" fill="#92400e" /><rect x="-3.5" y="-72" width="7" height="6" rx="1" fill="#fcd34d" /></g>}
        {front && tool === "oil" && <g><path d="M-3,-80 h9 l2,9 h-12 Z" fill="#b45309" /><path d="M6,-79 l9,-3 l0,2 l-8,3 Z" fill="#78350f" /></g>}
        {front && tool === "wrench" && <g style={{ animation: "ytd-tool .9s ease-in-out infinite", transformOrigin: "50% 0%", transformBox: "fill-box" }}><rect x="-1.2" y="-86" width="2.4" height="16" fill="#9ca3af" /><circle cx="0" cy="-70" r="3" fill="none" stroke="#9ca3af" strokeWidth="2" /></g>}
        {front && tool === "torch" && <g><rect x="-2" y="-86" width="4" height="11" rx="1" fill="#374151" /><path d="M-2,-75 L-14,-40 L14,-40 L2,-75 Z" fill="#fef9c3" opacity=".35" /></g>}
        {front && tool === "tablet" && <g transform="translate(6,-90) rotate(-8)"><rect x="-2" y="-12" width="17" height="22" rx="2" fill="#111827" /><rect x="0" y="-10" width="13" height="18" rx="1" fill="#93c5fd" /></g>}
      </g>
    </g>);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} className={walk ? "ytd-walk" : ""} style={style}>
      <ellipse cx="2" cy="0" rx="26" ry="4" fill="#000" opacity=".18" filter="url(#ytd-soft)" />
      {leg("ytd-legB", 0, 0.78, "lb")}
      {arm("ytd-armB", A[1], 0.72, false, "ab")}
      <g className="ytd-body">
        <g transform={bend ? `rotate(${pose === "work" ? 24 : 34} 0 ${hipY})` : sit ? "translate(0 28)" : ""}>
          {/* torso */}
          <path d="M-10,-146 q10,-5 20,0 q4,14 3,52 q-14,4 -27,0 q-1,-30 4,-52 Z" fill={tp} />
          {kind === "operator" && <path d="M-7,-128 q10,-3 18,0 l-2,36 q-8,3 -15,0 Z" fill="#e8eef2" opacity=".9" />}
          {kind === "mechanic" && <><rect x="-11" y="-98" width="23" height="5" fill="#111827" /><rect x="4" y="-104" width="9" height="11" rx="1.5" fill="#57534e" /><rect x="-2" y="-134" width="8" height="10" rx="1" fill="#f8fafc" /><rect x="-1" y="-132" width="6" height="2" fill="#2469df" /></>}
          {kind === "supervisor" && <><path d="M-2,-146 L3,-118 L8,-146" fill="none" stroke={l.lanyard} strokeWidth="1.6" /><rect x="0" y="-120" width="7" height="9" rx="1" fill="#f8fafc" stroke="#94a3b8" strokeWidth=".5" /></>}
          {/* neck + head */}
          <path d="M-2,-152 h7 l1,8 h-9 Z" fill={sk} />
          <g transform="translate(2 -168)">
            <path d="M-11,-2 q0,-13 12,-13 q11,0 12,11 q1,4 3,7 q-2,1 -3,2 q1,3 -1,4 q0,3 -3,4 q-3,4 -8,4 q-8,0 -11,-6 q-2,-6 -1,-13 Z" fill={sk} />
            <path d="M8,-3 q2.5,0 3,1" stroke="#2a1d17" strokeWidth=".9" fill="none" />
            <ellipse cx="7.6" cy="-1.2" rx="1.1" ry=".8" fill="#1b130f" />
            <path d="M11,9 q-2,1 -4,0" stroke="#7c4a3a" strokeWidth=".9" fill="none" />
            <ellipse cx="-3" cy="1" rx="2.4" ry="3.4" fill={sk} stroke="#00000022" strokeWidth=".6" />
            {l.female ? <path d="M-12,0 q-2,-17 13,-17 q12,0 13,10 q-6,-5 -14,-3 q-4,6 -8,8 q-2,5 -1,11 q-4,-3 -3,-9 Z" fill={l.hair} /> : <path d="M-11,-2 q-1,-14 12,-14 q11,0 12,8 q-7,-3 -15,-1 q-3,3 -6,4 q-2,3 -1,8 q-3,-1 -2,-5 Z" fill={l.hair} />}
            {l.female && kind === "operator" && <path d="M-13,-4 q1,-15 14,-15 q12,0 14,9 q-14,-4 -28,6 Z" fill={l.cap} opacity=".95" />}
            {l.female && kind === "operator" && <ellipse cx="-12" cy="1" rx="4" ry="5" fill={l.hair} />}
            {kind === "supervisor" && <path d="M-11,-2 q-6,6 -5,18 q2,2 4,0 q-1,-8 2,-14 Z" fill={l.hair} />}
            {kind === "supervisor" && <path d="M4,-3 h7 M4,-3 q0,3 3,3 q3,0 4,-3" stroke="#374151" strokeWidth=".8" fill="none" />}
          </g>
          {arm("ytd-armF", A[0], 1, true, "af")}
        </g>
      </g>
      {leg("ytd-legA", 2, 1, "la")}
    </g>
  );
}

// ---------- machines and stage ----------
const QR = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect width="12" height="12" fill="#fff" stroke="#111" strokeWidth=".4" />{[[1, 1], [8, 1], [1, 8]].map(([a, b]) => <rect key={a + "" + b} x={a} y={b} width="3" height="3" fill="#111" />)}<rect x="6" y="6" width="2" height="2" fill="#111" /><rect x="9" y="9" width="2" height="2" fill="#111" /><rect x="5" y="2" width="1.5" height="1.5" fill="#111" /><rect x="2" y="5" width="1.5" height="1.5" fill="#111" /></g>;
/** Sewing table with an industrial machine head, thread stand, andon light and the QR sticker. light: red | amber | green | off */
export function SewingStation({ x = 0, y = 0, light = "green", running = false, label = "", flat = false, stopped = false, scanning = false }) {
  const col = { red: "#ef4444", amber: "#f59e0b", green: "#22c55e", off: "#64748b" }[light];
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="2" rx="80" ry="6" fill="#000" opacity=".15" filter="url(#ytd-soft)" />
      {/* andon pole */}
      <rect x="62" y="-150" width="3" height="80" fill="#6b7280" />
      <rect x="57" y="-168" width="13" height="20" rx="3" fill={col} style={light === "red" || light === "amber" ? { animation: "ytd-blink 1s steps(1) infinite" } : null} />
      <circle cx="63.5" cy="-158" r="16" fill={col} opacity=".25" style={light !== "off" ? { animation: "ytd-pulse 1.4s ease-in-out infinite" } : null} />
      {/* table */}
      <rect x="-75" y="-78" width="150" height="7" rx="1.5" fill="url(#ytd-table)" />
      <rect x="-70" y="-71" width="4" height="71" fill="#4b5563" /><rect x="66" y="-71" width="4" height="71" fill="#4b5563" />
      <rect x="-10" y="-70" width="34" height="26" rx="3" fill="#374151" />{/* motor under the table */}
      <rect x="-60" y="-18" width="28" height="5" rx="2" fill="#1f2937" />{/* pedal */}
      {/* machine head */}
      {flat ? <g><rect x="-48" y="-96" width="70" height="18" rx="5" fill="url(#ytd-mach)" /><rect x="-46" y="-130" width="14" height="36" rx="3" fill="url(#ytd-mach)" /><rect x="-46" y="-138" width="70" height="14" rx="5" fill="url(#ytd-mach)" /><rect x="14" y="-138" width="14" height="30" rx="3" fill="url(#ytd-mach)" /></g>
        : <g><rect x="-50" y="-88" width="80" height="10" rx="2" fill="url(#ytd-mach)" /><rect x="-46" y="-128" width="16" height="42" rx="3" fill="url(#ytd-mach)" /><rect x="-46" y="-136" width="74" height="15" rx="6" fill="url(#ytd-mach)" /><rect x="15" y="-136" width="15" height="34" rx="4" fill="url(#ytd-mach)" /></g>}
      <circle cx="-44" cy="-114" r="9" fill="#9ca3af" stroke="#6b7280" />{/* hand wheel */}
      <g style={running ? { animation: "ytd-sew .18s linear infinite" } : null}><rect x="21" y="-104" width="2" height="18" fill="#6b7280" /></g>
      <rect x="-8" y="-133" width="30" height="5" rx="1" fill="#2563eb" opacity=".8" />
      {/* thread stand */}
      <rect x="-30" y="-176" width="1.5" height="40" fill="#6b7280" /><rect x="-38" y="-178" width="18" height="2" fill="#6b7280" />
      {["#f97316", "#e11d48", "#0ea5e9"].slice(0, flat ? 3 : 2).map((c, i) => <rect key={c} x={-38 + i * 7} y="-192" width="5" height="13" rx="1" fill={c} />)}
      {/* fabric */}
      <g clipPath="none"><rect x="-6" y="-82" width="58" height="3" fill="#a5b4fc" opacity=".9" style={running ? { animation: "ytd-fabric 1.2s linear infinite" } : null} /></g>
      <QR x={-26} y={-104} s={1.1} />
      {scanning && <rect x="-28" y="-101" width="17" height="2" fill="#22d3ee" style={{ animation: "ytd-beam .8s ease-in-out infinite alternate" }} />}
      {stopped && <g><rect x="-170" y="-150" width="92" height="18" rx="4" fill="#7c3aed" /><text x="-124" y="-137" fontSize="10" fontWeight="700" fill="#fff" textAnchor="middle">PM — MACHINE STOPPED</text></g>}
      {label && <text x="0" y="16" fontSize="9" fill="#334155" textAnchor="middle" fontFamily="monospace" fontWeight="700">{label}</text>}
    </g>
  );
}
function FarRow({ y, n = 7, dx = 0, sc = 0.55, op = 0.5 }) {
  return <g opacity={op} filter="url(#ytd-far)">{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${70 + dx + i * 110} ${y}) scale(${sc})`}><rect x="-60" y="-78" width="120" height="6" fill="#bfae8c" /><rect x="-40" y="-120" width="60" height="40" rx="6" fill="#d9dedb" /><rect x="-60" y="-72" width="3" height="72" fill="#6b7280" /><rect x="57" y="-72" width="3" height="72" fill="#6b7280" /><path d="M-90,-150 q8,-10 16,0 v46 h-16 Z" fill={["#2f9c94", "#d9667f", "#7c6fd6", "#e3a23b"][i % 4]} /><circle cx="-82" cy="-160" r="8" fill="#a86f4b" /></g>)}</g>;
}
/** The production floor (background) — place: floor | office | mroom */
export function Stage({ place = "floor", children, sign = "BUILDING A · LINE A-03", caption, view = "0 0 800 450" }) {
  return (
    <><svg viewBox={view} className="w-full h-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label={caption || "Factory scene"}>
      <Defs />
      <rect width="800" height="300" fill="url(#ytd-wall)" />
      <rect y="300" width="800" height="150" fill="url(#ytd-floor)" />
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={400 + (i - 2.5) * 60} y1="300" x2={400 + (i - 2.5) * 300} y2="450" stroke="#ffffff22" />)}
      <line x1="0" y1="300" x2="800" y2="300" stroke="#8a949c" />
      {place !== "office" && <>
        {[60, 250, 440, 630].map((x) => <g key={x}><rect x={x} y="40" width="130" height="70" fill="#e0f2fe" stroke="#94a3b8" /><line x1={x + 65} y1="40" x2={x + 65} y2="110" stroke="#94a3b8" /></g>)}
        {[120, 320, 520, 720].map((x) => <g key={x}><rect x={x - 50} y="12" width="100" height="5" rx="2" fill="#f8fafc" /><ellipse cx={x} cy="20" rx="70" ry="10" fill="url(#ytd-glow)" opacity=".6" /></g>)}
        <g><rect x="270" y="126" width="260" height="26" rx="4" fill="#1e3a6e" /><text x="400" y="144" fontSize="13" fontWeight="800" fill="#fff" textAnchor="middle" letterSpacing="1">{sign}</text></g>
        <FarRow y={262} n={8} dx={-20} sc={0.42} op={0.45} />
        <FarRow y={290} n={7} dx={30} sc={0.52} op={0.6} />
      </>}
      {place === "office" && <>
        <rect x="40" y="40" width="300" height="160" fill="#e0f2fe" stroke="#94a3b8" /><text x="190" y="215" fontSize="10" fill="#475569" textAnchor="middle">window to the production floor</text>
        <FarRow y={180} n={3} dx={20} sc={0.36} op={0.5} />
        <rect x="420" y="30" width="330" height="40" rx="6" fill="#1e3a6e" /><text x="585" y="56" fontSize="14" fontWeight="800" fill="#fff" textAnchor="middle">MAINTENANCE OFFICE</text>
      </>}
      {place === "mroom" && <g><rect x="600" y="160" width="170" height="140" fill="#cbd5e1" stroke="#94a3b8" /><text x="685" y="178" fontSize="11" fontWeight="700" fill="#334155" textAnchor="middle">MECHANIC ROOM</text>{[0, 1, 2].map((i) => <rect key={i} x={612} y={190 + i * 32} width="146" height="5" fill="#64748b" />)}{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={620 + i * 26} y={198} width="10" height="18" fill={["#f59e0b", "#ef4444", "#2563eb", "#10b981", "#6b7280"][i]} />)}</g>}
      {children}
    </svg>
    {caption && <div className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-3 py-1 text-[12px] font-bold text-white">{caption}</div>}</>
  );
}
/** Office desk with a monitor; screen: ReactNode drawn in the monitor (SVG). */
export function Desk({ x = 0, y = 0, screen }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cx="0" cy="2" rx="110" ry="6" fill="#000" opacity=".15" />
    <rect x="-110" y="-78" width="220" height="8" rx="2" fill="#8b6b4a" /><rect x="-104" y="-70" width="6" height="70" fill="#5b4632" /><rect x="98" y="-70" width="6" height="70" fill="#5b4632" />
    <rect x="-8" y="-100" width="16" height="22" fill="#374151" /><rect x="-30" y="-82" width="60" height="5" rx="2" fill="#374151" />
    <rect x="-90" y="-210" width="180" height="112" rx="5" fill="#111827" /><g transform="translate(-84 -204)">{screen}</g>
  </g>;
}

// ---------- phone frame ----------
export function Phone({ children, title = "YTM", role, notice, fill }) {
  return (
    <div className={"mx-auto w-full max-w-[340px] rounded-[34px] border-[10px] " + (fill ? "h-[430px] lg:h-full " : "") + " border-slate-900 bg-slate-900 shadow-2xl"}>
      <div className="relative rounded-[24px] bg-[#f3f6fb] overflow-hidden" style={{ height: fill ? "100%" : 600 }}>
        <div className="flex items-center justify-between px-4 pt-2 pb-1 text-[10.5px] font-semibold text-slate-700 bg-white"><span>09:41</span><span className="h-4 w-20 rounded-full bg-slate-900" /><span>5G ▮▮▮</span></div>
        <div className="flex items-center gap-2 bg-gradient-to-r from-[#2469df] to-[#3b82f6] px-3 py-2 text-white"><b className="text-[14px]">{title}</b>{role && <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-semibold">{role}</span>}</div>
        {notice && <div className="ytd-in mx-2 mt-2 rounded-xl bg-[#0f172a] text-white px-3 py-2 text-[12px] shadow-xl" style={{ animation: "ytd-buzz .3s 3" }}>{notice}</div>}
        <div className="h-[calc(100%-62px)] overflow-y-auto p-3 text-[12.5px] text-slate-800">{children}</div>
      </div>
    </div>
  );
}

// ---------- subtitles + player ----------
export const SUB_LANGS = [["en", "EN"], ["km", "ខ្មែរ"], ["zh", "中文"]];
export function useSubLang() {
  const site = useContext(LangCtx); const [l, setL] = useState(site === "km" || site === "zh" ? site : "en");
  return [l, setL];
}
export function Subtitle({ step, lang }) {
  const t = (step && step.say && (step.say[lang] || step.say.en)) || "";
  return <div data-no-i18n key={t} className="ytd-in rounded-xl bg-slate-900/90 text-white px-4 py-2.5 text-[14px] sm:text-[15px] leading-snug text-center" style={lang === "km" ? { fontFamily: "'Khmer OS Battambang', Inter, 'Noto Sans Khmer', sans-serif" } : null}>{t}</div>;
}
/** Runs the steps: index, play/pause with each step's own length, and each step's action applied once going forward. */
export function usePlayer(steps, apply) {
  const [i, setI] = useState(0); const [playing, setPlaying] = useState(false); const reached = useRef(-1);
  const go = (n) => { const k = Math.max(0, Math.min(steps.length - 1, n)); for (let j = reached.current + 1; j <= k; j++) apply(j); reached.current = Math.max(reached.current, k); setI(k); };
  useEffect(() => { if (!playing) return undefined; if (i >= steps.length - 1) { setPlaying(false); return undefined; } const t = setTimeout(() => go(i + 1), steps[i].ms || 6000); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  const restart = () => { reached.current = -1; setPlaying(false); setI(0); apply(0); reached.current = 0; };
  return { i, playing, setPlaying, go, restart, reached };
}
export function Controls({ p, steps, onReset, onClose, scenes }) {
  const cur = steps[p.i];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button onClick={onReset} className="ytd-b"><RotateCcw size={15} /> Reset Demo</button>
      <button onClick={() => p.go(p.i - 1)} disabled={p.i === 0} className="ytd-b"><ChevronLeft size={16} /> Prev</button>
      <button onClick={() => { if (!p.playing && p.i >= steps.length - 1) return; p.setPlaying(!p.playing); }} className="ytd-b ytd-p">{p.playing ? <><Pause size={15} /> Pause</> : <><Play size={15} /> {p.i === 0 && p.reached.current <= 0 ? "Start" : "Play"}</>}</button>
      <button onClick={() => p.go(p.i + 1)} disabled={p.i >= steps.length - 1} className="ytd-b">Next <ChevronRight size={16} /></button>
      <button onClick={() => { const nx = steps.findIndex((s, k) => k > p.i && s.scene !== cur.scene); p.go(nx < 0 ? steps.length - 1 : nx); }} disabled={p.i >= steps.length - 1} className="ytd-b"><SkipForward size={15} /> Skip</button>
      <div className="ml-auto flex items-center gap-1">{scenes.map((sc, k) => <button key={k} onClick={() => p.go(steps.findIndex((s) => s.scene === k))} title={sc} className={"h-2.5 rounded-full transition-all " + (cur.scene === k ? "w-8 bg-orange-500" : cur.scene > k ? "w-2.5 bg-emerald-500" : "w-2.5 bg-white/40")} />)}</div>
      <button onClick={onClose} className="ytd-b" aria-label="Close demo"><X size={16} /> Close</button>
    </div>
  );
}
export const BTN_CSS = `.ytd-b{display:inline-flex;align-items:center;gap:4px;border-radius:9px;padding:6px 10px;font-size:13px;font-weight:600;background:#ffffff1a;color:#fff;border:1px solid #ffffff33}.ytd-b:hover{background:#ffffff2e}.ytd-b:disabled{opacity:.4}.ytd-p{background:#f58b40;border-color:#f58b40}.ytd-p:hover{background:#e47a2f}`;

/** The full-screen shell: header, scene (left) + phone (right), subtitle, controls. Esc closes.
 *  dock: a panel at the right (bottom on a phone) instead, so the live page beside it stays visible and usable. */
export function DemoShell({ title, tag, scene, phone, roles, role, onRole, subtitle, controls, lang, setLang, clock, side, onClose, dock }) {
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); const o = document.body.style.overflow; if (!dock) document.body.style.overflow = "hidden"; return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (dock) return (
    <div className="fixed z-[250] inset-x-0 bottom-0 h-[58vh] lg:h-auto lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[396px] bg-gradient-to-br from-[#0b1a33] to-[#13294d] text-white flex flex-col border-t lg:border-t-0 lg:border-l border-white/20 shadow-2xl" role="region" aria-label={title}>
      <style>{CSS + BTN_CSS + ".ytd-dock .ytd-b{padding:4px 7px;font-size:12px}"}</style>
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 border-b border-white/10">
        <b className="text-[14px]">{title}</b>
        <div className="ml-auto flex items-center gap-1">{SUB_LANGS.map(([k, l]) => <button key={k} onClick={() => setLang(k)} className={"rounded px-1.5 py-0.5 text-[11px] font-semibold " + (lang === k ? "bg-white text-slate-900" : "bg-white/10")}>{l}</button>)}</div>
        {clock && <span className="basis-full text-[11px] tabular-nums text-white/70">⏱ {clock}</span>}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col gap-1.5 p-2">
        <div className="order-3 lg:order-none shrink-0 relative rounded-xl overflow-hidden aspect-[16/9]" style={{ background: "linear-gradient(#dfe5ea 0 55%, #7d8891 55%)" }}>{scene}</div>
        <div className="shrink-0 [&>div]:!text-[13px] [&>div]:!px-3 [&>div]:!py-1.5">{subtitle}</div>
        {roles && <div className="shrink-0 flex justify-center gap-1">{roles.map((r) => <button key={r} onClick={() => onRole(r)} className={"rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold " + (role === r ? "bg-white text-slate-900" : "bg-white/10")}>{r}</button>)}</div>}
        <div className="shrink-0 lg:shrink lg:flex-1 lg:min-h-0">{phone}</div>
      </div>
      <div className="ytd-dock px-2 py-1.5 border-t border-white/10">{controls}</div>
    </div>
  );
  return (
    <div className="fixed inset-0 z-[450] bg-gradient-to-br from-[#0b1a33] to-[#13294d] text-white flex flex-col" role="dialog" aria-modal="true" aria-label={title}>
      <style>{CSS + BTN_CSS}</style>
      <div className="flex flex-wrap items-center gap-2 px-3 sm:px-5 py-2 border-b border-white/10">
        <b className="text-[15px] sm:text-[17px]">{title}</b><span className="rounded bg-violet-500/80 px-2 py-0.5 text-[11px] font-bold">{tag}</span>
        {clock && <span className="rounded bg-white/10 px-2 py-0.5 text-[11.5px] tabular-nums" title="Demo clock — time is sped up">⏱ {clock}</span>}
        <div className="ml-auto flex items-center gap-1">{SUB_LANGS.map(([k, l]) => <button key={k} onClick={() => setLang(k)} className={"rounded px-2 py-0.5 text-[12px] font-semibold " + (lang === k ? "bg-white text-slate-900" : "bg-white/10")}>{l}</button>)}</div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-3 p-3 sm:p-4">
          <div className="flex flex-col gap-2 min-h-0">
            <div className="relative rounded-2xl overflow-hidden aspect-[16/9] lg:aspect-auto lg:flex-1 shadow-xl" style={{ background: "linear-gradient(#dfe5ea 0 55%, #7d8891 55%)" }}>{scene}</div>
            {subtitle}
            {side}
          </div>
          <div className="flex flex-col gap-2 min-h-0">
            {roles && <div className="flex justify-center gap-1">{roles.map((r) => <button key={r} onClick={() => onRole(r)} className={"rounded-full px-3 py-1 text-[12px] font-semibold " + (role === r ? "bg-white text-slate-900" : "bg-white/10")}>{r}</button>)}</div>}
            <div className="lg:overflow-y-auto">{phone}</div>
          </div>
        </div>
      </div>
      <div className="px-3 sm:px-5 py-2 border-t border-white/10">{controls}</div>
    </div>
  );
}
export const fmtClock = (t) => (t ? new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");
export const mm = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
