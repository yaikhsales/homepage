// CE v2 · the look of the factory's real Operation Planning screens (Operation Master, Operation List, View Details —
// Gamini's pictures, 2026-12-24 and 2026-12-30), as small shared pieces: white ruled table with sortable headers, coloured
// pills, filter drop-downs, "View" column picker, Excel / PDF / Print of what is on screen, and the 3-step bar.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronsUpDown, ArrowUp, ArrowDown, SlidersHorizontal, Download, Printer, RotateCcw, Search, Languages, ClipboardList, Layers, LayoutGrid } from "lucide-react";
import { useTranslation } from "../../translate/TranslationContext";
import { h, FACTORY, today } from "./kit";
import { ceTranslate } from "./ceI18n";
import { nameIn } from "./opStore";

const CE = "/dashboard/ce/";
export const useLang = () => useTranslation().language;

// ---- pills --------------------------------------------------------------------------------------------
const PT = {
  blue: "bg-blue-50 text-blue-700 border-blue-200", violet: "bg-violet-50 text-violet-700 border-violet-200", pink: "bg-pink-50 text-pink-700 border-pink-200", amber: "bg-amber-50 text-amber-800 border-amber-200",
  teal: "bg-teal-50 text-teal-700 border-teal-200", green: "bg-emerald-50 text-emerald-700 border-emerald-200", red: "bg-red-50 text-red-700 border-red-200", orange: "bg-orange-50 text-orange-700 border-orange-200", gray: "bg-gray-100 text-gray-700 border-gray-200", sky: "bg-sky-50 text-sky-700 border-sky-200",
};
export const Pill = ({ tone = "gray", raw, mono, onClick, title, children }) => h(onClick ? "button" : "span", { type: onClick ? "button" : undefined, onClick, title, "data-no-i18n": raw ? true : undefined,
  className: "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + (mono ? "font-mono " : "") + (onClick ? "hover:brightness-95 " : "") + PT[tone] }, children);
export const DEPT_TONE = { Sewing: "pink", Packing: "amber", QC: "teal", "Quality Control": "teal", Cutting: "red", Printing: "sky", Embroidery: "violet", Finishing: "orange", Washing: "blue" };
const AREA_TONE = { Sewing: "violet", Packing: "violet", QC: "teal", Cutting: "red", Printing: "sky" };
export const AreaPill = ({ a }) => (a ? h(Pill, { tone: AREA_TONE[a] || "gray" }, a) : "-");
export const DeptPill = ({ d }) => (d ? h(Pill, { tone: DEPT_TONE[d] || "gray" }, d) : "-");
const FT = [[/rib|interlock/i, "green"], [/fleece/i, "orange"], [/jersey/i, "blue"], [/woven/i, "violet"], [/determined/i, "teal"]];
export const FabricPill = ({ f }) => (f ? h(Pill, { tone: (FT.find(([r]) => r.test(f)) || [0, "gray"])[1] }, f) : "-");
const GT = { A: "red", B: "amber", C: "sky", D: "green" };
export const GradePill = ({ g }) => (g ? h(Pill, { tone: GT[g], raw: true }, g) : h("span", { className: "text-gray-300" }, "-"));
export const Dash = () => h("span", { className: "text-gray-300" }, "-");

// ---- drop-down panel: fixed to the screen, so a scrolling table never cuts it --------------------------
export const Pop = ({ button, width = 220, children }) => {
  const [at, setAt] = useState(null); const ref = useRef(null), box = useRef(null);
  const close = useCallback(() => setAt(null), []);
  useEffect(() => {
    if (!at) return undefined;
    const off = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !(box.current && box.current.contains(e.target)) && !(ref.current && ref.current.contains(e.target))) close(); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", off); window.addEventListener("scroll", off, true); window.addEventListener("resize", close);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", off); window.removeEventListener("scroll", off, true); window.removeEventListener("resize", close); };
  }, [at, close]);
  useLayoutEffect(() => { // no room below: open upwards
    const b = box.current; if (!at || !b || at.done) return; const r = b.getBoundingClientRect();
    setAt((x) => ({ ...x, done: true, y: r.bottom > window.innerHeight - 8 ? Math.max(8, Math.min(x.top - r.height - 4, window.innerHeight - r.height - 8)) : x.y }));
  }, [at]);
  const open = () => { if (at) { close(); return; } const r = ref.current.getBoundingClientRect(); setAt({ x: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), y: r.bottom + 4, top: r.top }); };
  return h("span", { ref, className: "inline-flex" }, button(open, !!at),
    at && h("div", { ref: box, className: "fixed z-[70] max-h-[60vh] overflow-y-auto rounded-lg border border-gray-200 bg-white p-1.5 text-left shadow-xl", style: { left: at.x, top: at.y, width } }, children(close)));
};
const TOOL = "inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-gray-800 whitespace-nowrap hover:bg-gray-50 disabled:opacity-40";
export const Tool = ({ icon, tone, onClick, disabled, title, children }) => h("button", { type: "button", onClick, disabled, title, className: TOOL + (tone ? " " + { green: "!bg-emerald-600 !border-emerald-600 !text-white", red: "!bg-red-600 !border-red-600 !text-white", black: "!bg-[#0b0f19] !border-[#0b0f19] !text-white", orange: "!bg-orange-500 !border-orange-500 !text-white", blue: "!bg-blue-600 !border-blue-600 !text-white" }[tone] : "") },
  icon && h(icon, { size: 14 }), h("span", null, children));
