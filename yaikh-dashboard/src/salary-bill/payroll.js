/* Salary Bill → Payroll (Gamini 2026-12-16), demo TEST FACTORY CO LTD, fake people.
 * Tabs Direct | Indirect · month · payment (Direct: 1st payment by the 25th, 2nd payment on the 10th of next month;
 * Indirect: monthly — both per the pay-schedule setting). Department by department (Sewing split by line), each a
 * collapsible block with totals and the clerk flow: View → Check → Approve (who, when) · Draft / Checked / Approved.
 * The group is approved once every department is approved; unapprove only before the Payroll Bill is Finance-verified.
 * CSV per department / per group. Lines: salary-bill/payroll-lines.js (on yhr/payroll-calc.js). API /api/payroll-runs.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Download, FileText, Lock, Settings2, Sparkles, Video, X, CheckCircle2, Users, Wallet, Receipt } from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import {
  API_RUNS, COMPANY, loadMonth, buildLines, totalsOf, byDept, PERIOD_LABEL, PERIOD_KM, GROUP_LABEL, GROUP_KM, ymLabel, dLabel, atLabel,
  money, money0, SIGNERS, monthsAround, csvDownload, CSV_COLS,
} from "./payroll-lines";

const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ST = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  checked: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
};
const Chip = ({ s, children }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${ST[s] || ST.draft}`}>{children || s}</span>;
const n2 = (v) => (Number(v) ? Number(v).toFixed(2) : "–");
const h = (v) => (Number(v) ? String(v) : "–");

/* columns of the final / monthly line: [key or fn, km, en, cls] */
const COLS = [
  [(l) => `${l.worked_days}/${l.base_days}`, "ថ្ងៃ", "Days", ""],
  ["basic", "ប្រាក់ខែគោល", "Basic", ""],
  [(l) => h(l.ot150_h + l.ot_sun_h + l.ot_hol_h + l.ot_night_h), "ម៉ោងបន្ថែម", "OT h", ""],
  ["ot_pay", "ថ្លៃម៉ោងបន្ថែម", "OT $", ""],
  ["att_bonus", "រង្វាន់វត្តមាន", "Attend.", ""],
  ["seniority", "អតីតភាព", "Senior.", ""],
  ["transport", "ធ្វើដំណើរ/ស្នាក់នៅ", "Transp./house", ""],
  ["meal", "អាហារ", "Meal", ""],
  [(l) => n2((l.rice || 0) + (l.other_allow || 0) + (l.one_time_bonus || 0) + (l.retro_pay || 0)), "ផ្សេងៗ", "Other", ""],
  ["gross", "ប្រាក់សរុប", "Gross", "font-bold"],
  [(l) => n2((l.absence_ded || 0) + (l.late_ded || 0) + (l.unpaid_ded || 0)), "អវត្តមាន/យឺត", "Absent/late", "text-rose-600"],
  ["unpaid_leave_ded", "ច្បាប់គ្មានប្រាក់", "Unpaid leave", "text-rose-600"],
  ["nssf_emp", "ប.ស.ស", "NSSF 2%*", "text-rose-600"],
  ["tos", "ពន្ធប្រាក់ខែ", "TOS", "text-rose-600"],
  [(l) => n2((l.union_fees || 0) + (l.other_ded || 0)), "ផ្សេងៗ", "Union/other", "text-rose-600"],
  ["advance", "បុរេប្រទាន", "Advance/1st", "text-amber-700"],
  ["net", "ប្រាក់ទទួល", "Net", "font-black text-indigo-700"],
];
const val = (c, l) => (typeof c[0] === "function" ? c[0](l) : n2(l[c[0]]));
const sumCols = ["basic", "ot_pay", "att_bonus", "seniority", "transport", "meal", "gross", "unpaid_leave_ded", "nssf_emp", "tos", "advance", "net"];

function Th({ km, en, right = true }) {
  return <th className={`px-1.5 py-1 font-bold ${right ? "text-right" : "text-left"}`}><div className="text-[9px] font-normal normal-case text-slate-400 leading-tight">{km}</div>{en}</th>;
}

