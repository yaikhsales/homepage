// Top-bar page controls (Gamini 2026-12-16): every module page loses its own header bar (round back arrow,
// page title, Yai logo). The top bar instead shows
//   • a round back arrow right after Home → UP ONE LEVEL to the module's own home (see parentOf), and
//   • the page's camera (video training) and SOP / report (document) buttons, right after Big Brain.
// Pages are not edited one by one: after each render the page's header bar is found in the DOM (the bar
// that holds the page's first back-arrow button), marked hidden, and its camera / document buttons are
// driven from proxies here (proxy click → the hidden original's click, so each page keeps its own handler).
// A header that also holds other controls (tabs, filters, search…) is kept; only its back arrow, title, logo
// and camera / document buttons are hidden.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { learn, upTarget } from "./navUp";
import { openCover } from "./ExperienceCover";
import { ArrowLeft, Video } from "lucide-react";

const YHR_CHILDREN = ["hr-leave", "hr-leave-management", "hr-ot-management", "hr-compliance-hub", "my-resignation", "my-attendance", "attendance-hub", "checklist-attendance", "recruitment", "interview", "onboarding", "benefit-profile", "payroll", "payroll-bill", "visa-work-permit", "canteen", "nssf",
  "hr-settings", "tax-on-salary", "monthly-salary", "weekly-incentive", "permit-management", "permit-fee", "resign-payment", "hr-resign", "hr-benefit-deduction", "hr-perf-eval", "hr-idcards", "hr-reports", "hr-training", "hr-calendar", "gov-agent", "my-payslip", "my-team", "hr"];
const PR_CHILDREN = ["purchase-requisition-form", "verify-pr", "approval-pr", "pay-pr", "show-list-request", "master-list", "my-confirm-received"];

// The module home a page belongs to; "/" for a module home itself; null = unknown (use the page's own back).
export function parentOf(pathname) {
  const p = (pathname || "").replace(/\/+$/, "");
  if (p === "" || p === "/" || p === "/dashboard") return null;
  const m = p.match(/^\/dashboard\/(.+)$/);
  if (!m) return "/";
  const segs = m[1].split("/");
  const [a, b] = segs;
  if (a === "submenu") return b === "yqms-workspace" ? "/dashboard/submenu/yqms" : "/";
  if (a === "yqms") return b === "aquaboy" && segs[2] ? "/dashboard/yqms/aquaboy" : "/dashboard/submenu/yqms-workspace"; // QC File → QC Work space → YQMS
  if (a === "hr-resign") return "/dashboard/hr-settings?tab=resign"; // Resign lives under HR Settings (Gamini 12-21)
  if (YHR_CHILDREN.includes(a)) return a === "hr" && b === "employee" ? "/dashboard/hr/employees" : "/dashboard/yhr";
  if (PR_CHILDREN.includes(a)) return null; // reached from the Purchase Request sub-menu: the page's own back knows it
  if (a === "4dp") return b === "line" ? "/dashboard/4dp/master-plan" : "/";
  if (segs.length > 1) {
    // sections whose first segment is itself a page (the module home)
    if (["ce", "energy", "air", "water", "cctv", "gatepass", "training", "chemical", "sales"].includes(a)) return `/dashboard/${a}`;
    return null; // fc / mrp / ypi / accounting … are opened from a sub-menu: the page's own back knows the way
  }
  return "/"; // a single-segment page opened from a home tile is a module home
}

const isVideoBtn = (b) => !!b.querySelector("svg.lucide-video") || /video/i.test(b.title || b.getAttribute("aria-label") || "");
const isDocBtn = (b) => !!b.querySelector("svg.lucide-file-text, svg.lucide-book-open, svg.lucide-file-spreadsheet") ||
  /report|sop|document/i.test(b.title || b.getAttribute("aria-label") || "");
const isLogoBtn = (b) => !!b.querySelector("img") && !b.textContent.trim();
const visible = (el) => !!(el && el.getClientRects().length);

