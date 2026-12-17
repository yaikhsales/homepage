/* Sales → Pipeline: Sale requests (RFQs) · Meetings · Follow-ups · Sales process (every deal with its timeline:
 * presentations, samples, order items, invoices, payments, contracts, notes). */
import React, { useMemo, useState } from "react";
import { Plus, ChevronRight, ChevronDown, CheckCircle2, SkipForward } from "lucide-react";
import { Shell, useSales, useTab, Chip, FormModal, Table, Th, Td, Search, StatusCards, match, money, money0, kmoney, dLabel, mains, clientName, STAGES, inputCls } from "./shared";

const today0 = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

export default function Pipeline() {
  const [tab, setTab] = useTab("requests");
  const { data, err, reload, create, patch } = useSales();
  const [q, setQ] = useState("");
  const [st, setSt] = useState("all");
  const [adding, setAdding] = useState(null);
  const [open, setOpen] = useState({});
  const [note, setNote] = useState({});
  const today = data?.today || today0();
  const staff = (data?.team || []).map((t) => t.name);
  const clientOpts = data ? mains(data).map((c) => [c.code, `${c.short} · ${c.name}`]) : [];
  const cn = (code) => clientName(data, code);

  const fuStatus = (f) => (f.status === "pending" && f.due < today ? "overdue" : f.status);
  const lists = useMemo(() => {
    if (!data) return null;
    const by = (arr, key) => arr.reduce((m, x) => ({ ...m, [key(x)]: (m[key(x)] || 0) + 1 }), {});
    return {
      req: by(data.requests, (r) => r.status), meet: by(data.meetings, (m) => m.status), fu: by(data.followups, fuStatus), deal: by(data.deals, (d) => d.stage),
    };
  }, [data, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = (k) => { setTab(k); setSt("all"); setQ(""); };
  const sortDesc = (k) => (a, b) => String(b[k]).localeCompare(String(a[k]));

  return (
    <Shell title="Sales Pipeline" km="ដំណើរការលក់" sub="From the first request to a confirmed order" err={err} onRetry={reload} loading={!data && !err}
      tabs={data && [["requests", "Sale requests", data.requests.length], ["meetings", "Meetings", data.meetings.length], ["followups", "Follow-ups", data.followups.length], ["process", "Sales process", data.deals.length]]} tab={tab} onTab={switchTab}>
      {data && (
        <div className="space-y-3">
          {tab === "requests" && (() => {
            const rows = data.requests.filter((r) => (st === "all" || r.status === st) && match(q, cn(r.client), r.product, r.no, r.facility)).sort(sortDesc("date"));
            return (
              <>
                <div className="text-xs text-slate-500">Incoming product and price requests (RFQs) from clients. {data.requests.length} records.</div>
                <StatusCards value={st} onPick={setSt} items={[["new", "New"], ["reviewing", "Reviewing"], ["approved", "Approved"], ["rejected", "Rejected"], ["closed", "Closed"]].map(([k, l]) => [k, l, lists.req[k] || 0])} />
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search company, request or reference…" /><button onClick={() => setAdding("requests")} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> New request</button></div>
                <Table head={<><Th>ID</Th><Th>Client</Th><Th>Request</Th><Th>Size</Th><Th right>Months</Th><Th right>Target $/mo</Th><Th right>Amount</Th><Th>Priority</Th><Th>Assigned</Th><Th>Date</Th><Th>Status</Th></>} empty={!rows.length && "No requests found."}>
                  {rows.map((r) => (
                    <tr key={r.no} className="hover:bg-slate-50">
                      <Td className="font-mono text-[11px]">{r.no}</Td><Td className="font-bold">{cn(r.client)}</Td><Td>{r.product}</Td><Td className="text-slate-500">{r.facility}</Td>
                      <Td right>{Number(r.qty).toLocaleString()}</Td><Td right>{money(r.target_price)}</Td><Td right className="font-bold">{money0(r.amount)}</Td>
                      <Td><Chip s={r.priority} /></Td><Td>{r.assigned}</Td><Td className="whitespace-nowrap">{dLabel(r.date)}</Td>
                      <Td><select value={r.status} onChange={(e) => patch("requests", r.no, { status: e.target.value })} className="text-[11px] font-bold border border-slate-200 rounded-md px-1 py-0.5 bg-white">{["new", "reviewing", "approved", "rejected", "closed"].map((s) => <option key={s} value={s}>{s}</option>)}</select></Td>
                    </tr>
                  ))}
                </Table>
              </>
            );
          })()}

          {tab === "meetings" && (() => {
            const rows = data.meetings.filter((m) => (st === "all" || m.status === st) && match(q, cn(m.client), m.agenda, m.no, m.outcome)).sort(sortDesc("date"));
            return (
              <>
                <div className="text-xs text-slate-500">Scheduled and completed client meetings, online or at the factory.</div>
                <StatusCards value={st} onPick={setSt} items={[["scheduled", "Scheduled"], ["completed", "Completed"], ["rescheduled", "Rescheduled"], ["cancelled", "Cancelled"]].map(([k, l]) => [k, l, lists.meet[k] || 0])} />
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search client, agenda or outcome…" /><button onClick={() => setAdding("meetings")} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> New meeting</button></div>
                <Table head={<><Th>ID</Th><Th>Client</Th><Th>Agenda</Th><Th>Date</Th><Th>Time</Th><Th right>Hours</Th><Th>Type</Th><Th right>People</Th><Th>Host</Th><Th>Outcome</Th><Th>Status</Th></>} empty={!rows.length && "No meetings found."}>
                  {rows.map((m) => (
                    <tr key={m.no} className={`hover:bg-slate-50 ${m.date === today ? "bg-indigo-50/50" : ""}`}>
                      <Td className="font-mono text-[11px]">{m.no}</Td><Td className="font-bold">{cn(m.client)}</Td><Td>{m.agenda}</Td><Td className="whitespace-nowrap">{dLabel(m.date)}</Td><Td>{m.time}</Td>
                      <Td right>{m.duration_h}</Td><Td><Chip tone={m.type === "Online" ? "sky" : "teal"}>{m.type}</Chip></Td><Td right>{m.attendees}</Td><Td>{m.host}</Td>
                      <Td className="text-slate-600 max-w-[180px]">{m.outcome || (["scheduled", "rescheduled"].includes(m.status) ? <button onClick={() => { const o = window.prompt("Outcome of the meeting?"); if (o) patch("meetings", m.no, { outcome: o, status: "completed" }); }} className="text-[11px] font-bold text-indigo-600 underline">Record outcome</button> : "—")}</Td>
                      <Td><Chip s={m.status} /></Td>
                    </tr>
                  ))}
                </Table>
              </>
            );
          })()}

          {tab === "followups" && (() => {
            const rows = data.followups.filter((f) => (st === "all" || fuStatus(f) === st) && match(q, cn(f.client), f.notes, f.no, f.related)).sort((a, b) => a.due.localeCompare(b.due));
            return (
              <>
                <div className="text-xs text-slate-500">Calls, emails and visits owed to clients. Overdue = still pending after its due date.</div>
                <StatusCards value={st} onPick={setSt} items={[["pending", "Pending"], ["overdue", "Overdue"], ["done", "Done"], ["skipped", "Skipped"]].map(([k, l]) => [k, l, lists.fu[k] || 0])} />
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search client, notes or reference…" /><button onClick={() => setAdding("followups")} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> New follow-up</button></div>
                <Table head={<><Th>ID</Th><Th>Client</Th><Th>Due</Th><Th>Method</Th><Th>Assigned</Th><Th>Related</Th><Th>Notes</Th><Th>Status</Th><Th right>Action</Th></>} empty={!rows.length && "No follow-ups found."}>
                  {rows.map((f) => (
                    <tr key={f.no} className="hover:bg-slate-50">
                      <Td className="font-mono text-[11px]">{f.no}</Td><Td className="font-bold">{cn(f.client)}</Td><Td className={`whitespace-nowrap ${fuStatus(f) === "overdue" ? "text-rose-600 font-bold" : ""}`}>{dLabel(f.due)}</Td>
                      <Td>{f.method}</Td><Td>{f.assigned}</Td><Td className="font-mono text-[11px] text-slate-500">{f.related}</Td><Td className="text-slate-600">{f.notes}</Td><Td><Chip s={fuStatus(f)} /></Td>
                      <Td right>{f.status === "pending" && <div className="flex justify-end gap-1"><button onClick={() => patch("followups", f.no, { status: "done" })} className="p-1 rounded-md text-emerald-600 hover:bg-emerald-50" title="Done"><CheckCircle2 size={16} /></button><button onClick={() => patch("followups", f.no, { status: "skipped" })} className="p-1 rounded-md text-slate-400 hover:bg-slate-100" title="Skip"><SkipForward size={16} /></button></div>}</Td>
                    </tr>
                  ))}
                </Table>
              </>
            );
          })()}

          {tab === "process" && (() => {
            const rows = data.deals.filter((d) => (st === "all" || d.stage === st) && match(q, cn(d.client), d.title, d.no, d.owner)).sort(sortDesc("start"));
            const val = (s) => data.deals.filter((d) => d.stage === s).reduce((a, d) => a + d.value, 0);
            return (
              <>
                <div className="text-xs text-slate-500">Every company from first contact to paying: presentations, demos and the test domain, plan, IEWS invoices, payments and contracts in one timeline.</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                  {STAGES.map(([k, l, km]) => (
                    <button key={k} onClick={() => setSt(st === k ? "all" : k)} className={`rounded-xl border px-3 py-2 text-left bg-white ${st === k ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200 hover:border-slate-300"}`}>
                      <div className="flex items-center justify-between"><Chip s={k}>{l}</Chip><span className="text-lg font-black text-slate-800">{lists.deal[k] || 0}</span></div>
                      <div className="text-xs font-bold text-slate-600 mt-1">{kmoney(val(k))}</div><div className="text-[9px] text-slate-400">{km}</div>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search company, plan or owner…" /><span className="text-xs text-slate-500">Weighted open pipeline <b>{kmoney(data.deals.filter((d) => !["won", "lost"].includes(d.stage)).reduce((a, d) => a + d.value * d.probability / 100, 0))}</b></span><button onClick={() => setAdding("deals")} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> Add new sale</button></div>
                <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {rows.map((d) => {
                    const t = d.timeline || {};
                    return (
                      <div key={d.no}>
                        <div className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer" onClick={() => setOpen({ ...open, [d.no]: !open[d.no] })}>
                          {open[d.no] ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                          <div className="min-w-0 flex-1"><div className="font-bold text-sm text-slate-800 truncate">{d.title}</div><div className="text-[10px] text-slate-400">{d.no} · {d.owner} · {money(d.price_pc)}/month</div></div>
                          <Chip s={d.stage}>{STAGES.find((s) => s[0] === d.stage)?.[1]}</Chip>
                          <div className="text-[11px] text-slate-500 w-40 hidden xl:block">{dLabel(d.start)} → {dLabel(d.end)}</div>
                          <div className="w-24 text-right font-black text-sm">{money0(d.value)}</div>
                          <select onClick={(e) => e.stopPropagation()} value={d.stage} onChange={(e) => patch("deals", d.no, { stage: e.target.value })} className="text-[11px] font-bold border border-slate-200 rounded-md px-1 py-0.5 bg-white">{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                        </div>
                        {open[d.no] && (
                          <div className="px-4 pb-3 pt-1 border-l-4 border-amber-300 ml-4 grid grid-cols-1 xl:grid-cols-2 gap-2">
                            <Section title="Presentations" rows={t.presentations} cols={[["date", "Date", dLabel], ["type", "Type"], ["notes", "Notes"]]} />
                            <Section title="Demos & test domain" rows={t.samples} cols={[["date", "Date", dLabel], ["kind", "Step"], ["status", "Status", (v) => <Chip s={v === "approved" ? "approved" : "pending"}>{v}</Chip>]]} />
                            <Section title="Plan" rows={t.items} cols={[["name", "Plan"], ["type", "Contract"], ["qty", "Sites", (v) => Number(v).toLocaleString()], ["price", "$/month", (v) => money(v)]]} />
                            <Section title="Invoices" rows={t.invoices} cols={[["no", "Ref"], ["amount", "Amount", (v) => money(v)], ["status", "Status", (v) => <Chip s={v} />]]} />
                            <Section title="Payments" rows={t.payments} cols={[["date", "Date", dLabel], ["invoice", "Invoice"], ["amount", "Amount", (v) => money(v)], ["method", "Method"]]} />
                            <Section title="Contracts" rows={t.contracts} cols={[["date", "Date", dLabel], ["template", "Template"]]} />
                            <div className="xl:col-span-2 rounded-lg border border-slate-200 p-2">
                              <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Notes</div>
                              {(t.notes || []).map((n, i) => <div key={i} className="text-xs text-slate-600"><span className="text-slate-400">{dLabel(n.date)} · </span>{n.text}</div>)}
                              <div className="flex gap-2 mt-1.5"><input value={note[d.no] || ""} onChange={(e) => setNote({ ...note, [d.no]: e.target.value })} placeholder="Add a note…" className={`${inputCls} flex-1 text-xs`} />
                                <button disabled={!note[d.no]} onClick={async () => { await patch("deals", d.no, {}, { note: note[d.no] }); setNote({ ...note, [d.no]: "" }); reload(); }} className="px-3 rounded-lg text-xs font-bold bg-indigo-600 text-white disabled:opacity-40">Add</button></div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {!rows.length && <div className="text-center text-xs text-slate-400 py-6">No deals found.</div>}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {adding === "requests" && <FormModal title="New sale request" onClose={() => setAdding(null)} initial={{ date: today, priority: "medium" }}
        fields={[{ k: "client", label: "Client", options: clientOpts, required: true, wide: true }, { k: "product", label: "Request (plan / module)", required: true, wide: true }, { k: "qty", label: "Months", type: "number", required: true }, { k: "target_price", label: "Target fee $/month", type: "number", required: true }, { k: "priority", label: "Priority", options: ["high", "medium", "low"] }, { k: "assigned", label: "Assigned to", options: staff }, { k: "date", label: "Date", type: "date" }, { k: "facility", label: "Size (workers / factories)" }]}
        onSave={(v) => create("requests", { ...v, qty: Number(v.qty), target_price: Number(v.target_price), amount: Number(v.qty) * Number(v.target_price) })} />}
      {adding === "meetings" && <FormModal title="New meeting" onClose={() => setAdding(null)} initial={{ date: today, time: "10:00", duration_h: 1, type: "Online", attendees: 2 }}
        fields={[{ k: "client", label: "Client", options: clientOpts, required: true, wide: true }, { k: "agenda", label: "Agenda", required: true, wide: true }, { k: "date", label: "Date", type: "date", required: true }, { k: "time", label: "Time", type: "time" }, { k: "duration_h", label: "Hours", type: "number" }, { k: "type", label: "Type", options: ["Online", "Client factory", "Yaikh office"] }, { k: "attendees", label: "People", type: "number" }, { k: "host", label: "Host", options: staff }]}
        onSave={(v) => create("meetings", { ...v, duration_h: Number(v.duration_h || 1), attendees: Number(v.attendees || 1) })} />}
      {adding === "followups" && <FormModal title="New follow-up" onClose={() => setAdding(null)} initial={{ due: today, method: "Email" }}
        fields={[{ k: "client", label: "Client", options: clientOpts, required: true, wide: true }, { k: "due", label: "Due date", type: "date", required: true }, { k: "method", label: "Method", options: ["Call", "Email", "Visit", "Video call"] }, { k: "assigned", label: "Assigned to", options: staff }, { k: "related", label: "Related (SR / SM / DL no.)" }, { k: "notes", label: "Notes", required: true, wide: true }]}
        onSave={(v) => create("followups", v)} />}
      {adding === "deals" && <FormModal title="Add new sale" onClose={() => setAdding(null)} initial={{ start: today, stage: "lead" }}
        fields={[{ k: "client", label: "Client", options: clientOpts, required: true, wide: true }, { k: "title", label: "Plan / scope", required: true, wide: true }, { k: "qty", label: "Months", type: "number", required: true }, { k: "price_pc", label: "Fee $/month", type: "number", required: true }, { k: "stage", label: "Stage", options: STAGES.map(([k, l]) => [k, l]) }, { k: "owner", label: "Owner", options: staff }, { k: "start", label: "Start", type: "date" }, { k: "end", label: "Contract end", type: "date" }]}
        onSave={(v) => create("deals", { ...v, title: `${clientName(data, v.client)} · ${v.title}`, qty: Number(v.qty), price_pc: Number(v.price_pc), value: Number(v.qty) * Number(v.price_pc) })} />}
    </Shell>
  );
}

function Section({ title, rows = [], cols }) {
  return (
    <div className="rounded-lg border border-slate-200 p-2">
      <div className="text-[10px] font-black uppercase text-slate-500 mb-1">{title} <span className="text-slate-300">{rows.length}</span></div>
      {rows.length ? (
        <table className="w-full text-[11px]"><thead><tr>{cols.map(([k, l]) => <th key={k} className="text-left text-[9px] uppercase text-slate-400 font-bold pb-0.5">{l}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(([k, , f]) => <td key={k} className="py-0.5 pr-2 text-slate-700">{f ? f(r[k]) : r[k]}</td>)}</tr>)}</tbody></table>
      ) : <div className="text-[11px] text-slate-300">None yet</div>}
    </div>
  );
}
