/* YHR → Salary Bill → Resign Payment (Gamini 2026-12-17): pick a year and month, see who left and
 * their final payment — final salary days, unused annual leave, seniority indemnity / FDC severance,
 * notice pay, other, deductions → total, status pending → approved → paid.
 * A small dashboard on top; Excel / PDF; rules and sources in "Rules".
 * Leavers come from YHR → Resign (hr_resignations); API /api/hr-resign-payments (rules in lib/hr-resign-pay.ts).
 * Payroll reads the paid ones: /api/hr-resign-payments?paid_month=YYYY-MM.
 * Back, video and report buttons live in the top bar (TopbarPageControls).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BanknoteArrowUp, Download, FileText, Sparkles, Scale, CheckCircle2, AlertTriangle, Search } from "lucide-react";
import { COMPANY, json, fmt, usd, ymLabel, Chip, Card, Kpi, Bars, Modal, askHrPa, exportXlsx, exportPdf } from "../yhr/hr-ui";
import { usePaPageContext } from "../chatbot/page-context";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TYPE = { resigned: "Resigned", abandoned: "Abandoned", not_renewed: "Not renewed", terminated: "Terminated", contract_ended: "Contract ended" };
const STATUS_CLS = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-indigo-200 bg-indigo-50 text-indigo-700",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
};
const service = (d) => (d == null ? "—" : d < 60 ? `${d} d` : d < 730 ? `${(d / 30.4).toFixed(1)} mo` : `${(d / 365.25).toFixed(1)} y`);
const money = (n) => (Number(n) ? usd(n) : "—");
const r2 = (n) => Math.round(n * 100) / 100;

function TrendLine({ points }) {
  const W = 320, H = 118, P = 18;
  const top = Math.max(1, ...points.map((p) => p.v));
  const x = (i) => P + (i * (W - 2 * P)) / Math.max(1, points.length - 1);
  const y = (v) => H - 20 - (v / top) * (H - 36);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[118px]">
      <line x1={P} x2={W - P} y1={H - 20} y2={H - 20} stroke="#e2e8f0" />
      <path d={`${d} L${x(points.length - 1)},${H - 20} L${x(0)},${H - 20} Z`} fill="#fee2e2" opacity="0.6" />
      <path d={d} fill="none" stroke="#e11d48" strokeWidth="2" />
      {points.map((p, i) => (
        <g key={p.k}>
          <circle cx={x(i)} cy={y(p.v)} r={p.sel ? 4 : 2.5} fill={p.sel ? "#4f46e5" : "#e11d48"} />
          {p.v > 0 && <text x={x(i)} y={y(p.v) - 6} fontSize="8" textAnchor="middle" fill="#475569">{Math.round(p.v)}</text>}
          <text x={x(i)} y={H - 6} fontSize="8" textAnchor="middle" fill={p.sel ? "#4f46e5" : "#94a3b8"} fontWeight={p.sel ? 700 : 400}>{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

export default function ResignPayment() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState(""); // "" = whole year, else "01".."12"
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(null);
  const [rules, setRules] = useState(false);
  const [busy, setBusy] = useState("");
  const started = useRef(false);

  const load = useCallback(() => fetch("/api/hr-resign-payments").then((r) => r.json()).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setErr(""); setData(d);
    if (!started.current) { started.current = true; setYear(d.today.slice(0, 4)); setMonth(d.today.slice(5, 7)); }
  }).catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the resign payments.")), []);
  useEffect(() => { load(); }, [load]);

  const items = data?.items || [];
  const today = data?.today || new Date().toISOString().slice(0, 10);
  const years = useMemo(() => [...new Set([today.slice(0, 4), ...items.map((i) => i.last_day.slice(0, 4))])].sort().reverse(), [items, today]);
  const ym = month ? `${year}-${month}` : "";
  const inPeriod = useMemo(() => items.filter((i) => i.last_day.startsWith(ym || year)), [items, ym, year]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return inPeriod.filter((i) => (!status || i.status === status) && (!s || [i.name_en, i.name_kh, i.employee_no, i.department, i.line].some((x) => String(x || "").toLowerCase().includes(s))));
  }, [inPeriod, q, status]);

  const stats = useMemo(() => {
    const curM = ym || today.slice(0, 7);
    const paidIn = (p) => items.filter((i) => i.status === "paid" && String(i.paid_date || "").startsWith(p));
    const sum = (a) => r2(a.reduce((s, i) => s + Number(i.total || 0), 0));
    const by = (st) => inPeriod.filter((i) => i.status === st);
    const dept = new Map(); inPeriod.forEach((i) => dept.set(i.department, (dept.get(i.department) || 0) + Number(i.total || 0)));
    const endYm = ym || (!year || year === today.slice(0, 4) ? today.slice(0, 7) : `${year}-12`);
    const trend = [];
    for (let k = 11; k >= 0; k--) {
      const d = new Date(`${endYm}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - k);
      const key = d.toISOString().slice(0, 7);
      trend.push({ k: key, label: MONTHS[d.getUTCMonth()], v: sum(items.filter((i) => i.last_day.startsWith(key))), sel: key === ym });
    }
    return {
      curM, paidMonth: sum(paidIn(curM)), paidMonthN: paidIn(curM).length, paidYear: sum(paidIn(year)), paidYearN: paidIn(year).length,
      total: sum(inPeriod), avg: inPeriod.length ? sum(inPeriod) / inPeriod.length : 0,
      pending: by("pending"), approved: by("approved"), paid: by("paid"), sum,
      dept: [...dept.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, label: k, n: Math.round(v) })),
      trend,
    };
  }, [items, inPeriod, ym, year, today]);

  const period = ym ? ymLabel(ym) : year;
  const act = async (no, action, extra = {}) => {
    const d = await fetch("/api/hr-resign-payments", json("PATCH", { no, action, ...extra })).then((r) => r.json()).catch(() => null);
    if (!d?.ok) throw new Error(d?.error || "Could not save.");
    return d.item;
  };
  const batch = async (from, action) => {
    const rows = list.filter((i) => i.status === from);
    if (!rows.length) return;
    setBusy(`${action === "approve" ? "Approving" : "Paying"} ${rows.length}…`);
    try { for (const r of rows) await act(r.no, action); } catch (e) { setErr(e.message); }
    setBusy(""); load();
  };

  const COLS = [
    { key: "no", label: "No", w: 8 }, { key: "employee_no", label: "ID", w: 10 }, { key: "name_en", label: "Name", w: 14 },
    { key: "department", label: "Department", w: 10, get: (i) => `${i.department}${i.line ? ` · ${i.line}` : ""}` },
    { key: "last_day", label: "Last day", w: 9 }, { key: "type", label: "Type", w: 9, get: (i) => TYPE[i.type] || i.type },
    { key: "service", label: "Service", w: 7, get: (i) => service(i.tenure_days) },
    { key: "final_salary", label: "Final salary", w: 8, get: (i) => i.breakdown.final_salary },
    { key: "al_pay", label: "Annual leave", w: 8, get: (i) => i.breakdown.al_pay },
    { key: "seniority", label: "Seniority / severance", w: 9, get: (i) => i.breakdown.seniority },
    { key: "notice_pay", label: "Notice pay", w: 7, get: (i) => i.breakdown.notice_pay },
    { key: "other", label: "Other", w: 6, get: (i) => i.breakdown.other },
    { key: "deductions", label: "Deductions", w: 7, get: (i) => i.breakdown.deductions },
    { key: "total", label: "Total payout", w: 8 }, { key: "status", label: "Status", w: 7 }, { key: "paid_date", label: "Paid date", w: 9 },
  ];
  const sumLine = [`${period}`, `${list.length} leavers`, `total ${usd(stats.sum(list))}`, `paid ${usd(stats.sum(list.filter((i) => i.status === "paid")))}`];
  const fileBase = `resign-payments-${ym || year}`;

  usePaPageContext(data ? {
    page: "Resign Payment", month: ym || null,
    summary: `Resign payments ${period}: ${inPeriod.length} leavers, total ${usd(stats.total)} · pending ${stats.pending.length} (${usd(stats.sum(stats.pending))}), approved ${stats.approved.length} (${usd(stats.sum(stats.approved))}), paid ${stats.paid.length} (${usd(stats.sum(stats.paid))}).`,
  } : null);
  const askPa = () => askHrPa([
    `Resign payments, ${COMPANY}, ${period}:`,
    `${inPeriod.length} leavers, total payout ${usd(stats.total)}, average ${usd(stats.avg)}.`,
    `Pending ${stats.pending.length} (${usd(stats.sum(stats.pending))}), approved ${stats.approved.length} (${usd(stats.sum(stats.approved))}), paid ${stats.paid.length} (${usd(stats.sum(stats.paid))}).`,
    `By department: ${stats.dept.slice(0, 4).map((d) => `${d.label} $${d.n}`).join(", ")}.`,
    "Check the final payments against Cambodian labour law (seniority indemnity, unused annual leave, notice) and tell me what to confirm before paying.",
  ].join("\n"));

  const sel = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white flex items-center justify-center shadow-sm"><BanknoteArrowUp size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">Resign Payment</h2>
          <div className="text-xs text-slate-400">ប្រាក់បញ្ចប់ការងារ · 离职结算 · {COMPANY}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select value={year} onChange={(e) => setYear(e.target.value)} className={sel}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className={sel}>
            <option value="">Whole year</option>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}
          </select>
          <button onClick={() => setRules(true)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50"><Scale size={14} /> Rules</button>
          <button onClick={() => exportXlsx(fileBase, `Resign payments ${period}`, COLS, list)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50"><Download size={14} /> Excel</button>
          <button onClick={() => exportPdf(fileBase, `Resign payments ${period}`, COLS, list, sumLine)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50"><FileText size={14} /> PDF</button>
          <button onClick={askPa} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={14} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3 space-y-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {data && year && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
              <Kpi label={`Paid ${ymLabel(stats.curM)}`} value={usd(stats.paidMonth)} sub={`${stats.paidMonthN} people`} tone="text-emerald-600" />
              <Kpi label={`Paid in ${year}`} value={usd(stats.paidYear)} sub={`${stats.paidYearN} people`} tone="text-emerald-700" />
              <Kpi label="Leavers" value={inPeriod.length} sub={period} tone="text-rose-600" />
              <Kpi label="Average payout" value={usd(stats.avg)} sub={`total ${usd(stats.total)}`} tone="text-indigo-600" />
              <Kpi label="Pending / approved" value={`${stats.pending.length} / ${stats.approved.length}`} sub={usd(stats.sum([...stats.pending, ...stats.approved]))} tone="text-amber-600" onClick={() => setStatus(status === "pending" ? "" : "pending")} />
              <Kpi label="Paid" value={stats.paid.length} sub={usd(stats.sum(stats.paid))} tone="text-emerald-600" onClick={() => setStatus(status === "paid" ? "" : "paid")} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
              <Card title="Payout by department" sub={`${period} · USD`}>
                <div className="max-h-[118px] overflow-y-auto pr-1"><Bars rows={stats.dept} color="bg-orange-500" /></div>
              </Card>
              <Card title="Monthly trend" sub="payout by last-day month, 12 months">
                <TrendLine points={stats.trend} />
              </Card>
              <Card title="Pending vs paid" sub={period}>
                {(() => { const t = Math.max(1, stats.total); const seg = [["pending", "bg-amber-400"], ["approved", "bg-indigo-500"], ["paid", "bg-emerald-500"]]; return (
                  <>
                    <div className="flex h-4 rounded overflow-hidden bg-slate-100">{seg.map(([k, c]) => <span key={k} className={c} style={{ width: `${(stats.sum(stats[k]) / t) * 100}%` }} />)}</div>
                    <div className="mt-2 space-y-1">
                      {seg.map(([k, c]) => (
                        <div key={k} className="flex items-center gap-2 text-[11px]"><span className={`w-2.5 h-2.5 rounded-sm ${c}`} /><span className="capitalize text-slate-600 w-16">{k}</span><b className="text-slate-800">{stats[k].length}</b><span className="ml-auto font-bold text-slate-700">{usd(stats.sum(stats[k]))}</span></div>
                      ))}
                    </div>
                    <div className="flex gap-2 mt-2">
                      <button disabled={!!busy || !list.some((i) => i.status === "pending")} onClick={() => batch("pending", "approve")} className="flex-1 px-2 py-1 rounded-lg text-[11px] font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40">Approve pending ({list.filter((i) => i.status === "pending").length})</button>
                      <button disabled={!!busy || !list.some((i) => i.status === "approved")} onClick={() => batch("approved", "pay")} className="flex-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40">Pay approved ({list.filter((i) => i.status === "approved").length})</button>
                    </div>
                    {busy && <div className="text-[11px] text-slate-500 mt-1">{busy}</div>}
                  </>
                ); })()}
              </Card>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative"><Search size={14} className="absolute left-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID, department…" className={`${sel} pl-7 w-48`} /></div>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option></select>
              <span className="text-xs text-slate-400">{list.length} leavers · {period} · total <b className="text-slate-700">{usd(stats.sum(list))}</b></span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50 text-[9.5px] uppercase text-slate-500"><tr>
                  {["Name", "Department", "Last day", "Type", "Service", "Final salary", "Annual leave", "Seniority", "Notice", "Other", "Deduct.", "Total", "Status", "Paid"].map((h, n) => <th key={h} className={`font-bold px-1.5 py-2 whitespace-nowrap ${n >= 5 && n <= 11 ? "text-right" : "text-left"}`}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {list.map((i) => (
                    <tr key={i.no} onClick={() => setOpen(i)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
                      <td className="px-1.5 py-1.5"><div className="font-bold text-slate-800 whitespace-nowrap">{i.name_en}</div><div className="text-[10px] text-slate-400 whitespace-nowrap">{i.name_kh} · {i.employee_no}</div></td>
                      <td className="px-1.5 py-1.5 whitespace-nowrap">{i.department}{i.line ? <span className="text-slate-400"> · {i.line}</span> : ""}</td>
                      <td className="px-1.5 py-1.5 whitespace-nowrap">{fmt(i.last_day)}</td>
                      <td className="px-1.5 py-1.5 whitespace-nowrap">{TYPE[i.type] || i.type}<div className="text-[9.5px] text-slate-400 uppercase">{i.contract_type}{i.contract_source === "assumed" ? "?" : ""}</div></td>
                      <td className="px-1.5 py-1.5 whitespace-nowrap">{service(i.tenure_days)}</td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap">{money(i.breakdown.final_salary)}<div className="text-[9.5px] text-slate-400">{i.breakdown.final_days} d</div></td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap">{money(i.breakdown.al_pay)}<div className="text-[9.5px] text-slate-400">{i.breakdown.al_days} d</div></td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap">{money(i.breakdown.seniority)}</td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap">{money(i.breakdown.notice_pay)}</td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap">{money(i.breakdown.other)}</td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap text-rose-600">{Number(i.breakdown.deductions) ? `−${usd(i.breakdown.deductions)}` : "—"}</td>
                      <td className="px-1.5 py-1.5 text-right whitespace-nowrap font-black text-slate-800">{usd(i.total)}</td>
                      <td className="px-1.5 py-1.5"><Chip cls={STATUS_CLS[i.status]}>{i.status}</Chip>{i.to_confirm?.length > 1 && <AlertTriangle size={11} className="inline ml-1 text-amber-500" title="Has items to confirm" />}</td>
                      <td className="px-1.5 py-1.5 whitespace-nowrap text-slate-500">{i.paid_date ? fmt(i.paid_date) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
                {list.length > 0 && (
                  <tfoot className="bg-slate-50 font-bold text-slate-700"><tr className="border-t border-slate-200">
                    <td className="px-1.5 py-1.5" colSpan={5}>Total · {list.length}</td>
                    {["final_salary", "al_pay", "seniority", "notice_pay", "other"].map((k) => <td key={k} className="px-1.5 py-1.5 text-right whitespace-nowrap">{usd(list.reduce((s, i) => s + Number(i.breakdown[k] || 0), 0))}</td>)}
                    <td className="px-1.5 py-1.5 text-right whitespace-nowrap text-rose-600">−{usd(list.reduce((s, i) => s + Number(i.breakdown.deductions || 0), 0))}</td>
                    <td className="px-1.5 py-1.5 text-right whitespace-nowrap font-black">{usd(stats.sum(list))}</td>
                    <td colSpan={2} />
                  </tr></tfoot>
                )}
              </table>
              {!list.length && <div className="text-center text-slate-400 text-sm py-8">Nobody left in {period}{status ? ` with status ${status}` : ""}.</div>}
            </div>
          </>
        )}
      </div>

      {open && <Detail p={open} act={act} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />}
      {rules && data && (
        <Modal title="How the resign payment is worked out" sub={`Cambodian Labour Law — checked ${data.last_checked}. Training figures: HR / the tax agent must confirm.`} onClose={() => setRules(false)} wide>
          <div className="p-4 space-y-2">
            {data.rules.map((r) => (
              <div key={r.key} className="rounded-lg border border-slate-200 p-2">
                <div className="text-xs font-black text-slate-800">{r.km} · {r.en} <span className="text-slate-400 font-normal">{r.zh}</span></div>
                <div className="text-[11px] text-slate-600 mt-0.5">{r.rule}</div>
                {r.to_confirm && <div className="text-[11px] text-amber-700 mt-0.5 flex items-center gap-1"><AlertTriangle size={11} /> To confirm: {r.to_confirm}</div>}
              </div>
            ))}
            <div className="text-[11px] text-slate-500 pt-1">Sources:</div>
            <ul className="list-disc pl-5 text-[11px] text-indigo-700 space-y-0.5">{data.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="underline">{s.name}</a></li>)}</ul>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Detail({ p, act, onClose, onSaved }) {
  const b = p.breakdown;
  const [v, setV] = useState({ other: b.other || 0, other_note: b.other_note || "", deductions: b.deductions || 0, deduction_note: b.deduction_note || "" });
  const [msg, setMsg] = useState("");
  const run = async (action, extra = {}) => { setMsg("Saving…"); try { await act(p.no, action, extra); onSaved(); } catch (e) { setMsg(e.message); } };
  const total = r2(b.final_salary + b.al_pay + b.seniority + b.notice_pay + Number(v.other || 0) - Number(v.deductions || 0));
  const line = (label, sub, amt, neg) => (
    <div className="flex items-baseline gap-2 py-1 border-b border-slate-100 text-xs"><span className="text-slate-700">{label}</span><span className="text-[10px] text-slate-400">{sub}</span><span className={`ml-auto font-bold ${neg ? "text-rose-600" : "text-slate-800"}`}>{neg ? "−" : ""}{usd(amt)}</span></div>
  );
  const ic = "w-full rounded-lg border border-slate-200 px-2 py-1 text-xs";
  const locked = p.status === "paid";
  return (
    <Modal title={p.name_en} sub={`${p.no} · ${p.employee_no} · ${p.department}${p.line ? ` · ${p.line}` : ""} · ${p.position}`} onClose={onClose} wide
      footer={<>
        <span className="text-xs text-slate-500 mr-auto">{msg}</span>
        {p.status !== "paid" && <button onClick={() => run("recalc", v)} className="px-3 py-1.5 rounded-lg text-xs border border-slate-200">Recalculate</button>}
        {p.status !== "paid" && <button onClick={() => run("edit", v)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-indigo-200 text-indigo-700">Save</button>}
        {p.status === "pending" && <button onClick={() => run("approve")} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white">Approve</button>}
        {p.status === "approved" && <button onClick={() => run("pay")} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center gap-1"><CheckCircle2 size={14} /> Mark paid today</button>}
        {p.status !== "pending" && <button onClick={() => run("reopen")} className="px-3 py-1.5 rounded-lg text-xs border border-slate-200">Reopen</button>}
      </>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
        <div>
          <div className="grid grid-cols-3 gap-2 text-[11px] mb-3">
            <div><div className="text-slate-400">Joined</div><b>{fmt(p.join_date)}</b></div>
            <div><div className="text-slate-400">Last day</div><b>{fmt(p.last_day)}</b></div>
            <div><div className="text-slate-400">Service</div><b>{service(p.tenure_days)}</b></div>
            <div><div className="text-slate-400">Type</div><b>{TYPE[p.type] || p.type}</b></div>
            <div><div className="text-slate-400">Contract</div><b className="uppercase">{p.contract_type}</b>{p.contract_source === "assumed" && <span className="text-amber-600"> (assumed)</span>}</div>
            <div><div className="text-slate-400">Notice given</div><b>{p.notice_given ? "Yes" : "No"}</b></div>
            <div><div className="text-slate-400">Monthly wage</div><b>{usd(p.monthly_wage)}</b></div>
            <div><div className="text-slate-400">Daily rate</div><b>{usd(p.daily)}</b></div>
            <div><div className="text-slate-400">Status</div><Chip cls={STATUS_CLS[p.status]}>{p.status}</Chip>{p.paid_date && <span className="ml-1">{fmt(p.paid_date)}</span>}</div>
          </div>
          {line("Final salary", `${b.final_days} working days`, b.final_salary)}
          {line("Unused annual leave", `${b.al_days} days`, b.al_pay)}
          {line(p.contract_type === "fdc" ? "FDC severance 5%" : "Seniority indemnity", b.seniority_days ? `${b.seniority_days} days` : "", b.seniority)}
          {line("Notice pay", b.notice_days ? `${b.notice_days} days` : "", b.notice_pay)}
          <div className="grid grid-cols-[90px_1fr] gap-2 items-center py-1.5 border-b border-slate-100">
            <input type="number" min="0" step="0.01" disabled={locked} value={v.other} onChange={(e) => setV({ ...v, other: e.target.value })} className={ic} title="Other" />
            <input disabled={locked} value={v.other_note} onChange={(e) => setV({ ...v, other_note: e.target.value })} placeholder="Other — e.g. attendance bonus, unpaid OT" className={ic} />
            <input type="number" min="0" step="0.01" disabled={locked} value={v.deductions} onChange={(e) => setV({ ...v, deductions: e.target.value })} className={ic} title="Deductions" />
            <input disabled={locked} value={v.deduction_note} onChange={(e) => setV({ ...v, deduction_note: e.target.value })} placeholder="Deduction — e.g. salary advance, uniform" className={ic} />
          </div>
          <div className="flex items-baseline py-2 text-sm"><span className="font-black text-slate-800">Total payout</span><span className="ml-auto text-lg font-black text-slate-900">{usd(total)}</span></div>
        </div>
        <div className="space-y-2">
          <div className="rounded-lg border border-slate-200 p-2">
            <div className="text-[10px] font-black uppercase text-slate-500 mb-1">How it was worked out</div>
            <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-0.5">{(p.notes || []).map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
          {p.to_confirm?.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2">
              <div className="text-[10px] font-black uppercase text-amber-700 mb-1 flex items-center gap-1"><AlertTriangle size={12} /> To confirm</div>
              <ul className="list-disc pl-4 text-[11px] text-amber-800 space-y-0.5">{p.to_confirm.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          )}
          {p.approved_by && <div className="text-[11px] text-slate-500">Approved by {p.approved_by}{p.approved_at ? ` on ${fmt(String(p.approved_at).slice(0, 10))}` : ""}.</div>}
          <div className="text-[10px] text-slate-400">When paid, this shows in Payroll / Payroll Bill as a Resign payments line for {p.paid_date ? ymLabel(p.paid_date.slice(0, 7)) : "the month it is paid"}.</div>
        </div>
      </div>
    </Modal>
  );
}
