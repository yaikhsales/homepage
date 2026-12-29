import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslation } from "../translate/TranslationContext";
import "./YQMSProcessIcon.css";

// QC Work Space pictures (Gamini 2026-12-29: "modern, easy for user to know the power of each module").
// One small scene per module, drawn from what the module really does. The same sign always means the same thing:
//   gold medal 1 = first output approval · green shield = QA audit · green tick = pass · red cross = defect · lens = inspection
// Line drawings only, no fills (Gamini 2026-12-29: "remove fill inside, keep only border"): .qcpic in YQMSProcessIcon.css draws every
// shape as an outline in the colour of its stage. The fills in the shapes below only mark what is in front of what.
// Classes: halo = blank ring around a sign · soft = faint help line · solid = stays filled (barcode, letters).

// Colours of the stages as in Gamini's picture: blue, red, purple, green, teal, orange, pink.
export const STAGES = {
  "Pre Production": { c: "#2563eb", n: "#7fb0ff" },
  Cut: { c: "#dc2f3c", n: "#ff8f97" },
  Decoration: { c: "#7c3aed", n: "#bb9bff" },
  Sewing: { c: "#12814b", n: "#5fd69b" },
  "Finishing & Packing": { c: "#0b7f93", n: "#55d0e2" },
  "Final Inspection": { c: "#c56a05", n: "#ffb547" },
  "Reporting & Compliance": { c: "#c02676", n: "#ff8cc2" },
};

const INK = "#22314d", GREEN = "#16a34a", RED = "#e23b3b", GOLD = "#f5a312", KRAFT = "#e0aa6a", KRAFT_D = "#c08443";
const round = { strokeLinecap: "round", strokeLinejoin: "round" };

