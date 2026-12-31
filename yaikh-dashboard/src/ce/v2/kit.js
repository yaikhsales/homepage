// CE v2 kit — the shared look of the CE Dashboard V2 sub-module screens (light page, white title strip,
// small coloured section chips, white cards) and the training demo's made-up factory data: TEST FACTORY
// CO LTD, YA… styles from the YPI tech-pack orders, invented operators and IE engineers. Nothing here is
// a real person, buyer or figure. Written with React.createElement like the other CE screens.
import React, { useEffect, useRef, useState } from "react";
import { NavCover, useScreenTop } from "../../components/ScreenTop";
import { useCeI18n } from "./ceI18n";

export const h = React.createElement;
export const KM = { fontFamily: "'Khmer OS Battambang', Inter, 'Noto Sans Khmer', sans-serif" };
export const FONT = "'Khmer OS Battambang', Poppins, Inter, system-ui, sans-serif";

// ---------------------------------------------------------------------------------------------------
// page shell in the demo theme (like the YQMS / MRP hubs): dark navy page, white title (Khmer above),
// the screen itself on a light rounded panel; table headers, card tops and dark buttons take the colour of
// the module's CE column (Standard Time blue · Production green · People purple · Machine amber). The top-bar
// language flags translate every interface word (useCeI18n). PA aware.
const COLUMN_OF = {
  "operation-video": "blue", "standard-time-library": "blue", settings: "orange",
  "product-development": "emerald", "garment-analysis": "emerald", "operation-breakdown": "emerald", "line-balancing": "emerald", "style-costing": "emerald", "cost-centers": "emerald", cpm: "emerald",
  productivity: "violet", "team-performance": "violet", "skill-inventory": "violet", "learning-curve": "violet", downtimes: "violet",
  "machine-allocation": "amber", "machine-layout": "amber", "machine-inventory": "amber", "line-plan": "amber", "machine-requirement": "amber",
};
export const TONE_HEX = { blue: "#2563eb", emerald: "#059669", violet: "#7c3aed", amber: "#d97706", orange: "#ea580c" };
export const ceTone = () => {
  const m = (typeof window !== "undefined" ? window.location.pathname : "").match(/\/ce\/([a-z-]+)/);
  return (m && COLUMN_OF[m[1]]) || "blue";
};
const THEME_CSS = (hex) => `
.ce-theme thead tr, .ce-theme thead th { background: ${hex} !important; color: #fff !important; }
.ce-theme thead th * { color: #fff !important; }
.ce-theme button.bg-gray-900 { background: ${hex} !important; border-color: ${hex} !important; }
.ce-theme .ce-card-top { border-top: 4px solid ${hex}; }
`;
export const Shell = ({ km, title, wide, children }) => {
  const [topRef, topPad] = useScreenTop();
  useCeI18n(topRef);
  const hex = TONE_HEX[ceTone()];
  return h(
    "div",
    { ref: topRef, style: { paddingTop: topPad, fontFamily: FONT }, className: "ce-theme yai-pa-aware min-h-screen bg-[#0f172a] text-gray-900 pb-12" },
    h("style", null, "body.yai-pa-open .yai-pa-aware { padding-right: 484px; } @media (max-width: 767px) { body.yai-pa-open .yai-pa-aware { padding-right: 0; } }" + THEME_CSS(hex)),
    h(NavCover),
    h("div", { className: "px-4 md:px-6 pt-4 pb-3" },
      h("div", { className: (wide ? "" : "max-w-none mx-auto ") + "flex items-center gap-3" },
        h("span", { className: "w-1.5 self-stretch rounded-full", style: { background: hex } }),
        h("div", null,
          km && h("div", { className: "text-[12px] text-slate-300 leading-none mb-1", style: KM }, km),
          h("div", { className: "text-[21px] font-bold text-white leading-tight" }, title)))),
    h("div", { className: wide ? "px-2 md:px-4" : "max-w-none mx-auto px-2 md:px-4" },
      h("div", { className: "rounded-[15px] bg-slate-50 shadow-[0_10px_30px_rgba(0,0,0,0.25)] p-3 md:p-5" }, children))
  );
};

