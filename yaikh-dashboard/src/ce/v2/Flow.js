// CE v2 · the first view of the four Production modules: one style from the buyer's documents to a balanced sewing line
// (Gamini's design, 2026-12-30). FlowHead is the bar on top of all four, with the style, its progress and the guided story;
// SampleFlow, StageCost, StageSteps and TargetLine are the four views. The earlier screens stay one tab away.
// Rules and data: flowStore.js. Training demo: TEST FACTORY CO LTD, made-up styles and figures.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Barcode, Check, ChevronLeft, ChevronRight, CircleDollarSign, ListChecks, Minus, Monitor, Play, Plus, RotateCcw, Scale, Search, Shirt, Square, TriangleAlert, UserPlus, Users, X } from "lucide-react";
import { h, Shell, Card, Btn, Input, Select, Chip, fmt, useToast } from "./kit";
import { useLang } from "./opKit";
import { nameIn } from "./opStore";
import { Sketch } from "../sketches";
import { STAGES, stageOf, functions, usedOf, analyse, costOf, SAMPLE_STEPS, ROUNDS, DOCS, COMMENTS, measures, materials, roundCost, sampleOf, setSample, useFlow, setFlow, flowNow, flip, lineOps, lineKey, lineOf, setLine, solve, addAtSlowest, fillAll, shareSmall, canShare, STORY, playStory } from "./flowStore";

const CE = "/dashboard/ce/";
const usd = (v, d = 3) => "$" + fmt(v, d);
const raw = { "data-no-i18n": true };
const cx = (...a) => a.filter(Boolean).join(" ");
const pick = (styles, x) => styles.find((s) => s.fsn === x.style) || styles[0];
const Raw = ({ children, className }) => h("span", { ...raw, className }, children);

// ---- the bar on top of the four modules ------------------------------------------------------------------------------------
const MODS = [["product-development", "Product Development", Shirt], ["garment-analysis", "Garment Analysis", CircleDollarSign], ["operation-breakdown", "Operation Breakdown", ListChecks], ["line-balancing", "Line Balancing", Scale]];
const progress = (i, s, x) => {
  if (i === 0) { const p = sampleOf(s, x); return p.done ? ["Sample approved", "ok"] : ["Round " + (p.round + 1) + " of 3", "now"]; }
  if (i === 1) return [usd(analyse(s, x).total, 2) + " a piece", "ok"];
  if (i === 2) return [analyse(s, x).n + " functions", "ok"];
  const l = lineOf(s, x), r = solve(lineOps(s, x.src), l); return r.ok ? [r.people + " workers", "ok"] : ["Needs " + r.short.reduce((a, o) => a + o.short, 0) + " more workers", "bad"];
};
export const FlowHead = ({ now, styles }) => {
  const x = useFlow(), go = useNavigate(), s = pick(styles, x);
  return h("div", { className: "mb-3" },
    h("div", { className: "mb-2 flex flex-wrap items-center gap-2" },
      h("label", { className: "flex items-center gap-2 text-[12.5px] font-semibold text-gray-600" }, h("span", null, "Style"), h(Select, { value: s.fsn, onChange: (v) => setFlow({ style: v }), options: styles.map((t) => ({ value: t.fsn, label: t.fsn + " · " + t.garment })) })),
      h("span", { ...raw, className: "text-[12px] text-gray-500" }, s.buyer + " · " + Number(s.qty).toLocaleString() + " pcs"),
      h("button", { type: "button", "data-story": "play", onClick: () => playStory(0, go), className: "ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#0b0f19] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-black" }, h(Play, { size: 14 }), h("span", null, "Play the story"))),
    h("nav", { "aria-label": "Four steps of a style", className: "grid grid-cols-2 gap-1.5 md:grid-cols-4 md:gap-2" }, MODS.map(([path, title, icon], i) => { const on = now === i, [t, tone] = progress(i, s, x);
      return h("button", { key: path, type: "button", "data-flow": i + 1, "aria-current": on ? "step" : undefined, onClick: () => go(CE + path), className: cx("relative flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left", on ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : "border-gray-200 bg-white hover:border-emerald-400") },
        h("span", { className: cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", on ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-500") }, h(icon, { size: 18 })),
        h("span", { className: "min-w-0 flex-1" }, h("span", { className: "block text-[12.5px] font-bold leading-tight text-gray-900" }, h(Raw, null, i + 1 + " · "), h("span", null, title)),
          h("span", { className: cx("block text-[11.5px] font-semibold leading-tight", tone === "bad" ? "text-red-600" : tone === "now" ? "text-amber-700" : "text-emerald-700") }, t)),
        i < 3 && h(ArrowRight, { size: 15, className: "hidden shrink-0 text-gray-300 md:block" })); })),
    h(StoryBar));
};
const StoryBar = () => {
  const x = useFlow(), go = useNavigate(), i = x.story;
  useEffect(() => { if (i < 0) return undefined; const k = (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || "")) return; if (e.key === "ArrowRight") playStory(Math.min(i + 1, STORY.length - 1), go); else if (e.key === "ArrowLeft" && i) playStory(i - 1, go); else if (e.key === "Escape") setFlow({ story: -1 }); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [i, go]);
  useEffect(() => { if (i < 0) return undefined; const id = setTimeout(() => { const el = document.querySelector("[data-show]"); window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 72 : 0, behavior: "smooth" }); }, 350); return () => clearTimeout(id); }, [i]);
  if (i < 0) return null;
  const last = i === STORY.length - 1, b = "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-semibold ";
  return h("div", { role: "region", "aria-label": "Guided story", "data-story": "bar", className: "fixed bottom-[92px] left-1/2 z-[60] w-[calc(100vw-20px)] max-w-[720px] -translate-x-1/2 rounded-2xl bg-[#0b0f19] p-3 text-white shadow-2xl md:bottom-5" },
    h("div", { className: "flex gap-1", ...raw }, STORY.map((_, k) => h("span", { key: k, className: "h-1 flex-1 rounded-full " + (k <= i ? "bg-emerald-400" : "bg-white/20") }))),
    h("p", { className: "mt-2 min-h-[40px] text-[15px] font-medium leading-snug" }, STORY[i][1]),
    h("div", { className: "mt-2 flex items-center gap-2" }, h("span", { ...raw, className: "text-[12px] text-white/60 tabular-nums" }, i + 1 + " / " + STORY.length),
      h("span", { className: "ml-auto flex gap-2" }, h("button", { type: "button", onClick: () => setFlow({ story: -1 }), className: b + "text-white/80 hover:bg-white/10" }, h(X, { size: 15 }), h("span", null, "Close")),
        h("button", { type: "button", disabled: i === 0, onClick: () => playStory(i - 1, go), className: b + "bg-white/10 hover:bg-white/20 disabled:opacity-40" }, h(ChevronLeft, { size: 15 }), h("span", null, "Back")),
        !last && h("button", { type: "button", onClick: () => playStory(i + 1, go), className: b + "bg-emerald-600 hover:bg-emerald-500" }, h("span", null, "Next"), h(ChevronRight, { size: 15 })))));
};
/** The two views of a module: the new one and the detailed screen that was there. */
export const FlowTabs = ({ now, tabs }) => { const go = useNavigate();
  return h("div", { role: "tablist", className: "mb-3 flex flex-wrap gap-1 border-b border-gray-200" }, tabs.map(([path, label]) => h("button", { key: path, type: "button", role: "tab", "aria-selected": now === path, onClick: () => go(CE + path), className: cx("-mb-px border-b-2 px-3 py-2 text-[13px] font-semibold", now === path ? "border-emerald-600 text-emerald-700" : "border-transparent text-gray-500 hover:text-gray-900") }, label))); };