// ---------- parts ----------
const At = ({ x, y, s = 1, r = 0, children }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>;
/** T-shirt in a 40 × 36 box. */
const Shirt = ({ x, y, s = 1, fill, line = "#fff", r = 0 }) => <At x={x} y={y} s={s} r={r}>
  <path d="M13 2 4 6.500 0 16.500l7 3 2.500-3.500V34a1.500 1.500 0 0 0 1.500 1.500h18a1.500 1.500 0 0 0 1.500-1.500V16l2.500 3.500 7-3L36 6.500 27 2c-1.200 3.200-3.800 4.800-7 4.800S14.200 5.200 13 2Z" fill={fill} />
  <path d="M13 2c1.200 3.200 3.800 4.800 7 4.800S25.800 5.200 27 2" fill="none" stroke={line} strokeWidth="1.600" opacity=".75" />
</At>;
const Tick = ({ x, y, r = 8 }) => <g><circle className="halo" cx={x} cy={y} r={r + 1.8} fill="#fff" /><circle cx={x} cy={y} r={r} fill={GREEN} />
  <path d={`M${x - r * 0.45} ${y + r * 0.02}l${r * 0.33} ${r * 0.36} ${r * 0.6} -${r * 0.7}`} fill="none" stroke="#fff" strokeWidth={r * 0.28} {...round} /></g>;
const Cross = ({ x, y, r = 8 }) => <g><circle className="halo" cx={x} cy={y} r={r + 1.8} fill="#fff" /><circle cx={x} cy={y} r={r} fill={RED} />
  <path d={`M${x - r * 0.36} ${y - r * 0.36}l${r * 0.72} ${r * 0.72}m0 -${r * 0.72}l-${r * 0.72} ${r * 0.72}`} fill="none" stroke="#fff" strokeWidth={r * 0.28} {...round} /></g>;
const Medal = ({ x, y }) => <g><path d={`M${x - 7} ${y + 5}l-2.500 14 5.500-3 4 4.500 4-4.500 5.500 3-2.500-14Z`} fill={RED} />
  <circle className="halo" cx={x} cy={y} r="12.500" fill="#fff" /><circle cx={x} cy={y} r="11" fill={GOLD} /><circle cx={x} cy={y} r="8.200" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" />
  <path d={`M${x - 2.6} ${y - 3}l3-2.300v10.600`} fill="none" stroke="#fff" strokeWidth="2.700" {...round} /></g>;
const Shield = ({ x, y, s = 1 }) => <At x={x} y={y} s={s}><path d="M0-14 12-9.500v8.500c0 7.500-5 12.500-12 15.500-7-3-12-8-12-15.500v-8.500Z" fill={GREEN} stroke="#fff" strokeWidth="2.200" {...round} />
  <path d="m-5 .3 3.700 3.900 6.700-7.800" fill="none" stroke="#fff" strokeWidth="2.800" {...round} /></At>;
const Lens = ({ x, y, r = 11 }) => <g><path d={`M${x + r * 0.74} ${y + r * 0.74}l${r * 0.72} ${r * 0.72}`} stroke={INK} strokeWidth="5" {...round} />
  <circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth="3" /></g>;
const Box = ({ x, y, w = 34, h = 27 }) => <g><rect x={x} y={y} width={w} height={h} rx="2" fill={KRAFT} /><path d={`M${x} ${y + 2}a2 2 0 0 1 2-2h${w - 4}a2 2 0 0 1 2 2v5h-${w}Z`} fill={KRAFT_D} opacity=".55" />
  <rect x={x + w / 2 - 3} y={y} width="6" height={h * 0.45} fill="#fff" opacity=".6" /></g>;
const Bars = ({ x, y, h = 9 }) => <g className="solid" fill={INK}>{[[0, 1.4], [2.4, 0.8], [4.2, 2], [7.2, 0.8], [9, 1.4], [11.6, 0.8], [13.2, 1.8]].map(([a, w]) => <rect key={a} x={x + a} y={y} width={w} height={h} />)}</g>;
const Person = ({ x, y, s = 1, fill, skin = "#f0b98d", hair = INK }) => <At x={x} y={y} s={s}>
  <path d="M-11 25v-6c0-6 4.500-9.500 11-9.500S11 13 11 19v6Z" fill={fill} /><circle cx="0" cy="1.500" r="7" fill={skin} /><path d="M-7 1.500C-7.500-5-3.500-7.500 0-7.500S7.500-5 7 1.500C5-1 2-2.500-1-2.500S-5.500-1-7 1.500Z" fill={hair} /></At>;
const Lines = ({ x, y, w, n = 3, gap = 5, c }) => <g stroke={c} strokeWidth="2" {...round}>{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x} ${y + i * gap}h${i === n - 1 ? w * 0.6 : w}`} />)}</g>;
const Clip = ({ x, y, k, w = 32, h = 42 }) => <g><rect x={x} y={y} width={w} height={h} rx="4" fill={k.d} /><rect x={x + 3} y={y + 4} width={w - 6} height={h - 7} rx="2" fill="#fff" /><rect x={x + w / 2 - 7} y={y - 3} width="14" height="7" rx="2.500" fill={GOLD} />
  {[0, 1, 2].map((i) => <g key={i}><path d={`M${x + 7} ${y + 14 + i * 9}l1.800 1.900 3.200-3.800`} fill="none" stroke={GREEN} strokeWidth="2" {...round} /><path d={`M${x + 16} ${y + 14 + i * 9}h${w - 23}`} stroke={k.l} strokeWidth="2.400" {...round} /></g>)}</g>;
/** Sewing machine in a 56 × 44 box. */
const Machine = ({ x, y, s = 1, k }) => <At x={x} y={y} s={s}><path d="M6 6a5 5 0 0 1 5-5h34a7 7 0 0 1 7 7v24H39V16H18v6h-9v-6H6Z" fill={k.c} /><rect x="0" y="32" width="56" height="9" rx="2.500" fill={k.d} /><path d="M13.500 22v9" stroke={INK} strokeWidth="2" {...round} /><circle cx="46" cy="10" r="3.200" fill="#fff" opacity=".85" /><path d="M24 7.500h12" stroke="#fff" strokeWidth="2" opacity=".7" {...round} /><rect x="26" y="-5" width="6" height="6" rx="1" fill={GOLD} /></At>;
const Scissors = ({ x, y, s = 1, r = 0 }) => <At x={x} y={y} s={s} r={r}><path d="M11 25.500 40 9.500c3-1.500 4.500 1 2.500 2.800L15 30.500Z" /><path d="M11 10.500 40 26.500c3 1.500 4.500-1 2.500-2.800L15 5.500Z" /><circle cx="8" cy="5" r="5.600" /><circle cx="8" cy="31" r="5.600" /><circle cx="8" cy="5" r="2.400" /><circle cx="8" cy="31" r="2.400" /><circle cx="25.500" cy="18" r="1.500" /></At>;
const panel = "M8 0h7c1 5 4 8 8 8s7-3 8-8h7l6 12-6 6v30H8V18l-6-6Z"; // garment front panel, 46 × 48

// ---------- one scene per module (120 × 84) ----------
const SCENES = {
  "QC File": (k) => <><path d="M22 24a4 4 0 0 1 4-4h20l6 7h40a4 4 0 0 1 4 4v40H22Z" fill={k.d} />
    <rect x="34" y="9" width="30" height="42" rx="3" fill="#fff" stroke={k.l} /><Shirt x={39} y={14} s={0.5} fill={k.c} /><Lines x={39} y={38} w={20} n={2} c={k.l} />
    <rect x="58" y="14" width="28" height="40" rx="3" fill="#fff" stroke={k.l} /><Lines x={63} y={22} w={18} n={4} c={k.l} />
    <path d="M17 41a3 3 0 0 1 3-3.500h78a3 3 0 0 1 3 3.500l-5 30a4 4 0 0 1-4 3H26a4 4 0 0 1-4-3Z" fill={k.c} /><path d="M32 60h26" stroke="#fff" strokeWidth="3" opacity=".7" {...round} /><Tick x={92} y={62} r={10} /></>,
  "Pre Production Meeting": (k) => <><rect x="38" y="5" width="44" height="33" rx="4" fill="#fff" stroke={k.c} strokeWidth="2.500" /><Shirt x={44} y={11} s={0.55} fill={k.c} /><g stroke={k.l} strokeWidth="2.400" {...round}><path d="M70 14h7M70 20h7M70 26h5" /></g>
    <Person x={24} y={36} s={1.05} fill={k.d} /><Person x={96} y={36} s={1.05} fill="#e8590c" hair="#6b3f1d" /><Person x={60} y={42} s={0.95} fill={GREEN} hair="#111827" />
    <path d="M10 63h100l-5 13a3 3 0 0 1-3 2H18a3 3 0 0 1-3-2Z" fill={k.c} /><rect x="30" y="66" width="15" height="7" rx="1.500" fill="#fff" opacity=".85" /><rect x="75" y="66" width="15" height="7" rx="1.500" fill="#fff" opacity=".85" /></>,
  "Cutting Panel Inspection": (k) => <><rect x="18" y="12" width="70" height="62" rx="4" fill="#fff" stroke={k.l} strokeWidth="1.500" /><g className="soft" stroke={k.l} strokeWidth=".8"><path d="M30 12v62M42 12v62M54 12v62M66 12v62M78 12v62M18 24h70M18 36h70M18 48h70M18 60h70" /></g>
    <At x={31} y={18}><path d={panel} fill={k.c} /><path d={panel} fill="none" stroke={k.d} strokeWidth="1.600" strokeDasharray="3 2.500" transform="translate(-1.800 -1.800) scale(1.080)" /></At>
    <rect x="90" y="8" width="13" height="69" rx="2.500" fill={GOLD} /><g stroke={INK} strokeWidth="1.300">{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M90 ${14 + i * 6.4}h${i % 2 ? 4 : 7}`} />)}</g><g stroke={RED} strokeWidth="1.800" {...round}><path d="M39 72h30M39 69.500v5M69 69.500v5" /></g><Tick x={24} y={67} r={8.500} /></>,
  "First Output Cutting": (k) => <><path d="M10 50c14-5 24 4 38 0s26-4 40 0v22c-14-4-26 4-40 0s-24 5-38 0Z" fill={k.l} /><path d="M10 43c14-5 24 4 38 0s26-4 40 0v22c-14-4-26 4-40 0s-24 5-38 0Z" fill={k.c} /><path d="M52 54h38" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" {...round} /><Scissors x={14} y={17} s={1.080} r={12} /><Medal x={94} y={24} /></>,
  "Cutting Inspection": (k) => <>{[0, 1, 2, 3].map((i) => <path key={i} d={`M18 ${58 - i * 9}l30-10 34 10-30 11Z`} fill={i % 2 ? k.l : k.c} stroke="#fff" strokeWidth="1.500" />)}
    <path d="M33 26v36M66 27v36" stroke={GOLD} strokeWidth="4" /><g><path d="M66 41l10 4v18H58V45Z" fill="#fff" stroke={INK} strokeWidth="1.600" /><circle cx="67" cy="46" r="1.600" fill={INK} /><path d="M62 52h10M62 57h7" stroke={k.c} strokeWidth="2" {...round} /></g><Lens x={88} y={31} r={14} /><path d="m82.500 31 4 4.300 7.500-8.500" fill="none" stroke={GREEN} strokeWidth="3.400" {...round} /></>,
  "First Output Printing Embroidery": (k) => <><Shirt x={18} y={11} s={1.750} fill={k.l} line={k.c} /><circle cx="46" cy="44" r="10" fill={k.c} /><path d="M46 34a10 10 0 0 1 0 20Z" fill={k.d} />
    <g stroke={GOLD} strokeWidth="2" {...round}><path d="M59 36l4 4m0-4-4 4M59 44l4 4m0-4-4 4M59 52l4 4m0-4-4 4" /></g><Medal x={96} y={27} /></>,
  "Printing Inspection": (k) => <><Shirt x={12} y={14} s={1.650} fill="#fff" line={k.c} /><path d="M13 2 4 6.500 0 16.500l7 3 2.500-3.500V34a1.500 1.500 0 0 0 1.500 1.500h18a1.500 1.500 0 0 0 1.500-1.500V16l2.500 3.500 7-3L36 6.500 27 2c-1.200 3.200-3.800 4.800-7 4.800S14.200 5.200 13 2Z" transform="translate(12 14) scale(1.650)" fill="none" stroke={k.c} strokeWidth="1.300" />
    <g fill="none"><circle cx="39" cy="42" r="8.500" fill="#22b8e6" /><circle cx="51" cy="42" r="8.500" fill="#f0479b" /><circle cx="45" cy="52" r="8.500" fill="#fbd12e" /></g>
    <At x={74} y={8} r={8}><rect width="34" height="11" rx="3" fill={k.d} /><path d="M3 11h28l-3 8H6Z" fill={GOLD} /></At><path d="M72 31c10 3 22 5 32 5v8c-11 0-23-2-33-5Z" fill={k.c} /><Lens x={85} y={56} r={11.500} /></>,
  "Embroidery Inspection": (k) => <><circle cx="48" cy="45" r="32" fill={KRAFT} /><circle cx="48" cy="45" r="27" fill="#fff" /><rect x="42" y="8" width="12" height="7" rx="2" fill={KRAFT_D} />
    <g fill={k.c}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="48" cy="33" rx="6" ry="9" transform={`rotate(${a} 48 45)`} />)}</g><g stroke="#fff" strokeWidth="1.300" opacity=".75">{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M45 30h6M44.500 33h7M45 36h6" transform={`rotate(${a} 48 45)`} />)}</g><circle cx="48" cy="45" r="4.500" fill={GOLD} />
    <path d="M57 57c14 9 26-4 31-24" fill="none" stroke={k.c} strokeWidth="1.800" strokeDasharray="4 2.500" /><path d="m84 40 13-30" stroke={INK} strokeWidth="3.200" {...round} /><path d="m95 15 1.200-2.800" stroke="#fff" strokeWidth="1.300" {...round} /><Tick x={95} y={64} r={10} /></>,
  "QA Printing Embroidery": (k) => <><Shirt x={12} y={18} s={1.500} fill={k.l} line={k.c} /><Shirt x={24} y={10} s={1.700} fill={k.c} /><path d="m58 30 3.600 7.400 8.100 1-6 5.600 1.500 8-7.200-4-7.200 4 1.500-8-6-5.600 8.100-1Z" fill="#fff" /><Shield x={93} y={54} s={1.450} /></>,
  "First Output Sewing": (k) => <><Machine x={12} y={22} s={1.250} k={k} /><path d="M10 62c10-4 20 2 30-1" stroke={k.l} strokeWidth="5" fill="none" {...round} /><path d="M38 17c4-8 12-8 14-2" fill="none" stroke={GOLD} strokeWidth="1.600" /><Medal x={97} y={25} /></>,
  "QC End Line Checking": (k) => <><rect x="6" y="58" width="108" height="12" rx="6" fill={INK} />{[14, 37, 60, 83, 106].map((x) => <circle key={x} cx={x} cy="64" r="3.200" fill="#93a4bf" />)}
    <Shirt x={8} y={25} s={0.850} fill={k.c} /><Shirt x={43} y={25} s={0.850} fill={k.l} line={k.c} /><Shirt x={78} y={25} s={0.850} fill={k.c} /><Tick x={25} y={20} r={7} /><Cross x={60} y={20} r={7} /><Tick x={95} y={20} r={7} /></>,
  "Inline Auditor": (k) => <>{[0, 1, 2].map((i) => <g key={i}><Machine x={5 + i * 38} y={36} s={0.580} k={i === 1 ? { c: "#f08a24", d: "#b45309" } : k} /></g>)}
    <path d="M30 70h12m-3.500-3.500L42 70l-3.500 3.500M68 70h12m-3.500-3.500L80 70l-3.500 3.500" fill="none" stroke={INK} strokeWidth="2" {...round} /><Tick x={21} y={22} r={7} /><Tick x={98} y={22} r={7} /><Lens x={59} y={20} r={13} /><path d="M59 13v7.500" stroke="#d97706" strokeWidth="4" {...round} /><circle className="solid" cx="59" cy="26" r="1.500" /></>,
  "Internal Roaming QC (IRQC)": (k) => <><path d="M16 70c-4-24 20-14 26-30s20-26 32-14 6 26 32 16" fill="none" stroke={k.c} strokeWidth="3" strokeDasharray="1 6.500" {...round} />
    {[[16, 62, GREEN], [44, 30, GREEN], [104, 32, RED]].map(([x, y, f], i) => <g key={i}><path d={`M${x} ${y + 9}c-7-7-9-10-9-14a9 9 0 0 1 18 0c0 4-2 7-9 14Z`} fill={f} /><circle cx={x} cy={y - 5} r="3.600" fill="#fff" /></g>)}
    <Person x={72} y={41} s={1.350} fill={k.c} /><rect x="77" y="58" width="16" height="20" rx="2.500" fill={INK} /><rect x="79" y="60.500" width="12" height="14" rx="1" fill="#fff" /><path d="m81.500 67 2.500 2.600 4.500-5" fill="none" stroke={GREEN} strokeWidth="2.200" {...round} /></>,
  "Garment Check Out": (k) => <><path d="M4 18h112" stroke={INK} strokeWidth="3" {...round} />{[[6, k.l, k.c], [80, k.c, "#fff"]].map(([x, f, l]) => <g key={x}><path d={`M${x + 17} 29v-5c0-3 4-2 4-5`} fill="none" stroke={INK} strokeWidth="1.800" {...round} /><Shirt x={x} y={27} s={0.850} fill={f} line={l} /></g>)}
    <rect x="45" y="8" width="30" height="66" rx="5" fill={GREEN} /><rect x="50" y="24" width="20" height="50" rx="2" fill="#fff" opacity=".9" /><path d="m54.500 15.500 3.800 4 7-8" fill="none" stroke="#fff" strokeWidth="3" {...round} /><path d="M53 48h13m-5-5.500 5.500 5.500-5.500 5.500" fill="none" stroke={GREEN} strokeWidth="3.400" {...round} /><path d="M8 70h30M82 70h30" stroke={k.l} strokeWidth="3" {...round} /></>,
  "20pcs QA Audit": (k) => <>{Array.from({ length: 20 }, (_, i) => <Shirt key={i} x={8 + (i % 5) * 15.5} y={9 + Math.floor(i / 5) * 17} s={0.340} fill={i === 13 ? RED : k.c} />)}
    <rect x="85" y="11" width="29" height="20" rx="6" fill={k.d} /><text x="99.500" y="26.200" textAnchor="middle" fontSize="15" fontWeight="800" className="solid" fontFamily="Inter, Arial, sans-serif" data-no-i18n>20</text><Shield x={99} y={56} s={1.150} /></>,
  "Finishing Inspection": (k) => <><Shirt x={26} y={9} s={1.750} fill={k.c} /><path d="M61 22v48" stroke="#fff" strokeWidth="1.200" opacity=".6" />{[32, 43, 54].map((y) => <circle key={y} cx="61" cy={y} r="2" fill="#fff" />)}<rect x="56.500" y="12" width="9" height="6" rx="1" fill="#fff" />
    <g fill="none" stroke={INK} strokeWidth="1.500" {...round}><path d="M66 15h28M76 58h18M46 50H24" /></g><circle cx="48" cy="50" r="4.500" fill="#7a4a1e" opacity=".75" /><Tick x={99} y={15} r={7} /><Tick x={99} y={58} r={7} /><Cross x={18} y={50} r={7} /></>,
  "Ironing Inspection": (k) => <><g fill="none" stroke={k.l} strokeWidth="3.600" {...round}><path d="M26 28c-5-5 5-8 0-14M42 24c-5-5 5-8 0-14M58 20c-4-4 4-7 0-12" /></g><path d="M12 58c4-16 18-24 38-24h34c6 0 9 3 10 8l4 16Z" fill={k.c} /><rect x="8" y="58" width="92" height="7" rx="3" fill={INK} /><path d="M45 34c0-15 7-20 20-20h12c11 0 16 6 17 20h-6.500c-.8-10-4-13.500-10.500-13.500H65c-9 0-13 3.500-13.500 13.500Z" /><circle cx="74" cy="47" r="6" fill="#fff" /><path d="m74 47 2.500-3.500" stroke={RED} strokeWidth="2" {...round} /><path d="M8 72h96" stroke={k.l} strokeWidth="5" {...round} /><Tick x={104} y={24} r={9} /></>,
  "Humidity Aquaboy Checking": (k) => <><Shirt x={8} y={12} s={1.600} fill={k.l} line={k.c} />{[28, 43, 58].map((y) => <g key={y}><path d={`M40 ${y - 6}c4 4.500 5 6.500 5 8.500a5 5 0 0 1-10 0c0-2 1-4 5-8.500Z`} fill="#1d9bf0" /><path d={`M47 ${y + 1}H72`} stroke={INK} strokeWidth="1.300" strokeDasharray="2 2" /></g>)}
    <rect x="72" y="8" width="38" height="68" rx="7" fill={INK} /><rect x="77" y="13" width="28" height="42" rx="3" fill="#dff7f2" />{[[20, 20, GREEN], [34, 16, GREEN], [48, 24, RED]].map(([y, w, f]) => <g key={y}><rect x="79" y={y - 3} width="24" height="6" rx="3" fill="#fff" /><rect x="79" y={y - 3} width={w} height="6" rx="3" fill={f} /></g>)}<circle cx="91" cy="65" r="5.500" fill={k.c} /></>,
  "Offline Audit": (k) => <><path d="M44 8h32l8 15H36Z" fill={GOLD} /><path d="M36 23h48l12 33H24Z" fill={GOLD} opacity=".22" /><Shirt x={33} y={26} s={1.050} fill={k.c} /><path d="M6 60h108v6H6Z" fill={INK} /><path d="M16 66v12M104 66v12" stroke={INK} strokeWidth="4" {...round} /><Clip x={82} y={22} k={k} w={27} h={36} /><path d="M12 54h18" stroke={GOLD} strokeWidth="5" /><g stroke={INK} strokeWidth="1"><path d="M15 52v3M19 52v3M23 52v3M27 52v3" /></g></>,
  "Packing Inspection": (k) => <><path d="M24 40 10 28l26-6 10 14ZM80 40l14-12-26-6-10 14Z" fill={KRAFT_D} /><Shirt x={35} y={12} s={0.850} fill={k.l} line={k.c} /><Shirt x={35} y={19} s={0.850} fill={k.c} /><rect x="22" y="39" width="60" height="37" rx="2.500" fill={KRAFT} /><rect x="28" y="47" width="26" height="22" rx="2" fill="#fff" /><Bars x={33.500} y={50.500} h={10} /><path d="M33 65h15" stroke={INK} strokeWidth="1.600" /><path d="M62 65V54m-3.500 3.500L62 54l3.500 3.500M73 65V54m-3.500 3.500L73 54l3.500 3.500" fill="none" stroke={KRAFT_D} strokeWidth="2" {...round} /><Tick x={98} y={60} r={10} /></>,
  "QA Audit Finishing Packing": (k) => <><Shirt x={4} y={14} s={1.120} fill={k.c} /><path d="M50 36h9m-3.500-4L60 36l-4.500 4" fill="none" stroke={INK} strokeWidth="2.600" {...round} /><Box x={64} y={16} w={46} h={37} /><rect x="69" y="36" width="20" height="12" rx="1.500" fill="#fff" /><Bars x={71.500} y={38.500} h={7} /><path d="M6 62h108" stroke={k.l} strokeWidth="5" {...round} /><Shield x={60} y={62} s={1.250} /></>,
  "Fin Check": (k) => <><rect x="28" y="6" width="54" height="72" rx="7" fill={INK} /><rect x="32.500" y="11" width="45" height="59" rx="3" fill="#fff" /><rect x="32.500" y="11" width="45" height="13" rx="3" fill={k.c} /><path d="M38 17.500h18" stroke="#fff" strokeWidth="3" {...round} />
    {[0, 1, 2].map((i) => <g key={i}><Shirt x={37} y={28 + i * 14} s={0.270} fill={k.l} line={k.c} /><path d={`M52 ${33 + i * 14}h11`} stroke={k.l} strokeWidth="3" {...round} />{i === 1 ? <path d={`m68 ${30.5 + i * 14} 5 5m0-5-5 5`} stroke={RED} strokeWidth="2.400" {...round} /> : <path d={`m67.500 ${33 + i * 14} 2.300 2.400 4-4.800`} fill="none" stroke={GREEN} strokeWidth="2.400" {...round} />}</g>)}
    <circle cx="55" cy="74" r="1.800" fill="#fff" /><path d="M88 74c-6-9-9-13-6-15 2-1.500 4 1 6 4V43c0-5 7-5 7 0v12c5-1 13 0 13 7v14Z" fill="#f0b98d" stroke="#fff" strokeWidth="1.800" /></>,
  "Pre Final Inspection": (k) => <><Box x={12} y={43} w={32} h={29} /><Box x={46} y={43} w={32} h={29} /><Box x={12} y={12} w={32} h={29} /><rect x="47" y="13" width="30" height="27" rx="2" fill="none" stroke={KRAFT_D} strokeWidth="1.800" strokeDasharray="4 3" /><circle cx="95" cy="58" r="15" fill="#fff" stroke={k.c} strokeWidth="3.500" /><path d="M95 49v9l6 4" fill="none" stroke={INK} strokeWidth="2.800" {...round} /><Lens x={63} y={28} r={13} /><path d="M57 28h12" stroke={k.c} strokeWidth="3" {...round} /></>,
  "Final Inspection": (k) => <><Box x={10} y={34} w={46} h={39} /><rect x="16" y="54" width="20" height="13" rx="1.500" fill="#fff" /><Bars x={18.500} y={56.500} h={8} /><Lens x={43} y={27} r={13} /><Shirt x={35} y={20} s={0.400} fill={k.c} />
    <path d="M84 14v62" stroke={INK} strokeWidth="4" {...round} /><path d="M72 12h30l9 9-9 9H72Z" fill={GREEN} /><path d="m82 21 4 4.200 7.500-8.500" fill="none" stroke="#fff" strokeWidth="3.200" {...round} /><path d="M100 36H70l-9 9 9 9h30Z" fill={RED} /><path d="M80 41v8M88 41v8" stroke="#fff" strokeWidth="3.600" {...round} /></>,
  "Buyer Final Inspection": (k) => <><Person x={34} y={27} s={1.850} fill={INK} hair="#7a4a1e" /><path d="m30 45 4 4 4-4 1.500 3-5.500 5-5.500-5Z" fill="#fff" /><path d="m34 50 3 5-3 16-3-16Z" fill={k.c} /><rect x="58" y="16" width="46" height="58" rx="4" fill="#fff" stroke={k.c} strokeWidth="2.500" /><Shirt x={65} y={22} s={0.480} fill={k.c} /><Lines x={88} y={26} w={10} n={3} gap={6} c={k.l} />
    <path d="M65 63c4-10 8-10 8-3s5 3 7-2 4 3 8 1" fill="none" stroke={INK} strokeWidth="2.200" {...round} /><path d="M65 68h32" stroke={k.l} strokeWidth="1.800" /><Tick x={102} y={55} r={9.500} /></>,
  "First Output Tracker": (k) => <><path d="M17 58h86" stroke={k.l} strokeWidth="7" {...round} /><path d="M17 58h60" stroke={GREEN} strokeWidth="7" {...round} />{[17, 46, 75].map((x, i) => (i < 2 ? <Tick key={x} x={x} y={58} r={8.500} /> : <g key={x}><circle cx={x} cy={58} r="8.500" fill={GOLD} /><circle cx={x} cy={58} r="3" fill="#fff" /></g>))}<circle cx="103" cy="58" r="8.500" fill="#fff" stroke={k.l} strokeWidth="3" />
    <Scissors x={6} y={20} s={0.500} /><Machine x={34} y={21} s={0.450} k={k} /><Shirt x={62} y={14} s={0.680} fill={k.c} /><Box x={92} y={22} w={22} h={18} /></>,
  "Master Dashboard": (k) => <><rect x="12" y="7" width="96" height="58" rx="6" fill={INK} /><rect x="17" y="12" width="86" height="48" rx="3" fill="#fff" /><path d="M52 65h16l3 9H49Z" fill={INK} /><path d="M42 76h36" stroke={INK} strokeWidth="4" {...round} />
    {[[23, 14], [31, 22], [39, 18], [47, 28]].map(([x, h], i) => <rect key={x} x={x} y={54 - h} width="5.500" height={h} rx="1.500" fill={i === 3 ? GREEN : k.c} />)}<circle cx="79" cy="29" r="9.500" fill="none" stroke={k.l} strokeWidth="5.500" /><path d="M79 19.500V29l8 5" fill="none" stroke={k.c} strokeWidth="2" {...round} /><path d="m62 53 8-5 8 3 9-7 9 2" fill="none" stroke={GOLD} strokeWidth="2.600" {...round} /></>,
  "Report Filing Agent": (k) => <><rect x="50" y="8" width="32" height="42" rx="3" fill="#fff" stroke={k.l} strokeWidth="1.500" transform="rotate(8 66 29)" /><rect x="38" y="6" width="32" height="42" rx="3" fill="#fff" stroke={k.c} strokeWidth="1.800" /><path d="M44 27v-7M50 27V15M56 27v-9M62 27v-5" stroke={k.c} strokeWidth="3.600" {...round} /><Lines x={44} y={34} w={20} n={2} c={k.l} /><path d="M18 44h84v28a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4Z" fill={k.c} /><path d="M18 44h84v7H18Z" fill={k.d} /><rect x="47" y="58" width="26" height="8" rx="3" fill="#fff" /><Tick x={98} y={30} r={9.500} /></>,
  "Customer CAP": (k) => <><path d="M10 12h42a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H31l-10 9v-9H10a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5Z" fill={RED} /><path d="M31 19v10" stroke="#fff" strokeWidth="5" {...round} /><circle className="solid" cx="31" cy="36" r="2" /><path d="M62 25c9-5 17-4 24 1m-1-6.500 1.500 7-7 .8" fill="none" stroke={INK} strokeWidth="2.800" {...round} />
    <circle cx="88" cy="52" r="23" fill={k.l} /><path d="M99 40a9.500 9.500 0 0 0-12.500 11.500L74 64a4.500 4.500 0 0 0 6.300 6.300L93 58a9.500 9.500 0 0 0 11.500-12.500l-5.800 5.800-5.600-1.200-1-5.400Z" fill={k.d} /><Tick x={50} y={65} r={10} /></>,
  "Supplier Evaluation": (k) => <><path d="M10 24a3 3 0 0 1 3-3h43a3 3 0 0 1 3 3v29H10Z" fill={k.c} /><path d="M59 31h14l11 12v10H59Z" fill={k.d} /><path d="M64 35.500h7l6.500 7.500H64Z" fill="#fff" opacity=".85" /><Shirt x={22} y={25} s={0.620} fill="#fff" line={k.c} /><path d="M8 55h78" stroke={INK} strokeWidth="3.400" {...round} />{[26, 71].map((x) => <g key={x}><circle cx={x} cy="57" r="7.500" fill={INK} /><circle cx={x} cy="57" r="2.800" fill="#fff" /></g>)}
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d="m0-6 1.800 3.800 4.200.5-3.100 2.900.8 4.200L0 3.300l-3.700 2.100.8-4.200L-6-1.700l4.200-.5Z" transform={`translate(${101} ${14 + (4 - i) * 14}) scale(1.080)`} className={i < 4 ? "solid" : undefined} />)}</>,
};
// other names the same modules go by
const ALIAS = { "First Output Finishing And Packing": "First Output Tracker", Dashboard: "Master Dashboard", Report: "Report Filing Agent", "Customer Complaint CAP": "Customer CAP" };

