/* Salary Bill → Payroll (Gamini 2026-12-16), demo TEST FACTORY CO LTD, fake people.
 * Tabs Direct | Indirect · month · payment (Direct: 1st payment by the 25th, 2nd payment on the 10th of next month;
 * Indirect: monthly — both per the pay-schedule setting). Department by department (Sewing split by line), each a
 * collapsible block with totals and the clerk flow: View → Check → Approve (who, when) · Draft / Checked / Approved.
 * The group is approved once every department is approved; unapprove only before the Payroll Bill is Finance-verified.
 * CSV per department / per group. Lines: salary-bill/payroll-lines.js (on yhr/payroll-calc.js). API /api/payroll-runs.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import PayrollManage, { StepDots, PERIOD_NAME } from "./payroll-manage";
import { slipFromLine } from "../yhr/payslip-viewer";
import { Banknote, ChevronDown, ChevronRight, FileSpreadsheet, Lock, Printer, Settings2, Sparkles, X, CheckCircle2, Users, Wallet, Receipt, AlertTriangle } from "lucide-react";
import {
  API_RUNS, COMPANY, loadMonth, buildLines, totalsOf, byDept, PERIOD_LABEL, PERIOD_KM, GROUP_LABEL, GROUP_KM, ymLabel, dLabel, atLabel,
  money, money0, SIGNERS, monthsAround, DIRECT_TREE, placeOf, headcountCheck, ALW_LABEL,
  LoadingSkeleton,
} from "./payroll-lines";
import { simpleCols, extendedCols, colTotals, fmtCell, downloadXlsx, printPdf } from "./payroll-views";
import { usePaPageContext } from "../chatbot/page-context";

const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ST = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  checked: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
};
const Chip = ({ s, children }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${ST[s] || ST.draft}`}>{children || s}</span>;
/** Frozen lines from older runs may lack sub/team: derive them the same way. */
const withPlace = (l) => (l.sub !== undefined ? l : { ...l, ...placeOf({ position: l.position, no: l.employee_no, line: l.line }, l.dept_name, l.line) });

