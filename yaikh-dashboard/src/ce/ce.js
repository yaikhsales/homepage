// CE · Cost & Efficiency — the CE Dashboard V2 home, laid out like the real CE v2 dashboard: four columns
// (Standard Time · Production · People · Machine), one card per sub-module with its illustration, title,
// one-line purpose. Every card opens a working demo screen. Khmer above English. Demo data only.
// Written with React.createElement like the other simulated screens.
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NavCover, useScreenTop } from "../components/ScreenTop";
import { useCeI18n } from "./v2/ceI18n";

const h = React.createElement;

// Every card is live in the demo (Gamini 2026-12-22); no "Open →" on the cards (Gamini 2026-12-24).
export const CE_COLUMNS = [
  {
    key: "standard-time", label: "STANDARD TIME", km: "ពេលវេលាស្តង់ដារ", chip: "text-white bg-blue-600 border-blue-400",
    items: [
      { path: "operation-video", title: "Operation Video", km: "វីដេអូប្រតិបត្តិការ", sub: "Motion video capture & review", img: "operation-video.png", live: true },
      { path: "standard-time-library", title: "Standard Time Library", km: "បណ្ណាល័យពេលវេលាស្តង់ដារ", sub: "Time & motion study management", img: "standard-time.png", live: true },
      { path: "settings", title: "IE Master Settings", km: "ការកំណត់មេ IE", sub: "Parts, Operations, Machines & Specs", master: true, live: true },
    ],
  },
  {
    key: "production", label: "PRODUCTION", km: "ផលិតកម្ម", chip: "text-white bg-emerald-600 border-emerald-400",
    items: [
      { path: "product-development", title: "Product Development", km: "ការអភិវឌ្ឍផលិតផល", sub: "AI motion & SMV analysis", img: "product-development.png", live: true },
      { path: "garment-analysis", title: "Garment Analysis", km: "ការវិភាគសម្លៀកបំពាក់", sub: "AI motion & SMV analysis", img: "garment-analyse.png" },
      { path: "operation-breakdown", title: "Operation Breakdown", km: "ការបំបែកប្រតិបត្តិការ", sub: "Step-by-step operation detail", img: "operation-breakdown.png", live: true },
      { path: "line-balancing", title: "Line Balancing", km: "តុល្យភាពខ្សែផលិតកម្ម", sub: "Workstation load optimization", img: "line-balance.png", live: true },
      { path: "style-costing", title: "Style Costing", km: "ថ្លៃដើមតាមម៉ូដ", sub: "Per-style cost breakdown", img: "style-costing.png" },
      { path: "cost-centers", title: "Cost Centers", km: "មជ្ឈមណ្ឌលថ្លៃដើម", sub: "Direct / indirect cost analysis", img: "cost-center.png" },
      { path: "cpm", title: "CPM", km: "ការគ្រប់គ្រងផ្លូវសំខាន់", sub: "Critical path management", img: "cpm.png" },
    ],
  },
  {
    key: "people", label: "PEOPLE", km: "បុគ្គលិក", chip: "text-white bg-violet-600 border-violet-400",
    items: [
      { path: "productivity", title: "Cut, Sew, Pack productivity", km: "ផលិតភាព កាត់ ដេរ វេចខ្ចប់", sub: "Line output & productivity", img: "cut-sew-pack-productivity.png" },
      { path: "team-performance", title: "Team Performance", km: "សមិទ្ធផលក្រុម", sub: "Efficiency & output metrics", img: "team-performance.png" },
      { path: "skill-inventory", title: "Skill Inventory", km: "បញ្ជីជំនាញ", sub: "Worker skills & certification", img: "skill-inventory.png" },
      { path: "learning-curve", title: "Learning Curve", km: "ខ្សែកោងការរៀន", sub: "New worker progression tracking", img: "learning-curve.png" },
      { path: "downtimes", title: "Downtimes", km: "ពេលម៉ាស៊ីនឈប់", sub: "Machine & line stoppage logs", img: "downtime.png" },
    ],
  },
  {
    key: "machine", label: "MACHINE", km: "ម៉ាស៊ីន", chip: "text-white bg-amber-500 border-amber-300",
    items: [
      { path: "machine-allocation", title: "Machine Allocation", km: "ការបែងចែកម៉ាស៊ីន", sub: "Equipment & capacity planning", img: "machine-allocation.png" },
      { path: "machine-layout", title: "Machine Layout", km: "ប្លង់ម៉ាស៊ីន", sub: "Floor plan & station arrangement", img: "machine-layout.png", live: true },
      { path: "machine-inventory", title: "Machine Inventory", km: "បញ្ជីម៉ាស៊ីន", sub: "Asset registry & maintenance", img: "machine-inventory.png", live: true },
      { path: "line-plan", title: "Line Plan", km: "ផែនការខ្សែផលិតកម្ម", sub: "Production line scheduling", img: "line-plan.png" },
      { path: "machine-requirement", title: "Machine Requirement", km: "តម្រូវការម៉ាស៊ីន", sub: "Style-based machine needs", img: "machine-requirement.png" },
    ],
  },
];