const STAGE_OF = {
  "Pre Production": ["QC File", "Pre Production Meeting"],
  Cut: ["Cutting Panel Inspection", "First Output Cutting", "Cutting Inspection"],
  Decoration: ["First Output Printing Embroidery", "Printing Inspection", "Embroidery Inspection", "QA Printing Embroidery"],
  Sewing: ["First Output Sewing", "QC End Line Checking", "Inline Auditor", "Internal Roaming QC (IRQC)", "Garment Check Out", "20pcs QA Audit"],
  "Finishing & Packing": ["Finishing Inspection", "Ironing Inspection", "Humidity Aquaboy Checking", "Offline Audit", "Packing Inspection", "QA Audit Finishing Packing"],
  "Final Inspection": ["Fin Check", "Pre Final Inspection", "Final Inspection", "Buyer Final Inspection"],
};
const stageName = (t) => Object.keys(STAGE_OF).find((s) => STAGE_OF[s].includes(t)) || "Reporting & Compliance";
export const stageOf = (title) => STAGES[stageName(ALIAS[title] || title)];

/** What the module does for the user, in a few words (shown under its name on the QC Work Space). */
export const QC_LINES = {
  "QC File": "All order papers in one place",
  "Pre Production Meeting": "Agree the risks before bulk starts",
  "Cutting Panel Inspection": "Cut panels against the pattern",
  "First Output Cutting": "Approve the first cut before bulk",
  "Cutting Inspection": "Check shape, shade and number",
  "First Output Printing Embroidery": "Approve the first print or stitch",
  "Printing Inspection": "Check print colour and place",
  "Embroidery Inspection": "Check stitches, front and back",
  "QA Printing Embroidery": "QA decides on each decorated lot",
  "First Output Sewing": "Check the first pieces off the line",
  "QC End Line Checking": "Every garment: pass or repair",
  "Inline Auditor": "Find where defects are made",
  "Internal Roaming QC (IRQC)": "Walk line to line, catch issues early",
  "Garment Check Out": "Only passed pieces go to finishing",
  "20pcs QA Audit": "QA audits 20 pieces from a line",
  "Finishing Inspection": "Check stains, trims, labels and size",
  "Ironing Inspection": "No scorch, no shine, good shape",
  "Humidity Aquaboy Checking": "Moisture at top, middle, bottom",
  "Offline Audit": "Audit garments away from the line",
  "Packing Inspection": "Check sizes, barcode and carton",
  "QA Audit Finishing Packing": "Finishing and packing, one audit",
  "Fin Check": "Record the final check on a tablet",
  "Pre Final Inspection": "Find problems before the final",
  "Final Inspection": "Decide: release or hold",
  "Buyer Final Inspection": "The buyer's inspector signs off",
  "First Output Tracker": "Follow the first output step by step",
  "Master Dashboard": "All quality figures on one screen",
  "Report Filing Agent": "Every inspection report, filed",
  "Customer CAP": "From complaint to fixed",
  "Supplier Evaluation": "Score every supplier",
};