// ── ONE back arrow on the whole site (Gamini 2026-12-16): every in-page back button is hidden and the
// top-bar arrow drives it. A back button = a button with an ArrowLeft / ChevronLeft icon, or short "Back" text.
// Kept: pager / tab-scroll arrows (a right-arrow button sits next to them) and anything inside an overlay
// (video / document viewers, chat panels: fixed, z ≥ 200), which keep their own close.
const LEFT_ICON = "svg.lucide-arrow-left, svg.lucide-chevron-left, svg.lucide-move-left, svg.lucide-circle-arrow-left";
const RIGHT_ICON = "svg.lucide-arrow-right, svg.lucide-chevron-right, svg.lucide-move-right, svg.lucide-circle-arrow-right";
const BACK_TEXT = /^(?:[←‹<]\s*)?(?:back|go back|ត្រឡប់|返回)\b/i;
function inOverlay(el, main) {
  for (let p = el.parentElement; p && p !== main; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.position === "fixed" && (parseInt(cs.zIndex, 10) || 0) >= 200) return true;
    if (p.getAttribute("role") === "dialog") return true;
  }
  return false;
}
function isBackButton(b, main) {
  if (b.closest(".yai-topbar")) return false;
  if (b.closest("[data-keep-back]")) return false; // HR demo cards show their own Back button too (Gamini 2026-12-28)
  const txt = (b.textContent || "").trim();
  const icon = b.querySelector(LEFT_ICON);
  if (!icon && !(txt.length <= 30 && BACK_TEXT.test(txt))) return false;
  if (icon && txt.length > 30) return false; // a content button that happens to carry an arrow
  // pager / carousel / tab-scroll: a right-arrow button nearby
  for (let p = b.parentElement, i = 0; p && i < 2; p = p.parentElement, i += 1) {
    if (Array.from(p.querySelectorAll("button")).some((o) => o !== b && o.querySelector(RIGHT_ICON))) return false;
  }
  return !inOverlay(b, main);
}
// rendered = nothing but our own hide marks stands between it and the page
export function isRendered(el) {
  for (let p = el; p && p !== document.body; p = p.parentElement) {
    if (p.hasAttribute("data-yai-hide") || p.hasAttribute("data-yai-back") || p.getAttribute("data-yai-pagehead") === "hide") continue;
    if (getComputedStyle(p).display === "none" || getComputedStyle(p).visibility === "hidden") return false;
  }
  return true;
}
function markBackButtons(main) {
  main.querySelectorAll("button:not([data-yai-back])").forEach((b) => { if (isBackButton(b, main)) b.setAttribute("data-yai-back", "1"); });
}

