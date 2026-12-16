/* PayslipViewer — one payslip component used by YHR "Payslip" (the person's own, left
 * column under My Team) and by My Team → person → Payslip.
 *
 * Origin: YHR → Monthly Salary = MY PAYSLIP (Gamini 2026-12-16): the individual person's own
 * payslip, not payroll. Pick a year, then a month, and the payslip shows; download it
 * as PDF or share it. Same numbers as Payroll / TOS: active workforce_master joined with
 * /api/benefit-profiles?month=YYYY-MM (personal raises in force by month end applied by
 * the API), gross = basic + attendance + seniority + transport + meal + rice, TOS from
 * the TOS page scale (KHR 4,100 per USD, no dependants). OT, advances and NSSF are not
 * fed yet, shown as 0 / "—" like Payroll.
 * Demo: there is no login, so "Viewing as" picks the person (default Long Sophal).
 * Shared links: ?emp=EMP-…&m=YYYY-MM.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Share2, Copy, Send, Mail, X } from "lucide-react";
import { tosKhr } from "../salary-bill/tax-on-salary";

const COMPANY = "TEST FACTORY CO LTD";
const KHR_PER_USD = 4100;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_KM = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nowYm = () => new Date().toISOString().slice(0, 7);
const lastDay = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
const titleCase = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const r2 = (n) => Math.round(n * 100) / 100;

function Label({ km, en }) {
  return (
    <div className="leading-tight">
      <div className="text-[11px] text-slate-500">{km}</div>
      <div className="text-[12px] text-slate-700">{en}</div>
    </div>
  );
}

/* Standard pay for a title when the person has no personal pay profile (My Team people). */
const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LEVEL_KEY = { gm: "general-manager", factory_manager: "factory-manager", manager: "production-manager", supervisor: "production-supervisor", leader: "sewing-leader", line_leader: "sewing-leader", worker: "sewing-operator", operator: "sewing-operator", staff: "admin-officer" };
let profilesCache = null;
const loadProfiles = () => (profilesCache ||= fetch("/api/hr-pay-profiles").then((r) => r.json()).then((j) => (j?.ok ? j.items || [] : [])).catch(() => { profilesCache = null; return []; }));
function standardFor(person, items) {
  const keys = [slug(person.title), slug(person.position), LEVEL_KEY[person.level], LEVEL_KEY[person.grade], LEVEL_KEY[person.skill_grade]].filter(Boolean);
  for (const k of keys) { const hit = items.find((x) => x.key === k); if (hit) return hit; }
  return null;
}