const KM = { fontFamily: "'Khmer OS Battambang', Inter, 'Noto Sans Khmer', sans-serif" };

// the real CE v2 card, class for class (ym.yaikh.com/cesystem/v2-dashboard): white card, gray-200 border,
// rounded-lg, shadow; the ym illustration 160×112. Demo extra: a small Khmer line above each title.
const IMG = (process.env.PUBLIC_URL || "") + "/ce-icon/";
const Card = ({ m, go, rowH }) => {
  // compact card (Gamini 2026-12-24): illustration left, fitted inside the card; Khmer, title and purpose right; no "Open →".
  // The height comes from the screen so every module of all four columns shows without scrolling.
  const H = rowH || 104, pic = Math.max(48, H - 18);
  const shell = "w-full flex items-center gap-3 px-3 bg-white rounded-[14px] shadow-[0_8px_24px_rgba(0,0,0,0.13)] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition-all duration-200 text-left overflow-hidden";
  const text = h("div", { className: "min-w-0 flex-1" },
    h("div", { className: "text-[10.5px] text-gray-500 leading-tight truncate", style: KM }, m.km),
    h("h5", { className: "text-[14px] font-bold tracking-tight text-[#243650] leading-snug flex items-center gap-1.5 min-w-0" }, h("span", { className: "truncate" }, m.title),
      m.master ? h("span", { className: "shrink-0 px-1.5 py-px rounded text-[9px] font-extrabold bg-orange-100 text-orange-700" }, "MASTER") : null),
    H >= 70 ? h("p", { className: "mt-0.5 text-[11.5px] text-[#718096] leading-snug line-clamp-2" }, m.sub) : null);
  if (m.master)
    return h("button", { type: "button", onClick: () => go(m.path), title: m.title, className: shell + " ring-2 ring-orange-400", style: { height: H } },
      h("div", { className: "shrink-0 flex flex-col items-center justify-center rounded-lg border border-orange-100 bg-gradient-to-br from-orange-50 to-amber-50", style: { width: Math.round(pic * 1.3), height: pic } },
        h("span", { style: { fontSize: Math.round(pic * 0.36) } }, "⚙️"), pic >= 64 ? h("span", { className: "text-[9px] font-mono text-orange-600 font-bold" }, "TAXONOMY") : null),
      text);
  return h("button", { type: "button", onClick: () => go(m.path), title: m.title, className: shell, style: { height: H } },
    h("div", { className: "shrink-0 flex items-center justify-center", style: { width: Math.round(pic * 1.3), height: pic } },
      h("img", { src: IMG + m.img, alt: "", className: "max-w-full max-h-full object-contain", loading: "lazy" })),
    text);
};