const Tick = ({ on, onChange, children, right }) => h("label", { className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] hover:bg-gray-50" }, h("input", { type: "checkbox", checked: on, onChange }), h("span", { className: "flex-1" }, children), right != null && h("span", { className: "text-[11px] text-gray-400 tabular-nums" }, right));
/** "Department Type", "Fabric Type" …: tick one or more values. */
export const PickFilter = ({ icon, label, options, value, onChange, count, raw }) => h(Pop, { width: 230, button: (open) => h("button", { type: "button", onClick: open, className: TOOL + (value.length ? " !border-blue-400 !bg-blue-50" : "") }, icon && h(icon, { size: 14, className: "text-pink-500" }), h("span", null, label), value.length > 0 && h("b", { className: "rounded bg-blue-600 px-1.5 text-[10.5px] text-white" }, value.length)) },
  () => options.map((o) => h(Tick, { key: o, on: value.includes(o), onChange: () => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]), right: count ? count(o) : null }, h("span", { "data-no-i18n": raw ? true : undefined }, o))));
export const SearchBox = ({ value, onChange, placeholder }) => h("span", { className: "flex w-full items-center rounded-lg border border-gray-200 bg-white pl-2.5 sm:w-64" }, h(Search, { size: 14, className: "shrink-0 text-gray-400" }),
  h("input", { value, onChange: (e) => onChange(e.target.value), placeholder, className: "min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-[12.5px] outline-none" }));
export const Reset = ({ on, onClick }) => h(Tool, { icon: RotateCcw, disabled: !on, onClick }, "Reset filters");
/** The black "Action" button of a row, with its menu. */
export const RowMenu = ({ items }) => h(Pop, { width: 190, button: (open) => h("button", { type: "button", onClick: (e) => { e.stopPropagation(); open(); }, onDoubleClick: (e) => e.stopPropagation(), className: "rounded-md bg-[#0b0f19] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-black" }, "Action") },
  (close) => items.filter(Boolean).map(([label, fn, tone, icon]) => h("button", { key: label, type: "button", onClick: (e) => { e.stopPropagation(); close(); fn(); }, className: "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] font-medium hover:bg-gray-50 " + (tone === "red" ? "text-red-600" : "text-gray-800") }, icon && h(icon, { size: 14 }), h("span", null, label))));

