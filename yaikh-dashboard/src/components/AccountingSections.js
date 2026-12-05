/* i Accounting — the accounting side of the Billing module.
 *
 * Departments raise bills in Billing (Purchase Request, Bill Claim, Salary
 * Bill, Shipping Bill). i Accounting reads those same records through
 * /api/accounting/queue and moves each one through the same steps:
 *
 *   Verify Request → Approve <the request> → Cashier Payout / Bank Transfer → History
 *
 * Every step writes the record's status back, so Billing shows it too.
 * Topics are towers, left to right. Service Request, Tax & Accounting and
 * Accountant Voucher requests are raised here (no department module yet).
 * Shop Request is the receiving check: the accountant confirms that what a
 * purchase request bought was really delivered.
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  SearchCheck, Stamp, HandCoins, History, ShoppingBag, ReceiptText, Ship,
  Wrench, Users, Calculator, FileSpreadsheet, Store, ArrowRightLeft,
  BanknoteArrowUp, BanknoteArrowDown, Wallet, PackageCheck, ClipboardList,
} from "lucide-react";
import AccountingQueue from "./AccountingQueue";

const flow = (topic, request) => [
  { step: "verify", title: "Verify Request", Icon: SearchCheck },
  { step: "approve", title: `Approve ${request}`, Icon: Stamp },
  { step: "pay", title: "Cashier Payout / Bank Transfer", Icon: HandCoins },
  { step: "history", title: "History", Icon: History },
].map((it) => ({ ...it, topic }));

const voucher = (kind, Icon) => ({ topic: "voucher", kind, step: "verify", title: kind, Icon });

// Colours as literal classes so Tailwind keeps them in the build.
export const ACCOUNTING_TOWERS = [
  { title: "Purchase Request", request: "Purchase Request", Icon: ShoppingBag, color: "bg-amber-500", items: flow("pr", "Purchase Request") },
  { title: "Money Claim", request: "Money Claim", Icon: ReceiptText, color: "bg-orange-500", items: flow("claim", "Money Claim") },
  { title: "Shipping", request: "Shipping Bill", Icon: Ship, color: "bg-emerald-600", items: flow("shipping", "Shipping Bill") },
  { title: "Service Request", request: "Service Request", Icon: Wrench, color: "bg-sky-600", items: flow("sr", "Service Request") },
  { title: "HR", request: "Salary Bill", Icon: Users, color: "bg-blue-600", items: flow("hr", "Salary Bill") },
  { title: "Tax & Accounting", request: "Tax Request", Icon: Calculator, color: "bg-purple-600", items: flow("tax", "Tax Request") },
  {
    title: "Accountant Voucher", request: "Voucher", Icon: FileSpreadsheet, color: "bg-rose-600",
    items: [
      voucher("Bank Payment Voucher", BanknoteArrowUp),
      voucher("Cash Payment Voucher", HandCoins),
      voucher("Currency Exchange", ArrowRightLeft),
      voucher("Bank Income Voucher", BanknoteArrowDown),
      voucher("Cash Income Voucher", Wallet),
    ],
  },
  {
    title: "Shop Request", request: "Delivery", Icon: Store, color: "bg-teal-600",
    items: [
      { topic: "shop", step: "verify", title: "Check Delivery", Icon: PackageCheck },
      { topic: "shop", step: "history", title: "Delivery History", Icon: ClipboardList },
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

export default function AccountingSections({ translate = (t) => t }) {
  const [counts, setCounts] = useState(null);
  const [open, setOpen] = useState(null);

  const loadCounts = useCallback(() => {
    fetch("/api/accounting/queue?summary=1")
      .then((r) => r.json())
      .then((d) => d.ok && setCounts(d.counts))
      .catch(() => {});
  }, []);
  useEffect(loadCounts, [loadCounts]);

  return (
    <div className="w-full max-w-[99vw] overflow-x-auto px-2 pb-10">
      <div className="mx-auto flex w-max items-start gap-3">
        {ACCOUNTING_TOWERS.map((tw) => (
          <section key={tw.title} className="flex w-[132px] flex-col items-stretch gap-2">
            <h3
              className={`flex h-10 items-center justify-center gap-1.5 rounded-full px-2 text-center text-[11px] font-bold uppercase tracking-tight text-white shadow ${tw.color}`}
            >
              <tw.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-tight">{translate(tw.title)}</span>
            </h3>
            {tw.items.map((it) => {
              const n = badgeFor(counts, it);
              return (
                <button
                  key={it.title}
                  type="button"
                  onClick={() => setOpen({ ...it, tower: tw })}
                  className="relative flex h-[104px] flex-col items-center justify-center gap-2 rounded-xl bg-white px-2 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {n > 0 && (
                    <span className="absolute right-1.5 top-1.5 min-w-[20px] rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-5 text-white">
                      {n}
                    </span>
                  )}
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tw.color}`}>
                    <it.Icon className="h-6 w-6 text-white" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="text-center text-[11px] font-semibold leading-tight text-slate-800">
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
