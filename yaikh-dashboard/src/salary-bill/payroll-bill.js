/* Salary Bill → Payroll Bill (Gamini 2026-12-17), demo TEST FACTORY CO LTD. The summary / report side of Payroll and
 * the money request to Accounting. Three tabs:
 *   Direct payroll bill   — the month's Direct payroll as TWO requests: Payment 1 ($100 advance, by the 25th) and
 *                           Payment 2 (balance, 10th of next month). Totals by production section.
 *   Indirect payroll bill — one request (10th of next month). Totals by office section.
 *   Master payroll        — the whole factory for the month: columns = sections left to right (office first, then
 *                           production), rows = line items, Grand total. Excel + PDF.
 * Only APPROVED payroll can be sent. "Send to Accounting" creates the Accounting Salary Bill (HR · Salary Bill →
 * Verify Request → Approve → Cashier payout); the request shows that status. API /api/payroll-bills.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileSpreadsheet, Printer, Sparkles, CheckCircle2, Circle, AlertTriangle, Lock, Users, Send, XCircle } from "lucide-react";
import {
  API_BILLS, COMPANY, loadMonth, buildLines, PERIOD_KM, GROUP_KM, ymLabel, dLabel, atLabel, money, money0, SIGNERS, monthsAround, csvDownload,
  LoadingSkeleton,
} from "./payroll-lines";

const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const ST = {
  draft: "bg-slate-100 text-slate-600 border-slate-200", checked: "bg-blue-50 text-blue-700 border-blue-200", approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Submitted: "bg-blue-50 text-blue-700 border-blue-200", "Accounting Verified": "bg-violet-50 text-violet-700 border-violet-200", "Finance Approved": "bg-amber-50 text-amber-700 border-amber-200",
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-200", Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};
const Chip = ({ s, children }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${ST[s] || ST.draft}`}>{children || s}</span>;
const STEPS = [["approved", "Payroll approved", "បៀវត្សរ៍អនុម័ត"], ["Submitted", "Sent · verify", "ផ្ញើ · ផ្ទៀងផ្ទាត់"], ["Accounting Verified", "Finance approve", "អនុម័ត"], ["Finance Approved", "Cashier payout", "បើកប្រាក់"], ["Paid", "Paid", "បានបើក"]];
const stepIndex = (p) => (p.acct?.status === "Paid" ? 4 : p.acct?.status === "Finance Approved" ? 3 : p.acct?.status === "Accounting Verified" ? 2 : p.acct && p.acct.status !== "Rejected" ? 1 : p.group_approved ? 0 : -1);
const reqTitle = (p) => (p.group === "direct" ? (p.period === "p1" ? "Payment 1 · $100 advance" : p.period === "p2" ? "Payment 2 · balance" : "Monthly payment") : p.period === "m" ? "Monthly salary" : `Payment ${p.period === "p1" ? 1 : 2}`);

/* Section of a line for the bill / master: production split by sub-section (Sewing A/B/C, Finishing, Packing, Export). */
const sectionOf = (l) => {
  if (l.group === "direct" && l.dept_name === "Sewing") return `Sewing ${String(l.sub || "Section A").replace("Section ", "")}`;
  if (l.group === "direct" && l.dept_name === "Packing & Finishing") return l.sub || "Packing";
  return l.dept_name;
};
const PROD_ORDER = ["Warehouse", "Cutting", "Sewing A", "Sewing B", "Sewing C", "Finishing", "Packing", "Export warehouse", "Production"];
const sumBy = (ls, f) => r2(ls.reduce((s, l) => s + (Number(f(l)) || 0), 0));