/** Stage names the site word lists get wrong ("Cut" as "has been cut"). */
const STAGE_NAMES = { Cut: { vi: "Cắt", tl: "Paggupit", ms: "Pemotongan" } };
export const stageLabel = (label, language) => STAGE_NAMES[label]?.[language];

/** Khmer and Chinese names (Vietnamese, Filipino and Malay only where the site word lists are wrong). */
export const QC_NAMES = {
  "QC File": ["ឯកសារ QC", "QC 文件"],
  "Pre Production Meeting": ["កិច្ចប្រជុំមុនផលិតកម្ម", "产前会议"],
  "Cutting Panel Inspection": ["ការត្រួតពិនិត្យបន្ទះកាត់", "裁片检验"],
  "First Output Cutting": ["ការកាត់ចេញដំបូង", "首件裁剪"],
  "Cutting Inspection": ["ការត្រួតពិនិត្យការកាត់", "裁剪检验"],
  "First Output Printing Embroidery": ["ការបោះពុម្ព និងប៉ាក់ចេញដំបូង", "首件印花刺绣"],
  "Printing Inspection": ["ការត្រួតពិនិត្យការបោះពុម្ព", "印花检验"],
  "Embroidery Inspection": ["ការត្រួតពិនិត្យការប៉ាក់", "刺绣检验"],
  "QA Printing Embroidery": ["QA បោះពុម្ព និងប៉ាក់", "QA 印花刺绣"],
  "First Output Sewing": ["ការដេរចេញដំបូង", "首件缝制"],
  "QC End Line Checking": ["ការត្រួតពិនិត្យចុងខ្សែ", "尾线质检"],
  "Inline Auditor": ["សវនករនៅក្នុងខ្សែ", "在线审核员"],
  "Internal Roaming QC (IRQC)": ["QC ចល័តផ្ទៃក្នុង", "内部巡检 QC"],
  "Garment Check Out": ["ផ្ទេរសម្លៀកបំពាក់ចេញ", "成衣交接"],
  "20pcs QA Audit": ["សវនកម្ម QA ២០ ដុំ", "20 件 QA 审核"],
  "Finishing Inspection": ["ការត្រួតពិនិត្យការបញ្ចប់", "后整检验"],
  "Ironing Inspection": ["ការត្រួតពិនិត្យអ៊ុត", "熨烫检验"],
  "Humidity Aquaboy Checking": ["ការត្រួតពិនិត្យសំណើម Aquaboy", "Aquaboy 湿度检查"],
  "Offline Audit": ["សវនកម្មក្រៅខ្សែ", "离线审核"],
  "Packing Inspection": ["ការត្រួតពិនិត្យវេចខ្ចប់", "包装检验"],
  "QA Audit Finishing Packing": ["សវនកម្ម QA បញ្ចប់ និងវេចខ្ចប់", "QA 后整包装审核"],
  "Fin Check": ["ការពិនិត្យចុងក្រោយ Fincheck", "Fincheck 终检", "Fincheck", "Fincheck", "Fincheck"],
  "Pre Final Inspection": ["ការត្រួតពិនិត្យមុនចុងក្រោយ", "终检前检验"],
  "Final Inspection": ["ការត្រួតពិនិត្យចុងក្រោយ", "最终检验"],
  "Buyer Final Inspection": ["ការត្រួតពិនិត្យចុងក្រោយដោយអ្នកទិញ", "客户最终检验"],
  "First Output Tracker": ["តាមដានការផលិតដំបូង", "首件跟踪"],
  "Master Dashboard": ["ផ្ទាំងគ្រប់គ្រងមេ", "总看板"],
  "Report Filing Agent": ["ភ្នាក់ងារដាក់របាយការណ៍", "报告归档助手"],
  "Customer CAP": ["CAP អតិថិជន", "客户 CAP"],
  "Supplier Evaluation": ["ការវាយតម្លៃអ្នកផ្គត់ផ្គង់", "供应商评估"],
};