// a small rounded label like "● CE STANDARD TIME · OPERATION VIDEO"
const TONES = {
  blue: "text-blue-700 bg-blue-50 border-blue-200", green: "text-emerald-700 bg-emerald-50 border-emerald-200", amber: "text-amber-700 bg-amber-50 border-amber-200",
  violet: "text-violet-700 bg-violet-50 border-violet-200", orange: "text-orange-700 bg-orange-50 border-orange-200", gray: "text-gray-600 bg-gray-50 border-gray-200",
  red: "text-red-700 bg-red-50 border-red-200", sky: "text-sky-700 bg-sky-50 border-sky-200",
};
export const Chip = ({ tone = "blue", dot, children, className = "" }) =>
  h("span", { className: "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase " + (TONES[tone] || TONES.blue) + " " + className },
    dot && h("span", { className: "w-1.5 h-1.5 rounded-full bg-current" }), children);

export const Heading = ({ chip, chipTone, km, title, sub, right }) =>
  h("div", { className: "flex flex-wrap items-end justify-between gap-3 mb-4" },
    h("div", { className: "min-w-0" },
      chip && h(Chip, { tone: chipTone, dot: true }, chip),
      km && h("div", { className: "mt-2 text-[12px] text-gray-500", style: KM }, km),
      h("h1", { className: "text-[22px] md:text-[24px] font-extrabold text-gray-900 leading-tight " + (km ? "" : "mt-2") }, title),
      sub && h("p", { className: "mt-1 text-[13px] text-gray-600 max-w-3xl" }, sub)),
    right || null);

export const Card = ({ title, sub, right, children, className = "", pad = true }) =>
  h("section", { className: "ce-card-top rounded-xl border border-gray-200 bg-white shadow-sm " + (pad ? "p-4 " : "") + className },
    (title || right) && h("div", { className: "flex flex-wrap items-start justify-between gap-2 " + (pad ? "mb-3" : "px-4 py-3 border-b border-gray-100") },
      h("div", null, title && h("div", { className: "text-[15px] font-semibold text-gray-900" }, title), sub && h("div", { className: "text-[11px] text-gray-500" }, sub)),
      right || null),
    children);

export const Btn = ({ tone = "white", onClick, children, title, disabled, small }) => {
  const t = {
    white: "bg-white border-gray-300 text-gray-700 hover:bg-gray-50", dark: "bg-gray-900 border-gray-900 text-white hover:bg-gray-800",
    orange: "bg-orange-500 border-orange-500 text-white hover:bg-orange-600", green: "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700",
    blue: "bg-blue-600 border-blue-600 text-white hover:bg-blue-700", red: "bg-red-600 border-red-600 text-white hover:bg-red-700",
    ghost: "bg-transparent border-transparent text-blue-600 hover:underline",
  }[tone];
  return h("button", { type: "button", onClick, title, disabled, className: "inline-flex items-center gap-1 rounded-md border font-semibold whitespace-nowrap disabled:opacity-50 " + (small ? "px-2 py-1 text-[11px] " : "px-3 py-1.5 text-[12px] ") + t }, children);
};

export const Input = (props) => h("input", { ...props, className: "w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-200 " + (props.className || "") });
export const Select = ({ value, onChange, options, className = "" }) =>
  h("select", { value, onChange: (e) => onChange(e.target.value), className: "rounded-md border border-gray-300 bg-white px-2 py-1.5 text-[13px] " + className },
    options.map((o) => (typeof o === "string" ? h("option", { key: o, value: o }, o) : h("option", { key: o.value, value: o.value }, o.label))));

