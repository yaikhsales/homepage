// Pieces shared by the two Compliance workspaces: Document Management (DocManagement.js) and Audit Management (AuditWorkspace.js).
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FileText, FileSpreadsheet, Image as ImageIcon, X, ChevronLeft, ChevronRight, MoreHorizontal, RefreshCw, UserCheck } from "lucide-react";

// ───────────── who is looking (demo): the site has no sign-in for this module, so the visitor picks a role ─────────────
export const ROLES = [["officer", "Compliance officer"], ["dept", "Department user"], ["auditor", "Auditor (view only)"]];
const CAN = { officer: null, dept: ["upload", "edit", "message"], auditor: ["message"] }; // null = everything
let role = (() => { try { return sessionStorage.getItem("comp-role") || "officer"; } catch { return "officer"; } })();
if (!(role in CAN)) role = "officer";
const subs = new Set();
const setRole = (r) => { role = r; try { sessionStorage.setItem("comp-role", r); } catch { /* private mode */ } subs.forEach((f) => f()); };
export const useRole = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => role);
export const can = (act) => !CAN[role] || CAN[role].includes(act);
/** Run fn when the role may do it, otherwise say why not. */
export const guard = (act, api, fn) => (...a) => (can(act) ? fn(...a) : api.toast("Permission denied: this role cannot do that"));
export const roleName = () => ROLES.find(([k]) => k === role)[1];
export const RolePicker = () => {
  const r = useRole();
  return <label className="inline-flex min-w-0 items-center gap-1.5 rounded-lg max-sm:mr-auto border border-slate-200 bg-white px-2 py-1.5 text-[12px] font-semibold text-slate-600" title="Demo role"><UserCheck size={14} className="shrink-0 text-emerald-700 max-sm:hidden" /><span className="sr-only">Demo role</span>
    <select value={r} onChange={(e) => setRole(e.target.value)} aria-label="Demo role" className="min-w-0 max-w-full truncate bg-transparent font-bold text-slate-800 focus:outline-none">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>;
};

// ───────────── history lines (Phnom Penh time) ─────────────
export const nowPP = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16);
export const stamp = (t) => `${t} ${nowPP()}`;
export const withHist = (live, t, ...lines) => [...(live.history || []), ...lines.map((x) => `${stamp(t)} · ${x}`.slice(0, 158))].slice(-30);

