// Purchase Request, AI-native top (see components/AgentDesk.js). Rules, all read from the records on the page:
//   1 a request at Finance or later with fewer than 3 quotations   2 approved for payment, requested over 30 days ago, still unpaid
//   3 waiting for the next approval                                 saving = lowest price against the next lowest one
import React, { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { AgentHero, AgentFindings, AgentFlow, AgentSheet, askAgent } from "../components/AgentDesk";

const BOT = "accounting-bot";
const usd = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("en-US");
const usd2 = (n) => "$" + (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// "accounting_verified" is written by the i Accounting screens: the request is with Finance.
const STAGE = { submitted: 0, draft: 0, supervisor_approved: 1, manager_approved: 2, accounting_verified: 2, finance_approved: 3, paid: 4 };
const STEPS = [["Supervisor", "amber"], ["Manager", "blue"], ["Finance", "blue"], ["Payment", "amber"], ["Paid", "green"]];
const idOf = (p) => String(p._id || p.prNo);
const nameOf = (p) => String(p.items?.[0]?.name || p.description || p.prNo).split(/\s[×(]|,/)[0].trim();
const quotes = (p) => (p.quotations || []).filter((q) => Number(q.amount) > 0);
const days = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 864e5);
const sum = (xs) => xs.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);

export function readDesk(items) {
  const live = items.filter((p) => p.status !== "rejected" && p.status in STAGE);
  const open = live.filter((p) => p.status !== "paid");
  const short = open.filter((p) => STAGE[p.status] >= 2 && quotes(p).length < 3);
  const late = open.filter((p) => STAGE[p.status] === 3 && !short.includes(p) && days(p.date) > 30);
  const next = open.filter((p) => STAGE[p.status] < 3 && !short.includes(p));
  const saving = live.reduce((s, p) => {
    const a = quotes(p).map((q) => Number(q.amount)).sort((x, y) => x - y);
    return a.length > 1 && Number(p.totalAmount) <= a[0] ? s + (a[1] - a[0]) : s;
  }, 0);
  return { live, open, short, late, next, saving };
}

export default function PurchaseDesk({ items }) {
  const [openId, setOpenId] = useState(null);
  const d = useMemo(() => readDesk(items), [items]);
  const rec = (p) => ({ id: idOf(p), label: nameOf(p), sub: p.requester?.dept || "", value: usd(p.totalAmount), flag: d.short.includes(p) || d.late.includes(p) });
  const list = (xs) => xs.map((p) => p.prNo).join(", ");
  const findings = [
    d.short.length && { key: "short", tone: "red", title: "Third quotation missing", value: usd(sum(d.short)), why: "These went past approval with fewer than three prices. Hold the payment until a third price is in.", records: d.short.map(rec), action: "Ask for a third price", ask: `Which purchase requests have fewer than 3 quotations? Prepare a message asking for a third price for ${list(d.short)}.` },
    d.late.length && { key: "late", tone: "amber", title: "Approved but still not paid", value: usd(sum(d.late)), why: "Requested more than 30 days ago. Pay them, or close them if the goods never came.", records: d.late.map(rec), action: "Check with the cashier", ask: `Why are ${list(d.late)} approved but not paid yet? Show each one with its supplier and amount.` },
    d.next.length && { key: "next", tone: "blue", title: "Waiting for approval", value: usd(sum(d.next)), why: "Prices are compared and ready. One approval moves them on.", records: d.next.map(rec), action: "Remind the approver", ask: `Who still has to approve ${list(d.next)}?` },
  ].filter(Boolean);
  const steps = STEPS.map(([label, tone], i) => ({ key: label, label, tone, records: d.live.filter((p) => STAGE[p.status] === i).map(rec) }));
  const pr = openId && items.find((p) => idOf(p) === openId);
  return (
    <>
      <AgentHero
        agent="Accounting agent" checked={items.length} checkedLabel="purchase requests checked." need={d.short.length + d.late.length + d.next.length} needLabel="need you."
        stats={[{ label: "Money waiting to go out", value: usd(sum(d.open)) }, { label: "Saved by choosing the lowest price", value: usd(d.saving) }]}
      />
      <AgentFindings findings={findings} onOpen={setOpenId} bot={BOT} />
      <AgentFlow title="Where every request is now" steps={steps} onOpen={setOpenId} />
      {pr && <RequestSheet pr={pr} onClose={() => setOpenId(null)} />}
    </>
  );
}

function RequestSheet({ pr, onClose }) {
  const qs = [...quotes(pr)].sort((a, b) => a.amount - b.amount);
  const max = Math.max(...qs.map((q) => Number(q.amount)), 1);
  const at = pr.status === "rejected" ? -1 : STAGE[pr.status] ?? 0;
  const ask = () => { onClose(); askAgent(BOT, `Tell me about ${pr.prNo}: why was it requested, are the prices competitive, and what is it waiting for?`); };
  return (
    <AgentSheet title={nameOf(pr)} sub={<><span>{pr.prNo}</span> · <span>{pr.requester?.name}</span> · <span>{pr.requester?.dept}</span></>} value={usd2(pr.totalAmount)} onClose={onClose}>
      <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-[14.5px] text-slate-700">{pr.description || "—"}</p>
      <h3 className="mt-5 mb-2 text-[15px] font-black text-slate-900">Prices side by side</h3>
      <div className="space-y-2.5">
        {qs.map((q, i) => (
          <div key={q.supplier + i}>
            <div className="flex justify-between gap-3 text-[14px]"><span className={i ? "text-slate-600" : "font-bold text-emerald-700"}>{q.supplier}</span><span className="font-bold tabular-nums">{usd2(q.amount)}</span></div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${i ? "bg-slate-300" : "bg-emerald-500"}`} style={{ width: `${(q.amount / max) * 100}%` }} /></div>
          </div>
        ))}
        {qs.length < 3 && <div className="rounded-xl border-2 border-dashed border-rose-300 bg-rose-50 px-4 py-2.5 text-[14px] font-bold text-rose-700">Third quotation missing</div>}
      </div>
      <h3 className="mt-5 mb-3 text-[15px] font-black text-slate-900">Approval</h3>
      {at < 0 ? <div className="rounded-xl bg-rose-50 px-4 py-3 text-[14px] text-rose-800"><b>Rejected</b> <span>{pr.approvals?.find((a) => a.decision === "rejected")?.reason || ""}</span></div> : (
        <ol className="flex">
          {STEPS.map(([label], i) => {
            const done = i < at || at === 4, now = i === at && at !== 4;
            return (
              <li key={label} className="flex-1 text-center relative">
                {i > 0 && <span className={`absolute z-0 top-4 right-1/2 w-full h-0.5 ${i <= at ? "bg-emerald-500" : "bg-slate-200"}`} aria-hidden="true" />}
                <span className={`relative z-10 mx-auto w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-black ${done ? "bg-emerald-500 text-white" : now ? "bg-orange-500 text-white ring-4 ring-orange-100" : "bg-slate-200 text-slate-500"}`}>{done ? <Check size={16} aria-label="done" /> : i + 1}</span>
                <span className={`block mt-1.5 text-[13px] ${now ? "font-black text-orange-600" : "text-slate-600"}`}>{label}</span>
              </li>
            );
          })}
        </ol>
      )}
      <button onClick={ask} className="mt-6 w-full rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-bold text-[15px] py-3">Ask the agent about this</button>
    </AgentSheet>
  );
}
