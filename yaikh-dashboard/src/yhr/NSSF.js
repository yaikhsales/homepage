/* YHR → NSSF Management (Gamini 2026-12-16, after the TexLink "NSSF Management" page).
 * The HR side of the National Social Security Fund; the NSSF agent (/dashboard/gov-agent/nssf)
 * does the portal work. Three tabs:
 *   Employees              — active / former staff with their NSSF number; unregistered people are
 *                            flagged (register within 3 days of starting) and sent to the agent.
 *   Monthly contributions  — per month: staff covered, contributable wage, employee 2% pension,
 *                            employer pension 2% + occupational risk 0.8% + health care 2.6%, the
 *                            month's exchange rate, KHR total, due date (15th of the next month),
 *                            Pending / Paid with the payment slip number (/api/hr-nssf-months).
 *                            Open a month for the per-person breakdown.
 *   Rates & rules          — scheme rates, the wage floor/ceiling (raised from the November 2026
 *                            period), the filing deadline and sources.
 * Wages come from the same pay profile as the payslip (payslip-viewer.js), so the payslip's NSSF
 * line and this page agree. Demo data: TEST FACTORY CO LTD.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Video, Search, Download, X, Sparkles, Bot, ShieldCheck, ShieldAlert, Users, Wallet, CalendarClock, CheckCircle2, ExternalLink } from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import { payProfileFor, slipFromProfile } from "./payslip-viewer";
import { nssfFor, nssfBounds, NSSF as RATES, DEFAULT_RATE, money, khr, r2 } from "./payroll-calc";

const COMPANY = "TEST FACTORY CO LTD";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const todayPP = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const monthEnd = (ym) => `${ym}-${String(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate()).padStart(2, "0")}`;
const nextMonth = (ym) => { const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; };
const ymLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
const daysSince = (d, t) => Math.round((Date.parse(`${t}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 864e5);
const json = (body) => ({ method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function NSSF({ onBack }) {
  const navigate = useNavigate();
  const today = todayPP();
  const [tab, setTab] = useState("employees");
  const [all, setAll] = useState(null);
  const [months, setMonths] = useState(null);
  const [status, setStatus] = useState({});
  const [err, setErr] = useState("");
  const [who, setWho] = useState("active");
  const [reg, setReg] = useState("all");
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [paying, setPaying] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const handleBack = () => (onBack ? onBack() : navigate(-1));

  const loadStatus = useCallback(() => fetch("/api/hr-nssf-months").then((r) => r.json()).then((j) => {
    if (!j?.ok) throw new Error();
    setStatus(Object.fromEntries((j.items || []).map((x) => [x.ym, x])));
  }), []);

  const load = useCallback(() => {
    setErr("");
    Promise.all([fetch("/api/workforce-master").then((r) => r.json()), loadStatus()])
      .then(([wf]) => { if (!wf?.ok) throw new Error(); setAll(wf.items || []); })
      .catch(() => setErr("Could not load staff or NSSF months."));
  }, [loadStatus]);
  useEffect(() => { load(); }, [load]);

  // Monthly contributions: the last 12 months up to this month, wage = payslip gross for that month.
  const curYm = today.slice(0, 7);
  const monthList = useMemo(() => {
    const out = []; let ym = curYm;
    for (let i = 0; i < 12; i++) { out.push(ym); const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)); ym = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; }
    return out;
  }, [curYm]);
  useEffect(() => {
    if (!all) return undefined;
    let off = false;
    (async () => {
      try {
        const active = all.filter((p) => p.status === "active");
        const res = [];
        for (const ym of monthList) {
          const end = monthEnd(ym);
          const ppl = active.filter((p) => !p.hire_date || p.hire_date <= end);
          const rows = (await Promise.all(ppl.map(async (p) => {
            const slip = slipFromProfile(await payProfileFor(p, ym));
            return slip ? { p, gross: slip.gross } : null;
          }))).filter(Boolean);
          res.push({ ym, rows });
        }
        if (!off) setMonths(res);
      } catch (e) { if (!off) setErr("Could not work out the monthly contributions."); }
    })();
    return () => { off = true; };
  }, [all, monthList]);

  const calcMonth = useCallback((m) => {
    const rate = Number(status[m.ym]?.rate || DEFAULT_RATE);
    const lines = m.rows.map(({ p, gross }) => ({ p, gross, ...nssfFor(gross, rate, m.ym) }));
    const t = lines.reduce((s, l) => ({ wage: s.wage + l.wage_khr, emp: s.emp + l.emp, er: s.er + l.er, total: s.total + l.total, khr: s.khr + l.total_khr }), { wage: 0, emp: 0, er: 0, total: 0, khr: 0 });
    const due = `${nextMonth(m.ym)}-15`;
    const st = status[m.ym]?.status === "paid" ? "paid" : m.ym >= curYm ? "open" : today > due ? "overdue" : "pending";
    return { ...m, rate, lines, n: lines.length, wage: t.wage, emp: r2(t.emp), er: r2(t.er), total: r2(t.total), khr: t.khr, due, st, rec: status[m.ym] };
  }, [status, curYm, today]);
  const monthRows = useMemo(() => (months || []).map(calcMonth), [months, calcMonth]);

  const people = useMemo(() => (all || []).filter((p) => (who === "active" ? p.status === "active" : p.status !== "active")), [all, who]);
  const depts = useMemo(() => [...new Set((all || []).map((p) => p.section).filter(Boolean))].sort(), [all]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people.filter((p) => (reg === "all" || (reg === "yes" ? !!p.nssf_no : !p.nssf_no)) && (!dept || p.section === dept)
      && (!s || `${p.name_en} ${p.name_kh} ${p.no} ${p.nssf_no || ""}`.toLowerCase().includes(s)))
      .sort((a, b) => (!!a.nssf_no - !!b.nssf_no) || String(a.hire_date || "").localeCompare(String(b.hire_date || "")));
  }, [people, reg, dept, q]);
  const counts = useMemo(() => {
    const act = (all || []).filter((p) => p.status === "active");
    const unreg = act.filter((p) => !p.nssf_no && p.hire_date && p.hire_date <= today);
    return { active: act.length, former: (all || []).length - act.length, reg: act.filter((p) => p.nssf_no).length, unreg: act.filter((p) => !p.nssf_no).length, late: unreg.filter((p) => daysSince(p.hire_date, today) > 3).length };
  }, [all, today]);
  const due = monthRows.filter((m) => m.st === "overdue" || m.st === "pending");

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    let cols, rows, name;
    if (tab === "employees") {
      cols = ["employee_no", "name_en", "name_kh", "department", "line", "position", "join_date", "nssf_no", "status"];
      rows = list.map((p) => [p.no, p.name_en, p.name_kh, p.section, p.line, p.position, p.hire_date, p.nssf_no || "", p.status].map(esc).join(","));
      name = `nssf-employees-${today}.csv`;
    } else {
      cols = ["month", "staff", "contributable_wage_khr", "employee_usd", "employer_usd", "total_usd", "rate", "total_khr", "due", "status", "receipt"];
      rows = monthRows.map((m) => [m.ym, m.n, m.wage, m.emp, m.er, m.total, m.rate, m.khr, m.due, m.st, m.rec?.receipt || ""].map(esc).join(","));
      name = `nssf-months-${today}.csv`;
    }
    const blob = new Blob(["﻿" + [cols.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = name; el.click();
  };

  const askPa = () => {
    const text = [
      `NSSF for ${COMPANY}: ${counts.active} active staff, ${counts.reg} registered, ${counts.unreg} not registered (${counts.late} more than 3 days after starting).`,
      due.length ? `Unpaid months: ${due.map((m) => `${ymLabel(m.ym)} ${khr(m.khr)} due ${m.due}${m.st === "overdue" ? " OVERDUE" : ""}`).join("; ")}.` : "All past months are paid.",
      "What should HR do first, and what does a late registration or late payment cost us?",
    ].join("\n");
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const setRate = async (ym, rate) => {
    const j = await fetch("/api/hr-nssf-months", json({ ym, rate: Number(rate) })).then((r) => r.json()).catch(() => ({}));
    if (j.ok) loadStatus(); else alert(j.error || "Could not save the rate.");
  };
  const recordNo = async (p) => {
    const no = window.prompt(`NSSF number for ${p.name_en} (${p.no})`, "");
    if (!no) return;
    const j = await fetch("/api/hr-nssf-months", json({ register: p.no, nssf_no: no })).then((r) => r.json()).catch(() => ({}));
    if (j.ok) load(); else alert(j.error || "Could not save.");
  };
  const undoPaid = async (ym) => { await fetch("/api/hr-nssf-months", json({ ym, status: "pending" })); loadStatus(); };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const th = "px-2 py-2 text-left text-[10px] font-black uppercase tracking-wide text-slate-500 whitespace-nowrap";
  const chip = (on) => `px-2.5 py-1 rounded-lg text-xs font-bold ${on ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">NSSF Management</h2>
            <div className="text-xs text-slate-400">ប.ស.ស · National Social Security Fund · {COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["employees", `Employees (${counts.active})`], ["months", "Monthly contributions"], ["rates", "Rates & rules"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {tab !== "rates" && <button onClick={exportCsv} disabled={!all} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"><Download size={15} /> CSV</button>}
          <button onClick={askPa} disabled={!all} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
          <button onClick={() => navigate("/dashboard/gov-agent/nssf")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-teal-600 text-white hover:bg-teal-700"><Bot size={15} /> NSSF agent</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3 space-y-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!all && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {all && (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              { icon: ShieldCheck, label: "Registered", value: `${counts.reg} / ${counts.active}`, sub: "active staff with an NSSF number", c: "text-emerald-600" },
              { icon: ShieldAlert, label: "Not registered", value: counts.unreg, sub: `${counts.late} past the 3-day limit`, c: counts.late ? "text-rose-600" : "text-amber-600" },
              { icon: Wallet, label: `This month (${ymLabel(curYm)})`, value: monthRows[0] ? khr(monthRows[0].khr) : "…", sub: monthRows[0] ? `${money(monthRows[0].total)} · ${monthRows[0].n} staff` : "working out", c: "text-indigo-600" },
              { icon: CalendarClock, label: "Unpaid months", value: months ? due.length : "…", sub: due.find((m) => m.st === "overdue") ? "some are overdue" : "due by the 15th", c: due.some((m) => m.st === "overdue") ? "text-rose-600" : "text-slate-800" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3">
                <k.icon size={22} className={k.c} />
                <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400 truncate">{k.label}</div><div className={`text-xl font-black truncate ${k.c}`}>{k.value}</div><div className="text-[10px] text-slate-400">{k.sub}</div></div>
              </div>
            ))}
          </div>
        )}

        {all && tab === "employees" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setWho("active")} className={chip(who === "active")}><Users size={12} className="inline mr-1" />Active {counts.active}</button>
              <button onClick={() => setWho("former")} className={chip(who === "former")}>Former {counts.former}</button>
              <span className="w-px h-5 bg-slate-200 mx-1" />
              {[["all", "All"], ["yes", "Registered"], ["no", "Not registered"]].map(([k, l]) => <button key={k} onClick={() => setReg(k)} className={chip(reg === k)}>{l}</button>)}
              <select value={dept} onChange={(e) => setDept(e.target.value)} className={`${inputCls} ml-2`}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
              <div className="relative"><Search size={13} className="absolute left-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID or NSSF no." className={`${inputCls} pl-7 w-44`} /></div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200"><tr>
                  <th className={th}>Employee</th><th className={th}>Department · line</th><th className={th}>Position</th><th className={th}>Join date</th><th className={th}>NSSF status & number</th><th className={th} />
                </tr></thead>
                <tbody>
                  {list.map((p) => {
                    const late = !p.nssf_no && p.status === "active" && p.hire_date && p.hire_date <= today && daysSince(p.hire_date, today) > 3;
                    const future = p.hire_date && p.hire_date > today;
                    return (
                      <tr key={p.no} className="border-b border-slate-100">
                        <td className="px-2 py-1.5"><div className="font-bold text-slate-800">{p.name_en}</div><div className="text-[10px] text-slate-400">{p.name_kh ? `${p.name_kh} · ` : ""}{p.no}{p.nationality && p.nationality !== "KH" ? ` · ${p.nationality}` : ""}</div></td>
                        <td className="px-2 py-1.5 text-slate-600">{p.section}{p.line ? ` · ${p.line}` : ""}</td>
                        <td className="px-2 py-1.5 text-slate-600">{p.position || "—"}</td>
                        <td className="px-2 py-1.5 text-slate-600 tabular-nums">{p.hire_date || "—"}</td>
                        <td className="px-2 py-1.5">
                          {p.nssf_no ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 px-1.5 py-0.5 font-bold"><CheckCircle2 size={12} /> {p.nssf_no}</span>
                            : future ? <span className="rounded-md bg-slate-100 text-slate-500 px-1.5 py-0.5 font-bold">Starts {p.hire_date} — register within 3 days</span>
                              : <span className={`rounded-md px-1.5 py-0.5 font-bold ${late ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>Not registered{p.hire_date && p.status === "active" ? ` · ${daysSince(p.hire_date, today)} days since start` : ""}</span>}
                        </td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap">{!p.nssf_no && p.status === "active" && <>
                          <button onClick={() => recordNo(p)} className="text-[11px] font-bold text-slate-500 hover:text-slate-800 mr-3">Record no.</button>
                          <button onClick={() => navigate("/dashboard/gov-agent/nssf")} className="text-[11px] font-bold text-teal-700 hover:underline">Register via agent →</button>
                        </>}</td>
                      </tr>
                    );
                  })}
                  {!list.length && <tr><td colSpan={6} className="text-center text-slate-400 py-6">No one matches.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {all && tab === "months" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            {!months && <div className="text-center text-slate-400 text-sm py-8">Working out 12 months of contributions…</div>}
            {months && (
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200"><tr>
                  <th className={th}>Month</th><th className={`${th} text-right`}>Staff</th><th className={`${th} text-right`}>Contributable wage</th>
                  <th className={`${th} text-right`}>Employee 2%</th><th className={`${th} text-right`}>Employer 5.4%</th><th className={`${th} text-right`}>Total USD</th>
                  <th className={`${th} text-right`}>Rate KHR</th><th className={`${th} text-right`}>Total KHR</th><th className={th}>Due</th><th className={th}>Payment</th><th className={th} />
                </tr></thead>
                <tbody>
                  {monthRows.map((m) => (
                    <tr key={m.ym} className="border-b border-slate-100 hover:bg-slate-50/60">
                      <td className="px-2 py-1.5"><button onClick={() => setOpen(m)} className="font-bold text-indigo-700 hover:underline">{ymLabel(m.ym)}</button><div className="text-[10px] text-slate-400">{m.ym}</div></td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{m.n}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">{khr(m.wage)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{money(m.emp)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{money(m.er)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-bold">{money(m.total)}</td>
                      <td className="px-2 py-1.5 text-right"><RateCell value={m.rate} disabled={m.st === "paid"} onSave={(v) => setRate(m.ym, v)} /></td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-black text-indigo-800">{khr(m.khr)}</td>
                      <td className="px-2 py-1.5 tabular-nums text-slate-600">{m.due}</td>
                      <td className="px-2 py-1.5">
                        {m.st === "paid" ? <div><span className="rounded-md bg-emerald-50 text-emerald-700 px-1.5 py-0.5 font-bold">Paid</span><div className="text-[10px] text-slate-400 mt-0.5">{m.rec?.receipt} · {String(m.rec?.paid_at || "").slice(0, 10)}</div></div>
                          : <span className={`rounded-md px-1.5 py-0.5 font-bold ${m.st === "overdue" ? "bg-rose-50 text-rose-700" : m.st === "open" ? "bg-slate-100 text-slate-500" : "bg-amber-50 text-amber-700"}`}>{m.st === "overdue" ? "Overdue" : m.st === "open" ? "Month open" : "Pending"}</span>}
                      </td>
                      <td className="px-2 py-1.5 text-right whitespace-nowrap">
                        {m.st === "paid" ? <button onClick={() => undoPaid(m.ym)} className="text-[11px] font-bold text-slate-400 hover:text-rose-600">Undo</button>
                          : m.st !== "open" && <button onClick={() => setPaying(m)} className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700">Mark paid</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {all && tab === "rates" && <Rates />}
      </div>

      {open && <MonthDetail m={open} onClose={() => setOpen(null)} />}
      {paying && <PayModal m={paying} onClose={() => setPaying(null)} onSaved={() => { setPaying(null); loadStatus(); }} />}
      {selectedVideo && <VideoViewer videoUrl={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function RateCell({ value, disabled, onSave }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  if (disabled) return <span className="tabular-nums text-slate-600">{Number(value).toLocaleString("en-US")}</span>;
  return <input value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9]/g, ""))} onBlur={() => Number(v) !== Number(value) && onSave(v)} className="w-16 rounded border border-slate-200 px-1 py-0.5 text-right text-xs tabular-nums" title="NSSF exchange rate for this month (KHR per USD)" />;
}

function MonthDetail({ m, onClose }) {
  const b = nssfBounds(m.ym);
  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-[780px] h-full bg-white shadow-xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3">
          <div><div className="font-black text-slate-800">NSSF · {ymLabel(m.ym)}</div><div className="text-[11px] text-slate-400">{m.n} staff · wage clamped to {khr(b.floor)} – {khr(b.ceiling)} · rate {m.rate.toLocaleString("en-US")} · total {khr(m.khr)} ({money(m.total)})</div></div>
          <button onClick={onClose} className="ml-auto p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0"><tr>
              {["Employee", "NSSF no.", "Gross", "Contributable (KHR)", "Employee 2%", "Pension 2%", "Risk 0.8%", "Health 2.6%", "Total"].map((h, i) => <th key={h} className={`px-2 py-2 text-[10px] font-black uppercase text-slate-500 whitespace-nowrap ${i > 1 ? "text-right" : "text-left"}`}>{h}</th>)}
            </tr></thead>
            <tbody>
              {m.lines.map((l) => (
                <tr key={l.p.no} className="border-b border-slate-100">
                  <td className="px-2 py-1"><div className="font-bold">{l.p.name_en}</div><div className="text-[10px] text-slate-400">{l.p.no} · {l.p.section}</div></td>
                  <td className="px-2 py-1 text-[11px]">{l.p.nssf_no || <span className="text-amber-600 font-bold">not registered</span>}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{money(l.gross)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{l.wage_khr.toLocaleString("en-US")}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{money(l.emp)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{money(l.pension_er)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{money(l.risk)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{money(l.health)}</td>
                  <td className="px-2 py-1 text-right tabular-nums font-bold">{money(l.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PayModal({ m, onClose, onSaved }) {
  const [receipt, setReceipt] = useState("");
  const [err, setErr] = useState("");
  const save = async () => {
    const j = await fetch("/api/hr-nssf-months", json({ ym: m.ym, status: "paid", receipt })).then((r) => r.json()).catch(() => ({}));
    if (j.ok) onSaved(); else setErr(j.error || "Could not save.");
  };
  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-[420px] rounded-2xl bg-white shadow-xl p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="font-black text-slate-800">Mark {ymLabel(m.ym)} NSSF as paid</div>
        <div className="text-xs text-slate-500">{m.n} staff · {khr(m.khr)} ({money(m.total)}) · due {m.due}. Demo only — nothing is sent to NSSF.</div>
        <label className="block"><div className="text-[11px] text-slate-500">Payment slip / receipt number</div><input autoFocus value={receipt} onChange={(e) => setReceipt(e.target.value)} maxLength={60} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" placeholder="e.g. NSSF-PAY-2026-11-0042" /></label>
        {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">{err}</div>}
        <div className="flex justify-end gap-2"><button onClick={onClose} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button><button onClick={save} disabled={!receipt.trim()} className="px-4 py-1.5 rounded-lg text-sm font-bold bg-emerald-600 text-white disabled:opacity-40">Mark paid</button></div>
      </div>
    </div>
  );
}

function Rates() {
  const pct = (n) => `${(n * 100).toFixed(1).replace(/\.0$/, "")}%`;
  const sources = [
    ["KPMG Cambodia — new minimum and ceiling contributory wages (Nov 2026)", "https://kpmg.com/kh/en/insights/2026/11/new-minimum-and-ceiling-contributory-wages-under-social-security.html"],
    ["Tilleke & Gibbins — Cambodia revises base wage levels for NSSF contributions", "https://www.tilleke.com/insights/cambodia-revises-base-wage-levels-for-social-security-fund-contributions"],
    ["Tilleke & Gibbins — national pension scheme starts", "https://www.tilleke.com/insights/cambodia-begins-implementation-of-national-pension-scheme/"],
    ["NSSF — contribution payment", "https://www.nssf.gov.kh/?p=3267"],
  ];
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <h3 className="text-xs font-black uppercase tracking-wide text-slate-600 mb-2">Schemes</h3>
        <table className="w-full text-xs">
          <thead><tr className="text-[10px] uppercase text-slate-400"><th className="text-left py-1">Scheme</th><th className="text-right">Employer</th><th className="text-right">Employee</th></tr></thead>
          <tbody>
            {[["Occupational risk · ហានិភ័យការងារ", RATES.occupational_risk, 0], ["Health care · ថែទាំសុខភាព", RATES.health_care, 0], ["Pension · សោធននិវត្តន៍", RATES.pension_employer, RATES.pension_employee]].map(([n, er, ee]) => (
              <tr key={n} className="border-t border-slate-100"><td className="py-1.5">{n}</td><td className="text-right font-bold">{pct(er)}</td><td className="text-right font-bold">{ee ? pct(ee) : "—"}</td></tr>
            ))}
            <tr className="border-t-2 border-slate-200 font-black"><td className="py-1.5">Total</td><td className="text-right">{pct(RATES.occupational_risk + RATES.health_care + RATES.pension_employer)}</td><td className="text-right">{pct(RATES.pension_employee)}</td></tr>
          </tbody>
        </table>
        <div className="text-[11px] text-slate-500 mt-2">Pension rises from 4% to 8% in total from October 2027. The employee 2% is deducted on the payslip.</div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <h3 className="text-xs font-black uppercase tracking-wide text-slate-600 mb-2">Contributable wage (per month)</h3>
        <table className="w-full text-xs">
          <thead><tr className="text-[10px] uppercase text-slate-400"><th className="text-left py-1">From</th><th className="text-right">Floor</th><th className="text-right">Ceiling</th><th className="text-right">Max employee 2%</th></tr></thead>
          <tbody>
            <tr className="border-t border-slate-100 font-bold text-indigo-800"><td className="py-1.5">Nov 2026 period (Prakas 234)</td><td className="text-right">{khr(600000)}</td><td className="text-right">{khr(1500000)}</td><td className="text-right">{khr(30000)}</td></tr>
            <tr className="border-t border-slate-100 text-slate-500"><td className="py-1.5">Before Nov 2026</td><td className="text-right">{khr(400000)}</td><td className="text-right">{khr(1200000)}</td><td className="text-right">{khr(24000)}</td></tr>
          </tbody>
        </table>
        <ul className="text-[11px] text-slate-600 mt-2 space-y-1 list-disc pl-4">
          <li>Register each new employee within 3 days of starting (the NSSF agent does it).</li>
          <li>Declare and pay by the 15th of the following month. Late payment carries interest.</li>
          <li>Each month uses its own exchange rate. Set it in Monthly contributions.</li>
        </ul>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3 xl:col-span-2">
        <h3 className="text-xs font-black uppercase tracking-wide text-slate-600 mb-2">Sources · checked 16 Dec 2026</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
          {sources.map(([l, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[11px] text-indigo-700 hover:underline"><ExternalLink size={11} /> {l}</a>)}
        </div>
        <div className="text-[10px] text-slate-400 mt-2">Training figures for the demo factory. Confirm with NSSF before filing.</div>
      </div>
    </div>
  );
}
