/* i Accounting — the accounting side of the Billing module.
 *
 * Departments raise bills in Billing (Purchase Request, Bill Claim, Salary
 * Bill, Shipping Bill). i Accounting reads those same records through
 * /api/accounting/queue and moves each one through the same steps:
 *
 *   Verify Request → <the request> (approve it) → Cashier Payout / Bank Transfer → History
 *
 * Every step writes the record's status back, so Billing shows it too.
 * Topics are towers, left to right. Service Request, Tax & Accounting and
 * Accounting Voucher requests are raised here (no department module yet).
 * Shop Request is the receiving check: the accountant confirms that what a
 * purchase request bought was really delivered. Books & Tax Reports open the
 * report pages (accounting-books/BooksReports: TB, P&L, Balance Sheet, VAT,
 * ToS), each with an "Ask the assistant" button.
 */
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileSearch, NotepadText, BanknoteArrowUp, BanknoteArrowDown, History, ShoppingCart,
  ReceiptText, Truck, Wrench, Users, ChartColumn, Landmark, Store, ArrowRightLeft,
  PackageCheck, CalendarDays, BadgePercent, Factory, FileChartColumn, Wallet,
} from "lucide-react";
import AccountingQueue from "./AccountingQueue";

// Verify Request → the request itself (approve it) → pay → history.
const flow = (topic, request) => [
  { step: "verify", title: "Verify Request", Icon: FileSearch },
  { step: "approve", title: request, Icon: NotepadText },
  { step: "pay", title: "Cashier Payout / Bank Transfer", Icon: BanknoteArrowUp },
  { step: "history", title: "History", Icon: History },
].map((it) => ({ ...it, topic }));

const voucher = (kind, Icon) => ({ topic: "voucher", kind, step: "verify", title: kind, Icon });
const report = (title, Icon, tab) => ({ report: true, title, Icon, tab });

// Colours as literal classes so Tailwind keeps them in the build:
// pill/tile = tinted glass, icon = the tower colour.
const C = {
  amber: { tile: "bg-amber-400/10 border-amber-300/30 hover:bg-amber-400/20", icon: "text-amber-300" },
  orange: { tile: "bg-orange-400/10 border-orange-300/30 hover:bg-orange-400/20", icon: "text-orange-300" },
  emerald: { tile: "bg-emerald-400/10 border-emerald-300/30 hover:bg-emerald-400/20", icon: "text-emerald-300" },
  sky: { tile: "bg-sky-400/10 border-sky-300/30 hover:bg-sky-400/20", icon: "text-sky-300" },
  indigo: { tile: "bg-indigo-400/10 border-indigo-300/30 hover:bg-indigo-400/20", icon: "text-indigo-300" },
  violet: { tile: "bg-violet-400/10 border-violet-300/30 hover:bg-violet-400/20", icon: "text-violet-300" },
  rose: { tile: "bg-rose-400/10 border-rose-300/30 hover:bg-rose-400/20", icon: "text-rose-300" },
  teal: { tile: "bg-teal-400/10 border-teal-300/30 hover:bg-teal-400/20", icon: "text-teal-300" },
  slate: { tile: "bg-indigo-300/10 border-indigo-200/30 hover:bg-indigo-300/20", icon: "text-indigo-200" },
};

