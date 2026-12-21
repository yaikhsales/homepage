// CE · Cost & Efficiency — the CE Dashboard V2 home, laid out like the real CE v2 dashboard: four columns
// (Standard Time · Production · People · Machine), one card per sub-module with its illustration, title,
// one-line purpose and "Open →" (released) or a greyed "Coming Soon" card (not released in the real
// module yet; the demo still lets a visitor preview its screen). Khmer above English. Demo data only.
// Written with React.createElement like the other simulated screens.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { NavCover, useScreenTop } from "../components/ScreenTop";

const h = React.createElement;

// live: released in the real CE v2 (Open →); otherwise Coming Soon (greyed, demo preview).
export const CE_COLUMNS = [
  {
    key: "standard-time", label: "STANDARD TIME", km: "ពេលវេលាស្តង់ដារ", chip: "text-blue-600 bg-blue-50 border-blue-200",
    items: [
      { path: "operation-video", title: "Operation Video", km: "វីដេអូប្រតិបត្តិការ", sub: "Motion video capture & review", img: "operation-video.png", live: true },
      { path: "standard-time-library", title: "Standard Time Library", km: "បណ្ណាល័យពេលវេលាស្តង់ដារ", sub: "Time & motion study management", img: "standard-time.png", live: true },
      { path: "settings", title: "IE Master Settings", km: "ការកំណត់មេ IE", sub: "Parts, Operations, Machines & Specs", master: true, live: true },
    ],
  },
  {
    key: "production", label: "PRODUCTION", km: "ផលិតកម្ម", chip: "text-emerald-600 bg-emerald-50 border-emerald-200",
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
    key: "people", label: "PEOPLE", km: "បុគ្គលិក", chip: "text-violet-600 bg-violet-50 border-violet-200",
    items: [
      { path: "productivity", title: "Cut, Sew, Pack productivity", km: "ផលិតភាព កាត់ ដេរ វេចខ្ចប់", sub: "Line output & productivity", img: "cut-sew-pack-productivity.png" },
      { path: "team-performance", title: "Team Performance", km: "សមិទ្ធផលក្រុម", sub: "Efficiency & output metrics", img: "team-performance.png" },
      { path: "skill-inventory", title: "Skill Inventory", km: "បញ្ជីជំនាញ", sub: "Worker skills & certification", img: "skill-inventory.png" },
      { path: "learning-curve", title: "Learning Curve", km: "ខ្សែកោងការរៀន", sub: "New worker progression tracking", img: "learning-curve.png" },
      { path: "downtimes", title: "Downtimes", km: "ពេលម៉ាស៊ីនឈប់", sub: "Machine & line stoppage logs", img: "downtime.png" },
    ],
  },
  {
    key: "machine", label: "MACHINE", km: "ម៉ាស៊ីន", chip: "text-amber-600 bg-amber-50 border-amber-200",
    items: [
      { path: "machine-allocation", title: "Machine Allocation", km: "ការបែងចែកម៉ាស៊ីន", sub: "Equipment & capacity planning", img: "machine-allocation.png" },
      { path: "machine-layout", title: "Machine Layout", km: "ប្លង់ម៉ាស៊ីន", sub: "Floor plan & station arrangement", img: "machine-layout.png", live: true },
      { path: "machine-inventory", title: "Machine Inventory", km: "បញ្ជីម៉ាស៊ីន", sub: "Asset registry & maintenance", img: "machine-inventory.png", live: true },
      { path: "line-plan", title: "Line Plan", km: "ផែនការខ្សែផលិតកម្ម", sub: "Production line scheduling", img: "line-plan.png" },
      { path: "machine-requirement", title: "Machine Requirement", km: "តម្រូវការម៉ាស៊ីន", sub: "Style-based machine needs", img: "machine-requirement.png" },
    ],
  },
];

const KM = { fontFamily: "'Kantumruy Pro', 'Khmer OS Battambang', sans-serif" };

