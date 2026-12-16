/* Sales → Contracts & Packages: Customer contracts (saved agreements) · Generate contract (template → fields → live
 * preview → save / print) · Contract templates (fields + wording) · Modules & plans (what Yaikh sells, priced per month). */
import React, { useMemo, useState } from "react";
import { Plus, FileSignature, Printer, Layers, Package } from "lucide-react";
import { Shell, useSales, useTab, Chip, Modal, FormModal, Table, Th, Td, Search, match, money, dLabel, mains, clientName, clientOf, inputCls, COMPANY } from "./shared";

const fill = (body, values) => body.replace(/\{\{(\w+)\}\}/g, (_, k) => (values?.[k] ? values[k] : `[${k}]`));
function printText(title, text) {
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return;
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  w.document.write(`<html><head><title>${esc(title)}</title><style>body{font-family:Georgia,serif;max-width:680px;margin:40px auto;line-height:1.6;color:#111}h1{font-size:20px}small{color:#666}</style></head><body><small>${COMPANY}</small><h1>${esc(title)}</h1><p>${esc(text)}</p><p style="margin-top:60px">______________________ &nbsp;&nbsp;&nbsp; ______________________<br/><small>For ${COMPANY} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; For the client</small></p></body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}

export default function Contracts() {
  const [tab, setTab] = useTab("customer");
  const { data, err, reload, create, patch } = useSales();
  const [q, setQ] = useState("");
  const [view, setView] = useState(null);
  const [tpl, setTpl] = useState(null); // template being generated
  const [vals, setVals] = useState({});
  const [msg, setMsg] = useState("");
  const [sub, setSub] = useState("services");
  const [adding, setAdding] = useState(null);
  const T = useMemo(() => Object.fromEntries((data?.templates || []).map((t) => [t.no, t])), [data]);
  const today = data?.today || "2026-12-17";

  const startGen = (t) => { setTpl(t); setVals({ effective: today, currency: "USD", governing_law: "Kingdom of Cambodia", payment_terms: "Net 30", term_years: 3, purpose: "Yaikh system evaluation" }); setMsg(""); setTab("generate"); };
  const pickClient = (code) => {
    const c = clientOf(data, code);
    if (!c) return setVals({ ...vals, _client: "" });
    setVals({ ...vals, _client: code, client: c.legal, client_address: c.location, signatory: `${c.contact?.title || ""} ${c.contact?.name || ""}`.trim(), signatory_title: c.contact?.role, plan: c.incoterm?.replace(/ plan$/, "") || "", fee_mo: c.pricing_mo || "", domain: c.domain || "", payment_terms: `Net ${c.payment_terms}` });
  };
  const saveGen = async (status) => {
    if (!vals._client) { setMsg("Pick the client first."); return; }
    const values = Object.fromEntries(Object.entries(vals).filter(([k]) => !k.startsWith("_")).map(([k, v]) => [k, String(v)]));
    try { await create("contracts", { client: vals._client, template: tpl.no, type: tpl.short, date: today, status, values }); setMsg(""); setTpl(null); setTab("customer"); } catch (e) { setMsg(e.message); }
  };

  return (
    <Shell title="Contracts & Packages" km="កិច្ចសន្យា និងកញ្ចប់សេវា" sub="What we sell and the paperwork behind it" err={err} onRetry={reload} loading={!data && !err}
      tabs={data && [["customer", "Customer contracts", data.contracts.length], ["generate", "Generate contract"], ["templates", "Contract templates", data.templates.length], ["packages", "Services & packages", data.products.length + data.packages.length]]} tab={tab} onTab={(k) => { setTab(k); setQ(""); }}>
      {data && (
        <div className="space-y-3">
          {tab === "customer" && (() => {
            const rows = data.contracts.filter((c) => match(q, clientName(data, c.client), c.no, T[c.template]?.name, c.status)).sort((a, b) => b.date.localeCompare(a.date));
            return (
              <>
                <div className="flex items-center gap-2"><Search value={q} onChange={setQ} placeholder="Search client or contract…" /><button onClick={() => setTab("generate")} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-slate-900 text-white"><Plus size={15} /> New contract</button></div>
                <Table head={<><Th>No.</Th><Th>Customer</Th><Th>Template</Th><Th>Type</Th><Th>Contract date</Th><Th>Deal</Th><Th>Status</Th><Th right>Actions</Th></>} empty={!rows.length && "No customer contracts yet."}>
                  {rows.map((c) => (
                    <tr key={c.no} className="hover:bg-slate-50">
                      <Td className="font-mono text-[11px]">{c.no}</Td><Td className="font-bold">{clientName(data, c.client)}</Td><Td>{T[c.template]?.name}</Td><Td><Chip tone="violet">{c.type}</Chip></Td>
                      <Td>{dLabel(c.date)}</Td><Td className="font-mono text-[11px] text-slate-500">{c.deal || "—"}</Td><Td><Chip s={c.status} /></Td>
                      <Td right><div className="flex justify-end gap-1">
                        <button onClick={() => setView(c)} className="px-2 py-1 rounded-md text-[11px] font-bold border border-slate-200 text-slate-600">View</button>
                        {c.status === "draft" && <button onClick={() => patch("contracts", c.no, { status: "signed" })} className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700">Mark signed</button>}
                      </div></Td>
                    </tr>
                  ))}
                </Table>
              </>
            );
          })()}

          {tab === "generate" && (!tpl ? (
            <>
              <div className="text-xs text-slate-500">Create a new contract from a template. The client's details fill in from Clients; the preview updates as you type.</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {data.templates.map((t) => (
                  <button key={t.no} onClick={() => startGen(t)} className="rounded-2xl bg-white border border-slate-200 p-4 text-left hover:border-indigo-300 hover:ring-2 hover:ring-indigo-100">
                    <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><FileSignature size={18} /></span>
                    <div className="mt-2 font-black text-slate-800">{t.name}</div><div className="text-[11px] text-slate-400">{t.fields.length} fields · v{t.version}</div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between mb-2"><div className="font-black text-slate-800">{tpl.name} <span className="text-xs text-slate-400">v{tpl.version}</span></div><button onClick={() => setTpl(null)} className="text-xs font-bold text-slate-500 hover:underline">Change template</button></div>
                <label className="text-xs font-bold text-slate-500">Client *<select value={vals._client || ""} onChange={(e) => pickClient(e.target.value)} className={`${inputCls} w-full mt-1`}><option value="">—</option>{mains(data).map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select></label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {tpl.fields.map((f) => (
                    <label key={f.key} className="text-xs font-bold text-slate-500">{f.label}<input type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} value={vals[f.key] ?? ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} className={`${inputCls} w-full mt-1`} /></label>
                  ))}
                </div>
                {msg && <div className="mt-2 text-sm text-rose-600">{msg}</div>}
                <div className="mt-3 flex gap-2 justify-end">
                  <button onClick={() => printText(tpl.name, fill(tpl.body, vals))} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600"><Printer size={15} /> Print</button>
                  <button onClick={() => saveGen("draft")} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700">Save draft</button>
                  <button onClick={() => saveGen("signed")} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white">Save as signed</button>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-[10px] font-black uppercase text-slate-400">Preview</div>
                <div className="text-xs text-slate-400 mt-2">{COMPANY}</div>
                <div className="font-serif text-lg font-bold mt-1">{tpl.name}</div>
                <p className="font-serif text-sm leading-relaxed mt-3 text-slate-700">{fill(tpl.body, vals).split(/(\[\w+\])/).map((p, i) => (/^\[\w+\]$/.test(p) ? <mark key={i} className="bg-amber-100 text-amber-700 rounded px-0.5">{p}</mark> : p))}</p>
              </div>
            </div>
          ))}

          {tab === "templates" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              {data.templates.map((t) => (
                <div key={t.no} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between"><div className="font-black text-slate-800">{t.name}</div><Chip tone="indigo">v{t.version}</Chip></div>
                  <div className="text-[11px] text-slate-400 mb-2">{t.no} · {t.fields.length} fields · used in {data.contracts.filter((c) => c.template === t.no).length} contracts</div>
                  <div className="flex flex-wrap gap-1 mb-2">{t.fields.map((f) => <span key={f.key} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{f.label}</span>)}</div>
                  <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-4">{t.body}</p>
                  <div className="mt-2 flex gap-2"><button onClick={() => startGen(t)} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white">Use template</button><span className="text-[10px] text-slate-400 self-center">Template wording is edited by the sales admin</span></div>
                </div>
              ))}
            </div>
          )}

          {tab === "packages" && (
            <>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white">{[["services", "Services", Layers], ["packages", "Packages", Package]].map(([k, l, I]) => <button key={k} onClick={() => setSub(k)} className={`flex items-center gap-1 px-3 py-1.5 text-sm font-bold ${sub === k ? "bg-sky-500 text-white" : "text-slate-600"}`}><I size={14} /> {l}</button>)}</div>
                <span className="text-xs text-slate-500">What Yaikh sells: modules priced per month (services one-off). Plans bundle modules for a client.</span>
                <button onClick={() => setAdding(sub)} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-sky-500 text-white"><Plus size={15} /> {sub === "services" ? "Add service" : "Create package"}</button>
              </div>
              {sub === "services" ? (
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                  {data.products.map((p) => (
                    <div key={p.no} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-start justify-between gap-2"><div className="font-bold text-sm text-slate-800">{p.name}</div><span className="shrink-0 rounded-lg bg-sky-50 text-sky-700 text-xs font-black px-2 py-0.5">{p.price_pc ? money(p.price_pc) : "Quote"}</span></div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{p.no} · {p.category} · {p.unit}</div>{p.note && <div className="text-[11px] text-slate-500 mt-1">{p.note}</div>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                  {data.packages.map((p) => (
                    <div key={p.no} className="rounded-xl border border-slate-200 bg-white p-3 flex gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-black text-slate-800">{p.name} {p.client && <Chip tone="violet">{clientName(data, p.client)}</Chip>}</div>
                        <div className="text-[11px] text-slate-500">{p.note}</div>
                        <div className="text-[10px] font-black uppercase text-slate-400 mt-2">Included services</div>
                        <div className="flex flex-wrap gap-1 mt-1">{(p.items || []).map((id) => <span key={id} className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">{data.products.find((x) => x.no === id)?.name || id}</span>)}</div>
                      </div>
                      <div className="text-right shrink-0"><div className="text-[10px] font-black uppercase text-slate-400">Per month</div><div className="text-xl font-black text-slate-800">{money(p.price_pc)}</div></div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {view && (() => {
        const t = T[view.template];
        return (
          <Modal title={`${view.no} · ${t?.name}`} onClose={() => setView(null)} wide>
            <div className="text-xs text-slate-400">{COMPANY} · {clientName(data, view.client)} · {dLabel(view.date)} · <Chip s={view.status} /></div>
            <p className="font-serif text-sm leading-relaxed mt-3">{t ? fill(t.body, view.values) : ""}</p>
            <div className="mt-4 flex justify-end"><button onClick={() => printText(t?.name || view.no, t ? fill(t.body, view.values) : "")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-600"><Printer size={15} /> Print</button></div>
          </Modal>
        );
      })()}
      {adding === "services" && <FormModal title="Add service" onClose={() => setAdding(null)} initial={{ unit: "per month" }}
        fields={[{ k: "name", label: "Service", required: true, wide: true }, { k: "category", label: "Category", options: ["Module", "AI", "Service", "Custom"] }, { k: "price_pc", label: "Price $/month", type: "number", required: true }, { k: "unit", label: "Unit" }, { k: "note", label: "Note", wide: true }]}
        onSave={(v) => create("products", { ...v, price_pc: Number(v.price_pc) })} />}
      {adding === "packages" && <FormModal title="Create package" onClose={() => setAdding(null)}
        fields={[{ k: "name", label: "Package name", required: true, wide: true }, { k: "client", label: "For client (optional)", options: mains(data).map((c) => [c.code, c.name]) }, { k: "price_pc", label: "Plan $/month", type: "number", required: true }, { k: "note", label: "Note", wide: true }]}
        onSave={(v) => create("packages", { ...v, price_pc: Number(v.price_pc), items: [] })} />}
    </Shell>
  );
}
