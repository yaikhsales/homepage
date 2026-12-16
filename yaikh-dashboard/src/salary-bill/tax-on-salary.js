// TOS — Tax on Salary (Cambodia), monthly, for TEST FACTORY CO LTD's workers.
//
// Each active worker's gross monthly pay (workforce_master + benefit_profiles,
// the same join as Payroll) is converted to riel at the rate HR enters, the
// dependant allowance is taken off, and the resident progressive scale is
// applied. Training/demo tool: the final figures are confirmed with the tax
// agent before filing.
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calculator, Users } from "lucide-react";

// Resident monthly scale (KHR): upper limit of each band and its rate.
const BANDS = [
  [1500000, 0],
  [2000000, 0.05],
  [8500000, 0.1],
  [12500000, 0.15],
  [Infinity, 0.2],
];
const DEPENDANT_KHR = 150000; // per dependent spouse / child, per month

export function tosKhr(grossKhr, dependants = 0) {
  const base = Math.max(0, grossKhr - dependants * DEPENDANT_KHR);
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of BANDS) {
    if (base > lower) tax += (Math.min(base, upper) - lower) * rate;
    lower = upper;
  }
  return Math.round(tax / 100) * 100; // to the nearest 100 riel
}

const khr = (n) => Math.round(n).toLocaleString("en-US");
const usd = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function TaxOnSalary({ onBack }) {
  const navigate = useNavigate();
  const [rate, setRate] = useState(4100);
  const [rows, setRows] = useState([]);
  const [deps, setDeps] = useState({});
  const [loading, setLoading] = useState(true);
  const [calc, setCalc] = useState({ gross: 300, dependants: 0 });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/workforce-master?status=active").then((r) => r.json()),
      fetch("/api/benefit-profiles").then((r) => r.json()),
    ])
      .then(([emp, bp]) => {
        if (cancelled) return;
        const latest = new Map();
        (bp?.items || []).forEach((b) => {
          const prev = latest.get(b.employee_no);
          if (!prev || (b.effective_from || "") > (prev.effective_from || "")) latest.set(b.employee_no, b);
        });
        setRows(
          (emp?.items || [])
            .filter((e) => e.status === "active")
            .map((e) => {
              const b = latest.get(e.no) || {};
              const gross =
                (b.base_salary_usd || 0) + (b.attendance_bonus_usd || 0) + (b.seniority_usd || 0) +
                (b.transport_usd || 0) + (b.meal_usd || 0) + (b.rice_allowance_usd || 0);
              return { no: e.no, name: e.name_en || e.name_kh || "—", nameKh: e.name_kh || "", section: e.section || e.line || "—", gross };
            })
        );
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const computed = useMemo(
    () =>
      rows.map((r) => {
        const d = Number(deps[r.no] || 0);
        const grossKhr = r.gross * rate;
        const tax = tosKhr(grossKhr, d);
        return { ...r, d, grossKhr, tax, taxUsd: rate ? tax / rate : 0 };
      }),
    [rows, deps, rate]
  );
  const totals = computed.reduce(
    (t, r) => ({ gross: t.gross + r.grossKhr, tax: t.tax + r.tax, payers: t.payers + (r.tax > 0 ? 1 : 0) }),
    { gross: 0, tax: 0, payers: 0 }
  );
  const calcTax = tosKhr(calc.gross * rate, calc.dependants);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-3">
        <button onClick={() => (onBack ? onBack() : navigate(-1))} className="p-2 rounded-full border border-slate-200">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-lg font-bold">ពន្ធលើប្រាក់បៀវត្ស · TOS — Tax on Salary</h1>
          <p className="text-xs text-slate-500">TEST FACTORY CO LTD · monthly · resident scale</p>
        </div>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="text-slate-500">KHR per USD</span>
          <input type="number" value={rate} min={1} onChange={(e) => setRate(Number(e.target.value) || 0)}
            className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-right" />
        </label>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Gross salary (KHR)</p>
            <p className="text-2xl font-bold tabular-nums">{khr(totals.gross)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-xs text-slate-500">TOS to pay (KHR)</p>
            <p className="text-2xl font-bold tabular-nums text-orange-600">{khr(totals.tax)}</p>
            <p className="text-xs text-slate-500">≈ ${usd(rate ? totals.tax / rate : 0)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-xs text-slate-500 flex items-center gap-1"><Users size={14} /> Workers who pay TOS</p>
            <p className="text-2xl font-bold tabular-nums">{totals.payers} <span className="text-base text-slate-400">/ {computed.length}</span></p>
          </div>
        </div>

        <section className="rounded-xl bg-white border border-slate-200 p-4">
          <h2 className="font-bold flex items-center gap-2 mb-3"><Calculator size={18} /> Quick calculator</h2>
          <div className="flex flex-wrap items-end gap-4 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-slate-500">Gross monthly (USD)</span>
              <input type="number" min={0} value={calc.gross} onChange={(e) => setCalc((c) => ({ ...c, gross: Number(e.target.value) || 0 }))}
                className="w-32 rounded-lg border border-slate-300 px-2 py-1 text-right" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-slate-500">Dependants</span>
              <input type="number" min={0} max={10} value={calc.dependants} onChange={(e) => setCalc((c) => ({ ...c, dependants: Number(e.target.value) || 0 }))}
                className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-right" />
            </label>
            <p className="pb-1">
              TOS = <b className="text-orange-600 tabular-nums">{khr(calcTax)} KHR</b>
              <span className="text-slate-500"> (≈ ${usd(rate ? calcTax / rate : 0)})</span>
            </p>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Scale per month: up to 1,500,000 · 0% — 1,500,001–2,000,000 · 5% — 2,000,001–8,500,000 · 10% — 8,500,001–12,500,000 · 15% — above · 20%.
            Less 150,000 KHR for each dependent spouse or child. Training figures — confirm with the tax agent before filing.
          </p>
        </section>

        <section className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Worker</th>
                <th className="text-left px-4 py-3">Section</th>
                <th className="text-right px-4 py-3">Gross USD</th>
                <th className="text-right px-4 py-3">Gross KHR</th>
                <th className="text-right px-4 py-3">Dependants</th>
                <th className="text-right px-4 py-3">TOS KHR</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Loading…</td></tr>}
              {!loading && computed.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No active workers yet.</td></tr>
              )}
              {computed.map((r) => (
                <tr key={r.no} className="border-t border-slate-100">
                  <td className="px-4 py-2">
                    <div className="font-semibold">{r.nameKh || r.name}</div>
                    <div className="text-xs text-slate-500">{r.nameKh ? r.name + " · " : ""}{r.no}</div>
                  </td>
                  <td className="px-4 py-2">{r.section}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{usd(r.gross)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{khr(r.grossKhr)}</td>
                  <td className="px-4 py-2 text-right">
                    <input type="number" min={0} max={10} value={r.d}
                      onChange={(e) => setDeps((d) => ({ ...d, [r.no]: Number(e.target.value) || 0 }))}
                      className="w-16 rounded border border-slate-300 px-1 py-0.5 text-right" />
                  </td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${r.tax > 0 ? "text-orange-600" : "text-slate-400"}`}>{khr(r.tax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
