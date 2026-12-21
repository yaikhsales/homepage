import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUp, ArrowDown, Printer, Layers, X, FileText, Image as ImageIcon } from "lucide-react";

/* Documents Joiner (Purchase Request): pick the papers of one purchase, put them in order, Join → one
 * combined document to print or save as PDF. Everything happens in the browser — nothing is uploaded.
 * Demo pack = PR-2026-008 (thread cones), the same record the Purchase Request list, i Accounting and
 * voucher AV-2026-001 show. Fake demo data only. */
const CO = "TEST FACTORY CO., LTD.";
const QUOTES = [
  { supplier: "Saigon Thread Co. (demo)", amount: 1240, no: "Q-STC-2606-118" },
  { supplier: "Delta Thread Supply (demo)", amount: 1280, no: "DTS-Q-0611" },
  { supplier: "Premium Thread Co. (demo)", amount: 1340, no: "PTC/2026/447" },
];
const usd = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2 });

const Sheet = ({ title, sub, rows, foot, stamp }) => (
  <div className="w-full h-full bg-white text-slate-800 p-[6%] flex flex-col text-[1em]">
    <div className="flex justify-between items-start border-b-2 border-slate-800 pb-[3%] mb-[4%]">
      <div><div className="font-black text-[1.25em]">{title}</div><div className="text-slate-500">{sub}</div></div>
      <div className="text-right text-slate-500">{CO}<br />demo document</div>
    </div>
    <table className="w-full"><tbody>
      {rows.map(([k, v]) => <tr key={k} className="border-b border-slate-200"><td className="py-[1.5%] font-semibold w-[40%]">{k}</td><td className="py-[1.5%]">{v}</td></tr>)}
    </tbody></table>
    <div className="mt-auto flex justify-between items-end pt-[6%]">
      <div className="text-slate-500">{foot}</div>
      {stamp && <div className="border-2 border-red-600 text-red-600 font-black rotate-[-8deg] px-[3%] py-[1%] rounded">{stamp}</div>}
    </div>
  </div>
);

const ReceiptPhoto = () => (
  <div className="w-full h-full bg-[#d6cfc4] flex items-center justify-center p-[8%]">
    <div className="bg-[#fbfaf6] w-[70%] h-full shadow-lg rotate-[-3deg] p-[6%] font-mono text-[0.85em] text-slate-700 flex flex-col">
      <div className="text-center font-bold">SAIGON THREAD CO. (DEMO)</div>
      <div className="text-center text-[0.8em]">Phnom Penh showroom</div>
      <div className="border-t border-dashed border-slate-400 my-[5%]" />
      <div>Poly thread cone ×200</div><div className="text-right">1,240.00</div>
      <div className="border-t border-dashed border-slate-400 my-[5%]" />
      <div className="flex justify-between font-bold"><span>TOTAL USD</span><span>1,240.00</span></div>
      <div className="mt-auto text-center text-[0.8em]">PAID · BANK TRANSFER<br />REF AV-2026-001</div>
    </div>
  </div>
);

const DOCS = [
  { id: "pr", kind: "pdf", name: "PR-2026-008 Purchase Requisition.pdf", render: () => <Sheet title="Purchase Requisition" sub="PR-2026-008 · 11 Jun 2026" rows={[["Requested by", "Mr. Vannak · Production"], ["Item", "Polyester thread cones × 200"], ["Unit price", "$6.20"], ["Total", usd(1240)], ["Reason", "Thread restock for current Nordic Basics (demo) run"], ["Approvals", "Supervisor ✓ · Manager ✓ · Finance ✓"]]} foot="3-quotation rule: 3 quotes attached" stamp="APPROVED" /> },
  ...QUOTES.map((q, i) => ({ id: `q${i}`, kind: "pdf", name: `Quotation ${i + 1} — ${q.supplier}.pdf`, render: () => <Sheet title="Quotation" sub={`${q.no} · ${q.supplier}`} rows={[["To", CO], ["Item", "Polyester thread cones × 200"], ["Amount", usd(q.amount)], ["Delivery", "5 working days"], ["Valid until", "30 Jun 2026"]]} foot={i === 0 ? "Selected — lowest price" : "Not selected"} stamp={i === 0 ? "SELECTED" : null} /> })),
  { id: "po", kind: "pdf", name: "PO-2026-0412 Purchase Order.pdf", render: () => <Sheet title="Purchase Order" sub="PO-2026-0412 · ref PR-2026-008" rows={[["Supplier", "Saigon Thread Co. (demo)"], ["Item", "Polyester thread cones × 200"], ["Amount", usd(1240)], ["Deliver to", "Main warehouse, Line 2"]]} foot="Issued by Purchasing" /> },
  { id: "dn", kind: "pdf", name: "Delivery note DN-77810.pdf", render: () => <Sheet title="Delivery Note" sub="DN-77810 · ref PO-2026-0412" rows={[["Delivered", "200 cones · 18 Jun 2026"], ["Received by", "Warehouse — Ms. Sreyleak"], ["Condition", "OK, no damage"]]} foot="Goods received" stamp="RECEIVED" /> },
  { id: "inv", kind: "pdf", name: "Supplier invoice INV-STC-5521.pdf", render: () => <Sheet title="Tax Invoice" sub="INV-STC-5521 · Saigon Thread Co. (demo)" rows={[["Bill to", CO], ["Item", "Polyester thread cones × 200"], ["Amount", usd(1240)], ["Ref", "PO-2026-0412 · PR-2026-008"]]} foot="Payment: bank transfer" /> },
  { id: "rcpt", kind: "image", name: "Receipt photo IMG_2041.jpg", render: () => <ReceiptPhoto /> },
  { id: "av", kind: "pdf", name: "Bank payment voucher AV-2026-001.pdf", render: () => <Sheet title="Bank Payment Voucher" sub="AV-2026-001" rows={[["Pay to", "Saigon Thread Co. (demo)"], ["For", "Thread cones, PR-2026-008"], ["Amount", usd(1240)], ["Bank", "ABA (USD)"]]} foot="Prepared by Accountant" stamp="PAID" /> },
];

