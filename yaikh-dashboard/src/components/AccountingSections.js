/* i Accounting — the topics as towers, left to right.
 *
 * One tower per topic (Purchase Request, Money Claim, Shipping, Service
 * Request, HR, Tax & Accounting, Accountant Voucher, Shop), each a column
 * of tiles under a coloured pill, the same tower layout as YQMS and FC.
 * Every tile carries an icon that says what the step does (a magnifier
 * with a tick to verify, a stamp to approve, money for pay, a clock for
 * history), white on the tower's colour. A tile opens the Yai assistant
 * on that topic, as the old accountant cards did.
 */
import React from "react";
import {
  SearchCheck,
  Stamp,
  Banknote,
  CreditCard,
  Wallet,
  History,
  ShoppingBag,
  ReceiptText,
  Ship,
  Wrench,
  Users,
  Calculator,
  FileSpreadsheet,
  Store,
  Scale,
  Landmark,
  Factory,
  FileBarChart,
  ArrowRightLeft,
  BanknoteArrowUp,
  BanknoteArrowDown,
  HandCoins,
  PackagePlus,
  Truck,
  HardHat,
} from "lucide-react";

// Verify → Approve → Pay → History, the same four steps for each flow.
const flow = (short, PayIcon, long = short) => [
  { title: `Verify ${short}`, Icon: SearchCheck },
  { title: `Approve ${short}`, Icon: Stamp },
  { title: `Pay ${short}`, Icon: PayIcon },
  { title: `${long} History`, Icon: History },
];

// Colours as literal classes so Tailwind keeps them in the build.
export const ACCOUNTING_TOWERS = [
  { title: "Purchase Request", Icon: ShoppingBag, pill: "bg-amber-500", chip: "bg-amber-500", items: flow("PR", CreditCard) },
  { title: "Money Claim", Icon: ReceiptText, pill: "bg-orange-500", chip: "bg-orange-500", items: flow("Money Claim", Wallet) },
  { title: "Shipping", Icon: Ship, pill: "bg-emerald-600", chip: "bg-emerald-600", items: flow("Shipping", Truck) },
  { title: "Service Request", Icon: Wrench, pill: "bg-sky-600", chip: "bg-sky-600", items: flow("SR", HardHat) },
  { title: "HR", Icon: Users, pill: "bg-blue-600", chip: "bg-blue-600", items: flow("HR", Banknote) },
  {
    title: "Tax & Accounting", Icon: Calculator, pill: "bg-purple-600", chip: "bg-purple-600",
    items: [
      { title: "TB Monthly / Yearly", Icon: Scale },
      { title: "TOI", Icon: Landmark },
      { title: "Factory Accounting", Icon: Factory },
      { title: "Tax Reporting", Icon: FileBarChart },
    ],
  },
  {
    title: "Accountant Voucher", Icon: FileSpreadsheet, pill: "bg-rose-600", chip: "bg-rose-600",
    items: [
      { title: "Bank Payment Voucher", Icon: BanknoteArrowUp },
      { title: "Cash Payment Voucher", Icon: HandCoins },
      { title: "Currency Exchange", Icon: ArrowRightLeft },
      { title: "Bank Income Voucher", Icon: BanknoteArrowDown },
      { title: "Cash Income Voucher", Icon: Wallet },
    ],
  },
  {
    title: "Shop", Icon: Store, pill: "bg-teal-600", chip: "bg-teal-600",
    items: [{ title: "Shop Add Stock Review", Icon: PackagePlus }],
  },
];

export default function AccountingSections({ onOpen, translate = (t) => t }) {
  return (
    <div className="w-full max-w-[99vw] overflow-x-auto px-2 pb-10">
      <div className="mx-auto flex w-max items-start gap-3">
        {ACCOUNTING_TOWERS.map((tw) => (
          <section key={tw.title} className="flex w-[132px] flex-col items-stretch gap-2">
            <h3
              className={`flex h-10 items-center justify-center gap-1.5 rounded-full px-2 text-center text-[11px] font-bold uppercase tracking-tight text-white shadow ${tw.pill}`}
            >
              <tw.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-tight">{translate(tw.title)}</span>
            </h3>
            {tw.items.map((it) => (
              <button
                key={it.title}
                type="button"
                onClick={() => onOpen && onOpen(it.title)}
                className="flex h-[104px] flex-col items-center justify-center gap-2 rounded-xl bg-white px-2 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tw.chip}`}>
                  <it.Icon className="h-6 w-6 text-white" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="text-center text-[11px] font-semibold leading-tight text-slate-800">
                  {translate(it.title)}
                </span>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
