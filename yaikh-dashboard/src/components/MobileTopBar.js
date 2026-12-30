// Phone top bar (Gamini 12-17) — one compact row instead of the desktop bar:
//   ← back · Home (icon) · page title · current language flag (→ sheet with all 6) · Yai / PA · ☰ menu
// The ☰ menu holds My Task Agent, Agent Collective, Big Brain, Cover Page and the page's training video.
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Home, Menu, X, Video, BookOpen } from "lucide-react";
import TopbarPageControls, { pageHasVideo, openPageVideo } from "./TopbarPageControls";
import { LANG_FLAGS } from "./LangFlags";
import { openCover, coverButtonLabel } from "./ExperienceCover";
import { useTranslation } from "../translate/TranslationContext";

const ACRONYM = { yhr: "YHR", fc: "FC", mrp: "MRP", ypi: "YPI", "4dp": "4DP", yqms: "YQMS", ce: "CE", csr: "CSR", nssf: "NSSF",
  tos: "TOS", ytm: "YTM", ywip: "YWIP", sop: "SOP", pr: "PR", hr: "HR", qc: "QC", fwcms: "FWCMS", lacms: "LACMS", esg: "Sustainability/ESG" };
// screens whose name is not their address
const NAMED = { "standard-time-library": "Operation Library" };
const pretty = (seg) => NAMED[seg] || decodeURIComponent(seg || "").split(/[-_]/).filter(Boolean)
  .map((w) => ACRONYM[w.toLowerCase()] || w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

function pageTitle(location, t) {
  const st = location.state && location.state.title;
  if (st) return t ? t(st) : st;
  const segs = location.pathname.replace(/^\/dashboard\/?/, "").split("/").filter(Boolean);
  if (!segs.length) return "Yai";
  if (segs[0] === "submenu") return pretty(segs[1]);
  return pretty(segs[segs.length - 1]);
}

const Sheet = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-[400] flex flex-col justify-end bg-black/50" onClick={onClose}>
    <div className="rounded-t-2xl bg-slate-900 text-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center mb-3">
        <b className="text-base">{title}</b>
        <button onClick={onClose} aria-label="Close" className="ml-auto w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"><X size={20} /></button>
      </div>
      {children}
    </div>
  </div>
);

export default function MobileTopBar({ onTaskAgent, onCollective, onBigBrain, onOpenPa, paLabel }) {
  const location = useLocation();
  const { t, language, changeLanguage } = useTranslation();
  const [sheet, setSheet] = useState(null); // "lang" | "menu" | null
  const [hasVideo, setHasVideo] = useState(false);
  useEffect(() => { setSheet(null); }, [location.pathname]);
  useEffect(() => {
    const on = () => setHasVideo(pageHasVideo());
    on();
    window.addEventListener("yai-page-tools", on);
    return () => window.removeEventListener("yai-page-tools", on);
  }, []);
  const isHome = location.pathname === "/" || location.pathname === "/dashboard" || location.pathname === "/dashboard/";
  const flag = LANG_FLAGS.find((f) => f.code === language) || LANG_FLAGS[0];
  const icon = "shrink-0 w-10 h-10 rounded-full flex items-center justify-center border border-white/20 bg-white/10";
  const item = "w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold bg-white/5 active:bg-white/15";
  const go = (fn) => () => { setSheet(null); fn && fn(); };

  return (
    <>
      <div className="yai-topbar-m fixed top-0 left-0 right-0 z-[60] h-14 bg-slate-900 text-white flex items-center gap-1.5 px-2 pt-[env(safe-area-inset-top)] shadow-md box-content" style={{ userSelect: "none" }}>
        {!isHome && <TopbarPageControls part="back" />}
        <button onClick={() => { window.location.href = "/"; }} className={`${icon} bg-yai-orange border-0`} aria-label="Home"><Home size={18} /></button>
        <div className="flex-1 min-w-0 px-1 truncate font-bold text-[15px]">{isHome ? "Yai" : pageTitle(location, t)}</div>
        <button onClick={() => setSheet("lang")} className={icon} aria-label={`Language: ${flag.title}`}>
          <img src={`https://flagcdn.com/w40/${flag.cc}.png`} width="22" height="16" alt="" className="rounded-[2px]" />
        </button>
        <button onClick={onOpenPa} className={`${icon} p-0 overflow-hidden`} aria-label={paLabel || "Open Yai"}>
          <img src={`${process.env.PUBLIC_URL}/assets/modules-image/yai1.png`} alt="Yai" className="w-full h-full object-cover" />
        </button>
        <button onClick={() => setSheet("menu")} className={icon} aria-label="Menu"><Menu size={20} /></button>
      </div>

      {sheet === "lang" && (
        <Sheet title="Language · ភាសា · 语言" onClose={() => setSheet(null)}>
          <div className="grid grid-cols-2 gap-2">
            {LANG_FLAGS.map((f) => (
              <button key={f.code} onClick={go(() => changeLanguage(f.code))}
                className={`${item} ${language === f.code ? "ring-2 ring-orange-400 bg-white/10" : ""}`}>
                <img src={`https://flagcdn.com/w40/${f.cc}.png`} width="26" height="18" alt="" className="rounded-[2px]" />
                <span className="truncate">{f.title.split(" · ").pop()}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === "menu" && (
        <Sheet title="Yai" onClose={() => setSheet(null)}>
          <div className="flex flex-col gap-2">
            <button onClick={go(onTaskAgent)} className={item}><span className="w-3 h-3 rounded-full bg-orange-500" /> {t("My Task Agent")}</button>
            <button onClick={go(onCollective)} className={item}><span className="w-3 h-3 rounded-full bg-blue-500" /> {t("Agent Collective")}</button>
            <button onClick={go(onBigBrain)} className={item}><span className="w-3 h-3 rounded-full bg-emerald-500" /> {t("Big Brain")}</button>
            <button onClick={go(openCover)} className={item}><BookOpen size={18} /> {coverButtonLabel(language)}</button>
            {hasVideo && <button onClick={go(openPageVideo)} className={item}><Video size={18} /> Video training</button>}
          </div>
        </Sheet>
      )}
    </>
  );
}
