/* Sales module — shared pieces (data hook, page shell, chips, money). API /api/sales (fake TEST FACTORY CO LTD data). */
import React, { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export const COMPANY = "TEST FACTORY CO LTD";
export const inputCls = "border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200";

// ---- data: one fetch for the whole module, cached between pages
let cache = null;
let inflight = null;
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(cache));
function fetchAll() {
  inflight = inflight || fetch("/api/sales").then((r) => r.json()).then((d) => {
    inflight = null;
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    cache = d; emit(); return d;
  }).catch((e) => { inflight = null; throw e; });
  return inflight;
}
export function useSales() {
  const [data, setData] = useState(cache);
  const [err, setErr] = useState("");
  useEffect(() => {
    listeners.add(setData);
    if (!cache) fetchAll().catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load Sales."));
    return () => listeners.delete(setData);
  }, []);
  const reload = useCallback(() => { setErr(""); return fetchAll().catch((e) => setErr(e?.message || "Could not load Sales.")); }, []);
  const send = useCallback(async (method, body) => {
    const r = await fetch("/api/sales", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!d?.ok) throw new Error(d?.error || "Could not save.");
    const kind = body.kind;
    if (cache && d.item) {
      const list = cache[kind] || [];
      const i = list.findIndex((x) => x.no === d.item.no);
      cache = { ...cache, [kind]: i >= 0 ? list.map((x, k) => (k === i ? d.item : x)) : [d.item, ...list] };
      emit();
    }
    return d.item;
  }, []);
  const create = useCallback((kind, item) => send("POST", { kind, item }), [send]);
  const patch = useCallback((kind, no, set, extra = {}) => send("PATCH", { kind, no, set, ...extra }), [send]);
  return { data, err, reload, create, patch };
}