const ROWS = Math.max(...CE_COLUMNS.map((c) => c.items.length)); // the longest column sets the card height
const GAP = 10;

const CE = () => {
  const navigate = useNavigate();
  const [topRef, topPad] = useScreenTop();
  useCeI18n(topRef);
  const go = (p) => navigate("/dashboard/ce/" + p);
  // four columns on a desktop, two on a tablet, one on a phone (measured on the page, so the PA panel counts);
  // on four columns the card height fills the window exactly, so nothing needs scrolling
  const [cols, setCols] = useState(4);
  const [rowH, setRowH] = useState(0);
  const gridRef = useRef(null);
  useEffect(() => {
    const el = topRef.current; if (!el) return undefined;
    const fit = () => {
      const w = el.clientWidth, c = w >= 1024 ? 4 : w >= 640 ? 2 : 1; setCols(c);
      const g = gridRef.current; if (!g || c < 4) { setRowH(0); return; }
      const top = g.getBoundingClientRect().top + window.scrollY, avail = window.innerHeight - top - 12;
      setRowH(Math.max(58, Math.min(150, Math.floor((avail - GAP * (ROWS - 1)) / ROWS))));
    };
    fit();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null; if (ro) ro.observe(el);
    window.addEventListener("resize", fit);
    const t = setTimeout(fit, 300);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", fit); clearTimeout(t); };
  }, [topRef, topPad]);

  const grid = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };
  return h(
    "div",
    { ref: topRef, style: { paddingTop: topPad, fontFamily: "'Khmer OS Battambang', Poppins, Inter, system-ui, sans-serif" }, className: "yai-pa-aware min-h-screen bg-[#0f172a] text-gray-900" },
    h("style", null, "body.yai-pa-open .yai-pa-aware { padding-right: 484px; } @media (max-width: 767px) { body.yai-pa-open .yai-pa-aware { padding-right: 0; } }"),
    h(NavCover),
    h("header", null,
      h("div", { className: "max-w-none mx-auto pt-3 pb-2 px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-3" },
        h("div", null,
          h("div", { className: "text-[12px] text-slate-300 leading-none mb-1", style: KM }, "ផ្ទាំងគ្រប់គ្រង CE ជំនាន់ទី ២"),
          h("h2", { className: "font-bold text-[24px] text-white leading-tight" }, "CE Dashboard V2")),
        h("button", { type: "button", onClick: () => go("settings"), className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-bold transition shadow-sm" }, h("span", null, "⚙️ IE Master Settings")),
        h("p", { className: "ml-auto text-[11px] text-slate-400" }, "Demo for training — TEST FACTORY CO LTD, made-up styles and people."))),
    h("div", { className: "pb-3" },
      h("div", { className: "max-w-none mx-auto px-4 sm:px-6 lg:px-8" },
        cols === 4
          ? h(React.Fragment, null,
              h("div", { className: "grid gap-6 mb-2", style: grid }, CE_COLUMNS.map((c) => h(ColHead, { key: c.key, c }))),
              h("div", { ref: gridRef, className: "grid gap-x-6 items-start", style: grid },
                CE_COLUMNS.map((c) => h("div", { key: c.key, className: "flex flex-col", style: { gap: GAP } }, c.items.map((m) => h(Card, { key: m.path, m, go, rowH }))))))
          : h("div", { ref: gridRef, className: "grid gap-6 items-start", style: grid },
              CE_COLUMNS.map((c) => h("div", { key: c.key, className: "flex flex-col gap-3" }, h(ColHead, { c }), c.items.map((m) => h(Card, { key: m.path, m, go })))))))
  );
};
const ColHead = ({ c }) => h("div", { className: "text-center" },
  h("div", { className: "text-[11px] text-slate-300 mb-1 leading-none", style: KM }, c.km),
  h("span", { className: "inline-block text-[11px] font-bold uppercase tracking-widest rounded-full px-4 py-1 border " + c.chip }, c.label));

export default CE;
