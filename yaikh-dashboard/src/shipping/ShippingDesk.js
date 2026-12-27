// Shipping, AI-native top: the export papers of each shipment, then the charge requests that need a decision.
// Shipments are sample data (the demo has no live forwarder link); the charge requests are the page's own rows.
import React, { useState } from "react";
import { Check, FileText } from "lucide-react";
import { AgentHero, AgentFindings, AgentFlow, askAgent } from "../components/AgentDesk";

const PAPERS = ["Commercial invoice", "Packing list", "Booking", "Certificate of origin", "Export declaration", "Bill of lading"];
const SHIPMENTS = [
  { po: "YAIBB44", box: "FCL 40' HC", days: 4, state: [2, 2, 2, 0, 2, 1] },
  { po: "YAIAA80", box: "FCL 20'", days: 9, state: [2, 2, 1, 1, 0, 0] },
  { po: "YAICC28", box: "LCL", days: 16, state: [2, 1, 0, 0, 0, 0] },
];
const dayText = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const amt = (s) => Number(String(s || "").replace(/[^\d.]/g, "")) || 0;
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

export default function ShippingDesk({ requests, rejected, onOpen }) {
  const [sel, setSel] = useState(0);
  const live = requests.filter((r) => !rejected[r.code]);
  const name = (r) => r.payFor.replace(/^\d+\.\s*/, "");
  const twice = live.filter((r) => r.accStatus === "Pending" && live.some((o) => o !== r && name(o) === name(r) && o.date === r.date));
  const acc = live.filter((r) => r.gmStatus === "Approved" && r.accStatus === "Pending" && !twice.includes(r)), gm = live.filter((r) => r.gmStatus !== "Approved");
  const sum = (xs) => xs.reduce((a, r) => a + amt(r.total), 0);
  const rec = (r) => ({ id: r.code, label: name(r), sub: `#${r.code}`, value: usd(amt(r.total)), flag: twice.includes(r) });
  const pick = (id) => onOpen(requests.find((r) => r.code === id));
  const s = SHIPMENTS[sel], missing = PAPERS.filter((_, i) => s.state[i] === 0);
  return (
    <div className="space-y-5 mb-5">
      <AgentHero agent="Shipping agent" checked={SHIPMENTS.length + live.length} checkedLabel="shipments and bills checked." need={1 + twice.length + acc.length + gm.length} needLabel="need you."
        stats={[{ label: "Next shipment leaves", value: dayText(SHIPMENTS[0].days) }, { label: "Money waiting to go out", value: usd(sum([...twice, ...acc, ...gm])) }]} />
      <section className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm p-5">
        <div className="flex flex-wrap items-center gap-2 mb-4"><h2 className="text-[17px] font-black text-slate-900 mr-auto">Export papers for each shipment</h2><span className="text-[13px] text-slate-500">Sample data</span>
          {SHIPMENTS.map((x, i) => <button key={x.po} onClick={() => setSel(i)} className={`rounded-lg px-3 py-1.5 text-[13.5px] font-bold ${i === sel ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{x.po} · {dayText(x.days)}</button>)}</div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {PAPERS.map((p, i) => { const v = s.state[i]; return (
            <div key={p} className={`rounded-xl p-3 ring-1 ${v === 2 ? "bg-emerald-50 ring-emerald-200" : v === 1 ? "bg-amber-50 ring-amber-200" : "bg-white ring-rose-300 border-dashed"}`}>
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center text-white ${v === 2 ? "bg-emerald-600" : v === 1 ? "bg-amber-600" : "bg-rose-500"}`}>{v === 2 ? <Check size={18} aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}</span>
              <div className="mt-2 text-[14px] font-bold text-slate-900 leading-snug">{p}</div>
              <div className={`text-[13px] font-semibold ${v === 2 ? "text-emerald-700" : v === 1 ? "text-amber-800" : "text-rose-700"}`}>{v === 2 ? "Ready" : v === 1 ? "Draft made" : "Missing"}</div>
            </div>); })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
          <p className="flex-1 min-w-[220px] text-[14.5px] text-slate-700"><b>{s.po}</b> · <span>{s.box}</span> · <span>{missing.length ? "The agent drafts the missing papers from the order. Your staff check them before they are sent." : "All papers are drafted. Your staff check them before they are sent."}</span></p>
          <button onClick={() => askAgent("shipping-bot", `Which export papers are missing for ${s.po}? ${missing.join(", ")}`)} className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-[14px] font-bold px-4 py-2.5">Prepare the missing papers</button>
        </div>
      </section>
      <AgentFindings bot="shipping-bot" onOpen={pick} findings={[
        twice.length > 0 && { key: "twice", tone: "red", title: "Same charge, asked twice", value: usd(sum(twice)), why: "Same charge on the same day. Check that you do not pay it two times.", records: twice.map(rec), action: "Compare the two", ask: `Shipping requests ${twice.map((r) => r.code).join(" and ")} are the same charge on the same day. Is it a double request?` },
        acc.length > 0 && { key: "acc", tone: "amber", title: "Waiting for accounting", value: usd(sum(acc)), why: "The manager approved. Accounting checks the bill, then it is paid.", records: acc.map(rec), action: "Remind accounting", ask: `Which shipping requests are waiting for accounting? ${acc.map((r) => r.code).join(", ")}` },
        gm.length > 0 && { key: "gm", tone: "blue", title: "Waiting for the manager", value: usd(sum(gm)), why: "One approval moves it to accounting.", records: gm.map(rec), action: "Remind the manager", ask: `Which shipping requests are waiting for the manager? ${gm.map((r) => r.code).join(", ")}` },
      ]} />
      <AgentFlow title="Where every request is now" onOpen={pick} steps={[
        { key: "g", label: "Manager", tone: "amber", records: gm.map(rec) }, { key: "a", label: "Accounting", tone: "blue", records: [...twice, ...acc].map(rec) },
        { key: "p", label: "Approved", tone: "green", records: live.filter((r) => r.gmStatus === "Approved" && r.accStatus === "Approved").map(rec) }]} />
    </div>
  );
}
