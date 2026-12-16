/* Sales → Billing & Finance: Sales records (collected income) · Invoices (issued / partial / paid / overdue, record a
 * payment, printable invoice) · Invoice reminders (billing calendar + what is due, overdue and up for renewal) ·
 * Sales expenses (costs of selling; they feed the net in Sales Reports). Invoices are export invoices (VAT 0%);
 * in the real system each one is also issued as an e-invoice in the accounting module. */
import React, { useMemo, useState } from "react";
import { DollarSign, Files, Receipt, RotateCcw, Plus, Download, Printer, ChevronLeft, ChevronRight, AlertTriangle, Clock, RefreshCw } from "lucide-react";
import { Shell, useSales, useTab, Kpi, Chip, Modal, FormModal, Table, Th, Td, Search, match, money, money0, kmoney, dLabel, mains, clientName, inputCls, MONTHS, addDays, daysBetween, csvDownload, COMPANY } from "./shared";

const CATS = ["Samples & courier", "Travel & visits", "Trade fairs", "Agent commission", "Lab testing", "Marketing & catalogues", "Client entertainment", "Software & tools", "Other"];

export default function Finance() {
  const [tab, setTab, params] = useTab("records");
  const { data, err, reload, create, patch } = useSales();
  const [q, setQ] = useState("");
  const [st, setSt] = useState(params.get("f") || "all");
  const [paying, setPaying] = useState(null);
  const [viewInv, setViewInv] = useState(null);
  const [adding, setAdding] = useState(false);
  const [ef, setEf] = useState({ year: "2026", month: "all", cat: "all", status: "all" });
  const today = data?.today || "2026-12-17";
  const [cal, setCal] = useState(today.slice(0, 7));
  const inv = data?.invoices || [];
  const invStatus = (i) => (i.balance > 0 && i.due < today && i.status !== "cancelled" ? (i.paid > 0 ? "partial" : "overdue") : i.status === "overdue" && i.due >= today ? "issued" : i.status);
  const isOverdue = (i) => i.balance > 0 && i.due < today;

  const counts = useMemo(() => {
    const m = { all: inv.length };
    inv.forEach((i) => { const s = invStatus(i); m[s] = (m[s] || 0) + 1; if (isOverdue(i)) m.late = (m.late || 0) + 1; });
    return m;
  }, [inv, today]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Shell title="Billing & Finance" km="វិក្កយបត្រ និងហិរញ្ញវត្ថុ" sub="Money in, what is owed, and the cost of selling" err={err} onRetry={reload} loading={!data && !err}
      tabs={data && [["records", "Sales records", inv.filter((i) => i.paid > 0).length], ["invoices", "Invoices", inv.length], ["reminders", "Invoice reminders", inv.filter((i) => i.balance > 0).length], ["expenses", "Sales expenses", data.expenses.length]]} tab={tab} onTab={(k) => { setTab(k); setQ(""); setSt("all"); }}>
      {data && (
        <div className="space-y-3">
          {tab === "records" && (() => {
            const paid = inv.filter((i) => i.paid > 0);
            const rows = paid.filter((i) => match(q, i.no, i.customer, i.client, i.description)).sort((a, b) => b.date.localeCompare(a.date));
            const total = paid.reduce((a, i) => a + i.paid, 0);
            const outstanding = inv.reduce((a, i) => a + i.balance, 0);
            return (
              <>
                <div className="text-xs text-slate-500">Collected income: every invoice with money received. Linked to the client code so it shows in Overview and Reports.</div>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                  <Kpi icon={DollarSign} label="Total collected" value={kmoney(total)} sub="2026 · bank transfers" c="text-emerald-600" />
                  <Kpi icon={Files} label="Invoices collected" value={paid.length} sub={`${paid.filter((i) => i.status === "partial" || i.balance > 0).length} only partly`} c="text-indigo-600" />
                  <Kpi icon={Receipt} label="Average collected" value={kmoney(paid.length ? total / paid.length : 0)} sub="per invoice" />
                  <Kpi icon={RotateCcw} label="Still outstanding" value={kmoney(outstanding)} sub={`${inv.filter((i) => i.balance > 0).length} open invoices`} c="text-rose-600" />
                </div>
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search reference, customer, client code…" /><button onClick={() => csvDownload("sales-records.csv", [["Date", "Invoice", "Customer", "Client", "Collected", "Status"], ...rows.map((i) => [i.payments?.[0]?.date || i.date, i.no, i.customer, i.client, i.paid, invStatus(i)])])} className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white"><Download size={14} /> CSV</button></div>
                <Table head={<><Th>Received</Th><Th>Reference</Th><Th>Customer</Th><Th>Client</Th><Th>Category</Th><Th right>Items</Th><Th right>Invoice</Th><Th right>Collected</Th><Th>Status</Th></>}>
                  {rows.map((i) => (
                    <tr key={i.no} className="hover:bg-slate-50 cursor-pointer" onClick={() => setViewInv(i)}>
                      <Td className="whitespace-nowrap">{dLabel(i.payments?.[i.payments.length - 1]?.date || i.date)}</Td><Td className="font-mono text-[11px] text-indigo-600">{i.no}</Td><Td className="font-bold">{i.customer}</Td>
                      <Td><Chip tone="indigo">{i.client}</Chip></Td><Td className="text-slate-500">{i.category}</Td><Td right>{i.items}</Td><Td right>{money0(i.amount)}</Td><Td right className="font-bold">{money0(i.paid)}</Td><Td><Chip tone="emerald">Recorded</Chip></Td>
                    </tr>
                  ))}
                </Table>
                <div className="text-right text-xs text-slate-500">Shown ({rows.length} collected) <b className="text-slate-800">{money(rows.reduce((a, i) => a + i.paid, 0))}</b></div>
              </>
            );
          })()}

          {tab === "invoices" && (() => {
            const rows = inv.filter((i) => (st === "all" || invStatus(i) === st) && match(q, i.no, i.customer, i.client, i.description)).sort((a, b) => b.date.localeCompare(a.date));
            return (
              <>
                <div className="flex flex-wrap items-center gap-1">
                  {[["all", "All"], ["issued", "Issued"], ["partial", "Partly paid"], ["overdue", "Overdue"], ["paid", "Paid"]].map(([k, l]) => <button key={k} onClick={() => setSt(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${st === k ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-slate-200 text-slate-600"}`}>{l} {counts[k] || 0}</button>)}
                  <div className="ml-auto"><Search value={q} onChange={setQ} placeholder="Search invoice, customer…" /></div>
                </div>
                <Table head={<><Th>Invoice</Th><Th>Date</Th><Th>Due</Th><Th>Customer</Th><Th>Description</Th><Th right>Amount</Th><Th right>Paid</Th><Th right>Balance</Th><Th>Status</Th><Th right>Action</Th></>} empty={!rows.length && "No invoices found."}>
                  {rows.map((i) => {
                    const s = invStatus(i);
                    return (
                      <tr key={i.no} className="hover:bg-slate-50">
                        <Td><button onClick={() => setViewInv(i)} className="font-mono text-[11px] text-indigo-600 hover:underline">{i.no}</button></Td><Td className="whitespace-nowrap">{dLabel(i.date)}</Td>
                        <Td className={`whitespace-nowrap ${isOverdue(i) ? "text-rose-600 font-bold" : ""}`}>{dLabel(i.due)}{isOverdue(i) && <div className="text-[10px]">{daysBetween(i.due, today)} days late</div>}</Td>
                        <Td className="font-bold">{clientName(data, i.client)}</Td><Td className="text-slate-500 max-w-[220px]">{i.description}</Td>
                        <Td right>{money(i.amount)}</Td><Td right className="text-emerald-700">{money(i.paid)}</Td><Td right className="font-bold">{money(i.balance)}</Td><Td><Chip s={s} /></Td>
                        <Td right>{i.balance > 0 && <button onClick={() => setPaying(i)} className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 whitespace-nowrap">Record payment</button>}</Td>
                      </tr>
                    );
                  })}
                </Table>
              </>
            );
          })()}

          {tab === "reminders" && (() => {
            const open = inv.filter((i) => i.balance > 0).sort((a, b) => a.due.localeCompare(b.due));
            const overdue = open.filter(isOverdue);
            const soon = open.filter((i) => !isOverdue(i) && i.due <= addDays(today, 30));
            const renew = (data.deals || []).filter((d) => d.stage === "won" && d.end >= today && d.end <= addDays(today, 120)).sort((a, b) => a.end.localeCompare(b.end));
            const ends = mains(data).filter((c) => c.end).map((c) => ({ c, end: c.end }));
            const [y, m] = cal.split("-").map(Number);
            const first = new Date(Date.UTC(y, m - 1, 1)); const lead = first.getUTCDay(); const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
            const cells = Array.from({ length: Math.ceil((lead + dim) / 7) * 7 }, (_, k) => { const d = k - lead + 1; return d >= 1 && d <= dim ? `${cal}-${String(d).padStart(2, "0")}` : null; });
            const dueOn = (d) => open.filter((i) => i.due === d);
            const step = (n) => { const dd = new Date(Date.UTC(y, m - 1 + n, 1)); setCal(dd.toISOString().slice(0, 7)); };
            return (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-3">
                <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-black text-slate-800">Billing calendar <span className="text-xs text-slate-400 font-bold">ប្រតិទិនវិក្កយបត្រ</span></div>
                    <div className="flex items-center gap-1"><button onClick={() => step(-1)} className="p-1 rounded-md hover:bg-slate-100"><ChevronLeft size={16} /></button><span className="text-sm font-black w-28 text-center">{MONTHS[m - 1]} {y}</span><button onClick={() => step(1)} className="p-1 rounded-md hover:bg-slate-100"><ChevronRight size={16} /></button><button onClick={() => setCal(today.slice(0, 7))} className="ml-1 px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100">Today</button></div>
                  </div>
                  <div className="grid grid-cols-7 text-[10px] font-black uppercase text-slate-400 text-center mb-1">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}</div>
                  <div className="grid grid-cols-7 gap-1">
                    {cells.map((d, k) => (
                      <div key={k} className={`min-h-[62px] rounded-lg border p-1 ${!d ? "border-transparent" : d === today ? "border-indigo-300 bg-indigo-50" : "border-slate-100"}`}>
                        {d && <div className="text-[10px] font-bold text-slate-500">{Number(d.slice(8))}</div>}
                        {d && dueOn(d).slice(0, 2).map((i) => <div key={i.no} title={`${i.no} · ${i.customer} · ${money(i.balance)}`} className={`text-[9px] truncate rounded px-1 mt-0.5 ${isOverdue(i) ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>{clientName(data, i.client)}</div>)}
                        {d && dueOn(d).length > 2 && <div className="text-[9px] text-slate-400">+{dueOn(d).length - 2}</div>}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="xl:col-span-2 space-y-3">
                  <RemList title="Overdue" icon={AlertTriangle} tone="text-rose-600" rows={overdue.map((i) => ({ k: i.no, a: clientName(data, i.client), b: `${i.no} · due ${dLabel(i.due)} · ${daysBetween(i.due, today)} days late`, v: money0(i.balance), on: () => setPaying(i) }))} empty="Nothing overdue." />
                  <RemList title="Due in the next 30 days" icon={Clock} tone="text-amber-600" rows={soon.map((i) => ({ k: i.no, a: clientName(data, i.client), b: `${i.no} · due ${dLabel(i.due)}`, v: money0(i.balance) }))} empty="Nothing due soon." />
                  <RemList title="Contracts up for renewal" icon={RefreshCw} tone="text-indigo-600" rows={[...renew.map((d) => ({ k: d.no, a: d.title, b: `${d.no} · ends ${dLabel(d.end)} · ${daysBetween(today, d.end)} days left`, v: kmoney(d.value) })), ...ends.map(({ c, end }) => ({ k: c.code, a: c.name, b: `Client agreement ends ${dLabel(end)}`, v: "" }))]} empty="No renewals in the next 4 months." />
                </div>
              </div>
            );
          })()}

          {tab === "expenses" && (() => {
            const rows = data.expenses.filter((e) => (ef.year === "all" || e.date.startsWith(ef.year)) && (ef.month === "all" || Number(e.date.slice(5, 7)) === Number(ef.month)) && (ef.cat === "all" || e.category === ef.cat) && (ef.status === "all" || e.status === ef.status) && match(q, e.description, e.category, e.no, clientName(data, e.client))).sort((a, b) => b.date.localeCompare(a.date));
            const sum = (f) => rows.filter(f).reduce((a, e) => a + e.amount, 0);
            const byCat = CATS.map((c) => [c, sum((e) => e.category === c)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
            return (
              <>
                <div className="text-xs text-slate-500">Costs of winning and serving clients. They feed the net in Sales Reports. Amounts in USD.</div>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                  <Kpi icon={Receipt} label="Total sales costs" value={kmoney(sum(() => true))} sub={`${rows.length} records`} c="text-rose-600" />
                  <Kpi label="Paid" value={kmoney(sum((e) => e.status === "paid"))} sub="settled" c="text-emerald-600" />
                  <Kpi label="Pending" value={kmoney(sum((e) => e.status === "pending"))} sub={`${rows.filter((e) => e.status === "pending").length} awaiting payment`} c="text-amber-600" />
                  <Kpi label="Largest category" value={byCat[0]?.[0] || "—"} sub={byCat[0] ? kmoney(byCat[0][1]) : ""} small />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={ef.year} onChange={(e) => setEf({ ...ef, year: e.target.value })} className={inputCls}><option value="all">All years</option><option value="2026">2026</option></select>
                  <select value={ef.month} onChange={(e) => setEf({ ...ef, month: e.target.value })} className={inputCls}><option value="all">All months</option>{MONTHS.map((mm, i) => <option key={mm} value={i + 1}>{mm}</option>)}</select>
                  <select value={ef.cat} onChange={(e) => setEf({ ...ef, cat: e.target.value })} className={inputCls}><option value="all">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
                  <select value={ef.status} onChange={(e) => setEf({ ...ef, status: e.target.value })} className={inputCls}><option value="all">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option></select>
                  <Search value={q} onChange={setQ} placeholder="Search…" />
                  <button onClick={() => csvDownload("sales-expenses.csv", [["No", "Date", "Category", "Description", "Client", "Amount", "Status", "By"], ...rows.map((e) => [e.no, e.date, e.category, e.description, e.client, e.amount, e.status, e.by])])} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white"><Download size={14} /> CSV</button>
                  <button onClick={() => setAdding(true)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> Add expense</button>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                  <div className="xl:col-span-2">
                    <Table head={<><Th>No.</Th><Th>Date</Th><Th>Category</Th><Th>Description</Th><Th>Client</Th><Th right>Amount</Th><Th>Status</Th><Th>By</Th></>} empty={!rows.length && "No expenses recorded in this period."}>
                      {rows.map((e) => (
                        <tr key={e.no} className="hover:bg-slate-50">
                          <Td className="font-mono text-[11px]">{e.no}</Td><Td className="whitespace-nowrap">{dLabel(e.date)}</Td><Td>{e.category}</Td><Td className="text-slate-600">{e.description}</Td><Td>{e.client ? clientName(data, e.client) : "—"}</Td>
                          <Td right className="font-bold">{money(e.amount)}</Td>
                          <Td>{e.status === "pending" ? <button onClick={() => patch("expenses", e.no, { status: "paid" })} title="Mark paid"><Chip s="pending" /></button> : <Chip s="paid" />}</Td><Td className="text-slate-500">{e.by}</Td>
                        </tr>
                      ))}
                    </Table>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 h-fit">
                    <div className="text-xs font-black uppercase text-slate-600 mb-2">By category</div>
                    {byCat.map(([c, v]) => <div key={c} className="mb-1.5"><div className="flex justify-between text-[11px]"><span className="text-slate-600">{c}</span><b>{money0(v)}</b></div><div className="h-2 rounded bg-slate-100"><div className="h-2 rounded bg-rose-400" style={{ width: `${(v / byCat[0][1]) * 100}%` }} /></div></div>)}
                    {!byCat.length && <div className="text-xs text-slate-400">No expenses in this period.</div>}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {paying && <FormModal title={`Record payment · ${paying.no}`} onClose={() => setPaying(null)} saveLabel="Record payment" initial={{ amount: paying.balance, date: today, method: "Bank transfer (TT)" }}
        fields={[{ k: "amount", label: `Amount (balance ${money(paying.balance)})`, type: "number", required: true }, { k: "date", label: "Date received", type: "date", required: true }, { k: "method", label: "Method", options: ["Bank transfer (TT)", "Letter of credit", "Cheque", "Cash"], wide: true }]}
        onSave={(v) => patch("invoices", paying.no, {}, { pay: { amount: Number(v.amount), date: v.date, method: v.method } })} />}
      {adding && <FormModal title="Add sales expense" onClose={() => setAdding(false)} initial={{ date: today, category: "Samples & courier", status: "pending" }}
        fields={[{ k: "date", label: "Date", type: "date", required: true }, { k: "category", label: "Category", options: CATS }, { k: "description", label: "Description", required: true, wide: true }, { k: "amount", label: "Amount (USD)", type: "number", required: true }, { k: "client", label: "For client (optional)", options: mains(data).map((c) => [c.code, c.name]) }, { k: "status", label: "Status", options: ["pending", "paid"] }, { k: "by", label: "By", options: (data?.team || []).map((t) => t.name) }]}
        onSave={(v) => create("expenses", { ...v, amount: Number(v.amount) })} />}
      {viewInv && (
        <Modal title={`Invoice ${viewInv.no}`} onClose={() => setViewInv(null)} wide>
          <div id="sales-invoice" className="text-sm">
            <div className="flex justify-between"><div><div className="font-black text-lg">{COMPANY}</div><div className="text-xs text-slate-500">Phnom Penh, Cambodia · Export invoice</div></div><div className="text-right"><div className="font-mono font-bold">{viewInv.no}</div><div className="text-xs text-slate-500">Date {dLabel(viewInv.date)} · Due {dLabel(viewInv.due)}</div><Chip s={invStatus(viewInv)} /></div></div>
            <div className="mt-3 text-xs text-slate-500">Bill to</div><div className="font-bold">{viewInv.customer}</div><div className="text-xs text-slate-500">{clientName(data, viewInv.client)} · {viewInv.client}</div>
            <table className="w-full mt-3 text-xs border-t border-b border-slate-200"><thead><tr className="text-slate-400 text-[10px] uppercase"><th className="text-left py-1">Description</th><th className="text-left">Category</th><th className="text-right">Amount</th></tr></thead><tbody><tr><td className="py-1.5">{viewInv.description}</td><td>{viewInv.category}</td><td className="text-right font-bold">{money(viewInv.amount)}</td></tr></tbody></table>
            <div className="mt-2 text-right text-xs space-y-0.5"><div>Paid <b className="text-emerald-700">{money(viewInv.paid)}</b></div><div>Balance <b>{money(viewInv.balance)}</b></div></div>
            {(viewInv.payments || []).length > 0 && <div className="mt-2 text-[11px] text-slate-500">Payments: {viewInv.payments.map((p) => `${dLabel(p.date)} ${money(p.amount)} (${p.method})`).join(" · ")}</div>}
          </div>
          <div className="mt-4 flex justify-end"><button onClick={() => { const w = window.open("", "_blank", "width=800,height=900"); if (!w) return; w.document.write(`<html><head><title>${viewInv.no}</title><style>body{font-family:Arial,sans-serif;max-width:720px;margin:30px auto;font-size:13px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid #ddd;text-align:left}</style></head><body>${document.getElementById("sales-invoice").innerHTML}</body></html>`); w.document.close(); setTimeout(() => w.print(), 300); }} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600"><Printer size={15} /> Print / PDF</button></div>
        </Modal>
      )}
    </Shell>
  );
}

function RemList({ title, icon: Icon, tone, rows, empty }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className={`flex items-center gap-1.5 text-xs font-black uppercase mb-2 ${tone}`}><Icon size={14} /> {title} <span className="text-slate-400">{rows.length}</span></div>
      <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
        {rows.map((r) => (
          <div key={r.k} className="flex items-center gap-2 text-xs border border-slate-100 rounded-lg px-2 py-1.5">
            <div className="min-w-0 flex-1"><div className="font-bold text-slate-700 truncate">{r.a}</div><div className="text-[10px] text-slate-400 truncate">{r.b}</div></div>
            {r.v && <b className="shrink-0">{r.v}</b>}
            {r.on && <button onClick={r.on} className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">Pay</button>}
          </div>
        ))}
        {!rows.length && <div className="text-xs text-slate-400">{empty}</div>}
      </div>
    </div>
  );
}
