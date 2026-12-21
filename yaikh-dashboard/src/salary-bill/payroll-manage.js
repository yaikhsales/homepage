/* Salary Bill → Payroll Management (Gamini 2026-12-21) — demo TEST FACTORY CO LTD, fake people.
 * Landing page of the Payroll tile: Generation Controls (month · period · NSSF KHR rate · scope · bypass attendance
 * approval) + Recent Activity Feed (batches by month, workflow circles Prepared → HR checked → GM approved → Paid,
 * Review / Delete). Generate = the same lines as the department view (payroll-lines.js buildLines) → a batch doc in
 * /api/payroll-runs (action generate). Review opens the department view (payroll.js) for that batch: ?batch=ym.group.period[.dept]
 * Attendance gate: pending missed-scan requests (Attendance Review) block generation unless "Bypass" is ticked;
 * bypassed staff are flagged on the batch.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Banknote, CalendarDays, ChevronDown, ChevronUp, ShieldCheck, AlertTriangle, Trash2, Eye, X, Upload, CheckCircle2, Loader2, History,
} from "lucide-react";
import { API_RUNS, COMPANY, loadMonth, buildLines, totalsOf, ymLabel, money, atLabel, SIGNERS } from "./payroll-lines";

const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ppMonth = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
const lastDay = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
export const PERIOD_NAME = { p1: "Advance Payment (25th)", p2: "Final Settlement (10th)", m: "Monthly Salary (10th)" };
export const STEPS = [["prepared", "Prepared"], ["hr", "HR checked"], ["gm", "GM approved"], ["paid", "Paid"]];
export const batchParam = (r) => [r.ym, r.group, r.period, r.dept].filter(Boolean).map(encodeURIComponent).join(".");

export function StepDots({ steps, big }) {
  const sz = big ? "w-5 h-5" : "w-3.5 h-3.5";
  return (
    <div className="flex items-center gap-1.5">
      {STEPS.map(([k, label], i) => (
        <React.Fragment key={k}>
          {i > 0 && big && <span className={`h-0.5 w-6 rounded ${steps?.[k] ? "bg-emerald-400" : "bg-slate-200"}`} />}
          <span title={`${label}${steps?.[k] ? " ✓" : ""}`} className={`${sz} rounded-full border-2 flex items-center justify-center ${steps?.[k] ? (k === "paid" ? "bg-emerald-500 border-emerald-500" : "bg-indigo-500 border-indigo-500") : "border-slate-300 bg-white"}`}>
            {steps?.[k] && big && <CheckCircle2 size={12} className="text-white" />}
          </span>
          {big && <span className={`text-[11px] font-bold ${steps?.[k] ? "text-slate-700" : "text-slate-400"}`}>{label}</span>}
        </React.Fragment>
      ))}
    </div>
  );
}

export default function PayrollManage({ onBack }) {
  const navigate = useNavigate();
  const [feed, setFeed] = useState(null);
  const [err, setErr] = useState("");
  const [depts, setDepts] = useState([]);
  const [ym, setYm] = useState(ppMonth());
  const [period, setPeriod] = useState("p2");
  const [rate, setRate] = useState(4100);
  const [scope, setScope] = useState("");
  const [bypass, setBypass] = useState(false);
  const [busy, setBusy] = useState("");
  const [gate, setGate] = useState(null);       // { pending, people, ym } when blocked
  const [toast, setToast] = useState(null);
  const [open, setOpen] = useState({});
  const [full, setFull] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showHub, setShowHub] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [fresh, setFresh] = useState("");
  const signer = SIGNERS[0].name;

  const load = useCallback(() => fetch(`${API_RUNS}?feed=1`).then((r) => r.json()).then((d) => {
    if (!d.ok) throw new Error(d.error || "feed");
    setFeed(d);
    setOpen((o) => (Object.keys(o).length ? o : { [d.months?.[0]?.ym]: true }));
    return d;
  }).catch((e) => setErr(`Could not load payroll — ${e.message}`)), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (feed?.settings?.rate) setRate((r) => (r === 4100 ? feed.settings.rate : r)); }, [feed]);
  useEffect(() => {
    fetch("/api/hr-departments").then((r) => r.json()).then((d) => setDepts(((d?.ok && d.items) || []).map((x) => ({ name: x.name, group: x.group === "direct" ? "direct" : "indirect" })))).catch(() => {});
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 15000); return () => clearTimeout(t); }, [toast]);
  // warm the month's inputs (staff, pay profiles, attendance …; memoised 90 s) so Generate takes ~1 s
  useEffect(() => { if (/^\d{4}-\d{2}$/.test(ym)) loadMonth(ym).catch(() => {}); }, [ym]);

  const settings = feed?.settings;
  const scopeOpts = useMemo(() => [
    ["all", `All staff · ${COMPANY}`], ["direct", "Direct (production workers)"], ["indirect", "Indirect (office staff)"],
    ...depts.map((d) => [`dept:${d.name}`, `Department · ${d.name}`]),
  ], [depts]);

  /** scope → [{ group, period, dept }] payments to generate (Indirect is paid once, on the 10th — no advance). */
  const plan = useMemo(() => {
    if (!settings || !scope) return { jobs: [], skipped: [] };
    const dep = scope.startsWith("dept:") ? scope.slice(5) : "";
    const groups = scope === "all" ? ["direct", "indirect"] : dep ? [depts.find((d) => d.name === dep)?.group || "direct"] : [scope];
    const jobs = [], skipped = [];
    groups.forEach((g) => {
      if (settings.schedule[g] === "twice") jobs.push({ group: g, period, dept: dep });
      else if (period === "p2") jobs.push({ group: g, period: "m", dept: dep });
      else skipped.push(g);
    });
    return { jobs, skipped };
  }, [settings, scope, period, depts]);

  const pendingScans = async () => {
    const d = await Promise.race([
      fetch("/api/hr-attendance?inbox=all").then((r) => r.json()),
      new Promise((res) => setTimeout(() => res(null), 6000)),
    ]).catch(() => null);
    if (!d?.ok) return null;
    const from = `${ym}-01`, to = `${ym}-${String(lastDay(ym)).padStart(2, "0")}`;
    return (d.items || []).filter((x) => x.date >= from && x.date <= to);
  };

  const generate = async () => {
    if (!plan.jobs.length) return;
    setBusy("gen"); setErr(""); setGate(null);
    try {
      const pend = await pendingScans();
      const pendNos = new Set((pend || []).map((x) => x.employee_no));
      if (pend && pend.length && !bypass) {
        setGate({ pending: pend.length, people: pendNos.size, ym });
        return;
      }
      const ctx = await loadMonth(ym);
      const s = { ...settings, rate: Number(rate) || settings.rate };
      const made = [];
      for (const j of plan.jobs) {
        let lines = buildLines(ctx, j.group, j.period, s);
        if (j.dept) lines = lines.filter((l) => l.dept_name === j.dept);
        if (!lines.length) continue;
        const totals = totalsOf(lines);
        const ds = [...new Set(lines.map((l) => l.dept_name))];
        const flagged = lines.filter((l) => pendNos.has(l.employee_no)).map((l) => l.employee_no);
        const d = await fetch(API_RUNS, json({ action: "generate", ym, group: j.group, period: j.period, dept: j.dept, scope, rate: s.rate, totals, depts: ds, flagged, bypass, by: signer })).then((r) => r.json());
        if (!d.ok) throw new Error(d.error || "Could not generate");
        made.push({ ...j, ym, identity: d.identity, people: totals.people, net: totals.net, flagged: flagged.length, regenerated: d.regenerated });
      }
      if (!made.length) throw new Error("Nobody in that scope for this month.");
      await load();
      setOpen((o) => ({ ...o, [ym]: true }));
      setFresh(made.map((m) => `${m.ym}|${m.group}|${m.period}|${m.dept || ""}`).join(","));
      setToast(made);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };

  const del = async (r) => {
    setBusy(`del:${r.id}`);
    const d = await fetch(API_RUNS, json({ action: "delete_batch", ym: r.ym, group: r.group, period: r.period, dept: r.dept, by: signer })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network problem" }));
    setBusy(""); setConfirmDel(null);
    if (!d.ok) setErr(d.error || "Could not delete"); else load();
  };
  const importHist = async () => {
    setBusy("imp");
    const d = await fetch(API_RUNS, json({ action: "import_history" })).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy("");
    setShowImport(d.ok ? { done: true, added: d.added } : { error: true });
    load();
  };
  const review = (r) => navigate(`/dashboard/payroll?batch=${batchParam(r)}`);

  const months = feed?.months || [];
  const shownMonths = full ? months : months.slice(0, 12);
  const waiting = months.flatMap((m) => m.rows).filter((r) => !r.steps.gm || (r.steps.gm && !r.steps.paid));
  const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300";
  const lbl = "block text-[11px] font-bold text-slate-500 mb-1";

  return (
    <div className="fixed inset-0 z-[50] flex flex-col bg-[#0b1530] font-sans text-slate-900 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-3 md:px-6 py-4 space-y-4">
        {/* header */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow"><Banknote size={22} /></div>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-black text-white leading-tight">Payroll Management</h1>
            <div className="text-xs text-indigo-200">Generate and manage monthly salary records for your workforce · {COMPANY}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setShowImport(true)} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow hover:bg-slate-50"><Upload size={15} className="text-emerald-600" /> Import Historical</button>
            <button onClick={() => setShowHub(true)} className="relative flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow hover:bg-slate-50"><ShieldCheck size={15} className="text-indigo-600" /> Approval Hub
              {waiting.length > 0 && <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[10px] text-white">{waiting.length}</span>}
            </button>
          </div>
        </div>

        {/* generation controls */}
        <div className="rounded-2xl bg-white shadow-sm border border-white/10">
          <div className="border-b border-slate-100 px-5 py-3 text-sm font-black text-slate-800">Generation Controls</div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <label><span className={lbl}>Payroll Month</span><input type="month" value={ym} onChange={(e) => setYm(e.target.value)} className={inputCls} /></label>
              <label><span className={lbl}>Period</span>
                <select value={period} onChange={(e) => setPeriod(e.target.value)} className={inputCls}>
                  <option value="p1">{PERIOD_NAME.p1}</option><option value="p2">{PERIOD_NAME.p2}</option>
                </select>
              </label>
              <label><span className={lbl}>NSSF Exchange Rate</span>
                <div className="relative"><input type="number" value={rate} onChange={(e) => setRate(e.target.value)} className={`${inputCls} pr-20`} /><span className="absolute right-3 top-2.5 text-[11px] font-bold text-slate-400">KHR/USD</span></div>
              </label>
              <label><span className={lbl}>Payroll Scope</span>
                <select value={scope} onChange={(e) => setScope(e.target.value)} className={inputCls}>
                  <option value="">Select payroll scope</option>
                  {scopeOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs text-slate-500">
                {scope && plan.jobs.length > 0 && <>Will prepare: {plan.jobs.map((j) => <b key={j.group + j.period} className="mr-2 text-slate-700">{j.dept || (j.group === "direct" ? "Direct" : "Indirect")} · {PERIOD_NAME[j.period]}</b>)}</>}
                {plan.skipped.length > 0 && <span className="text-amber-700"> Indirect staff are paid once a month (10th) — no advance.</span>}
              </div>
              <button disabled={!scope || !plan.jobs.length || !!busy || !settings} onClick={generate}
                className={`ml-auto flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black text-white shadow ${!scope || !plan.jobs.length || busy ? "bg-slate-300" : "bg-indigo-600 hover:bg-indigo-700"}`}>
                {busy === "gen" && <Loader2 size={15} className="animate-spin" />} Generate Payroll
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={bypass} onChange={(e) => setBypass(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                <ShieldCheck size={14} className="text-amber-500" /> Bypass Employee Attendance Approval Requirement
              </label>
              <span className="ml-auto flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800"><AlertTriangle size={13} /> Global setting requires employees to approve attendance before calculation.</span>
            </div>
            {gate && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 flex flex-wrap items-center gap-3">
                <AlertTriangle size={18} />
                <div><b>{gate.pending} missed-scan request{gate.pending === 1 ? "" : "s"}</b> for <b>{gate.people} employee{gate.people === 1 ? "" : "s"}</b> are still pending in {ymLabel(gate.ym)}. Approve or reject them in Attendance Review first, or tick “Bypass” to generate and flag those staff.</div>
                <div className="ml-auto flex gap-2">
                  <button onClick={() => navigate("/dashboard/attendance-hub?view=review")} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700">Open Attendance Review</button>
                  <button onClick={() => { setBypass(true); setGate(null); }} className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700">Tick bypass</button>
                </div>
              </div>
            )}
            {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
          </div>
        </div>

        {/* activity feed */}
        <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
          <div className="flex items-center px-5 py-3 border-b border-slate-100">
            <History size={15} className="text-slate-400 mr-2" /><span className="text-xs font-black tracking-wider text-slate-500 uppercase">Recent Activity Feed</span>
            <button onClick={() => { setFull((f) => !f); setOpen(Object.fromEntries(months.map((m) => [m.ym, !full]))); }} className="ml-auto text-xs font-black text-indigo-600 hover:underline">{full ? "Show recent" : "View full history →"}</button>
          </div>
          <div className="hidden md:grid grid-cols-[2.2fr_1fr_1.2fr_1.6fr_1.4fr] px-5 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
            <span>Batch identity</span><span>Staff</span><span>Financials</span><span>Workflow</span><span className="text-right">Actions</span>
          </div>
          {!feed && !err && <div className="p-8 text-center text-sm text-slate-400"><Loader2 size={18} className="inline animate-spin mr-2" />Loading payroll batches…</div>}
          {shownMonths.map((m) => (
            <div key={m.ym} className="border-b border-slate-100 last:border-0">
              <button onClick={() => setOpen((o) => ({ ...o, [m.ym]: !o[m.ym] }))} className="flex w-full items-center gap-2 bg-slate-50/70 px-5 py-2 text-left hover:bg-slate-100/70">
                <CalendarDays size={13} className="text-indigo-500" /><span className="text-[11px] font-black uppercase tracking-wider text-slate-600">{ymLabel(m.ym)}</span>
                <span className="text-[10px] text-slate-400">{m.rows.length} batch{m.rows.length === 1 ? "" : "es"} · {money(m.rows.reduce((s, r) => s + (r.net || 0), 0))}</span>
                <span className="ml-auto text-slate-400">{open[m.ym] ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </button>
              {open[m.ym] && m.rows.map((r) => {
                const isNew = fresh.split(",").includes(r.id);
                return (
                  <div key={r.id} className={`grid grid-cols-2 md:grid-cols-[2.2fr_1fr_1.2fr_1.6fr_1.4fr] items-center gap-2 px-5 py-3 border-t border-slate-50 ${isNew ? "bg-indigo-50/70" : "hover:bg-slate-50/60"}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${r.period === "p1" ? "border-amber-200 bg-amber-50 text-amber-600" : "border-indigo-200 bg-indigo-50 text-indigo-600"}`}><CalendarDays size={16} /></div>
                      <div className="min-w-0">
                        <div className="font-black text-slate-800 text-sm truncate">{r.identity}{isNew && <span className="ml-2 rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] text-white align-middle">NEW</span>}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{PERIOD_NAME[r.period]}{r.dept ? ` · ${r.group}` : ""}{r.hist ? " · history" : ""}</div>
                      </div>
                    </div>
                    <div className="text-sm font-black text-slate-700">{r.people} <span className="text-[10px] font-bold uppercase text-slate-400">employees</span>
                      {r.flagged > 0 && <div className="text-[10px] font-bold text-amber-600" title="Generated with the attendance bypass: these staff had pending missed-scan requests">⚑ {r.flagged} flagged</div>}
                    </div>
                    <div className="text-sm font-black text-emerald-600">{money(r.net)}</div>
                    <div><StepDots steps={r.steps} />
                      <div className="mt-0.5 text-[10px] text-slate-400">{r.steps.paid ? `Paid${r.paid_at ? ` · ${atLabel(r.paid_at)}` : r.acct ? " · Accounting" : ""}` : r.steps.gm ? "GM approved · to pay" : r.steps.hr ? "HR checked · waiting GM" : "Prepared · waiting HR check"}</div>
                    </div>
                    <div className="col-span-2 md:col-span-1 flex justify-end gap-2">
                      <button onClick={() => review(r)} className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-black text-slate-700 hover:bg-slate-50"><Eye size={13} /> Review</button>
                      <button disabled={!r.deletable || !!busy} onClick={() => setConfirmDel(r)} title={r.deletable ? "Delete this draft batch" : "Paid, history or GM-approved batches cannot be deleted"}
                        className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-black ${r.deletable ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100" : "border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed"}`}><Trash2 size={13} /> Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {feed && !months.length && <div className="p-8 text-center text-sm text-slate-400">No payroll yet — pick a month, period and scope, then Generate Payroll.</div>}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] rounded-2xl bg-slate-900 px-5 py-3 text-sm text-white shadow-2xl flex items-center gap-4">
          <CheckCircle2 size={18} className="text-emerald-400" />
          <div>{toast.map((t) => <div key={t.group + t.period + t.dept}>{t.regenerated ? "Regenerated" : "Generated"} <b>{t.identity}</b> · {PERIOD_NAME[t.period]} · {t.people} staff · <b className="text-emerald-300">{money(t.net)}</b>{t.flagged ? ` · ⚑ ${t.flagged} flagged` : ""}</div>)}</div>
          <button onClick={() => review(toast[0])} className="rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-black hover:bg-indigo-400">Review →</button>
          <button onClick={() => setToast(null)} className="text-slate-400"><X size={15} /></button>
        </div>
      )}

      {confirmDel && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40" onClick={() => setConfirmDel(null)}>
          <div className="w-[420px] rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-base font-black text-slate-800">Delete {confirmDel.identity}?</div>
            <div className="mt-1 text-sm text-slate-500">{PERIOD_NAME[confirmDel.period]} · {ymLabel(confirmDel.ym)} · {confirmDel.people} staff · {money(confirmDel.net)}. Only what this batch created is removed (its own HR checks); departments checked or approved before it stay as they are. You can generate it again.</div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setConfirmDel(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold">Cancel</button>
              <button disabled={!!busy} onClick={() => del(confirmDel)} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700">Delete draft</button>
            </div>
          </div>
        </div>
      )}

      {showImport && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40" onClick={() => setShowImport(false)}>
          <div className="w-[480px] rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center"><b className="text-base">Import Historical Payroll</b><button onClick={() => setShowImport(false)} className="ml-auto text-slate-400"><X size={16} /></button></div>
            {showImport?.done ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Sample history loaded — {showImport.added ? `${showImport.added} new batches` : "Jan–Oct 2026 was already there"}. Demo only: no file was read.</div>
            ) : showImport?.error ? <div className="mt-3 text-sm text-rose-600">Could not load the sample history — try again.</div> : (
              <>
                <div className="mt-3 rounded-xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500"><Upload size={22} className="mx-auto mb-2 text-slate-400" />Drop a payroll Excel export here<div className="text-[11px] text-slate-400">Demo: this loads sample history (Jan–Oct 2026, paid) — no real file is uploaded.</div></div>
                <div className="mt-4 flex justify-end gap-2">
                  <button onClick={() => setShowImport(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold">Cancel</button>
                  <button disabled={busy === "imp"} onClick={importHist} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">{busy === "imp" && <Loader2 size={14} className="animate-spin" />} Load sample history</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showHub && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40" onClick={() => setShowHub(false)}>
          <div className="w-[640px] max-h-[80vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center"><ShieldCheck size={18} className="text-indigo-600 mr-2" /><b className="text-base">Approval Hub</b><span className="ml-2 text-xs text-slate-400">payroll waiting for HR, GM or payment</span><button onClick={() => setShowHub(false)} className="ml-auto text-slate-400"><X size={16} /></button></div>
            <div className="mt-3 space-y-2">
              {waiting.map((r) => (
                <div key={r.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2">
                  <div className="min-w-0"><div className="text-sm font-black text-slate-800">{r.identity} · {ymLabel(r.ym)}</div><div className="text-[11px] text-slate-500">{PERIOD_NAME[r.period]} · {r.people} staff · {money(r.net)}</div></div>
                  <span className={`ml-auto rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${!r.steps.hr ? "bg-amber-50 text-amber-700" : !r.steps.gm ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}`}>{!r.steps.hr ? "HR check" : !r.steps.gm ? "GM approval" : "To pay"}</span>
                  <button onClick={() => review(r)} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white">Review</button>
                </div>
              ))}
              {!waiting.length && <div className="py-6 text-center text-sm text-slate-400">Nothing waiting — every batch is paid.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