// the real CE v2 card, class for class (ym.yaikh.com/cesystem/v2-dashboard): white card, gray-200 border,
// rounded-lg, shadow; the ym illustration 160×112; Coming Soon = the same card at 60% opacity (colours kept).
// Demo extras: a small Khmer line above each title; Coming Soon cards still open their demo preview.
const IMG = (process.env.PUBLIC_URL || "") + "/ce-icon/";
const Card = ({ m, go }) => {
  const soon = !m.live;
  if (m.master)
    return h("button", { type: "button", onClick: () => go(m.path), className: "block w-full bg-white border border-orange-200 rounded-lg shadow hover:bg-orange-50/40 hover:shadow-md transition-all duration-200 group ring-1 ring-orange-500/20" },
      h("div", { className: "p-5 flex flex-col items-center text-center" },
        h("div", { className: "w-40 h-28 flex flex-col items-center justify-center mb-4 bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg border border-orange-100" },
          h("span", { className: "text-4xl" }, "⚙️"), h("span", { className: "text-[10px] font-mono text-orange-600 font-bold mt-1" }, "TAXONOMY")),
        h("div", { className: "text-[11px] text-gray-500 leading-tight mb-0.5", style: KM }, m.km),
        h("h5", { className: "text-sm font-bold tracking-tight text-gray-900 flex items-center gap-1.5" }, h("span", null, m.title), h("span", { className: "px-1.5 py-px rounded text-[9px] font-extrabold bg-orange-100 text-orange-700" }, "MASTER")),
        h("p", { className: "mt-1 text-xs text-gray-500" }, m.sub),
        h("span", { className: "mt-3 inline-flex items-center text-xs font-bold text-orange-600 group-hover:underline" }, "Configure →")));
  return h("button", {
      type: "button", onClick: () => go(m.path), title: soon ? "Coming Soon in CE v2 — open the demo preview" : m.title,
      className: "block w-full bg-white border border-gray-200 rounded-lg shadow hover:bg-gray-50 hover:shadow-md transition-all duration-200 group" + (soon ? " opacity-60" : ""),
    },
    h("div", { className: "p-5 flex flex-col items-center text-center" },
      h("img", { src: IMG + m.img, alt: "", className: "w-40 h-28 object-contain mb-4", loading: "lazy" }),
      h("div", { className: "text-[11px] text-gray-500 leading-tight mb-0.5", style: KM }, m.km),
      h("h5", { className: "text-sm font-semibold tracking-tight text-gray-900" }, m.title),
      h("p", { className: "mt-1 text-xs text-gray-500" }, m.sub),
      soon
        ? h("span", { className: "mt-3 inline-flex items-center gap-1 text-xs font-medium text-gray-400" }, h(Lock, { size: 12 }), "Coming Soon")
        : h("span", { className: "mt-3 inline-flex items-center text-xs font-medium text-blue-600 group-hover:underline" }, "Open →")));
};

const CE = () => {
  const navigate = useNavigate();
  const [topRef, topPad] = useScreenTop();
  const go = (p) => navigate("/dashboard/ce/" + p);
  // four columns on a desktop, two on a tablet, one on a phone (measured on the page, so the PA panel counts)
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const el = topRef.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => { const w = el.clientWidth; setCols(w >= 1024 ? 4 : w >= 640 ? 2 : 1); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [topRef]);

  return h(
    "div",
    { ref: topRef, style: { paddingTop: topPad, fontFamily: "Poppins, Inter, system-ui, sans-serif" }, className: "yai-pa-aware min-h-screen bg-gray-100 text-gray-900" },
    h("style", null, "body.yai-pa-open .yai-pa-aware { padding-right: 484px; } @media (max-width: 767px) { body.yai-pa-open .yai-pa-aware { padding-right: 0; } }"),
    h(NavCover),
    h("header", { className: "bg-white shadow" },
      h("div", { className: "max-w-[95rem] mx-auto py-4 px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-3" },
        h("div", null,
          h("div", { className: "text-[11px] text-gray-500 leading-none", style: KM }, "ផ្ទាំងគ្រប់គ្រង CE ជំនាន់ទី ២"),
          h("h2", { className: "font-semibold text-xl text-gray-800 leading-tight" }, "CE Dashboard V2")),
        h("button", { type: "button", onClick: () => go("settings"), className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-bold transition shadow-sm" }, h("span", null, "⚙️ IE Master Settings")))),
    h("div", { className: "py-10" },
      h("div", { className: "max-w-[95rem] mx-auto px-4 sm:px-6 lg:px-8" },
        h("div", { className: "grid gap-6 items-start", style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } },
          CE_COLUMNS.map((c) =>
            h("div", { key: c.key, className: "flex flex-col gap-4" },
              h("div", { className: "text-center" },
                h("div", { className: "text-[10px] text-gray-500 mb-1", style: KM }, c.km),
                h("span", { className: "inline-block text-xs font-bold uppercase tracking-widest rounded-full px-4 py-1.5 border " + c.chip }, c.label)),
              c.items.map((m) => h(Card, { key: m.path, m, go }))))),
        h("p", { className: "mt-6 text-[11px] text-gray-500" }, "Demo for training — TEST FACTORY CO LTD, made-up styles and people. Faded cards are Coming Soon in CE v2; the demo still opens a preview.")))
  );
};

export default CE;
