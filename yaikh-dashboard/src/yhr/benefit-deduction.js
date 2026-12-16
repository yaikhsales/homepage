/* YHR → Benefit & Deduction Entry (Gamini 2026-12-16, after the TexLink admin page of the
 * same name). One month at a time, two tabs:
 *   Manual adjustments — the one-off entries payroll needs this month: one-time bonus, retro pay
 *                        (hours), mid-month advance, other deduction, unpaid hours, union fees 1–3,
 *                        with a note. Saved per person (/api/hr-pay-adjustments); payroll and the
 *                        payslip pick them up (payroll-calc.js).
 *   Contract benefits  — what each person gets every month from their benefit profile: basic,
 *                        attendance, seniority, transport, meal, rice. Grey = the job title's
 *                        standard, blue = a personal change made in Benefit Profile (changes are made
 *                        there, not here — TexLink edits contract benefits in two places).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Video, Search, Download, X, Sparkles, Pencil, Gift, MinusCircle, Users, ExternalLink } from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import { latestProfiles, money, r2 } from "./payroll-calc";

const COMPANY = "TEST FACTORY CO LTD";
const nowYm = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
const lastDay = (ym) => `${ym}-${String(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate()).padStart(2, "0")}`;
const FIELDS = [
  { k: "one_time_bonus", en: "One-time bonus", km: "ប្រាក់រង្វាន់", unit: "$", add: true },
  { k: "retro_hours", en: "Retro pay", km: "ប្រាក់ប៉ូវម៉ោង", unit: "h", add: true, hint: "hours paid back at basic ÷ 208" },
  { k: "mid_advance", en: "Mid-month advance", km: "ប្រាក់ខ្ចីពាក់កណ្តាលខែ", unit: "$", hint: "taken off the final salary" },
  { k: "other_deduction", en: "Other deduction", km: "កាត់ប្រាក់ផ្សេងៗ", unit: "$" },
  { k: "unpaid_hours", en: "Unpaid hours", km: "ម៉ោងគ្មានប្រាក់ឈ្នួល", unit: "h", hint: "docked at basic ÷ 208" },
  { k: "union_fee_1", en: "Union fee 1", km: "វិភាគទានសហជីព ១", unit: "$" },
  { k: "union_fee_2", en: "Union fee 2", km: "វិភាគទានសហជីព ២", unit: "$" },
  { k: "union_fee_3", en: "Union fee 3", km: "វិភាគទានសហជីព ៣", unit: "$" },
];
const BEN = [
  { k: "base_salary_usd", en: "Basic", field: "basic" },
  { k: "attendance_bonus_usd", en: "Attendance", field: "allowance:attendance" },
  { k: "seniority_usd", en: "Seniority" },
  { k: "transport_usd", en: "Transport & housing", field: "allowance:transport" },
  { k: "meal_usd", en: "Meal", field: "allowance:meal" },
  { k: "rice_allowance_usd", en: "Rice" },
];
const fmt = (f, v) => (!v ? "—" : f.unit === "h" ? `${v} h` : money(v));

export default function BenefitDeduction({ onBack }) {
  const navigate = useNavigate();
  const [ym, setYm] = useState(nowYm());
  const [tab, setTab] = useState("manual");
  const [people, setPeople] = useState(null);
  const [prof, setProf] = useState(new Map());
  const [adj, setAdj] = useState(new Map());
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [onlyEntries, setOnlyEntries] = useState(false);
  const [edit, setEdit] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const handleBack = () => (onBack ? onBack() : navigate(-1));

  const load = useCallback(() => {
    setErr("");
    Promise.all([
      fetch("/api/workforce-master?status=active").then((r) => r.json()),
      fetch(`/api/benefit-profiles?month=${ym}`).then((r) => r.json()),
      fetch(`/api/hr-pay-adjustments?ym=${ym}`).then((r) => r.json()),
    ])
      .then(([wf, bp, ad]) => {
        if (!wf?.ok || !bp?.ok || !ad?.ok) throw new Error();
        const end = lastDay(ym);
        setPeople((wf.items || []).filter((p) => p.status === "active" && (!p.hire_date || p.hire_date <= end))
          .sort((a, b) => String(a.section).localeCompare(String(b.section)) || String(a.line || "").localeCompare(String(b.line || "")) || String(a.name_en).localeCompare(String(b.name_en))));
        setProf(latestProfiles(bp.items));
        setAdj(new Map((ad.items || []).map((x) => [x.employee_no, x])));
      })
      .catch(() => setErr("Could not load staff, benefit profiles or this month's entries."));
  }, [ym]);
  useEffect(() => { setPeople(null); load(); }, [load]);

  const depts = useMemo(() => [...new Set((people || []).map((p) => p.section).filter(Boolean))].sort(), [people]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (people || []).filter((p) => (!dept || p.section === dept) && (!onlyEntries || adj.has(p.no))
      && (!s || `${p.name_en} ${p.name_kh} ${p.no} ${p.position}`.toLowerCase().includes(s)));
  }, [people, q, dept, onlyEntries, adj]);
  const stats = useMemo(() => {
    let add = 0, ded = 0;
    adj.forEach((a) => { add += Number(a.one_time_bonus || 0); ded += Number(a.other_deduction || 0) + Number(a.mid_advance || 0) + Number(a.union_fee_1 || 0) + Number(a.union_fee_2 || 0) + Number(a.union_fee_3 || 0); });
    const personal = (people || []).filter((p) => (prof.get(p.no)?.personal_applied || []).length).length;
    return { n: adj.size, add: r2(add), ded: r2(ded), personal };
  }, [adj, people, prof]);

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const cols = tab === "manual" ? ["employee_no", "name_en", "department", "line", ...FIELDS.map((f) => f.k), "note"] : ["employee_no", "name_en", "department", "line", ...BEN.map((b) => b.k), "personal_changes"];
    const rows = list.map((p) => {
      const a = adj.get(p.no) || {}, b = prof.get(p.no) || {};
      return cols.map((c) => esc(c === "name_en" ? p.name_en : c === "department" ? p.section : c === "line" ? p.line : c === "employee_no" ? p.no : c === "personal_changes" ? (b.personal_applied || []).map((x) => `${x.field}: ${x.from}→${x.to}`).join("; ") : tab === "manual" ? a[c] ?? "" : b[c] ?? "")).join(",");
    });
    const blob = new Blob(["﻿" + [cols.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = `${tab === "manual" ? "adjustments" : "contract-benefits"}-${ym}.csv`; el.click();
  };

  const askPa = () => {
    const lines = [...adj.values()].slice(0, 30).map((a) => {
      const p = (people || []).find((x) => x.no === a.employee_no);
      return `- ${p?.name_en || a.employee_no}: ${FIELDS.filter((f) => a[f.k]).map((f) => `${f.en} ${fmt(f, a[f.k])}`).join(", ")}${a.note ? ` (${a.note})` : ""}`;
    });
    const text = `Benefit & Deduction Entry for ${ym} (${COMPANY}): ${stats.n} people have manual entries — bonuses ${money(stats.add)}, deductions/advances ${money(stats.ded)}. ${stats.personal} people have personal pay changes in force.\n${lines.join("\n")}\nCheck these before payroll: anything unusual, missing, or that needs a note?`;
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const th = "px-2 py-2 text-left text-[10px] font-black uppercase tracking-wide text-slate-500 whitespace-nowrap";

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Benefit & Deduction Entry</h2>
            <div className="text-xs text-slate-400">ការបញ្ចូលប្រាក់ឧបត្ថម្ភ និងប្រាក់កាត់ · {COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["manual", `Manual adjustments (${adj.size})`], ["contract", "Contract benefits"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        <input type="month" value={ym} onChange={(e) => e.target.value && setYm(e.target.value)} className={`${inputCls} ml-2`} />
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={inputCls}>
          <option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <div className="relative"><Search size={13} className="absolute left-2 top-2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ID" className={`${inputCls} pl-7 w-40`} /></div>
        {tab === "manual" && <label className="flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={onlyEntries} onChange={(e) => setOnlyEntries(e.target.checked)} /> Only with entries</label>}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={exportCsv} disabled={!people} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50"><Download size={15} /> CSV</button>
          <button onClick={askPa} disabled={!people} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3 space-y-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={load} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!people && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {people && (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              { icon: Users, label: "People this month", value: people.length, sub: "active, joined by month end", c: "text-slate-800" },
              { icon: Pencil, label: "With manual entries", value: stats.n, sub: "saved for payroll", c: "text-indigo-600" },
              { icon: Gift, label: "Bonuses", value: money(stats.add), sub: "one-time, this month", c: "text-emerald-600" },
              { icon: MinusCircle, label: "Deductions & advances", value: money(stats.ded), sub: "other + union + mid-month", c: "text-rose-600" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3">
                <k.icon size={22} className={k.c} />
                <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-xl font-black truncate ${k.c}`}>{k.value}</div><div className="text-[10px] text-slate-400">{k.sub}</div></div>
              </div>
            ))}
          </div>
        )}

        {people && tab === "manual" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0"><tr>
                <th className={th}>Employee</th>
                {FIELDS.slice(0, 5).map((f) => <th key={f.k} className={`${th} text-right`}><div>{f.km}</div><div>{f.en}</div></th>)}
                <th className={`${th} text-right`}><div>សហជីព</div><div>Union fees</div></th>
                <th className={th}>Note</th><th className={th} />
              </tr></thead>
              <tbody>
                {list.map((p) => {
                  const a = adj.get(p.no);
                  const union = a ? r2(Number(a.union_fee_1 || 0) + Number(a.union_fee_2 || 0) + Number(a.union_fee_3 || 0)) : 0;
                  return (
                    <tr key={p.no} onClick={() => setEdit(p)} className={`border-b border-slate-100 cursor-pointer hover:bg-indigo-50/50 ${a ? "bg-amber-50/40" : ""}`}>
                      <td className="px-2 py-1.5"><div className="font-bold text-slate-800">{p.name_en}</div><div className="text-[10px] text-slate-400">{p.no} · {p.section}{p.line ? ` · ${p.line}` : ""}</div></td>
                      {FIELDS.slice(0, 5).map((f) => <td key={f.k} className={`px-2 py-1.5 text-right tabular-nums ${a?.[f.k] ? (f.add ? "font-bold text-emerald-700" : "font-bold text-rose-600") : "text-slate-300"}`}>{fmt(f, a?.[f.k])}</td>)}
                      <td className={`px-2 py-1.5 text-right tabular-nums ${union ? "font-bold text-rose-600" : "text-slate-300"}`}>{union ? money(union) : "—"}</td>
                      <td className="px-2 py-1.5 text-[11px] text-slate-500 max-w-[180px] truncate">{a?.note || ""}</td>
                      <td className="px-2 py-1.5 text-right"><span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600"><Pencil size={12} /> Edit</span></td>
                    </tr>
                  );
                })}
                {!list.length && <tr><td colSpan={9} className="text-center text-slate-400 py-6">No one matches.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {people && tab === "contract" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <div className="px-3 py-2 text-[11px] text-slate-500 border-b border-slate-100 flex items-center gap-3">
              <span><span className="italic text-slate-400">grey</span> = job title standard</span>
              <span><span className="font-bold text-blue-700">blue</span> = personal change in force by {lastDay(ym)}</span>
              <button onClick={() => navigate("/dashboard/benefit-profile")} className="ml-auto flex items-center gap-1 font-bold text-indigo-600 hover:underline">Change in Benefit Profile <ExternalLink size={12} /></button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200"><tr>
                <th className={th}>Employee</th>
                {BEN.map((b) => <th key={b.k} className={`${th} text-right`}>{b.en}</th>)}
                <th className={`${th} text-right`}>Monthly total</th>
              </tr></thead>
              <tbody>
                {list.map((p) => {
                  const b = prof.get(p.no) || {};
                  const changed = new Set((b.personal_applied || []).map((x) => x.field));
                  const total = r2(BEN.reduce((s, x) => s + Number(b[x.k] || 0), 0));
                  return (
                    <tr key={p.no} className="border-b border-slate-100">
                      <td className="px-2 py-1.5"><div className="font-bold text-slate-800">{p.name_en}</div><div className="text-[10px] text-slate-400">{p.no} · {p.position || p.section}</div></td>
                      {BEN.map((x) => {
                        const mine = x.field && changed.has(x.field);
                        const h = mine ? (b.personal_applied || []).find((y) => y.field === x.field) : null;
                        return <td key={x.k} title={h ? `${h.reason || "Personal change"} · from ${money(h.from)} · effective ${h.effective}` : ""} className={`px-2 py-1.5 text-right tabular-nums ${mine ? "font-bold text-blue-700" : b[x.k] ? "italic text-slate-500" : "text-slate-300"}`}>{b[x.k] ? money(b[x.k]) : "—"}</td>;
                      })}
                      <td className="px-2 py-1.5 text-right font-black tabular-nums">{money(total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {edit && <EditModal person={edit} ym={ym} cur={adj.get(edit.no)} basic={Number(prof.get(edit.no)?.base_salary_usd || 0)} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {selectedVideo && <VideoViewer videoUrl={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function EditModal({ person, ym, cur, basic, onClose, onSaved }) {
  const [v, setV] = useState(() => Object.fromEntries([...FIELDS.map((f) => [f.k, cur?.[f.k] ? String(cur[f.k]) : ""]), ["note", cur?.note || ""]]));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const hourly = basic / 208;
  const save = async (clear) => {
    setBusy(true); setErr("");
    const body = { ym, employee_no: person.no, note: clear ? "" : v.note, by: "HR officer" };
    FIELDS.forEach((f) => { body[f.k] = clear ? 0 : Number(v[f.k] || 0); });
    try {
      const j = await fetch("/api/hr-pay-adjustments", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
      if (!j.ok) throw new Error(j.error || "Could not save.");
      onSaved();
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-[560px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3">
          <div><div className="font-black text-slate-800">{person.name_en}</div><div className="text-[11px] text-slate-400">{person.no} · {person.section}{person.line ? ` · ${person.line}` : ""} · {ym} · basic {money(basic)} ({money(hourly)}/h)</div></div>
          <button onClick={onClose} className="ml-auto p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-3">
          {[["Additions · ប្រាក់បន្ថែម", FIELDS.filter((f) => f.add)], ["Deductions · ប្រាក់កាត់", FIELDS.filter((f) => !f.add)]].map(([title, fs]) => (
            <div key={title}>
              <div className={`text-[11px] font-black uppercase mb-1.5 ${title.startsWith("Add") ? "text-emerald-700" : "text-rose-700"}`}>{title}</div>
              <div className="grid grid-cols-2 gap-2">
                {fs.map((f) => (
                  <label key={f.k} className="block">
                    <div className="text-[11px] text-slate-500">{f.km} · <span className="font-bold text-slate-700">{f.en}</span> ({f.unit})</div>
                    <input type="number" min="0" step={f.unit === "h" ? "0.5" : "0.01"} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" />
                    {f.unit === "h" && Number(v[f.k]) > 0 ? <div className="text-[10px] text-slate-400">= {money(Number(v[f.k]) * hourly)}</div> : f.hint ? <div className="text-[10px] text-slate-400">{f.hint}</div> : null}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <label className="block"><div className="text-[11px] text-slate-500">Note (shows on the payslip)</div><input value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} maxLength={300} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" placeholder="e.g. Best line of the month bonus" /></label>
          {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">{err}</div>}
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex items-center gap-2">
          {cur && <button onClick={() => save(true)} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm font-bold text-rose-600 hover:bg-rose-50">Clear all</button>}
          <button onClick={onClose} className="ml-auto px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={() => save(false)} disabled={busy} className="px-4 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}