/** person: { no, name_en?, name_kh?, section?, line?, department?, title?, position?, level?, grade?, skill_grade?, hire_date? } */
export function PayslipViewer({ person, initialYm }) {
  const emp = person?.no || "";
  const initYm = /^\d{4}-\d{2}$/.test(initialYm || "") ? initialYm : nowYm();
  const [year, setYear] = useState(Number(initYm.slice(0, 4)));
  const [month, setMonth] = useState(Number(initYm.slice(5, 7)));
  const [bp, setBp] = useState(null);
  const [state, setState] = useState("loading");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const slipRef = useRef(null);
  const ym = `${year}-${String(month).padStart(2, "0")}`;
  const cur = nowYm();

  // Pay profile in force for the month (personal), else the title's standard pay
  useEffect(() => {
    let off = false;
    setState("loading");
    fetch(`/api/benefit-profiles?month=${ym}`)
      .then((r) => r.json())
      .then(async (j) => {
        if (off) return;
        if (!j?.ok) throw new Error();
        let best = null;
        (j.items || []).forEach((x) => {
          if (x.employee_no !== emp) return;
          if (!best || (x.effective_from || "") > (best.effective_from || "")) best = x;
        });
        if (!best && person) {
          const std = standardFor(person, await loadProfiles());
          if (std) {
            const a = (k) => { const x = (std.allowances || []).find((y) => y.key === k && y.on && y.unit === "month"); return x ? Number(x.amount || 0) : 0; };
            best = { standard: std.en, base_salary_usd: std.basic, attendance_bonus_usd: a("attendance"), seniority_usd: 0,
              transport_usd: a("transport") + a("transport_temp"), meal_usd: a("meal"), rice_allowance_usd: 0,
              other_usd: ["travel", "dorm", "phone", "child", "position", "skill"].reduce((s, k) => s + a(k), 0) };
          }
        }
        if (off) return;
        setBp(best);
        setState("ok");
      })
      .catch(() => !off && setState("error"));
    return () => { off = true; };
  }, [ym, emp, reload, person]);

  const hireYm = (person?.hire_date || "").slice(0, 7);
  const years = useMemo(() => {
    const from = Math.max(2020, Number((hireYm || cur).slice(0, 4)) || 2020);
    const to = Number(cur.slice(0, 4));
    const out = [];
    for (let y = to; y >= from; y--) out.push(y);
    return out;
  }, [hireYm, cur]);
  const notEmployed = hireYm && ym < hireYm;
  const future = ym > cur;

  const slip = useMemo(() => {
    if (!bp) return null;
    const earn = [
      ["ប្រាក់ខែគោល", "Basic salary", bp.base_salary_usd],
      ["ប្រាក់លើកទឹកចិត្តវត្តមាន", "Attendance bonus", bp.attendance_bonus_usd],
      ["ប្រាក់អតីតភាពការងារ", "Seniority allowance", bp.seniority_usd],
      ["ប្រាក់ធ្វើដំណើរ និងស្នាក់នៅ", "Transport & housing", bp.transport_usd],
      ["ប្រាក់អាហារ", "Meal allowance", bp.meal_usd],
      ["ប្រាក់ឧបត្ថម្ភអង្ករ", "Rice allowance", bp.rice_allowance_usd],
      ["ប្រាក់ឧបត្ថម្ភផ្សេងៗ", "Other allowances", bp.other_usd],
      ["ម៉ោងបន្ថែម", "Overtime (OT)", 0],
    ].map(([km, en, v]) => ({ km, en, v: Number(v || 0) }));
    const gross = r2(earn.reduce((s, e) => s + e.v, 0));
    const tos = r2(tosKhr(gross * KHR_PER_USD, 0) / KHR_PER_USD);
    const ded = [
      { km: "ពន្ធលើប្រាក់បៀវត្សរ៍", en: "Tax on salary (TOS)", v: tos },
      { km: "ប.ស.ស (NSSF)", en: "NSSF", v: null },
      { km: "ប្រាក់ខ្ចីមុន", en: "Advance", v: 0 },
    ];
    const totalDed = r2(ded.reduce((s, d) => s + (d.v || 0), 0));
    return { earn: earn.filter((e) => e.v || e.en === "Basic salary" || e.en === "Overtime (OT)"), gross, ded, totalDed, net: r2(gross - totalDed), raised: (bp.personal_applied || []).length > 0, standard: bp.standard };
  }, [bp]);

  const fileName = `payslip-${emp}-${ym}.pdf`;
  const shareUrl = `${window.location.origin}/experience/dashboard/my-payslip?emp=${encodeURIComponent(emp)}&m=${ym}`;

  async function makePdf() {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
    const canvas = await html2canvas(slipRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const w = 190, h = (canvas.height * w) / canvas.width;
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 10, w, Math.min(h, 277));
    return pdf;
  }

  async function download() {
    if (!slipRef.current) return;
    setBusy(true);
    try { (await makePdf()).save(fileName); } catch { setMsg("Could not make the PDF — try again."); }
    setBusy(false);
  }

  async function share() {
    if (!slipRef.current) return;
    setBusy(true);
    try {
      const blob = (await makePdf()).output("blob");
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Payslip ${ym}`, text: `${person?.name_en || ""} — payslip ${MONTHS[month - 1]} ${year}` });
        setBusy(false);
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") { setBusy(false); return; }
    }
    setBusy(false);
    setShareOpen(true);
  }

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setMsg("Link copied."); } catch { setMsg(shareUrl); }
    setShareOpen(false);
  };

  const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700";

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={sel}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <div className="flex flex-wrap gap-1">
          {MONTHS.map((m, i) => {
            const v = `${year}-${String(i + 1).padStart(2, "0")}`;
            const off = v > cur || (hireYm && v < hireYm);
            return (
              <button key={m} disabled={off} onClick={() => setMonth(i + 1)}
                className={`px-2 py-1 rounded-lg text-xs font-bold ${month === i + 1 ? "bg-indigo-600 text-white" : off ? "text-slate-300" : "text-slate-600 hover:bg-slate-100"}`}>
                {m.slice(0, 3)}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={download} disabled={busy || !slip || notEmployed || future} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"><Download size={15} /> Download PDF</button>
          <button onClick={share} disabled={busy || !slip || notEmployed || future} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"><Share2 size={15} /> Share</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-4">
        {msg && <div className="max-w-[720px] mx-auto mb-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-800 flex items-center gap-3 break-all">{msg}<button onClick={() => setMsg("")} className="ml-auto text-indigo-500"><X size={14} /></button></div>}
        {state === "error" && <div className="max-w-[720px] mx-auto rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">Could not load the payslip.<button onClick={() => setReload((n) => n + 1)} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {state === "loading" && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {state === "ok" && (notEmployed || future || !slip) && (
          <div className="max-w-[720px] mx-auto rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {future ? "This month has not been paid yet." : notEmployed ? `Not employed yet in ${MONTHS[month - 1]} ${year} (joined ${person?.hire_date}).` : "No pay profile for this person in this month."}
          </div>
        )}
        {state === "ok" && slip && !notEmployed && !future && (
          <div ref={slipRef} className="max-w-[720px] mx-auto rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <img src="/brand/test-factory-logo.svg" alt="" className="w-11 h-11 rounded-lg" crossOrigin="anonymous" />
                <div>
                  <div className="font-black text-slate-800">{COMPANY}</div>
                  <div className="text-xs text-slate-500">បង្កាន់ដៃប្រាក់ខែ · Payslip</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">{MONTHS_KM[month - 1]} {year}</div>
                <div className="font-bold text-slate-800">{MONTHS[month - 1]} {year}</div>
                <div className="text-[11px] text-slate-500">01 – {lastDay(ym)} {MONTHS[month - 1].slice(0, 3)} {year}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-100">
              {[
                ["ឈ្មោះ", "Name", <>{person?.name_en || person?.no}<div className="text-[11px] font-normal text-slate-500">{person?.name_kh || person?.title || ""}</div></>],
                ["អត្តលេខ", "Employee ID", person?.no],
                ["ផ្នែក", "Department", [person?.department || person?.section, person?.line].filter(Boolean).join(" · ") || "—"],
                ["មុខតំណែង", "Position", person?.title || titleCase(person?.position || person?.skill_grade) || "—"],
              ].map(([km, en, v]) => (
                <div key={en}><Label km={km} en={en} /><div className="mt-0.5 text-sm font-bold text-slate-800">{v}</div></div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
              <div>
                <div className="text-xs font-black uppercase tracking-wide text-emerald-700 mb-1">ចំណូល · Earnings</div>
                {slip.earn.map((e) => (
                  <div key={e.en} className="flex items-center justify-between py-1 border-b border-slate-50">
                    <Label km={e.km} en={e.en} /><span className="text-sm font-semibold tabular-nums">{money(e.v)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2"><Label km="ចំណូលសរុប" en="Gross pay" /><span className="font-black tabular-nums">{money(slip.gross)}</span></div>
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wide text-rose-700 mb-1">កាត់ · Deductions</div>
                {slip.ded.map((d) => (
                  <div key={d.en} className="flex items-center justify-between py-1 border-b border-slate-50">
                    <Label km={d.km} en={d.en} /><span className="text-sm font-semibold tabular-nums">{d.v == null ? "—" : money(d.v)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2"><Label km="កាត់សរុប" en="Total deductions" /><span className="font-black tabular-nums">{money(slip.totalDed)}</span></div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div><Label km="ប្រាក់ខែទទួលបាន" en="Net pay" /><div className="text-2xl font-black text-indigo-700 tabular-nums">{money(slip.net)}</div></div>
              <div className="text-right"><Label km="វិធីបង់ប្រាក់" en="Payment method" /><div className="text-sm font-bold text-slate-800">ABA bank transfer</div></div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              {slip.raised && "Includes a personal pay change in force this month. "}
              {slip.standard && `Standard pay for ${slip.standard} (no personal pay profile yet). `}
              OT, advances and NSSF are not linked yet in the demo. Training figures — TEST FACTORY CO LTD.
            </div>
          </div>
        )}
      </div>

      {shareOpen && (
        <div className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center p-4" onClick={() => setShareOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-sm p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3"><div className="font-bold">Share payslip</div><button onClick={() => setShareOpen(false)} className="text-slate-400"><X size={18} /></button></div>
            <div className="grid gap-2">
              <button onClick={copyLink} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Copy size={16} /> Copy link</button>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Payslip ${MONTHS[month - 1]} ${year}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Send size={16} /> Telegram</a>
              <a href={`mailto:?subject=${encodeURIComponent(`Payslip ${MONTHS[month - 1]} ${year}`)}&body=${encodeURIComponent(shareUrl)}`} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Mail size={16} /> Email</a>
              <button onClick={() => { setShareOpen(false); download(); }} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Download size={16} /> Download PDF instead</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
