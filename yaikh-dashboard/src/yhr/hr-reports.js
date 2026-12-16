/* YHR → HR Reports EP01–EP05 (TexLink report pack; keys aligned with mac.tl). Demo: TEST FACTORY CO LTD, fake people.
 *   EP01 Employee Listing                 — everyone, filters; chart = headcount by department.
 *   EP02 Employee Listing (No Bank Account) — paid in cash until HR has an account number.
 *   EP03 Employee Listing with Photo      — photo cards (initials until a photo is on file).
 *   EP04 Headcount Summary                — department × male / female / foreign / contract type.
 *   EP05 Headcount Movement               — month by month: opening, joiners, leavers, closing, turnover %.
 * Each report: filters, table, chart, Excel + PDF export. Data: /api/workforce-master + /api/hr-resignations.
 * No in-page back arrow — the top bar has it.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileBarChart2, FileSpreadsheet, FileDown, Sparkles, Search } from "lucide-react";
import { COMPANY, fmt, ymLabel, initials, Card, Kpi, Bars, askHrPa, exportXlsx, exportPdf } from "./hr-ui";

const REPORTS = [
  { key: "EP01", en: "Employee Listing", km: "បញ្ជីបុគ្គលិក" },
  { key: "EP02", en: "Employee Listing (No Bank Account)", km: "បញ្ជីបុគ្គលិកគ្មានគណនីធនាគារ" },
  { key: "EP03", en: "Employee Listing with Photo", km: "បញ្ជីបុគ្គលិកមានរូបថត" },
  { key: "EP04", en: "Headcount Summary", km: "សង្ខេបចំនួនបុគ្គលិក" },
  { key: "EP05", en: "Headcount Movement", km: "ចលនាចំនួនបុគ្គលិក" },
];
const CONTRACT = { probation: "Probation", fixed: "FDC", fdc: "FDC", undefined: "UDC", udc: "UDC" };
const NAT = { KH: "Cambodian", CN: "Chinese", PH: "Filipino", LK: "Sri Lankan", MY: "Malaysian", KR: "Korean", VN: "Vietnamese" };
const ageOf = (dob, today) => (dob ? Math.floor((Date.parse(today) - Date.parse(dob)) / (365.25 * 864e5)) : "");
const ymAdd = (ym, n) => { const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const monthEnd = (ym) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).toISOString().slice(0, 10);

const LIST_COLS = (today) => [
  { key: "no", label: "ID no", w: 11 },
  { key: "name_en", label: "Name", w: 15 },
  { key: "sex", label: "Sex", w: 4 },
  { key: "age", label: "Age", w: 4, get: (r) => ageOf(r.dob, today) },
  { key: "section", label: "Department", w: 10 },
  { key: "line", label: "Line / team", w: 7 },
  { key: "position", label: "Position", w: 14 },
  { key: "hire_date", label: "Hire date", w: 9 },
  { key: "nationality", label: "Nationality", w: 8, get: (r) => NAT[r.nationality] || r.nationality },
  { key: "contract_type", label: "Contract", w: 7, get: (r) => CONTRACT[r.contract_type] || r.contract_type || "" },
  { key: "nssf_no", label: "NSSF no", w: 10 },
];

export default function HrReports() {
  const [qs, setQs] = useSearchParams();
  const rep = qs.get("r") || "EP01";
  const setRep = (r) => setQs((q) => { const n = new URLSearchParams(q); n.set("r", r); return n; }, { replace: true });
  const [wf, setWf] = useState(null);
  const [rs, setRs] = useState([]);
  const [err, setErr] = useState("");
  const [dept, setDept] = useState("");
  const [sex, setSex] = useState("");
  const [nat, setNat] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const [to, setTo] = useState(today.slice(0, 7));

  useEffect(() => {
    Promise.all([fetch("/api/workforce-master").then((r) => r.json()), fetch("/api/hr-resignations").then((r) => r.json())])
      .then(([w, r]) => { setWf(w.items || []); setRs(r.items || []); })
      .catch(() => setErr("Could not load."));
  }, []);

  const active = useMemo(() => (wf || []).filter((p) => p.status === "active" && (!p.hire_date || p.hire_date <= today)), [wf, today]);
  const depts = useMemo(() => [...new Set(active.map((p) => p.section || "Other"))].sort(), [active]);
  const nats = useMemo(() => [...new Set(active.map((p) => p.nationality || ""))].filter(Boolean).sort(), [active]);
  const filtered = useMemo(() => active.filter((p) => (!dept || p.section === dept) && (!sex || p.sex === sex) && (!nat || (nat === "foreign" ? p.nationality !== "KH" : p.nationality === nat)) && (!q || `${p.name_en} ${p.name_kh} ${p.no} ${p.position}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => `${a.section}${a.line}${a.name_en}`.localeCompare(`${b.section}${b.line}${b.name_en}`)), [active, dept, sex, nat, q]);
  const noBank = useMemo(() => filtered.filter((p) => !p.bank_no_usd && !p.bank_no_khr), [filtered]);
  const byDept = (rows) => depts.map((d) => ({ key: d, label: d, n: rows.filter((p) => (p.section || "Other") === d).length })).filter((r) => r.n).sort((a, b) => b.n - a.n);

  // EP04
  const summary = useMemo(() => depts.filter((d) => !dept || d === dept).map((d) => {
    const ps = active.filter((p) => (p.section || "Other") === d && (!sex || p.sex === sex) && (!nat || (nat === "foreign" ? p.nationality !== "KH" : p.nationality === nat)));
    const c = (f) => ps.filter(f).length;
    return { dept: d, male: c((p) => p.sex === "M"), female: c((p) => p.sex === "F"), total: ps.length, khmer: c((p) => p.nationality === "KH"), foreign: c((p) => p.nationality && p.nationality !== "KH"), probation: c((p) => p.contract_type === "probation"), fdc: c((p) => p.contract_type === "fixed" || p.contract_type === "fdc"), udc: c((p) => !p.contract_type || p.contract_type === "undefined" || p.contract_type === "udc") };
  }).filter((r) => r.total), [active, depts, dept, sex, nat]);
  const sumTotal = summary.reduce((t, r) => { Object.keys(r).forEach((k) => { if (k !== "dept") t[k] = (t[k] || 0) + r[k]; }); return t; }, { dept: "TOTAL" });

  // EP05 — population = workforce (any status) + resigned records not in the workforce.
  const movement = useMemo(() => {
    const pop = new Map();
    (wf || []).forEach((p) => pop.set(p.no, { no: p.no, dept: p.section || "Other", join: p.hire_date, left: null, sex: p.sex }));
    rs.forEach((r) => { const x = pop.get(r.employee_no) || { no: r.employee_no, dept: r.department || "Other", join: r.join_date, sex: r.sex }; x.left = r.last_day; pop.set(r.employee_no, x); });
    const all = [...pop.values()].filter((x) => x.join && (!dept || x.dept === dept) && (!sex || x.sex === sex));
    const months = Array.from({ length: 12 }, (_, i) => ymAdd(to, i - 11));
    return months.map((ym) => {
      const start = `${ym}-01`, end = monthEnd(ym);
      const opening = all.filter((x) => x.join < start && (!x.left || x.left >= start)).length;
      const joiners = all.filter((x) => x.join >= start && x.join <= end).length;
      const leavers = all.filter((x) => x.left && x.left >= start && x.left <= end).length;
      const closing = opening + joiners - leavers;
      const avg = (opening + closing) / 2;
      return { ym, month: ymLabel(ym), opening, joiners, leavers, closing, turnover: avg ? Math.round((leavers / avg) * 1000) / 10 : 0 };
    });
  }, [wf, rs, dept, sex, to]);

  const cols = useMemo(() => {
    if (rep === "EP04") return [{ key: "dept", label: "Department", w: 14 }, { key: "male", label: "Male", w: 6 }, { key: "female", label: "Female", w: 6 }, { key: "total", label: "Total", w: 6 }, { key: "khmer", label: "Cambodian", w: 7 }, { key: "foreign", label: "Foreign", w: 6 }, { key: "probation", label: "Probation", w: 7 }, { key: "fdc", label: "FDC", w: 6 }, { key: "udc", label: "UDC", w: 6 }];
    if (rep === "EP05") return [{ key: "month", label: "Month", w: 10 }, { key: "opening", label: "Opening", w: 7 }, { key: "joiners", label: "Joiners", w: 7 }, { key: "leavers", label: "Leavers", w: 7 }, { key: "closing", label: "Closing", w: 7 }, { key: "turnover", label: "Turnover %", w: 7 }];
    const base = LIST_COLS(today);
    if (rep === "EP02") return [...base.filter((c) => c.key !== "nssf_no"), { key: "pay", label: "Paid by", w: 7, get: () => "Cash" }];
    return base;
  }, [rep, today]);
  const rows = rep === "EP04" ? [...summary, sumTotal] : rep === "EP05" ? movement : rep === "EP02" ? noBank : filtered;
  const meta = REPORTS.find((r) => r.key === rep);
  const title = `${rep} ${meta.en}`;
  const filterText = [dept && `Dept ${dept}`, sex && `Sex ${sex}`, nat && `Nationality ${nat === "foreign" ? "foreign" : NAT[nat] || nat}`, rep === "EP05" && `12 months to ${ymLabel(to)}`].filter(Boolean);
  const file = `${rep}-${meta.en.replace(/[^A-Za-z]+/g, "-")}-${today}`;
  const doExport = async (kind) => {
    setBusy(kind);
    try { if (kind === "xlsx") await exportXlsx(file, title, cols, rows); else await exportPdf(file, title, cols, rows, filterText.length ? filterText : ["All staff"]); }
    finally { setBusy(""); }
  };
  const askPa = () => askHrPa(rep === "EP05"
    ? `Headcount movement at ${COMPANY}, last 12 months: ${movement.map((m) => `${m.month} +${m.joiners}/-${m.leavers}`).join(", ")}. Where is turnover too high and why?`
    : `${title} at ${COMPANY}: ${rows.length} rows${filterText.length ? ` (${filterText.join(", ")})` : ""}. Active ${active.length}, without bank account ${active.filter((p) => !p.bank_no_usd && !p.bank_no_khr).length}. What should HR check?`);

  const showFilters = (k) => !(rep === "EP05" && k === "nat");

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 text-white flex items-center justify-center shadow-sm"><FileBarChart2 size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">HR Reports</h2>
          <div className="text-xs text-slate-400">របាយការណ៍ធនធានមនុស្ស · 人事报表 · {COMPANY}</div>
        </div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {REPORTS.map((r) => (
          <button key={r.key} onClick={() => setRep(r.key)} title={`${r.en} · ${r.km}`} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${rep === r.key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{r.key}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => doExport("xlsx")} disabled={!wf || !!busy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet size={15} /> {busy === "xlsx" ? "…" : "Excel"}</button>
          <button onClick={() => doExport("pdf")} disabled={!wf || !!busy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-rose-200 text-rose-700 hover:bg-rose-50"><FileDown size={15} /> {busy === "pdf" ? "…" : "PDF"}</button>
          <button onClick={askPa} disabled={!wf} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3 space-y-3">
        {err && <div className="text-sm text-rose-600">{err}</div>}
        {!wf && !err && <div className="text-sm text-slate-400">Loading…</div>}
        {wf && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="mr-2"><div className="text-sm font-black text-slate-800">{title}</div><div className="text-[11px] text-slate-400">{meta.km} · as at {fmt(today)}</div></div>
              <select value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm bg-white"><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
              <select value={sex} onChange={(e) => setSex(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm bg-white"><option value="">Male + female</option><option value="M">Male</option><option value="F">Female</option></select>
              {showFilters("nat") && <select value={nat} onChange={(e) => setNat(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm bg-white"><option value="">All nationalities</option><option value="foreign">Foreign only</option>{nats.map((n) => <option key={n} value={n}>{NAT[n] || n}</option>)}</select>}
              {rep === "EP05" ? (
                <label className="text-xs text-slate-500 flex items-center gap-1">To month <input type="month" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-sm" /></label>
              ) : rep !== "EP04" && (
                <div className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / ID / position" className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm w-56" /></div>
              )}
              <span className="ml-auto text-xs text-slate-400">{rep === "EP04" ? `${sumTotal.total || 0} people` : `${rows.length} rows`}</span>
            </div>

            {(rep === "EP01" || rep === "EP02" || rep === "EP03") && (
              <div className="grid grid-cols-1 xl:grid-cols-4 gap-3">
                <div className="grid grid-cols-2 xl:grid-cols-1 gap-3">
                  <Kpi label={rep === "EP02" ? "Without bank account" : "Employees"} value={rows.length} tone={rep === "EP02" && rows.length ? "text-rose-600" : "text-slate-800"} sub={rep === "EP02" ? `of ${filtered.length} · paid in cash` : `${rows.filter((p) => p.sex === "F").length} female · ${rows.filter((p) => p.sex === "M").length} male`} />
                  <Kpi label={rep === "EP02" ? "Cash pay risk" : "Foreign staff"} value={rep === "EP02" ? `${filtered.length ? Math.round((rows.length / filtered.length) * 100) : 0}%` : rows.filter((p) => p.nationality !== "KH").length} sub={rep === "EP02" ? "of the filtered staff" : "need visa + work permit"} />
                </div>
                <Card title={rep === "EP02" ? "No bank account by department" : "Headcount by department"} className="xl:col-span-3">
                  <Bars rows={byDept(rows)} color={rep === "EP02" ? "bg-rose-400" : "bg-indigo-500"} onPick={(k) => setDept(dept === k ? "" : k)} />
                </Card>
              </div>
            )}

            {(rep === "EP01" || rep === "EP02") && (
              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50"><th className="px-3 py-2">#</th>{cols.map((c) => <th key={c.key} className="py-2 pr-2">{c.label}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.no} className="border-t border-slate-100">
                        <td className="px-3 py-1 text-slate-400">{i + 1}</td>
                        {cols.map((c) => <td key={c.key} className={`py-1 pr-2 ${c.key === "no" ? "font-mono" : ""} ${c.key === "name_en" ? "font-semibold text-slate-800" : ""}`}>{c.key === "name_en" ? <>{r.name_en} <span className="text-slate-400 font-normal">{r.name_kh}</span></> : c.key === "hire_date" ? fmt(r.hire_date) : String((c.get ? c.get(r) : r[c.key]) ?? "") || "—"}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!rows.length && <div className="text-xs text-slate-400 p-3">No one matches.</div>}
              </div>
            )}

            {rep === "EP03" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-2">
                {rows.map((p) => (
                  <div key={p.no} className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
                    <div className="mx-auto w-14 h-16 rounded-lg bg-indigo-50 border-2 border-indigo-200 text-indigo-600 font-black text-xl flex items-center justify-center">{initials(p.name_en)}</div>
                    <div className="mt-1.5 text-xs font-bold text-slate-800 truncate">{p.name_en}</div>
                    <div className="text-[11px] text-slate-500 truncate">{p.name_kh}</div>
                    <div className="text-[10px] font-mono text-slate-400">{p.no}</div>
                    <div className="text-[10px] text-slate-500 truncate">{p.section}{p.line ? ` · ${p.line}` : ""}</div>
                    <div className="text-[10px] text-slate-400 truncate">{p.position}</div>
                  </div>
                ))}
              </div>
            )}

            {rep === "EP04" && (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">
                <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50">{cols.map((c) => <th key={c.key} className={`py-2 ${c.key === "dept" ? "px-3" : "text-right pr-3"}`}>{c.label}</th>)}</tr></thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.dept} className={`border-t border-slate-100 ${r.dept === "TOTAL" ? "bg-slate-50 font-black" : ""}`}>
                          {cols.map((c) => <td key={c.key} className={`py-1.5 ${c.key === "dept" ? "px-3 font-semibold" : "text-right pr-3"}`}>{r[c.key] ?? 0}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Card title="Male / female by department" className="xl:col-span-2">
                  <div className="space-y-1">
                    {summary.map((r) => (
                      <div key={r.dept} className="flex items-center gap-2">
                        <span className="w-28 shrink-0 truncate text-[11px] text-slate-600">{r.dept}</span>
                        <span className="flex-1 h-3.5 bg-slate-100 rounded overflow-hidden flex" style={{ maxWidth: `${(r.total / Math.max(1, ...summary.map((x) => x.total))) * 100}%` }}>
                          <span className="block h-full bg-pink-400" style={{ width: `${(r.female / Math.max(1, r.total)) * 100}%` }} title={`${r.female} female`} />
                          <span className="block h-full bg-sky-500" style={{ width: `${(r.male / Math.max(1, r.total)) * 100}%` }} title={`${r.male} male`} />
                        </span>
                        <span className="w-8 text-right text-[11px] font-bold text-slate-700">{r.total}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-3 text-[11px] text-slate-500"><span><span className="inline-block w-2.5 h-2.5 bg-pink-400 rounded-sm mr-1" />Female {sumTotal.female || 0}</span><span><span className="inline-block w-2.5 h-2.5 bg-sky-500 rounded-sm mr-1" />Male {sumTotal.male || 0}</span></div>
                </Card>
              </div>
            )}

            {rep === "EP05" && (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">
                <Card title="Joiners vs leavers" sub="last 12 months" className="xl:col-span-3">
                  <div className="flex items-end gap-1.5 h-44 pt-2">
                    {movement.map((m) => {
                      const top = Math.max(1, ...movement.map((x) => Math.max(x.joiners, x.leavers)));
                      return (
                        <div key={m.ym} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                          <div className="flex items-end gap-0.5 h-36 w-full justify-center">
                            <div className="w-1/3 bg-emerald-500 rounded-t" style={{ height: `${(m.joiners / top) * 100}%` }} title={`${m.joiners} joiners`} />
                            <div className="w-1/3 bg-rose-400 rounded-t" style={{ height: `${(m.leavers / top) * 100}%` }} title={`${m.leavers} leavers`} />
                          </div>
                          <div className="text-[9px] text-slate-500 truncate">{m.month.slice(0, 3)} {m.ym.slice(2, 4)}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1 flex gap-3 text-[11px] text-slate-500"><span><span className="inline-block w-2.5 h-2.5 bg-emerald-500 rounded-sm mr-1" />Joiners {movement.reduce((t, m) => t + m.joiners, 0)}</span><span><span className="inline-block w-2.5 h-2.5 bg-rose-400 rounded-sm mr-1" />Leavers {movement.reduce((t, m) => t + m.leavers, 0)}</span></div>
                </Card>
                <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="text-[10px] font-black uppercase text-slate-400 bg-slate-50">{cols.map((c) => <th key={c.key} className={`py-2 ${c.key === "month" ? "px-3 text-left" : "text-right pr-3"}`}>{c.label}</th>)}</tr></thead>
                    <tbody>
                      {movement.map((m) => (
                        <tr key={m.ym} className="border-t border-slate-100">
                          <td className="px-3 py-1.5 font-semibold">{m.month}</td>
                          <td className="text-right pr-3">{m.opening}</td>
                          <td className="text-right pr-3 text-emerald-700 font-bold">+{m.joiners}</td>
                          <td className="text-right pr-3 text-rose-600 font-bold">−{m.leavers}</td>
                          <td className="text-right pr-3 font-bold">{m.closing}</td>
                          <td className={`text-right pr-3 ${m.turnover >= 5 ? "text-rose-600 font-bold" : ""}`}>{m.turnover}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