// ───────────── look ─────────────
export const card = "rounded-xl border border-slate-200 bg-white text-slate-900";
export const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50";
export const Field = ({ label, children, hint }) => <label className="block text-[12px] font-bold text-slate-600"><span>{label}</span><div className="mt-1 font-normal">{children}</div>{hint && <div className="mt-0.5 text-[11px] font-normal text-slate-500">{hint}</div>}</label>;
const BTN = { primary: "bg-emerald-600 text-white hover:bg-emerald-700", ghost: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50", danger: "bg-rose-600 text-white hover:bg-rose-700", soft: "bg-emerald-50 text-emerald-800 hover:bg-emerald-100" };
export const Btn = ({ I, kind = "ghost", sm, busy, children, className = "", ...p }) => (
  <button type="button" {...p} disabled={p.disabled || busy} className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 ${sm ? "px-2.5 py-1.5 text-[12px]" : "px-3.5 py-2 text-[13px]"} ${BTN[kind]} ${className}`}>{busy ? <RefreshCw size={14} className="animate-spin" /> : I && <I size={sm ? 13 : 15} />}{children}</button>
);
export const IconBtn = ({ I, label, className = "", ...p }) => <button type="button" title={label} aria-label={label} {...p} className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 ${className}`}><I size={16} /></button>;

export const STATUS_TONE = {
  Valid: "bg-emerald-50 text-emerald-700 ring-emerald-200", "Expiring soon": "bg-amber-50 text-amber-800 ring-amber-200", Expired: "bg-rose-50 text-rose-700 ring-rose-200",
  "Needs review": "bg-sky-50 text-sky-700 ring-sky-200", Unclassified: "bg-slate-100 text-slate-600 ring-slate-200", Archived: "bg-slate-100 text-slate-500 ring-slate-200", Processing: "bg-white text-slate-500 ring-slate-300",
};
const DOT = { Valid: "bg-emerald-500", "Expiring soon": "bg-amber-500", Expired: "bg-rose-500", "Needs review": "bg-sky-500", Processing: "bg-slate-400 animate-pulse" };
export const Status = ({ s }) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-bold ring-1 ${STATUS_TONE[s] || STATUS_TONE.Unclassified}`}><span className={`h-1.5 w-1.5 rounded-full ${DOT[s] || "bg-slate-400"}`} /><span>{s}</span></span>;
export const TypeBadge = ({ ext, big }) => {
  const e = String(ext || "").toLowerCase();
  const [c, I] = e === "pdf" ? ["bg-rose-50 text-rose-600", FileText] : e === "xlsx" ? ["bg-emerald-50 text-emerald-700", FileSpreadsheet] : e === "docx" ? ["bg-sky-50 text-sky-700", FileText] : ["bg-violet-50 text-violet-700", ImageIcon];
  return <span data-no-i18n className={`inline-flex shrink-0 flex-col items-center justify-center rounded-lg font-black uppercase ${big ? "h-10 w-10 text-[9px]" : "h-8 w-9 text-[8.5px]"} ${c}`}><I size={big ? 16 : 13} />{e === "jpeg" ? "jpg" : e}</span>;
};
/** KPI card. onClick filters the list below. */
export const Kpi = ({ I, tone, label, value, sub, on, onClick }) => {
  const El = onClick ? "button" : "div";
  return (
    <El {...(onClick ? { type: "button", onClick, "aria-pressed": !!on } : {})} data-kpi={label} className={`${card} flex items-center gap-3 p-3 text-left ${onClick ? "transition hover:border-slate-300 hover:shadow-sm" : ""} ${on ? "border-emerald-500 ring-2 ring-emerald-100" : ""}`}>
      <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg max-sm:h-8 max-sm:w-8 ${tone}`}><I size={19} /></span>
      <span className="min-w-0"><span className="block text-[12px] font-semibold text-slate-500">{label}</span><span className="block text-[22px] font-black leading-tight tabular-nums">{value}</span>{sub && <span className="block text-[11.5px] leading-snug text-slate-500 max-sm:hidden">{sub}</span>}</span>
    </El>
  );
};
export const Tabs = ({ items, value, onChange, label }) => (
  <div role="tablist" aria-label={label} className="dom-tabs flex max-w-full gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
    {items.map(([k, l, n, I]) => <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-bold ${value === k ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-900"}`}>{I && <I size={15} />}<span>{l}</span>{n != null && <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${value === k ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{n}</span>}</button>)}
  </div>
);
export const Skeleton = ({ rows = 6 }) => <div role="status" aria-label="Loading" className="space-y-2 p-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-100" style={{ opacity: 1 - i * 0.12 }} />)}</div>;
export const Empty = ({ I, title, text, children }) => <div className="flex flex-col items-center px-4 py-12 text-center"><span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500"><I size={22} /></span><div className="mt-3 text-[15px] font-black text-slate-900">{title}</div>{text && <p className="mt-1 max-w-md text-[13px] text-slate-500">{text}</p>}{children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}</div>;

const STACK = []; // Escape closes the window on top only
const useEsc = (onClose) => {
  const f = useRef(onClose); f.current = onClose;
  useEffect(() => {
    const me = {}; STACK.push(me);
    const h = (e) => { if (e.key === "Escape" && STACK[STACK.length - 1] === me) f.current(); };
    window.addEventListener("keydown", h); return () => { STACK.splice(STACK.indexOf(me), 1); window.removeEventListener("keydown", h); };
  }, []);
};
/** Window in the middle (whole screen on a phone). */
export const Modal = ({ title, sub, onClose, children, foot, wide, xl }) => {
  useEsc(onClose);
  return (
    <div className="fixed inset-0 z-[260] flex items-end justify-center bg-slate-900/60 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`flex max-h-full w-full flex-col bg-white text-slate-900 shadow-2xl max-sm:h-full sm:max-h-[92vh] sm:rounded-2xl ${xl ? "sm:max-w-5xl" : wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}>
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-3.5"><div className="mr-auto min-w-0"><h3 className="break-words text-[17px] font-black">{title}</h3>{sub && <div className="text-[12.5px] text-slate-500">{sub}</div>}</div><IconBtn I={X} label="Close" onClick={onClose} /></div>
        <div className="min-h-0 flex-1 overflow-auto px-5 py-4">{children}</div>
        {foot && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3 max-sm:pl-20">{foot}</div>}
      </div>
    </div>
  );
};
/** Sheet from the right (whole screen on a phone). */
export const Sheet = ({ title, sub, onClose, children, foot }) => {
  useEsc(onClose);
  return (
    <div className="fixed inset-0 z-[250] flex justify-end bg-slate-900/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" className="flex h-full w-full flex-col bg-white text-slate-900 shadow-2xl sm:max-w-xl">
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-3.5"><div className="mr-auto min-w-0"><h3 className="break-words text-[16px] font-black leading-snug">{title}</h3>{sub && <div className="mt-1 text-[12.5px] text-slate-500">{sub}</div>}</div><IconBtn I={X} label="Close" onClick={onClose} /></div>
        <div className="min-h-0 flex-1 overflow-auto px-5 py-4">{children}</div>
        {foot && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3 max-sm:pl-20">{foot}</div>}
      </aside>
    </div>
  );
};
/** "…" menu. Drawn on the page itself, so a table that scrolls sideways does not cut it. items: [label, Icon, onClick, danger] */
export const MoreMenu = ({ items, label = "More", children }) => {
  const [at, setAt] = useState(null); const b = useRef(null);
  useEffect(() => {
    if (!at) return undefined;
    const off = () => setAt(null); const key = (e) => e.key === "Escape" && off();
    window.addEventListener("scroll", off, true); window.addEventListener("resize", off); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("scroll", off, true); window.removeEventListener("resize", off); window.removeEventListener("keydown", key); };
  }, [at]);
  const open = () => { const r = b.current.getBoundingClientRect(); const h = items.length * 36 + 12; setAt({ top: r.bottom + h > window.innerHeight ? Math.max(8, r.top - h) : r.bottom + 4, left: Math.max(8, Math.min(r.right - 224, window.innerWidth - 232)) }); };
  return (
    <span ref={b} className="inline-flex">
      {children ? React.cloneElement(children, { onClick: open, "aria-haspopup": "menu", "aria-expanded": !!at }) : <IconBtn I={MoreHorizontal} label={label} aria-haspopup="menu" aria-expanded={!!at} onClick={(e) => { e.stopPropagation(); open(); }} />}
      {at && createPortal(<div className="fixed inset-0 z-[270]" onMouseDown={() => setAt(null)}><div role="menu" onMouseDown={(e) => e.stopPropagation()} className="absolute w-56 rounded-xl border border-slate-200 bg-white py-1.5 text-slate-800 shadow-xl" style={at}>
        {items.map(([l, I, f, danger]) => <button key={l} type="button" role="menuitem" onClick={() => { setAt(null); f(); }} className={`flex h-9 w-full items-center gap-2.5 px-3 text-left text-[13px] font-semibold hover:bg-slate-50 ${danger ? "text-rose-600" : ""}`}><I size={15} /><span>{l}</span></button>)}
      </div></div>, document.body)}
    </span>
  );
};
export const usePages = (list, size0 = 10) => {
  const [size, setSize] = useState(size0); const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(list.length / size)); const p = Math.min(page, pages - 1);
  const bar = list.length > 10 ? (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-[12px] text-slate-500">
      <span><span className="tabular-nums">{p * size + 1}–{Math.min(list.length, (p + 1) * size)}</span> <span>of</span> <span className="tabular-nums">{list.length}</span></span>
      <span className="flex items-center gap-1"><select value={size} onChange={(e) => { setSize(+e.target.value); setPage(0); }} aria-label="Rows per page" className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 font-semibold">{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select><span className="mr-2">per page</span>
        <IconBtn I={ChevronLeft} label="Previous page" disabled={p === 0} onClick={() => setPage(p - 1)} /><span className="tabular-nums">{p + 1} / {pages}</span><IconBtn I={ChevronRight} label="Next page" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} /></span>
    </div>) : null;
  return { rows: list.slice(p * size, (p + 1) * size), bar, reset: () => setPage(0) };
};