function scan() {
  const main = document.querySelector("main.yai-main");
  const found = { back: null, video: null, doc: null };
  if (!main) return found;
  markBackButtons(main);
  // Page-level camera / report buttons anywhere in the page (Gamini 12-17): ONLY the camera, ONLY in the top bar;
  // no report / document button anywhere. Short buttons whose icon or label says video / report / SOP / training,
  // outside overlays (viewers, chat panels, dialogs). The first camera one drives the top-bar camera.
  const label = (b) => `${b.title || ""} ${b.getAttribute("aria-label") || ""} ${(b.textContent || "").trim()}`;
  Array.from(main.querySelectorAll("button")).forEach((b) => {
    if (b.closest(".yai-topbar") || inOverlay(b, main)) return;
    const txt = (b.textContent || "").trim();
    if (txt.length > 24) return;
    const vid = !!b.querySelector("svg.lucide-video, svg.lucide-clapperboard, svg.lucide-circle-play") && (!txt || /video|training|វីដេអូ|视频/i.test(label(b)));
    const docIcon = !!b.querySelector("svg.lucide-file-text, svg.lucide-book-open, svg.lucide-file-spreadsheet, svg.lucide-notebook-text");
    const doc = docIcon && (/report|sop|training|document|manual|guide|របាយការណ៍|报告/i.test(label(b)) || (!txt && b.getBoundingClientRect().top < 260));
    if (!vid && !doc) return;
    b.setAttribute("data-yai-hide", "1");
    if (vid && !found.video) found.video = b;
  });
  // the page's own back arrow, in the top part of the page (deeper back buttons belong to sub-views)
  // (a header hidden on an earlier pass is found again through its marks)
  const back = Array.from(main.querySelectorAll("button")).find((b) =>
    b.querySelector("svg.lucide-arrow-left") && !b.closest("[role=dialog], .fixed.inset-0.z-\\[200\\]") &&
    (b.closest("[data-yai-pagehead]") || b.hasAttribute("data-yai-hide") || ((visible(b) || b.hasAttribute("data-yai-back")) && b.getBoundingClientRect().top < 260)));
  if (!back) return found;
  const stop = (p) => !p || p === main || p.classList.contains("module-body") || p.classList.contains("module-frame");
  // row = the outermost short bar around the back button (heights of parts hidden on earlier passes count as 0)
  let row = back.parentElement;
  while (!stop(row.parentElement) && row.parentElement.getBoundingClientRect().height <= 160) row = row.parentElement;
  const btns = Array.from(row.querySelectorAll("button"));
  found.back = back;
  found.video = btns.find(isVideoBtn) || found.video;
  found.doc = btns.find((b) => b !== found.video && isDocBtn(b)) || null;
  const known = new Set([back, found.video, found.doc, ...btns.filter(isLogoBtn)].filter(Boolean));
  const hasOthers = (el) => Array.from(el.querySelectorAll("button, input, select, textarea, a[href], [role=tab]"))
    .some((c) => !known.has(c) && !c.hasAttribute("data-yai-back") && !Array.from(known).some((k) => k.contains(c)));
  // full = the largest block around the back button that holds nothing but back / title / logo / camera / SOP
  let full = back.parentElement;
  if (hasOthers(full)) full = null;
  while (full && full !== row && !hasOthers(full.parentElement)) full = full.parentElement;
  if (full) full.setAttribute("data-yai-pagehead", "hide");
  known.forEach((el) => el.setAttribute("data-yai-hide", "1"));
  row.querySelectorAll("h1, h2").forEach((h) => {
    const block = h.parentElement && h.parentElement !== row && !h.parentElement.querySelector("button, input, select") ? h.parentElement : h;
    block.setAttribute("data-yai-hide", "1");
  });
  row.querySelectorAll("img").forEach((img) => { if (/logo|yai/i.test(img.getAttribute("src") || "")) img.setAttribute("data-yai-hide", "1"); });
  // a row left with nothing visible collapses too
  if (!hasOthers(row)) row.setAttribute("data-yai-pagehead", "hide");
  return found;
}

