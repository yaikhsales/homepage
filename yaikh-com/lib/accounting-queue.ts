/* i Accounting queue — one accounting flow over every department's bills.
 *
 * The Billing module is where departments raise bills: Purchase Request,
 * Bill Claim (money claim), Salary Bill (HR) and Shipping Bill each write to
 * their own collection with their own status words. i Accounting does not
 * keep a copy; it reads those same records and moves them through the
 * accounting steps, which are the same for every topic:
 *
 *   1. Verify Request          — the accountant checks the request
 *   2. Approve <the request>   — e.g. Approve Purchase Request
 *   3. Cashier Payout / Bank Transfer
 *   4. History                 — paid or rejected
 *
 * Each step writes the record's own status too, so the Billing pages show
 * where it stands. Topics with no department module yet (Service Request,
 * Tax & Accounting request, Accountant Vouchers) live in
 * `accounting_requests`, raised from i Accounting itself.
 *
 * Shop Request is not a payment flow: it is the receiving side of the
 * purchase requests, where the accountant double-checks that what was
 * bought was really delivered before or after it is paid.
 */

import type { Document } from "mongodb";

export type Step = "verify" | "approve" | "pay" | "history";
export type Action = "verify" | "approve" | "pay" | "reject" | "delivered";
export const STEPS: Step[] = ["verify", "approve", "pay", "history"];

export type Topic = {
  key: string;
  collection: string;
  /** Filter selecting this topic's records in a shared collection. */
  filter?: Document;
  /** Native status → accounting step, when the record has no `acct.stage`. */
  stageOf: (status: string) => Step;
  /** Native status to write after each action. */
  statusAfter: Record<"verify" | "approve" | "pay" | "reject", string>;
  amountField: string;
  noField: string;
};

const billWords = (paid: string) => ({
  verify: "Accounting Verified",
  approve: "Finance Approved",
  pay: paid,
  reject: "Rejected",
});

function billStage(paid: string) {
  return (s: string): Step => {
    if (s === paid || s === "Rejected") return "history";
    if (s === "Finance Approved") return "pay";
    if (s === "Accounting Verified") return "approve";
    return "verify";
  };
}

const requestStage = (s: string): Step => {
  if (s === "paid" || s === "rejected") return "history";
  if (s === "approved") return "pay";
  if (s === "verified") return "approve";
  return "verify";
};
const requestWords = { verify: "verified", approve: "approved", pay: "paid", reject: "rejected" };

export const TOPICS: Record<string, Topic> = {
  pr: {
    key: "pr",
    collection: "purchase_requests",
    stageOf: (s) => {
      if (s === "paid" || s === "rejected") return "history";
      if (s === "finance_approved") return "pay";
      if (s === "accounting_verified") return "approve";
      return "verify";
    },
    statusAfter: { verify: "accounting_verified", approve: "finance_approved", pay: "paid", reject: "rejected" },
    amountField: "totalAmount",
    noField: "prNo",
  },
  claim: {
    key: "claim", collection: "bill_claims", stageOf: billStage("Reimbursed"),
    statusAfter: billWords("Reimbursed"), amountField: "amount", noField: "no",
  },
  shipping: {
    key: "shipping", collection: "shipping_bills", stageOf: billStage("Reimbursed"),
    statusAfter: billWords("Reimbursed"), amountField: "amount", noField: "no",
  },
  hr: {
    key: "hr", collection: "salary_bills", stageOf: billStage("Paid"),
    statusAfter: billWords("Paid"), amountField: "net", noField: "no",
  },
  sr: {
    key: "sr", collection: "accounting_requests", filter: { topic: "sr" },
    stageOf: requestStage, statusAfter: requestWords, amountField: "amount", noField: "no",
  },
  tax: {
    key: "tax", collection: "accounting_requests", filter: { topic: "tax" },
    stageOf: requestStage, statusAfter: requestWords, amountField: "amount", noField: "no",
  },
  voucher: {
    key: "voucher", collection: "accounting_requests", filter: { topic: "voucher" },
    stageOf: requestStage, statusAfter: requestWords, amountField: "amount", noField: "no",
  },
};

/** Prefixes for records raised inside i Accounting. */
export const REQUEST_PREFIX: Record<string, string> = { sr: "SR", tax: "TX", voucher: "AV" };

export const VOUCHER_KINDS = [
  "Bank Payment Voucher",
  "Cash Payment Voucher",
  "Currency Exchange",
  "Bank Income Voucher",
  "Cash Income Voucher",
];
export const TAX_KINDS = ["TB Monthly / Yearly", "TOI", "Factory Accounting", "Tax Reporting"];

export function stageOf(topic: Topic, doc: Document): Step {
  const s = doc?.acct?.stage;
  if (s === "verify" || s === "approve" || s === "pay" || s === "history") return s;
  return topic.stageOf(String(doc?.status ?? ""));
}

/** One line per record, the same shape for every topic. */
export function rowOf(topic: Topic, doc: Document) {
  const who =
    typeof doc.requester === "object" && doc.requester
      ? doc.requester.name
      : doc.claimant || doc.vendor || doc.requester || doc.cycle || "";
  const dept = (typeof doc.requester === "object" && doc.requester?.dept) || doc.dept || "";
  const title =
    doc.description ||
    doc.subject ||
    (Array.isArray(doc.items) ? doc.items.map((i: Document) => `${i.qty ?? ""}× ${i.name ?? ""}`).join(", ") : "") ||
    doc.note ||
    "";
  const items = Array.isArray(doc.items)
    ? doc.items.map((i: Document) => ({ name: String(i.name ?? ""), qty: Number(i.qty) || 0, unitPrice: Number(i.unitPrice) || 0 }))
    : undefined;
  return {
    id: String(doc._id),
    topic: topic.key,
    no: String(doc[topic.noField] ?? ""),
    kind: doc.kind || doc.category || "",
    who: String(who),
    dept: String(dept),
    title: String(title),
    amount: Number(doc[topic.amountField]) || 0,
    currency: doc.currency || "USD",
    date: doc.date || "",
    status: doc.status || "",
    stage: stageOf(topic, doc),
    items,
    acct: doc.acct || {},
  };
}