/* Master payroll rows: [label, km, fn(lines)] */
const MASTER_ROWS = [
  ["Headcount", "ចំនួនបុគ្គលិក", (ls) => ls.length, "n"],
  ["Basic", "ប្រាក់ខែគោល", (ls) => sumBy(ls, (l) => l.basic)],
  ["Attendance bonus", "រង្វាន់វត្តមាន", (ls) => sumBy(ls, (l) => l.att_bonus)],
  ["Seniority", "អតីតភាព", (ls) => sumBy(ls, (l) => l.seniority)],
  ["Transport / housing", "ធ្វើដំណើរ/ស្នាក់នៅ", (ls) => sumBy(ls, (l) => (l.alw_transport ?? 0) + (l.alw_transport_temp ?? 0) + (l.alw_dorm ?? 0) + (l.alw_travel === undefined && l.alw_transport === undefined ? l.transport : 0))],
  ["Travel", "ធ្វើដំណើរការងារ", (ls) => sumBy(ls, (l) => l.alw_travel)],
  ["Meal / OT meal", "អាហារ", (ls) => sumBy(ls, (l) => (l.meal || 0) + (l.rice || 0))],
  ["Phone", "ទូរស័ព្ទ", (ls) => sumBy(ls, (l) => l.alw_phone)],
  ["Position", "មុខតំណែង", (ls) => sumBy(ls, (l) => l.alw_position)],
  ["Skill / child / other", "ផ្សេងៗ", (ls) => sumBy(ls, (l) => (l.alw_skill || 0) + (l.alw_child || 0) + (l.alw_phone === undefined && l.alw_position === undefined ? l.other_allow || 0 : 0))],
  ["OT hours", "ម៉ោងបន្ថែម", (ls) => sumBy(ls, (l) => (l.ot150_h || 0) + (l.ot_sun_h || 0) + (l.ot_hol_h || 0) + (l.ot_night_h || 0)), "n"],
  ["OT pay", "ថ្លៃម៉ោងបន្ថែម", (ls) => sumBy(ls, (l) => l.ot_pay)],
  ["Incentive", "ប្រាក់លើកទឹកចិត្ត", (ls) => sumBy(ls, (l) => l.incentive)],
  ["Bonus / retro", "រង្វាន់/បង្គ្រប់", (ls) => sumBy(ls, (l) => (l.one_time_bonus || 0) + (l.retro_pay || 0))],
  ["GROSS", "ប្រាក់សរុប", (ls) => sumBy(ls, (l) => l.gross), "b"],
  ["Absence / late", "អវត្តមាន/យឺត", (ls) => sumBy(ls, (l) => (l.absence_ded || 0) + (l.late_ded || 0) + (l.unpaid_ded || 0)), "neg"],
  ["Unpaid leave", "ច្បាប់គ្មានប្រាក់", (ls) => sumBy(ls, (l) => l.unpaid_leave_ded), "neg"],
  ["Advance (paid 25th)", "បុរេប្រទាន", (ls) => sumBy(ls, (l) => l.advance), "neg"],
  ["NSSF 2% employee*", "ប.ស.ស", (ls) => sumBy(ls, (l) => l.nssf_emp), "neg"],
  ["TOS", "ពន្ធប្រាក់ខែ", (ls) => sumBy(ls, (l) => l.tos), "neg"],
  ["Union / other", "សហជីព/ផ្សេង", (ls) => sumBy(ls, (l) => (l.union_fees || 0) + (l.other_ded || 0)), "neg"],
  ["NET PAY", "ប្រាក់ទទួល", (ls) => sumBy(ls, (l) => l.net), "net"],
  ["  Bank", "ធនាគារ", (ls) => sumBy(ls.filter((l) => l.pay_method !== "cash"), (l) => l.net)],
  ["  Cash", "សាច់ប្រាក់", (ls) => sumBy(ls.filter((l) => l.pay_method === "cash"), (l) => l.net)],
  ["NSSF employer (cost)", "ប.ស.ស និយោជក", (ls) => sumBy(ls, (l) => l.nssf_er)],
];
const fmt = (v, kind) => (kind === "n" ? String(v || "–") : v ? Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–");

export default function PayrollBill() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("direct");
  const [ym, setYm] = useState("");
  const [bill, setBill] = useState(null);
  const [approvedLines, setApprovedLines] = useState({}); // key → lines
  const [ctx, setCtx] = useState(null);
  const [signer, setSigner] = useState(SIGNERS[0].name);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => { setYm(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)); }, []);
  const load = useCallback(async (m) => {
    const d = await fetch(`${API_BILLS}?ym=${m}`).then((r) => r.json());
    if (!d.ok) throw new Error(d.error);
    const al = {};
    await Promise.all(d.payments.map(async (p) => { const x = await fetch(`${API_BILLS}?ym=${m}&key=${encodeURIComponent(p.key)}&lines=1`).then((r) => r.json()).catch(() => null); al[p.key] = x?.lines || []; }));
    setApprovedLines(al); setBill(d);
    return d;
  }, []);
  useEffect(() => {
    if (!ym) return;
    setErr(""); setBill(null); setCtx(null);
    Promise.all([load(ym), loadMonth(ym)]).then(([, c]) => setCtx(c)).catch((e) => setErr(`Could not load the bill — ${e.message}`));
  }, [ym, load]);

  /* Expected lines (live calc) per payment, for pending sections and the master payroll. */
  const live = useMemo(() => {
    if (!ctx || !bill) return {};
    return Object.fromEntries(bill.payments.map((p) => [p.key, buildLines(ctx, p.group, p.period, bill.settings)]));
  }, [ctx, bill]);

  const pays = useMemo(() => (bill?.payments || []).map((p) => {
    const t = p.frozen || p.live;
    const runBy = new Map(p.depts.map((d) => [d.dept, d]));
    const appr = (approvedLines[p.key] || []).map((l) => ({ ...l, group: p.group }));
    const exp = (live[p.key] || []);
    const secs = new Map();
    appr.forEach((l) => { const k = sectionOf(l); if (!secs.has(k)) secs.set(k, { name: k, dept: l.dept_name, lines: [], status: "approved" }); secs.get(k).lines.push(l); });
    exp.forEach((l) => { const r = runBy.get(l.dept_name); if (r?.status === "approved") return; const k = sectionOf(l); if (!secs.has(k)) secs.set(k, { name: k, dept: l.dept_name, lines: [], status: r?.status || "draft", pending: true }); secs.get(k).lines.push(l); });
    const order = (n) => { const i = PROD_ORDER.indexOf(n); if (i >= 0) return 100 + i; const d = ctx?.depts?.findIndex((x) => x.name === n); return d >= 0 ? d : 200; };
    const sections = [...secs.values()].sort((a, b) => order(a.name) - order(b.name));
    return { ...p, t, sections, pending: sections.filter((s) => s.pending) };
  }), [bill, approvedLines, live, ctx]);

  const send = async (p) => {
    if (!window.confirm(`Send ${reqTitle(p)} (${money(p.t.net)}, ${p.t.people} people) to Accounting as a Salary Bill request?`)) return;
    setBusy(p.key);
    try {
      const d = await fetch(API_BILLS, json({ ym, key: p.key, action: "send", by: signer })).then((r) => r.json());
      if (!d.ok) alert(d.error || "Could not send"); else await load(ym);
    } catch (e) { alert("Network problem — try again."); } finally { setBusy(""); }
  };
  const bankFile = (p, method) => {
    const ls = (approvedLines[p.key] || []).filter((l) => (method === "cash" ? l.pay_method === "cash" : l.pay_method !== "cash"));
    const head = method === "cash" ? ["No", "Emp no", "Name", "Section", "Net USD", "Net KHR", "Signature"] : ["No", "Emp no", "Name", "Section", "Bank", "Account", "Amount USD"];
    csvDownload(`${method === "cash" ? "cash-list" : "bank-transfer"}-${ym}-${p.key.replace(":", "-")}.csv`, [head, ...ls.map((l, i) => (method === "cash" ? [i + 1, l.employee_no, l.name_en, sectionOf({ ...l, group: p.group }), l.net, l.net_khr, ""] : [i + 1, l.employee_no, l.name_en, sectionOf({ ...l, group: p.group }), l.bank, l.account, l.net]))]);
  };

  /* ---- master payroll: office sections then production; approved lines where approved, live otherwise */
  const master = useMemo(() => {
    if (!bill || !ctx) return null;
    const finalKeys = bill.payments.filter((p) => p.period !== "p1");
    const cols = new Map();
    finalKeys.forEach((p) => {
      const runBy = new Map(p.depts.map((d) => [d.dept, d]));
      const appr = (approvedLines[p.key] || []).map((l) => ({ ...l, group: p.group }));
      const rest = (live[p.key] || []).filter((l) => runBy.get(l.dept_name)?.status !== "approved");
      [...appr, ...rest].forEach((l) => {
        const k = sectionOf(l);
        if (!cols.has(k)) cols.set(k, { name: k, group: p.group, lines: [], approved: true });
        const c = cols.get(k); c.lines.push(l); if (runBy.get(l.dept_name)?.status !== "approved") c.approved = false;
      });
    });
    const order = (c) => { if (c.group === "indirect") { const d = ctx.depts.findIndex((x) => x.name === c.name); return d >= 0 ? d : 90; } const i = PROD_ORDER.indexOf(c.name); return 100 + (i >= 0 ? i : 50); };
    const list = [...cols.values()].sort((a, b) => order(a) - order(b));
    const all = list.flatMap((c) => c.lines);
    return { list, all, nOffice: list.filter((c) => c.group === "indirect").length };
  }, [bill, ctx, approvedLines, live]);

  const masterXlsx = async () => {
    const XLSX = await import("xlsx");
    const rows = [[COMPANY], [`Master payroll · ${ymLabel(ym)} · office then production · demo data`], [],
      ["Line item", ...master.list.map((c) => `${c.name}${c.approved ? "" : " (draft)"}`), "Office total", "Production total", "GRAND TOTAL"],
      ...MASTER_ROWS.map(([en, , f]) => [en.trim(), ...master.list.map((c) => f(c.lines)), f(master.list.filter((c) => c.group === "indirect").flatMap((c) => c.lines)), f(master.list.filter((c) => c.group === "direct").flatMap((c) => c.lines)), f(master.all)])];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 22 }, ...master.list.map(() => ({ wch: 13 })), { wch: 14 }, { wch: 15 }, { wch: 14 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, `Master ${ym}`);
    XLSX.writeFile(wb, `master-payroll-${ym}.xlsx`);
  };
  const masterPdf = () => {
    const w = window.open("", "_blank"); if (!w) { alert("Allow pop-ups to print."); return; }
    const off = master.list.filter((c) => c.group === "indirect").flatMap((c) => c.lines), prod = master.list.filter((c) => c.group === "direct").flatMap((c) => c.lines);
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Master payroll ${ymLabel(ym)}</title><style>
      @page{size:A3 landscape;margin:8mm}body{font:8px system-ui,sans-serif;margin:0;color:#111}h1{font-size:13px;margin:0}.sub{font-size:10px;margin:2px 0 6px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:2px 3px;white-space:nowrap;text-align:right}th{background:#eef2ff}td:first-child,th:first-child{text-align:left}
      tr.b td{font-weight:bold;background:#f3f4f6}tr.net td{font-weight:bold;background:#e0e7ff}th.o{background:#e0f2fe}.g{font-weight:bold;background:#fef3c7}</style></head><body>
      <h1>${COMPANY} — Master payroll · ${ymLabel(ym)}</h1><div class="sub">Office sections (Indirect, paid 10th) then production sections (Direct, $100 by 25th + balance 10th) · ${master.all.length} people · printed ${new Date().toISOString().slice(0, 10)} · demo data</div>
      <table><tr><th>Line item</th>${master.list.map((c) => `<th class="${c.group === "indirect" ? "o" : ""}">${c.name}${c.approved ? "" : "*"}</th>`).join("")}<th>Office</th><th>Production</th><th class="g">GRAND TOTAL</th></tr>
      ${MASTER_ROWS.map(([en, , f, k]) => `<tr class="${k === "b" ? "b" : k === "net" ? "net" : ""}"><td>${en}</td>${master.list.map((c) => `<td>${fmt(f(c.lines), k)}</td>`).join("")}<td>${fmt(f(off), k)}</td><td>${fmt(f(prod), k)}</td><td class="g">${fmt(f(master.all), k)}</td></tr>`).join("")}</table>
      <div class="sub">* section not approved yet (draft figures). Prepared ____________ Checked ____________ Approved ____________</div><script>setTimeout(()=>print(),300)</script></body></html>`);
    w.document.close();
  };
  const printBill = (g) => {
    const list = pays.filter((p) => p.group === g);
    const w = window.open("", "_blank"); if (!w) { alert("Allow pop-ups to print."); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${g} payroll bill ${ymLabel(ym)}</title><style>
      @page{size:A4 landscape;margin:10mm}body{font:11px system-ui,sans-serif;color:#111;margin:0}h1{font-size:15px;margin:0}h3{font-size:12px;margin:14px 0 4px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:3px 5px;text-align:right}th{background:#eef2ff}td:first-child,th:first-child{text-align:left}tr.t td{font-weight:bold;background:#f3f4f6}.w{color:#b45309}</style></head><body>
      <h1>${COMPANY} — ${g === "direct" ? "Direct" : "Indirect"} payroll bill · ${ymLabel(ym)}</h1><div>${bill.no} · printed ${new Date().toISOString().slice(0, 10)} · demo data</div>
      ${list.map((p) => `<h3>${reqTitle(p)} — due ${dLabel(p.due)} · ${p.salary_bill_no ? `${p.salary_bill_no} · ${p.acct?.status || ""}` : "not sent"}</h3>
        <table><tr><th>Section</th><th>People</th><th>${p.period === "p1" ? "Advance" : "Gross"}</th><th>Deductions</th><th>Net</th><th>Bank</th><th>Cash</th><th>Payroll</th></tr>
        ${p.sections.map((s) => `<tr><td>${s.name}</td><td>${s.lines.length}</td><td>${money(sumBy(s.lines, (l) => l.gross))}</td><td>${money(sumBy(s.lines, (l) => (l.total_ded || 0) + (l.advance || 0)))}</td><td>${money(sumBy(s.lines, (l) => l.net))}</td><td>${money(sumBy(s.lines.filter((l) => l.pay_method !== "cash"), (l) => l.net))}</td><td>${money(sumBy(s.lines.filter((l) => l.pay_method === "cash"), (l) => l.net))}</td><td>${s.pending ? s.status : "approved"}</td></tr>`).join("")}
        <tr class="t"><td>Approved total</td><td>${p.t.people}</td><td>${money(p.t.gross)}</td><td>${money(p.t.total_ded + p.t.advance)}</td><td>${money(p.t.net)}</td><td>${money(p.t.bank_net)}</td><td>${money(p.t.cash_net)}</td><td></td></tr></table>
        ${p.pending.length ? `<p class="w">Pending approval (not in the request): ${p.pending.map((s) => s.name).join(", ")}</p>` : ""}`).join("")}
      <p style="margin-top:18px">Prepared (HR) ____________ &nbsp; Verified (Accounting) ____________ &nbsp; Approved (Finance) ____________</p><script>setTimeout(()=>print(),300)</script></body></html>`);
    w.document.close();
  };
  const askPa = () => {
    const text = `Payroll Bill ${bill.no} (${ymLabel(ym)}, ${COMPANY}): ${pays.map((p) => `${p.group} ${reqTitle(p)} due ${dLabel(p.due)} ${p.acct?.status || (p.group_approved ? "approved, not sent" : "not approved")}, net ${money0(p.t.net)}, pending ${p.pending.length}`).join("; ")}. What should HR and Accounting do next?`;
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const groupPays = pays.filter((p) => p.group === tab);
  const groupNet = (g) => pays.filter((p) => p.group === g).reduce((s, p) => s + (p.t?.net || 0), 0);

  const RequestCard = ({ p }) => {
    const si = stepIndex(p);
    const sent = p.status === "sent" && p.acct?.status !== "Rejected";
    const canSend = !sent && !!p.group_approved && p.t.people > 0;
    return (
      <div className={`rounded-xl border bg-white p-3 flex flex-col gap-2 min-w-0 ${p.group === "indirect" ? "border-sky-200" : "border-indigo-200"}`}>
        <div className="flex items-start gap-2">
          <div className="min-w-0">
            <div className="text-[10px] text-slate-400">{GROUP_KM[p.group]} · {PERIOD_KM[p.period]}</div>
            <div className="font-black text-slate-800 text-sm">{reqTitle(p)} <span className="font-normal text-slate-500 text-xs">· {p.period === "p1" ? "by" : "on"} <b>{dLabel(p.due)}</b></span></div>
            <div className="text-[11px] text-slate-500">{p.salary_bill_no ? <>Accounting request <b className="text-slate-800">{p.salary_bill_no}</b> · sent {p.sent_by} {atLabel(p.sent_at)}</> : "Not sent to Accounting yet"}</div>
          </div>
          <div className="ml-auto">{p.acct ? <Chip s={p.acct.status} /> : <Chip s={p.group_approved ? "approved" : "draft"}>{p.group_approved ? "approved" : "not approved"}</Chip>}</div>
        </div>
        <div className="flex items-start gap-1">
          {STEPS.map(([k, en, km], i) => (
            <div key={k} className="flex-1 min-w-0 text-center">
              {i <= si ? <CheckCircle2 size={14} className="mx-auto text-emerald-600" /> : <Circle size={14} className="mx-auto text-slate-300" />}
              <div className="text-[8px] text-slate-400 leading-tight truncate">{km}</div>
              <div className={`text-[10px] font-bold leading-tight ${i <= si ? "text-slate-700" : "text-slate-400"}`}>{en}</div>
            </div>
          ))}
        </div>
        {p.acct?.status === "Rejected" && <div className="flex items-center gap-1 text-[11px] text-rose-700 font-bold"><XCircle size={13} /> Accounting rejected {p.salary_bill_no} — fix the payroll and send again.</div>}
        <div className="grid grid-cols-5 gap-1.5 text-center">
          {[["People", p.t.people, ""], [p.period === "p1" ? "Advance" : "Gross", money0(p.t.gross), ""], ["Deductions", money0(p.t.total_ded + p.t.advance), "text-rose-600"], ["Net", money0(p.t.net), "text-indigo-700"], ["NSSF / TOS", `${money0(p.t.nssf_emp)} / ${money0(p.t.tos)}`, "text-slate-500"]].map(([l, v, c]) => (
            <div key={l} className="rounded-lg bg-slate-50 py-1"><div className="text-[9px] uppercase font-bold text-slate-400">{l}</div><div className={`text-sm font-black ${c}`}>{v}</div></div>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <button onClick={() => bankFile(p, "bank")} disabled={!p.t.bank_people} className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-left hover:bg-slate-50"><span className="text-[9px] uppercase font-bold text-slate-400">Bank transfer <Download size={10} className="inline" /></span> <b>{money0(p.t.bank_net)}</b> <span className="text-slate-400">· {p.t.bank_people}</span></button>
          <button onClick={() => bankFile(p, "cash")} disabled={!p.t.cash_people} className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-left hover:bg-slate-50"><span className="text-[9px] uppercase font-bold text-slate-400">Cash list <Download size={10} className="inline" /></span> <b>{money0(p.t.cash_net)}</b> <span className="text-slate-400">· {p.t.cash_people}</span></button>
        </div>
        <div className="overflow-y-auto max-h-[300px]">
          <table className="w-full text-[11px]">
            <thead className="text-[9px] uppercase text-slate-400 sticky top-0 bg-white"><tr><th className="text-left font-bold">Section</th><th className="text-right font-bold">Ppl</th><th className="text-right font-bold">{p.period === "p1" ? "Advance" : "Gross"}</th><th className="text-right font-bold">Ded.</th><th className="text-right font-bold">Net</th><th className="text-right font-bold">Bank</th><th className="text-right font-bold">Cash</th><th className="text-right font-bold">Payroll</th></tr></thead>
            <tbody>
              {p.sections.map((s) => (
                <tr key={s.name} className={`border-t border-slate-100 ${s.pending ? "text-slate-400" : ""}`}>
                  <td className="py-0.5 font-semibold">{s.name}</td>
                  <td className="text-right">{s.lines.length}</td>
                  <td className="text-right">{money0(sumBy(s.lines, (l) => l.gross))}</td>
                  <td className="text-right">{money0(sumBy(s.lines, (l) => (l.total_ded || 0) + (l.advance || 0)))}</td>
                  <td className="text-right font-bold">{money0(sumBy(s.lines, (l) => l.net))}</td>
                  <td className="text-right">{money0(sumBy(s.lines.filter((l) => l.pay_method !== "cash"), (l) => l.net))}</td>
                  <td className="text-right">{money0(sumBy(s.lines.filter((l) => l.pay_method === "cash"), (l) => l.net))}</td>
                  <td className="text-right"><Chip s={s.pending ? s.status : "approved"} /></td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-black"><td>Approved total</td><td className="text-right">{p.t.people}</td><td className="text-right">{money0(p.t.gross)}</td><td className="text-right">{money0(p.t.total_ded + p.t.advance)}</td><td className="text-right text-indigo-700">{money0(p.t.net)}</td><td className="text-right">{money0(p.t.bank_net)}</td><td className="text-right">{money0(p.t.cash_net)}</td><td /></tr>
            </tbody>
          </table>
        </div>
        {p.pending.length > 0 && !sent && <div className="flex items-start gap-1 text-[10px] text-amber-700"><AlertTriangle size={12} className="mt-0.5 shrink-0" />Pending approval, not in this request: {p.pending.map((x) => x.name).join(", ")}.</div>}
        <div className="mt-auto pt-1">
          {sent ? <div className="flex items-center justify-center gap-1 text-xs font-bold text-slate-500"><Lock size={12} /> With Accounting — {p.acct?.status === "Paid" ? "paid" : `${p.acct?.status || "Submitted"}`}; payroll is locked</div>
            : <button disabled={!canSend || !!busy} onClick={() => send(p)} title={canSend ? "" : "Approve every section and the group in Payroll first"} className={`w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${canSend ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-slate-100 text-slate-400 cursor-not-allowed"}`}>
              {canSend ? <><Send size={13} /> Send to Accounting · {money(p.t.net)}</> : <><Lock size={12} /> Waiting for payroll approval</>}
            </button>}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-2.5 border-b border-slate-100 bg-white shrink-0">
        <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Payroll Bill <span className="text-slate-400 font-bold normal-case text-sm">បញ្ជីបើកប្រាក់ខែ</span></h2>
        <div className="text-xs text-slate-400">{COMPANY} · the month's payroll as money requests to Accounting</div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["direct", "បៀវត្សផ្ទាល់", "Direct payroll bill", groupNet("direct")], ["indirect", "បៀវត្សប្រយោល", "Indirect payroll bill", groupNet("indirect")], ["master", "បៀវត្សរ៍មេ", "Master payroll", null]].map(([k, km, en, v]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1 rounded-lg text-sm font-bold leading-tight ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            <div className={`text-[9px] font-normal ${tab === k ? "text-indigo-100" : "text-slate-400"}`}>{km}</div>{en}{v ? ` · ${money0(v)}` : ""}
          </button>
        ))}
        <select value={ym} onChange={(e) => setYm(e.target.value)} className={`${inputCls} ml-2 font-bold`}>
          {ym && monthsAround(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)).map((m) => <option key={m} value={m}>{ymLabel(m)}</option>)}
        </select>
        {tab !== "master" && <label className="flex items-center gap-1 text-xs text-slate-500">By
          <select value={signer} onChange={(e) => setSigner(e.target.value)} className={inputCls}>{SIGNERS.map((s) => <option key={s.name} value={s.name}>{s.name} · {s.role}</option>)}</select>
        </label>}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => navigate("/dashboard/payroll")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Users size={14} /> Payroll</button>
          {tab === "master"
            ? <><button onClick={masterXlsx} disabled={!master} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet size={14} /> Excel</button>
              <button onClick={masterPdf} disabled={!master} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-rose-700 hover:bg-rose-50"><Printer size={14} /> PDF</button></>
            : <button onClick={() => printBill(tab)} disabled={!bill} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-rose-700 hover:bg-rose-50"><Printer size={14} /> PDF</button>}
          <button onClick={askPa} disabled={!bill} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
        {(!bill || !ctx) && !err && <LoadingSkeleton label="Loading bill…" />}
        {bill && ctx && tab !== "master" && (
          <div className="grid gap-3 m-1col" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(groupPays.length, 2))}, minmax(0, 1fr))` }}>
            {groupPays.map((p) => <RequestCard key={p.key} p={p} />)}
            {!groupPays.length && <div className="text-slate-400 text-sm">No {tab} payment in the pay schedule.</div>}
          </div>
        )}
        {bill && ctx && tab === "master" && master && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-3 py-1.5 text-xs text-slate-500 border-b border-slate-100">Master payroll <b className="text-slate-800">{ymLabel(ym)}</b> · {master.all.length} people · office sections (Indirect, paid 10th) then production (Direct, $100 by 25th + balance 10th) · <span className="text-amber-600">* not approved yet — draft figures</span></div>
            <div className="overflow-auto max-h-[calc(100vh-210px)]">
              <table className="text-[11px] whitespace-nowrap border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="text-[10px]">
                    <th className="sticky left-0 z-20 bg-slate-100 px-2 py-1 text-left min-w-[150px]">Line item</th>
                    {master.list.map((c) => <th key={c.name} className={`px-2 py-1 text-right font-bold ${c.group === "indirect" ? "bg-sky-50 text-sky-800" : "bg-indigo-50 text-indigo-800"}`}>{c.name}{c.approved ? "" : <span className="text-amber-600">*</span>}</th>)}
                    <th className="px-2 py-1 text-right bg-sky-100 text-sky-900">Office</th>
                    <th className="px-2 py-1 text-right bg-indigo-100 text-indigo-900">Production</th>
                    <th className="px-2 py-1 text-right bg-amber-100 text-amber-900 font-black">GRAND TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {MASTER_ROWS.map(([en, km, f, k]) => {
                    const off = master.list.filter((c) => c.group === "indirect").flatMap((c) => c.lines);
                    const prod = master.list.filter((c) => c.group === "direct").flatMap((c) => c.lines);
                    const rowCls = k === "b" ? "bg-slate-100 font-bold" : k === "net" ? "bg-indigo-50 font-black text-indigo-800" : "";
                    return (
                      <tr key={en} className={`border-t border-slate-100 ${rowCls}`}>
                        <td className={`sticky left-0 px-2 py-0.5 ${rowCls || "bg-white"} ${k === "b" || k === "net" ? "" : "font-semibold text-slate-700"}`}><span className="text-[9px] text-slate-400 mr-1">{km}</span>{en.trim()}</td>
                        {master.list.map((c) => <td key={c.name} className={`px-2 py-0.5 text-right ${k === "neg" ? "text-rose-600" : ""}`}>{fmt(f(c.lines), k)}</td>)}
                        <td className="px-2 py-0.5 text-right bg-sky-50/60 font-semibold">{fmt(f(off), k)}</td>
                        <td className="px-2 py-0.5 text-right bg-indigo-50/60 font-semibold">{fmt(f(prod), k)}</td>
                        <td className="px-2 py-0.5 text-right bg-amber-50 font-black">{fmt(f(master.all), k)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {bill && tab !== "master" && <div className="text-[10px] text-slate-400 mt-2">Only approved payroll goes into a request. "Send to Accounting" creates the Salary Bill in Accounting (HR · Salary Bill → Verify Request → Approve → Cashier payout); once sent, Payroll is locked unless Accounting rejects it. Bank accounts are fake demo data.</div>}
      </div>
    </div>
  );
}
