// What each camera sees on the demo wall. Sewing: our own top-view videos; warehouse: stills from the Yai short video;
// every other place is the AI view, a drawn scene with a pose figure and a box per person (sample, no real people).
import React from "react";

const ROOT = process.env.PUBLIC_URL || "";
const SEW = { "CAM-06": "sewing-1", "CAM-07": "sewing-2", "CAM-08": "sewing-3" };
const STILL = { "CAM-04": "warehouse-1", "CAM-05": "warehouse-2" };
const G = "#34d399", R = "#f87171";

// A walking pose: head, back, arms and legs as joints and bones.
const Pose = ({ x, y, s = 1, c = G, label, dur = 9, dx = 0, step = 0.9, alert }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {dx !== 0 && <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + dx} ${y};${x} ${y}`} dur={`${dur}s`} repeatCount="indefinite" additive="replace" />}
    <g transform={dx !== 0 ? `scale(${s})` : undefined}>
      <rect x="-9" y="-36" width="18" height="38" fill={c} fillOpacity={alert ? 0.16 : 0.07} stroke={c} strokeWidth={alert ? 1.3 : 0.7} />
      <circle cx="0" cy="-30" r="3.4" fill="none" stroke={c} strokeWidth="1.3" />
      <g stroke={c} strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M0 -26V-13M-4.5 -24H4.5" />
        {[["M-4.5 -24L-6 -18L-4 -13", "M-4.5 -24L-4 -18L-1 -14"], ["M4.5 -24L6 -18L4 -13", "M4.5 -24L4 -18L1 -14"], ["M0 -13L-3 -7L-4.5 0", "M0 -13L2 -7L1 0"], ["M0 -13L3 -7L4.5 0", "M0 -13L-2 -7L-1 0"]].map(([a, b], i) => <path key={i} d={a}><animate attributeName="d" values={`${a};${b};${a}`} dur={`${step}s`} repeatCount="indefinite" /></path>)}
      </g>
      <g><rect x="-9" y="-41.5" width={label.length * 2.55 + 3} height="5.5" fill={c} /><text x="-7.6" y="-37.4" fontSize="4.3" fontWeight="700" fill="#0b1220" fontFamily="Inter, Arial, sans-serif">{label}</text></g>
    </g>
  </g>
);

const LINE = { stroke: "#64748b", strokeWidth: 0.6, fill: "none" };
const Floor = () => <g {...LINE} opacity="0.45">{[-90, -40, 10, 50, 90, 140, 190].map((x) => <path key={x} d={`M${50 + (x - 50) * 0.28} 34L${x} 100`} />)}{[40, 49, 62, 80].map((y) => <path key={y} d={`M-40 ${y}H200`} />)}</g>;
const Table = ({ x, y, w = 30 }) => <g fill="#334155" stroke="#94a3b8" strokeWidth="0.5"><path d={`M${x} ${y}h${w}l6 6h-${w + 12}z`} /><path d={`M${x - 6} ${y + 6}h${w + 12}v2.5h-${w + 12}z`} /></g>;
const Gate = () => <g><path d="M34 40V12h7v28M119 40V12h7v28" fill="#334155" stroke="#94a3b8" strokeWidth="0.7" /><path d="M34 12h92v-5h-92z" fill="#475569" stroke="#94a3b8" strokeWidth="0.7" /><text x="80" y="11" textAnchor="middle" fontSize="4" fontWeight="700" fill="#e2e8f0" fontFamily="Inter, Arial, sans-serif">MAIN GATE</text><g stroke="#94a3b8" strokeWidth="0.6">{[43, 47, 51, 55].map((x) => <path key={x} d={`M${x} 16V40`} />)}{[105, 109, 113, 117].map((x) => <path key={x} d={`M${x} 16V40`} />)}</g></g>;

const SCENES = {
  "CAM-01": <><Gate /><Pose x={62} y={66} label="STAFF" dx={8} /><Pose x={86} y={58} s={0.8} label="STAFF" dx={-6} dur={8} /><Pose x={118} y={78} s={1.15} label="VISITOR" c="#38bdf8" /></>,
  "CAM-02": <><Gate /><Pose x={34} y={62} s={0.85} label="STAFF" dx={8} /><Pose x={128} y={64} s={0.85} label="STAFF" dx={-8} /><Pose x={82} y={80} s={1.35} label="NOT STAFF" c={R} alert /></>,
  "CAM-03": <><Table x={62} y={46} w={40} /><Pose x={82} y={45} s={0.8} label="STAFF" /><Pose x={48} y={74} label="VISITOR" c="#38bdf8" dx={10} /></>,
  "CAM-09": <><Table x={24} y={46} w={105} /><Table x={18} y={62} w={118} /><Pose x={44} y={60} s={0.85} label="STAFF" dx={12} /><Pose x={104} y={60} s={0.85} label="STAFF" dx={-8} dur={7} /></>,
  "CAM-10": <><g fill="#7c5a36" stroke="#d6a56b" strokeWidth="0.6">{[[24, 40], [36, 40], [30, 30], [118, 42], [130, 42], [124, 32]].map(([x, y]) => <rect key={x + "-" + y} x={x} y={y} width="11" height="9" />)}</g><Table x={60} y={56} w={42} /><Pose x={72} y={55} s={0.85} label="STAFF" /><Pose x={104} y={78} label="STAFF" dx={14} dur={7} /></>,
  "CAM-11": <><Table x={26} y={46} w={34} /><Table x={92} y={46} w={34} /><Table x={54} y={66} w={46} /><Pose x={40} y={46} s={0.7} label="STAFF" /><Pose x={110} y={46} s={0.7} label="STAFF" /><Pose x={130} y={80} label="STAFF" dx={-16} /></>,
};

export default function CamView({ cam }) {
  if (SEW[cam.no]) return <video src={`${ROOT}/IMG/cctv/${SEW[cam.no]}.mp4`} poster={`${ROOT}/IMG/cctv/${SEW[cam.no]}.jpg`} className="absolute inset-0 w-full h-full object-cover" muted loop autoPlay playsInline preload="metadata" aria-hidden="true" />;
  if (STILL[cam.no]) return <img src={`${ROOT}/IMG/cctv/${STILL[cam.no]}.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />;
  return <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true"><rect width="160" height="90" fill="#0f1a2e" /><rect width="160" height="38" fill="#17243c" /><Floor />{SCENES[cam.no]}</svg>;
}
