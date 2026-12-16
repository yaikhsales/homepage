/* Contracting & Subscriptions (Gamini 2026-12-17) — part 2 of Sales.
 *   contracts      NDA first, then the system sales contract: direct sale · intermediary (partner + its sub-clients)
 *                  · custom-made + maintenance. Status draft → sent → signed → active → expiring → expired / renewed.
 *   institutional  partnership agreements and MOUs (not sales) — generic demo parties only.
 *   renewals       everything that expires, with 90 / 60 / 30-day alerts.
 *   subscriptions  plan, fee, next due, last paid, paid / unpaid / overdue — from the IEWS invoices in Sales Force.
 * API /api/sales/force. */
import React, { useMemo, useState } from "react";
import { Plus, FileSignature, Landmark, BellRing, Wallet, ChevronRight, ChevronDown, AlertTriangle } from "lucide-react";
import { Shell, Kpi, Card, FormModal, Chip, Th, Td, Table, Search, match, money0, kmoney, dLabel, inputCls, daysBetween, useTab } from "./shared";
import { useForce, coOf, coName, CT_TYPE, subscriptions, renewals, ALERT_TONE, ALERT_LABEL } from "./force";

export default function Contracting() {
  const { data, err, reload, create, patch } = useForce();
  const [tab, setTab] = useTab("contracts");
  const [q, setQ] = useState("");
  const subs = useMemo(() => (data ? subscriptions(data) : []), [data]);
  const ren = useMemo(() => (data ? renewals(data) : []), [data]);
  const tabs = data && [
    ["contracts", <span className="flex items-center gap-1"><FileSignature size={14} /> Sales contracts</span>, data.contracts.length],
    ["institutional", <span className="flex items-center gap-1"><Landmark size={14} /> Institutional & MOUs</span>, data.institutional.length],
    ["renewals", <span className="flex items-center gap-1"><BellRing size={14} /> Renewals</span>, ren.filter((r) => r.alert !== "later").length],
    ["subscriptions", <span className="flex items-center gap-1"><Wallet size={14} /> Subscriptions</span>, subs.filter((s) => s.state !== "paid").length],
  ];
  return (
    <Shell title="Contracting & Subscriptions" km="កិច្ចសន្យា និងការជាវ" sub="Part 2 · NDA → system sales contract · MOUs · renewals · subscription fees · TEST FACTORY CO LTD"
      tabs={tabs} tab={tab} onTab={setTab} err={err} onRetry={reload} loading={!data} right={<Search value={q} onChange={setQ} placeholder="Search client, party, contract…" />}>
      {data && tab === "contracts" && <Contracts d={data} q={q} create={create} patch={patch} />}
      {data && tab === "institutional" && <Institutional d={data} q={q} create={create} patch={patch} />}
      {data && tab === "renewals" && <Renewals d={data} q={q} rows={ren} />}
      {data && tab === "subscriptions" && <Subscriptions d={data} q={q} subs={subs} />}
    </Shell>
  );
}

