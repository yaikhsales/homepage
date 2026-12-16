// The top of a simulated-factory module screen (MRP, FC, YPI, 4DP line).
// The site's 3-mode nav (My Task Agent · Agent Collective · Big Brain) is a fixed, transparent row drawn by
// AppLayout at top 80 px, and the site header above it scrolls away (an ancestor has overflow-x hidden, so
// its "sticky" never sticks). Without help the nav floats over the page and the content scrolls through it.
// NavCover lays a solid band (the page colour) under the nav, from the top of the window to just below it;
// useScreenTop gives the screen the top padding that starts its toolbar right under that band, whether or not
// the site header is shown on this route. Written with React.createElement (no JSX), like MrpView.
import React, { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

const h = React.createElement;
export const NAV_BOTTOM = 56; // window y just under the ONE top bar (Home · languages · Cover · 3 agents), 56 px high

// Routes that show no site header. There the 64 px kept for the header would be an empty dark strip,
// so the nav moves up by that much and the band under it shrinks to match.
const NO_HEADER = ["purchase-requisition-form", "verify-pr", "approval-pr", "pay-pr", "ticket", "y-shop", "ytm-shop", "ytm",
  "traffic-light", "pwip", "call-out", "yhr", "salary-bill", "shipping/request", "money-claim"];
export const HEADER_ROOM = 0; // the site header row is gone (merged into the top bar) — nothing to subtract any more
export const hidesSiteHeader = (pathname) => NO_HEADER.some((p) => (pathname || "").includes(p));
export const navBottom = (pathname) => NAV_BOTTOM - (hidesSiteHeader(pathname) ? HEADER_ROOM : 0);

// Solid band behind the fixed nav: above the page (z 45), below the site header (z 50) and the nav (z 60).
export const NavCover = () => {
  const { pathname } = useLocation();
  return h("div", { "aria-hidden": true, className: "fixed top-0 left-0 right-0 z-[45] bg-slate-900", style: { height: navBottom(pathname) } });
};

// ref for the screen wrapper + its top padding, so the toolbar starts 4 px under the band.
export const useScreenTop = () => {
  const ref = useRef(null);
  const { pathname } = useLocation();
  const [pad, setPad] = useState(navBottom(pathname) + 4 - 64);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY; // the site header's height on routes that show it
    setPad(Math.max(8, Math.round(navBottom(pathname) + 4 - top)));
  }, [pathname]);
  return [ref, pad];
};

// Key figures as small inline "label value" text for a toolbar. The group takes the room left on the toolbar line
// and wraps inside itself when the figures do not fit, rather than pushing the controls onto a line of their own.
export const Figures = ({ items, fmt, tone }) =>
  h(
    "div",
    { className: "flex flex-1 basis-0 min-w-[16rem] items-center gap-x-2.5 gap-y-0.5 flex-wrap text-xs text-slate-400" },
    (items || []).map((x) =>
      h("span", { key: x.label, className: "whitespace-nowrap" }, x.label + " ", h("b", { className: "tabular-nums text-sm " + ((tone && tone(x)) || "text-white") }, fmt ? fmt(x.value) : x.value))
    )
  );
