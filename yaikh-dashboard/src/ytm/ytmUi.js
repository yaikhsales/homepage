// YTM demo UI kit — page frame pieces, tiles, data tables (search, columns, paging, Excel/CSV export, row
// detail), forms, the machine scanner (camera QR when the phone allows it, otherwise type / pick) and small
// SVG charts. Colours follow the yaikh.com demo (navy bar, orange accent, white cards on light grey).
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Home, Search, X, Download, Columns3, Camera, ScanLine } from "lucide-react";
import * as XLSX from "xlsx";
import { Icon } from "./ytmIcons";
import { getYtm, placeEn } from "./ytmStore";
import { SUB } from "./ytmSeed";

export const KM = { fontFamily: "'Khmer OS Battambang', Inter, 'Noto Sans Khmer', sans-serif" };
export const BASE = "/dashboard/ytm";
/** "en" | "km" | "zh" — in Khmer the Khmer line becomes the main title. */
export const LangCtx = createContext("en");
export const fmtT = (t) => (t ? new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export const fmtD = (t) => (t ? new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");

// ---------- page frame ----------
export const Crumbs = ({ items }) => (
  <div className="flex items-center gap-1.5 text-[12.5px] text-slate-300 flex-wrap">
    <Link to={BASE} className="inline-flex items-center gap-1 hover:text-orange-300"><Home size={13} /> Home</Link>
    {items.map(([label, to], i) => (
      <React.Fragment key={i}><ChevronRight size={13} />{to ? <Link to={BASE + to} className="hover:text-orange-300">{label}</Link> : <span className="text-white font-medium">{label}</span>}</React.Fragment>
    ))}
  </div>
);
export const Page = ({ crumbs = [], title, km, right, children, wide = true }) => { const lang = useContext(LangCtx); const swap = lang === "km" && km; return (
  <div className={(wide ? "" : "max-w-none mx-auto ") + "px-3 md:px-6 pb-16"}>
    <div className="px-1 pt-4 pb-3 flex flex-wrap items-center justify-between gap-2">
      {/* One line: crumbs · title · Khmer (Gamini 2026-12-21) */}
      <div className="min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Crumbs items={crumbs.length && crumbs[crumbs.length - 1][0] === title ? crumbs.slice(0, -1) : crumbs} />
        {title && <ChevronRight size={13} className="text-slate-400 self-center -mx-1.5" />}
        {title && <h1 className="text-[18px] md:text-[20px] font-bold text-white leading-tight" style={swap ? KM : undefined}>{swap ? km : title}</h1>}
        {title && km && <span className="text-[12.5px] text-slate-300" style={swap ? undefined : KM}>{swap ? title : km}</span>}
      </div>
      {right}
    </div>
    <div className="rounded-[15px] bg-[#eef3fb] border border-[#dfe8f5] shadow-[0_10px_30px_#0003] p-3 md:p-4 text-slate-800">{children}</div>
  </div>
); };

// ---------- tiles ----------
/** Demo hub colours by section: orange setup, blue machine location, green setup & repair, purple routine
 *  maintenance, indigo data / reports. */
export const ACCENT = { setup: "#f58b40", location: "#2f80ed", repair: "#10b981", maint: "#9b51e0", data: "#5b5bd6" };
export const accentOf = (to = "") =>
  /administration|pc-transfers|pre-production|import|invoice|sale|evaluation|request/.test(to) ? ACCENT.setup
    : /maintenance|stock-take|check-stock|oil/.test(to) ? ACCENT.maint
      : /repair|scan-repair|needle|problem/.test(to) ? ACCENT.repair
        : /report|analytics|performance|usage|status|ticket|master|working-hour|it-asset/.test(to) ? ACCENT.data
          : ACCENT.location;
export const Tile = ({ to, icon, title, km, onClick, badge, tone = "white" }) => {
  const lang = useContext(LangCtx); if (lang === "km" && km) [title, km] = [km, title];
  const body = (
    <div className={"group relative h-full rounded-[15px] border border-[#dfe8f5] bg-white shadow-[0_10px_30px_#0002] hover:-translate-y-0.5 hover:border-[#518efb] transition p-4 pt-5 flex items-center gap-4 min-h-[112px] overflow-hidden"}><span className="absolute inset-x-0 top-0 h-1.5" style={{ background: accentOf(to) }} />
      <div className="shrink-0 w-14 h-14 md:w-16 md:h-16 flex items-center justify-center"><Icon name={icon} size={56} /></div>
      <div className="min-w-0">
        <div className="text-[15px] md:text-[17px] font-semibold text-[#243650] leading-snug break-words group-hover:text-[#2469df]">{title}</div>
        {km && <div className="text-[12.5px] text-slate-500 mt-0.5 leading-snug" style={KM}>{km}</div>}
      </div>
      {badge ? <span className="absolute top-2 right-2 rounded-full bg-red-500 text-white text-[11px] font-bold px-2 py-0.5">{badge}</span> : null}
    </div>
  );
  if (onClick) return <button type="button" onClick={onClick} className="text-left w-full">{body}</button>;
  return <Link to={BASE + to} className="block">{body}</Link>;
};
export const TileGrid = ({ children }) => <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">{children}</div>;

// ---------- small bits ----------
const TONE = {
  "Waiting Repair": "bg-red-100 text-red-700", Repairing: "bg-amber-100 text-amber-800", Normal: "bg-emerald-100 text-emerald-700", Completed: "bg-emerald-100 text-emerald-700",
  Active: "bg-emerald-100 text-emerald-700", Inactive: "bg-slate-200 text-slate-600", "In Used": "bg-blue-100 text-blue-700", Remain: "bg-slate-100 text-slate-700", Scrap: "bg-slate-200 text-slate-500",
  Late: "bg-red-100 text-red-700", Today: "bg-orange-100 text-orange-700", "This Week": "bg-amber-100 text-amber-800", "This Month": "bg-sky-100 text-sky-700", Later: "bg-slate-100 text-slate-600",
  Pending: "bg-amber-100 text-amber-800", Approved: "bg-emerald-100 text-emerald-700", Rejected: "bg-red-100 text-red-700", Assigned: "bg-blue-100 text-blue-700", Returned: "bg-slate-100 text-slate-600",
  Reported: "bg-red-100 text-red-700", "In Progress": "bg-blue-100 text-blue-700", Draft: "bg-slate-100 text-slate-600", Planning: "bg-sky-100 text-sky-700", "Have Problem": "bg-red-100 text-red-700",
  Paid: "bg-emerald-100 text-emerald-700", Unpaid: "bg-red-100 text-red-700", Due: "bg-amber-100 text-amber-800", Buy: "bg-indigo-100 text-indigo-700", Rent: "bg-teal-100 text-teal-700", Lend: "bg-fuchsia-100 text-fuchsia-700",
  Good: "bg-emerald-100 text-emerald-700", Fair: "bg-amber-100 text-amber-800", Poor: "bg-red-100 text-red-700", Damaged: "bg-red-100 text-red-700", "In stock": "bg-slate-100 text-slate-700", Repair: "bg-amber-100 text-amber-800",
  Online: "bg-emerald-100 text-emerald-700", Offline: "bg-slate-100 text-slate-500", Submitted: "bg-emerald-100 text-emerald-700",
};
export const Badge = ({ v }) => <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap " + (TONE[v] || "bg-slate-100 text-slate-700")}>{v}</span>;
export const Mono = ({ v }) => <span className="font-mono text-[12px] font-semibold text-blue-700 whitespace-nowrap">{v}</span>;
export const Card = ({ title, right, children, className = "", pad = true }) => (
  <section className={"rounded-[15px] border border-[#dfe8f5] bg-white shadow-[0_10px_30px_#0002] overflow-hidden " + className}>
    {(title || right) && <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#e6edf8] bg-gradient-to-r from-[#eaf1ff] to-white"><div className="text-[14px] font-bold text-[#1e3a6e] uppercase tracking-wide border-l-4 border-[#2469df] pl-2">{title}</div>{right}</div>}
    <div className={pad ? "p-4" : ""}>{children}</div>
  </section>
);
export const Btn = ({ tone = "white", children, className = "", ...p }) => {
  const t = { white: "bg-white border-slate-300 text-slate-700 hover:bg-slate-50", navy: "bg-[#2469df] border-[#2469df] text-white hover:bg-[#1d57bd]", orange: "bg-orange-500 border-orange-500 text-white hover:bg-orange-600", green: "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700", red: "bg-red-600 border-red-600 text-white hover:bg-red-700", blue: "bg-blue-600 border-blue-600 text-white hover:bg-blue-700" }[tone];
  return <button type="button" {...p} className={"inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap disabled:opacity-50 " + t + " " + className}>{children}</button>;
};
export const Field = ({ label, children, req }) => <label className="block"><span className="block text-[12px] font-semibold text-slate-600 mb-1">{label}{req && <span className="text-red-500"> *</span>}</span>{children}</label>;
export const Input = (p) => <input {...p} className={"w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-orange-200 " + (p.className || "")} />;
export const Sel = ({ value, onChange, options, placeholder, className = "" }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className={"w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-orange-200 " + className}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
  </select>
);
export const Modal = ({ open, onClose, title, children, width = 620, foot }) => !open ? null : (
  <div className="fixed inset-0 z-[300] bg-black/45 flex items-start md:items-center justify-center p-3 overflow-y-auto" onClick={onClose}>
    <div className="w-full rounded-xl bg-white shadow-2xl my-6" style={{ maxWidth: width }} onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div className="text-[15px] font-bold text-slate-900">{title}</div><button onClick={onClose} className="p-1 rounded hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
      <div className="p-4 max-h-[70vh] overflow-y-auto">{children}</div>
      {foot && <div className="border-t border-slate-100 px-4 py-3 flex flex-wrap justify-end gap-2">{foot}</div>}
    </div>
  </div>
);
export const useToast = () => {
  const [msg, setMsg] = useState(""); const t = useRef(null);
  const show = (m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(""), 2800); };
  useEffect(() => () => clearTimeout(t.current), []);
  return [show, msg ? <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[400] rounded-lg bg-slate-900 text-white text-[13px] px-4 py-2 shadow-xl">{msg}</div> : null];
};
export const Kv = ({ rows }) => <div className="divide-y divide-slate-100">{rows.filter(Boolean).map(([k, v]) => <div key={k} className="py-1.5 flex justify-between gap-4 text-[13px]"><span className="text-slate-500">{k}</span><span className="font-medium text-right text-slate-800">{v ?? "—"}</span></div>)}</div>;
export const Stat = ({ label, value, sub, tone = "slate" }) => {
  const c = { slate: "text-slate-900", red: "text-red-600", amber: "text-amber-600", green: "text-emerald-600", blue: "text-blue-600", orange: "text-orange-600" }[tone];
  return <div className="rounded-[15px] border border-[#dfe8f5] bg-white px-4 py-3 shadow-sm border-t-4" style={{ borderTopColor: { slate: "#2469df", red: "#ef4444", amber: "#f59e0b", green: "#10b981", blue: "#2f80ed", orange: "#f58b40" }[tone] }}><div className="text-[11.5px] uppercase tracking-wide text-slate-500 font-semibold">{label}</div><div className={"text-[24px] font-extrabold leading-tight " + c}>{value}</div>{sub && <div className="text-[11.5px] text-slate-500">{sub}</div>}</div>;
};
export const Empty = ({ children = "No records found." }) => <div className="py-8 text-center text-slate-400 text-[13px]">{children}</div>;

// ---------- export ----------
const cell = (c, r) => { const v = c.csv ? c.csv(r) : c.value ? c.value(r) : r[c.key]; return v === null || v === undefined ? "" : typeof v === "object" ? "" : v; };
export function exportRows(name, rows, cols, kind = "xlsx") {
  const data = [cols.map((c) => c.label), ...rows.map((r) => cols.map((c) => cell(c, r)))];
  if (kind === "csv") {
    const esc = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const blob = new Blob(["\ufeff" + data.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name + ".csv"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    return;
  }
  const ws = XLSX.utils.aoa_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 30)); XLSX.writeFile(wb, name + ".xlsx");
}

// ---------- data table ----------
export function DataTable({ cols, rows, name = "ytm-export", onRow, filters = null, pageSize = 15, search = true, exportable = true, empty, dense, toolbar = null, initialHidden = [], rowClass }) {
  const [q, setQ] = useState(""); const [page, setPage] = useState(0); const [size, setSize] = useState(pageSize);
  const [hidden, setHidden] = useState(() => new Set(initialHidden)); const [showCols, setShowCols] = useState(false);
  const [sort, setSort] = useState(null);
  const vis = cols.filter((c) => !hidden.has(c.key));
  const filtered = useMemo(() => {
    let xs = rows;
    if (q) { const k = q.toLowerCase(); xs = xs.filter((r) => cols.some((c) => String(cell(c, r)).toLowerCase().includes(k))); }
    if (sort) { const c = cols.find((x) => x.key === sort.key); xs = [...xs].sort((a, b) => { const va = cell(c, a), vb = cell(c, b); return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * sort.dir; }); }
    return xs;
  }, [rows, q, sort, cols]);
  useEffect(() => { setPage(0); }, [q, rows.length, size]);
  const pages = Math.max(1, Math.ceil(filtered.length / size)); const cur = filtered.slice(page * size, page * size + size);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {search && <div className="flex items-center rounded-lg border border-slate-300 bg-white px-2 w-full sm:w-64"><Search size={15} className="text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="px-2 py-2 text-[13px] outline-none flex-1 bg-transparent" /></div>}
        {filters}
        <div className="ml-auto flex flex-wrap gap-2 relative">
          {toolbar}
          <Btn onClick={() => setShowCols((v) => !v)}><Columns3 size={14} /> Columns</Btn>
          {exportable && <><Btn tone="green" onClick={() => exportRows(name, filtered, vis, "xlsx")}><Download size={14} /> Excel</Btn><Btn onClick={() => exportRows(name, filtered, vis, "csv")}>CSV</Btn></>}
          {showCols && <div className="absolute right-0 top-10 z-30 w-60 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl p-2">{cols.map((c) => <label key={c.key} className="flex items-center gap-2 px-2 py-1 text-[12.5px] hover:bg-slate-50 rounded"><input type="checkbox" checked={!hidden.has(c.key)} onChange={() => setHidden((s) => { const n = new Set(s); n.has(c.key) ? n.delete(c.key) : n.add(c.key); return n; })} />{c.label}</label>)}</div>}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#dfe8f5] bg-white shadow-sm">
        <table className="w-full text-left text-[12.5px]">
          <thead><tr className="bg-gradient-to-r from-[#2469df] to-[#3b82f6] text-white text-[11px] uppercase tracking-wide">{vis.map((c) => <th key={c.key} onClick={() => setSort((s) => (s && s.key === c.key ? { key: c.key, dir: -s.dir } : { key: c.key, dir: 1 }))} className={"px-3 py-2.5 font-semibold whitespace-nowrap cursor-pointer select-none " + (c.right ? "text-right" : "")}>{c.label}{sort && sort.key === c.key ? (sort.dir > 0 ? " ▲" : " ▼") : ""}</th>)}</tr></thead>
          <tbody>
            {cur.length === 0 ? <tr><td colSpan={vis.length} className="px-3 py-10 text-center text-slate-400">{empty || "No records found."}</td></tr>
              : cur.map((r, i) => <tr key={r.id || r.no || i} onClick={onRow ? () => onRow(r) : undefined} className={"border-t border-slate-100 " + (i % 2 ? "bg-slate-50/50 " : "") + (onRow ? "cursor-pointer hover:bg-orange-50 " : "") + (rowClass ? rowClass(r) || "" : "")}>{vis.map((c) => <td key={c.key} className={(dense ? "px-3 py-1.5 " : "px-3 py-2 ") + "align-middle whitespace-nowrap " + (c.right ? "text-right tabular-nums" : "")}>{c.render ? c.render(r) : cell(c, r)}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[12px] text-slate-500">
        <span>{`Showing ${filtered.length ? page * size + 1 : 0} to ${Math.min(filtered.length, page * size + size)} of ${filtered.length} results`}</span>
        <div className="flex items-center gap-1">
          <select value={size} onChange={(e) => setSize(Number(e.target.value))} className="rounded border border-slate-300 px-1 py-1 mr-2">{[...new Set([pageSize, 15, 25, 50, 100])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{`${n} / page`}</option>)}</select>
          <Btn className="!px-2 !py-1" disabled={page === 0} onClick={() => setPage(page - 1)}>« Prev</Btn>
          <span className="px-2">{`${page + 1} / ${pages}`}</span>
          <Btn className="!px-2 !py-1" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next »</Btn>
        </div>
      </div>
    </div>
  );
}

// ---------- machine scanner (QR camera when available, else type / pick) ----------
export function MachineScan({ onFound, label = "Machine No...", filter, cta = "Search" }) {
  const [v, setV] = useState(""); const [err, setErr] = useState(""); const [cam, setCam] = useState(false); const [pick, setPick] = useState(false);
  const videoRef = useRef(null); const streamRef = useRef(null);
  const all = getYtm().machines.filter((m) => (filter ? filter(m) : true));
  const go = (no) => { const k = String(no || v).trim().toUpperCase(); const m = all.find((x) => x.no === k); if (!m) { setErr("Machine " + (k || "—") + " not found. Check the number on the QR sticker."); return; } setErr(""); setV(k); onFound(m); };
  const stop = () => { (streamRef.current?.getTracks() || []).forEach((t) => t.stop()); streamRef.current = null; setCam(false); };
  const startCam = async () => {
    if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) { setErr("This browser can't read QR codes with the camera — type the machine number or tap “Pick a machine”."); setPick(true); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); streamRef.current = stream; setCam(true);
      setTimeout(async () => {
        const vid = videoRef.current; if (!vid) return; vid.srcObject = stream; await vid.play();
        const det = new window.BarcodeDetector({ formats: ["qr_code", "code_128"] });
        const loop = async () => { if (!streamRef.current) return; try { const codes = await det.detect(vid); if (codes[0]) { stop(); go(codes[0].rawValue); return; } } catch (e) { /* keep trying */ } requestAnimationFrame(loop); };
        loop();
      }, 50);
    } catch (e) { setErr("Camera not allowed — type the machine number or pick it."); setPick(true); }
  };
  useEffect(() => () => stop(), []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <div className="flex-1 min-w-[220px] flex items-center rounded-lg border border-slate-300 bg-white px-2"><ScanLine size={16} className="text-slate-400" /><input list="ytm-machine-nos" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder={label} className="px-2 py-2 text-[13.5px] outline-none flex-1 bg-transparent font-mono" /></div>
        <datalist id="ytm-machine-nos">{all.slice(0, 600).map((m) => <option key={m.no} value={m.no}>{SUB[m.sub].en}</option>)}</datalist>
        <Btn tone="navy" onClick={startCam}><Camera size={15} /> Scan</Btn>
        <Btn tone="orange" onClick={() => go()}><Search size={15} /> {cta}</Btn>
        <Btn onClick={() => setPick((x) => !x)}>Pick a machine</Btn>
      </div>
      {err && <div className="text-[12.5px] text-red-600">{err}</div>}
      {cam && <div className="rounded-lg overflow-hidden border border-slate-300 bg-black relative max-w-sm"><video ref={videoRef} className="w-full" muted playsInline /><button onClick={stop} className="absolute top-2 right-2 bg-white/90 rounded px-2 py-1 text-[12px]">Stop</button></div>}
      {pick && <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">{all.slice(0, 120).map((m) => <button key={m.no} onClick={() => { setPick(false); go(m.no); }} className="w-full text-left px-3 py-1.5 text-[12.5px] hover:bg-orange-50 flex justify-between gap-2"><span className="font-mono font-semibold text-blue-700">{m.no}</span><span className="text-slate-500 truncate">{SUB[m.sub].en} · {placeEn(m)}</span></button>)}</div>}
    </div>
  );
}

// ---------- charts (plain SVG) ----------
export function AreaMini({ data, color = "#14b8a6", h = 120 }) {
  const w = 300; const max = Math.max(1, ...data.map((d) => d.v)); const step = data.length > 1 ? (w - 30) / (data.length - 1) : 0;
  const pts = data.map((d, i) => [15 + i * step, h - 22 - (d.v / max) * (h - 40)]);
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: h }}>
      {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1="10" x2={w - 10} y1={h - 22 - f * (h - 40)} y2={h - 22 - f * (h - 40)} stroke="#e2e8f0" />)}
      <path d={path + ` L ${pts[pts.length - 1][0]} ${h - 22} L ${pts[0][0]} ${h - 22} Z`} fill={color} opacity="0.18" />
      <path d={path} stroke={color} strokeWidth="2.5" fill="none" />
      {pts.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="3.5" fill={color} /><text x={p[0]} y={p[1] - 7} fontSize="10" textAnchor="middle" fill="#334155" fontWeight="700">{data[i].v}</text><text x={p[0]} y={h - 6} fontSize="10" textAnchor="middle" fill="#64748b">{data[i].k}</text></g>)}
    </svg>
  );
}
export function Bars({ data, color = "#6366f1", h = 180, unit = "" }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  return (
    <div className="space-y-1.5">{data.map((d) => <div key={d.k} className="flex items-center gap-2 text-[12px]"><div className="w-40 shrink-0 truncate text-slate-600" title={d.k}>{d.k}</div><div className="flex-1 h-4 bg-slate-100 rounded"><div className="h-4 rounded" style={{ width: (d.v / max) * 100 + "%", background: d.c || color }} /></div><div className="w-16 text-right tabular-nums font-semibold">{d.v}{unit}</div></div>)}</div>
  );
}
export function Donut({ parts, size = 150, label }) {
  const tot = parts.reduce((s, p) => s + p.v, 0) || 1; let a = -Math.PI / 2; const r = size / 2 - 12; const c = size / 2;
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <svg width={size} height={size}>{parts.map((p) => { const b = a + (p.v / tot) * Math.PI * 2; const large = b - a > Math.PI ? 1 : 0; const d = `M ${c + r * Math.cos(a)} ${c + r * Math.sin(a)} A ${r} ${r} 0 ${large} 1 ${c + r * Math.cos(b)} ${c + r * Math.sin(b)}`; a = b; return <path key={p.k} d={d} stroke={p.c} strokeWidth="20" fill="none" />; })}<text x={c} y={c + 5} textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">{label ?? tot}</text></svg>
      <div className="space-y-1">{parts.map((p) => <div key={p.k} className="flex items-center gap-2 text-[12.5px]"><span className="w-3 h-3 rounded-sm" style={{ background: p.c }} />{p.k}: <b>{p.v}</b> ({Math.round((p.v / tot) * 100)}%)</div>)}</div>
    </div>
  );
}
