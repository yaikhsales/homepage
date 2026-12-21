/* YHR → Attendance Hub → Daily report → Attendance Review Center (Gamini 2026-12-21), demo TEST FACTORY CO LTD, fake people.
 * Review missed scans and check attendance approval before payroll.
 *   Missed hours        = missed-scan correction requests (/api/hr-attendance fixes). Approve → the day gets the time,
 *                         so the daily report shows the scan and the worked / paid hours.
 *   Attendance approval = late > 15 min and early exits without a gate pass. Approve = excused → out of the hub's
 *                         possible deduction; reject → stays in it (HR then confirms the month for payroll).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, X, Search, Filter, RotateCcw, ClipboardCheck, AlarmClock, Paperclip, Inbox } from "lucide-react";

const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const dShort = (s) => { const d = new Date(`${s}T00:00:00Z`); return `${String(d.getUTCDate()).padStart(2, "0")} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const hhmm = (h) => { const m = Math.round(Number(h || 0) * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const STATUS_TONE = { pending: "bg-amber-50 text-amber-700 border-amber-200", approved: "bg-emerald-50 text-emerald-700 border-emerald-200", rejected: "bg-rose-50 text-rose-700 border-rose-200" };

const Field = ({ label, children, className = "" }) => (
  <label className={`flex flex-col gap-1 min-w-0 ${className}`}>
    <span className="text-[10px] font-black tracking-wider text-slate-500 uppercase">{label}</span>
    {children}
  </label>
);

export default function AttendanceReview() {
  const today = ppToday();
  const blank = { q: "", from: addDays(today, -13), to: today, dept: "", line: "", period: "", missing: "" };
  const [type, setType] = useState("missed");
  const [status, setStatus] = useState("pending");
  const [form, setForm] = useState(blank);
  const [applied, setApplied] = useState(blank);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    setErr("");
    fetch(`/api/hr-attendance?review=${type}&from=${applied.from}&to=${applied.to}`).then((r) => r.json())
      .then((j) => { if (!j?.ok) throw new Error(j?.error || "Could not load."); setData({ ...j, type }); })
      .catch((e) => setErr(e.message || "Could not load."));
  }, [type, applied.from, applied.to]);
  useEffect(() => { setData(null); load(); }, [load]);

  const depts = data?.departments || [];
  const lines = depts.find((d) => d.name === form.dept)?.lines || [];
  const filtered = useMemo(() => {
    if (!data || data.type !== type) return [];
    const s = applied.q.trim().toLowerCase();
    return data.items.filter((x) => (!applied.dept || x.dept === applied.dept) && (!applied.line || x.line === applied.line)
      && (!applied.period || x.period === applied.period) && (!applied.missing || x.missing === applied.missing)
      && (!s || [x.name, x.name_kh, x.employee_no, x.reason].some((v) => String(v || "").toLowerCase().includes(s))));
  }, [data, type, applied]);
  const counts = useMemo(() => ({ pending: filtered.filter((x) => x.status === "pending").length, approved: filtered.filter((x) => x.status === "approved").length, rejected: filtered.filter((x) => x.status === "rejected").length }), [filtered]);
  const shown = filtered.filter((x) => x.status === status);

  // Optimistic: the row moves to Approved / Rejected at once; the server call runs behind it (rolled back on failure).
  const decide = async (x, decision) => {
    const to = decision === "approve" ? "approved" : "rejected";
    const patch = (st) => setData((d) => d && ({ ...d, items: d.items.map((i) => (i.id === x.id ? { ...i, status: st, by: st === "pending" ? null : "HR (demo)" } : i)), counts: { ...d.counts, [x.type]: { ...d.counts[x.type], pending: d.counts[x.type].pending + (st === "pending" ? 1 : -1), [to]: d.counts[x.type][to] + (st === "pending" ? -1 : 1) } } }));
    patch(to);
    setBusy(x.id);
    let ok = true;
    try {
      if (x.type === "missed") {
        const steps = decision === "approve" && x.raw_status === "pending_supervisor" ? ["approve", "approve"] : [decision];
        for (const a of steps) {
          const r = await fetch("/api/hr-attendance", json("PATCH", { no: x.id, action: a, note: a === "reject" ? "Rejected in the Attendance Review Center — no evidence" : "", by: "HR (demo)" })).then((y) => y.json());
          if (!r.ok) throw new Error(r.error || "Failed");
        }
      } else {
        const r = await fetch("/api/hr-attendance", json("POST", { action: "review", employee_no: x.employee_no, date: x.date, kind: x.kind, decision, by: "HR (demo)" })).then((y) => y.json());
        if (!r.ok) throw new Error(r.error || "Failed");
      }
    } catch (e) { ok = false; patch("pending"); alert(e.message || "Failed"); }
    setBusy("");
    if (ok) load();
  };

  const inp = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300";
  const tc = data?.counts || { missed: {}, approval: {} };
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-2.5 md:p-3 shrink-0 space-y-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0"><ClipboardCheck size={18} /></div>
            <div className="min-w-0 mr-auto">
              <div className="text-sm md:text-base font-black text-slate-800 leading-tight">Attendance Review Center</div>
              <div className="text-[12px] text-slate-500 leading-tight">Review missed scans and check employee attendance approval before payroll</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">Review type</span>
              <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
                {[["missed", "Missed hours", tc.missed?.pending], ["approval", "Attendance approval", tc.approval?.pending]].map(([k, l, n]) => (
                  <button key={k} onClick={() => { setType(k); setStatus("pending"); }} className={`px-3 py-1.5 rounded-md text-xs font-bold ${type === k ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-800"}`}>
                    <span>{l}</span> <span className={`ml-1 px-1.5 rounded-full text-[10px] ${type === k ? "bg-white/20" : "bg-white text-slate-500"}`}>{n ?? "·"}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {[["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"]].map(([k, l]) => (
              <button key={k} onClick={() => setStatus(k)} className={`px-3 py-1 rounded-full border text-[12px] font-bold ${STATUS_TONE[k]} ${status === k ? "ring-2 ring-offset-1 ring-indigo-400" : "opacity-80 hover:opacity-100"}`}>
                <span>{l}</span> <span className="font-black">({data?.type === type ? counts[k] : "·"})</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-3 py-2.5 flex flex-wrap items-end gap-2">
          <Field label="Search" className="w-[200px]">
            <div className="relative"><Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" /><input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && setApplied({ ...form })} placeholder="Employee, ID, reason…" className={`${inp} pl-7`} /></div>
          </Field>
          <Field label="From date" className="w-[132px]"><input type="date" value={form.from} max={today} onChange={(e) => e.target.value && setForm({ ...form, from: e.target.value })} className={inp} /></Field>
          <Field label="To date" className="w-[132px]"><input type="date" value={form.to} max={today} onChange={(e) => e.target.value && setForm({ ...form, to: e.target.value })} className={inp} /></Field>
          <Field label="Department" className="w-[150px]">
            <select value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value, line: "" })} className={inp}><option value="">All Departments</option>{depts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}</select>
          </Field>
          <Field label="Section" className="w-[120px]">
            <select value={form.line} disabled={!lines.length} onChange={(e) => setForm({ ...form, line: e.target.value })} className={`${inp} disabled:opacity-50`}><option value="">All Sections</option>{lines.map((l) => <option key={l} value={l}>{l}</option>)}</select>
          </Field>
          <Field label="Period" className="w-[110px]">
            <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className={inp}><option value="">All</option><option value="morning">Morning</option><option value="evening">Evening</option><option value="ot">OT</option></select>
          </Field>
          <Field label="Missing" className="w-[120px]">
            <select value={form.missing} disabled={type !== "missed"} onChange={(e) => setForm({ ...form, missing: e.target.value })} className={`${inp} disabled:opacity-50`}><option value="">All</option><option value="IN">IN</option><option value="LUNCH OUT">LUNCH OUT</option><option value="LUNCH IN">LUNCH IN</option><option value="OUT">OUT</option></select>
          </Field>
          <button onClick={() => setApplied({ ...form })} className="h-9 flex items-center gap-1.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-black uppercase tracking-wide hover:bg-indigo-700"><Filter size={13} />Filter</button>
          <button onClick={() => { setForm(blank); setApplied(blank); }} className="h-9 flex items-center gap-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50"><RotateCcw size={13} />Clear</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 px-2.5 md:px-3 pb-3 overflow-auto">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-16">Loading review requests… (first time builds the demo set)</div>}
        {data && data.type === type && !shown.length && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 flex flex-col items-center text-slate-400">
            <Inbox size={30} /><div className="mt-2 text-sm font-bold">No {status} requests</div>
          </div>
        )}
        {data && data.type === type && shown.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <table className="w-full min-w-[1100px] border-collapse text-sm">
              <thead><tr className="bg-indigo-600">
                {["Employee", "Date", type === "missed" ? "Missing scan" : "Item", "Hours affected", "Reason given", "Evidence", "Status", status === "pending" ? "Decision" : "Decided by"].map((h, i) => <th key={h} className={`px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white ${i === 0 || i === 4 || i === 5 ? "text-left" : "text-center"}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.id} className="border-t border-slate-100 hover:bg-indigo-50/30">
                    <td className="px-3 py-2">
                      <div className="text-[12px] font-black text-slate-800 uppercase">{x.name}</div>
                      <div className="text-[10px] text-slate-500"><span className="font-mono">{x.employee_no}</span> · {x.line || x.dept}</div>
                    </td>
                    <td className="px-3 text-center text-[12px] text-slate-600 whitespace-nowrap">{dShort(x.date)}</td>
                    <td className="px-3 text-center">
                      {x.type === "missed" ? (
                        <div className="flex flex-col items-center"><span className="px-2 py-0.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-black">{x.missing}</span><span className="text-[10px] text-slate-500 mt-0.5">{x.period === "morning" ? "Morning" : "Evening"} · asks {x.time}</span></div>
                      ) : (
                        <div className="flex flex-col items-center"><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-black ${x.kind === "late" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-orange-200 bg-orange-50 text-orange-700"}`}><AlarmClock size={11} />{x.kind === "late" ? `Late ${x.minutes}m` : `Left early ${x.minutes}m`}</span><span className="text-[10px] text-slate-500 mt-0.5">{x.kind === "late" ? "In" : "Out"} {x.time} · no gate pass{x.kind === "late" ? "" : ""}</span></div>
                      )}
                    </td>
                    <td className="px-3 text-center font-mono text-[13px] font-black text-slate-800">{hhmm(x.hours)}</td>
                    <td className="px-3 text-[12px] text-slate-700">{x.reason || "—"}</td>
                    <td className="px-3 text-[11px] text-slate-500">{x.evidence ? <span className="inline-flex items-center gap-1"><Paperclip size={11} />{x.evidence}</span> : "—"}</td>
                    <td className="px-3 text-center"><span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${STATUS_TONE[x.status]}`}>{x.status}</span></td>
                    <td className="px-3 py-2 text-center">
                      {x.status === "pending" ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button disabled={busy === x.id} onClick={() => decide(x, "approve")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 disabled:opacity-50"><Check size={12} />Approve</button>
                          <button disabled={busy === x.id} onClick={() => decide(x, "reject")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-white text-rose-600 text-[11px] font-bold hover:bg-rose-50 disabled:opacity-50"><X size={12} />Reject</button>
                        </div>
                      ) : <span className="text-[11px] text-slate-500">{x.by || "HR"}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pt-2 text-[11px] text-slate-400">
          {type === "missed" ? "Approve fills the missing scan: the daily report then shows the time and the worked / paid hours." : "Approve = excused: it leaves the possible deduction in the hub. Reject keeps it; HR then confirms the month for payroll."}
        </div>
      </div>
    </div>
  );
}