// ---- columns: which are shown (kept while the tab is open) ---------------------------------------------
const HIDDEN = {}; let NAMES3 = false;
export const useView = (id, cols) => {
  const [, bump] = useState(0);
  const off = HIDDEN[id] || (HIDDEN[id] = new Set(cols.filter((c) => c.off).map((c) => c.key)));
  const pick = cols.filter((c) => !c.fixed && c.label), on = pick.filter((c) => !off.has(c.key));
  const flip = (k) => { if (off.has(k)) off.delete(k); else if (on.length > 1) off.add(k); bump((x) => x + 1); };
  const node = h(Pop, { width: 230, button: (open) => h("button", { type: "button", onClick: open, className: TOOL }, h(SlidersHorizontal, { size: 14 }), h("span", null, "View"), h("span", { className: "rounded bg-gray-100 px-1 text-[10.5px] text-gray-500 tabular-nums" }, on.length + "/" + pick.length), h(ChevronDown, { size: 13, className: "text-gray-400" })) },
    () => pick.map((c) => h(Tick, { key: c.key, on: !off.has(c.key), onChange: () => flip(c.key) }, c.label)));
  return [cols.filter((c) => !off.has(c.key)), node];
};
/** Operation names: one column in the screen's language, or the factory's three names side by side. */
export const useNames = (lang, get = (r) => r) => {
  const [three, set] = useState(NAMES3); const flip = () => { NAMES3 = !three; set(NAMES3); };
  const cell = (t, cls = "") => h("div", { "data-no-i18n": true, title: t || undefined, className: "max-w-[250px] truncate text-left font-medium text-gray-900 " + cls }, t || h("span", { className: "text-gray-300" }, "-"));
  const col = (key, label, val) => ({ key, label, left: true, sort: (r) => val(get(r) || {}) || "", xl: (r) => val(get(r) || {}) || "", render: (r) => cell(val(get(r) || {})) });
  const cols = three ? [col("zh", "Chinese Name", (r) => r.zh), col("en", "English Name", (r) => r.op), col("km", "Khmer Name", (r) => r.km)] : [col("name", "Operation Name", (r) => nameIn(r, lang))];
  return [cols, h(Tool, { icon: Languages, onClick: flip, title: "Show the Chinese, English and Khmer names side by side" }, three ? "One name" : "3 names"), three];
};

// ---- the table: white, ruled, sortable, header stays while the rows scroll ------------------------------
const CSS = `.ce-theme .ym-table thead tr, .ce-theme .ym-table thead th { background: #fff !important; color: #111827 !important; }
.ce-theme .ym-table thead th * { color: inherit !important; }
.ym-table { border-collapse: separate; border-spacing: 0; }
.ym-table th, .ym-table td { border-bottom: 1px solid #eef0f3; border-right: 1px solid #eef0f3; }
.ym-table th { border-bottom-color: #d8dce3; position: sticky; top: 0; z-index: 2; }
.ym-table tfoot td { position: sticky; bottom: 0; background: #f8fafc; border-top: 1px solid #d8dce3; }
.ym-table tr > :last-child { border-right: 0; }`;
export const YmTable = ({ cols, rows, total, foot, empty = "No records", onRow, onOpen, picked, maxH = "62vh" }) => {
  const [s, setS] = useState(null);
  const list = useMemo(() => { const c = s && cols.find((x) => x.key === s.k); if (!c || !c.sort) return rows; const v = (r) => c.sort(r);
    return [...rows].sort((a, b) => { const x = v(a), y = v(b); if (x == null || x === "") return 1; if (y == null || y === "") return -1; return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * s.d; }); }, [rows, cols, s]);
  const flip = (k) => setS((x) => (!x || x.k !== k ? { k, d: 1 } : x.d === 1 ? { k, d: -1 } : null));
  return h("div", { className: "overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm" }, h("style", null, CSS),
    h("div", { className: "overflow-auto", style: { maxHeight: maxH } }, h("table", { className: "ym-table w-full text-[12.5px]" },
      h("thead", null, h("tr", null, cols.map((c) => h("th", { key: c.key, "aria-sort": s && s.k === c.key ? (s.d > 0 ? "ascending" : "descending") : undefined, className: "px-2.5 py-2.5 text-[12px] font-semibold whitespace-nowrap " + (c.left ? "text-left" : "text-center") },
        c.sort ? h("button", { type: "button", onClick: () => flip(c.key), className: "inline-flex items-center gap-1.5 font-semibold" }, h("span", null, c.label), h(!s || s.k !== c.key ? ChevronsUpDown : s.d > 0 ? ArrowUp : ArrowDown, { size: 12, style: { opacity: s && s.k === c.key ? 1 : 0.45 } })) : c.head || c.label)))),
      h("tbody", null, list.length === 0 ? h("tr", null, h("td", { colSpan: cols.length, className: "px-3 py-10 text-center text-gray-400" }, empty))
        : list.map((r, i) => h("tr", { key: r.id || i, onClick: onRow ? () => onRow(r) : undefined, onDoubleClick: onOpen ? () => onOpen(r) : undefined, className: (picked && picked(r) ? "bg-blue-50 " : "hover:bg-gray-50 ") + (onRow || onOpen ? "cursor-pointer" : "") },
          cols.map((c) => h("td", { key: c.key, className: "px-2.5 py-1.5 align-middle whitespace-nowrap " + (c.left ? "text-left" : "text-center") + (c.num ? " tabular-nums" : "") }, c.render ? c.render(r, i) : r[c.key] == null || r[c.key] === "" ? h(Dash) : r[c.key]))))),
      foot && list.length > 0 && h("tfoot", null, h("tr", null, cols.map((c) => h("td", { key: c.key, className: "px-2.5 py-2 text-[12px] font-bold whitespace-nowrap " + (c.left ? "text-left" : "text-center") }, foot[c.key] || null)))))),
    total != null && h("div", { className: "border-t border-gray-100 px-3 py-1.5 text-[11.5px] text-gray-500" }, "Showing " + rows.length + " of " + total));
};

