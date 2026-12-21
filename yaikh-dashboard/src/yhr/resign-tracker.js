/* YHR → Resign (top tab beside Employee Profile · Contract Management, ?view=resign). Gamini 2026-12-21.
 *
 * Every resignation in one list: self-service requests (/api/hr-resign-requests — My Resignation form)
 * and the Resign list departures (/api/hr-resignations). Per row: contract type badge (same rule as
 * Employee Information), request date, last day, notice given vs required (Cambodian labour law, the
 * My Resignation rule), reason, status tracker Submitted → Leader → HR → Approved / Rejected / Cancelled
 * with who and when, settlement (pending / calculated / paid → Resign Payment), letter view, and HR
 * approve / reject while the request waits for HR. Demo: TEST FACTORY CO LTD, fake people.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Eye, Printer, Search, X } from "lucide-react";
import { contractKind, KIND_LABEL, KIND_TONE } from "./EmployeeMaster";
import { noticeRule } from "./my-resignation";

const COMPANY = "TEST FACTORY CO LTD";
const api = async (url, opts) => { try { const r = await fetch(url, opts); return await r.json(); } catch { return { ok: false }; } };
const fmt = (d) => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
const fmtAt = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const days = (a, b) => (a && b ? Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${String(a).slice(0, 10)}T00:00:00Z`)) / 86400000) : null);

const STAGE = {
  pending_supervisor: ["Waiting leader", "bg-amber-50 text-amber-700 border-amber-200"],
  pending_hr: ["Waiting HR", "bg-blue-50 text-blue-700 border-blue-200"],
  approved: ["Approved", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  rejected: ["Rejected", "bg-rose-50 text-rose-700 border-rose-200"],
  cancelled: ["Cancelled", "bg-slate-50 text-slate-500 border-slate-200"],
  left: ["Left", "bg-slate-100 text-slate-700 border-slate-300"],
};
const PILLS = ["all", "pending_supervisor", "pending_hr", "approved", "rejected", "cancelled", "left"];
const SETTLE = { pending: ["Pending", "text-amber-700 bg-amber-50 border-amber-200"], approved: ["Calculated", "text-blue-700 bg-blue-50 border-blue-200"], calculated: ["Calculated", "text-blue-700 bg-blue-50 border-blue-200"], paid: ["Paid", "text-emerald-700 bg-emerald-50 border-emerald-200"] };

function Tracker({ r }) {
  const chain = r.chain || [];
  const find = (step) => chain.filter((c) => c.step === step).slice(-1)[0];
  const sup = find("supervisor"); const hr = find("hr"); const emp = chain.find((c) => c.step === "employee");
  const cancelled = r.status === "cancelled"; const rejected = r.status === "rejected";
  const steps = r.kind === "left"
    ? [["Recorded", { by: r.by || "HR", at: r.createdAt }, true], ["Left", { by: "", at: null }, true]]
    : [
      ["Submitted", emp, !!emp],
      ["Leader", sup, !!sup && sup.action === "approved"],
      ["HR", hr, !!hr && hr.action === "approved"],
      [cancelled ? "Cancelled" : rejected ? "Rejected" : "Approved", (rejected ? (hr || sup) : cancelled ? chain.slice(-1)[0] : hr), r.status === "approved"],
    ];
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {steps.map(([label, who, done], i) => {
        const bad = (label === "Rejected" || label === "Cancelled") || (who && who.action === "rejected");
        const tone = bad && who ? "bg-rose-600 text-white" : done ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400";
        return (
          <React.Fragment key={label + i}>
            {i > 0 && <span className="text-slate-300 text-[10px]">→</span>}
            <span title={who ? `${who.role || ""} ${who.by || ""} ${fmtAt(who.at)}${who.note ? ` — ${who.note}` : ""}` : ""} className={`text-[10px] font-bold rounded px-1.5 py-0.5 whitespace-nowrap ${tone}`}>
              {label}{done && !bad ? " ✓" : ""}
            </span>
          </React.Fragment>
        );
      })}
      {(() => { const last = [...chain].reverse().find((c) => c.step !== "employee"); return last ? <div className="w-full text-[10px] text-slate-400">{last.by} · {fmtAt(last.at)}</div> : null; })()}
    </div>
  );
}

function Letter({ r, reasonLabel, onClose }) {
  const ref = useRef(null);
  const print = () => {
    const w = window.open("", "_blank", "width=900,height=1100");
    if (!w) return window.print();
    const css = Array.from(document.querySelectorAll("style, link[rel=stylesheet]")).map((n) => n.outerHTML).join("");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Resign request ${r.no}</title>${css}<style>@page{size:A4;margin:14mm}body{background:#fff}</style></head><body>${ref.current.outerHTML}</body></html>`);
    w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 600);
  };
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60" onClick={onClose} />
      <div className="relative w-[min(820px,100%)] max-h-[92vh] overflow-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2">
          <span className="font-bold text-slate-800">Resign request letter · {r.no}</span>
          <button onClick={print} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700"><Printer size={14} /> Print / PDF</button>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
        </div>
        <div ref={ref} className="p-10 text-[14px] leading-7 text-slate-800">
          <div className="text-center font-extrabold text-lg">លិខិតសុំលាលែងពីការងារ · RESIGNATION REQUEST · 辞职申请</div>
          <div className="text-center text-slate-500 text-[13px] mb-6">{COMPANY}</div>
          <p>To: HR Department, {COMPANY}</p>
          <p>Date of notice: <b>{fmt(r.notice_date || r.createdAt)}</b></p>
          <p className="mt-4">I, <b>{r.name_en}</b> ({r.name_kh}), employee no. <b>{r.employee_no}</b>, {r.position || "staff"} in {r.department}{r.line ? ` · ${r.line}` : ""}, joined on {fmt(r.join_date)}, would like to resign from my position.</p>
          <p>My last working day will be <b>{fmt(r.last_day)}</b> ({r.notice_given_days ?? "—"} days' notice; required {r.required ?? "—"} days).</p>
          <p>Reason: <b>{reasonLabel(r.reason)}</b>{r.note ? ` — ${r.note}` : ""}</p>
          {r.handover && <p>Handover: {r.handover}</p>}
          <p className="mt-4">I will hand over my work, tools and ID card before my last day, and ask the company to settle my final pay according to the Labour Law.</p>
          <div className="grid grid-cols-3 gap-6 mt-12 text-center text-[12px]">
            <div><div className="h-12 border-b border-slate-400" /><div className="mt-1">Employee · {r.name_en}</div></div>
            <div><div className="h-12 border-b border-slate-400 flex items-end justify-center text-emerald-700 font-bold">{(r.chain || []).some((c) => c.step === "supervisor" && c.action === "approved") ? "✓ approved" : ""}</div><div className="mt-1">Leader / head</div></div>
            <div><div className="h-12 border-b border-slate-400 flex items-end justify-center text-emerald-700 font-bold">{r.status === "approved" ? "✓ approved" : ""}</div><div className="mt-1">HR</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResignTracker({ areaSwitch }) {
  const navigate = useNavigate();
  const [reqs, setReqs] = useState([]);
  const [left, setLeft] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [wf, setWf] = useState(new Map());
  const [today, setToday] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [pill, setPill] = useState("all");
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get("emp") || "");
  const [letter, setLetter] = useState(null);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const [a, b, w] = await Promise.all([api("/api/hr-resign-requests"), api("/api/hr-resignations"), api("/api/workforce-master")]);
    setReqs(a.items || []); setLeft(b.items || []); setReasons(b.reasons || []);
    if (a.today || b.today) setToday(a.today || b.today);
    setWf(new Map((w.items || []).map((p) => [p.no, p])));
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const reasonLabel = useCallback((k) => (reasons.find((x) => x.key === k) || {}).en || k || "—", [reasons]);
  const rows = useMemo(() => {
    const rsByEmp = new Map(left.map((x) => [x.employee_no, x]));
    const fromReq = reqs.map((r) => ({ ...r, kind: "request", stage: r.status === "approved" && r.last_day < today ? "left" : r.status, rs: r.resign_no ? rsByEmp.get(r.employee_no) : null }));
    const reqNos = new Set(reqs.map((r) => r.resign_no).filter(Boolean));
    const fromLeft = left.filter((x) => !reqNos.has(x.no)).map((x) => ({ ...x, kind: "left", stage: "left", status: "left", rs: x, notice_date: null }));
    return [...fromReq, ...fromLeft].map((r) => {
      const p = wf.get(r.employee_no) || { no: r.employee_no, section: r.department, hire_date: r.join_date, contract_type: "fixed", position: r.position };
      const ck = contractKind(p);
      const tenure = r.tenure_days ?? days(r.join_date, r.last_day) ?? 0;
      const required = noticeRule(ck, tenure).days;
      const given = r.kind === "left" ? (r.notice_given ? required : 0) : days(r.notice_date, r.last_day);
      const settle = r.rs ? (r.rs.final_pay || {}).status || "pending" : r.status === "approved" ? "pending" : null;
      return { ...r, position: r.position || p.position || "", ck, required, notice_given_days: given, short: given != null && given < required, settle };
    }).sort((a, b) => String(b.notice_date || b.last_day).localeCompare(String(a.notice_date || a.last_day)));
  }, [reqs, left, wf, today]);
  const counts = useMemo(() => { const m = { all: rows.length }; rows.forEach((r) => (m[r.stage] = (m[r.stage] || 0) + 1)); return m; }, [rows]);
  const s = q.trim().toLowerCase();
  const shown = rows.filter((r) => (pill === "all" || r.stage === pill) && (!s || [r.name_en, r.name_kh, r.employee_no, r.department, r.line].some((x) => String(x || "").toLowerCase().includes(s))));

  const act = async (r, action) => {
    let note = "";
    if (action === "reject") { note = window.prompt(`Reason for rejecting ${r.name_en}'s resignation:`) || ""; if (!note) return; }
    setBusy(r.no);
    const res = await api("/api/hr-resign-requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: r.no, action, by: "HR officer", note }) });
    setBusy("");
    if (!res.ok) { window.alert(res.error || "Could not save."); return; }
    setToast(action === "approve" ? `${r.name_en}: approved by HR — leaves ${fmt(r.last_day)}` : `${r.name_en}: rejected`);
    setTimeout(() => setToast(""), 2600);
    load();
  };

  return (
    <div className="bg-slate-50" style={{ minHeight: "calc(100vh - 56px)" }}>
      <div className="bg-white border-b border-slate-200 px-5 max-md:px-3 py-2 flex items-center max-md:flex-wrap gap-3 gap-y-1">{areaSwitch}<span className="text-[13px] text-slate-500">Resignations — requests, approvals, notice and final pay — {COMPANY}</span></div>
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PILLS.map((k) => {
            const [label, tone] = k === "all" ? ["All", ""] : STAGE[k];
            const on = pill === k;
            return (
              <button key={k} onClick={() => setPill(k)} className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${k === "all" ? (on ? "bg-slate-800 border-slate-800 text-white" : "border-slate-300 text-slate-600") : `${tone} ${on ? "ring-2 ring-blue-400" : ""}`}`}>
                {label} {counts[k] || 0}
              </button>
            );
          })}
          <div className="relative ml-auto"><Search size={15} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / EMP no…" className="h-9 w-60 rounded-lg border border-slate-300 pl-8 pr-2 text-sm" /></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-[13px] min-w-[1200px]">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>{["Employee", "Department / line", "Contract", "Request date", "Last day", "Notice", "Reason", "Status", "Settlement", ""].map((h, i) => <th key={i} className="text-left px-3 py-2.5 whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={10} className="px-4 py-10 text-center text-slate-400">Loading resignations…</td></tr>}
              {!loading && !shown.length && <tr><td colSpan={10} className="px-4 py-10 text-center text-slate-400">No resignations here.</td></tr>}
              {shown.map((r) => (
                <tr key={r.no} className="border-t border-slate-100 align-top hover:bg-blue-50/30">
                  <td className="px-3 py-2.5"><div className="font-bold text-slate-900 whitespace-nowrap">{r.name_en}</div><div className="text-[11px] text-slate-400">{r.name_kh}</div><div className="font-mono text-[11px] text-slate-500">{r.employee_no} · {r.no}</div></td>
                  <td className="px-3 py-2.5"><div className="font-semibold text-slate-700">{r.department}{r.line ? ` · ${r.line}` : ""}</div><div className="text-[11px] text-slate-400">{r.position || "—"}</div></td>
                  <td className="px-3 py-2.5"><span className={`text-[10px] font-extrabold rounded border px-1.5 py-0.5 ${KIND_TONE[r.ck] || ""}`}>{KIND_LABEL[r.ck] || r.ck}</span></td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{r.kind === "left" ? <span className="text-slate-400">—</span> : fmt(r.notice_date || r.createdAt)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap font-semibold">{fmt(r.last_day)}{r.kind === "request" && r.status === "approved" && r.last_day > today && <div className="text-[10px] font-bold text-slate-400">LEAVES IN {days(today, r.last_day)}D</div>}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {r.kind === "left"
                      ? <span className={`text-[11px] font-bold ${r.notice_given ? "text-emerald-700" : "text-rose-600"}`}>{r.notice_given ? "Notice given" : "⚠ No notice"}</span>
                      : <span className={`text-[11px] font-bold ${r.short ? "text-rose-600" : "text-emerald-700"}`}>{r.short ? "⚠ " : ""}{r.notice_given_days} / {r.required} days</span>}
                  </td>
                  <td className="px-3 py-2.5">{r.confidential ? <span className="text-[11px] font-bold text-slate-500">🔒 Confidential</span> : reasonLabel(r.reason)}</td>
                  <td className="px-3 py-2.5 min-w-[260px]"><span className={`inline-block mb-1 text-[10px] font-bold rounded border px-1.5 py-0.5 ${STAGE[r.stage][1]}`}>{STAGE[r.stage][0]}</span><Tracker r={r} /></td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {r.settle ? <button onClick={() => navigate("/dashboard/resign-payment")} className={`text-[11px] font-bold rounded border px-1.5 py-0.5 hover:underline ${(SETTLE[r.settle] || SETTLE.pending)[1]}`}>{(SETTLE[r.settle] || SETTLE.pending)[0]} ›</button> : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-right">
                    {r.kind === "request" && <button onClick={() => setLetter(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[12px] font-semibold text-slate-700 hover:border-blue-300 mr-1"><Eye size={13} /> Letter</button>}
                    {r.status === "pending_hr" && <>
                      <button disabled={busy === r.no} onClick={() => act(r, "approve")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2 py-1 text-[12px] font-bold mr-1 disabled:opacity-50"><Check size={13} /> Approve</button>
                      <button disabled={busy === r.no} onClick={() => act(r, "reject")} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-2 py-1 text-[12px] font-bold disabled:opacity-50"><X size={13} /> Reject</button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-[11px] text-slate-500">Notice required follows the Labour Law by contract type and service (as in My Resignation). Approved by HR → the person leaves on the last day: contract becomes Left and they move to Former Staff.</div>
      </div>
      {letter && <Letter r={letter} reasonLabel={reasonLabel} onClose={() => setLetter(null)} />}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[160] rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold shadow-xl">{toast}</div>}
    </div>
  );
}
