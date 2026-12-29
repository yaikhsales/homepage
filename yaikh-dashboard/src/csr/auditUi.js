// Small pieces shared by the audit pages (AuditDocs.js, AuditFlow.js).
import React from "react";
import { X } from "lucide-react";
import { stdName } from "./auditReadiness";

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmt = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${+d} ${MON[+m - 1]} ${y}`; };
export const range = (r) => (r.end_date && r.end_date !== r.date ? `${fmt(r.date)} – ${fmt(r.end_date)}` : fmt(r.date));
export const inputCls = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] font-normal text-slate-900 focus:border-emerald-400 focus:outline-none";
export const Field = ({ label, children }) => <label className="block text-[12px] font-bold text-slate-600"><span>{label}</span><div className="mt-1">{children}</div></label>;
export const Modal = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className={`max-h-[90vh] w-full overflow-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
      <div className="mb-3 flex items-center"><h3 className="mr-auto text-[17px] font-black">{title}</h3><button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
      {children}
    </div>
  </div>
);
/** An audit's name in words the page translator can match piece by piece. */
export const AuditName = ({ r }) => (r.title ? <><span>{r.title}</span></> : <><span>{stdName(r.std)}</span> <span>·</span> <span>{r.type}</span></>);
