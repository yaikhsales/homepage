/* Sales → Clients: Customers (billing accounts with contact persons and bank) · Companies (the 35 Sales Force companies)
 * · Partner sub-clients (factories a partner brings in on its own Yaikh domains). Same records as Sales Force. */
import React, { useMemo, useState } from "react";
import { Plus, Users, MapPin, DollarSign, Target, Building2, Layers } from "lucide-react";
import { Shell, useSales, useTab, Kpi, Chip, Modal, FormModal, Table, Th, Td, Search, match, money, money0, kmoney, mains, groupsOf, clientOf, inputCls } from "./shared";

const fyear = (c) => ["2026", "2027", "2028", "2029"].reduce((a, y) => a + [1, 2, 3, 4].reduce((b, q) => b + (c.forecast?.[`${y}Q${q}`] || 0), 0), 0);

export default function Clients() {
  const [tab, setTab] = useTab("customers");
  const { data, err, reload, create } = useSales();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("asc");
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState(null); // {kind:"persons"|"bank"|"customer"|"client", row}

  const ms = data ? mains(data) : [];
  const gs = data ? data.clients.filter((c) => c.kind === "group") : [];
  const customers = useMemo(() => (data?.customers || []).filter((c) => (type === "all" || c.type === type) && match(q, c.name, c.contact, c.email, c.vat_tin, c.no)), [data, type, q]);
  const sortRows = (rows) => [...rows].sort((a, b) => (sort === "asc" ? 1 : -1) * a.code.localeCompare(b.code));
  const mainRows = sortRows(ms.filter((c) => (status === "all" || c.status === status) && match(q, c.name, c.legal, c.code, c.contact?.name, c.location, c.industry)));
  const groupRows = sortRows(gs.filter((c) => (status === "all" || c.status === status) && match(q, c.name, c.legal, c.code, c.short, c.industry, clientOf(data, c.parent)?.name)));

  const invoicesOf = (code) => (data?.invoices || []).filter((i) => i.client === code);
  const filters = (
    <div className="flex flex-wrap items-center gap-2">
      <Search value={q} onChange={setQ} placeholder={tab === "customers" ? "Search name, contact, TIN…" : "Search code, name, contact or location…"} />
      {tab === "customers" ? (
        <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option><option value="both">Both</option></select>
      ) : (
        <>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={inputCls}><option value="asc">First record first (1 → N)</option><option value="desc">Latest record first (N → 1)</option></select>
          <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white">{["all", "active", "pending", "prospect"].map((s) => <button key={s} onClick={() => setStatus(s)} className={`px-2.5 py-1 text-xs font-bold capitalize ${status === s ? "bg-indigo-600 text-white" : "text-slate-600"}`}>{s}</button>)}</div>
        </>
      )}
      {tab === "customers" && <button onClick={() => setAdding(true)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white hover:bg-slate-700"><Plus size={15} /> Add new customer</button>}
    </div>
  );

  return (
    <Shell title="Clients" km="អតិថិជន" sub="Who we sell to · the same 35 companies as Sales Force, billing accounts and partner sub-clients" err={err} onRetry={reload} loading={!data && !err}
      tabs={data && [["customers", "Customers", data.customers.length], ["main", "Companies", ms.length], ["group", "Partner sub-clients", gs.length]]} tab={tab} onTab={(k) => { setTab(k); setQ(""); }}>
      {data && (
        <div className="space-y-3">
          {tab === "customers" && (
            <>
              <div className="text-xs text-slate-500">Customer accounts used on invoices and in expenses: billing name, VAT TIN, contact persons and bank.</div>
              {filters}
              <Table head={<><Th>Nº</Th><Th>Title</Th><Th>Name</Th><Th>Type</Th><Th>Email</Th><Th>VAT TIN</Th><Th right>Actions</Th></>} empty={!customers.length && "No customer matches."}>
                {customers.map((c, i) => (
                  <tr key={c.no} className="hover:bg-slate-50">
                    <Td className="text-slate-400">{i + 1}</Td>
                    <Td className="whitespace-nowrap">{c.title} {c.contact}</Td>
                    <Td><div className="font-bold text-slate-800">{c.name}</div><div className="text-[10px] text-slate-400">{c.phone}{c.client ? ` · ${c.client}` : ""}</div></Td>
                    <Td><div className="flex flex-col gap-0.5 items-start"><Chip s={c.type} /><Chip tone="slate">{c.category}</Chip></div></Td>
                    <Td className="text-slate-600">{c.email}</Td>
                    <Td className="font-mono text-[11px]">{c.vat_tin}</Td>
                    <Td right><div className="flex justify-end gap-1">
                      <button onClick={() => setView({ kind: "persons", row: c })} className="px-2 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700">Persons {c.persons?.length || 0}</button>
                      <button onClick={() => setView({ kind: "bank", row: c })} className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700">Bank</button>
                      <button onClick={() => setView({ kind: "customer", row: c })} className="px-2 py-1 rounded-md text-[11px] font-bold border border-slate-200 text-slate-600">View</button>
                    </div></Td>
                  </tr>
                ))}
              </Table>
            </>
          )}

          {tab === "main" && (
            <>
              <div className="text-xs text-slate-500">Companies from Sales Force: paying (active), on a test domain (pending) and earlier in the pipeline (prospect).</div>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                <Kpi icon={Users} label="Companies" value={ms.length} sub={`${ms.filter((c) => c.status === "active").length} active (${Math.round((ms.filter((c) => c.status === "active").length / Math.max(1, ms.length)) * 100)}%)`} c="text-indigo-600" />
                <Kpi icon={MapPin} label="Test domains" value={ms.filter((c) => c.status === "pending").length} sub="<company>.yaikh.com on test" c="text-emerald-600" />
                <Kpi icon={DollarSign} label="Monthly contract value" value={kmoney(ms.reduce((a, c) => a + (c.pricing_mo || 0), 0))} sub="paying plans · = Subscriptions" c="text-amber-600" />
                <Kpi icon={Target} label="4-year forecast" value={kmoney(ms.reduce((a, c) => a + fyear(c), 0))} sub="2026–2029 quarterly schedule" c="text-violet-600" />
              </div>
              {filters}
              <Table head={<><Th>Code</Th><Th>Company</Th><Th>Primary contact</Th><Th>Location</Th><Th>Industry · plan</Th><Th right>Sub-clients</Th><Th right>Per month</Th><Th>Status</Th></>} empty={!mainRows.length && "No client matches."}>
                {mainRows.map((c) => (
                  <tr key={c.code} className="hover:bg-slate-50 cursor-pointer" onClick={() => setView({ kind: "client", row: c })}>
                    <Td><span className="inline-block w-10 text-center rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black py-0.5">{c.short}</span><div className="text-[10px] text-slate-400 mt-0.5">{c.code}</div></Td>
                    <Td><div className="font-bold text-slate-800">{c.name}</div><div className="text-[10px] text-slate-400">{c.legal}</div></Td>
                    <Td><div>{c.contact?.title} {c.contact?.name}</div><div className="text-[10px] text-slate-400">{c.contact?.role}</div></Td>
                    <Td className="text-slate-600">{c.location}</Td>
                    <Td className="text-slate-600">{c.industry}<div className="text-[10px] text-slate-400">{c.incoterm} · Net {c.payment_terms}</div></Td>
                    <Td right>{c.groups || "—"}</Td>
                    <Td right className="font-bold">{money0(c.pricing_mo)}</Td>
                    <Td><Chip s={c.status} /></Td>
                  </tr>
                ))}
              </Table>
            </>
          )}

          {tab === "group" && (
            <>
              <div className="text-xs text-slate-500">Partner sub-clients: factories a partner (intermediary contract) runs on its own Yaikh domains.</div>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                <Kpi icon={Layers} label="Group clients" value={gs.length} sub={`${gs.filter((c) => c.status === "active").length} active`} c="text-indigo-600" />
                <Kpi icon={Building2} label="Main clients with groups" value={ms.filter((c) => c.groups).length} sub={`largest: ${[...ms].sort((a, b) => (b.groups || 0) - (a.groups || 0))[0]?.name || "—"}`} c="text-emerald-600" />
                <Kpi icon={DollarSign} label="Monthly contract value" value={kmoney(gs.reduce((a, c) => a + (c.pricing_mo || 0), 0))} sub="share of the main client" c="text-amber-600" />
                <Kpi icon={Target} label="4-year forecast" value={kmoney(gs.reduce((a, c) => a + fyear(clientOf(data, c.parent) || {}) * (c.share || 0), 0))} sub="2026–2029, by share" c="text-violet-600" />
              </div>
              {filters}
              <Table head={<><Th>Code</Th><Th>Sub-client</Th><Th>Domain</Th><Th right>Factories</Th><Th>Owner</Th><Th right>Per month</Th><Th>Status</Th></>} empty={!groupRows.length && "No group client matches."}>
                {ms.filter((p) => groupRows.some((g) => g.parent === p.code)).map((p) => (
                  <React.Fragment key={p.code}>
                    <tr className="bg-emerald-50/60"><td colSpan={7} className="px-2.5 py-1.5 text-xs"><span className="inline-block px-1.5 rounded bg-emerald-600 text-white text-[10px] font-black mr-2">{p.short}</span><b>{p.name}</b> <span className="text-slate-500">· main client · {groupsOf(data, p.code).length} group clients</span></td></tr>
                    {groupRows.filter((g) => g.parent === p.code).map((g) => (
                      <tr key={g.code} className="hover:bg-slate-50">
                        <Td><span className="inline-block rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black px-1.5 py-0.5">{g.short}</span><div className="text-[10px] text-slate-400 mt-0.5">{g.code}</div></Td>
                        <Td><div className="font-bold text-slate-800">{g.name}</div><div className="text-[10px] text-slate-400">{Math.round((g.share || 0) * 100)}% of {p.name}</div></Td>
                        <Td><div className="flex flex-wrap gap-1">{(g.scope || []).map((s) => <Chip key={s} tone="violet">{s}</Chip>)}</div></Td>
                        <Td right>{g.facilities}</Td>
                        <Td className="text-slate-600">{g.merchandiser}</Td>
                        <Td right className="font-bold">{money0(g.pricing_mo)}</Td>
                        <Td><Chip s={g.status} /></Td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </Table>
            </>
          )}
        </div>
      )}

      {adding && (
        <FormModal title="Add new customer" onClose={() => setAdding(false)} initial={{ type: "income", title: "Mr.", terms_days: 30 }}
          fields={[
            { k: "name", label: "Company name", required: true, wide: true }, { k: "title", label: "Title", options: ["Mr.", "Ms.", "Mrs.", "Dr."] }, { k: "contact", label: "Contact person", required: true },
            { k: "type", label: "Type", options: [["income", "Income (client)"], ["expense", "Expense (vendor)"], ["both", "Both"]] }, { k: "category", label: "Category", options: ["Subscriber", "Test client", "Partner", "Hosting", "Marketing", "Events", "Travel", "Other"] },
            { k: "email", label: "Email" }, { k: "phone", label: "Phone" }, { k: "vat_tin", label: "VAT TIN" }, { k: "terms_days", label: "Payment terms (days)", type: "number" },
            { k: "client", label: "Linked main client", options: ms.map((c) => [c.code, `${c.code} · ${c.name}`]) },
          ]}
          onSave={(v) => create("customers", { ...v, terms_days: Number(v.terms_days || 0) })} />
      )}

      {view?.kind === "persons" && (
        <Modal title={`Contact persons · ${view.row.name}`} onClose={() => setView(null)}>
          {(view.row.persons || []).length ? <div className="space-y-2">{view.row.persons.map((p) => <div key={p.name} className="rounded-lg border border-slate-200 p-2.5 text-sm"><div className="font-bold">{p.name}</div><div className="text-xs text-slate-500">{p.role} · {p.email}</div></div>)}</div> : <div className="text-sm text-slate-400">No contact persons yet.</div>}
        </Modal>
      )}
      {view?.kind === "bank" && (
        <Modal title={`Bank · ${view.row.name}`} onClose={() => setView(null)}>
          {view.row.bank ? <dl className="grid grid-cols-3 gap-y-2 text-sm">{[["Bank", view.row.bank.bank], ["Account name", view.row.bank.account_name], ["Account no.", view.row.bank.account_no], ["SWIFT", view.row.bank.swift]].map(([k, v]) => <React.Fragment key={k}><dt className="text-slate-400 text-xs font-bold uppercase">{k}</dt><dd className="col-span-2 font-mono text-xs">{v}</dd></React.Fragment>)}</dl> : <div className="text-sm text-slate-400">No bank details yet.</div>}
          <div className="mt-3 text-[11px] text-slate-400">Demo: account numbers are masked and invented.</div>
        </Modal>
      )}
      {view?.kind === "customer" && (() => {
        const c = view.row; const inv = invoicesOf(c.client);
        return (
          <Modal title={c.name} onClose={() => setView(null)}>
            <div className="text-sm space-y-1"><div><b>{c.title} {c.contact}</b> · {c.phone} · {c.email}</div><div className="text-xs text-slate-500">TIN {c.vat_tin} · {c.category} · terms {c.terms_days} days</div></div>
            {c.client && <div className="mt-3 grid grid-cols-3 gap-2"><Kpi label="Invoiced 2026" value={kmoney(inv.reduce((a, i) => a + i.amount, 0))} small /><Kpi label="Collected" value={kmoney(inv.reduce((a, i) => a + i.paid, 0))} small c="text-emerald-600" /><Kpi label="Open balance" value={money(inv.reduce((a, i) => a + i.balance, 0))} small c="text-rose-600" /></div>}
          </Modal>
        );
      })()}
      {view?.kind === "client" && (() => {
        const c = view.row; const inv = invoicesOf(c.code); const deals = (data.deals || []).filter((d) => d.client === c.code);
        return (
          <Modal title={`${c.name} · ${c.code}`} onClose={() => setView(null)} wide>
            <div className="text-sm"><b>{c.legal}</b> · {c.location}</div>
            <div className="text-xs text-slate-500 mb-3">{c.contact?.title} {c.contact?.name}, {c.contact?.role} · {c.industry} · {c.incoterm} · Net {c.payment_terms} · owner {c.merchandiser}{c.domain ? ` · ${c.domain}` : ""}</div>
            <div className="grid grid-cols-4 gap-2 mb-3"><Kpi label="Invoiced 2026" value={kmoney(inv.reduce((a, i) => a + i.amount, 0))} small /><Kpi label="Open balance" value={kmoney(inv.reduce((a, i) => a + i.balance, 0))} small c="text-rose-600" /><Kpi label="Forecast 2027" value={kmoney([1, 2, 3, 4].reduce((a, q) => a + (c.forecast?.[`2027Q${q}`] || 0), 0))} small c="text-indigo-600" /><Kpi label="Deals" value={deals.length} sub={`${deals.filter((d) => d.stage === "won").length} won`} small /></div>
            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Partner sub-clients</div>
            <div className="flex flex-wrap gap-1 mb-3">{groupsOf(data, c.code).map((g) => <Chip key={g.code} tone="violet">{g.name} · {Math.round(g.share * 100)}%</Chip>)}{!c.groups && <span className="text-xs text-slate-400">None</span>}</div>
            <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Deals</div>
            <div className="space-y-1">{deals.map((d) => <div key={d.no} className="flex items-center justify-between text-xs border border-slate-100 rounded-lg px-2 py-1"><span>{d.no} · {d.title}</span><span className="flex items-center gap-2"><b>{money0(d.value)}</b><Chip s={d.stage} /></span></div>)}</div>
          </Modal>
        );
      })()}
    </Shell>
  );
}