export default function Payroll() {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);       // GET ?ym
  const [ctx, setCtx] = useState(null);         // month inputs
  const [ym, setYm] = useState("");
  const [group, setGroup] = useState("direct");
  const [period, setPeriod] = useState("");
  const [open, setOpen] = useState({});
  const [frozen, setFrozen] = useState({});     // dept → lines from the run
  const [signer, setSigner] = useState(SIGNERS[0].name);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [showSet, setShowSet] = useState(false);
  const [draftSet, setDraftSet] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const loadInfo = useCallback((m) => fetch(`${API_RUNS}?ym=${m}`).then((r) => r.json()).then((d) => { if (!d.ok) throw new Error(d.error); setInfo(d); return d; }), []);

  useEffect(() => { setYm(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)); }, []); // Phnom Penh month
  useEffect(() => {
    if (!ym) return;
    setErr(""); setCtx(null); setFrozen({}); setOpen({});
    Promise.all([loadInfo(ym), loadMonth(ym)]).then(([, c]) => setCtx(c)).catch((e) => setErr(`Could not load payroll — ${e.message}`));
  }, [ym, loadInfo]);

  const settings = info?.settings;
  const periods = useMemo(() => (settings ? (settings.schedule[group] === "twice" ? ["p1", "p2"] : ["m"]) : []), [settings, group]);
  useEffect(() => { if (periods.length && !periods.includes(period)) setPeriod(periods[0]); }, [periods, period]);
  const pay = info?.payments?.find((p) => p.group === group && p.period === period);
  const billed = pay && pay.bill_status !== "draft";

  const lines = useMemo(() => (ctx && settings && period ? buildLines(ctx, group, period, settings) : []), [ctx, settings, group, period]);
  const blocks = useMemo(() => (ctx ? byDept(lines, ctx.depts) : []), [lines, ctx]);
  const runOf = useCallback((dept) => info?.runs?.find((r) => r.group === group && r.period === period && r.dept === dept), [info, group, period]);
  const groupDoc = info?.groups?.find((g) => g.group === group && g.period === period);

  const rows = useMemo(() => blocks.map((b) => {
    const run = runOf(b.dept);
    const status = run?.status || "draft";
    const live = totalsOf(b.lines);
    const t = status === "draft" ? live : { ...live, ...run.totals };
    const drift = status !== "draft" && Math.abs((run.totals?.net || 0) - live.net) > 0.5;
    return { ...b, run, status, t, live, drift };
  }), [blocks, runOf]);
  const all = useMemo(() => {
    const t = { people: 0, gross: 0, total_ded: 0, advance: 0, net: 0, bank_net: 0, bank_people: 0, cash_net: 0, cash_people: 0, nssf_emp: 0, tos: 0 };
    rows.forEach((r) => Object.keys(t).forEach((k) => { t[k] += Number(r.t[k] || 0); }));
    return t;
  }, [rows]);
  const nApproved = rows.filter((r) => r.status === "approved").length;
  const allApproved = rows.length > 0 && nApproved === rows.length;
  const tabCount = (g) => (ctx && settings ? buildLines(ctx, g, settings.schedule[g] === "twice" ? "p1" : "m", settings).length : 0);
  const counts = useMemo(() => ({ direct: tabCount("direct"), indirect: tabCount("indirect") }), [ctx, settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const linesOf = (r) => (r.status === "draft" ? r.lines : frozen[r.dept] || r.lines);
  const toggle = async (r) => {
    const nowOpen = !open[r.dept];
    setOpen((o) => ({ ...o, [r.dept]: nowOpen }));
    if (nowOpen && r.status !== "draft" && !frozen[r.dept]) {
      const d = await fetch(`${API_RUNS}?ym=${ym}&group=${group}&period=${period}&dept=${encodeURIComponent(r.dept)}`).then((x) => x.json()).catch(() => null);
      if (d?.item?.lines?.length) setFrozen((f) => ({ ...f, [r.dept]: d.item.lines }));
    }
  };
  const act = async (key, body) => {
    setBusy(key);
    try {
      const d = await fetch(API_RUNS, json({ ym, group, period, by: signer, ...body })).then((r) => r.json());
      if (!d.ok) alert(d.error || "Could not save");
      setFrozen((f) => { const c = { ...f }; if (body.dept) delete c[body.dept]; return c; });
      await loadInfo(ym);
      return d;
    } catch (e) { alert("Network problem — try again."); } finally { setBusy(""); }
  };
  const deptAct = (r, action) => act(`${r.dept}:${action}`, { action, dept: r.dept, ...(action === "check" || (action === "approve" && r.status === "draft") ? { lines: r.lines, totals: r.live } : {}) });

  const exportCsv = (list, name) => csvDownload(`${name}.csv`, [CSV_COLS.map((c) => c[1]), ...list.map((l) => CSV_COLS.map(([k]) => l[k] ?? ""))]);
  const groupLines = () => rows.flatMap((r) => linesOf(r));

  const askPa = () => {
    const text = [
      `Payroll ${GROUP_LABEL[group]} · ${PERIOD_LABEL[period]} for ${ymLabel(ym)} at ${COMPANY}: ${all.people} people, gross ${money0(all.gross)}, net ${money0(all.net)}.`,
      `Departments: ${rows.map((r) => `${r.dept} ${r.status} (${r.t.people}, net ${money0(r.t.net)})`).join("; ")}.`,
      "What should the payroll clerk check before approving?",
    ].join("\n");
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };
  const saveSettings = async () => {
    const d = await act("settings", { action: "settings", settings: draftSet });
    if (d?.ok) setShowSet(false);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const isP1 = period === "p1";
  const kpis = [
    { icon: Users, label: "People", value: all.people, sub: `${rows.length} departments` },
    { icon: Wallet, label: isP1 ? "1st payment" : "Gross", value: money0(all.gross), sub: isP1 ? settings?.advance?.mode === "fixed" ? `fixed $${settings.advance.fixed_usd} each` : `${settings?.advance?.pct}% of basic` : `NSSF ${money0(all.nssf_emp)} · TOS ${money0(all.tos)}` },
    { icon: Receipt, label: "Deductions", value: money0(all.total_ded + all.advance), sub: isP1 ? "none on the 1st payment" : `incl. 1st payment ${money0(all.advance)}` },
    { icon: Wallet, label: "Net to pay", value: money0(all.net), sub: `bank ${money0(all.bank_net)} (${all.bank_people}) · cash ${money0(all.cash_net)} (${all.cash_people})`, tone: "text-indigo-700" },
    { icon: CheckCircle2, label: "Approved", value: `${nApproved}/${rows.length}`, sub: groupDoc ? `group ✓ ${groupDoc.approved_by}` : billed ? `billed: ${pay.bill_status}` : "departments", tone: allApproved ? "text-emerald-600" : "text-amber-600" },
  ];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Payroll <span className="text-slate-400 font-bold normal-case text-sm">បៀវត្សរ៍</span></h2>
          <div className="text-xs text-slate-400">{COMPANY}</div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {["direct", "indirect"].map((g) => (
          <button key={g} onClick={() => setGroup(g)} className={`px-3 py-1 rounded-lg text-sm font-bold leading-tight ${group === g ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            <div className={`text-[9px] font-normal ${group === g ? "text-indigo-100" : "text-slate-400"}`}>{GROUP_KM[g]}</div>{GROUP_LABEL[g]} ({counts[g]})
          </button>
        ))}
        <select value={ym} onChange={(e) => setYm(e.target.value)} className={`${inputCls} ml-2 font-bold`}>
          {ym && monthsAround(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)).map((m) => <option key={m} value={m}>{ymLabel(m)}</option>)}
        </select>
        <div className="flex rounded-lg border border-slate-200 overflow-hidden">
          {periods.map((p) => {
            const pp = info?.payments?.find((x) => x.group === group && x.period === p);
            return (
              <button key={p} onClick={() => setPeriod(p)} className={`px-2.5 py-1 text-xs font-bold leading-tight ${period === p ? "bg-slate-800 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
                <div className={`text-[9px] font-normal ${period === p ? "text-slate-300" : "text-slate-400"}`}>{PERIOD_KM[p]}</div>{PERIOD_LABEL[p]} · {p === "p1" ? "by" : "on"} {dLabel(pp?.due)}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-1 text-xs text-slate-500">By
          <select value={signer} onChange={(e) => setSigner(e.target.value)} className={inputCls}>{SIGNERS.map((s) => <option key={s.name} value={s.name}>{s.name} · {s.role}</option>)}</select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => { setDraftSet(JSON.parse(JSON.stringify(settings))); setShowSet(true); }} disabled={!settings} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Settings2 size={14} /> Pay schedule</button>
          <button onClick={() => navigate("/dashboard/payroll-bill")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Receipt size={14} /> Payroll Bill</button>
          <button onClick={askPa} disabled={!ctx} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
        {!ctx && !err && <div className="text-center text-slate-400 text-sm py-10">Loading payroll…</div>}
        {ctx && settings && (
          <div className="space-y-2">
            <div className="grid grid-cols-5 gap-2">
              {kpis.map((k) => (
                <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 flex items-center gap-2">
                  <k.icon size={20} className={k.tone || "text-slate-500"} />
                  <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-lg font-black leading-tight ${k.tone || "text-slate-800"}`}>{k.value}</div><div className="text-[10px] text-slate-400 truncate">{k.sub}</div></div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
              <b className="text-slate-700">{GROUP_LABEL[group]} · {PERIOD_LABEL[period]} · {ymLabel(ym)}</b>
              {billed && <span className="flex items-center gap-1 text-amber-700 font-bold"><Lock size={12} /> Billed ({pay.bill_status.replace("_", " ")}) — locked</span>}
              {groupDoc ? (
                <span className="flex items-center gap-1 text-emerald-700 font-bold"><CheckCircle2 size={13} /> Group approved by {groupDoc.approved_by} · {atLabel(groupDoc.approved_at)}</span>
              ) : <span className="text-slate-400">Approve every department, then the group → it goes to the Payroll Bill.</span>}
              <span className="text-slate-400">· Attendance & OT: demo values{ctx.leaveLive ? " · unpaid leave from Leave" : ""} · *NSSF to confirm</span>
              <div className="ml-auto flex items-center gap-2">
                <button onClick={() => exportCsv(groupLines(), `payroll-${ym}-${group}-${period}`)} className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"><Download size={13} /> Group CSV</button>
                {groupDoc ? (!billed && <button disabled={!!busy} onClick={() => act("ug", { action: "unapprove_group" })} className="px-2 py-1 rounded-lg border border-rose-200 font-bold text-rose-600 hover:bg-rose-50">Unapprove group</button>)
                  : <button disabled={!allApproved || !!busy} onClick={() => act("ag", { action: "approve_group", depts: rows.map((r) => r.dept) })} title={allApproved ? "" : "Every department must be approved first"} className={`px-2.5 py-1 rounded-lg font-bold ${allApproved ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-100 text-slate-400 cursor-not-allowed"}`}>Approve {GROUP_LABEL[group]} {PERIOD_LABEL[period].toLowerCase()}</button>}
              </div>
            </div>

            {rows.map((r) => {
              const isOpen = !!open[r.dept];
              const ls = linesOf(r);
              const byLine = r.dept === "Sewing" && !isP1;
              return (
                <div key={r.dept} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className={`flex items-center gap-3 px-3 py-1.5 text-xs ${isOpen ? "bg-indigo-50/60" : ""}`}>
                    <button onClick={() => toggle(r)} className="flex items-center gap-2 min-w-[190px] text-left">
                      {isOpen ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                      <div><div className="text-[9px] text-slate-400 leading-tight">{r.km}</div><div className="font-black text-slate-800 text-sm leading-tight">{r.dept}</div></div>
                    </button>
                    <Chip s={r.status} />
                    <span className="w-14 text-slate-500">{r.t.people} ppl</span>
                    <span className="w-28">{isP1 ? "1st" : "Gross"} <b>{money(r.t.gross)}</b></span>
                    {!isP1 && <span className="w-28 text-rose-600">Ded {money(r.t.total_ded + r.t.advance)}</span>}
                    <span className="w-28 text-indigo-700">Net <b>{money(r.t.net)}</b></span>
                    <span className="w-36 text-slate-400 truncate">bank {r.t.bank_people} · cash {r.t.cash_people}</span>
                    <span className="flex-1 text-[10px] text-slate-400 truncate">
                      {r.run?.checked_by && `checked ${r.run.checked_by} ${atLabel(r.run.checked_at)}`}{r.run?.approved_by && ` · approved ${r.run.approved_by} ${atLabel(r.run.approved_at)}`}
                      {r.drift && <span className="text-amber-600 font-bold"> · recalculated net differs ({money(r.live.net)})</span>}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button onClick={() => exportCsv(ls, `payroll-${ym}-${period}-${r.dept.replace(/\W+/g, "-")}`)} title="Department CSV" className="p-1 rounded border border-slate-200 text-slate-500 hover:bg-slate-50"><Download size={13} /></button>
                      {!billed && r.status === "draft" && <button disabled={!!busy} onClick={() => deptAct(r, "check")} className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700">Check</button>}
                      {!billed && r.status === "checked" && <>
                        <button disabled={!!busy} onClick={() => deptAct(r, "reset")} className="px-2 py-1 rounded-lg border border-slate-200 font-bold text-slate-500 hover:bg-slate-50">Draft</button>
                        <button disabled={!!busy} onClick={() => deptAct(r, "approve")} className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700">Approve</button>
                      </>}
                      {!billed && r.status === "approved" && <button disabled={!!busy} onClick={() => deptAct(r, "unapprove")} className="px-2 py-1 rounded-lg border border-rose-200 font-bold text-rose-600 hover:bg-rose-50">Unapprove</button>}
                      {billed && <Lock size={13} className="text-amber-600" />}
                    </div>
                  </div>
                  {isOpen && (
                    <div className="overflow-x-auto border-t border-slate-100">
                      <table className="w-full text-[11px] whitespace-nowrap">
                        <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                          <tr>
                            <th className="px-2 py-1 text-left font-bold w-6">#</th>
                            <Th km="ឈ្មោះ · តួនាទី" en="Name · position" right={false} />
                            {isP1 ? <><Th km="ប្រាក់ខែគោល" en="Basic" /><Th km="គោលការណ៍" en="Rule" /><Th km="បើកលើកទី១" en="1st payment" /></> : COLS.map((c) => <Th key={c[2]} km={c[1]} en={c[2]} />)}
                            <Th km="របៀបបើក" en="Pay" right={false} />
                          </tr>
                        </thead>
                        <tbody>
                          {ls.map((l, i) => {
                            const newLine = byLine && (i === 0 || ls[i - 1].line !== l.line);
                            const lineRows = newLine ? ls.filter((x) => x.line === l.line) : null;
                            return (
                              <React.Fragment key={l.employee_no}>
                                {newLine && (
                                  <tr className="bg-indigo-50/40 text-[10px] font-bold text-indigo-800">
                                    <td colSpan={2} className="px-2 py-0.5">{l.line || "No line"} · {lineRows.length} people</td>
                                    {COLS.map((c) => <td key={c[2]} className="px-1.5 text-right">{typeof c[0] === "string" && sumCols.includes(c[0]) ? n2(lineRows.reduce((s, x) => s + Number(x[c[0]] || 0), 0)) : ""}</td>)}
                                    <td />
                                  </tr>
                                )}
                                <tr className="border-t border-slate-100 hover:bg-slate-50">
                                  <td className="px-2 py-0.5 text-slate-400">{i + 1}</td>
                                  <td className="px-1.5 py-0.5"><b className="text-slate-800">{l.name_en}</b> <span className="text-slate-400">{l.employee_no} · {l.position}</span>{l.joined_this_month && <span className="ml-1 text-[9px] font-bold text-amber-600">NEW</span>}{l.personal_raise && <span className="ml-1 text-[9px] font-bold text-emerald-600">RAISE</span>}</td>
                                  {isP1 ? <><td className="px-1.5 text-right">{n2(l.basic)}</td><td className="px-1.5 text-right text-slate-400">{l.rule}</td><td className="px-1.5 text-right font-black text-indigo-700">{n2(l.net)}</td></>
                                    : COLS.map((c) => <td key={c[2]} className={`px-1.5 text-right ${c[3]}`}>{val(c, l)}</td>)}
                                  <td className="px-1.5">{l.pay_method === "cash" ? <span className="font-bold text-amber-700">Cash</span> : <span className="text-slate-500">{l.bank} {l.account}</span>}</td>
                                </tr>
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
            {!rows.length && <div className="text-center text-slate-400 text-sm py-8">Nobody in {GROUP_LABEL[group]} for {ymLabel(ym)}.</div>}
            <div className="text-[10px] text-slate-400 px-1">Pay from Benefit Profile (raises in force by month end) · OT, absence and late are demo attendance until the scan feed is live · TOS = same bands as the TOS page · *NSSF pension 2% employee on KHR 600k–1.5M (Prakas 234, from Nov 2026) — to confirm · bank accounts are fake demo data.</div>
          </div>
        )}
      </div>

      {showSet && draftSet && (
        <div className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center" onClick={() => setShowSet(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-4 w-[440px] text-xs space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center"><b className="text-sm">Pay schedule settings</b><button onClick={() => setShowSet(false)} className="ml-auto p-1 text-slate-400"><X size={16} /></button></div>
            {["direct", "indirect"].map((g) => (
              <label key={g} className="flex items-center gap-2"><span className="w-24 font-bold">{GROUP_LABEL[g]}</span>
                <select value={draftSet.schedule[g]} onChange={(e) => setDraftSet({ ...draftSet, schedule: { ...draftSet.schedule, [g]: e.target.value } })} className={inputCls}>
                  <option value="twice">Twice a month (1st + 2nd payment)</option><option value="monthly">Monthly (one payment)</option>
                </select>
              </label>
            ))}
            <label className="flex items-center gap-2"><span className="w-24 font-bold">1st payment</span>
              <select value={draftSet.advance.mode} onChange={(e) => setDraftSet({ ...draftSet, advance: { ...draftSet.advance, mode: e.target.value } })} className={inputCls}><option value="pct">% of basic</option><option value="fixed">Fixed $</option></select>
              {draftSet.advance.mode === "pct"
                ? <input type="number" value={draftSet.advance.pct} onChange={(e) => setDraftSet({ ...draftSet, advance: { ...draftSet.advance, pct: e.target.value } })} className={`${inputCls} w-16`} />
                : <input type="number" value={draftSet.advance.fixed_usd} onChange={(e) => setDraftSet({ ...draftSet, advance: { ...draftSet.advance, fixed_usd: e.target.value } })} className={`${inputCls} w-20`} />}
              <span className="text-slate-400">{draftSet.advance.mode === "pct" ? "%" : "$ each"}</span>
            </label>
            <div className="flex items-center gap-2"><span className="w-24 font-bold">Pay days</span>
              1st by <input type="number" value={draftSet.days.p1} onChange={(e) => setDraftSet({ ...draftSet, days: { ...draftSet.days, p1: e.target.value } })} className={`${inputCls} w-12`} />
              2nd <input type="number" value={draftSet.days.p2} onChange={(e) => setDraftSet({ ...draftSet, days: { ...draftSet.days, p2: e.target.value } })} className={`${inputCls} w-12`} />
              monthly <input type="number" value={draftSet.days.m} onChange={(e) => setDraftSet({ ...draftSet, days: { ...draftSet.days, m: e.target.value } })} className={`${inputCls} w-12`} />
            </div>
            <div className="text-[10px] text-slate-400">1st payment day is in the pay month; 2nd and monthly are in the next month.</div>
            <label className="flex items-center gap-2"><span className="w-24 font-bold">KHR rate</span><input type="number" value={draftSet.rate} onChange={(e) => setDraftSet({ ...draftSet, rate: e.target.value })} className={`${inputCls} w-24`} /></label>
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[10px] text-amber-800">Cambodia: Labour Law Art. 116 — labourers paid at least twice a month (≤16 days apart). Prakas 442 (2018) asks twice-monthly pay for all employees (half of base mid-month). Check before switching Indirect to monthly-only.</div>
            <div className="flex justify-end gap-2"><button onClick={() => setShowSet(false)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold">Cancel</button><button onClick={saveSettings} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">Save</button></div>
          </div>
        </div>
      )}
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}