export default function TopbarPageControls({ part }) {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const refs = useRef({ back: null, video: null, doc: null });
  const [has, setHas] = useState({ video: false, doc: false });

  const rescan = useCallback(() => {
    const f = scan();
    refs.current = f;
    setHas((h) => (h.video === !!f.video && h.doc === !!f.doc ? h : { video: !!f.video, doc: !!f.doc }));
  }, []);

  useEffect(() => {
    if (part !== "back") return undefined; // one instance (the back arrow) owns the scanning
    let raf = 0;
    const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(rescan); };
    kick();
    const main = document.querySelector("main.yai-main");
    const mo = main ? new MutationObserver(kick) : null;
    if (mo) mo.observe(main, { childList: true, subtree: true });
    const t = setTimeout(kick, 800);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); mo && mo.disconnect(); };
  }, [pathname, part, rescan]);

  // share found buttons with the "tools" instance
  useEffect(() => {
    if (part !== "back") return undefined;
    window.__yaiPageTools = { refs, has };
    window.dispatchEvent(new Event("yai-page-tools"));
    return undefined;
  }, [has, part]);
  const [, force] = useState(0);
  useEffect(() => {
    if (part !== "tools") return undefined;
    const on = () => force((n) => n + 1);
    window.addEventListener("yai-page-tools", on);
    return () => window.removeEventListener("yai-page-tools", on);
  }, [part]);

  // ── Back = ONE level up, every press (Gamini 2026-12-21): function page → module hub → agent cluster → Cover.
  // Never the browser's previous page (PA jumps, ?view= switches, redirects and double clicks made it stall or loop).
  const navType = useNavigationType();
  const locRef = useRef(location);
  locRef.current = location;
  const prevLoc = useRef(null);
  useEffect(() => {
    if (part !== "back") return;
    const prev = prevLoc.current;
    if (prev && navType === "PUSH" && !window.__yaiUpNav) learn(prev.pathname, prev.search, location.pathname);
    window.__yaiUpNav = false;
    prevLoc.current = { pathname: location.pathname, search: location.search };
  }, [location.pathname, location.search, navType, part]);
  const routeUp = useCallback(() => {
    const { pathname: p, search: q } = locRef.current;
    const to = upTarget(p, q);
    if (to === "cover") { openCover(); return; }
    window.__yaiUpNav = true;
    navigate(to);
  }, [navigate]);
  const lastUp = useRef(0);
  const pressUp = useCallback(() => {
    const now = Date.now();
    if (now - lastUp.current < 700) return; // a double click is one press
    lastUp.current = now;
    // 1) a sub-view inside the page (sub-menu, tab detail, drawer) closes first — if its button really does something
    const main = document.querySelector("main.yai-main");
    const header = refs.current.back;
    const subBacks = main ? Array.from(main.querySelectorAll("button[data-yai-back]")).filter((b) => b !== header && isRendered(b) && !b.disabled) : [];
    if (subBacks.length) {
      const btn = subBacks[subBacks.length - 1];
      const before = window.location.href;
      window.__yaiInPageBack = true;
      btn.click();
      window.__yaiInPageBack = false;
      setTimeout(() => {
        const stuck = window.location.href === before && document.contains(btn) && isRendered(btn);
        if (stuck) routeUp(); // the in-page back did nothing: go up a level instead of stalling
      }, 350);
      return;
    }
    routeUp();
  }, [routeUp]);
  // Every other "back" on the site (in-page back buttons, onBack props, the ← key) calls navigate(-1) /
  // history.back(): route those through the same one-level-up rule.
  useEffect(() => {
    if (part !== "back") return undefined;
    window.__yaiUp = routeUp;
    window.__yaiUpPress = pressUp;
    if (!window.__yaiHistPatched) {
      const h = window.history;
      const go = h.go.bind(h);
      h.go = (d) => (d === -1 && window.__yaiUp ? window.__yaiUp() : go(d));
      h.back = () => (window.__yaiUp ? window.__yaiUp() : go(-1));
      window.__yaiHistPatched = true;
    }
    return undefined;
  }, [part, routeUp, pressUp]);

  const isHome = pathname === "/" || pathname === "/dashboard" || pathname === "/dashboard/";
  const iconBtn = "shrink-0 w-9 h-9 rounded-full border border-white/25 bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition";

  if (part === "back") {
    return (
      <button onClick={pressUp} className={iconBtn} title="Back" aria-label="Back">
        <ArrowLeft size={18} />
      </button>
    );
  }

  const shared = window.__yaiPageTools;
  if (isHome || !shared) return null;
  const { refs: r, has: h } = shared;
  if (!h.video) return null;
  const click = (k) => { const el = r.current[k]; if (el && document.contains(el)) el.click(); };
  return (
    <>
      <div className="shrink-0 w-px h-8 bg-white/15 mx-1" />
      {h.video && (
        <button onClick={() => click("video")} className={iconBtn} title="Video training" aria-label="Video training">
          <Video size={17} />
        </button>
      )}
      {/* no document / report-training button in the top bar (Gamini 12-17: remove this report) */}
    </>
  );
}

// For the phone menu: does this page have a training video, and open it.
export const pageHasVideo = () => !!(window.__yaiPageTools && window.__yaiPageTools.has && window.__yaiPageTools.has.video);
export const openPageVideo = () => {
  const t = window.__yaiPageTools;
  const el = t && t.refs && t.refs.current && t.refs.current.video;
  if (el && document.contains(el)) el.click();
};
