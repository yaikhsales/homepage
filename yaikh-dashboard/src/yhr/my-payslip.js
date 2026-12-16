/* YHR → Payslip (the person's own monthly payslip; Gamini 2026-12-16). Demo has no login,
 * so "Viewing as" picks the person (default Long Sophal). Shared links: ?emp=EMP-…&m=YYYY-MM.
 * The payslip itself is PayslipViewer (also used by My Team → person → Payslip). */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PayslipViewer } from "./payslip-viewer";

const COMPANY = "TEST FACTORY CO LTD";
const DEFAULT_EMP = "EMP-2026-0002"; // Long Sophal

export default function MyPayslip({ onBack }) {
  const navigate = useNavigate();
  const location = useLocation();
  const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [people, setPeople] = useState([]);
  const [emp, setEmp] = useState(qs.get("emp") || DEFAULT_EMP);
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetch("/api/workforce-master?status=active")
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok) throw new Error();
        const list = (j.items || []).filter((e) => e.status === "active").sort((a, b) => String(a.name_en).localeCompare(String(b.name_en)));
        setPeople(list);
        if (!list.some((p) => p.no === emp) && list.length) setEmp(list.some((p) => p.no === DEFAULT_EMP) ? DEFAULT_EMP : list[0].no);
      })
      .catch(() => setErr(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const person = people.find((p) => p.no === emp);
  const handleBack = () => (onBack ? onBack() : navigate(-1));
  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Payslip</h2>
          <div className="text-xs text-slate-400">ប័ណ្ណបើកប្រាក់ខែ · {COMPANY}</div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-slate-500">Viewing as</span>
          <select value={emp} onChange={(e) => setEmp(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 max-w-[260px]" title="Demo: pick whose payslip to see">
            {people.map((p) => <option key={p.no} value={p.no}>{p.name_en} · {p.no}</option>)}
          </select>
        </div>
      </div>
      {err && <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Could not load the people list. Reload to try again.</div>}
      {person && <PayslipViewer key={person.no} person={person} initialYm={qs.get("m")} />}
      {!person && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
    </div>
  );
}