// ---- Excel · PDF · Print of the rows and columns on screen, in the screen's language ---------------------
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const val = (c, r, i) => { const v = c.xl ? c.xl(r, i) : r[c.key]; return v == null ? "" : v; };
const outCols = (cols) => cols.filter((c) => c.label && !c.noOut);
export const toExcel = async (name, cols, rows, lang) => {
  const X = await import("xlsx"); const cs = outCols(cols);
  const ws = X.utils.aoa_to_sheet([cs.map((c) => ceTranslate(lang, c.label)), ...rows.map((r, i) => (r.group ? [ceTranslate(lang, r.group) + (r.note ? " · " + r.note : "")] : cs.map((c) => { const v = val(c, r, i); return typeof v === "string" && !c.raw ? ceTranslate(lang, v) : v; })))]);
  ws["!cols"] = cs.map((c) => ({ wch: c.left ? 34 : 16 }));
  const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, "Sheet1"); X.writeFile(wb, name + ".xlsx");
};
const paper = (title, sub, cols, rows, lang, foot) => {
  const cs = outCols(cols), t = (v) => ceTranslate(lang, String(v)); const td = "border:1px solid #cbd5e1;padding:3px 6px 6px;text-align:";
  return `<div style="font-size:17px;font-weight:800">${esc(FACTORY)} — ${esc(t(title))}</div><div style="margin:3px 0 9px;font-size:11px;color:#475569">${esc(sub ? sub + " · " : "")}${esc(today())}</div>
<table style="width:100%;border-collapse:collapse;font-size:10.5px"><thead><tr>${cs.map((c) => `<th style="${td}${c.left ? "left" : "center"};background:#f1f5f9">${esc(t(c.label))}</th>`).join("")}</tr></thead>
<tbody>${rows.map((r, i) => (r.group ? `<tr><td colspan="${cs.length}" style="${td}left;background:#e2e8f0;font-weight:700;break-after:avoid">${esc(t(r.group))}${r.note ? " · " + esc(r.note) : ""}</td></tr>` : `<tr>${cs.map((c) => { const v = val(c, r, i); return `<td style="${td}${c.left ? "left" : "center"}">${esc(typeof v === "string" && !c.raw ? t(v) : v)}</td>`; }).join("")}</tr>`)).join("")}
${foot ? `<tr>${cs.map((c) => `<td style="${td}${c.left ? "left" : "center"};background:#f8fafc;font-weight:700">${esc(foot[c.key] ? t(foot[c.key]) : "")}</td>`).join("")}</tr>` : ""}</tbody></table>`;
};
const PFONT = "'Khmer OS Battambang', Inter, 'Microsoft YaHei', 'PingFang SC', sans-serif";
export const toPrint = (name, ...a) => {
  const w = window.open("", "_blank"); if (!w) return false;
  const font = [...document.styleSheets].flatMap((x) => { try { return [...x.cssRules]; } catch (e) { return []; } }).filter((r) => r.type === 5 && /Battambang/.test(r.cssText)).map((r) => r.cssText).join("");
  w.document.write("<!doctype html><title>" + esc(name) + "</title><base href='" + window.location.origin + "/'><style>" + font + "@page{size:A4 landscape;margin:9mm}body{margin:0;color:#0f172a;font-family:" + PFONT + ";-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}thead{display:table-header-group}</style>" + paper(...a)); w.document.close();
  (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => { w.focus(); w.print(); }, 250)); return true;
};
export const toPdf = async (name, ...a) => {
  const [{ jsPDF }, { default: shot }] = await Promise.all([import("jspdf"), import("html2canvas")]);
  const el = document.createElement("div"); el.style.cssText = "position:fixed;left:-9999px;top:0;width:1320px;padding:14px;background:#fff;color:#0f172a;font-family:" + PFONT; el.innerHTML = paper(...a); document.body.appendChild(el);
  try {
    const c = await shot(el, { scale: 2, backgroundColor: "#ffffff", width: el.scrollWidth, windowWidth: 1400 });
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" }); const M = 8, w = 297 - 2 * M, ph = 210 - 2 * M, k = c.width / w; const box = el.getBoundingClientRect(), z = c.height / box.height; const stops = [...el.querySelectorAll("tr")].map((t) => (t.getBoundingClientRect().bottom - box.top) * z);
    let y = 0, n = 0; while (y < c.height - 2) { const lim = y + ph * k; const end = lim >= c.height ? c.height : Math.max(...stops.filter((x) => x <= lim && x > y), 0) || lim; const p = document.createElement("canvas"); p.width = c.width; p.height = Math.round(end - y); const g = p.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, p.width, p.height); g.drawImage(c, 0, -Math.round(y)); if (n++) doc.addPage(); doc.addImage(p.toDataURL("image/jpeg", 0.92), "JPEG", M, M, w, p.height / k); y = end; }
    doc.save(name + ".pdf");
  } finally { el.remove(); }
};
/** Excel and PDF (and Print) buttons for one table. */
export const OutBtns = ({ name, title, sub, cols, rows, lang, foot, toast, print }) => {
  const [busy, setBusy] = useState("");
  const run = (k, fn) => async () => { setBusy(k); try { await fn(); } catch (e) { toast("The file could not be made. Please try again."); } setBusy(""); };
  const off = !!busy || !rows.length;
  return h("span", { className: "inline-flex flex-wrap gap-2" }, print && h(Tool, { icon: Printer, disabled: off, onClick: () => { if (!toPrint(name, title, sub, cols, rows, lang, foot)) toast("Allow pop-ups to print"); } }, "Print"),
    h(Tool, { icon: Download, tone: "green", disabled: off, onClick: run("x", () => toExcel(name, cols, rows, lang)) }, "Excel"),
    h(Tool, { icon: Download, tone: "red", disabled: off, onClick: run("p", () => toPdf(name, title, sub, cols, rows, lang, foot)) }, busy === "p" ? "Working…" : "PDF"));
};