// ---- formatting
export const money = (n, d = 2) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
export const money0 = (n) => money(n, 0);
export const kmoney = (n) => { const v = Number(n || 0); return Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `$${(v / 1e3).toFixed(1)}k` : money0(v); };
export const dLabel = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
export function csvDownload(name, rows) {
  const esc = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---- lookups
export const clientOf = (data, code) => (data?.clients || []).find((c) => c.code === code);
export const clientName = (data, code) => clientOf(data, code)?.name || code || "—";
export const mains = (data) => (data?.clients || []).filter((c) => c.kind === "main");
export const groupsOf = (data, code) => (data?.clients || []).filter((c) => c.kind === "group" && c.parent === code);

// ---- chips
const TONE = {
  slate: "bg-slate-100 text-slate-600 border-slate-200", blue: "bg-blue-50 text-blue-700 border-blue-200", indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200", amber: "bg-amber-50 text-amber-700 border-amber-200", emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200", sky: "bg-sky-50 text-sky-700 border-sky-200", teal: "bg-teal-50 text-teal-700 border-teal-200",
};
export const STATUS_TONE = {
  new: "blue", reviewing: "amber", approved: "emerald", rejected: "rose", closed: "slate",
  scheduled: "blue", completed: "emerald", rescheduled: "amber", cancelled: "rose",
  pending: "amber", overdue: "rose", done: "emerald", skipped: "slate",
  lead: "slate", quotation: "blue", sampling: "violet", negotiation: "amber", won: "emerald", lost: "rose",
  issued: "blue", partial: "amber", paid: "emerald", draft: "slate", signed: "emerald", active: "emerald", income: "emerald", expense: "rose", both: "violet",
  high: "rose", medium: "amber", low: "slate",
  // Sales Force + Contracting
  unpaid: "amber", sent: "blue", expiring: "amber", expired: "rose", renewed: "violet", requested: "slate", open: "amber", complete: "emerald",
  "renewal due": "amber", none: "slate", direct: "blue", intermediary: "violet", custom: "amber", test: "amber",
};
export function Chip({ s, tone, children }) {
  return <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${TONE[tone || STATUS_TONE[s] || "slate"]}`}>{children || String(s || "").replace("_", " ")}</span>;
}
export const STAGES = [
  // same 5 steps as Sales Force (keys kept: lead=contact · quotation=presentation · sampling=demo · negotiation=test · won=billing)
  ["lead", "First contact", "ទំនាក់ទំនងដំបូង"], ["quotation", "Presentation", "បទបង្ហាញលើកដំបូង"], ["sampling", "Demo", "សាកល្បងផ្ទាល់"],
  ["negotiation", "Test domain", "ដែនសាកល្បង"], ["won", "Paying", "វិក្កយបត្រ និងការបង់ប្រាក់"], ["lost", "Lost", "បាត់បង់"],
];

// ---- page shell (one top bar on the site: no back arrow or logo here)
export function Shell({ title, km, sub, tabs, tab, onTab, right, children, err, onRetry, loading }) {
  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-4 lg:px-6 py-2.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-white shrink-0 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-800 tracking-tight">{title} {km && <span className="text-slate-400 font-bold text-sm">{km}</span>}</h2>
          <div className="text-xs text-slate-400 truncate">{sub || COMPANY}</div>
        </div>
        {right && <div className="flex items-center gap-2 flex-wrap">{right}</div>}
      </div>
      {tabs && (
        <div className="px-4 lg:px-6 py-1.5 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-1">
          {tabs.map(([k, l, n]) => (
            <button key={k} onClick={() => onTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {l}{n != null && <span className={`text-[10px] px-1.5 rounded-full ${tab === k ? "bg-white/25" : "bg-slate-100 text-slate-500"}`}>{n}</span>}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}{onRetry && <button onClick={onRetry} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button>}</div>}
        {loading && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {!loading && children}
      </div>
    </div>
  );
}

export function Kpi({ icon: Icon, label, value, sub, c = "text-slate-800", small }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3 min-w-0">
      {Icon && <Icon size={22} className={`${c} shrink-0`} />}
      <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400 truncate">{label}</div><div className={`${small ? "text-sm" : "text-xl"} font-black truncate ${c}`}>{value}</div>{sub && <div className="text-[10px] text-slate-400 truncate">{sub}</div>}</div>
    </div>
  );
}

export function Card({ title, sub, right, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      {(title || right) && <div className="flex items-center justify-between gap-2 mb-2"><div className="flex items-baseline gap-2 min-w-0"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600 truncate">{title}</h3>{sub && <span className="text-[10px] text-slate-400 truncate">{sub}</span>}</div>{right}</div>}
      {children}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-[300] bg-slate-900/40 flex items-center justify-center p-4" role="dialog" onClick={onClose}
      style={typeof document !== "undefined" && document.body.classList.contains("yai-pa-open") ? { paddingRight: 500 } : undefined}>
      <div className={`bg-white rounded-2xl shadow-xl w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[88vh] flex flex-col`} onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between"><h3 className="font-black text-slate-800">{title}</h3><button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
        <div className="p-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// A small form inside a modal: fields [{k, label, type, options, required}]
export function FormModal({ title, fields, initial = {}, onClose, onSave, saveLabel = "Save" }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const save = async () => {
    const miss = fields.find((f) => f.required && !String(v[f.k] ?? "").trim());
    if (miss) { setMsg(`${miss.label} is needed.`); return; }
    setBusy(true); setMsg("");
    try { await onSave(v); onClose(); } catch (e) { setMsg(e?.message || "Could not save."); } finally { setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5">
        {fields.map((f) => (
          <label key={f.k} className={`text-xs font-bold text-slate-500 ${f.wide ? "col-span-2" : ""}`}>{f.label}{f.required && " *"}
            {f.options ? (
              <select value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className={`${inputCls} w-full mt-1`}>
                <option value="">—</option>{f.options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
              </select>
            ) : (
              <input type={f.type || "text"} value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: f.type === "number" ? e.target.value : e.target.value })} className={`${inputCls} w-full mt-1`} />
            )}
          </label>
        ))}
      </div>
      {msg && <div className="mt-3 text-sm text-rose-600">{msg}</div>}
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button onClick={save} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50">{busy ? "Saving…" : saveLabel}</button>
      </div>
    </Modal>
  );
}

// Status counter cards that double as a filter
export function StatusCards({ items, value, onPick }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([k, label, n]) => (
        <button key={k} onClick={() => onPick(value === k ? "all" : k)} className={`rounded-xl border px-3 py-2 text-left bg-white ${value === k ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200 hover:border-slate-300"}`}>
          <div className="text-[10px] font-bold uppercase text-slate-400">{label}</div>
          <div className="text-xl font-black text-slate-800">{n}</div>
        </button>
      ))}
    </div>
  );
}

export const Th = ({ children, right, className = "" }) => <th className={`px-2.5 py-2 text-[10px] font-black uppercase tracking-wide text-slate-400 ${right ? "text-right" : "text-left"} ${className}`}>{children}</th>;
export const Td = ({ children, right, className = "" }) => <td className={`px-2.5 py-2 text-xs ${right ? "text-right tabular-nums" : ""} ${className}`}>{children}</td>;
export function Table({ head, children, empty }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead className="bg-slate-50 border-b border-slate-100"><tr>{head}</tr></thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
      {empty && <div className="text-center text-xs text-slate-400 py-6">{empty}</div>}
    </div>
  );
}
export function Search({ value, onChange, placeholder }) {
  return <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} w-64 max-w-full`} />;
}
export const match = (q, ...xs) => !q || xs.join(" ").toLowerCase().includes(q.toLowerCase());

// ?tab= (and other query keys) on the group pages: [tab, setTab, params]
export function useTab(def) {
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const tab = params.get("tab") || def;
  const setTab = (k) => navigate(`${pathname}?tab=${k}`, { replace: true });
  return [tab, setTab, params];
}