const Page = ({ doc, scale = 1 }) => (
  <div className="aspect-[1/1.414] w-full overflow-hidden rounded border border-slate-300 shadow-sm" style={{ fontSize: `${scale}em` }}>{doc.render()}</div>
);

export default function DocumentsJoiner({ onBack }) {
  const navigate = useNavigate();
  const [order, setOrder] = useState(DOCS.map((d) => d.id));
  const [picked, setPicked] = useState(() => new Set(DOCS.map((d) => d.id)));
  const [joined, setJoined] = useState(null);
  const byId = useMemo(() => Object.fromEntries(DOCS.map((d) => [d.id, d])), []);
  const move = (i, d) => setOrder((o) => { const n = [...o]; const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const toggle = (id) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const chosen = order.filter((id) => picked.has(id));

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6">
      <style>{"@media print{body *{visibility:hidden}#yai-joined,#yai-joined *{visibility:visible}#yai-joined{position:absolute;inset:0;background:#fff}#yai-joined .pg{break-after:page;margin:0;border:0}#yai-joined .no-print{display:none}}"}</style>
      <div className="max-w-none mx-auto">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button onClick={() => (onBack ? onBack() : navigate(-1))} className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100" aria-label="Back"><ArrowLeft size={18} /></button>
          <div className="flex-1 min-w-[200px]">
            <p className="text-sm font-bold text-slate-700">ភ្ជាប់ឯកសារ</p>
            <h1 className="text-xl font-black text-slate-900">Documents Joiner</h1>
            <p className="text-xs text-slate-500">Pick the papers, put them in order, Join → one document. Stays in this browser — nothing is uploaded.</p>
          </div>
          <button disabled={!chosen.length} onClick={() => setJoined(chosen)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-40 hover:bg-red-700"><Layers size={16} />Join {chosen.length} files</button>
        </div>
        <p className="text-xs font-semibold text-slate-500 mb-2">Demo pack · PR-2026-008 Polyester thread cones × 200 · $1,240.00</p>
        <ol className="space-y-2">
          {order.map((id, i) => {
            const d = byId[id];
            return (
              <li key={id} className={`flex items-center gap-3 bg-white rounded-xl ring-1 p-2 ${picked.has(id) ? "ring-slate-200" : "ring-slate-100 opacity-50"}`}>
                <input type="checkbox" checked={picked.has(id)} onChange={() => toggle(id)} className="w-5 h-5 accent-red-600" aria-label={`Include ${d.name}`} />
                <div className="w-14 shrink-0 text-[4px] pointer-events-none"><Page doc={d} /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{d.name}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">{d.kind === "image" ? <ImageIcon size={12} /> : <FileText size={12} />}{d.kind === "image" ? "Image" : "PDF"} · 1 page</p>
                </div>
                <button onClick={() => move(i, -1)} disabled={i === 0} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30" aria-label="Move up"><ArrowUp size={16} /></button>
                <button onClick={() => move(i, 1)} disabled={i === order.length - 1} className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30" aria-label="Move down"><ArrowDown size={16} /></button>
              </li>
            );
          })}
        </ol>
      </div>

      {joined && (
        <div className="fixed inset-0 z-[70] bg-black/60 overflow-y-auto" onClick={() => setJoined(null)}>
          <div id="yai-joined" className="max-w-2xl mx-auto my-6 bg-slate-100 rounded-xl p-4" onClick={(e) => e.stopPropagation()}>
            <div className="no-print flex items-center gap-2 mb-3 sticky top-0 bg-slate-100 py-2 z-10">
              <p className="flex-1 font-bold text-slate-800">PR-2026-008 pack · {joined.length} pages</p>
              <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"><Printer size={16} />Print / Save as PDF</button>
              <button onClick={() => setJoined(null)} className="p-2 rounded-lg hover:bg-slate-200" aria-label="Close"><X size={18} /></button>
            </div>
            {joined.map((id, i) => (
              <div key={id} className="pg mb-4">
                <div className="text-[12px]"><Page doc={byId[id]} /></div>
                <p className="no-print text-center text-xs text-slate-500 mt-1">Page {i + 1} of {joined.length} · {byId[id].name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