export const ACCOUNTING_TOWERS = [
  { title: "Purchase Request", request: "Purchase Request", Icon: ShoppingCart, c: C.amber, color: "bg-amber-500", items: flow("pr", "Purchase Request") },
  { title: "Money Claim", request: "Money Claim", Icon: ReceiptText, c: C.orange, color: "bg-orange-500", items: flow("claim", "Money Claim") },
  { title: "Shipping", request: "Shipping Bill", Icon: Truck, c: C.emerald, color: "bg-emerald-600", items: flow("shipping", "Shipping Bill") },
  { title: "Service Request", request: "Service Request", Icon: Wrench, c: C.sky, color: "bg-sky-600", items: flow("sr", "Service Request") },
  { title: "HR · Salary Bill", request: "Salary Bill", Icon: Users, c: C.indigo, color: "bg-indigo-600", items: flow("hr", "Salary Bill") },
  { title: "Tax & Accounting", request: "Tax Request", Icon: ChartColumn, c: C.violet, color: "bg-violet-600", items: flow("tax", "Tax Request") },
  {
    title: "Accounting Vouchers", request: "Voucher", Icon: Wallet, c: C.rose, color: "bg-rose-600",
    items: [
      voucher("Bank Payment Voucher", Landmark),
      voucher("Cash Payment Voucher", BanknoteArrowUp),
      voucher("Currency Exchange", ArrowRightLeft),
      voucher("Bank Income Voucher", Landmark),
      voucher("Cash Income Voucher", BanknoteArrowDown),
    ],
  },
  {
    title: "Shop Request", request: "Delivery", Icon: Store, c: C.teal, color: "bg-teal-600",
    items: [{ topic: "shop", step: "verify", title: "Delivery Check", Icon: PackageCheck }],
  },
  {
    title: "Books & Tax Reports", request: "Report", Icon: FileChartColumn, c: C.slate, color: "bg-indigo-500",
    items: [
      report("TB Monthly / Yearly", CalendarDays, "tb"),
      report("TOI", BadgePercent, "pl"),
      report("Factory Accounting", Factory, "bs"),
      report("Tax Reporting", FileChartColumn, "vat"),
      report("ToS Summary", Wallet, "tos"),
    ],
  },
];

function badgeFor(counts, it) {
  if (!counts) return 0;
  if (it.kind) {
    const c = counts[`voucher:${it.kind}`];
    return c ? c.verify + c.approve + c.pay : 0;
  }
  if (it.step === "history") return 0;
  return counts[it.topic]?.[it.step] || 0;
}

export default function AccountingSections({ onOpen, translate = (t) => t }) {
  const [counts, setCounts] = useState(null);
  const [open, setOpen] = useState(null);
  const navigate = useNavigate();

  const loadCounts = useCallback(() => {
    fetch("/api/accounting/queue?summary=1")
      .then((r) => r.json())
      .then((d) => d.ok && setCounts(d.counts))
      .catch(() => {});
  }, []);
  useEffect(loadCounts, [loadCounts]);

  return (
    <div className="w-full max-w-[99vw] overflow-x-auto px-2 max-md:px-3 pb-10">
      <div className="mx-auto flex w-max items-start gap-3 max-md:w-full max-md:flex-col max-md:items-stretch max-md:gap-4">
        {ACCOUNTING_TOWERS.map((tw) => (
          <section key={tw.title} className="flex w-[150px] flex-col items-stretch gap-2.5 max-md:grid max-md:w-full max-md:grid-cols-4 max-md:gap-2">
            <h3 className={`flex h-12 max-md:col-span-4 max-md:h-10 items-center gap-2 rounded-xl border px-3 text-left text-[13px] font-semibold leading-tight text-white shadow ${tw.c.tile}`}>
              <tw.Icon className={`h-4 w-4 shrink-0 ${tw.c.icon}`} aria-hidden="true" />
              <span>{translate(tw.title)}</span>
            </h3>
            {tw.items.map((it) => {
              const n = it.report ? 0 : badgeFor(counts, it);
              return (
                <button
                  key={it.title}
                  type="button"
                  onClick={() => (it.report ? (it.tab ? navigate(`/dashboard/accounting/books?tab=${it.tab}`) : onOpen && onOpen(it.title)) : setOpen({ ...it, tower: tw }))}
                  className={`relative flex min-h-[112px] max-md:min-h-[96px] flex-col items-center justify-center gap-2.5 max-md:gap-1.5 rounded-xl border px-2 max-md:px-1 py-3 max-md:py-2 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-lg ${tw.c.tile}`}
                >
                  {n > 0 && (
                    <span className="absolute right-1.5 top-1.5 min-w-[20px] rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-5 text-white">
                      {n}
                    </span>
                  )}
                  <it.Icon className={`h-9 w-9 max-md:h-7 max-md:w-7 ${tw.c.icon}`} strokeWidth={1.6} aria-hidden="true" />
                  <span className="text-center text-[13px] max-md:text-[12px] font-semibold leading-tight text-white">
                    {translate(it.title)}
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
      {open && (
        <AccountingQueue
          tile={open}
          onClose={() => setOpen(null)}
          onChanged={loadCounts}
        />
      )}
    </div>
  );
}