// ---- screen header and the 3-step bar ---------------------------------------------------------------------
export const YmHead = ({ icon, title, sub, right }) => h("div", { className: "mb-3 flex flex-wrap items-end justify-between gap-2" },
  h("div", null, h("div", { className: "flex items-center gap-2 text-[20px] font-extrabold text-gray-900" }, h(icon, { size: 19, className: "text-blue-600" }), h("h1", null, title)), sub && h("p", { className: "text-[12.5px] text-gray-500" }, sub)),
  h("div", { className: "flex flex-wrap items-center gap-2" }, right));
const STEPS = [["product-development/operation-master", "Operation Master", "Every operation, written once", ClipboardList], ["product-development/operation-list", "Operation List", "Operations and SAM of each style", Layers], ["machine-layout", "Machine Layout", "Station, machine and worker", LayoutGrid]];
/** Operation Planning: 1 Operation Master → 2 Operation List → 3 Machine Layout. */
export const PlanSteps = ({ now, guard = (f) => f }) => {
  const navigate = useNavigate();
  return h("nav", { "aria-label": "Operation Planning", className: "mb-3 grid grid-cols-3 gap-1.5 md:gap-2" }, STEPS.map(([path, title, sub, icon], i) => { const on = now === i + 1;
    return h("button", { key: path, type: "button", "aria-current": on ? "step" : undefined, onClick: guard(() => navigate(CE + path)), className: "flex items-center gap-2 rounded-xl border px-2 py-2 text-left md:px-3 " + (on ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-gray-200 bg-white hover:border-blue-300") },
      h("span", { className: "hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:flex " + (on ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-500") }, h(icon, { size: 16 })),
      h("span", { className: "min-w-0" }, h("span", { className: "block text-[12px] font-bold leading-tight md:text-[13px] " + (on ? "text-blue-800" : "text-gray-800") }, h("span", null, i + 1 + " · "), h("span", null, title)), h("span", { className: "hidden text-[11px] leading-tight text-gray-500 lg:block" }, sub))); }));
};
