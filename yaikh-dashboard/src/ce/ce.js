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
const ICON = (f) => process.env.PUBLIC_URL + "/ce-icon/" + f;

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

const Card = ({ m, go }) => {
  const soon = !m.live;
  return h(
    "button",
    {
      type: "button",
      onClick: () => go(m.path),
      title: soon ? "Coming Soon in the CE module — open the demo preview" : m.title,
      className:
        "group w-full rounded-lg border px-3 pt-4 pb-3 flex flex-col items-center text-center transition-shadow " +
        (m.master ? "bg-white border-orange-300 hover:shadow-md" : soon ? "bg-gray-50 border-gray-200 hover:shadow-sm" : "bg-white border-gray-200 shadow-sm hover:shadow-md"),
    },
    m.master
      ? h("div", { className: "w-[100px] h-[68px] rounded-lg bg-orange-50 flex flex-col items-center justify-center mb-2" },
          h("span", { className: "text-xl leading-none" }, "⚙️"),
          h("span", { className: "mt-1 text-[9px] font-bold tracking-widest text-orange-600" }, "TAXONOMY"))
      : h("img", { src: ICON(m.img), alt: "", className: "w-[68px] h-[68px] object-contain mb-2 " + (soon ? "opacity-60" : "") }),
    h("div", { className: "text-[11px] leading-tight " + (soon ? "text-gray-400" : "text-gray-500"), style: KM }, m.km),
    h("div", { className: "mt-0.5 text-[13px] font-semibold leading-tight " + (soon ? "text-gray-500" : "text-gray-900") },
      m.title,
      m.master && h("span", { className: "ml-1.5 align-middle rounded px-1 py-px text-[8px] font-bold tracking-wide bg-amber-100 text-amber-700 border border-amber-200" }, "MASTER")),
    h("div", { className: "mt-1 text-[11px] leading-snug " + (soon ? "text-gray-400" : "text-gray-600") }, m.sub),
    h("div", { className: "mt-2 text-[11px] font-semibold " + (m.master ? "text-orange-600" : soon ? "text-gray-400" : "text-blue-600") },
      m.master ? "Configure →" : soon ? h("span", { className: "inline-flex items-center gap-1" }, h(Lock, { size: 10 }), "Coming Soon") : "Open →")
  );
};

const CE = () => {
  const navigate = useNavigate();
  const [topRef, topPad] = useScreenTop();
  const go = (p) => navigate("/dashboard/ce/" + p);
  // four columns on a desktop, two on a tablet, one on a phone (measured on the page, so the PA panel counts)
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const el = topRef.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => { const w = el.clientWidth; setCols(w >= 860 ? 4 : w >= 470 ? 2 : 1); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [topRef]);

  return h(
    "div",
    { ref: topRef, style: { paddingTop: topPad, fontFamily: "Poppins, Inter, system-ui, sans-serif" }, className: "yai-pa-aware min-h-screen bg-gray-100 text-gray-900 pb-10" },
    h("style", null, "body.yai-pa-open .yai-pa-aware { padding-right: 484px; } @media (max-width: 767px) { body.yai-pa-open .yai-pa-aware { padding-right: 0; } }"),
    h(NavCover),
    h(
      "div",
      { className: "bg-white border-b border-gray-200 px-4 md:px-8 py-3" },
      h("div", { className: "max-w-[960px] mx-auto flex flex-wrap items-center gap-2" },
        h("div", null,
          h("div", { className: "text-[11px] text-gray-500 leading-none", style: KM }, "ផ្ទាំងគ្រប់គ្រង CE ជំនាន់ទី ២"),
          h("h1", { className: "text-lg font-bold text-gray-800 leading-tight" }, "CE Dashboard V2")),
        h("button", { type: "button", onClick: () => go("settings"), className: "ml-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700 hover:bg-orange-100" }, "⚙️ IE Master Settings"))
    ),
    h(
      "div",
      { className: "max-w-[960px] mx-auto px-4 md:px-6 mt-6 grid gap-4", style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } },
      CE_COLUMNS.map((c) =>
        h(
          "section",
          { key: c.key, className: "flex flex-col gap-3" },
          h("div", { className: "flex flex-col items-center mb-1" },
            h("span", { className: "text-[10px] text-gray-500", style: KM }, c.km),
            h("span", { className: "mt-0.5 rounded-full border px-3 py-0.5 text-[10px] font-bold tracking-widest " + c.chip }, c.label)),
          c.items.map((m) => h(Card, { key: m.path, m, go }))
        )
      )
    ),
    h("p", { className: "max-w-[960px] mx-auto px-4 md:px-6 mt-5 text-[11px] text-gray-500" }, "Demo for training — TEST FACTORY CO LTD, made-up styles and people. Greyed cards are Coming Soon in the CE module; the demo shows a preview.")
  );
};

export default CE;