/** With `height` the table scrolls in its own box under a fixed header, and `onEnd` is called when its last lines come near. */
export const Table = ({ cols, rows, empty = "No records", onRow, dense, height, onEnd }) =>
  h("div", { className: height ? "overflow-auto" : "overflow-x-auto", style: height ? { maxHeight: height } : undefined, onScroll: onEnd ? (e) => { const b = e.currentTarget; if (b.scrollHeight - b.scrollTop - b.clientHeight < 600) onEnd(); } : undefined },
    h("table", { className: "w-full text-left text-[12.5px]" },
      h("thead", { className: height ? "sticky top-0 z-10" : "" }, h("tr", { className: "text-[10.5px] uppercase tracking-wide" }, cols.map((c) => h("th", { key: c.key, className: "px-3 py-2 font-semibold whitespace-nowrap " + (c.right ? "text-right" : "") }, c.label)))),
      h("tbody", null,
        rows.length === 0 ? h("tr", null, h("td", { colSpan: cols.length, className: "px-3 py-8 text-center text-gray-400" }, empty))
          : rows.map((r, i) => h("tr", { key: r.id || i, onClick: onRow ? () => onRow(r) : undefined, className: "border-t border-gray-100 " + (onRow ? "cursor-pointer hover:bg-blue-50/40" : "") },
            cols.map((c) => h("td", { key: c.key, className: (dense ? "px-3 py-1.5 " : "px-3 py-2.5 ") + "align-middle " + (c.right ? "text-right tabular-nums" : "") }, c.render ? c.render(r) : r[c.key])))))));

export const Modal = ({ open, onClose, title, children, width = 560 }) =>
  !open ? null : h("div", { className: "yai-pa-popup fixed inset-0 z-[80] bg-black/40 flex items-start md:items-center justify-center p-3 overflow-y-auto", onClick: onClose },
    h("div", { className: "w-full rounded-xl bg-white shadow-xl", style: { maxWidth: width }, onClick: (e) => e.stopPropagation() },
      h("div", { className: "flex items-center justify-between rounded-t-xl px-4 py-3 text-white", style: { background: TONE_HEX[ceTone()] } }, h("div", { className: "text-[15px] font-semibold" }, title), h("button", { onClick: onClose, className: "text-white/80 hover:text-white text-lg leading-none", "aria-label": "Close" }, "×")),
      h("div", { className: "p-4" }, children)));

// a short toast for demo-only actions ("saved in the demo", "not in the training demo")
export const useToast = () => {
  const [msg, setMsg] = useState("");
  const t = useRef(null);
  const show = (m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(""), 2600); };
  useEffect(() => () => clearTimeout(t.current), []);
  const node = msg ? h("div", { className: "fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] rounded-lg bg-gray-900 text-white text-[12px] px-4 py-2 shadow-lg" }, msg) : null;
  return [show, node];
};

