/* YHR · Salary Bill → TOS (Tax on Salary) — Gamini 2026-12-17, demo TEST FACTORY CO LTD (fake people).
 *
 * Same setup as Payroll: pick the month; the figures ARE Payroll's — the final payment of each group (Direct p2 balance,
 * Indirect monthly), approved department lines from /api/payroll-bills, the live Payroll calc for sections not approved
 * yet — so TOS matches Payroll to the cent. ONE TOS bill for the whole company (Direct + Indirect); the chip only filters
 * what you look at.
 * Views: By name (highest TOS first, down to the tax threshold) · By department → name · By section → name (Payroll's
 * section tree) · Summary without names (band, department, section, grand total — the accountant's view).
 * "Send TOS bill to Accounting" → i Accounting → Tax & Accounting → Tax Request (TX-…), then IEWS booking and GDT filing
 * — both DEMO here (nothing is sent). API /api/tos-bills. Rules in ./tax-on-salary.js.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileSpreadsheet, Printer, Send, CheckCircle2, Circle, AlertTriangle, ExternalLink, Info, XCircle } from "lucide-react";
import { API_BILLS, COMPANY, loadMonth, buildLines, ymLabel, dLabel, atLabel, monthsAround } from "./payroll-lines";
import { tosKhr, bandOf, BANDS, DEPENDANT_KHR, THRESHOLD_KHR } from "./tax-on-salary";

const API = "/api/tos-bills";
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const k0 = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const prevYm = (d) => { const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; };
const VIEWS = [["name", "By name", "តាមឈ្មោះ"], ["dept", "By department", "តាមផ្នែក"], ["section", "By section", "តាមក្រុម"], ["summary", "Summary", "សង្ខេប"]];
const GROUPS = [["all", "All"], ["direct", "Direct"], ["indirect", "Indirect"]];
const STEPS = [["Draft", "សេចក្តីព្រាង"], ["Sent to Accounting", "ផ្ញើទៅគណនេយ្យ"], ["Accounting verified", "គណនេយ្យផ្ទៀងផ្ទាត់"], ["Booked in IEWS (demo)", "កត់ក្នុង IEWS"], ["Filed on GDT (demo)", "ដាក់ជូន GDT"]];
const ACCT_OK = ["verified", "approved", "paid"];
const bandLabel = (rate) => (rate === 0 ? "0%" : `${rate * 100}%`);
const BAND_ROWS = BANDS.map(([upper, rate], i) => ({ rate, from: i ? BANDS[i - 1][0] + 1 : 0, upper }));
const secOf = (l) => (l.sub && l.sub !== l.dept_name ? `${l.dept_name} › ${l.sub}` : l.dept_name);

/** One TOS row from a Payroll line — the same base Payroll taxes (yhr/payroll-calc.js). */
function tosRow(l, rate) {
  const wageKhr = (Number(l.gross || 0) - Number(l.absence_ded || 0) - Number(l.late_ded || 0) - Number(l.unpaid_ded || 0)) * rate;
  const baseKhr = Math.max(0, wageKhr - Number(l.nssf_emp || 0) * rate);
  const deps = Number(l.dependants) || 0;
  const taxable = Math.max(0, baseKhr - deps * DEPENDANT_KHR);
  const tKhr = Number(l.tos_khr ?? tosKhr(baseKhr, deps));
  const foreign = !!l.nationality && l.nationality !== "KH";
  return {
    no: l.employee_no, name: l.name_en || l.employee_no, name_kh: l.name_kh || "", group: l.group, dept: l.dept_name || "—", sub: l.sub || "", sec: secOf(l),
    position: l.position || "", gross: r2(l.gross), nssf: r2(l.nssf_emp), base_khr: Math.round(baseKhr), deps, dep_khr: deps * DEPENDANT_KHR, taxable_khr: Math.round(taxable),
    band: bandOf(taxable).rate, tos_khr: tKhr, tos: r2(l.tos), foreign, nationality: l.nationality || "KH", status: l._status || "approved",
  };
}
const sum = (rows, k) => rows.reduce((s, r) => s + (Number(r[k]) || 0), 0);
function totalsOf(rows) {
  return { people: rows.length, payers: rows.filter((r) => r.tos_khr > 0).length, gross: r2(sum(rows, "gross")), base_khr: Math.round(sum(rows, "taxable_khr")), tos_khr: Math.round(sum(rows, "tos_khr")), tos: r2(sum(rows, "tos")) };
}
function groupRows(rows, key) {
  const m = new Map();
  rows.forEach((r) => { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
  return [...m.entries()].map(([name, rs]) => ({ name, rows: rs, t: totalsOf(rs) })).sort((a, b) => b.t.tos_khr - a.t.tos_khr || b.t.gross - a.t.gross || String(a.name).localeCompare(String(b.name)));
}

export default function TaxOnSalary() {
  const navigate = useNavigate();
  const [ym, setYm] = useState(() => prevYm(ppToday()));
  const [view, setView] = useState("name");
  const [grp, setGrp] = useState("all");
  const [data, setData] = useState(null); // { rows, rate, pending: [dept], bill }
  const [tb, setTb] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const loadBill = useCallback((m) => fetch(`${API}?ym=${m}`).then((r) => r.json()).then((d) => { if (d.ok) setTb(d); }), []);
  useEffect(() => {
    let off = false;
    setErr(""); setData(null); setTb(null); setMsg("");
    (async () => {
      const bill = await fetch(`${API_BILLS}?ym=${ym}`).then((r) => r.json());
      if (!bill.ok) throw new Error(bill.error || "Payroll did not answer.");
      const finals = bill.payments.filter((p) => p.period !== "p1"); // TOS is on the month's full pay: Direct p2, Indirect m
      const [ctx, ...appr] = await Promise.all([loadMonth(ym), ...finals.map((p) => fetch(`${API_BILLS}?ym=${ym}&key=${encodeURIComponent(p.key)}&lines=1`).then((r) => r.json()).catch(() => null))]);
      const rate = Number(bill.settings?.rate) || 4100;
      const lines = []; const pending = new Set();
      finals.forEach((p, i) => {
        const runBy = new Map(p.depts.map((d) => [d.dept, d.status]));
        (appr[i]?.lines || []).forEach((l) => lines.push({ ...l, group: p.group, _status: "approved" }));
        buildLines(ctx, p.group, p.period, bill.settings).forEach((l) => {
          const st = runBy.get(l.dept_name);
          if (st === "approved") return;
          pending.add(`${p.group === "direct" ? "Direct" : "Indirect"} · ${l.dept_name}`);
          lines.push({ ...l, _status: st || "draft" });
        });
      });
      const rows = lines.map((l) => tosRow(l, rate)).sort((a, b) => b.tos_khr - a.tos_khr || b.taxable_khr - a.taxable_khr || a.name.localeCompare(b.name));
      if (!off) setData({ rows, rate, pending: [...pending].sort() });
    })().catch((e) => !off && setErr(`Could not load TOS — ${e.message}`));
    loadBill(ym);
    return () => { off = true; };
  }, [ym, loadBill]);

  const rate = data?.rate || 4100;
  const all = useMemo(() => data?.rows || [], [data]);
  const rows = useMemo(() => (grp === "all" ? all : all.filter((r) => r.group === grp)), [all, grp]);
  const T = useMemo(() => totalsOf(rows), [rows]);
  const billT = useMemo(() => ({ ...totalsOf(all), rate, direct_tos: r2(sum(all.filter((r) => r.group === "direct"), "tos")), indirect_tos: r2(sum(all.filter((r) => r.group === "indirect"), "tos")) }), [all, rate]);
  const byDept = useMemo(() => groupRows(rows, "dept"), [rows]);
  const bySec = useMemo(() => groupRows(rows, "sec"), [rows]);
  const byBand = useMemo(() => BAND_ROWS.map((b) => { const rs = rows.filter((r) => r.band === b.rate); return { ...b, rows: rs, t: totalsOf(rs) }; }).reverse(), [rows]);
  const thrUsd = THRESHOLD_KHR / rate;

  // ---- bill status
  const item = tb?.item, acct = tb?.acct;
  const rejected = acct?.status === "rejected";
  const step = !item || item.status !== "sent" || rejected ? 0 : item.gdt ? 4 : item.iews ? 3 : ACCT_OK.includes(acct?.status) ? 2 : 1;
  const canSend = data && !data.pending.length && all.length && (step === 0);
  const changed = item?.status === "sent" && !rejected && item.totals && Math.round(item.totals.tos_khr) !== billT.tos_khr;
  const post = async (body) => {
    setBusy(true); setMsg("");
    try {
      const d = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ym, by: "Sok Dara (Payroll clerk)", ...body }) }).then((r) => r.json());
      if (!d.ok) setMsg(d.error || "Not saved."); else setTb((x) => ({ ...(x || {}), item: d.item, acct: d.acct }));
    } catch (e) { setMsg("Network problem — try again."); }
    setBusy(false);
  };

  // ---- exports (current view, current filter)
  const sheet = () => {
    const H = ["Employee no", "Name", "Group", "Department", "Section", "Gross salary $", "NSSF (employee) $", "TOS base ៛", "Spouse/children", "Allowance ៛", "Taxable ៛", "Band", "TOS ៛", "TOS $", "Foreign"];
    const line = (r) => [r.no, r.name, r.group, r.dept, r.sub, r.gross, r.nssf, r.base_khr, r.deps, r.dep_khr, r.taxable_khr, bandLabel(r.band), r.tos_khr, r.tos, r.foreign ? `${r.nationality} — resident scale` : ""];
    const tot = (label, t) => [label, "", "", "", "", t.gross, "", "", "", "", t.base_khr, "", t.tos_khr, t.tos, `${t.payers}/${t.people} pay TOS`];
    if (view === "name") return [H, ...rows.map(line), tot("TOTAL", T)];
    if (view === "dept" || view === "section") return [H, ...(view === "dept" ? byDept : bySec).flatMap((g) => [tot(g.name, g.t), ...g.rows.map(line)]), tot("TOTAL", T)];
    const S = ["", "People", "Pay TOS", "Gross salary $", "Taxable ៛", "TOS ៛", "TOS $"];
    const sl = (n, t) => [n, t.people, t.payers, t.gross, t.base_khr, t.tos_khr, t.tos];
    return [["By band", ...S.slice(1)], ...byBand.map((b) => sl(`${bandLabel(b.rate)} · ${k0(b.from)}–${b.upper === Infinity ? "" : k0(b.upper)} ៛`, b.t)), [],
      ["By department", ...S.slice(1)], ...byDept.map((g) => sl(g.name, g.t)), [],
      ["By section", ...S.slice(1)], ...bySec.map((g) => sl(g.name, g.t)), [], sl("GRAND TOTAL", T)];
  };
  const fileBase = `TOS-${ym}-${view}${grp === "all" ? "" : `-${grp}`}`;
  const excel = async () => {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([[`${COMPANY} — Tax on Salary ${ymLabel(ym)} · ${VIEWS.find((v) => v[0] === view)[1]} · ${grp} · rate ${rate} ៛/$ · demo data`], [], ...sheet()]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "TOS"); XLSX.writeFile(wb, `${fileBase}.xlsx`);
  };
  const pdf = () => {
    const w = window.open("", "_blank"); if (!w) { alert("Allow pop-ups to print."); return; }
    const aoa = sheet(); const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const fmt = (v) => (typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 2 }) : esc(v));
    w.document.write(`<html><head><title>${fileBase}</title><style>body{font:11px Arial;margin:16px}h1{font-size:15px;margin:0}div.s{color:#555;margin:2px 0 8px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:2px 4px;text-align:right}td:nth-child(-n+5),th:nth-child(-n+5){text-align:left}tr.h td{font-weight:bold;background:#f1f5f9}</style></head><body>
      <h1>${COMPANY} — Tax on Salary (TOS) · ${ymLabel(ym)}</h1><div class="s">${VIEWS.find((v) => v[0] === view)[1]} · ${grp === "all" ? "Direct + Indirect" : grp} · rate ${rate} ៛/$ · tax starts above KHR ${k0(THRESHOLD_KHR)} taxable (≈ ${usd(thrUsd)}) · ${item?.tx_no ? `Tax Request ${item.tx_no} · ` : ""}due ${tb?.due || ""} · printed ${ppToday()} · demo data</div>
      <table>${aoa.map((r, i) => `<tr class="${i === 0 || /^(TOTAL|GRAND|By )/.test(String(r[0])) || (view !== "name" && view !== "summary" && r[1] === "") ? "h" : ""}">${r.map((c) => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</table>
      <p style="margin-top:16px">Prepared (Payroll) ____________ &nbsp; Checked (HR) ____________ &nbsp; Verified (Accounting) ____________</p><script>setTimeout(()=>print(),300)</script></body></html>`);
    w.document.close();
  };

  const months = monthsAround(ppToday());
  const Num = ({ v, cls = "" }) => <td className={`px-2 py-1 text-right tabular-nums ${cls}`}>{v}</td>;
  const head = (
    <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-200 bg-slate-50 sticky top-0">
      <th className="px-2 py-1.5 text-left w-8">#</th><th className="px-2 text-left">Name</th><th className="px-2 text-left">Department · section</th>
      <th className="px-2 text-right">Salary $</th><th className="px-2 text-right">NSSF $</th><th className="px-2 text-right">TOS base ៛</th>
      <th className="px-2 text-right" title="Spouse and children allowance, KHR 150,000 each">Spouse/children</th><th className="px-2 text-right">Band</th>
      <th className="px-2 text-right">TOS ៛</th><th className="px-2 text-right">TOS $</th><th className="px-2 text-left">Resident</th>
    </tr>
  );
  const Row = ({ r, i }) => (
    <tr className={`border-b border-slate-100 ${r.tos_khr > 0 ? "" : "text-slate-400"}`}>
      <td className="px-2 py-1 text-[10px] text-slate-400">{i + 1}</td>
      <td className="px-2 py-1"><div className={`font-bold ${r.tos_khr > 0 ? "text-slate-800" : ""}`}>{r.name}</div><div className="text-[10px] text-slate-400">{r.no}{r.status !== "approved" && <span className="ml-1 text-amber-600">· {r.status}</span>}</div></td>
      <td className="px-2 py-1 text-[11px]">{r.dept}{r.sub && r.sub !== r.dept ? <span className="text-slate-400"> › {r.sub}</span> : null}</td>
      <Num v={usd(r.gross)} /><Num v={usd(r.nssf)} /><Num v={k0(r.base_khr)} />
      <Num v={r.deps ? `${r.deps} · −${k0(r.dep_khr)}` : "0"} cls="text-slate-500" />
      <Num v={<span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${r.band >= 0.15 ? "bg-violet-100 text-violet-700" : r.band >= 0.1 ? "bg-teal-100 text-teal-700" : r.band > 0 ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500"}`}>{bandLabel(r.band)}</span>} />
      <Num v={k0(r.tos_khr)} cls={r.tos_khr > 0 ? "font-bold text-slate-800" : ""} /><Num v={usd(r.tos)} cls={r.tos_khr > 0 ? "font-bold text-teal-700" : ""} />
      <td className="px-2 py-1 text-[10px]">{r.foreign ? <span className="rounded bg-amber-50 text-amber-700 px-1.5 py-0.5 font-bold" title="Non-residents pay a flat 20%. A foreigner in Cambodia 182+ days in the year is a resident — Payroll uses the resident scale.">{r.nationality} · 20% if non-resident</span> : "KH"}</td>
    </tr>
  );
  const Threshold = ({ n }) => (
    <tr><td colSpan={11} className="px-2 py-1 bg-amber-50 border-y-2 border-amber-300 text-[11px] font-bold text-amber-800">
      Tax threshold — taxable base KHR {k0(THRESHOLD_KHR)} (≈ {usd(thrUsd)} at {rate} ៛/$). Everyone below this line pays no TOS · {n} people
    </td></tr>
  );
  const List = ({ rs, start = 0 }) => {
    const cut = rs.findIndex((r) => r.tos_khr <= 0);
    return rs.map((r, i) => <React.Fragment key={r.no}>{i === cut && <Threshold n={rs.length - cut} />}<Row r={r} i={start + i} /></React.Fragment>);
  };
  const GroupHead = ({ g }) => (
    <tr className="bg-slate-100 border-y border-slate-200"><td colSpan={3} className="px-2 py-1 text-xs font-black text-slate-800">{g.name} <span className="font-normal text-slate-500">· {g.t.payers} of {g.t.people} pay TOS</span></td>
      <Num v={usd(g.t.gross)} cls="font-bold" /><td /><Num v={k0(g.t.base_khr)} cls="text-slate-500" /><td /><td /><Num v={k0(g.t.tos_khr)} cls="font-black" /><Num v={usd(g.t.tos)} cls="font-black text-teal-700" /><td /></tr>
  );
  const SumTable = ({ title, items, nameOf }) => (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3 py-1.5 text-xs font-black border-b border-slate-100">{title}</div>
      <table className="w-full text-xs"><thead><tr className="text-[10px] uppercase text-slate-400 bg-slate-50"><th className="px-2 py-1 text-left"></th><th className="px-2 text-right">People</th><th className="px-2 text-right">Pay TOS</th><th className="px-2 text-right">Gross $</th><th className="px-2 text-right">Taxable ៛</th><th className="px-2 text-right">TOS ៛</th><th className="px-2 text-right">TOS $</th></tr></thead>
        <tbody>{items.map((g, i) => <tr key={i} className="border-t border-slate-100"><td className="px-2 py-1">{nameOf(g)}</td><Num v={g.t.people} /><Num v={g.t.payers} /><Num v={usd(g.t.gross)} /><Num v={k0(g.t.base_khr)} /><Num v={k0(g.t.tos_khr)} cls="font-bold" /><Num v={usd(g.t.tos)} cls="font-bold text-teal-700" /></tr>)}
          <tr className="border-t-2 border-slate-300 font-black"><td className="px-2 py-1">Total</td><Num v={T.people} /><Num v={T.payers} /><Num v={usd(T.gross)} /><Num v={k0(T.base_khr)} /><Num v={k0(T.tos_khr)} /><Num v={usd(T.tos)} cls="text-teal-700" /></tr></tbody></table>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <div className="mr-2"><div className="text-base font-black text-teal-700 leading-tight">TOS · Tax on Salary</div><div className="text-[10px] text-slate-400">ពន្ធលើប្រាក់បៀវត្ស · 工资税 · {COMPANY}</div></div>
        <select value={ym} onChange={(e) => setYm(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-bold bg-white">{months.map((m) => <option key={m} value={m}>{ymLabel(m)}</option>)}</select>
        <div className="flex rounded-lg border border-slate-200 overflow-hidden">{GROUPS.map(([k, l]) => <button key={k} onClick={() => setGrp(k)} className={`px-2.5 py-1.5 text-xs font-bold ${grp === k ? "bg-teal-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}</div>
        <div className="flex gap-1 ml-1">{VIEWS.map(([k, l, km]) => <button key={k} onClick={() => setView(k)} title={km} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${view === k ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>)}</div>
        <div className="ml-auto flex gap-1.5">
          <button onClick={excel} disabled={!data} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet size={14} /> Excel</button>
          <button onClick={pdf} disabled={!data} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"><Printer size={14} /> PDF</button>
        </div>
      </div>

      {data && (
        <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-slate-50 shrink-0 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex items-baseline gap-2"><span className="text-[10px] font-bold uppercase text-slate-400">TOS bill {ymLabel(ym)}</span><span className="text-xl font-black text-teal-700 tabular-nums">៛ {k0(billT.tos_khr)}</span><span className="text-sm font-bold text-slate-600">{usd(billT.tos)}</span></div>
          <div className="text-[11px] text-slate-500 leading-tight">{billT.payers} of {billT.people} staff pay TOS · Direct {usd(billT.direct_tos)} · Indirect {usd(billT.indirect_tos)}<br />rate {rate} ៛/$ · due {tb?.due ? dLabel(tb.due) + " " + tb.due.slice(0, 4) : "25th next month"} · one bill, Direct + Indirect</div>
          <div className="flex items-center gap-1">
            {STEPS.map(([en, km], i) => (
              <React.Fragment key={en}>
                {i > 0 && <span className="w-3 h-px bg-slate-300" />}
                <span title={km} className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${i < step ? "bg-emerald-100 text-emerald-700" : i === step ? "bg-teal-600 text-white" : "bg-white border border-slate-200 text-slate-400"}`}>
                  {i < step ? <CheckCircle2 size={11} /> : <Circle size={11} />}{en}
                </span>
              </React.Fragment>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {step === 0 && <button onClick={() => post({ action: "send", totals: billT })} disabled={!canSend || busy} title={data.pending.length ? "Every Payroll section must be approved first" : ""} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-teal-600 text-white disabled:opacity-40"><Send size={14} /> Send TOS bill to Accounting</button>}
            {step === 2 && <button onClick={() => post({ action: "iews" })} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white">Book in IEWS (demo)</button>}
            {step === 3 && <button onClick={() => post({ action: "gdt" })} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white">File on GDT (demo)</button>}
            {item?.tx_no && <button onClick={() => navigate("/dashboard/submenu/accountant")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-violet-200 text-violet-700 hover:bg-violet-50"><ExternalLink size={13} /> {item.tx_no} · {acct?.status || "—"}</button>}
          </div>
          <div className="w-full flex flex-wrap gap-x-4 gap-y-0.5 text-[11px]">
            {data.pending.length > 0 && <span className="text-amber-700 flex items-center gap-1"><AlertTriangle size={12} /> {data.pending.length} Payroll section(s) not approved yet — draft figures: {data.pending.slice(0, 4).join(", ")}{data.pending.length > 4 ? "…" : ""}. Sending needs every section approved.</span>}
            {step === 1 && <span className="text-slate-600 flex items-center gap-1"><Info size={12} /> Waiting for Accounting: i Accounting → Tax &amp; Accounting → Verify Request ({item.tx_no}).</span>}
            {rejected && <span className="text-rose-700 flex items-center gap-1"><XCircle size={12} /> Accounting rejected {item.tx_no} — fix and send again.</span>}
            {changed && <span className="text-amber-700 flex items-center gap-1"><AlertTriangle size={12} /> Payroll changed after sending: sent ៛ {k0(item.totals.tos_khr)}, now ៛ {k0(billT.tos_khr)}.</span>}
            {item?.iews && <span className="text-indigo-700">IEWS {item.iews.ref} · {atLabel(item.iews.at)}</span>}
            {item?.gdt && <span className="text-indigo-700">GDT {item.gdt.ref} · {atLabel(item.gdt.at)}</span>}
            <span className="text-slate-400">Demo: → IEWS accounting (demo) → GDT filing — nothing is sent to IEWS or GDT.</span>
            {msg && <span className="text-rose-700">{msg}</span>}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-2">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading Payroll for {ymLabel(ym)}…</div>}
        {data && view !== "summary" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-xs">
              <thead>{head}</thead>
              <tbody>
                {view === "name" && <List rs={rows} />}
                {view !== "name" && (view === "dept" ? byDept : bySec).map((g) => <React.Fragment key={g.name}><GroupHead g={g} /><List rs={g.rows} /></React.Fragment>)}
                <tr className="border-t-2 border-slate-300 bg-slate-50 font-black"><td colSpan={3} className="px-2 py-1.5">Total {grp === "all" ? "· Direct + Indirect" : `· ${grp}`} · {T.payers} of {T.people} pay TOS</td><Num v={usd(T.gross)} /><td /><td /><td /><td /><Num v={k0(T.tos_khr)} /><Num v={usd(T.tos)} cls="text-teal-700" /><td /></tr>
              </tbody>
            </table>
          </div>
        )}
        {data && view === "summary" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
            <SumTable title="By band (monthly taxable base)" items={byBand} nameOf={(b) => <span><b>{bandLabel(b.rate)}</b> <span className="text-slate-400">៛ {k0(b.from)} – {b.upper === Infinity ? "above" : k0(b.upper)}</span></span>} />
            <div className="rounded-xl border border-teal-200 bg-white p-3 text-xs space-y-1">
              <div className="text-sm font-black text-teal-700">Grand total · {ymLabel(ym)}{grp !== "all" ? ` · ${grp}` : ""}</div>
              <div className="text-2xl font-black tabular-nums">៛ {k0(T.tos_khr)} <span className="text-base text-slate-500">{usd(T.tos)}</span></div>
              <div className="text-slate-600">{T.payers} of {T.people} staff pay TOS · gross pay {usd(T.gross)} · taxable ៛ {k0(T.base_khr)}</div>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">Resident scale: 0% to ៛1.5M · 5% to ៛2M · 10% to ៛8.5M · 15% to ៛12.5M · 20% above. Spouse / child allowance ៛{k0(DEPENDANT_KHR)} each. Non-residents 20% flat. TOS base = pay after absence / late / unpaid − NSSF employee pension (as Payroll).</div>
              <div className="text-[10px] text-slate-400">Source: <a className="text-indigo-700 hover:underline" href="https://taxsummaries.pwc.com/cambodia/individual/taxes-on-personal-income" target="_blank" rel="noopener noreferrer">PwC Worldwide Tax Summaries — Cambodia</a> · Instruction 017 MEF (27 Dec 2022). Training figures — confirm with the tax agent before filing.</div>
            </div>
            <SumTable title="By department" items={byDept} nameOf={(g) => g.name} />
            <SumTable title="By section" items={bySec} nameOf={(g) => g.name} />
          </div>
        )}
      </div>
    </div>
  );
}
