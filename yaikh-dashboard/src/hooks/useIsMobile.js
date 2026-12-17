// One phone test for the whole site (Gamini 12-17).
//   • CSS layout: @media (max-width: 767px), or [data-device="mobile"] on <html>.
//   • JS behaviour: isMobileNow() / useIsMobile() below.
// A phone = narrow window (≤ 767 px), or a touch-first screen under 1024 px, or the browser says so (UA hints).
// <html data-device="mobile|desktop"> is kept up to date on resize / rotation.
import { useEffect, useState } from "react";

const NARROW = "(max-width: 767px)";
const COARSE = "(pointer: coarse)";

export function isMobileNow() {
  if (typeof window === "undefined") return false;
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  if (mm(NARROW)) return true;
  if (mm(COARSE) && window.innerWidth < 1024) return true;
  const hint = navigator.userAgentData && navigator.userAgentData.mobile;
  if (hint === true) return window.innerWidth < 1024;
  if (hint === undefined && /Android.+Mobile|iPhone|iPod|Windows Phone|Mobi/i.test(navigator.userAgent || "")) return window.innerWidth < 1024;
  return false;
}

const listeners = new Set();
let current = isMobileNow();
const apply = () => {
  current = isMobileNow();
  if (typeof document !== "undefined") document.documentElement.setAttribute("data-device", current ? "mobile" : "desktop");
  listeners.forEach((fn) => fn(current));
};
if (typeof window !== "undefined") {
  apply();
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
  if (window.matchMedia) {
    [NARROW, COARSE].forEach((q) => {
      const m = window.matchMedia(q);
      if (m.addEventListener) m.addEventListener("change", apply);
    });
  }
}

export default function useIsMobile() {
  const [mobile, setMobile] = useState(current);
  useEffect(() => {
    listeners.add(setMobile);
    setMobile(isMobileNow());
    return () => listeners.delete(setMobile);
  }, []);
  return mobile;
}