/** `wide` fills its parent (the QC Work Space cards); without it the picture is the 115 px square the module headers scale down. */
export default function YQMSProcessIcon({ title, wide = false }) {
  const name = ALIAS[title] || title;
  const { c } = stageOf(title);
  const scene = SCENES[name] || SCENES["QC File"];
  return (
    <span className={`qcpic ${wide ? "block w-full" : "flex h-[115px] w-[115px] items-center overflow-hidden rounded-2xl bg-white"}`} style={wide ? undefined : { "--qc": c }} aria-hidden="true" data-qcpic>
      <svg viewBox="0 0 120 84" className={wide ? "mx-auto block h-[96px] w-full" : "block h-auto w-full"} fill="none">{scene({ c, d: c, l: c })}</svg>
    </span>
  );
}

/** Light = white cards, Dark = border only (Gamini 2026-12-29). Remembered on the device; starts in Light. */
export function useQCTheme() {
  const [dark, setDark] = useState(() => { try { return localStorage.getItem("qc-theme") === "dark"; } catch (e) { return false; } });
  const change = (v) => { setDark(v); try { localStorage.setItem("qc-theme", v ? "dark" : "light"); } catch (e) { /* storage blocked: the choice lasts until the page closes */ } };
  return [dark, change];
}
export function QCThemeSwitch({ dark, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" className="qc-switch" onClick={() => onChange(!dark)}>
      <span className={dark ? "" : "on"}>Light</span>
      <i aria-hidden="true"><b>{dark ? <Moon size={13} /> : <Sun size={13} />}</b></i>
      <span className={dark ? "on" : ""}>Dark</span>
    </button>
  );
}

/** One card of the QC Work Space: border and picture in the colour of the stage; the name and what the module does,
 *  only in the language chosen at the top (Gamini 2026-12-29). */
export function QCCard({ title, onClick }) {
  const { translateModuleTitle, language } = useTranslation();
  const { c, n } = stageOf(title);
  const own = QC_NAMES[title]?.[["km", "zh", "vi", "tl", "ms"].indexOf(language)];
  return (
    <button type="button" className="qc-card" style={{ "--qc-c": c, "--qc-n": n }} onClick={onClick} data-qctitle={title}>
      <YQMSProcessIcon title={title} wide />
      {own ? <span key="own" className="qc-b" data-qcname data-no-i18n>{own}</span> : <span key="site" className="qc-b" data-qcname>{translateModuleTitle(title)}</span>}
      {QC_LINES[title] && <span className="qc-z">{QC_LINES[title]}</span>}
    </button>
  );
}
