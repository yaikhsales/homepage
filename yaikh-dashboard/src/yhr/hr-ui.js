/* Small shared bits for the YHR pages Performance Evaluation, ID Card Hub and HR Reports. */
import React from "react";
import { X } from "lucide-react";

export const COMPANY = "TEST FACTORY CO LTD";
export const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
export const ymLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const usd = (n) => `$${(Math.round((Number(n) || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const initials = (name) => String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export const Chip = ({ cls, children, title }) => (
  <span title={title} className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>
);

export function Card({ title, sub, right, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      {(title || right) && (
        <div className="flex items-baseline gap-2 mb-2">
          <h3 className="text-xs font-black uppercase tracking-wide text-slate-600">{title}</h3>
          {sub && <span className="text-[10px] text-slate-400">{sub}</span>}
          {right && <div className="ml-auto">{right}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function Kpi({ label, km, value, sub, tone = "text-slate-800", onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className={`text-left rounded-xl border border-slate-200 bg-white px-3 py-2.5 ${onClick ? "hover:border-indigo-300" : ""}`}>
      <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">{label}</div>
      {km && <div className="text-[10px] text-slate-400 leading-tight">{km}</div>}
      <div className={`text-2xl font-black leading-tight ${tone}`}>{value}</div>
      {sub && <div className="text-[11px] text-slate-500 truncate">{sub}</div>}
    </Tag>
  );
}

/** Horizontal bars: rows [{ key, label, n, sub? }]. */
export function Bars({ rows, color = "bg-indigo-500", unit = "", max, onPick }) {
  const top = max || Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <button key={r.key} type="button" onClick={onPick ? () => onPick(r.key) : undefined} className={`w-full flex items-center gap-2 ${onPick ? "hover:bg-slate-50 rounded" : "cursor-default"}`}>
          <span className="w-32 shrink-0 truncate text-left text-[11px] text-slate-600" title={r.label}>{r.label}</span>
          <span className="flex-1 h-3.5 bg-slate-100 rounded overflow-hidden"><span className={`block h-full rounded ${r.color || color}`} style={{ width: `${(r.n / top) * 100}%` }} /></span>
          <span className="w-12 text-right text-[11px] font-bold text-slate-700">{r.n}{unit}</span>
        </button>
      ))}
      {!rows.length && <div className="text-xs text-slate-400 py-2">No data.</div>}
    </div>
  );
}

export function Modal({ title, sub, onClose, children, wide, footer }) {
  return (
    <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className={`bg-white rounded-2xl w-full ${wide ? "max-w-[900px]" : "max-w-[620px]"} max-h-[92vh] flex flex-col overflow-hidden shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-start gap-2">
          <div className="min-w-0"><div className="font-black text-slate-800 uppercase tracking-tight">{title}</div>{sub && <div className="text-xs text-slate-400">{sub}</div>}</div>
          <button onClick={onClose} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  );
}

export function askHrPa(text) {
  try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch {}
  window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
  setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
}

/** cols: [{ key, label, get?(row) }] → rows of plain values. */
const cellsOf = (cols, rows) => rows.map((r) => cols.map((c) => { const v = c.get ? c.get(r) : r[c.key]; return v === null || v === undefined ? "" : v; }));

export async function exportXlsx(fileBase, title, cols, rows) {
  const XLSX = await import("xlsx");
  const aoa = [[`${COMPANY} — ${title}`], [`Printed ${new Date().toISOString().slice(0, 10)} · ${rows.length} rows`], [], cols.map((c) => c.label), ...cellsOf(cols, rows)];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = cols.map((c) => ({ wch: c.w || Math.max(10, String(c.label).length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31).replace(/[\\/?*[\]:]/g, " "));
  XLSX.writeFile(wb, `${fileBase}.xlsx`);
}

/** Simple A4 landscape table PDF (no extra plugin). */
export async function exportPdf(fileBase, title, cols, rows, summary = []) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 32;
  const weights = cols.map((c) => c.w || 10);
  const tot = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => ((W - 2 * M) * w) / tot);
  const data = cellsOf(cols, rows).map((r) => r.map(String));
  let page = 1;
  const head = () => {
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(`${COMPANY}`, M, M + 4);
    doc.setFontSize(11); doc.text(title, M, M + 20);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    doc.text(`Printed ${new Date().toISOString().slice(0, 10)} · ${rows.length} rows · page ${page}`, W - M, M + 4, { align: "right" });
    let y = M + 34;
    if (page === 1 && summary.length) { doc.text(summary.join("   ·   "), M, y); y += 14; }
    doc.setFillColor(238, 242, 255); doc.rect(M, y, W - 2 * M, 16, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(7.5);
    let x = M; cols.forEach((c, i) => { doc.text(String(c.label).toUpperCase(), x + 3, y + 11, { maxWidth: widths[i] - 6 }); x += widths[i]; });
    doc.setFont("helvetica", "normal");
    return y + 16;
  };
  let y = head();
  data.forEach((r, ri) => {
    if (y > H - M - 14) { doc.addPage(); page += 1; y = head(); }
    if (ri % 2) { doc.setFillColor(248, 250, 252); doc.rect(M, y, W - 2 * M, 13, "F"); }
    let x = M; r.forEach((v, i) => { doc.text(doc.splitTextToSize(v, widths[i] - 6)[0] || "", x + 3, y + 9.5); x += widths[i]; });
    y += 13;
  });
  doc.save(`${fileBase}.pdf`);
}
