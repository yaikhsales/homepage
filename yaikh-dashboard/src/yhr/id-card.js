/* YHR → ID Card Hub (TexLink gap item; keys aligned with mac.tl). Demo: TEST FACTORY CO LTD, fake people.
 * Tabs:
 *   Requests — queue by status: Requested → Printed (HR prints) → Issued (collected). Select many to print or hand over.
 *   People   — everyone active with their card status; pick people and "Request cards" (new / lost / damaged / update).
 * Card preview: TEST FACTORY logo, photo (initials until a photo is on file), name EN + KH, ID no, department,
 * title, since date, QR of the ID no. Print opens a print sheet (CR80 card size). API: /api/hr-idcards.
 * No in-page back arrow — the top bar has it.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { IdCard, Inbox, Users, Plus, Printer, Search, Sparkles, CheckCheck, XCircle } from "lucide-react";
import { COMPANY, json, fmt, initials, Chip, Kpi, Modal, askHrPa } from "./hr-ui";

const API = "/api/hr-idcards";
const STATUS = {
  requested: { en: "Requested", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  printed: { en: "Printed", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  issued: { en: "Issued", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { en: "Cancelled", cls: "bg-slate-50 text-slate-500 border-slate-200" },
};
const REASON_CLS = { new: "bg-indigo-50 text-indigo-700 border-indigo-200", lost: "bg-rose-50 text-rose-700 border-rose-200", damaged: "bg-orange-50 text-orange-700 border-orange-200", update: "bg-cyan-50 text-cyan-700 border-cyan-200" };
const DEPT_COLOR = { Sewing: "#4f46e5", Cutting: "#0891b2", Finishing: "#0d9488", Packing: "#0d9488", QC: "#7c3aed", Warehouse: "#b45309", Maintenance: "#475569", Merchandising: "#db2777", HR: "#059669", Accounting: "#2563eb", Management: "#111827" };

/** One card, inline styles so it prints the same in the print sheet. 54 × 86 mm (CR80, portrait). */
export function IdCardFace({ p }) {
  const band = DEPT_COLOR[p.dept] || "#4338ca";
  return (
    <div style={{ width: "54mm", height: "86mm", borderRadius: "3mm", overflow: "hidden", border: "1px solid #e2e8f0", background: "#fff", fontFamily: "'Khmer OS Battambang', Helvetica, Arial, sans-serif", display: "flex", flexDirection: "column", boxSizing: "border-box", breakInside: "avoid" }}>
      <div style={{ background: band, color: "#fff", padding: "2.2mm 3mm", display: "flex", alignItems: "center", gap: "2mm" }}>
        <div style={{ width: "7mm", height: "7mm", borderRadius: "1.5mm", background: "#fff", color: band, fontWeight: 900, fontSize: "3.2mm", display: "flex", alignItems: "center", justifyContent: "center" }}>TF</div>
        <div style={{ lineHeight: 1.05 }}><div style={{ fontWeight: 900, fontSize: "3.1mm", letterSpacing: "0.2mm" }}>TEST FACTORY</div><div style={{ fontSize: "1.9mm", opacity: 0.85 }}>CO., LTD · STAFF ID</div></div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: "3mm" }}>
        <div style={{ width: "20mm", height: "24mm", borderRadius: "2mm", background: "#eef2ff", border: `0.6mm solid ${band}`, color: band, fontWeight: 900, fontSize: "8mm", display: "flex", alignItems: "center", justifyContent: "center" }}>{initials(p.name_en)}</div>
      </div>
      <div style={{ textAlign: "center", padding: "1.6mm 2mm 0" }}>
        <div style={{ fontWeight: 900, fontSize: "3.4mm", color: "#0f172a", lineHeight: 1.1 }}>{String(p.name_en || "").toUpperCase()}</div>
        <div style={{ fontSize: "2.8mm", color: "#334155", lineHeight: 1.3 }}>{p.name_kh}</div>
        <div style={{ fontSize: "2.3mm", color: "#475569", marginTop: "0.6mm" }}>{p.title || "—"}</div>
        <div style={{ display: "inline-block", marginTop: "0.8mm", padding: "0.3mm 2mm", borderRadius: "1mm", background: band, color: "#fff", fontSize: "2.2mm", fontWeight: 700 }}>{p.dept}{p.line ? ` · ${p.line}` : ""}</div>
      </div>
      <div style={{ marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 3mm 2.6mm" }}>
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontSize: "1.8mm", color: "#94a3b8", textTransform: "uppercase" }}>ID No</div>
          <div style={{ fontFamily: "Menlo, monospace", fontWeight: 900, fontSize: "2.7mm", color: "#0f172a" }}>{p.employee_no || p.no}</div>
          <div style={{ fontSize: "1.8mm", color: "#94a3b8", textTransform: "uppercase", marginTop: "0.6mm" }}>Since</div>
          <div style={{ fontSize: "2.3mm", color: "#334155" }}>{fmt(p.hire_date)}</div>
        </div>
        <QRCodeSVG value={String(p.employee_no || p.no)} size={64} level="M" style={{ width: "14mm", height: "14mm" }} />
      </div>
    </div>
  );
}

