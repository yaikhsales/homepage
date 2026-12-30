// CE v2 · the SAM flow board on top of Product Development (Gamini's design, 2026-12-30): every order moves from left to right,
// from the sales allocation to the post-costing SAM, like the factory's work-in-progress wall. A click on an order opens its
// own page under the board. Rules and data: samStore.js; drawings: samArt.js. Training demo, made-up orders and figures.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Pause, Play, Search, TriangleAlert, X } from "lucide-react";
import { h, Card, Btn, Chip, fmt } from "./kit";
import { setFlow, useFlow, sampleAt } from "./flowStore";
import { Station } from "./samArt";
import { useSam, setPlay, step, columns, nextOf, moveTo, orderOf, stageBy, samAt, quoted, at } from "./samStore";

const raw = { "data-no-i18n": true };
const cx = (...a) => a.filter(Boolean).join(" ");
const LOOK = { wait: "bg-white border-slate-300 text-slate-700", work: "bg-orange-500 border-orange-600 text-white", done: "bg-emerald-600 border-emerald-700 text-white", late: "bg-rose-600 border-rose-700 text-white ring-2 ring-rose-300" };
const WORD = { wait: "Waiting", work: "In progress", done: "Done", late: "Late" };
const RANK = { done: 0, late: 1, work: 2, wait: 3 }; // read from the bottom up: waiting, in progress, done
const SHOW = 7;
const GROUP = { quote: "#1d4ed8", prod: "#047857", post: "#b45309" };
const pcs = (q) => (q >= 1e4 ? Math.round(q / 1e3) + "k" : Number(q).toLocaleString());
const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const SamBoard = ({ styleOf, onOpen, minutes }) => {
  const st = useSam(), x = useFlow(), [q, setQ] = useState(""), [all, setAll] = useState({}), wall = useRef(null), spots = useRef({}), hold = useRef(false);
  const open = x.open ? x.style : "", cols = columns(st.orders), find = q.trim().toLowerCase();
  const info = useMemo(() => Object.fromEntries(st.orders.map((o) => { const s = styleOf(o); return [o.fsn, { garment: s.garment, buyer: s.buyer, qty: s.qty, sam: samAt(o.fsn, minutes(s), o.stage) }]; })), [st.orders, styleOf, minutes]);
  const hit = (o) => !find || (o.fsn + " " + info[o.fsn].garment + " " + info[o.fsn].buyer).toLowerCase().includes(find);
  const show = (o) => { onOpen(o); setFlow({ ...sampleAt(o.fsn, o.stage), style: o.fsn, open: true, story: -1 });
    setTimeout(() => { const el = document.getElementById("sam-order"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: calm() ? "auto" : "smooth" }); }, 80); };

  // the orders move by themselves; the open one stays, and nothing moves while the pointer is on the board or the tab is hidden
  useEffect(() => { if (!st.play || x.story >= 0) return undefined;
    const id = setInterval(() => { if (document.hidden || hold.current) return; const m = step(open); if (m) { const o = orderOf(m.fsn); if (o) onOpen(o, true); } }, 1500);
    return () => clearInterval(id); }, [st.play, x.story, open, onOpen]);

  // an order that changed its place slides there from where it was
  useLayoutEffect(() => { const el = wall.current; if (!el) return; const now = {}, base = el.getBoundingClientRect(), quiet = calm();
    el.querySelectorAll("[data-order]").forEach((b) => { b.style.transition = "none"; b.style.transform = ""; const r = b.getBoundingClientRect(); now[b.dataset.order] = { x: r.left - base.left + el.scrollLeft, y: r.top - base.top, b }; });
    if (!quiet) Object.entries(now).forEach(([k, n]) => { const o = spots.current[k], b = n.b; if (!o || (Math.abs(o.x - n.x) < 3 && Math.abs(o.y - n.y) < 3)) return;
      b.style.transform = `translate(${o.x - n.x}px,${o.y - n.y}px)`; b.style.zIndex = Math.abs(o.x - n.x) > 3 ? 20 : ""; void b.offsetWidth; b.style.transition = "transform 1.1s cubic-bezier(.4,0,.2,1)"; b.style.transform = "translate(0,0)"; });
    spots.current = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, { x: v.x, y: v.y }]));
  }, [st.orders, all, cols.length]);

  // the opened order's column is brought into sight
  const mine = open && (st.orders.find((o) => o.fsn === open) || {}).stage;
  useEffect(() => { const el = wall.current, c = mine && el && el.querySelector(`[data-stage="${mine}"]`); if (!c) return; const l = c.offsetLeft, r = l + c.offsetWidth; if (l < el.scrollLeft || r > el.scrollLeft + el.clientWidth) el.scrollTo({ left: l - (el.clientWidth - c.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" }); }, [mine, open]);

  const n = (k) => st.orders.filter((o) => o.status === k).length;
  return h("section", { "data-sam-board": true, className: "mb-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm" },
    h("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-200 px-4 py-2.5" },
      h("div", null, h("h2", { className: "text-[16px] font-extrabold leading-tight text-gray-900" }, "SAM flow"), h("p", { className: "text-[12.5px] text-gray-600" }, "From the sales allocation to post costing. Click an order to open its page.")),
      h("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-semibold text-gray-700" }, h("span", null, h("b", { ...raw, className: "mr-1 tabular-nums text-gray-900" }, st.orders.length), h("span", null, "orders")),
        ["wait", "work", "done", "late"].map((k) => h("span", { key: k, className: "inline-flex items-center gap-1.5" }, h("span", { className: cx("inline-block h-3 w-5 rounded-full border", LOOK[k].replace("ring-2 ring-rose-300", "")) }), h("span", null, WORD[k]), h("b", { ...raw, className: "tabular-nums" }, n(k))))),
      h("div", { className: "ml-auto flex items-center gap-2" },
        h("label", { className: "flex items-center gap-1.5 rounded-lg border border-gray-300 px-2 py-1.5" }, h(Search, { size: 14, className: "text-gray-500" }), h("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Find an order", "aria-label": "Find an order", className: "w-32 bg-transparent text-[13px] outline-none" })),
        h("button", { type: "button", "aria-pressed": st.play, "data-sam-play": true, onClick: () => setPlay(!st.play), className: "inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-gray-800 hover:bg-gray-50" }, h(st.play ? Pause : Play, { size: 14 }), h("span", null, st.play ? "Pause" : "Move orders")))),
    h("div", { ref: wall, tabIndex: 0, role: "region", "aria-label": "SAM flow", onMouseEnter: () => { hold.current = true; }, onMouseLeave: () => { hold.current = false; }, className: "relative overflow-x-auto overflow-y-hidden pb-2", style: { background: "radial-gradient(#d5dad5 1px, transparent 1.2px) 0 0/14px 14px #eceeea" } },
      h("div", { className: "grid", style: { gridTemplateColumns: `repeat(${cols.length}, minmax(120px, 1fr))` } }, cols.map((c, i) => {
        const list = st.orders.filter((o) => o.stage === c.k).sort((a, b) => RANK[a.status] - RANK[b.status]), late = list.some((o) => o.status === "late"), full = all[c.k] || find;
        // the fold keeps the late and working orders in sight; the waiting ones fold first
        const keep = full || list.length <= SHOW ? list : list.filter((o) => [...list].sort((a, b) => ({ late: 0, work: 1, done: 2, wait: 3 }[a.status] - { late: 0, work: 1, done: 2, wait: 3 }[b.status])).slice(0, SHOW).includes(o)), more = list.length - keep.length, color = GROUP[c.group] || "#475569";
        return h("div", { key: c.k, "data-stage": c.k, className: "relative flex min-w-0 flex-col items-center px-1 pt-1" },
          i < cols.length - 1 && h("span", { "aria-hidden": true, className: "absolute right-0 top-[52px] z-10 translate-x-1/2 text-slate-500" }, h(ArrowRight, { size: 17 })),
          h("div", { className: "relative w-full max-w-[158px]" }, h(Station, { k: c.k, side: c.who.toUpperCase(), color }), h("span", { ...raw, className: "absolute left-1 top-1.5 flex h-[20px] min-w-[20px] items-center justify-center rounded-full text-[11px] font-bold text-white", style: { background: color } }, i + 1)),
          h("div", { title: c.text, className: "-mt-1 flex min-h-[34px] w-full items-center justify-center px-1 text-center" }, h("h3", { className: "text-[12.5px] font-bold leading-[1.25] text-gray-900", style: { textWrap: "balance" } }, c.title)),
          h("div", { className: cx("mt-1 rounded-full border-2 bg-white px-2.5 text-[12px] font-extrabold leading-[22px]", late ? "border-rose-500 text-rose-700" : "border-emerald-600 text-emerald-800") }, h("span", { ...raw, className: "tabular-nums" }, list.length + " "), h("span", { className: "font-semibold" }, "orders")),
          h("div", { className: "mb-1 mt-1 text-[11px] font-medium text-slate-600" }, quoted(c.k) ? "SAM in minutes" : "Order pieces"),
          h("div", { className: "mt-auto flex w-full flex-col items-center justify-end gap-1 border-t border-dashed border-slate-400/60 pt-2", style: { minHeight: 218 } },
            (more > 0 || (all[c.k] && list.length > SHOW)) && h("button", { type: "button", onClick: () => setAll((a) => ({ ...a, [c.k]: !a[c.k] })), "aria-label": more > 0 ? "Show all" : "Show less", className: "mb-auto rounded-full border border-slate-400 bg-white px-2 text-[11.5px] font-bold leading-5 text-slate-700 hover:bg-slate-100" }, h("span", raw, more > 0 ? "+" + more : "–")),
            keep.map((o) => { const v = info[o.fsn], on = o.fsn === open; return h("button", { key: o.fsn, type: "button", "data-order": o.fsn, "data-status": o.status, "aria-pressed": on, "aria-label": `${o.fsn}, ${c.title}, ${WORD[o.status]}`, title: `${o.fsn} · ${v.garment} · ${Number(v.qty).toLocaleString()} pcs · ${WORD[o.status]}`, onClick: () => show(o),
              className: cx("relative whitespace-nowrap rounded-full border px-2 text-[11.5px] font-extrabold leading-[21px] shadow-sm hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600", LOOK[o.status], on && "outline outline-[3px] outline-offset-1 outline-blue-600", find && (hit(o) ? "ring-2 ring-blue-500" : "opacity-25")) },
              h("span", raw, o.status === "late" && h(TriangleAlert, { size: 11, className: "mr-0.5 inline -translate-y-px" }), o.fsn, h("span", { className: "ml-1 font-semibold tabular-nums" }, v.sam ? fmt(v.sam, 1) : pcs(v.qty)))); })));
      }))));
};

/** The open order: its minutes at every stage it went through, and what happens next. */
export const SamOrder = ({ fsn, styleOf, onOpen, minutes }) => {
  const st = useSam(), o = orderOf(fsn);
  if (!o) return null;
  const s = styleOf(o), gsd = minutes(s), cols = columns(st.orders), first = samAt(fsn, gsd, "quote"), now = samAt(fsn, gsd, o.stage), go = nextOf(o), S = stageBy(o.stage);
  const move = (k) => { moveTo(fsn, k); const n = orderOf(fsn); onOpen(n, true); setFlow(sampleAt(fsn, k)); };
  return h(Card, { className: "mb-3" },
    h("div", { className: "flex flex-wrap items-start justify-between gap-3" },
      h("div", null, h("div", { className: "flex flex-wrap items-center gap-2" }, h("h2", { ...raw, className: "text-[20px] font-extrabold leading-tight text-gray-900" }, fsn), h(Chip, { tone: o.status === "late" ? "red" : o.status === "done" ? "green" : o.status === "work" ? "orange" : "gray" }, WORD[o.status]), h("span", { ...raw, className: "text-[13px] text-gray-600" }, s.buyer + " · " + Number(s.qty).toLocaleString() + " pcs")),
        h("p", { className: "mt-1 text-[14px] text-gray-700" }, h("b", null, S.title), h("span", null, ": "), h("span", null, S.text))),
      h("div", { className: "flex flex-wrap items-center gap-2" }, go.map(([k, l, main]) => h(Btn, { key: k, tone: main ? "green" : "white", onClick: () => move(k) }, h("span", null, l), main && h(ArrowRight, { size: 14 }))), h(Btn, { onClick: () => setFlow({ open: false, story: -1 }) }, h(X, { size: 14 }), h("span", null, "Close the order")))),
    h("ol", { className: "mt-3 grid gap-1.5", style: { gridTemplateColumns: "repeat(auto-fit, minmax(88px, 1fr))" } }, cols.map((c) => { const been = o.path.includes(c.k), here = c.k === o.stage, past = at(c.k) < at(o.stage), v = been && quoted(c.k) ? samAt(fsn, gsd, c.k) : null;
      return h("li", { key: c.k, "data-been": been || undefined, "aria-current": here ? "step" : undefined, className: cx("flex flex-col justify-between rounded-lg border px-2 py-2", here ? "border-2 border-emerald-600 bg-emerald-50" : been ? "border-gray-200 bg-white" : "border-dashed border-gray-300 bg-gray-50") },
        h("div", { className: cx("text-[12px] font-semibold leading-tight", been ? "text-gray-800" : "text-gray-500") }, c.title),
        h("div", { className: "mt-1.5 flex items-baseline gap-1" }, v !== null ? [h("b", { key: "v", ...raw, className: "text-[17px] font-extrabold tabular-nums text-gray-900" }, fmt(v, 2)), h("span", { key: "m", className: "text-[11.5px] text-gray-600" }, "min")] : been ? h(Check, { size: 16, className: "text-emerald-600" }) : h("span", { className: "text-[12px] text-gray-500" }, past ? "Not needed" : "Not yet"))); })),
    quoted(o.stage) && o.stage !== "quote" && h("p", { className: "mt-2.5 text-[13.5px] text-gray-700" }, h("span", null, "First quotation"), h("b", { ...raw, className: "tabular-nums" }, " " + fmt(first, 2) + " → "), h("span", null, "now"), h("b", { ...raw, className: "tabular-nums" }, " " + fmt(now, 2) + " "), h("span", null, "min"), h("b", { ...raw, className: "ml-1 tabular-nums " + (now <= first ? "text-emerald-700" : "text-rose-700") }, "(" + (now <= first ? "−" : "+") + fmt(Math.abs(now / first - 1) * 100, 0) + "%)")));
};
