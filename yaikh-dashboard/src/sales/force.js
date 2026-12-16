/* Sales Force + Contracting data (Gamini 2026-12-17): one fetch of /api/sales/force, cached between pages,
 * plus the derived lists both parts share — subscriptions (from contracts + IEWS invoices) and renewals. */
import { useCallback, useEffect, useState } from "react";
import { addDays, daysBetween } from "./shared";

let cache = null;
let inflight = null;
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(cache));
function fetchAll() {
  inflight = inflight || fetch("/api/sales/force").then((r) => r.json()).then((d) => {
    inflight = null;
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    cache = d; emit(); return d;
  }).catch((e) => { inflight = null; throw e; });
  return inflight;
}
export function useForce() {
  const [data, setData] = useState(cache);
  const [err, setErr] = useState("");
  useEffect(() => {
    listeners.add(setData);
    if (!cache) fetchAll().catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load Sales Force."));
    return () => listeners.delete(setData);
  }, []);
  const reload = useCallback(() => { setErr(""); return fetchAll().catch((e) => setErr(e?.message || "Could not load Sales Force.")); }, []);
  const send = useCallback(async (method, body) => {
    const r = await fetch("/api/sales/force", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!d?.ok) throw new Error(d?.error || "Could not save.");
    const kind = body.kind;
    if (cache && d.item) {
      const key = kind === "companies" ? "code" : "no";
      const list = cache[kind] || [];
      const i = list.findIndex((x) => x[key] === d.item[key]);
      cache = { ...cache, [kind]: i >= 0 ? list.map((x, k) => (k === i ? d.item : x)) : [...list, d.item] };
      emit();
    }
    // a payment or an NDA change touches other lists too
    if (kind === "invoices" || (kind === "companies" && body.set?.nda_status)) fetchAll().catch(() => {});
    return d.item;
  }, []);
  const create = useCallback((kind, item) => send("POST", { kind, item }), [send]);
  const patch = useCallback((kind, no, set, extra = {}) => send("PATCH", { kind, no, set, ...extra }), [send]);
  return { data, err, reload, create, patch };
}

export const SF_STAGE_META = [
  { k: "contact", n: 1, label: "First contact", km: "ទំនាក់ទំនងដំបូង", tone: "slate", bar: "bg-slate-400" },
  { k: "presentation", n: 2, label: "Presentation", km: "បទបង្ហាញលើកដំបូង", tone: "blue", bar: "bg-blue-500" },
  { k: "demo", n: 3, label: "Demo · hands-on", km: "សាកល្បងផ្ទាល់", tone: "violet", bar: "bg-violet-500" },
  { k: "test", n: 4, label: "Test domain", km: "ដែនសាកល្បង", tone: "amber", bar: "bg-amber-500" },
  { k: "billing", n: 5, label: "Billing & payment", km: "វិក្កយបត្រ និងការបង់ប្រាក់", tone: "emerald", bar: "bg-emerald-500" },
];
export const stageMeta = (k) => SF_STAGE_META.find((s) => s.k === k) || SF_STAGE_META[0];
export const coOf = (d, code) => (d?.companies || []).find((c) => c.code === code);
export const coName = (d, code) => coOf(d, code)?.name || code || "—";
export const CT_TYPE = { direct: "Direct sale", intermediary: "Intermediary", custom: "Custom + maintenance" };
export const CT_TONE = { direct: "blue", intermediary: "violet", custom: "amber" };

export const followupsOf = (d) => (d?.meetings || []).flatMap((m) => (m.followups || []).map((f) => ({ ...f, meeting: m.no, company: m.company, kind: m.kind })));

/* Subscription per paying client: plan + fee from the contract, next due / last paid / state from the IEWS invoices. */
export function subscriptions(d) {
  const today = d?.today || new Date().toISOString().slice(0, 10);
  return (d?.companies || []).filter((c) => c.plan).map((c) => {
    const inv = (d.invoices || []).filter((v) => v.company === c.code).sort((a, b) => a.date.localeCompare(b.date));
    const ct = (d.contracts || []).filter((x) => x.company === c.code && !["renewed", "draft", "sent"].includes(x.status)).sort((a, b) => String(b.end).localeCompare(String(a.end)))[0];
    const overdue = inv.filter((v) => v.status !== "paid" && v.due < today);
    const unpaid = inv.filter((v) => v.status !== "paid" && v.due >= today);
    const lastPaid = inv.filter((v) => v.receipt).map((v) => v.receipt.date).sort().pop() || null;
    const lastInv = inv[inv.length - 1];
    const nextDue = lastInv ? addDays(`${lastInv.period}-01`, 31).slice(0, 8) + "01" : null;
    const state = overdue.length ? "overdue" : unpaid.length ? "unpaid" : "paid";
    const ends = ct?.end || null;
    return {
      company: c.code, name: c.name, plan: c.plan.name, fee: c.plan.fee_mo, cycle: c.plan.cycle, contract: ct?.no || null, type: ct?.type || "direct",
      ends, endsIn: ends ? daysBetween(today, ends) : null, nextDue, lastPaid, state, overdue, unpaid,
      owed: [...overdue, ...unpaid].reduce((a, v) => a + v.amount, 0),
    };
  }).sort((a, b) => (a.state === b.state ? (a.endsIn ?? 9999) - (b.endsIn ?? 9999) : ["overdue", "unpaid", "paid"].indexOf(a.state) - ["overdue", "unpaid", "paid"].indexOf(b.state)));
}

/* Everything that expires: sales contracts + institutional agreements, with 90/60/30-day alerts. */
export function renewals(d) {
  const today = d?.today || new Date().toISOString().slice(0, 10);
  const rows = [];
  (d?.contracts || []).filter((c) => c.end && !["renewed", "draft"].includes(c.status)).forEach((c) => rows.push({ ref: c.no, kind: "Sales contract", type: CT_TYPE[c.type], party: coName(d, c.company), code: c.company, date: c.end, owner: coOf(d, c.company)?.owner, status: c.status }));
  (d?.institutional || []).filter((x) => x.expiry && x.status !== "renewed").forEach((x) => rows.push({ ref: x.no, kind: "Institutional", type: x.type, party: x.party, date: x.expiry, renewal_due: x.renewal_due, owner: x.owner, status: x.status }));
  return rows.map((r) => {
    const days = daysBetween(today, r.date);
    const alert = days < 0 ? "expired" : days <= 30 ? "30" : days <= 60 ? "60" : days <= 90 ? "90" : "later";
    return { ...r, days, alert };
  }).sort((a, b) => a.date.localeCompare(b.date));
}
export const ALERT_TONE = { expired: "rose", 30: "rose", 60: "amber", 90: "blue", later: "slate" };
export const ALERT_LABEL = { expired: "Expired", 30: "≤ 30 days", 60: "≤ 60 days", 90: "≤ 90 days", later: "Later" };