export default function IdCardHub() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("req");
  const [status, setStatus] = useState("requested");
  const [sel, setSel] = useState(new Set());
  const [psel, setPsel] = useState(new Set());
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [cardOnly, setCardOnly] = useState("");
  const [preview, setPreview] = useState(null); // array of card rows
  const [ask, setAsk] = useState(null); // array of people to request for
  const [msg, setMsg] = useState("");

  const load = useCallback(() => { fetch(API).then((r) => r.json()).then((d) => (d.ok ? setData(d) : setErr(d.error || "Could not load."))).catch(() => setErr("Could not load.")); }, []);
  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => data?.items || [], [data]);
  const people = useMemo(() => data?.people || [], [data]);
  const reasonLabel = useMemo(() => Object.fromEntries((data?.reasons || []).map((r) => [r.key, r.en])), [data]);
  const depts = useMemo(() => [...new Set(people.map((p) => p.dept))].sort(), [people]);
  const n = (s) => items.filter((c) => c.status === s).length;
  const openBy = useMemo(() => new Map(items.filter((c) => c.status === "requested" || c.status === "printed").map((c) => [c.employee_no, c])), [items]);
  const match = (x) => !q || `${x.name_en} ${x.name_kh} ${x.employee_no || x.no} ${x.no}`.toLowerCase().includes(q.toLowerCase());
  const reqList = items.filter((c) => (status === "all" || c.status === status) && (!dept || c.dept === dept) && match(c));
  const pList = people.filter((p) => (!dept || p.dept === dept) && match(p) && (cardOnly === "" || (cardOnly === "none" ? !p.has_card : p.has_card)));
  const noCard = people.filter((p) => !p.has_card && !openBy.has(p.no)).length;

  const patch = async (action, nos) => {
    setMsg("");
    const r = await fetch(API, json("PATCH", { nos, action, by: "HR Officer" })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    if (!r.ok) { setMsg(r.error); return false; }
    setSel(new Set()); load(); return true;
  };
  const toggle = (set, setter, k) => { const s = new Set(set); s.has(k) ? s.delete(k) : s.add(k); setter(s); };
  const askPa = () => askHrPa(`ID cards at ${COMPANY}: ${n("requested")} requested, ${n("printed")} printed waiting to be collected, ${noCard} active staff without an issued card. Lost-card requests this year: ${items.filter((c) => c.reason === "lost").length}. What should HR do?`);

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 text-white flex items-center justify-center shadow-sm"><IdCard size={18} /></div>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase leading-tight">ID Card Hub</h2>
          <div className="text-xs text-slate-400">កាតសម្គាល់បុគ្គលិក · 工卡中心 · {COMPANY}</div>
        </div>
      </div>
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["req", `Requests (${n("requested") + n("printed")})`, Inbox], ["people", `People (${people.length})`, Users]].map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{l}</button>
        ))}
        <div className="relative ml-2"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / EMP / IDC" className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm w-52" /></div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setAsk([])} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> Request card</button>
          <button onClick={askPa} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3 space-y-3">
        {err && <div className="text-sm text-rose-600">{err}</div>}
        {!data && !err && <div className="text-sm text-slate-400">Loading…</div>}
        {data && (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <Kpi label="Requested" km="ស្នើសុំ" value={n("requested")} tone="text-amber-600" onClick={() => { setTab("req"); setStatus("requested"); }} />
            <Kpi label="Printed · to collect" km="បានបោះពុម្ព" value={n("printed")} tone="text-blue-600" onClick={() => { setTab("req"); setStatus("printed"); }} />
            <Kpi label="Issued" km="បានប្រគល់" value={n("issued")} tone="text-emerald-600" sub={`${items.filter((c) => c.status === "issued" && c.reason !== "new").length} replacements`} onClick={() => { setTab("req"); setStatus("issued"); }} />
            <Kpi label="Active staff without a card" value={noCard} tone={noCard ? "text-rose-600" : "text-slate-800"} sub="no issued card, no open request" onClick={() => { setTab("people"); setCardOnly("none"); }} />
          </div>
        )}
        {msg && <div className="text-sm font-semibold text-rose-600">{msg}</div>}

        {data && tab === "req" && (
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center gap-2 p-2 border-b border-slate-100">
              {[["requested", "Requested"], ["printed", "Printed"], ["issued", "Issued"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, l]) => (
                <button key={k} onClick={() => { setStatus(k); setSel(new Set()); }} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${status === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}{k !== "all" ? ` (${n(k)})` : ""}</button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-slate-400">{sel.size} selected</span>
                <button disabled={!sel.size} onClick={() => setPreview(items.filter((c) => sel.has(c.no)))} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white disabled:opacity-40"><Printer size={13} /> Preview & print</button>
                <button disabled={!sel.size || ![...sel].every((k) => items.find((c) => c.no === k)?.status === "printed")} onClick={() => patch("issue", [...sel])} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white disabled:opacity-40"><CheckCheck size={13} /> Mark collected</button>
                <button disabled={!sel.size} onClick={() => patch("cancel", [...sel])} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 disabled:opacity-40"><XCircle size={13} /> Cancel</button>
              </div>
            </div>
            <table className="w-full text-xs">
              <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50">
                <th className="px-3 py-2 w-8"><input type="checkbox" checked={!!reqList.length && reqList.every((c) => sel.has(c.no))} onChange={(e) => setSel(e.target.checked ? new Set(reqList.filter((c) => c.status !== "issued" && c.status !== "cancelled").map((c) => c.no)) : new Set())} /></th>
                <th>Request</th><th>Person</th><th>Department</th><th>Reason</th><th>Requested</th><th>Printed</th><th>Issued</th><th>Status</th><th /></tr></thead>
              <tbody>
                {reqList.map((c) => (
                  <tr key={c.no} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-1.5">{c.status !== "issued" && c.status !== "cancelled" && <input type="checkbox" checked={sel.has(c.no)} onChange={() => toggle(sel, setSel, c.no)} />}</td>
                    <td className="font-mono font-bold text-indigo-700">{c.no}</td>
                    <td><div className="font-semibold text-slate-800">{c.name_en}</div><div className="text-[10px] text-slate-400">{c.employee_no} · {c.title}</div></td>
                    <td>{c.dept}{c.line ? ` · ${c.line}` : ""}</td>
                    <td><Chip cls={REASON_CLS[c.reason]} title={c.note}>{reasonLabel[c.reason] || c.reason}</Chip></td>
                    <td>{fmt(String(c.requested?.at || "").slice(0, 10))}</td>
                    <td>{c.printed ? fmt(String(c.printed.at).slice(0, 10)) : "—"}{c.copies > 1 ? ` (×${c.copies})` : ""}</td>
                    <td>{c.issued ? fmt(String(c.issued.at).slice(0, 10)) : "—"}</td>
                    <td><Chip cls={STATUS[c.status]?.cls}>{STATUS[c.status]?.en}</Chip></td>
                    <td className="text-right pr-3"><button onClick={() => setPreview([c])} className="text-indigo-600 font-bold hover:underline">Card</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!reqList.length && <div className="text-xs text-slate-400 p-3">Nothing here.</div>}
          </div>
        )}

        {data && tab === "people" && (
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center gap-2 p-2 border-b border-slate-100">
              {[["", "All"], ["none", "Without card"], ["has", "With card"]].map(([k, l]) => (
                <button key={k} onClick={() => setCardOnly(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${cardOnly === k ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-slate-400">{psel.size} selected · {pList.length} shown</span>
                <button disabled={!psel.size} onClick={() => setAsk(people.filter((p) => psel.has(p.no)))} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white disabled:opacity-40"><Plus size={13} /> Request cards</button>
              </div>
            </div>
            <table className="w-full text-xs">
              <thead><tr className="text-left text-[10px] font-black uppercase text-slate-400 bg-slate-50">
                <th className="px-3 py-2 w-8"><input type="checkbox" checked={!!pList.length && pList.every((p) => psel.has(p.no))} onChange={(e) => setPsel(e.target.checked ? new Set(pList.filter((p) => !openBy.has(p.no)).map((p) => p.no)) : new Set())} /></th>
                <th>Person</th><th>ID no</th><th>Department</th><th>Title</th><th>Since</th><th>Card</th><th /></tr></thead>
              <tbody>
                {pList.map((p) => {
                  const o = openBy.get(p.no);
                  return (
                    <tr key={p.no} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-3 py-1.5">{!o && <input type="checkbox" checked={psel.has(p.no)} onChange={() => toggle(psel, setPsel, p.no)} />}</td>
                      <td><div className="font-semibold text-slate-800">{p.name_en}</div><div className="text-[10px] text-slate-400">{p.name_kh}</div></td>
                      <td className="font-mono">{p.no}</td>
                      <td>{p.dept}{p.line ? ` · ${p.line}` : ""}</td>
                      <td>{p.title}</td>
                      <td>{fmt(p.hire_date)}</td>
                      <td>{o ? <Chip cls={STATUS[o.status].cls}>{o.no} · {STATUS[o.status].en}</Chip> : p.has_card ? <Chip cls={STATUS.issued.cls}>Issued</Chip> : <Chip cls="bg-rose-50 text-rose-700 border-rose-200">No card</Chip>}</td>
                      <td className="text-right pr-3"><button onClick={() => setPreview([{ ...p, employee_no: p.no }])} className="text-indigo-600 font-bold hover:underline">Preview</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {preview && <PrintSheet cards={preview} onClose={() => setPreview(null)} onPrinted={(nos) => nos.length && patch("print", nos)} />}
      {ask && <RequestForm init={ask} people={people} openBy={openBy} reasons={data?.reasons || []} onClose={() => setAsk(null)} onSaved={() => { setAsk(null); setPsel(new Set()); setTab("req"); setStatus("requested"); load(); }} />}
    </div>
  );
}

function PrintSheet({ cards, onClose, onPrinted }) {
  const ref = useRef(null);
  const printable = cards.filter((c) => c.no && /^IDC-/.test(c.no) && (c.status === "requested" || c.status === "printed"));
  const print = () => {
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>ID cards — ${COMPANY}</title><style>@font-face{font-family:"Khmer OS Battambang";src:url("${window.location.origin}${process.env.PUBLIC_URL || ""}/fonts/khmer-os-battambang.woff") format("woff");unicode-range:U+1780-17FF,U+200B-200D}@page{size:A4;margin:10mm}body{margin:0;font-family:Helvetica,Arial,sans-serif}.sheet{display:flex;flex-wrap:wrap;gap:6mm}</style></head><body><div class="sheet">${ref.current.innerHTML}</div><script>window.onload=function(){document.fonts.ready.then(function(){window.print();});}</script></body></html>`);
    w.document.close();
    onPrinted(printable.map((c) => c.no));
  };
  return (
    <Modal wide title={`Card preview · ${cards.length} card(s)`} sub="CR80 size, 54 × 86 mm · QR = ID no" onClose={onClose}
      footer={<><span className="mr-auto text-xs text-slate-500">{printable.length ? `${printable.length} request(s) will be marked Printed.` : "Preview only — request a card to print it for real."}</span><button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Close</button><button onClick={print} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-bold"><Printer size={14} /> Print</button></>}>
      <div className="p-4 bg-slate-100">
        <div ref={ref} style={{ display: "flex", flexWrap: "wrap", gap: "6mm", justifyContent: "center" }}>
          {cards.map((c) => <IdCardFace key={c.no + (c.employee_no || "")} p={c} />)}
        </div>
      </div>
    </Modal>
  );
}

function RequestForm({ init, people, openBy, reasons, onClose, onSaved }) {
  const [picked, setPicked] = useState(init.map((p) => p.no));
  const [reason, setReason] = useState(init.length > 1 ? "new" : "");
  const [note, setNote] = useState("");
  const [find, setFind] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = people.filter((p) => !openBy.has(p.no) && (!find || `${p.name_en} ${p.no} ${p.dept}`.toLowerCase().includes(find.toLowerCase()))).slice(0, 50);
  const save = async () => {
    if (!picked.length) { setMsg("Pick the person."); return; }
    if (!reason) { setMsg("Pick the reason."); return; }
    setBusy(true);
    const r = await fetch(API, json("POST", { employee_nos: picked, reason, note, by: "HR Officer" })).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error." }));
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    onSaved();
  };
  return (
    <Modal title="Request ID card" sub="HR prints it, then the person collects it" onClose={onClose}
      footer={<>{msg && <span className="mr-auto text-xs font-semibold text-rose-600">{msg}</span>}<button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Cancel</button><button disabled={busy} onClick={save} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">Request {picked.length > 1 ? `${picked.length} cards` : "card"}</button></>}>
      <div className="p-4 space-y-3">
        {init.length ? (
          <div className="text-sm text-slate-700"><b>{picked.length}</b> person(s): {people.filter((p) => picked.includes(p.no)).slice(0, 6).map((p) => p.name_en).join(", ")}{picked.length > 6 ? " …" : ""}</div>
        ) : (
          <div>
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name / EMP / department" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm mb-1" />
            <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-100">
              {shown.map((p) => <button key={p.no} onClick={() => setPicked([p.no])} className={`w-full text-left px-2.5 py-1 text-xs ${picked[0] === p.no ? "bg-indigo-600 text-white" : "hover:bg-slate-50"}`}>{p.name_en} · {p.no} · {p.dept}{p.has_card ? " · has card" : ""}</button>)}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {reasons.map((r) => (
            <button key={r.key} onClick={() => setReason(r.key)} className={`text-left rounded-lg border px-3 py-2 ${reason === r.key ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}><div className="text-sm font-bold text-slate-800">{r.en}</div><div className="text-[11px] text-slate-400">{r.km} · {r.zh}</div></button>
          ))}
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (e.g. lost on the bus, name spelling fix)" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
      </div>
    </Modal>
  );
}