export const TABS = {
  pd: [["product-development", "Sample rounds"], ["product-development/operation-list", "Operation List"], ["product-development/operation-master", "Operation Master"]],
  ga: [["garment-analysis", "Cost of ten stages"], ["garment-analysis?view=sewing", "Sewing analysis"]],
  ob: [["operation-breakdown", "Stages and functions"], ["operation-breakdown/list", "Operations by style"]],
  lb: [["line-balancing", "People for the target"], ["line-balancing/day", "Whole day balance"]],
};
const Page = ({ km, title, now, tabs, styles, children }) => h(Shell, { km, title, wide: true }, h(FlowHead, { now, styles }), h(FlowTabs, { now: tabs[0][0], tabs }), children, flowNow().story >= 0 && h("div", { "aria-hidden": true, className: "h-40" }));
const NextBtn = ({ to, label }) => { const go = useNavigate(); return h("div", { className: "mt-3 flex justify-end" }, h("button", { type: "button", onClick: () => { go(CE + to); window.scrollTo(0, 0); }, className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700" }, h("span", null, label), h(ArrowRight, { size: 15 }))); };

// ==== 1 · PRODUCT DEVELOPMENT — sample rounds ================================================================================
export const SampleFlow = ({ styles }) => {
  const x = useFlow(), s = pick(styles, x), p = sampleOf(s, x), [view, setView] = useState(null);
  useEffect(() => { setView(null); }, [s.fsn, p.round, p.at, p.done]);
  const round = view ? view.round : p.round, at = view ? view.at : p.at, step = SAMPLE_STEPS[at], past = !!view, put = (n) => setSample(s.fsn, { ...p, ...n });
  const comments = COMMENTS(s.garment), M = measures(s, round, round < p.round || p.fixed || (past && round === p.round && at < p.at)), bad = M.filter((m) => !m.ok);
  const reached = (i) => round < p.round || p.done || i <= p.at;
  const costs = ROUNDS.map((_, i) => roundCost(s, i, x)), spent = costs.slice(0, p.round + 1).reduce((a, c) => a + c.total, 0);
  const next = () => put({ at: p.at + 1 }), stuck = step.k === "qa" && bad.length > 0;
  const act = past ? h(Btn, { onClick: () => setView(null) }, "Back to the current step")
    : p.done ? h(Btn, { onClick: () => setSample(s.fsn, { round: 0, at: 0, done: false, fixed: false }) }, h(RotateCcw, { size: 13 }), h("span", null, "Start again from round 1"))
    : stuck ? h(Btn, { tone: "orange", onClick: () => put({ fixed: true }) }, "Fix and sew again")
    : step.k === "buyer" ? h(Fragment, null, p.round < 2 && h(Btn, { tone: "orange", onClick: () => put({ round: p.round + 1, at: 0, fixed: p.round + 1 > 0 }) }, "Buyer asks for a change"), h(Btn, { tone: "green", onClick: () => put({ done: true }) }, h(Check, { size: 14 }), h("span", null, "Buyer approves")))
    : h(Btn, { tone: "green", onClick: next }, h("span", null, "Next step"), h(ArrowRight, { size: 14 }));
  const row = (a, b, c) => h("div", { key: a, className: "flex items-baseline justify-between gap-3 border-b border-gray-100 py-1.5 text-[13px]" }, h("span", { className: "font-medium text-gray-900" }, a), h("span", { className: "text-right text-gray-600" }, b, c));
  const Body = () => {
    if (step.k === "docs") return h("div", null, round > 0 && h("p", { className: "mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900" }, h("b", null, "Buyer's change"), h("span", null, " "), h("span", null, comments[round - 1])),
      h("div", { className: "grid gap-x-6 sm:grid-cols-2" }, DOCS.map((d) => h("div", { key: d, className: "flex items-center gap-2 border-b border-gray-100 py-2 text-[13px]" }, h(Check, { size: 15, className: "text-emerald-600" }), h("span", null, d)))));
    if (step.k === "bom") return h("div", null, materials(s).map(([n, d, q, u]) => row(n, h("span", null, d), h("b", { ...raw, className: "ml-3 tabular-nums text-gray-900" }, q + " " + u))), h("p", { className: "mt-2 text-[12px] text-gray-500" }, "Amounts are for one piece."));
    if (step.k === "qa") return h("div", null, h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full min-w-[420px] text-[13px]" }, h("thead", null, h("tr", { className: "text-left text-[11.5px]" }, ["Measuring point", "Buyer's size", "Allowed", "Sample", "Result"].map((c) => h("th", { key: c, className: "px-2 py-1.5" }, c)))),
      h("tbody", null, M.map((m) => h("tr", { key: m.name, className: "border-b border-gray-100" }, h("td", { className: "px-2 py-1.5 font-medium" }, m.name), h("td", { ...raw, className: "px-2 tabular-nums" }, m.spec + " cm"), h("td", { ...raw, className: "px-2 tabular-nums text-gray-500" }, "± " + m.tol), h("td", { ...raw, className: "px-2 font-bold tabular-nums " + (m.ok ? "" : "text-red-600") }, m.got + " cm"), h("td", { className: "px-2" }, h(Chip, { tone: m.ok ? "green" : "red" }, m.ok ? "OK" : "Too small"))))))),
      h("p", { className: cx("mt-2 rounded-lg px-3 py-2 text-[13px]", bad.length ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900") }, bad.length ? "Not ready for the buyer. Fix the size and sew it again." : "All sizes are right. The sample can go to the buyer."));
    if (step.k === "sew") return h("div", null, row("Operations", h("b", raw, (s.versions[s.versions.length - 1] || { ops: [] }).ops.length)), row("Sewing time", h("b", null, fmt((s.versions[s.versions.length - 1] || { ops: [] }).ops.reduce((a, o) => a + o.smv, 0), 2) + " min")), row("Samples sewn", h("b", raw, costs[round].n)), h("p", { className: "mt-2 text-[12px] text-gray-500" }, "The same operations go on to Garment Analysis and Line Balancing."));
    if (step.k === "buyer") return h("blockquote", { className: cx("rounded-xl border-l-4 px-4 py-3 text-[15px] font-medium", round === 2 || (p.done && round === p.round) ? "border-emerald-500 bg-emerald-50 text-emerald-900" : "border-amber-500 bg-amber-50 text-amber-900") }, p.done && round === p.round ? comments[2] : comments[round]);
    if (step.k === "send") return h("div", null, ["Sample with its label", "Measurement report", "Material list"].map((d) => h("div", { key: d, className: "flex items-center gap-2 border-b border-gray-100 py-2 text-[13px]" }, h(Check, { size: 15, className: "text-emerald-600" }), h("span", null, d))));
    return h("div", null, row("Samples to make", h("b", raw, costs[round].n)), row("Main fabric", h("b", raw, fmt(costs[round].n * 1.4, 1) + " m")), row("Fabric", h("span", null, s.fabric), h("span", raw, " · " + s.comp)));
  };
  return h(Page, { km: "ការអភិវឌ្ឍផលិតផល", title: "Product Development", now: 0, tabs: TABS.pd, styles },
    h("div", { className: "mb-3 flex flex-wrap items-center gap-2" }, ROUNDS.map((r, i) => { const done = i < p.round || (p.done && i === p.round), now = i === p.round && !p.done, off = i > p.round, sel = i === round;
      return h("button", { key: r, type: "button", disabled: off, "data-round": i + 1, onClick: () => setView(i === p.round ? null : { round: i, at: 7 }), className: cx("flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold", sel ? "border-gray-900 bg-gray-900 text-white" : done ? "border-emerald-300 bg-emerald-50 text-emerald-800" : now ? "border-amber-300 bg-amber-50 text-amber-800" : "border-dashed border-gray-300 text-gray-400") },
        done ? h(Check, { size: 14 }) : h(Raw, null, i + 1), h("span", null, r)); }), p.done && h(Chip, { tone: "green" }, "Sample approved")),
    // the eight steps of this round
    h("ol", { className: "mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 xl:grid-cols-8" }, SAMPLE_STEPS.map((t, i) => { const ok = reached(i), on = i === at, isNow = round === p.round && i === p.at && !p.done, wrong = t.k === "qa" && isNow && bad.length > 0;
      return h("li", { key: t.k }, h("button", { type: "button", disabled: !ok, "data-step": t.k, "aria-current": on ? "step" : undefined, onClick: () => setView(isNow ? null : { round, at: i }), className: cx("flex h-full w-full flex-col rounded-xl border-2 px-2.5 py-2 text-left", on ? "border-emerald-600 bg-emerald-50" : ok ? "border-gray-200 bg-white hover:border-emerald-300" : "border-dashed border-gray-200 bg-white/60") },
        h("span", { className: "flex items-center justify-between" }, h("span", { className: "text-[11px] font-semibold text-gray-500" }, t.who), h("span", { ...raw, className: cx("flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold", wrong ? "bg-red-600 text-white" : isNow ? "bg-amber-500 text-white" : ok ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-500") }, wrong ? "!" : ok && !isNow ? "✓" : i + 1)),
        h("span", { className: cx("mt-0.5 text-[13px] font-bold leading-tight", ok ? "text-gray-900" : "text-gray-400") }, t.title))); })),
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" },
      h(Card, null, h("div", { className: "flex flex-wrap items-start gap-4" }, h("div", { className: "min-w-0 flex-1 basis-[300px]" },
        h("div", { className: "flex flex-wrap items-center gap-2" }, h("h2", { className: "text-[18px] font-extrabold text-gray-900" }, step.title), h(Chip, { tone: "gray" }, step.who), step.sys && h("span", { ...raw, className: "rounded bg-blue-600 px-1.5 py-0.5 text-[10.5px] font-bold text-white" }, step.sys)),
        h("p", { className: "mb-3 mt-0.5 text-[13.5px] text-gray-600" }, step.text), h(Body)), h("div", { className: "hidden shrink-0 sm:block" }, h(Sketch, { text: s.garment, size: 150, card: false, label: false }))),
        h("div", { className: "mt-4 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3" }, act)),
      h(Card, { title: "Rounds and sample cost" },
        ROUNDS.map((r, i) => { const off = i > p.round, c = costs[i]; return h("div", { key: r, className: cx("border-b border-gray-100 py-2", off && "opacity-40") }, h("div", { className: "flex items-baseline justify-between gap-2 text-[13px]" }, h("span", { className: "font-bold text-gray-900" }, r), h("b", { ...raw, className: "tabular-nums" }, off ? "–" : usd(c.total, 2))),
          h("div", { className: "text-[12px] text-gray-600" }, off ? "Only if the buyer asks" : i < p.round || p.done ? (p.done && i === p.round ? comments[2] : comments[i]) : "In progress")); }),
        h("div", { className: "mt-2 grid grid-cols-2 gap-x-4 text-[12.5px] text-gray-600" }, [["Fabric", "fabric"], ["Thread", "thread"], ["Sample work", "work"], ["Courier", "post"]].map(([l, k]) => h("div", { key: k, className: "flex justify-between py-0.5" }, h("span", null, l), h("span", { ...raw, className: "tabular-nums" }, usd(costs.slice(0, p.round + 1).reduce((a, c) => a + c[k], 0), 2))))),
        h("div", { className: "mt-2 flex items-baseline justify-between border-t border-gray-200 pt-2 text-[14px] font-extrabold" }, h("span", null, "Spent on samples"), h("span", { ...raw, className: "tabular-nums" }, usd(spent, 2))))),
    h(NextBtn, { to: "garment-analysis", label: "Garment Analysis" }));
};

// ==== 2 · GARMENT ANALYSIS — ten stages in money ================================================================================
const Num = ({ label, value, on, step, pre, post }) => h("label", { className: "text-[12px]" }, h("div", { className: "mb-0.5 font-semibold text-gray-600" }, label), h("div", { className: "flex items-center gap-1" }, pre && h(Raw, null, pre), h(Input, { type: "number", min: 0, step, value, onChange: (e) => on(Math.max(0, Number(e.target.value) || 0)), className: "!w-24 tabular-nums" }), post && h(Raw, null, post)));
export const StageCost = ({ styles }) => {
  const x = useFlow(), go = useNavigate(), s = pick(styles, x), a = analyse(s, x), max = Math.max(...a.rows.map((r) => r.cost));
  const open = (r) => { setFlow({ stage: r.k, fn: "" }); go(CE + "operation-breakdown"); };
  const seg = (v, c, k) => v > 0 && h("span", { key: k, className: "block h-full first:rounded-l last:rounded-r", style: { width: (v / max) * 100 + "%", background: c } });
  const C = { labour: "#2563eb", service: "#0d9488", loss: "#ea580c" };
  return h(Page, { km: "ការវិភាគសម្លៀកបំពាក់", title: "Garment Analysis", now: 1, tabs: TABS.ga, styles },
    h("div", { className: "mb-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]" },
      h("div", { className: "flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-gray-200 bg-white px-4 py-3" },
        h("div", null, h("div", { className: "text-[12px] font-semibold text-gray-500" }, "Cost of one piece"), h("div", { ...raw, "data-total": true, className: "text-[34px] font-extrabold leading-none text-gray-900 tabular-nums" }, usd(a.total))),
        [["Labour", a.labour, C.labour], ["Paid by the piece", a.service, C.service], ["Loss and rework", a.loss, C.loss]].map(([l, v, c]) => h("div", { key: l }, h("div", { className: "flex items-center gap-1.5 text-[12px] text-gray-500" }, h("span", { className: "h-2.5 w-2.5 rounded-sm", style: { background: c } }), h("span", null, l)), h("div", { ...raw, className: "text-[18px] font-bold tabular-nums" }, usd(v)))),
        h("div", null, h("div", { className: "text-[12px] text-gray-500" }, "Whole order"), h("div", { ...raw, className: "text-[18px] font-bold tabular-nums" }, "$" + Math.round(a.total * s.qty).toLocaleString()))),
      h("div", { className: "flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3" }, h(Num, { label: "Cost per minute (CPM)", value: x.cpm, step: 0.005, pre: "$", on: (v) => setFlow({ cpm: v }) }), h(Num, { label: "Sewn again", value: x.redo, step: 1, post: "%", on: (v) => setFlow({ redo: Math.min(100, v) }) }), h(Num, { label: "Fabric loss a piece", value: x.fabricLoss, step: 0.01, pre: "$", on: (v) => setFlow({ fabricLoss: v }) }))),
    h("p", { className: "mb-3 rounded-lg bg-orange-50 px-3 py-2 text-[13.5px] text-orange-900" }, h("b", null, a.top.k), h("span", null, " "), h("span", null, "costs the most:"), h("b", raw, " " + usd(a.top.cost) + " · " + fmt((a.top.cost / (a.total || 1)) * 100, 0) + "%"), h("span", null, " "), h("span", null, "Improve this stage first.")),
    h(Card, { title: "Ten stages", sub: "Minutes × cost per minute + paid by the piece + loss. Click a stage to see its steps.", pad: false },
      h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full min-w-[720px] text-[13px]" },
        h("thead", null, h("tr", { className: "text-[11.5px]" }, [["Stage", 1], ["Functions"], ["Minutes"], ["Labour"], ["Paid by the piece"], ["Loss"], ["Cost a piece"], ["Share", 1]].map(([c, l]) => h("th", { key: c, className: "px-3 py-2 " + (l ? "text-left" : "text-right") }, c)))),
        h("tbody", null, a.rows.map((r, i) => h("tr", { key: r.k, "data-stage": r.k, onClick: () => open(r), className: cx("cursor-pointer border-b border-gray-100 hover:bg-emerald-50/50", r.k === a.top.k && "bg-orange-50/60") },
          h("td", { className: "px-3 py-2" }, h("button", { type: "button", className: "flex items-center gap-2 text-left" }, h("span", { ...raw, className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11.5px] font-bold text-white", style: { background: r.color } }, i + 1), h("span", null, h("b", { className: "block leading-tight text-gray-900" }, r.k), h("span", { className: "block text-[11.5px] leading-tight text-gray-500" }, r.what)))),
          [r.n || "–", r.min ? fmt(r.min, 2) : "–", r.labour ? usd(r.labour) : "–", r.service ? usd(r.service) : "–", r.loss ? usd(r.loss) : "–"].map((v, k) => h("td", { key: k, ...raw, className: "px-3 text-right tabular-nums text-gray-700" }, v)),
          h("td", { ...raw, className: "px-3 text-right font-bold tabular-nums text-gray-900" }, r.cost ? usd(r.cost) : "–"),
          h("td", { className: "w-[30%] px-3" }, h("div", { className: "flex items-center gap-2" }, h("div", { className: "flex h-3.5 flex-1 gap-[2px]" }, seg(r.labour, C.labour, 1), seg(r.service, C.service, 2), seg(r.loss, C.loss, 3)), h("span", { ...raw, className: "w-9 text-right text-[12px] tabular-nums text-gray-600" }, fmt(r.share, 0) + "%")))))),
        h("tfoot", null, h("tr", { className: "bg-gray-50 font-bold" }, h("td", { className: "px-3 py-2" }, "Total"), [a.n, fmt(a.min, 2), usd(a.labour), usd(a.service), usd(a.loss), usd(a.total)].map((v, k) => h("td", { key: k, ...raw, className: "px-3 text-right tabular-nums" }, v)), h("td", null)))))),
    h(NextBtn, { to: "operation-breakdown", label: "Operation Breakdown" }));
};

// ==== 3 · OPERATION BREAKDOWN — the coded functions of ten stages ==================================================================
const days = (n) => n + (n === 1 ? " day" : " days");
const fnTime = (f) => (f.lead && !f.smv ? f.lead + " working day" : f.lead ? fmt(f.smv, 2) + " min or " + days(f.lead) : fmt(f.smv, 2) + " min");
export const StageSteps = ({ styles }) => {
  const x = useFlow(), go = useNavigate(), lang = useLang(), s = pick(styles, x), [q, setQ] = useState(""), [toast, toastNode] = useToast(), det = useRef(null);
  const all = usedOf(s, x), total = all.length, find = q.trim().toLowerCase();
  const list = find ? all.filter((f) => (/^\d+$/.test(find) ? f.no === Number(find) || new RegExp("-0*" + find + "$").test(f.code) : (f.code + " " + f.name + " " + f.stage).toLowerCase().includes(find))) : all.filter((f) => f.stage === x.stage);
  const f = list.find((r) => r.code === x.fn) || list.find((r) => r.used) || list[0], st = stageOf(f ? f.stage : x.stage), i = STAGES.indexOf(st), after = STAGES[i + 1];
  const Name = ({ r, className }) => (r.sewn ? h("span", { ...raw, className }, nameIn(r.op, lang)) : h("span", { className }, r.name));
  const sel = (code) => { setFlow({ fn: code }); if (window.innerWidth < 1024 && det.current) setTimeout(() => det.current && det.current.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const field = (l, v) => h("div", { key: l, className: "flex items-baseline justify-between gap-3 border-b border-gray-100 py-1.5 text-[13px]" }, h("span", { className: "text-gray-500" }, l), h("span", { className: "text-right font-semibold text-gray-900" }, v));
  return h(Page, { km: "ការបំបែកប្រតិបត្តិការ", title: "Operation Breakdown", now: 2, tabs: TABS.ob, styles }, toastNode,
    h("ol", { className: "mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-5 xl:grid-cols-10" }, STAGES.map((t, k) => { const mine = all.filter((r) => r.stage === t.k), on = !find && t.k === x.stage;
      return h("li", { key: t.k }, h("button", { type: "button", "data-stage": t.k, "aria-pressed": on, onClick: () => { setQ(""); setFlow({ stage: t.k, fn: "" }); }, className: "h-full w-full rounded-xl border-2 bg-white px-2.5 py-2 text-left hover:shadow", style: { borderColor: on ? t.color : "#e5e7eb", background: on ? t.color : "#fff" } },
        h("span", { className: "flex items-center gap-1.5 text-[13px] font-bold " + (on ? "text-white" : "text-gray-900") }, h(Raw, { className: "text-[11px] opacity-70" }, k + 1), h("span", null, t.k)),
        h("span", { ...raw, className: "text-[11.5px] tabular-nums " + (on ? "text-white/85" : "text-gray-500") }, mine.filter((r) => r.used).length + " / " + mine.length))); })),
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" },
      h(Card, { pad: false, title: find ? "Search" : st.k, sub: find ? null : st.what, right: h("span", { className: "flex w-full items-center rounded-lg border border-gray-200 bg-white pl-2.5 sm:w-64" }, h(Search, { size: 14, className: "shrink-0 text-gray-400" }), h("input", { value: q, onChange: (e) => { setQ(e.target.value); setFlow({ fn: "" }); }, placeholder: "Number, code or name", "aria-label": "Number, code or name", className: "min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-[13px] outline-none" }), q && h("button", { type: "button", "aria-label": "Clear", onClick: () => setQ(""), className: "px-2 text-gray-400" }, h(X, { size: 14 }))) },
        h("div", { className: "max-h-[520px] overflow-auto" }, h("table", { className: "w-full text-[13px]" }, h("thead", null, h("tr", { className: "text-left text-[11.5px]" }, ["No.", "Function", "Time", "Cost a piece", "This style"].map((c, k) => h("th", { key: c, className: "px-3 py-2 " + (k === 3 ? "text-right" : "") }, c)))),
          h("tbody", null, !list.length ? h("tr", null, h("td", { colSpan: 5, className: "px-3 py-10 text-center text-gray-500" }, "No function matches.")) : list.map((r) => h("tr", { key: r.code, "data-fn": r.code, onClick: () => sel(r.code), className: cx("cursor-pointer border-b border-gray-100", f && r.code === f.code ? "bg-emerald-50" : "hover:bg-gray-50") },
            h("td", { ...raw, className: "px-3 py-2 tabular-nums text-gray-500" }, r.no), h("td", { className: "px-3 py-2" }, h("button", { type: "button", className: "text-left" }, h(Name, { r, className: "block font-semibold leading-tight text-gray-900" }), h("span", { ...raw, className: "font-mono text-[11.5px] text-blue-700" }, r.code))),
            h("td", { className: "px-3 tabular-nums text-gray-700" }, fnTime(r)), h("td", { ...raw, className: "px-3 text-right tabular-nums" }, usd(costOf(r, x.cpm))), h("td", { className: "px-3" }, r.used ? h(Chip, { tone: "green" }, "Used") : h("span", { ...raw, className: "text-gray-300" }, "–"))))))),
        h("div", { className: "border-t border-gray-100 px-3 py-2 text-[12px] text-gray-500" }, "The list has " + total + " functions in ten stages.")),
      f && h("div", { ref: det, className: "scroll-mt-20" }, h(Card, null,
        h("div", { className: "flex items-center gap-2" }, h("span", { ...raw, className: "rounded-md px-2 py-1 font-mono text-[14px] font-bold text-white", style: { background: st.color }, "data-code": f.code }, f.code), h(Chip, { tone: f.status === "Active" ? "green" : "amber" }, f.status), h("span", { ...raw, className: "ml-auto text-[12px] text-gray-500" }, f.rev)),
        h("h2", { className: "mb-2 mt-2 text-[19px] font-extrabold leading-tight text-gray-900" }, h(Name, { r: f })),
        field("Stage", st.k), field("Machine or tool", h("span", null, f.tool)), field("Time", h("span", null, fnTime(f))),
        field("Cost a piece", f.rate ? h("span", null, h("span", raw, usd(f.rate, 2)), h("span", { className: "ml-1 font-normal text-gray-500" }, "paid by the piece")) : h("span", raw, fmt(f.smv, 2) + " × $" + x.cpm + " = " + usd(costOf(f, x.cpm)))),
        f.ref && f.ref !== f.code && field("Operation Master", h(Raw, { className: "font-mono" }, f.ref)),
        h("div", { className: "mt-3 text-[12px] font-semibold text-gray-500" }, "Steps"), h("ol", { className: "mt-1 space-y-1.5" }, st.steps.map((t, k) => h("li", { key: t, className: "flex items-start gap-2 text-[13px]" }, h("span", { ...raw, className: "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-bold text-gray-600" }, k + 1), h("span", null, t)))),
        h("div", { className: "mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[12.5px]" }, h("b", null, st.out), h(ArrowRight, { size: 14, className: "text-gray-400" }), h("span", null, after ? after.k : "Shipping")),
        h("div", { className: "mt-3 flex justify-end gap-2 border-t border-gray-100 pt-3" }, f.sewn ? h(Btn, { onClick: () => go(CE + "product-development/" + s.fsn) }, "Change in Operation List") : h(Btn, { tone: f.used ? "white" : "green", onClick: () => { flip(s, f); toast(f.used ? "Removed from this style" : "Added to this style"); } }, f.used ? "Remove from this style" : "Add to this style"))))),
    h(NextBtn, { to: "line-balancing", label: "Line Balancing" }));
};

// ==== 4 · LINE BALANCING — people for the target, U-shaped line =======================================================================
const TONE = { short: "#dc2626", ok: "#059669", spare: "#d97706" };
const toneOf = (s) => (s.short > 0 ? "short" : s.spare ? "spare" : "ok");
const RUN = 12000; // the working time passes in twelve seconds
const ULine = ({ r, line, sel, onSel, t, running, onRun }) => {
  const slots = r.st.flatMap((s) => Array.from({ length: Math.max(s.have, s.need) }, (_, k) => ({ s, k, empty: k >= s.have })));
  const R = 112, X1 = 78, W = X1 * 2 + R * 2, n = slots.length, arc = Math.PI * R, leg = Math.max(170, ((n + 1) * 27 - arc) / 2), top = 52, L = leg * 2 + arc, H = top + leg + R + 44, gap = L / (n + 1), rad = Math.min(14, gap * 0.44);
  const at = (d, o = 0) => (d <= leg ? [X1 - o, top + d] : d <= leg + arc ? (() => { const a = Math.PI - (d - leg) / R; return [W / 2 + (R + o) * Math.cos(a), top + leg + (R + o) * Math.sin(a)]; })() : [W - X1 + o, top + leg - (d - leg - arc)]);
  const path = `M ${X1} ${top - 14} V ${top + leg} A ${R} ${R} 0 0 0 ${W - X1} ${top + leg} V ${top - 14}`;
  const made = Math.min(line.target, Math.floor(r.low.makes * t)), sec = Math.round(line.mins * 60 * t), late = !r.ok;
  let at0 = 0; const tags = r.st.map((s) => { const c = Math.max(s.have, s.need), mid = (at0 + (c - 1) / 2 + 1) * gap; at0 += c; return { s, c, p: at(mid, 34) }; });
  const scan = (px, py, v, label) => h("div", { className: "absolute flex -translate-x-1/2 items-center gap-1 rounded-md bg-gray-900 px-1.5 py-1 text-white", style: { left: (px / W) * 100 + "%", top: (py / H) * 100 + "%" } }, h(Barcode, { size: 13 }), h("span", { className: "text-[10.5px] font-semibold" }, label), v != null && h("b", { ...raw, className: "text-[11px] tabular-nums" }, v));
  return h("div", { className: "relative mx-auto w-full", style: { maxWidth: 400 } },
    h("svg", { viewBox: `0 0 ${W} ${H}`, className: "block w-full", role: "group", "aria-label": "U-shaped line" },
      h("path", { d: path, fill: "none", stroke: "#e2e8f0", strokeWidth: 36, strokeLinecap: "round" }), h("path", { d: path, fill: "none", stroke: "#fff", strokeWidth: 1.5, strokeDasharray: "5 6" }),
      slots.map(({ s, k, empty }, i) => { const [cx0, cy0] = at((i + 1) * gap), c = TONE[toneOf(s)];
        return h("g", { key: s.i + "-" + k, "data-op": s.n, "data-empty": empty ? 1 : undefined, onClick: () => onSel(s.i), style: { cursor: "pointer" } }, h("circle", { cx: cx0, cy: cy0, r: rad, fill: empty ? "#fff" : c, stroke: sel === s.i ? "#0b0f19" : empty ? TONE.short : "#fff", strokeWidth: sel === s.i ? 3 : 2, strokeDasharray: empty ? "3 2.5" : undefined }),
          h("text", { ...raw, x: cx0, y: cy0 + rad * 0.34, textAnchor: "middle", fontSize: rad * 0.95, fontWeight: 700, fill: empty ? TONE.short : "#fff" }, s.n)); }),
      tags.filter((g) => g.c > 1 || g.s.mates.length).map((g) => h("text", { key: g.s.i, ...raw, x: g.p[0], y: g.p[1] + 4, textAnchor: "middle", fontSize: 12.5, fontWeight: 800, fill: TONE[toneOf(g.s)] }, g.s.mates.length ? "+" + g.s.mates.map((m) => m + 1).join("+") : g.s.have + "/" + g.s.need)),
      running && [0, 0.33, 0.66].map((b) => h("rect", { key: b, x: -6, y: -6, width: 12, height: 12, rx: 3, fill: "#0b0f19", stroke: "#fff", strokeWidth: 1.5 }, h("animateMotion", { dur: "4s", begin: -b * 4 + "s", repeatCount: "indefinite", path })))),
    scan(X1, 3, null, "Start"), scan(W - X1, 3, t > 0 ? made : null, "Finish"), scan(W / 2, top + leg + R - 50, t > 0 ? Math.min(line.target, Math.floor(r.low.makes * Math.min(1, t * 1.02))) : null, "Middle"),
    // the screen above the line
    h("div", { className: "absolute left-1/2 -translate-x-1/2 rounded-xl bg-[#0b0f19] p-3 text-center text-white shadow-lg", style: { top: (top / H) * 100 + "%", width: ((R * 2 - 52) / W) * 100 + "%" } },
      h("div", { className: "flex items-center justify-center gap-1.5 text-[11px] text-white/70" }, h(Monitor, { size: 13 }), h("span", null, "Screen")),
      h("div", { ...raw, "data-made": true, className: "text-[30px] font-extrabold leading-tight tabular-nums " + (late ? "text-red-400" : "text-emerald-400") }, t > 0 ? made : r.made), h("div", { className: "text-[12px] text-white/80" }, h("span", null, "Target"), h("b", { ...raw, className: "ml-1 tabular-nums" }, line.target)),
      h("div", { ...raw, className: "mt-0.5 text-[12px] tabular-nums text-white/70" }, String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0") + " / " + String(Math.floor(line.mins)).padStart(2, "0") + ":" + String(Math.round((line.mins % 1) * 60)).padStart(2, "0")),
      h("button", { type: "button", "data-run": true, onClick: onRun, className: "mt-2 inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1.5 text-[12px] font-semibold hover:bg-white/25" }, h(running ? Square : Play, { size: 12 }), h("span", null, running ? "Stop" : "Run the line"))));
};
export const TargetLine = ({ styles }) => {
  const x = useFlow(), lang = useLang(), s = pick(styles, x), ops = useMemo(() => lineOps(s, x.src), [s, x.src]), key = lineKey(s, x.src), line = lineOf(s, x), r = solve(ops, line);
  const [sel, setSel] = useState(null), [t, setT] = useState(0), [running, setRunning] = useState(false), t0 = useRef(0);
  const put = (l) => setLine(key, l), sig = key + line.target + line.mins + line.people.join() + Object.keys(line.share).join();
  useEffect(() => { setRunning(false); setT(0); }, [sig]);
  useEffect(() => { setSel(null); }, [key]);
  useEffect(() => { if (!running) return undefined; t0.current = Date.now(); const id = setInterval(() => { const v = Math.min(1, (Date.now() - t0.current) / RUN); setT(v); if (v >= 1) setRunning(false); }, 120); return () => clearInterval(id); }, [running]);
  const cur = r.st.find((o) => o.i === sel) || r.low, taktS = r.takt * 60, top = Math.max(taktS * 1.25, ...r.st.map((o) => o.sec)) * 1.08;
  const name = (o) => (o.rec ? nameIn(o.rec, lang) : o.name);
  const crew = (o, d) => put({ ...line, people: line.people.map((p, i) => (i === o.i ? Math.max(1, Math.min(30, p + d)) : p)) });
  const setNum = (k) => (e) => put({ ...line, share: {}, people: line.people, [k]: Math.max(1, Math.min(k === "target" ? 5000 : 600, Number(e.target.value) || 1)) });
  const kpi = (l, v, sub, bad) => h("div", { key: l, className: "rounded-xl border bg-white px-3 py-2 " + (bad ? "border-red-300" : "border-gray-200") }, h("div", { className: "text-[12px] text-gray-500" }, l), h("div", { ...raw, className: "text-[21px] font-extrabold leading-tight tabular-nums " + (bad ? "text-red-600" : "text-gray-900") }, v), sub && h("div", { className: "text-[11.5px] leading-tight text-gray-500" }, sub));
  return h(Page, { km: "តុល្យភាពខ្សែផលិតកម្ម", title: "Line Balancing", now: 3, tabs: TABS.lb, styles },
    h("div", { className: "mb-3 flex flex-wrap items-end gap-3" },
      h("div", { className: "flex overflow-hidden rounded-lg border border-gray-300", role: "group" }, [["style", "This style"], ["example", "Example with 20 operations"]].map(([k, l]) => h("button", { key: k, type: "button", "data-src": k, "aria-pressed": x.src === k, onClick: () => setFlow({ src: k }), className: "px-3 py-2 text-[13px] font-semibold " + (x.src === k ? "bg-emerald-600 text-white" : "bg-white text-gray-700") }, l))),
      h("label", { className: "text-[12px]" }, h("div", { className: "mb-0.5 font-semibold text-gray-600" }, "Target pieces"), h(Input, { type: "number", "data-in": "target", value: line.target, onChange: setNum("target"), className: "!w-24" })),
      h("label", { className: "text-[12px]" }, h("div", { className: "mb-0.5 font-semibold text-gray-600" }, "In minutes"), h(Input, { type: "number", "data-in": "mins", value: line.mins, onChange: setNum("mins"), className: "!w-24" })),
      h("div", { className: "ml-auto flex flex-wrap gap-2" }, h(Btn, { onClick: () => put({ ...line, people: ops.map(() => 1), share: {} }) }, h(RotateCcw, { size: 13 }), h("span", null, "One worker each")),
        h(Btn, { onClick: () => put(shareSmall(ops, line)), disabled: !r.ok || !canShare(ops, line) }, h(Users, { size: 14 }), h("span", null, "Share small jobs")),
        h(Btn, { tone: "orange", onClick: () => put(addAtSlowest(ops, line)), disabled: r.low.short <= 0 }, h(UserPlus, { size: 14 }), h("span", null, "Fix the slowest")), h(Btn, { tone: "green", onClick: () => put(fillAll(ops, line)), disabled: r.st.every((o) => o.need === o.have) }, "Balance the whole line"))),
    h("div", { "data-show": true, className: "mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" }, kpi("Time for one piece", fmt(taktS, 1) + " s", "minutes ÷ target"), kpi("Workers on the line", r.people), kpi("Workers needed", r.need, null, r.need > r.people), kpi("The line makes", r.made + " / " + line.target, null, !r.ok), kpi("Slowest operation", h("span", null, "OP " + r.low.n), h("span", raw, name(r.low)), r.low.short > 0), kpi("Line efficiency", fmt(r.eff, 0) + "%")),
    h("p", { "data-say": r.ok ? "ok" : "short", className: cx("mb-3 flex items-start gap-2 rounded-lg px-3 py-2 text-[13.5px]", r.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900") }, h(r.ok ? Check : TriangleAlert, { size: 17, className: "mt-0.5 shrink-0" }), r.ok ? h("span", null, "The line reaches the target. Every operation keeps up.")
      : h("span", null, h("b", raw, "OP " + r.low.n + " · " + name(r.low) + " "), h("span", null, "makes " + r.low.makes + " pieces, the target is " + line.target + "."), h("span", null, " "), h("b", null, "It needs " + r.low.need + " workers, it has " + r.low.have + "."))),
    h("div", { className: "grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]" },
      h(Card, { title: "U-shaped line", sub: "Start and finish are side by side. A dashed circle is a missing worker." }, h(ULine, { r, line, sel: sel == null ? null : cur.i, onSel: setSel, t, running, onRun: () => { if (running) setRunning(false); else { setT(0); setRunning(true); } } })),
      h("div", { className: "min-w-0 space-y-3" },
        h(Card, { title: "Seconds for one piece at each operation", sub: "Every bar must stay under the line.", right: h("div", { className: "flex flex-wrap gap-3 text-[12px] text-gray-600" }, [["short", "Too few workers"], ["ok", "Keeps up"], ["spare", "Has spare time"]].map(([k, l]) => h("span", { key: k, className: "inline-flex items-center gap-1.5" }, h("span", { className: "h-2.5 w-2.5 rounded-sm", style: { background: TONE[k] } }), h("span", null, l)))) },
          h("div", { className: "relative h-[210px]" }, h("div", { className: "absolute inset-x-0 bottom-5 top-0 flex items-end gap-[3px]" }, r.st.map((o) => { const high = (o.sec / top) * 100; return h("button", { key: o.i, type: "button", ...raw, title: "OP " + o.n + " · " + name(o) + " · " + fmt(o.sec, 1) + " s", "aria-label": "OP " + o.n, onClick: () => setSel(o.i), className: "group relative flex h-full flex-1 items-end" },
            h("span", { className: "w-full rounded-t transition-[height] duration-500 group-hover:brightness-90", style: { height: high + "%", background: TONE[toneOf(o)], outline: cur.i === o.i ? "2px solid #0b0f19" : "none" } }), (o.short > 0 || cur.i === o.i) && h("b", { className: "absolute inset-x-0 text-center text-[11px] tabular-nums text-gray-900", style: { bottom: "calc(" + high + "% + 2px)" } }, fmt(o.sec, 0))); })),
            h("div", { className: "pointer-events-none absolute inset-x-0 bottom-5 top-0" }, h("div", { className: "absolute inset-x-0 border-t-2 border-dashed border-gray-900", style: { bottom: (taktS / top) * 100 + "%" } }), h("span", { ...raw, className: "absolute right-0 rounded bg-gray-900 px-1.5 text-[11px] font-semibold text-white", style: { bottom: "calc(" + (taktS / top) * 100 + "% + 3px)" } }, fmt(taktS, 1) + " s")),
            h("div", { ...raw, className: "absolute inset-x-0 bottom-0 flex h-4 gap-[3px] text-center text-[10.5px] tabular-nums text-gray-500" }, r.st.map((o) => h("span", { key: o.i, className: "flex-1" }, o.n))))),
        h(Card, null, h("div", { className: "flex flex-wrap items-center gap-3" }, h("span", { ...raw, className: "rounded-md px-2 py-1 text-[13px] font-bold text-white", style: { background: TONE[toneOf(cur)] } }, "OP " + cur.n), h("b", { ...raw, className: "text-[15px] text-gray-900" }, name(cur) + cur.mates.map((m) => " + " + name(ops[m])).join("")),
          h("span", { className: "ml-auto flex items-center gap-2" }, h("button", { type: "button", "aria-label": "One worker less", disabled: cur.have <= 1, onClick: () => { setSel(cur.i); crew(cur, -1); }, className: "rounded-lg border border-gray-300 p-2 disabled:opacity-40" }, h(Minus, { size: 15 })), h("b", { ...raw, className: "w-7 text-center text-[20px] tabular-nums" }, cur.have), h("button", { type: "button", "aria-label": "One worker more", onClick: () => { setSel(cur.i); crew(cur, 1); }, className: "rounded-lg border border-gray-300 p-2" }, h(Plus, { size: 15 })))),
          h("div", { className: "mt-2 grid grid-cols-2 gap-x-6 text-[13px] sm:grid-cols-4" }, [["Work on one piece", fmt(cur.work, 2) + " min"], ["Workers needed", cur.need], ["They make", cur.makes], ["Machine", cur.mc]].map(([l, v]) => h("div", { key: l }, h("div", { className: "text-[12px] text-gray-500" }, l), h("b", { ...raw, className: "tabular-nums" }, v)))),
          h("p", { ...raw, className: "mt-2 text-[12px] text-gray-500 tabular-nums" }, fmt(cur.work, 2) + " ÷ " + fmt(r.takt, 3) + " = " + fmt(cur.work / r.takt, 1) + " → " + cur.need)))),
    x.src === "style" && s.status === "Approved" && h(NextBtn, { to: "line-balancing/day", label: "Whole day balance and Machine Layout" }));
};

/** What the four screens show, for the CE PA. */
export const flowSummary = (styles) => { const x = flowNow(), s = pick(styles, x), a = analyse(s, x), p = sampleOf(s, x), l = lineOf(s, x), r = solve(lineOps(s, x.src), l); return `${s.fsn} ${s.garment}: sample ${p.done ? "approved" : "round " + (p.round + 1) + " of 3, " + SAMPLE_STEPS[p.at].title}; cost ${usd(a.total)} a piece at CPM $${x.cpm}, highest ${a.top.k} ${usd(a.top.cost)}; ${a.n} of ${functions().length} functions used; line target ${l.target} in ${l.mins} min, ${r.people} workers, needs ${r.need}, makes ${r.made}, slowest OP ${r.low.n} ${r.low.name}`; };
/** The slowest operation of the line on screen. */
export const lineFacts = (styles) => { const x = flowNow(), s = pick(styles, x), l = lineOf(s, x), r = solve(lineOps(s, x.src), l).low; return { n: r.n, name: r.name, makes: Math.min(r.makes, l.target), target: l.target, need: r.need, have: r.have }; };