/* One section's table: node chips (sub-section → team, totals roll up) + Simple / Extended + Excel / PDF. */
function SectionTable({ r, ls, ym, group, period, rate, alwKeys }) {
  const [sub, setSub] = useState("");
  const [team, setTeam] = useState("");
  const [view, setView] = useState("simple");
  const [slip, setSlip] = useState(null);
  const tree = group === "direct" ? DIRECT_TREE[r.dept] : null;
  const subs = useMemo(() => {
    const names = tree ? tree.map(([n]) => n) : [];
    ls.forEach((l) => { if (l.sub && !names.includes(l.sub)) names.push(l.sub); });
    return names.map((n) => { const x = ls.filter((l) => l.sub === n); return { n, people: x.length, net: x.reduce((s, l) => s + (l.net || 0), 0) }; });
  }, [ls, tree]);
  const teams = useMemo(() => {
    if (!sub) return [];
    const defined = (tree?.find(([n]) => n === sub) || [])[1] || [];
    const names = [...defined];
    ls.forEach((l) => { if (l.sub === sub && l.team && !names.includes(l.team)) names.push(l.team); });
    return names.map((n) => { const x = ls.filter((l) => l.sub === sub && l.team === n); return { n, people: x.length, net: x.reduce((s, l) => s + (l.net || 0), 0) }; });
  }, [ls, sub, tree]);
  const shown = ls.filter((l) => (!sub || l.sub === sub) && (!team || l.team === team));
  const hasTeam = shown.some((l) => l.team || l.sub);
  const cols = view === "ext" ? extendedCols(period, hasTeam, rate, alwKeys) : simpleCols(period, hasTeam, group);
  const colsT = hasTeam ? cols.map((c) => (c.k === "team" ? { ...c, get: (l) => [l.sub, l.team].filter(Boolean).join(" · ") } : c)) : cols;
  const tot = colTotals(colsT, shown);
  const section = [r.dept, sub, team].filter(Boolean).join(" · ");
  const out = { section, group, period, ym, view, cols: colsT, lines: shown };
  const chip = (on, label, x, click, empty) => (
    <button key={label} onClick={click} className={`px-2 py-0.5 rounded-md border text-[11px] whitespace-nowrap ${on ? "bg-indigo-600 border-indigo-600 text-white font-bold" : empty ? "border-dashed border-slate-200 text-slate-300" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
      {label} <span className={on ? "text-indigo-100" : "text-slate-400"}>{x.people}{x.people ? ` · ${money0(x.net)}` : ""}</span>
    </button>
  );
  return (
    <div className="border-t border-slate-100">
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-slate-50/70">
        {subs.length > 0 && <>
          {chip(!sub, "All", { people: ls.length, net: ls.reduce((s, l) => s + (l.net || 0), 0) }, () => { setSub(""); setTeam(""); })}
          {subs.map((x) => chip(sub === x.n, x.n, x, () => { setSub(x.n); setTeam(""); }, !x.people))}
        </>}
        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[11px] font-bold">
            {[["simple", "Simple"], ["ext", "Extended"]].map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`px-2.5 py-1 ${view === k ? "bg-slate-800 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}
          </div>
          <button onClick={() => downloadXlsx(out)} className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet size={13} /> Excel</button>
          <button onClick={() => printPdf(out)} className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-rose-700 hover:bg-rose-50"><Printer size={13} /> PDF</button>
        </div>
      </div>
      {teams.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 px-3 py-1 bg-slate-50/40 border-t border-slate-100">
          <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">{sub}</span>
          {chip(!team, "All teams", { people: ls.filter((l) => l.sub === sub).length, net: ls.filter((l) => l.sub === sub).reduce((s, l) => s + (l.net || 0), 0) }, () => setTeam(""))}
          {teams.map((x) => chip(team === x.n, x.n.replace("Team ", "T"), x, () => setTeam(x.n), !x.people))}
        </div>
      )}
      <div className="overflow-x-auto max-h-[420px]">
        <table className="w-full text-[11px] whitespace-nowrap">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 sticky top-0 z-10">
            <tr>
              {colsT.map((c) => (
                <th key={c.k} title={c.tip || ""} className={`px-1.5 py-1 font-bold ${c.sticky ? "sticky left-0 bg-slate-50 z-20 text-left" : ["no", "emp", "title", "team", "pay", "rule", "hire", "days"].includes(c.k) ? "text-left" : "text-right"}`}>
                  <div className="text-[9px] font-normal normal-case text-slate-400 leading-tight">{c.km}</div>{c.en}{c.tip && <span className="text-indigo-400"> ⓘ</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((l, i) => (
              <tr key={l.employee_no} className="border-t border-slate-100 hover:bg-slate-50 group">
                {colsT.map((c) => {
                  const v = c.get(l, i);
                  return <td key={c.k} onClick={c.k === "name" ? () => setSlip(l) : undefined} title={c.k === "name" ? "Open payslip preview" : undefined} className={`px-1.5 py-0.5 ${c.k === "name" ? "cursor-pointer hover:underline hover:text-indigo-700 " : ""}${c.sticky ? "sticky left-0 bg-white group-hover:bg-slate-50 font-bold text-slate-800" : typeof v === "number" && c.k !== "no" ? "text-right" : "text-slate-500"} ${c.net ? "font-black text-indigo-700" : c.strong ? "font-bold" : c.neg && v ? "text-rose-600" : ""}`}>{v === 0 && c.k !== "no" ? "–" : fmtCell(v, c)}</td>;
                })}
              </tr>
            ))}
            <tr className="border-t-2 border-slate-300 bg-slate-100 font-bold sticky bottom-0">
              {colsT.map((c, i) => <td key={c.k} className={`px-1.5 py-1 ${c.sticky ? "sticky left-0 bg-slate-100" : "text-right"}`}>{c.sticky ? `Total · ${shown.length}` : fmtCell(tot[i], c)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      {view === "ext" && <div className="px-3 py-1 text-[10px] text-slate-400">ⓘ hover a header for how it is calculated · hourly = contract basic ÷ 208 · daily = contract basic ÷ 26 · TOS base and NSSF base in riel at {rate} · *NSSF to confirm</div>}
      {slip && <PayslipModal l={slip} ym={ym} alwKeys={alwKeys} onClose={() => setSlip(null)} />}
    </div>
  );
}

/* Payslip preview from a payroll line — the same rows as the Payslip tile (slipFromLine). */
function PayslipModal({ l, ym, alwKeys, onClose }) {
  const x = slipFromLine(l, alwKeys);
  if (!x) return null;
  const show = (r) => r.keep || (r.v && Math.abs(r.v) > 0.004);
  const Row = ({ r, neg }) => (
    <div className="flex items-baseline justify-between gap-3 py-0.5 text-[12px]">
      <span className="text-slate-600">{r.en}{r.sub ? <span className="ml-1 text-[10px] text-slate-400">{r.sub}</span> : null}<span className="block text-[9px] text-slate-400 leading-tight">{r.km}</span></span>
      <span className={`font-bold ${neg ? "text-rose-600" : "text-slate-800"}`}>{neg && r.v ? "−" : ""}{money(r.v)}</span>
    </div>
  );
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="w-[520px] max-h-[88vh] overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="rounded-t-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-white">
          <div className="flex items-center"><div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100">Payslip preview · {ymLabel(ym)}</div><button onClick={onClose} className="ml-auto text-indigo-100"><X size={16} /></button></div>
          <div className="text-lg font-black leading-tight">{l.name_en}</div>
          <div className="text-[11px] text-indigo-100">{l.employee_no} · {l.position} · {[x.dept, l.sub, l.team].filter(Boolean).join(" · ")}</div>
          <div className="text-[11px] text-indigo-100">{x.period.en} · {x.payMethod}</div>
        </div>
        <div className="grid grid-cols-2 gap-4 p-4">
          <div><div className="mb-1 text-[10px] font-black uppercase text-emerald-600">Earnings</div>{x.earn.filter(show).map((r) => <Row key={r.en} r={r} />)}
            <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 text-[12px] font-black"><span>Gross</span><span>{money(x.gross)}</span></div></div>
          <div><div className="mb-1 text-[10px] font-black uppercase text-rose-600">Deductions</div>{x.ded.filter(show).map((r) => <Row key={r.en} r={r} neg />)}
            <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 text-[12px] font-black"><span>Total</span><span className="text-rose-600">−{money(x.totalDed)}</span></div></div>
        </div>
        <div className="mx-4 mb-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2">
          <span className="text-sm font-black text-emerald-800">Net pay</span>
          <span className="text-right"><span className="block text-lg font-black text-emerald-700">{money(x.net)}</span><span className="text-[10px] text-emerald-700">≈ {Number(x.netKhr || 0).toLocaleString("en-US")} ៛ at {x.rate}</span></span>
        </div>
        <div className="px-4 pb-3 text-[10px] text-slate-400">Demo payslip — fake employee. Worked {x.worked}/{x.base} days{x.attDemo ? " · demo attendance" : " · from face-scan attendance"}.</div>
      </div>
    </div>
  );
}

/* Payroll tile (Gamini 2026-12-21): Payroll Management (generate + activity feed) → Review = the department view below. */
export default function PayrollPage({ onBack }) {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const b = sp.get("batch");
  if (!b) return <PayrollManage onBack={onBack} />;
  const [ym, group, period, dept] = b.split(".").map(decodeURIComponent);
  return <Payroll batch={{ ym, group, period, dept: dept || "" }} onManage={() => navigate("/dashboard/payroll")} />;
}

function Payroll({ batch, onManage }) {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);       // GET ?ym
  const [ctx, setCtx] = useState(null);         // month inputs
  const [ym, setYm] = useState(batch?.ym || "");
  const [group, setGroup] = useState(batch?.group || "direct");
  const [period, setPeriod] = useState(batch?.period || "");
  const [open, setOpen] = useState({});
  const [frozen, setFrozen] = useState({});     // dept → lines from the run
  const [signer, setSigner] = useState(SIGNERS[0].name);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [showSet, setShowSet] = useState(false);
  const [draftSet, setDraftSet] = useState(null);

  const loadInfo = useCallback((m) => fetch(`${API_RUNS}?ym=${m}`).then((r) => r.json()).then((d) => { if (!d.ok) throw new Error(d.error); setInfo(d); return d; }), []);

  useEffect(() => { if (!batch) setYm(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)); }, [batch]); // Phnom Penh month
  useEffect(() => {
    if (!ym) return;
    setErr(""); setCtx(null); setFrozen({}); setOpen({});
    Promise.all([loadInfo(ym), loadMonth(ym)]).then(([, c]) => setCtx(c)).catch((e) => setErr(`Could not load payroll — ${e.message}`));
  }, [ym, loadInfo]);

  const batchDoc = batch && info?.batches?.find((x) => x.group === group && x.period === period && (x.dept || "") === (batch.dept || ""));
  const settings = useMemo(() => (info?.settings && batchDoc?.rate ? { ...info.settings, rate: batchDoc.rate } : info?.settings), [info, batchDoc]);
  const periods = useMemo(() => (settings ? (settings.schedule[group] === "twice" ? ["p1", "p2"] : ["m"]) : []), [settings, group]);
  useEffect(() => { if (periods.length && !periods.includes(period)) setPeriod(periods[0]); }, [periods, period]);
  const pay = info?.payments?.find((p) => p.group === group && p.period === period);
  const billed = pay && pay.bill_status !== "draft";

  const lines = useMemo(() => (ctx && settings && period ? buildLines(ctx, group, period, settings) : []), [ctx, settings, group, period]);
  const blocks = useMemo(() => (ctx ? byDept(lines, ctx.depts).filter((b) => !batch?.dept || b.dept === batch.dept) : []), [lines, ctx, batch]);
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
  const hc = useMemo(() => (ctx && settings ? headcountCheck(ctx, settings) : null), [ctx, settings]);
  const nApproved = rows.filter((r) => r.status === "approved").length;
  const allApproved = rows.length > 0 && nApproved === rows.length;
  // HR PA knows this page and its filters (M4 method).
  usePaPageContext(ctx && settings && period ? {
    page: "Payroll", month: ym, group: GROUP_LABEL[group], period: PERIOD_LABEL[period],
    summary: `Payroll ${GROUP_LABEL[group]} · ${PERIOD_LABEL[period]} · ${ymLabel(ym)}: ${all.people} people, gross ${money0(all.gross)}, net ${money0(all.net)} · ${nApproved}/${rows.length} departments approved${pay ? ` · due ${dLabel(pay.due)} · bill ${pay.bill_status}` : ""}.\nDepartments: ${rows.map((r) => `${r.dept} ${r.status} (${r.t.people} people, net ${money0(r.t.net)})`).join("; ")}.`,
  } : null);
  const tabCount = (g) => (ctx && settings ? buildLines(ctx, g, settings.schedule[g] === "twice" ? "p1" : "m", settings).length : 0);
  const counts = useMemo(() => ({ direct: tabCount("direct"), indirect: tabCount("indirect") }), [ctx, settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const linesOf = (r) => (r.status === "draft" ? r.lines : (frozen[r.dept] || r.lines).map(withPlace));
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
      const d = await fetch(API_RUNS, json({ ym, group, period, by: signer, batch_id: batchDoc?.batch_id || undefined, ...body })).then((r) => r.json());
      if (!d.ok) alert(d.error || "Could not save");
      setFrozen((f) => { const c = { ...f }; if (body.dept) delete c[body.dept]; return c; });
      await loadInfo(ym);
      return d;
    } catch (e) { alert("Network problem — try again."); } finally { setBusy(""); }
  };
  const wf = useMemo(() => {
    const ok = (st) => rows.length > 0 && rows.every((r) => st.includes(r.status));
    const gm = !!batchDoc?.hist || (batch?.dept ? ok(["approved"]) : !!groupDoc);
    const hr = gm || ok(["checked", "approved"]);
    const paid = !!batchDoc?.hist || !!batchDoc?.paid_at || /Paid/.test(pay?.bill_status || "");
    return { prepared: true, hr, gm, paid };
  }, [rows, batchDoc, batch, groupDoc, pay]);
  const bulk = async (kind) => {
    setBusy(kind);
    const post = (body) => fetch(API_RUNS, json({ ym, group, period, by: signer, batch_id: batchDoc?.batch_id || undefined, ...body })).then((r) => r.json()).catch(() => ({ ok: false, error: "Network problem — try again." }));
    try {
      let res = [];
      if (kind === "hr") res = await Promise.all(rows.filter((r) => r.status === "draft").map((r) => post({ action: "check", dept: r.dept, lines: r.lines, totals: r.live })));
      if (kind === "gm") {
        res = await Promise.all(rows.filter((r) => r.status !== "approved").map((r) => post({ action: "approve", dept: r.dept, ...(r.status === "draft" ? { lines: r.lines, totals: r.live } : {}) })));
        if (!batch?.dept && res.every((d) => d.ok)) res.push(await post({ action: "approve_group", depts: rows.map((r) => r.dept) }));
      }
      if (kind === "paid") res = [await post({ action: "mark_paid", dept: batch?.dept || "" })];
      const bad = res.find((d) => !d.ok);
      if (bad) alert(bad.error || "Could not save");
      setFrozen({});
      await loadInfo(ym);
    } finally { setBusy(""); }
  };
  const deptAct = (r, action) => act(`${r.dept}:${action}`, { action, dept: r.dept, ...(action === "check" || (action === "approve" && r.status === "draft") ? { lines: r.lines, totals: r.live } : {}) });

  const groupOut = (view) => {
    const ls = rows.flatMap((r) => linesOf(r));
    const cols = view === "ext" ? extendedCols(period, true, settings?.rate, settings?.allowances?.[group]) : simpleCols(period, true, group);
    const withDept = [...cols.slice(0, 4), { k: "dept", en: "Section", km: "ផ្នែក", get: (l) => [l.dept_name, l.sub, l.team].filter(Boolean).join(" · ") }, ...cols.slice(4).filter((c) => c.k !== "team")];
    return { section: `${GROUP_LABEL[group]} — all sections`, group, period, ym, view, cols: withDept, lines: ls };
  };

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
      {batch && (
        <div className="px-4 lg:px-6 py-2.5 bg-[#0b1530] text-white flex flex-wrap items-center gap-3 shrink-0">
          <button onClick={onManage} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20"><Banknote size={14} /> Payroll Management</button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">Review batch · {ym && ymLabel(ym)}</div>
            <div className="text-lg font-black leading-tight">{batchDoc?.identity || `TFC-${(batch.dept || group).toUpperCase().replace(/&/g, "AND").replace(/[^A-Z0-9]+/g, "-")}`} <span className="text-sm font-bold text-indigo-200">· {PERIOD_NAME[period] || PERIOD_LABEL[period]}</span></div>
          </div>
          <div className="rounded-xl bg-white px-3 py-1.5"><StepDots steps={wf} big /></div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {batchDoc?.flagged?.length > 0 && <span className="rounded-lg bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-200" title="Generated with the attendance bypass">⚑ {batchDoc.flagged.length} staff with pending attendance</span>}
            {batchDoc?.hist && <span className="rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-indigo-100">Imported history · paid {batchDoc.totals?.people} staff · {money0(batchDoc.totals?.net)}</span>}
            {!batchDoc?.hist && !wf.hr && <button disabled={!!busy || billed || !rows.length} onClick={() => bulk("hr")} className="rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-black hover:bg-blue-400">{busy === "hr" ? "Checking…" : "HR check all"}</button>}
            {!batchDoc?.hist && wf.hr && !wf.gm && <button disabled={!!busy || billed} onClick={() => bulk("gm")} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black hover:bg-emerald-400">{busy === "gm" ? "Approving…" : "GM approve"}</button>}
            {!batchDoc?.hist && wf.gm && !wf.paid && <button disabled={!!busy} onClick={() => bulk("paid")} className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black hover:bg-amber-400">{busy === "paid" ? "Saving…" : "Mark paid"}</button>}
            {wf.paid && <span className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-xs font-black text-emerald-300"><CheckCircle2 size={14} /> Paid</span>}
          </div>
        </div>
      )}
      <div className={`px-6 lg:px-8 py-2.5 border-b border-slate-100 flex items-center bg-white shrink-0 ${batch ? "hidden" : ""}`}>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Payroll <span className="text-slate-400 font-bold normal-case text-sm">បៀវត្សរ៍</span></h2>
          <div className="text-xs text-slate-400">{COMPANY} · Direct = production workers, paid twice · Indirect = office staff, paid once</div>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {!batch && <>{["direct", "indirect"].map((g) => (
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
        </div></>}
        {batch && <span className="text-sm font-black text-slate-700">{GROUP_LABEL[group]}{batch.dept ? ` · ${batch.dept}` : ""} · {PERIOD_NAME[period] || PERIOD_LABEL[period]} · {ym && ymLabel(ym)}</span>}
        <label className="flex items-center gap-1 text-xs text-slate-500">By
          <select value={signer} onChange={(e) => setSigner(e.target.value)} className={inputCls}>{SIGNERS.map((s) => <option key={s.name} value={s.name}>{s.name} · {s.role}</option>)}</select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => { setDraftSet(JSON.parse(JSON.stringify(settings))); setShowSet(true); }} disabled={!settings} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Settings2 size={14} /> Payroll profiles</button>
          <button onClick={() => navigate("/dashboard/payroll-bill")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Receipt size={14} /> Payroll Bill</button>
          <button onClick={askPa} disabled={!ctx} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
        {!ctx && !err && <LoadingSkeleton label="Loading payroll…" />}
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
              {billed && <span className="flex items-center gap-1 text-amber-700 font-bold"><Lock size={12} /> {pay.salary_bill_no} {pay.bill_status} — locked</span>}
              {groupDoc ? (
                <span className="flex items-center gap-1 text-emerald-700 font-bold"><CheckCircle2 size={13} /> Group approved by {groupDoc.approved_by} · {atLabel(groupDoc.approved_at)}</span>
              ) : <span className="text-slate-400">Approve every section, then the group → Payroll Bill → Accounting.</span>}
              {hc && <span className={`flex items-center gap-1 font-bold ${hc.none.length || hc.direct + hc.indirect !== hc.total ? "text-rose-600" : "text-emerald-700"}`} title={hc.none.length ? `No pay profile: ${hc.none.join(", ")}` : "Every active employee is in exactly one tab"}>
                {hc.none.length ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />} Direct {hc.direct} + Indirect {hc.indirect} = {hc.direct + hc.indirect} / {hc.total} staff{hc.none.length ? ` · ${hc.none.length} without pay profile` : " ✓"}
              </span>}
              <div className="ml-auto flex items-center gap-2">
                <button onClick={() => downloadXlsx(groupOut("ext"))} title="Every section, extended view" className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 font-bold text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet size={13} /> Group Excel</button>
                <button onClick={() => printPdf(groupOut("simple"))} title="Every section, simple view" className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 font-bold text-rose-700 hover:bg-rose-50"><Printer size={13} /> PDF</button>
                {groupDoc ? (!billed && <button disabled={!!busy} onClick={() => act("ug", { action: "unapprove_group" })} className="px-2 py-1 rounded-lg border border-rose-200 font-bold text-rose-600 hover:bg-rose-50">Unapprove group</button>)
                  : <button disabled={!allApproved || !!busy} onClick={() => act("ag", { action: "approve_group", depts: rows.map((r) => r.dept) })} title={allApproved ? "" : "Every department must be approved first"} className={`px-2.5 py-1 rounded-lg font-bold ${allApproved ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-100 text-slate-400 cursor-not-allowed"}`}>Approve {GROUP_LABEL[group]} {PERIOD_LABEL[period].toLowerCase()}</button>}
              </div>
            </div>

            {rows.map((r) => {
              const isOpen = !!open[r.dept];
              const ls = linesOf(r);
              return (
                <div key={r.dept} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className={`flex m-wrap items-center gap-3 px-3 py-1.5 text-xs ${isOpen ? "bg-indigo-50/60" : ""}`}>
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
                    <span className="flex-1 m-hide text-[10px] text-slate-400 truncate">
                      {r.run?.checked_by && `checked ${r.run.checked_by} ${atLabel(r.run.checked_at)}`}{r.run?.approved_by && ` · approved ${r.run.approved_by} ${atLabel(r.run.approved_at)}`}
                      {r.drift && <span className="text-amber-600 font-bold"> · recalculated net differs ({money(r.live.net)})</span>}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!billed && r.status === "draft" && <button disabled={!!busy} onClick={() => deptAct(r, "check")} className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700">Check</button>}
                      {!billed && r.status === "checked" && <>
                        <button disabled={!!busy} onClick={() => deptAct(r, "reset")} className="px-2 py-1 rounded-lg border border-slate-200 font-bold text-slate-500 hover:bg-slate-50">Draft</button>
                        <button disabled={!!busy} onClick={() => deptAct(r, "approve")} className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700">Approve</button>
                      </>}
                      {!billed && r.status === "approved" && <button disabled={!!busy} onClick={() => deptAct(r, "unapprove")} className="px-2 py-1 rounded-lg border border-rose-200 font-bold text-rose-600 hover:bg-rose-50">Unapprove</button>}
                      {billed && <Lock size={13} className="text-amber-600" />}
                    </div>
                  </div>
                  {isOpen && <SectionTable r={r} ls={ls} ym={ym} group={group} period={period} rate={settings.rate} alwKeys={settings.allowances?.[group]} />}
                </div>
              );
            })}
            {!rows.length && <div className="text-center text-slate-400 text-sm py-8">Nobody in {GROUP_LABEL[group]} for {ymLabel(ym)}.</div>}
            <div className="text-[10px] text-slate-400 px-1">{group === "direct" ? "Worker calc: daily/hourly basis (÷26 / ÷208), OT from attendance 150% / Sun-Hol 200%, attendance bonus, seniority, garment-sector meal / transport / housing" : "Staff calc: fixed monthly salary, staff allowances (travel, food, phone, position, housing), OT only for OT-eligible titles"} · basic and allowances from HR Settings → Pay & benefits (job title) + personal raises · {ctx.att ? "OT, absence and late from scan attendance" : "OT, absence and late are demo values (the scan feed is used once the month is over)"} · TOS = same bands as the TOS page · *NSSF 2% employee on ៛600k–1.5M (Prakas 234) — to confirm · bank accounts are fake.</div>
          </div>
        )}
      </div>

      {showSet && draftSet && (
        <div className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center" onClick={() => setShowSet(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-4 w-[720px] max-h-[90vh] overflow-y-auto text-xs space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center"><b className="text-sm">Payroll profiles — Direct and Indirect are set up separately</b><button onClick={() => setShowSet(false)} className="ml-auto p-1 text-slate-400"><X size={16} /></button></div>
            <div className="grid grid-cols-2 gap-3">
              {["direct", "indirect"].map((g) => {
                const twice = draftSet.schedule[g] === "twice";
                const setD = (patch) => setDraftSet((d) => ({ ...d, ...patch(d) }));
                return (
                  <div key={g} className={`rounded-xl border p-3 space-y-2 ${g === "direct" ? "border-indigo-200" : "border-sky-200"}`}>
                    <div><div className="text-[10px] text-slate-400">{GROUP_KM[g]}</div><b className="text-sm">{GROUP_LABEL[g]} — {g === "direct" ? "production workers" : "office staff"}</b></div>
                    <label className="flex items-center gap-2"><span className="w-20 font-bold">Pay</span>
                      <select value={draftSet.schedule[g]} onChange={(e) => setD((d) => ({ schedule: { ...d.schedule, [g]: e.target.value } }))} className={inputCls}>
                        <option value="twice">Twice a month</option><option value="monthly">Once a month</option>
                      </select>
                    </label>
                    {twice ? <>
                      <label className="flex items-center gap-2"><span className="w-20 font-bold">Payment 1</span>
                        <select value={draftSet.advance.mode} onChange={(e) => setD((d) => ({ advance: { ...d.advance, mode: e.target.value } }))} className={inputCls}><option value="fixed">Fixed $</option><option value="pct">% of basic</option></select>
                        {draftSet.advance.mode === "pct"
                          ? <input type="number" value={draftSet.advance.pct} onChange={(e) => setD((d) => ({ advance: { ...d.advance, pct: e.target.value } }))} className={`${inputCls} w-14`} />
                          : <input type="number" value={draftSet.advance.fixed_usd} onChange={(e) => setD((d) => ({ advance: { ...d.advance, fixed_usd: e.target.value } }))} className={`${inputCls} w-16`} />}
                        by day <input type="number" value={draftSet.days.p1} onChange={(e) => setD((d) => ({ days: { ...d.days, p1: e.target.value } }))} className={`${inputCls} w-12`} />
                      </label>
                      <label className="flex items-center gap-2"><span className="w-20 font-bold">Payment 2</span>balance, day <input type="number" value={draftSet.days.p2} onChange={(e) => setD((d) => ({ days: { ...d.days, p2: e.target.value } }))} className={`${inputCls} w-12`} /> of next month</label>
                    </> : <label className="flex items-center gap-2"><span className="w-20 font-bold">Pay day</span>day <input type="number" value={draftSet.days.m} onChange={(e) => setD((d) => ({ days: { ...d.days, m: e.target.value } }))} className={`${inputCls} w-12`} /> of next month</label>}
                    <label className="flex items-center gap-2"><span className="w-20 font-bold">OT</span>
                      <select value={draftSet.ot[g]} onChange={(e) => setD((d) => ({ ot: { ...d.ot, [g]: e.target.value } }))} className={inputCls}>
                        <option value="eligible">OT-eligible job titles, from attendance</option><option value="none">No OT</option>
                      </select>
                    </label>
                    <div><div className="font-bold mb-1">Allowances paid <span className="font-normal text-slate-400">(amounts per job title in Pay & benefits)</span></div>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                        {Object.entries(ALW_LABEL).map(([k, [en]]) => (
                          <label key={k} className="flex items-center gap-1.5"><input type="checkbox" checked={draftSet.allowances[g].includes(k)} onChange={(e) => setD((d) => ({ allowances: { ...d.allowances, [g]: e.target.checked ? [...d.allowances[g], k] : d.allowances[g].filter((x) => x !== k) } }))} />{en}</label>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <label className="flex items-center gap-2"><span className="font-bold">KHR rate (NSSF, TOS)</span><input type="number" value={draftSet.rate} onChange={(e) => setDraftSet({ ...draftSet, rate: e.target.value })} className={`${inputCls} w-24`} /></label>
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[10px] text-amber-800">Cambodia: Labour Law Art. 116 — labourers paid at least twice a month (≤16 days apart). Prakas 442 (2018) asks twice-monthly pay for all employees. Office staff on one monthly payment is Gamini's rule — check with the law session before go-live.</div>
            <div className="flex justify-end gap-2"><button onClick={() => setShowSet(false)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold">Cancel</button><button onClick={saveSettings} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">Save</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