export const useWidth = (ref) => {
  const [w, setW] = useState(1200);
  useEffect(() => {
    const el = ref.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  return w;
};

// ---------------------------------------------------------------------------------------------------
// demo data — TEST FACTORY CO LTD (all invented)
export const FACTORY = "TEST FACTORY CO LTD";
export const ORDERS = ["YAIAA59", "YAIBB37", "YAICC22", "YAIDD20", "YAIAA80", "YAIBB41"];
export const IE_TEAM = ["IE Dara", "IE Sreyleak", "IE Vuthy", "IE Malis"];
export const OPERATORS = ["Chan Sophea", "Keo Dalin", "Lim Rachana", "Sok Pisey", "Heng Bopha", "Mao Sreynich", "Touch Vanna", "Pich Kanha", "Ros Channa", "Seng Leakhena"];
export const MACHINES = [
  { code: "SNLS", name: "Single Needle Lockstitch (SNLS)" }, { code: "OL4", name: "4-Thread Overlock" }, { code: "FL", name: "Flatlock (Coverstitch)" },
  { code: "BT", name: "Bartack" }, { code: "BH", name: "Button Hole" }, { code: "BS", name: "Button Sew" }, { code: "HP", name: "Heat Press" }, { code: "MAN", name: "Manual / Table" },
];
export const GARMENTS = ["T-Shirt", "Polo", "Hoodie", "Jogger", "Leggings", "Jacket"];
export const PARTS = ["Front", "Back", "Sleeve", "Collar", "Neck", "Placket", "Pocket", "Hood", "Waistband", "Hem", "Cuff", "Label"];

// the standard operations (ST Ops) — code, operation, machine, garment, part, SMV (min)
export const ST_OPS = [
  ["OP-0001", "Shoulder join", "OL4", "T-Shirt", "Front", 0.32], ["OP-0002", "Neck rib attach", "OL4", "T-Shirt", "Neck", 0.41],
  ["OP-0003", "Neck top-stitch", "FL", "T-Shirt", "Neck", 0.36], ["OP-0004", "Main label attach", "SNLS", "T-Shirt", "Label", 0.22],
  ["OP-0005", "Sleeve attach", "OL4", "T-Shirt", "Sleeve", 0.58], ["OP-0006", "Side seam", "OL4", "T-Shirt", "Back", 0.62],
  ["OP-0007", "Sleeve hem", "FL", "T-Shirt", "Sleeve", 0.34], ["OP-0008", "Bottom hem", "FL", "T-Shirt", "Hem", 0.38],
  ["OP-0009", "Topstitch back piece", "SNLS", "T-Shirt", "Back", 0.48], ["OP-0010", "Attach collar", "SNLS", "Polo", "Collar", 0.71],
  ["OP-0011", "Placket make", "SNLS", "Polo", "Placket", 0.66], ["OP-0012", "Placket attach", "SNLS", "Polo", "Placket", 0.82],
  ["OP-0013", "Button hole x3", "BH", "Polo", "Placket", 0.27], ["OP-0014", "Button sew x3", "BS", "Polo", "Placket", 0.25],
  ["OP-0015", "Kangaroo pocket attach", "SNLS", "Hoodie", "Pocket", 0.94], ["OP-0016", "Hood join", "OL4", "Hoodie", "Hood", 0.55],
  ["OP-0017", "Hood attach", "OL4", "Hoodie", "Hood", 0.73], ["OP-0018", "Cuff attach", "OL4", "Hoodie", "Cuff", 0.46],
  ["OP-0019", "Waistband attach", "OL4", "Jogger", "Waistband", 0.68], ["OP-0020", "Elastic insert", "SNLS", "Jogger", "Waistband", 0.52],
  ["OP-0021", "Side pocket set", "SNLS", "Jogger", "Pocket", 0.88], ["OP-0022", "Bartack pocket ends", "BT", "Jogger", "Pocket", 0.18],
  ["OP-0023", "Inseam", "OL4", "Leggings", "Back", 0.51], ["OP-0024", "Gusset attach", "FL", "Leggings", "Back", 0.44],
  ["OP-0025", "Heat-seal logo", "HP", "Leggings", "Front", 0.21], ["OP-0026", "Zipper attach", "SNLS", "Jacket", "Front", 1.12],
  ["OP-0027", "Thread trim & check", "MAN", "T-Shirt", "Front", 0.29], ["OP-0028", "Fold and pack", "MAN", "T-Shirt", "Front", 0.33],
].map(([code, op, mc, garment, part, smv]) => ({ code, op, mc, machine: (MACHINES.find((m) => m.code === mc) || {}).name, garment, part, smv }));

// stable pseudo-random from a string (same screen for every visitor, moves with nothing)
export const hash = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 16; x = Math.imul(x, 2246822507); x ^= x >>> 13; x = Math.imul(x, 3266489909); x ^= x >>> 16; return (x >>> 0) / 4294967295; };
export const rnd = (seed, lo, hi) => lo + hash(String(seed)) * (hi - lo);
export const fmt = (v, d = 1) => (v === null || v === undefined || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
export const today = () => new Date().toISOString().slice(0, 10);
export const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
