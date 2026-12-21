/* Settings › Resign → "Resignation requests" (Gamini 2026-12-21): what staff sent from My Resignation (self-service).
 * Supervisor approves → HR approves → the person goes on the Resign list (scheduled for the last working day).
 * API: /api/hr-resign-requests. Demo: anyone can act as supervisor or HR. */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, X, Paperclip } from "lucide-react";

const API = "/api/hr-resign-requests";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtD = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : "—");
const TONE = { pending_supervisor: "bg-amber-50 text-amber-700 border-amber-200", pending_hr: "bg-blue-50 text-blue-700 border-blue-200", approved: "bg-emerald-50 text-emerald-700 border-emerald-200", rejected: "bg-rose-50 text-rose-700 border-rose-200", cancelled: "bg-slate-50 text-slate-500 border-slate-200" };
const LABEL = { pending_supervisor: "Waiting supervisor", pending_hr: "Waiting HR", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled" };

export function useResignRequests() {
  const [items, setItems] = useState(null);
  const load = useCallback(() => fetch(API).then((r) => r.json()).then((j) => setItems(j.items || [])).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  return { items, load };
}

export default function ResignRequests({ items, load, reasonLabel, onApproved }) {
  const [show, setShow] = useState("pending");
  const list = useMemo(() => (items || []).filter((i) => (show === "pending" ? String(i.status).startsWith("pending") : !String(i.status).startsWith("pending"))), [items, show]);
  const act = async (it, action) => {
    let note = "";
    if (action === "reject") { note = window.prompt(`Reason for rejecting ${it.name_en}'s resignation:`, "") || ""; if (!note.trim()) return; }
    const by = it.status === "pending_supervisor" ? it.supervisor?.name || "Supervisor" : "HR officer";
    const r = await fetch(API, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: it.no, action, note, by }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); return; }
    await load();
    if (r.item?.status === "approved") onApproved?.();
  };
  const n = (items || []).filter((i) => String(i.status).startsWith("pending")).length;
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-wrap items-center gap-2">
        {[["pending", `Pending (${n})`], ["done", `Decided (${(items || []).length - n})`]].map(([k, l]) => (
          <button key={k} onClick={() => setShow(k)} className={`px-3 py-1.5 rounded-full text-sm font-bold border ${show === k ? "bg-indigo-600 text-white border-transparent" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
        ))}
        <span className="text-xs text-slate-400 ml-2">Sent by staff from YHR → Resign (My Resignation). Supervisor → HR; HR approval puts the person on the Resign list for their last working day.</span>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead><tr className="bg-indigo-600 text-white text-[11px] uppercase tracking-wider">
            <th className="px-3 py-2 text-left">Request</th><th className="px-3 py-2 text-left">Employee</th><th className="px-3 py-2 text-left">Reason</th>
            <th className="px-3 py-2 text-left">Notice → last day</th><th className="px-3 py-2 text-left">Handover</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-right">Action</th>
          </tr></thead>
          <tbody>
            {items === null && <tr><td colSpan={7} className="text-center text-slate-400 py-8">Loading…</td></tr>}
            {list.map((it) => (
              <tr key={it.no} className="border-t border-slate-100 align-top">
                <td className="px-3 py-2 font-mono text-xs">{it.no}<div className="text-slate-400">{fmtD(String(it.createdAt || "").slice(0, 10))}</div></td>
                <td className="px-3 py-2"><div className="font-bold">{it.name_en}</div><div className="text-[11px] text-slate-400">{it.employee_no} · {[it.department, it.line, it.position].filter(Boolean).join(" · ")}</div></td>
                <td className="px-3 py-2 text-xs">{reasonLabel ? reasonLabel(it.reason) : it.reason}{it.note ? <div className="text-slate-400">{it.note}</div> : null}{it.letter && <div className="text-slate-400 flex items-center gap-1"><Paperclip size={11} />{it.letter.name}</div>}</td>
                <td className="px-3 py-2 text-xs whitespace-nowrap">{fmtD(it.notice_date)} → <b>{fmtD(it.last_day)}</b><div className="text-slate-400">{it.notice_days} days' notice</div></td>
                <td className="px-3 py-2 text-xs max-w-[220px]">{it.handover || "—"}</td>
                <td className="px-3 py-2"><span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${TONE[it.status]}`}>{LABEL[it.status]}</span>{it.resign_no && <div className="text-[11px] text-emerald-700 mt-0.5">{it.resign_no}</div>}{it.status === "pending_supervisor" && <div className="text-[11px] text-slate-400 mt-0.5">{it.supervisor?.name}</div>}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">{String(it.status).startsWith("pending") ? (<>
                  <button onClick={() => act(it, "approve")} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 text-white text-xs font-bold mr-1"><Check size={12} />{it.status === "pending_supervisor" ? "Supervisor approve" : "HR approve"}</button>
                  <button onClick={() => act(it, "reject")} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-600 text-white text-xs font-bold"><X size={12} />Reject</button>
                </>) : <span className="text-[11px] text-slate-400">{it.chain?.at(-1)?.by}</span>}</td>
              </tr>
            ))}
            {items !== null && !list.length && <tr><td colSpan={7} className="text-center text-slate-400 py-8">{show === "pending" ? "No resignation requests waiting." : "No decided requests yet."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
