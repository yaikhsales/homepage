/* Salary Bill → Payroll Bill (Gamini 2026-12-16), demo TEST FACTORY CO LTD.
 * Pick the month → the month's bill has TWO salaries:
 *   Indirect monthly salary (one payment) · Direct salary: payment 1 (by the 25th) + payment 2 (10th of next month)
 *   (pay schedule per group is a Payroll setting).
 * Each payment: gross, deductions, net, headcount, bank vs cash (bank transfer file), department breakdown —
 * APPROVED payroll only, with what is still pending approval. Status per payment:
 *   Draft → Finance verify → GM approve → Paid, with who and when. Printable summary (print to PDF).
 * API /api/payroll-bills (+ /api/payroll-runs for approvals).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileText, Printer, Sparkles, Video, CheckCircle2, Circle, AlertTriangle, Lock, Users } from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import {
  API_BILLS, COMPANY, loadMonth, buildLines, byDept, PERIOD_KM, GROUP_LABEL, GROUP_KM, ymLabel, dLabel, atLabel,
  money, money0, SIGNERS, monthsAround, csvDownload,
} from "./payroll-lines";

const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const STEPS = [["draft", "Draft", "សេចក្ដីព្រាង"], ["verified", "Finance verify", "ហិរញ្ញវត្ថុផ្ទៀងផ្ទាត់"], ["gm_approved", "GM approve", "អគ្គនាយកអនុម័ត"], ["paid", "Paid", "បានបើក"]];
const NEXT = { draft: ["verify", "Finance verify"], verified: ["gm_approve", "GM approve"], gm_approved: ["pay", "Mark paid"] };
const ST = {
  draft: "bg-slate-100 text-slate-600 border-slate-200", checked: "bg-blue-50 text-blue-700 border-blue-200", approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  verified: "bg-blue-50 text-blue-700 border-blue-200", gm_approved: "bg-violet-50 text-violet-700 border-violet-200", paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
};
const Chip = ({ s, children }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${ST[s] || ST.draft}`}>{children || String(s).replace("_", " ")}</span>;
const title = (p) => (p.group === "indirect" && p.period === "m" ? "Indirect monthly salary" : `${GROUP_LABEL[p.group]} salary · ${p.period === "m" ? "monthly" : `payment ${p.period === "p1" ? 1 : 2}`}`);
const titleKm = (p) => `${GROUP_KM[p.group]} · ${PERIOD_KM[p.period]}`;
const stepWho = (p, s) => (s === "verified" ? [p.verified_by, p.verified_at] : s === "gm_approved" ? [p.gm_by, p.gm_at] : s === "paid" ? [p.paid_by, p.paid_at] : [null, null]);

export default function PayrollBill() {
  const navigate = useNavigate();
  const [ym, setYm] = useState("");
  const [bill, setBill] = useState(null);
  const [expect, setExpect] = useState(null); // key → [{dept, people}]
  const [signer, setSigner] = useState(SIGNERS[2].name);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  useEffect(() => { setYm(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)); }, []);
  const load = useCallback((m) => fetch(`${API_BILLS}?ym=${m}`).then((r) => r.json()).then((d) => { if (!d.ok) throw new Error(d.error); setBill(d); return d; }), []);
  useEffect(() => {
    if (!ym) return;
    setErr(""); setBill(null); setExpect(null);
    load(ym).then(async (d) => {
      const ctx = await loadMonth(ym).catch(() => null);
      if (!ctx) return;
      const e = {};
      d.payments.forEach((p) => { e[p.key] = byDept(buildLines(ctx, p.group, p.period, d.settings), ctx.depts).map((b) => ({ dept: b.dept, km: b.km, people: b.lines.length })); });
      setExpect(e);
    }).catch((e) => setErr(`Could not load the bill — ${e.message}`));
  }, [ym, load]);

  const pays = useMemo(() => (bill?.payments || []).map((p) => {
    const t = p.frozen || p.live;
    const exp = expect?.[p.key] || [];
    const runBy = new Map(p.depts.map((d) => [d.dept, d]));
    const breakdown = (exp.length ? exp : p.depts).map((x) => {
      const r = runBy.get(x.dept);
      return { dept: x.dept, km: x.km || "", status: r?.status || "draft", people: r?.status === "approved" ? r.totals.people : x.people, net: r?.status === "approved" ? r.totals.net : null, gross: r?.status === "approved" ? r.totals.gross : null, by: r?.approved_by, at: r?.approved_at };
    });
    const pending = breakdown.filter((b) => b.status !== "approved");
    return { ...p, t, breakdown, pending };
  }), [bill, expect]);
  const grand = useMemo(() => pays.reduce((s, p) => ({ gross: s.gross + (p.period === "p1" ? 0 : p.t.gross), net: s.net + p.t.net, ppl: Math.max(s.ppl, 0) + (p.period === "p2" ? 0 : p.t.people) }), { gross: 0, net: 0, ppl: 0 }), [pays]);

  const act = async (p, action) => {
    let ref;
    if (action === "pay") { ref = window.prompt(`Bank batch / cash voucher no. for ${title(p)} (${money(p.t.net)})`, `${p.key.replace(":", "-").toUpperCase()}-${ym}`); if (ref === null) return; }
    if (action === "back" && !window.confirm("Send this payment back to Draft? Payroll can then be unapproved and fixed.")) return;
    setBusy(p.key + action);
    try {
      const d = await fetch(API_BILLS, json({ ym, key: p.key, action, by: signer, ref })).then((r) => r.json());
      if (!d.ok) alert(d.error || "Could not save");
      await load(ym);
    } catch (e) { alert("Network problem — try again."); } finally { setBusy(""); }
  };
  const bankFile = async (p, method) => {
    const d = await fetch(`${API_BILLS}?ym=${ym}&key=${encodeURIComponent(p.key)}&lines=1`).then((r) => r.json()).catch(() => null);
    const ls = (d?.lines || []).filter((l) => (method === "cash" ? l.pay_method === "cash" : l.pay_method !== "cash"));
    const head = method === "cash" ? ["No", "Emp no", "Name", "Department", "Net USD", "Net KHR", "Signature"] : ["No", "Emp no", "Name", "Department", "Bank", "Account", "Amount USD"];
    csvDownload(`${method === "cash" ? "cash-list" : "bank-transfer"}-${ym}-${p.key.replace(":", "-")}.csv`, [head, ...ls.map((l, i) => (method === "cash" ? [i + 1, l.employee_no, l.name_en, l.dept_name, l.net, l.net_khr, ""] : [i + 1, l.employee_no, l.name_en, l.dept_name, l.bank, l.account, l.net]))]);
  };

  const printBill = () => {
    const rows = pays.map((p) => `
      <h3>${titleKm(p)} — ${title(p)} <small>· due ${dLabel(p.due)} · ${String(p.status).replace("_", " ").toUpperCase()}</small></h3>
      <table><tr><th>Department</th><th>People</th><th>${p.period === "p1" ? "1st payment" : "Gross"}</th><th>Net</th><th>Status</th></tr>
      ${p.breakdown.map((b) => `<tr><td>${b.dept}</td><td>${b.people}</td><td>${b.gross == null ? "—" : money(b.gross)}</td><td>${b.net == null ? "—" : money(b.net)}</td><td>${b.status}</td></tr>`).join("")}
      <tr class="t"><td>Total approved</td><td>${p.t.people}</td><td>${money(p.t.gross)}</td><td>${money(p.t.net)}</td><td></td></tr></table>
      <p>Deductions ${money(p.t.total_ded)} · 1st payment deducted ${money(p.t.advance)} · NSSF employee ${money(p.t.nssf_emp)} · TOS ${money(p.t.tos)} · Bank ${money(p.t.bank_net)} (${p.t.bank_people}) · Cash ${money(p.t.cash_net)} (${p.t.cash_people})</p>
      <p class="s">Finance verify: ${p.verified_by || "________"} ${atLabel(p.verified_at)} &nbsp; GM approve: ${p.gm_by || "________"} ${atLabel(p.gm_at)} &nbsp; Paid: ${p.paid_by || "________"} ${atLabel(p.paid_at)} ${p.paid_ref || ""}</p>
      ${p.pending.length ? `<p class="w">Pending approval: ${p.pending.map((x) => `${x.dept} (${x.status})`).join(", ")}</p>` : ""}`).join("");
    const w = window.open("", "_blank");
    if (!w) { alert("Allow pop-ups to print."); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${bill.no} Payroll Bill ${ymLabel(ym)}</title><style>
      body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0}h3{font-size:13px;margin:18px 0 4px}small{color:#666;font-weight:normal}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:3px 6px;text-align:left}th{background:#f3f4f6}td:nth-child(n+2){text-align:right}td:last-child{text-align:left}
      .t td{font-weight:bold}.s{color:#333}.w{color:#b45309}p{margin:4px 0}</style></head><body>
      <h1>${COMPANY} — បញ្ជីបើកប្រាក់ខែ Payroll Bill ${ymLabel(ym)}</h1><div>${bill.no} · printed ${new Date().toISOString().slice(0, 16).replace("T", " ")} · demo data</div>
      ${rows}<p style="margin-top:16px"><b>Month total net: ${money(grand.net)}</b></p><script>setTimeout(()=>print(),300)</script></body></html>`);
    w.document.close();
  };
  const askPa = () => {
    const text = `Payroll Bill ${bill.no} (${ymLabel(ym)}, ${COMPANY}): ${pays.map((p) => `${title(p)} due ${dLabel(p.due)} ${p.status}, net ${money0(p.t.net)}, pending ${p.pending.length}`).join("; ")}. What does Finance need to do next?`;
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Payroll Bill <span className="text-slate-400 font-bold normal-case text-sm">បញ្ជីបើកប្រាក់ខែ</span></h2>
          <div className="text-xs text-slate-400">{COMPANY}</div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <select value={ym} onChange={(e) => setYm(e.target.value)} className={`${inputCls} font-bold`}>
          {ym && monthsAround(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)).map((m) => <option key={m} value={m}>{ymLabel(m)}</option>)}
        </select>
        {bill && <span className="text-xs text-slate-500"><b className="text-slate-800">{bill.no}</b> · month net <b className="text-indigo-700">{money(grand.net)}</b> · gross {money0(grand.gross)}</span>}
        <label className="flex items-center gap-1 text-xs text-slate-500 ml-2">By
          <select value={signer} onChange={(e) => setSigner(e.target.value)} className={inputCls}>{SIGNERS.map((s) => <option key={s.name} value={s.name}>{s.name} · {s.role}</option>)}</select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => navigate("/dashboard/payroll")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Users size={14} /> Payroll</button>
          <button onClick={printBill} disabled={!bill} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50"><Printer size={14} /> Print / PDF</button>
          <button onClick={askPa} disabled={!bill} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
        {!bill && !err && <div className="text-center text-slate-400 text-sm py-10">Loading bill…</div>}
        {bill && (
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(pays.length, 4)}, minmax(0, 1fr))` }}>
            {pays.map((p) => {
              const si = STEPS.findIndex((s) => s[0] === p.status);
              const next = NEXT[p.status];
              const blocked = p.status === "draft" && !p.group_approved;
              return (
                <div key={p.key} className={`rounded-xl border bg-white p-3 flex flex-col gap-2 ${p.group === "indirect" ? "border-sky-200" : "border-indigo-200"}`}>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400">{titleKm(p)}</div>
                      <div className="font-black text-slate-800 text-sm">{title(p)}</div>
                      <div className="text-[11px] text-slate-500">{p.period === "p1" ? "Pay by" : "Pay on"} <b>{dLabel(p.due)}</b>{p.period === "p1" ? (bill.settings?.advance?.mode === "pct" ? ` · advance ${bill.settings.advance.pct}% of basic` : ` · $${bill.settings?.advance?.fixed_usd ?? 100} advance × ${p.t.people}`) : p.period === "p2" ? " · balance (net − advance)" : " · one payment"}</div>
                    </div>
                    <div className="ml-auto"><Chip s={p.status} /></div>
                  </div>

                  <div className="flex items-start gap-1">
                    {STEPS.map(([k, en, km], i) => {
                      const [who, at] = stepWho(p, k);
                      const done = i <= si;
                      return (
                        <div key={k} className="flex-1 min-w-0 text-center">
                          {done ? <CheckCircle2 size={15} className="mx-auto text-emerald-600" /> : <Circle size={15} className="mx-auto text-slate-300" />}
                          <div className="text-[8px] text-slate-400 leading-tight truncate">{km}</div>
                          <div className={`text-[10px] font-bold leading-tight ${done ? "text-slate-700" : "text-slate-400"}`}>{en}</div>
                          {who && <div className="text-[9px] text-slate-500 truncate">{who}<br />{atLabel(at)}</div>}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    {[["People", p.t.people, ""], [p.period === "p1" ? "1st payment" : "Gross", money0(p.t.gross), ""], ["Deductions", money0(p.t.total_ded + p.t.advance), "text-rose-600"]].map(([l, v, c]) => (
                      <div key={l} className="rounded-lg bg-slate-50 py-1"><div className="text-[9px] uppercase font-bold text-slate-400">{l}</div><div className={`text-sm font-black ${c}`}>{v}</div></div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-indigo-50 px-2 py-1.5 flex items-center"><span className="text-[10px] uppercase font-bold text-indigo-500">Net to pay{p.frozen ? " (frozen)" : ""}</span><span className="ml-auto text-lg font-black text-indigo-700">{money(p.t.net)}</span></div>
                  {p.period !== "p1" && <div className="text-[10px] text-slate-500">NSSF emp {money0(p.t.nssf_emp)} · TOS {money0(p.t.tos)} · 1st payment already paid {money0(p.t.advance)}</div>}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <button onClick={() => bankFile(p, "bank")} disabled={!p.t.bank_people} className="rounded-lg border border-slate-200 px-2 py-1 text-left hover:bg-slate-50"><div className="flex items-center gap-1 text-[9px] uppercase font-bold text-slate-400">Bank transfer <Download size={10} /></div><b>{money0(p.t.bank_net)}</b> <span className="text-slate-400">· {p.t.bank_people}</span></button>
                    <button onClick={() => bankFile(p, "cash")} disabled={!p.t.cash_people} className="rounded-lg border border-slate-200 px-2 py-1 text-left hover:bg-slate-50"><div className="flex items-center gap-1 text-[9px] uppercase font-bold text-slate-400">Cash list <Download size={10} /></div><b>{money0(p.t.cash_net)}</b> <span className="text-slate-400">· {p.t.cash_people}</span></button>
                  </div>

                  <table className="w-full text-[11px]">
                    <thead className="text-[9px] uppercase text-slate-400"><tr><th className="text-left font-bold">Department</th><th className="text-right font-bold">Ppl</th><th className="text-right font-bold">Net</th><th className="text-right font-bold">Payroll</th></tr></thead>
                    <tbody>
                      {p.breakdown.map((b) => (
                        <tr key={b.dept} className="border-t border-slate-100">
                          <td className="py-0.5 truncate max-w-[120px]">{b.dept}</td>
                          <td className="text-right text-slate-500">{b.people}</td>
                          <td className="text-right font-bold">{b.net == null ? <span className="text-slate-300">—</span> : money0(b.net)}</td>
                          <td className="text-right"><Chip s={b.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {p.pending.length > 0 && p.status === "draft" && <div className="flex items-start gap-1 text-[10px] text-amber-700"><AlertTriangle size={12} className="mt-0.5 shrink-0" />Pending approval: {p.pending.map((x) => x.dept).join(", ")} — not in this bill yet.</div>}
                  {p.group_approved && <div className="text-[10px] text-emerald-700">Payroll group approved by {p.group_approved.by} · {atLabel(p.group_approved.at)}</div>}
                  {p.paid_ref && <div className="text-[10px] text-slate-500">Paid ref <b>{p.paid_ref}</b></div>}

                  <div className="mt-auto flex items-center gap-2 pt-1">
                    {next && <button disabled={blocked || !!busy} onClick={() => act(p, next[0])} title={blocked ? "Payroll must approve every department and the group first" : ""} className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-bold ${blocked ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>{blocked ? <span className="inline-flex items-center gap-1"><Lock size={12} /> Waiting for payroll approval</span> : next[1]}</button>}
                    {["verified", "gm_approved"].includes(p.status) && <button disabled={!!busy} onClick={() => act(p, "back")} className="px-2 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-500 hover:bg-slate-50">Send back</button>}
                    {p.status === "paid" && <span className="flex-1 text-center text-xs font-bold text-emerald-700">Paid {dLabel(p.paid_at?.slice(0, 10))}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {bill && <div className="text-[10px] text-slate-400 mt-2">Only approved department payroll is billed. Finance verify freezes the totals; after that the payroll can't be unapproved unless Finance sends the payment back. Bank accounts are fake demo data.</div>}
      </div>
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}
