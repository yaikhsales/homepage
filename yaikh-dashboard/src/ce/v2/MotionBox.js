// CE v2 · one operation as motions, with its versions (Gamini, 2026-12-31). The AI's two-hand motions from the station video are written in
// the company's code set; IE changes a motion, says why, and that becomes the next version of the operation with the maker's
// name. Opened from the Operation Library, the Operation Master and, for the garment on screen, Garment Analysis.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Check, Sparkles, Trash2 } from "lucide-react";
import { h, Btn, Input, Select, Modal, IE_TEAM, fmt } from "./kit";
import { SYM_CH, EL } from "./TwoHand";
import { useCodeSets, setOf, mainSet, motionName, AI_MOTIONS, HAND_MOTIONS, codeOf, TMU_S } from "./codeSets";
import { CLIPS, loadStudy, fromVideo, sample, motion, codeIn, inSet, same, tmuOf, smvOf, sum } from "./motions";
import { versionsOf, versionOf, mainOf, addVersion, setMain, opOf, QUALITY } from "./opStore";
import { shortOp } from "./OpTowers";

const KM = { fontFamily: "'Noto Sans Khmer','Khmer Sangam MN',sans-serif" };
const raw = { "data-no-i18n": true };
const PUB = process.env.PUBLIC_URL || "";
const secs = (smv) => fmt(smv * 60, 1) + " s";
const F = ({ label, req, children }) => h("label", { className: "block text-[12px]" }, h("span", { className: "mb-0.5 block font-semibold text-gray-700" }, h("span", null, label), req && h("span", { className: "text-red-600" }, " *")), children);

