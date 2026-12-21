import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Printer, MessageCircle, CheckCircle2, XCircle } from "lucide-react";
import { PERIOD, COMPANY, PAYROLL, PAYROLL_TOTAL, VAT, TURNOVER, TOI_PREPAY, PL, BS, TB, TIES } from "./books-data";

/* Books & Tax Reports (i Accounting · last tower). Fake demo data for TEST FACTORY, November 2026 —
 * every total ties to the Accounting / Payroll demo records (see books-data.js). */
const TABS = [
  { key: "tb", km: "តារាងតុល្យភាពសាកល្បង", en: "Trial Balance" },
  { key: "pl", km: "របាយការណ៍ចំណេញខាត", en: "Profit & Loss" },
  { key: "bs", km: "តារាងតុល្យការ", en: "Balance Sheet" },
  { key: "vat", km: "សង្ខេបអាករលើតម្លៃបន្ថែម", en: "VAT summary" },
  { key: "tos", km: "សង្ខេបពន្ធលើប្រាក់បៀវត្ស", en: "ToS summary" },
];

const usd = (n) => (n < 0 ? "(" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (n < 0 ? ")" : "");
const Ref = ({ r }) => (r ? <span className="ml-2 text-[11px] text-slate-400">{r}</span> : null);

function Table({ head, children, foot }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="bg-slate-100 text-slate-600 text-xs uppercase">{head.map((h, i) => <th key={h} className={`px-3 py-2 ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
        {foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  );
}
const Row = ({ cells, bold, indent }) => (
  <tr className={`border-b border-slate-100 ${bold ? "font-bold bg-slate-50" : ""}`}>
    {cells.map((c, i) => <td key={i} className={`px-3 py-2 ${i ? "text-right tabular-nums" : ""} ${!i && indent ? "pl-7" : ""}`}>{c}</td>)}
  </tr>
);

function TrialBalance() {
  return (
    <Table head={["Account", "Debit", "Credit"]}
      foot={<Row bold cells={["Total", usd(TB.dr), usd(TB.cr)]} />}>
      {TB.rows.map((a) => <Row key={a.code} cells={[<span><span className="text-slate-400 mr-2">{a.code}</span>{a.name}<Ref r={a.ref} /></span>, a.dr ? usd(a.dr) : "", a.cr ? usd(a.cr) : ""]} />)}
    </Table>
  );
}

function ProfitLoss() {
  const L = (a) => <Row key={a.code} indent cells={[<span>{a.name}<Ref r={a.ref} /></span>, usd(a.amount)]} />;
  return (
    <Table head={["", PERIOD.label]}>
      <Row bold cells={["Revenue", ""]} />{PL.revenue.map(L)}<Row bold cells={["Total revenue", usd(PL.totalRevenue)]} />
      <Row bold cells={["Cost of sales", ""]} />{PL.cos.map(L)}<Row bold cells={["Total cost of sales", usd(PL.totalCos)]} />
      <Row bold cells={["Gross profit", usd(PL.gross)]} />
      <Row bold cells={["Operating expenses", ""]} />{PL.opex.map(L)}<Row bold cells={["Total operating expenses", usd(PL.totalOpex)]} />
      <Row bold cells={["Operating profit", usd(PL.operating)]} />
      {PL.other.map(L)}
      <Row bold cells={["Profit before Tax on Income", usd(PL.profit)]} />
      <Row indent cells={[<span>ToI 1% prepayment for the month (credited against annual ToI — on the balance sheet, not an expense)<Ref r="TX-2026-003" /></span>, usd(TOI_PREPAY)]} />
    </Table>
  );
}

function BalanceSheet() {
  const L = (a, neg) => <Row key={a.code} indent cells={[<span>{a.name}<Ref r={a.ref} /></span>, usd(neg ? -a.amount : a.amount)]} />;
  return (
    <Table head={["", `As at ${PERIOD.end}`]}>
      <Row bold cells={["Assets", ""]} />{BS.assets.map((a) => L(a))}{BS.contra.map((a) => L(a, true))}
      <Row bold cells={["Total assets", usd(BS.totalAssets)]} />
      <Row bold cells={["Liabilities", ""]} />{BS.liabilities.map((a) => L(a))}
      <Row bold cells={["Total liabilities", usd(BS.totalLiabilities)]} />
      <Row bold cells={["Equity", ""]} />
      <Row indent cells={["Share capital", usd(BS.capital)]} />
      <Row indent cells={["Retained earnings brought forward", usd(BS.retainedBF)]} />
      <Row indent cells={["Profit for November", usd(PL.profit)]} />
      <Row bold cells={["Total equity", usd(BS.totalEquity)]} />
      <Row bold cells={["Total liabilities + equity", usd(BS.totalLiabilities + BS.totalEquity)]} />
    </Table>
  );
}

function VatSummary() {
  return (
    <Table head={["", "Taxable value", "Rate", "VAT"]}>
      <Row bold cells={["Output VAT (sales)", "", "", ""]} />
      {VAT.sales.map((s) => <Row key={s.what} indent cells={[s.what, usd(s.base), `${s.rate * 100}%`, usd(s.base * s.rate)]} />)}
      <Row bold cells={["Total output VAT", usd(TURNOVER), "", usd(VAT.output)]} />
      <Row bold cells={["Input VAT (purchases)", "", "", ""]} />
      {VAT.purchases.map((s) => <Row key={s.what} indent cells={[s.what, usd(s.base), `${s.rate * 100}%`, usd(s.base * s.rate)]} />)}
      <Row bold cells={["Total input VAT", "", "", usd(VAT.input)]} />
      <Row bold cells={[<span>VAT payable for {PERIOD.label}<Ref r={VAT.ref} /></span>, "", "", usd(VAT.payable)]} />
    </Table>
  );
}

function TosSummary() {
  return (
    <Table head={["Payroll bill", "People", "Gross", "NSSF (employee)", "ToS", "Net paid"]}
      foot={<Row bold cells={[<span>Total November<Ref r="ToS → TX-2026-002" /></span>, "", usd(PAYROLL_TOTAL.gross), usd(PAYROLL_TOTAL.nssf), usd(PAYROLL_TOTAL.tos), usd(PAYROLL_TOTAL.net)]} />}>
      {PAYROLL.map((p) => <Row key={p.no} cells={[<span><b>{p.no}</b> · {p.what}<span className="block text-[11px] text-slate-400">{p.paid}</span></span>, p.people, usd(p.gross), usd(p.nssf), usd(p.tos), usd(p.net)]} />)}
    </Table>
  );
}

const VIEW = { tb: TrialBalance, pl: ProfitLoss, bs: BalanceSheet, vat: VatSummary, tos: TosSummary };

export default function BooksReports({ onBack }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = VIEW[params.get("tab")] ? params.get("tab") : "tb";
  const View = VIEW[tab];
  const t = TABS.find((x) => x.key === tab);
  const ask = () => window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "accounting-bot" } }));
  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6">
      <div className="max-w-none mx-auto">
        <div className="flex flex-wrap items-center gap-2 mb-4 print:hidden">
          <button onClick={() => (onBack ? onBack() : navigate(-1))} className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100" aria-label="Back"><ArrowLeft size={18} /></button>
          <div className="flex-1 min-w-[200px]">
            <p className="text-xs text-slate-500">i Accounting · Books & Tax Reports</p>
            <p className="text-sm font-bold text-slate-700">សៀវភៅគណនេយ្យ និងរបាយការណ៍ពន្ធ</p>
          </div>
          <button onClick={ask} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"><MessageCircle size={16} />Ask the assistant</button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold hover:bg-slate-100"><Printer size={16} />Print / PDF</button>
        </div>
        <div className="flex gap-1 overflow-x-auto mb-4 print:hidden">
          {TABS.map((x) => (
            <button key={x.key} onClick={() => setParams({ tab: x.key }, { replace: true })}
              className={`shrink-0 px-3 py-2 rounded-lg text-left leading-tight ${x.key === tab ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
              <span className="block text-[11px] opacity-80">{x.km}</span><span className="block text-sm font-semibold">{x.en}</span>
            </button>
          ))}
        </div>
        <div className="bg-white rounded-xl shadow-sm ring-1 ring-slate-200 p-4 sm:p-6">
          <div className="mb-4">
            <p className="text-xs font-bold text-slate-500">{COMPANY} · demo data</p>
            <h1 className="text-lg font-black text-slate-900">{t.km}</h1>
            <h2 className="text-base font-bold text-slate-700">{t.en} — {tab === "bs" ? `as at ${PERIOD.end}` : PERIOD.label}</h2>
          </div>
          <View />
        </div>
        <div className="mt-4 bg-white rounded-xl ring-1 ring-slate-200 p-4 text-sm">
          <p className="font-bold text-slate-700 mb-2">ផ្ទៀងផ្ទាត់ · Ties to the Accounting and Payroll records</p>
          <ul className="grid sm:grid-cols-2 gap-1">
            {TIES.map((x) => (
              <li key={x.what} className="flex items-start gap-1.5">
                {x.ok ? <CheckCircle2 size={16} className="text-green-600 shrink-0 mt-0.5" /> : <XCircle size={16} className="text-red-600 shrink-0 mt-0.5" />}
                <span>{x.what}: <b>{usd(x.value)}</b></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