function Contracts({ d, q, create, patch }) {
  const [type, setType] = useState("all");
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState("");
  const rows = d.contracts.filter((c) => (type === "all" || c.type === type) && match(q, c.no, coName(d, c.company), c.notes)).sort((a, b) => ["draft", "sent", "signed", "expiring", "active", "expired", "renewed"].indexOf(a.status) - ["draft", "sent", "signed", "expiring", "active", "expired", "renewed"].indexOf(b.status));
  const ndaPending = d.companies.filter((c) => c.nda?.status === "sent");
  const ndaNone = d.companies.filter((c) => ["demo", "test"].includes(c.stage) && c.nda?.status === "none");
  const live = d.contracts.filter((c) => ["active", "expiring"].includes(c.status));
  const act = async (fn) => { setMsg(""); try { await fn(); } catch (e) { setMsg(e.message); } };
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        <Kpi label="Live contracts" value={live.length} sub={`${kmoney(live.reduce((a, c) => a + (c.fee_mo || 0), 0))} a month`} c="text-emerald-600" small />
        <Kpi label="In progress" value={d.contracts.filter((c) => ["draft", "sent", "signed"].includes(c.status)).length} sub="draft · sent · signed (not started)" c="text-blue-600" small />
        <Kpi label="Expiring ≤ 90 days" value={d.contracts.filter((c) => c.status === "expiring").length} sub="see Renewals" c="text-amber-600" small />
        <Kpi label="NDAs pending" value={ndaPending.length} sub={ndaPending.map((c) => c.name.split(" ")[0]).join(", ") || "none"} c="text-rose-600" small />
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        {[["all", "All types"], ["direct", "1 · Direct sale"], ["intermediary", "2 · Intermediary"], ["custom", "3 · Custom + maintenance"]].map(([k, l]) => (
          <button key={k} onClick={() => setType(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${type === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l} <span className="opacity-60">{k === "all" ? d.contracts.length : d.contracts.filter((c) => c.type === k).length}</span></button>
        ))}
        <span className="text-[11px] text-slate-400 ml-2">Order per client: <b className="text-slate-600">NDA first</b>, then the system sales contract.</span>
        <button onClick={() => setAdding(true)} className="ml-auto px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"><Plus size={14} /> New contract</button>
      </div>
      {msg && <div className="text-sm text-rose-600">{msg}</div>}
      <Table head={<><Th>Contract</Th><Th>Client</Th><Th>Type</Th><Th>NDA</Th><Th>Signed</Th><Th>Term</Th><Th right>Fee / mo</Th><Th right>Value</Th><Th>Status</Th><Th>Doc</Th></>} empty={!rows.length && "No contracts."}>
        {rows.map((c) => (
          <React.Fragment key={c.no}>
            <tr className="hover:bg-slate-50">
              <Td><button onClick={() => setOpen(open === c.no ? null : c.no)} className="flex items-center gap-1 font-mono font-bold text-slate-700">{open === c.no ? <ChevronDown size={13} /> : <ChevronRight size={13} />}{c.no}</button></Td>
              <Td className="max-w-[170px]"><div className="truncate font-semibold">{coName(d, c.company)}</div><div className="text-[10px] text-slate-400">{coOf(d, c.company)?.owner}</div></Td>
              <Td><Chip s={c.type}>{CT_TYPE[c.type]}</Chip>{c.sub_clients?.length > 0 && <div className="text-[10px] text-violet-600 font-bold">{c.sub_clients.length} sub-clients</div>}</Td>
              <Td><Chip s={c.nda?.status}>{c.nda?.status === "none" ? "not sent" : c.nda?.status}</Chip><div className="text-[10px] text-slate-400">{c.nda?.date ? dLabel(c.nda.date) : ""}</div></Td>
              <Td>{dLabel(c.signed)}</Td>
              <Td>{c.start ? <>{dLabel(c.start).slice(0, 6)} → {dLabel(c.end)}</> : "—"}</Td>
              <Td right className="font-bold">{money0(c.fee_mo)}</Td>
              <Td right>{kmoney(c.value + (c.setup_fee || 0))}</Td>
              <Td>
                <select value={c.status} onChange={(e) => act(() => patch("contracts", c.no, { status: e.target.value }))} className={`${inputCls} py-0.5 text-xs`}>
                  {["draft", "sent", "signed", "active", "expiring", "expired", "renewed"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Td>
              <Td><span className="text-[10px] text-slate-400" title="The signed PDF link goes here">PDF · placeholder</span></Td>
            </tr>
            {open === c.no && (
              <tr className="bg-slate-50/60"><td colSpan={10} className="px-4 py-2 text-xs text-slate-600">
                <div>{c.notes}</div>
                <div className="mt-1 text-slate-500">Payment terms: {c.payment_terms}{c.setup_fee ? ` · build / set-up fee ${money0(c.setup_fee)}` : ""} · sent {dLabel(c.sent)} · signed {dLabel(c.signed)}</div>
                {c.sub_clients?.length > 0 && (
                  <div className="mt-2">
                    <div className="text-[10px] font-black uppercase text-violet-700 mb-1">The partner's own clients on our foundation</div>
                    <div className="grid grid-cols-3 gap-1.5">{c.sub_clients.map((s) => (
                      <div key={s.domain} className="rounded-lg border border-violet-200 bg-white px-2 py-1"><div className="font-bold text-slate-700">{s.name}</div><div className="font-mono text-[10px] text-indigo-700">{s.domain}</div><div className="text-[10px] text-slate-500">since {dLabel(s.since)} · {money0(s.fee_mo)}/mo · {s.status}</div></div>
                    ))}</div>
                  </div>
                )}
              </td></tr>
            )}
          </React.Fragment>
        ))}
      </Table>
      {(ndaPending.length > 0 || ndaNone.length > 0) && (
        <Card title="NDAs to finish before the contract" sub={`${ndaPending.length} sent, not signed · ${ndaNone.length} not sent (demo or test stage)`}>
          <div className="flex flex-wrap gap-1.5">
            {[...ndaPending, ...ndaNone].map((c) => (
              <div key={c.code} className="rounded-lg border border-slate-200 px-2 py-1 text-xs flex items-center gap-2">
                <b className="text-slate-700">{c.name}</b><Chip s={c.nda.status}>{c.nda.status === "none" ? "not sent" : `sent ${dLabel(c.nda.date)}`}</Chip>
                <button onClick={() => act(() => patch("companies", c.code, { nda_status: c.nda.status === "none" ? "sent" : "signed" }))} className="text-[11px] font-bold text-indigo-600 hover:underline">{c.nda.status === "none" ? "Mark sent" : "Mark signed"}</button>
              </div>
            ))}
          </div>
        </Card>
      )}
      {adding && (
        <FormModal title="New system sales contract" onClose={() => setAdding(false)} saveLabel="Save draft"
          initial={{ type: "direct", payment_terms: "Net 30" }}
          fields={[
            { k: "company", label: "Client", required: true, wide: true, options: d.companies.filter((c) => ["demo", "test", "billing"].includes(c.stage)).map((c) => [c.code, `${c.name}${c.nda?.status !== "signed" ? " · NDA not signed" : ""}`]) },
            { k: "type", label: "Type", options: [["direct", "Direct sale"], ["intermediary", "Intermediary (partner)"], ["custom", "Custom-made + maintenance"]] },
            { k: "payment_terms", label: "Payment terms" }, { k: "start", label: "Start", type: "date" }, { k: "end", label: "End", type: "date" },
            { k: "fee_mo", label: "Fee / month (USD)", type: "number" }, { k: "value", label: "Contract value (USD)", type: "number" }, { k: "setup_fee", label: "Build / set-up fee", type: "number" },
            { k: "notes", label: "Notes", wide: true },
          ]}
          onSave={(v) => create("contracts", v)} />
      )}
    </div>
  );
}

function Institutional({ d, q, create, patch }) {
  const [adding, setAdding] = useState(false);
  const today = d.today;
  const rows = d.institutional.filter((x) => match(q, x.party, x.type, x.notes, x.owner)).sort((a, b) => String(a.renewal_due).localeCompare(String(b.renewal_due)));
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="text-[11px] text-slate-500">Partnership agreements and MOUs — <b>not sales</b>. They still need renewing on time. <span className="text-slate-400">Demo parties are generic placeholders.</span></div>
        <button onClick={() => setAdding(true)} className="ml-auto px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"><Plus size={14} /> New agreement</button>
      </div>
      <Table head={<><Th>Ref</Th><Th>Party</Th><Th>Type</Th><Th>Signed</Th><Th>Expiry</Th><Th>Renewal due</Th><Th>Owner</Th><Th>Status</Th><Th>Notes</Th></>} empty={!rows.length && "None."}>
        {rows.map((x) => {
          const due = x.renewal_due ? daysBetween(today, x.renewal_due) : null;
          return (
            <tr key={x.no} className="hover:bg-slate-50">
              <Td className="font-mono font-bold">{x.no}</Td>
              <Td className="max-w-[200px]"><div className="font-semibold text-slate-800 truncate">{x.party}</div><div className="text-[10px] text-slate-400">{x.value}</div></Td>
              <Td><Chip tone={{ MOU: "violet", Partnership: "blue", Vendor: "amber", "Data centre": "teal" }[x.type]}>{x.type}</Chip></Td>
              <Td>{dLabel(x.signed)}</Td>
              <Td>{dLabel(x.expiry)}</Td>
              <Td>{dLabel(x.renewal_due)}{due != null && <div className={`text-[10px] font-bold ${due < 0 ? "text-rose-600" : due <= 30 ? "text-amber-600" : "text-slate-400"}`}>{due < 0 ? `${-due} days past` : `in ${due} days`}</div>}</Td>
              <Td>{x.owner}</Td>
              <Td>
                <select value={x.status} onChange={(e) => patch("institutional", x.no, { status: e.target.value })} className={`${inputCls} py-0.5 text-xs`}>
                  {["draft", "active", "renewal due", "expired", "renewed"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Td>
              <Td className="max-w-[240px]"><div className="truncate text-slate-600" title={x.notes}>{x.notes}</div></Td>
            </tr>
          );
        })}
      </Table>
      {adding && (
        <FormModal title="New partnership / MOU" onClose={() => setAdding(false)} saveLabel="Save"
          initial={{ type: "MOU", owner: d.team?.[0]?.name }}
          fields={[
            { k: "party", label: "Party", required: true, wide: true }, { k: "type", label: "Type", options: ["Partnership", "MOU", "Vendor", "Data centre"] },
            { k: "owner", label: "Owner", options: (d.team || []).map((t) => t.name) }, { k: "signed", label: "Signed", type: "date" }, { k: "expiry", label: "Expiry", type: "date" },
            { k: "renewal_due", label: "Renewal due", type: "date" }, { k: "value", label: "Value / fee" }, { k: "notes", label: "Notes", wide: true },
          ]}
          onSave={(v) => create("institutional", v)} />
      )}
    </div>
  );
}

function Renewals({ q, rows }) {
  const [f, setF] = useState("due");
  const list = rows.filter((r) => (f === "all" || (f === "due" ? r.alert !== "later" : r.alert === f)) && match(q, r.party, r.ref, r.type));
  const n = (a) => rows.filter((r) => r.alert === a).length;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        {[["expired", "Expired", "text-rose-600"], ["30", "Within 30 days", "text-rose-600"], ["60", "31–60 days", "text-amber-600"], ["90", "61–90 days", "text-blue-600"]].map(([k, l, c]) => (
          <button key={k} onClick={() => setF(f === k ? "due" : k)} className={`rounded-xl border bg-white px-3 py-2 text-left ${f === k ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"}`}>
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1"><AlertTriangle size={11} /> {l}</div><div className={`text-xl font-black ${c}`}>{n(k)}</div>
          </button>
        ))}
      </div>
      <div className="flex gap-1">
        {[["due", "Needs action (≤ 90 days + expired)"], ["all", "All, by date"]].map(([k, l]) => <button key={k} onClick={() => setF(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${f === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l}</button>)}
      </div>
      <Table head={<><Th>Expires</Th><Th>Alert</Th><Th>What</Th><Th>Party / client</Th><Th>Owner</Th><Th>Status</Th></>} empty={!list.length && "Nothing to renew."}>
        {list.map((r) => (
          <tr key={r.ref} className="hover:bg-slate-50">
            <Td><div className="font-bold">{dLabel(r.date)}</div><div className="text-[10px] text-slate-400">{r.days < 0 ? `${-r.days} days ago` : `in ${r.days} days`}{r.renewal_due ? ` · renew by ${dLabel(r.renewal_due)}` : ""}</div></Td>
            <Td><Chip tone={ALERT_TONE[r.alert]}>{ALERT_LABEL[r.alert]}</Chip></Td>
            <Td><div className="font-mono text-[11px] font-bold">{r.ref}</div><div className="text-[10px] text-slate-500">{r.kind} · {r.type}</div></Td>
            <Td className="max-w-[240px]"><div className="truncate font-semibold">{r.party}</div></Td>
            <Td>{r.owner || "—"}</Td>
            <Td><Chip s={r.status} /></Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function Subscriptions({ d, q, subs }) {
  const today = d.today;
  const rows = subs.filter((s) => match(q, s.name, s.plan, s.contract));
  const attention = rows.filter((s) => s.state !== "paid" || (s.endsIn != null && s.endsIn <= 90));
  const mrr = subs.reduce((a, s) => a + s.fee, 0);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        <Kpi label="Paying clients" value={subs.length} sub={`${kmoney(mrr)} a month · ${kmoney(mrr * 12)} a year`} c="text-emerald-600" small />
        <Kpi label="Overdue" value={subs.filter((s) => s.state === "overdue").length} sub={kmoney(subs.filter((s) => s.state === "overdue").reduce((a, s) => a + s.overdue.reduce((b, v) => b + v.amount, 0), 0))} c="text-rose-600" small />
        <Kpi label="Unpaid, not yet due" value={subs.filter((s) => s.state === "unpaid").length} sub={kmoney(subs.reduce((a, s) => a + s.unpaid.reduce((b, v) => b + v.amount, 0), 0))} c="text-amber-600" small />
        <Kpi label="Contract ends ≤ 90 days" value={subs.filter((s) => s.endsIn != null && s.endsIn <= 90).length} sub="renew before it lapses" c="text-blue-600" small />
      </div>
      {attention.length > 0 && (
        <Card title="Needs attention first" sub="expiring subscriptions and unpaid fees">
          <div className="grid grid-cols-3 gap-1.5">
            {attention.slice(0, 9).map((s) => (
              <div key={s.company} className={`rounded-lg border px-2 py-1.5 text-xs ${s.state === "overdue" ? "border-rose-200 bg-rose-50/50" : s.state === "unpaid" ? "border-amber-200 bg-amber-50/40" : "border-blue-200 bg-blue-50/40"}`}>
                <div className="font-bold text-slate-800 truncate">{s.name}</div>
                <div className="flex items-center gap-1 mt-0.5"><Chip s={s.state} />{s.endsIn != null && s.endsIn <= 90 && <Chip tone="blue">ends in {s.endsIn}d</Chip>}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{s.owed ? `${money0(s.owed)} owed · ` : ""}{s.plan} · {money0(s.fee)}/mo</div>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Table head={<><Th>Client</Th><Th>Plan</Th><Th right>Fee</Th><Th>Cycle</Th><Th>Next due</Th><Th>Last paid</Th><Th>State</Th><Th>Contract ends</Th></>} empty={!rows.length && "No subscriptions."}>
        {rows.map((s) => (
          <tr key={s.company} className="hover:bg-slate-50">
            <Td className="max-w-[200px]"><div className="truncate font-semibold">{s.name}</div><div className="text-[10px] text-slate-400">{CT_TYPE[s.type]} · {s.contract || "—"}</div></Td>
            <Td>{s.plan}</Td>
            <Td right className="font-bold">{money0(s.fee)}</Td>
            <Td>{s.cycle}</Td>
            <Td>{dLabel(s.nextDue)}</Td>
            <Td>{dLabel(s.lastPaid)}{s.lastPaid && <div className="text-[10px] text-slate-400">{daysBetween(s.lastPaid, today)} days ago</div>}</Td>
            <Td><Chip s={s.state} />{s.owed > 0 && <div className="text-[10px] font-bold text-rose-600">{money0(s.owed)}</div>}</Td>
            <Td>{dLabel(s.ends)}{s.endsIn != null && <div className={`text-[10px] font-bold ${s.endsIn <= 30 ? "text-rose-600" : s.endsIn <= 90 ? "text-amber-600" : "text-slate-400"}`}>{s.endsIn} days</div>}</Td>
          </tr>
        ))}
      </Table>
      <div className="text-[11px] text-slate-400">Fees and payments come from the invoices in Sales Force → Billing (Source: IEWS, demo).</div>
    </div>
  );
}