/** The versions as a list: number, time, who, when and why. */
export const Versions = ({ r, now, onPick, compact }) => { const main = mainOf(r);
  return h("ul", { "data-versions": r.code, className: "divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200" }, versionsOf(r).slice().reverse().map((x) => { const on = x.v === now;
    return h("li", { key: x.v }, h("button", { type: "button", "data-v": x.v, "aria-pressed": on, onClick: () => onPick(x.v), className: "flex w-full items-start gap-3 px-3 py-2 text-left " + (on ? "bg-blue-50" : "bg-white hover:bg-slate-50") },
      h("span", { ...raw, className: "mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[11.5px] font-bold " + (on ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700") }, "V" + x.v),
      h("span", { className: "min-w-0 flex-1" },
        h("span", { className: "flex flex-wrap items-baseline gap-x-2 text-[12.5px]" }, h("b", { ...raw, className: "text-gray-900" }, x.by), h("span", { ...raw, className: "text-[11.5px] text-gray-500" }, x.date), x.v === main && h("span", { className: "rounded-full bg-emerald-50 px-1.5 text-[11px] font-semibold text-emerald-800" }, "Library time")),
        h("span", { className: "block text-[12.5px] leading-snug text-gray-700" }, x.why),
        !compact && h("span", { className: "mt-0.5 flex flex-wrap gap-x-3 text-[11.5px] text-gray-500" }, x.len && h("span", null, h("span", null, "Seam"), h("span", raw, " " + x.len + " cm")), h("span", null, x.quality), h("span", null, x.from), x.garment && h("span", raw, x.garment))),
      h("b", { ...raw, className: "shrink-0 text-[15px] tabular-nums text-gray-900" }, secs(x.smv)))); })); };

/** `use` = { fsn, v, onUse(v), locked } when it is opened for one garment. */
export const MotionBox = ({ code, r: given, use, at, onClose, toast }) => {
  const r = opOf(code) || given, live = !!opOf(code), { sets } = useCodeSets();
  const [v, setV] = useState(at || (use ? use.v : mainOf(r))), [setId, setSetId] = useState(null), [list, setList] = useState(null), [first, setFirst] = useState(null), [err, setErr] = useState(""), [span, setSpan] = useState(null);
  const [f, setF] = useState({ why: "", len: "", quality: QUALITY[0], machine: r.machine || "", by: IE_TEAM[0] }), [clip, setClip] = useState((CLIPS[code] || [])[0] || null), vid = useRef(null), stop = useRef(null);
  const ver = versionOf(r, v), set = setOf(setId || (ver && ver.set)), base = ver ? ver.smv : r.std || 0, clips = CLIPS[code] || [];
  useEffect(() => { let dead = false; const total = tmuOf(base), take = (l, s) => { if (dead) return; setList(l); setFirst(l); setSpan(s || null); }; setErr(""); setList(null);
    setF((x) => ({ ...x, why: "", len: ver && ver.len ? ver.len : "", quality: (ver && ver.quality) || QUALITY[0], machine: (ver && ver.machine) || r.machine || "" }));
    const own = ver && ver.motions;
    if (!clip) { take(own || sample(r, mainSet(), total)); return undefined; }
    loadStudy(clip).then((d) => { const x = fromVideo(d, total); take(own || (x ? x.list : sample(r, mainSet(), total)), x); if (!x && !dead) setErr("No hands were found in this video, so the list below is a sample."); }).catch(() => { take(own || sample(r, mainSet(), total)); if (!dead) setErr("The saved video analysis could not be loaded."); });
    return () => { dead = true; }; }, [v, clip, code]); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = !!list && !!first && !same(list, first), smv = list ? (changed ? smvOf(list) : base) : base, locked = (use && use.locked) || !live, tmu = list ? sum(list) : 0;
  const put = (i, p) => setList((l) => l.map((m, j) => (j === i ? { ...m, ...p } : m))), move = (i, d) => setList((l) => { const n = l.slice(); [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const codes = useMemo(() => set.codes.filter((c) => c.active), [set]);
  const choose = (i, id) => { const c = codes.find((x) => x.id === id); if (c) put(i, { k: c.k, tmu: c.tmu, pick: { ...(list[i].k === c.k ? list[i].pick : {}), [set.id]: c.id }, src: "table" }); };
  const add = () => { const c = codeOf(set, "position") || codes[0]; if (c) setList((l) => [...l, motion(c.k, c.tmu, { src: "table", pick: { [set.id]: c.id } })]); };
  const play = (m) => { const el = vid.current; if (!el || m.at == null) return; stop.current = null; el.currentTime = m.at; el.play().catch(() => {}); };
  const store = () => { const n = addVersion(code, { smv: Math.round(smv * 10000) / 10000, by: f.by, date: new Date().toISOString().slice(0, 10), from: use ? "Garment Analysis" : "Operation Library", why: f.why.trim(), len: Number(f.len) || null, quality: f.quality, machine: f.machine, motions: list, set: set.id, garment: use ? use.fsn : "" });
    if (use) use.onUse(n); toast("Saved as version " + n); onClose(); };
  const bit = "h-8 rounded-md border border-gray-300 bg-white px-1.5 text-[12.5px] disabled:border-transparent disabled:bg-transparent disabled:text-gray-800 disabled:opacity-100 ";
  const small = (I, label, on, off, red) => h("button", { type: "button", "aria-label": label, title: label, disabled: off, onClick: on, className: "flex h-8 w-6 items-center justify-center rounded text-gray-500 hover:bg-gray-100 disabled:opacity-25 " + (red ? "hover:text-red-600" : "hover:text-gray-900") }, h(I, { size: 14 }));
  const group = (l, title) => h("optgroup", { key: title, label: title }, l.map((c) => h("option", { key: c.id, value: c.id }, c.code + " · " + c.desc + " · " + c.tmu)));
  const kinds = [...AI_MOTIONS, ...HAND_MOTIONS];
  return h(Modal, { open: true, onClose, title: "Motion codes and versions", width: 1180 }, h("div", { "data-motions": code, className: "grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]" },
    h("div", { className: "min-w-0 space-y-3" },
      h("div", null, h("span", { ...raw, className: "font-mono text-[12px] font-bold text-blue-700" }, r.code), h("div", { ...raw, style: KM, className: "text-[18px] font-bold leading-[1.6] text-gray-900" }, r.km), h("div", { ...raw, className: "text-[14px] font-semibold text-gray-800" }, shortOp(r)), h("div", { ...raw, className: "text-[13px] text-gray-500" }, r.zh)),
      clip && h("div", null, h("video", { key: clip, ref: vid, src: PUB + "/cv/ie/" + clip + ".mp4", poster: PUB + "/cv/ie/" + clip + ".jpg", controls: true, muted: true, playsInline: true, className: "max-h-[230px] w-full rounded-lg bg-black object-contain" }),
        clips.length > 1 && h("div", { className: "mt-1.5 flex gap-1.5" }, clips.map((c, i) => h("button", { key: c, type: "button", "aria-pressed": c === clip, onClick: () => setClip(c), className: "rounded-md border px-2 py-1 text-[11.5px] font-semibold " + (c === clip ? "border-violet-600 bg-violet-600 text-white" : "border-gray-300 bg-white text-gray-700") }, "Video " + (i + 1))))),
      h("div", null, h("div", { className: "mb-1 flex items-baseline gap-2" }, h("h3", { className: "text-[14px] font-bold text-gray-900" }, "Versions"), h("span", { ...raw, className: "text-[12px] text-gray-500" }, versionsOf(r).length)), h("div", { className: "max-h-[300px] overflow-y-auto" }, h(Versions, { r, now: v, onPick: setV }))),
      live && ver && h("div", { className: "flex flex-wrap gap-2" }, use && !use.locked && v !== use.v && h(Btn, { tone: "green", onClick: () => { use.onUse(v); toast("This garment now uses version " + v); onClose(); } }, h(Check, { size: 14 }), h("span", null, "Use this version in this garment")),
        !use && v !== mainOf(r) && h(Btn, { tone: "green", onClick: () => { setMain(code, v); toast("Version " + v + " is the library time now"); } }, h(Check, { size: 14 }), h("span", null, "Make it the library time")))),
    h("div", { className: "min-w-0" },
      h("div", { className: "mb-2 flex flex-wrap items-center gap-2" }, h("span", { className: "text-[12.5px] font-semibold text-gray-700" }, "Code set"), h("div", { role: "group", "aria-label": "Code set", className: "flex flex-wrap rounded-lg bg-gray-200/70 p-0.5" }, sets.map((s) => h("button", { key: s.id, type: "button", ...raw, "data-set": s.id, "aria-pressed": s.id === set.id, onClick: () => setSetId(s.id), className: "rounded-md px-2.5 py-1 text-left text-[12px] font-semibold " + (s.id === set.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900") }, s.name, list && h("span", { className: "ml-1.5 font-bold tabular-nums text-blue-700" }, secs(smvOf(inSet(s, list))))))),
        h("span", { className: "ml-auto inline-flex items-center gap-1.5 text-[12px] text-gray-600" }, h(Sparkles, { size: 14, className: span ? "text-violet-600" : "text-gray-400" }), h("span", null, ver && ver.motions ? "Motions saved with this version" : span ? "Read by the AI from the video" : "Sample motions, no video yet"))),
      sets.length > 1 && h("p", { className: "mb-2 text-[12px] text-gray-500" }, "The blue time is this operation counted with that set. Sewing time stays as measured."),
      err && h("p", { className: "mb-2 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900" }, err),
      !list ? h("p", { className: "py-12 text-center text-[13px] text-gray-500" }, "Loading the motions…") : h("div", { className: "max-h-[46vh] overflow-auto rounded-xl border border-gray-200" }, h("table", { className: "w-full min-w-[600px] text-[12.5px]" },
        h("thead", { className: "sticky top-0 z-10" }, h("tr", { className: "text-left text-[11.5px]" }, ["", "Motion", "Code", "Hand", "Times", "TMU", "Seconds", ""].map((c, i) => h("th", { key: i, className: "px-2 py-1.5 " + (i > 3 && i < 7 ? "text-right" : "") }, c)))),
        h("tbody", null, list.map((m, i) => { const c = codeIn(set, m), e = EL[m.k];
          return h("tr", { key: m.id, "data-motion": m.k, className: "border-t border-gray-100" },
            h("td", { ...raw, className: "w-8 px-2 text-center text-gray-400" }, i + 1),
            h("td", { className: "py-1 pr-2" }, h("button", { type: "button", disabled: !clip || m.at == null, onClick: () => play(m), className: "flex items-center gap-1.5 text-left font-semibold text-gray-900 enabled:hover:text-blue-700" }, h("span", { ...raw, "aria-hidden": true, className: "w-4 text-center text-gray-500" }, e ? SYM_CH[e.sym] : "·"), h("span", null, motionName(m.k)))),
            h("td", { className: "py-1 pr-2" }, h("select", { "aria-label": "Code", value: c ? c.id : "", disabled: locked, onChange: (ev) => choose(i, ev.target.value), className: bit + "w-full max-w-[230px]" }, !c && h("option", { value: "" }, "No code for this motion"), kinds.map(([k, n]) => [codes.filter((x) => x.k === k), n]).filter(([l]) => l.length).map(([l, n]) => group(l, n)))),
            h("td", { className: "py-1 pr-2" }, h("select", { "aria-label": "Hand", value: m.hand, disabled: locked, onChange: (ev) => put(i, { hand: ev.target.value }), className: bit }, [["L", "Left"], ["R", "Right"], ["B", "Both"]].map(([k, l]) => h("option", { key: k, value: k }, l)))),
            h("td", { className: "py-1 pr-2 text-right" }, h("input", { "aria-label": "Times", type: "number", min: 1, max: 50, value: m.n, disabled: locked, onChange: (ev) => put(i, { n: Math.max(1, Math.min(50, Math.round(Number(ev.target.value)) || 1)) }), className: bit + "w-14 text-right tabular-nums" })),
            h("td", { className: "py-1 pr-2 text-right" }, h("input", { "aria-label": "TMU", type: "number", min: 0, max: 5000, value: m.tmu, disabled: locked, onChange: (ev) => put(i, { tmu: Math.max(0, Math.min(5000, Math.round(Number(ev.target.value)) || 0)), src: "hand" }), className: bit + "w-20 text-right font-semibold tabular-nums" })),
            h("td", { ...raw, className: "pr-2 text-right tabular-nums text-gray-600" }, fmt(m.tmu * m.n * TMU_S, 2)),
            h("td", { className: "w-20 pr-1" }, !locked && h("span", { className: "flex justify-end" }, small(ChevronUp, "Move up", () => move(i, -1), !i), small(ChevronDown, "Move down", () => move(i, 1), i === list.length - 1), small(Trash2, "Take out", () => setList((l) => l.filter((_, j) => j !== i)), list.length < 2, true)))); })))),
      list && h("div", { className: "mt-2 flex flex-wrap items-center gap-x-5 gap-y-2" }, !locked && h("button", { type: "button", onClick: add, className: "inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-gray-800 hover:bg-gray-50" }, h(Plus, { size: 14 }), h("span", null, "Add motion")), !locked && !same(inSet(set, list), list) && h("button", { type: "button", "data-use-set": true, onClick: () => setList(inSet(set, list)), className: "rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-gray-800 hover:bg-gray-50" }, "Use the times of this set"), changed && h("button", { type: "button", onClick: () => setList(first), className: "text-[12.5px] font-semibold text-blue-700 hover:underline" }, "Back to the saved motions"),
        h("div", { className: "ml-auto flex items-baseline gap-4 text-[12.5px] text-gray-600" }, h("span", { ...raw, className: "tabular-nums" }, tmu.toLocaleString("en-US") + " TMU"), h("span", null, "with 15% allowance"), changed && h("s", { ...raw, className: "tabular-nums text-gray-400" }, secs(base)), h("b", { ...raw, "data-sam": true, className: "text-[24px] font-extrabold tabular-nums " + (changed ? (smv < base ? "text-emerald-700" : "text-orange-700") : "text-gray-900") }, secs(smv)))),
      changed && h("form", { className: "mt-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3", onSubmit: (e) => { e.preventDefault(); if (f.why.trim()) store(); } },
        h("div", { className: "grid gap-3 sm:grid-cols-2" }, h(F, { label: "Reason for the change", req: true }, h(Input, { value: f.why, maxLength: 120, onChange: (e) => setF({ ...f, why: e.target.value }), placeholder: "e.g. The seam is shorter on this style" })), h(F, { label: "Made by" }, h(Select, { value: f.by, onChange: (x) => setF({ ...f, by: x }), className: "w-full", options: IE_TEAM })),
          h(F, { label: "Seam length (cm)" }, h(Input, { type: "number", min: 0, value: f.len, onChange: (e) => setF({ ...f, len: e.target.value }) })), h(F, { label: "Quality" }, h(Select, { value: f.quality, onChange: (x) => setF({ ...f, quality: x }), className: "w-full", options: QUALITY })), h("div", { className: "sm:col-span-2" }, h(F, { label: "Machine" }, h(Input, { value: f.machine, maxLength: 60, onChange: (e) => setF({ ...f, machine: e.target.value }) })))),
        h("div", { className: "mt-3 flex items-center justify-end gap-3" }, !f.why.trim() && h("span", { className: "text-[12px] text-gray-600" }, "Write the reason, then save."), h("button", { type: "submit", disabled: !f.why.trim(), className: "rounded-lg bg-blue-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-40" }, "Save as version " + (Math.max(0, ...versionsOf(r).map((x) => x.v)) + 1)))),
      locked && h("p", { className: "mt-2 text-[12px] text-gray-600" }, live ? "The garment is confirmed. Click Edit in the garment first to change it." : "This operation is no longer in the library."))));
};

/** On the operation card: how many versions there are; a click opens the list, a version opens its motions. */
export const VersionDrop = ({ r, onOpen }) => { const [open, setOpen] = useState(false), n = versionsOf(r).length, x = versionOf(r); if (!x) return null;
  return h("div", { className: "mx-4 mt-3" }, h("button", { type: "button", "data-version-drop": r.code, "aria-expanded": open, onClick: () => setOpen((o) => !o), className: "flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-left text-[12.5px] hover:bg-slate-50" },
      h("b", { className: "text-gray-900" }, "Versions"), h("span", { ...raw, className: "rounded-full bg-blue-600 px-1.5 text-[11px] font-bold text-white" }, n), h("span", { ...raw, className: "min-w-0 truncate text-gray-600" }, "V" + x.v + " · " + x.by), h(ChevronDown, { size: 16, className: "ml-auto shrink-0 text-gray-500 transition-transform " + (open ? "rotate-180" : "") })),
    open && h("div", { className: "mt-2" }, h(Versions, { r, now: mainOf(r), onPick: (v) => onOpen(v) }))); };
