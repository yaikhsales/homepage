"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Script from "next/script";
import MobileNav from "@/components/mobile-nav";
import PricingStaircase from "@/components/pricing-staircase";
import LangFlags from "@/components/lang-flags";
import { useLang } from "@/app/i18n";
import { PAGES } from "@/app/i18n-pages";

/* AbaPayway is a top-level const inside checkout.prod.js (NOT on window) —
 * referenced as a bare global identifier. */
declare const AbaPayway: { checkout: () => void } | undefined;

/* ─── Plan summary mirrors the pricing ladder on the homepage.
 *   Stub for now — visual matches the 6-step chart at a glance; the
 *   real picker / per-step nuances come in a follow-up pass. ────── */
const PLANS = [
  { step: "Step 1", name: "Cloud · Starter",    users: "5 key members",     price: "$120",    period: "st.year",       accent: "from-blue-100 to-blue-50" },
  { step: "Step 2", name: "Cloud · Growth",     users: "5 – 300 users",     price: "$750",    period: "st.year",       accent: "from-blue-200 to-blue-100" },
  { step: "Step 3", name: "Cloud · Enterprise", users: "300 – 1,000 users", price: "$1,200",  period: "st.year",       accent: "from-blue-300 to-blue-200" },
  { step: "Step 4", name: "Ai Server",          users: "Hardware · 1,000+ users", price: "$2,500", period: "st.once", accent: "from-indigo-200 to-indigo-100" },
  { step: "Step 5", name: "Ai Vision Solutions", users: "After ~6 months", price: "", period: "", accent: "from-purple-200 to-purple-100" },
  { step: "Step 6", name: "Unmanned Systems", users: "Drones · patrol robots · after ~1 year", price: "", period: "", accent: "from-orange-200 to-orange-100" },
];

const TERMS = ["sub.term1", "sub.term2", "sub.term3", "sub.term4", "sub.term5", "sub.term6"];

/* A message is kept as "key" or "key|value" and put into words when shown; an error from the server is shown as it came. */
type Words = ReturnType<typeof useLang>["t"];
const inWords = (t: Words, msg: string) => { const [k, x] = msg.startsWith("sub.") ? msg.split("|") : [msg]; return t(k, x); };

/* "$1,200" / "+$5,000" → 1200 / 5000. */
const parsePrice = (s: string) => Number(s.replace(/[^0-9.]/g, "")) || 0;
const formatKhr = (amount: number) => `${Math.round(amount).toLocaleString("en-US")} KHR`;

type PayState = "idle" | "opening" | "waiting" | "paid" | "failed" | "verifying";
type InvoiceRequestState = "idle" | "sending" | "sent";
type ReceiptState = { status: "posted" | "mock" | "processing" | "pending" | "disabled"; number?: string; url?: string } | null;
type ConfirmedPayment = {
  plan: string | null;
  currency: string;
  subtotal_amount: number | null;
  vat_amount: number | null;
  total_amount: number;
} | null;

const DRAFT_KEY = "yai-subscribe-draft";
const COUNTRIES = ["Cambodia (TexLink / GK SMART)", "Singapore (GGMT PTE LTD)", "Other"];

export default function SubscribeClient({
  initialPaidTran,
  khrPerUsd,
  resultOnly = false,
}: {
  initialPaidTran?: string;
  khrPerUsd: number;
  resultOnly?: boolean;
}) {
  const { t, lang } = useLang();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(PLANS[0].name);
  const [companyName, setCompanyName] = useState("");
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [agreed, setAgreed] = useState<boolean[]>(TERMS.map(() => false));
  // Server passes the transaction reference in, so SSR and client agree on the first paint —
  // the "Confirming…" screen shows immediately, no form flash, no hydration error.
  const [payState, setPayState] = useState<PayState>(initialPaidTran ? "verifying" : resultOnly ? "failed" : "idle");
  const [payMsg, setPayMsg] = useState(resultOnly && !initialPaidTran ? "sub.m.noRef" : "");
  const [invoiceRequestState, setInvoiceRequestState] = useState<InvoiceRequestState>("idle");
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<ReceiptState>(null);
  const [confirmedPayment, setConfirmedPayment] = useState<ConfirmedPayment>(null);
  const [toastDismissing, setToastDismissing] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tranIdRef = useRef<string>("");
  const toastDismissTimerRef = useRef<number | null>(null);
  const toastStartXRef = useRef(0);
  const allAgreed = agreed.every(Boolean);

  const dismissToast = useCallback(() => {
    setToastDismissing(true);
    if (toastDismissTimerRef.current) window.clearTimeout(toastDismissTimerRef.current);
    toastDismissTimerRef.current = window.setTimeout(() => {
      setPayMsg("");
      setToastDismissing(false);
      toastDismissTimerRef.current = null;
    }, 280);
  }, []);

  useEffect(() => {
    if (resultOnly || payState !== "failed" || !payMsg) return;
    setToastDismissing(false);
    const dismissTimer = window.setTimeout(dismissToast, 2500);
    return () => {
      window.clearTimeout(dismissTimer);
      if (toastDismissTimerRef.current) window.clearTimeout(toastDismissTimerRef.current);
    };
  }, [dismissToast, payState, payMsg, resultOnly]);

  // Persist the form (company + T&C) so cancelling the ABA popup — which can
  // reload the page — never wipes what the user entered. sessionStorage:
  // survives reload, clears when the tab closes.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const requestedPlan = new URLSearchParams(window.location.search).get("plan");
      const raw = sessionStorage.getItem(DRAFT_KEY);
      const d = raw ? JSON.parse(raw) : null;
      if (PLANS.some((p) => p.name === d?.selectedPlan) && !PLANS.some((p) => p.name === requestedPlan)) setSelectedPlan(d.selectedPlan);
      if (PLANS.some((p) => p.name === requestedPlan)) {
        setSelectedPlan(requestedPlan); // chosen on the homepage: straight to the form
      }
      // "Payment" in the menu (#company), or a plan chosen on the homepage: past the prices, straight to the form.
      if (window.location.hash === "#company" || PLANS.some((p) => p.name === requestedPlan)) {
        window.setTimeout(() => document.getElementById("company")?.scrollIntoView({ block: "start" }), 300);
      }
      if (typeof d?.companyName === "string") setCompanyName(d.companyName);
      if (typeof d?.country === "string") setCountry(d.country);
      if (typeof d?.contactName === "string") setContactName(d.contactName);
      if (typeof d?.contactEmail === "string") setContactEmail(d.contactEmail);
      if (Array.isArray(d?.selectedOptions)) setSelectedOptions(d.selectedOptions.filter((value: unknown): value is string => value === "Admin Ai" || value === "Operation Ai"));
      if (Array.isArray(d?.agreed) && d.agreed.length === TERMS.length) setAgreed(d.agreed);
    } catch { /* ignore malformed draft */ }
    setHydrated(true); // flips only after the restored state has committed
  }, []);
  useEffect(() => {
    if (!hydrated) return; // don't save until the draft has been loaded back
    if (payState === "paid" || invoiceRequestState === "sent") { sessionStorage.removeItem(DRAFT_KEY); return; }
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
      selectedPlan, companyName, country, contactName, contactEmail, agreed,
      selectedOptions,
    }));
  }, [hydrated, selectedPlan, companyName, country, contactName, contactEmail, agreed, selectedOptions, payState, invoiceRequestState]);

  const plan = PLANS.find((p) => p.name === selectedPlan) || null;
  const isManualInvoicePlan = Boolean(plan && plan.name !== "Cloud · Starter");
  const isQuotedPlan = Boolean(plan && !plan.price);
  const optionAnnualAmount = plan?.name === "Ai Server"
    ? selectedOptions.reduce((sum, option) => sum + (option === "Admin Ai" || option === "Administrative" ? 5000 : option === "Operation Ai" || option === "Operation" ? 10000 : 0), 0)
    : 0;
  const amount = plan ? parsePrice(plan.price) + optionAnnualAmount : 0;
  const baseAmount = plan ? parsePrice(plan.price) : 0;
  const annualOptionsKhrAmount = optionAnnualAmount * khrPerUsd;
  const khrAmount = amount * khrPerUsd;
  const vatKhrAmount = Math.round(khrAmount * 0.1);
  const totalKhrAmount = khrAmount + vatKhrAmount;
  const busy = payState === "opening" || payState === "waiting" || invoiceRequestState === "sending";

  // Verify the reference server-side (the redirect/query value is not proof).
  // Keeping the reference in a dedicated result URL makes refresh and reopen safe.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tran = initialPaidTran || params.get("paid");
    if (!tran) return;
    tranIdRef.current = tran;
    (async () => {
      try {
        const r = await fetch("/api/payway/check", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tran_id: tran }),
        }).then((x) => x.json());
        if (r.paid) {
          setReceipt(r.receipt || null);
          setConfirmedPayment(r.payment || null);
          setPayState("paid");
        }
        else { setPayState("failed"); setPayMsg(`sub.m.notConfirmed|${r.status ?? "pending"}`); }
      } catch { setPayState("failed"); setPayMsg("sub.m.noVerify"); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll server-side check-transaction until ABA confirms payment. PayWay's own
  // success screen is skipped, so move to our verified result route immediately.
  const startPolling = (tranId: string, lifetimeMinutes = 5) => {
    if (pollRef.current) clearInterval(pollRef.current);
    const started = Date.now();
    const pollCeilingMs = lifetimeMinutes * 60_000;
    let checkInFlight = false;
    pollRef.current = setInterval(async () => {
      if (checkInFlight) return;
      const lifetimeExpired = Date.now() - started >= pollCeilingMs;
      checkInFlight = true;
      try {
        const r = await fetch("/api/payway/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tran_id: tranId }),
        }).then((x) => x.json());
        if (r.paid) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          window.location.assign(
            `/subscribe/payment-result?reference=${encodeURIComponent(tranId)}`,
          );
        } else if (lifetimeExpired) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setPayState("failed");
          setPayMsg(`sub.m.expired|${lifetimeMinutes}`);
        }
      } catch {
        if (lifetimeExpired) {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setPayState("failed");
          setPayMsg("sub.m.ended");
        }
      }
      finally { checkInFlight = false; }
    }, 3000);
  };

  const fail = (msg: string, anchor: string) => {
    setPayState("failed"); setPayMsg(msg);
    document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const validateSubscription = () => {
    if (!plan || (!isQuotedPlan && amount <= 0)) { fail("sub.m.pick", "plans"); return false; }
    if (!companyName.trim()) { fail("sub.m.company", "company"); return false; }
    if (!contactName.trim()) { fail("sub.m.contact", "company"); return false; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail.trim())) { fail("sub.m.email", "company"); return false; }
    if (!allAgreed) { fail("sub.m.terms", "terms"); return false; }
    return true;
  };

  const payWithAba = async () => {
    if (!plan || !validateSubscription()) return;
    setPayState("opening"); setPayMsg("");
    try {
      const signed = await fetch("/api/payway/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: contactEmail,
          plan: plan.name, company: companyName, country, contact_name: contactName,
        }),
      }).then((r) => r.json());
      if (!signed?.params?.hash) throw new Error(signed?.error || "sign failed");

      // Fill the hidden ABA form with the signed params.
      const form = formRef.current!;
      form.action = signed.action;
      form.replaceChildren();
      for (const [k, v] of Object.entries(signed.params as Record<string, string>)) {
        const inp = document.createElement("input");
        inp.type = "hidden"; inp.name = k; inp.value = v;
        form.appendChild(inp);
      }
      tranIdRef.current = signed.params.tran_id;

      if (typeof AbaPayway === "undefined") throw new Error("sub.m.script");
      AbaPayway.checkout();
      setPayState("waiting");
      const lifetimeMinutes = Number.parseInt(signed.params.lifetime || "5", 10);
      startPolling(
        signed.params.tran_id,
        Number.isFinite(lifetimeMinutes) && lifetimeMinutes > 0 ? lifetimeMinutes : 5,
      );
    } catch (e) {
      setPayState("failed");
      setPayMsg(e instanceof Error ? e.message : "sub.m.noStart");
    }
  };

  const submitInvoiceRequest = async () => {
    if (!plan || !isManualInvoicePlan || !validateSubscription()) return;
    setInvoiceRequestState("sending");
    setPayMsg("");
    try {
      const response = await fetch("/api/plan-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: contactEmail,
          plan: plan.name,
          companyName,
          country,
          contactName,
          options: selectedOptions,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || t("ci.error"));
      setInvoiceRequestState("sent");
    } catch (error) {
      setInvoiceRequestState("idle");
      fail(error instanceof Error ? error.message : t("ci.error"), "payment");
    }
  };

  useEffect(() => {
    if (invoiceRequestState !== "sent") return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [invoiceRequestState]);

  // ABA just redirected back with ?paid — show a confirming screen while the
  // server-side check runs, so the subscription form never flashes.
  if (payState === "verifying") return <VerifyingPayment />;

  // Full-screen confirmation once the payment is verified paid.
  if (payState === "paid") {
    const confirmedSubtotal = confirmedPayment?.subtotal_amount ?? khrAmount;
    const confirmedVat = confirmedPayment?.vat_amount ?? vatKhrAmount;
    const confirmedTotal = confirmedPayment?.total_amount ?? totalKhrAmount;
    return (
      <PaymentSuccess
        plan={confirmedPayment?.plan ?? plan?.name ?? null}
        amount={amount}
        khrAmount={confirmedSubtotal}
        vatKhrAmount={confirmedVat}
        totalKhrAmount={confirmedTotal}
        company={companyName}
        tranId={tranIdRef.current}
        receipt={receipt}
      />
    );
  }

  if (resultOnly && payState === "failed") {
    return <PaymentResultFailure message={payMsg} tranId={initialPaidTran || ""} />;
  }

  if (invoiceRequestState === "sent") {
    return <InvoiceRequestSuccess plan={plan?.name ?? null} email={contactEmail} />;
  }

  const optionLines = selectedOptions.map((option) => `${option} · $${option === "Admin Ai" ? "5,000" : "10,000"} ${t("st.year")}`).join(" · ");
  return (
    <main className="min-h-screen mesh-hero text-white">
      {payState === "failed" && payMsg && (
        <button
          type="button"
          role="alert"
          onClick={dismissToast}
          onTouchStart={(event) => { toastStartXRef.current = event.touches[0]?.clientX ?? 0; }}
          onTouchEnd={(event) => {
            const endX = event.changedTouches[0]?.clientX ?? toastStartXRef.current;
            if (Math.abs(endX - toastStartXRef.current) > 48) dismissToast();
          }}
          aria-label={`${t("close")}: ${inWords(t, payMsg)}`}
          className={`fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-left text-sm text-red-800 shadow-lg shadow-red-950/10 transition-[transform,opacity] duration-300 ease-out touch-pan-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${toastDismissing ? "translate-x-[calc(100%+1rem)] opacity-0" : "translate-x-0 opacity-100"}`}
        >
          <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">!</span>
          <p className="flex-1 leading-5">{inWords(t, payMsg)}</p>
        </button>
      )}
      {/* Mobile nav */}
      <MobileNav hideLogin={false} />

      {/* Desktop header bar */}
      <div className="hidden lg:block bg-yai-navy text-white fixed top-0 inset-x-0 z-40 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-serif text-2xl font-semibold hover:text-yai-orange transition">
            Yai
          </Link>
          <div className="flex items-center gap-8 text-sm">
            <Link href="/" className="text-white/70 hover:text-yai-orange transition">← {t("back.home")}</Link>
            <LangFlags />
            <a href="https://main.yaikh.com/login" className="px-4 py-2 rounded-full bg-yai-orange text-white hover:bg-yai-orange/90 transition text-xs font-bold uppercase">{t("nav.login")}</a>
          </div>
        </div>
      </div>

      {/* Spacer for desktop nav */}
      <div className="hidden lg:block h-16" />

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-6 pt-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("sub.eyebrow")}</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white mt-2">
          {t("pricing.title")}
        </h1>
        <p className="text-base text-white/75 mt-3 max-w-2xl">
          {t("sub.intro")}
        </p>
      </div>

      {/* The price ladder of the homepage; "Buy" picks the plan and goes on to the payment below. */}
      <div id="plans" className="max-w-[1340px] mx-auto px-6 mt-6 scroll-mt-24">
        <PricingStaircase chosen={selectedPlan} onOptionsChange={(name, options) => {
          if (name === "Ai Server" && selectedPlan === name && payState !== "opening" && payState !== "waiting") setSelectedOptions(options);
        }} onBuy={(name, options = []) => {
          if (payState === "opening" || payState === "waiting") {
            setPayMsg("sub.m.busy");
            document.getElementById("payment")?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
          }
          setSelectedPlan(name);
          setSelectedOptions(name === "Ai Server" ? options : []);
          setInvoiceRequestState("idle"); setPayState("idle"); setPayMsg("");
          document.getElementById("company")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }} />
      </div>

      {/* Company / contact */}
      <div id="company" className="max-w-6xl mx-auto px-6 mt-10 scroll-mt-24">
        {plan && (
          <p className="mb-5 inline-flex flex-wrap items-baseline gap-x-3 rounded-xl border border-yai-orange/60 bg-yai-orange/15 px-4 py-3 text-white">
            <span className="text-sm text-white/80">{t("sub.yourPlan")}</span>
            <span className="text-lg font-bold">{plan.name}</span>
            <span className="text-base font-semibold">{isQuotedPlan ? t("iv.quoted") : `${plan.price} ${t(plan.period)}`}</span>
            <a href="#plans" className="text-sm font-semibold underline hover:text-yai-orange">{t("sub.change")}</a>
          </p>
        )}
        <h2 className="font-serif text-2xl font-semibold text-white mb-4">1. {t("sub.h1")}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t("sub.company")}>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input" placeholder="TexLink Technologies Co., Ltd." />
          </Field>
          <Field label={t("sub.country")}>
            <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label={t("sub.contact")}>
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} className="input" placeholder="Sok Pisey" />
          </Field>
          <Field label={t("sub.email")}>
            <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="input" type="email" placeholder="ops@your-company.com" />
          </Field>
        </div>
      </div>

      <div id="payment" className="max-w-6xl mx-auto px-6 mt-10 scroll-mt-6">
        <h2 className="font-serif text-2xl font-semibold text-white mb-4">2. {t("nav.payment")}</h2>
        <div className={isManualInvoicePlan ? "grid gap-5 lg:grid-cols-2" : "max-w-md"}>
          <div className={`bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm text-yai-navy ${isManualInvoicePlan ? "order-2 lg:order-1" : ""}`}>
            <div className="pb-4 border-b border-gray-100">
              <div className="text-[11px] uppercase tracking-[0.14em] font-bold text-gray-400">{t("sub.choose")}</div>
              <div className="font-semibold text-yai-navy mt-0.5">
                {plan ? (
                  <>
                    <span>{plan.name} · {isQuotedPlan ? t("iv.quoted") : `${formatKhr(totalKhrAmount)} · ${t("iv.firstYear")}`}</span>
                    {!isQuotedPlan && <span className="mt-0.5 block text-[11px] font-normal text-yai-navy/55">
                      {t("sub.rate").replace("{a}", formatKhr(khrAmount)).replace("{b}", khrPerUsd.toLocaleString("en-US"))}
                    </span>}
                    {plan.name === "Ai Server" && selectedOptions.length > 0 && (
                      <span className="mt-1 block text-[11px] font-normal text-yai-navy/65">
                        {t("st.hardware")} · $2,500 {t("st.once")} · {optionLines}
                      </span>
                    )}
                  </>
                ) : t("sub.select")}
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {!isQuotedPlan && <div className="rounded-xl border border-yai-navy/10 bg-yai-navy/[0.03] p-3 text-[12px] text-yai-navy">
                <div className="font-semibold uppercase tracking-[0.12em] text-[10px] text-yai-navy/60">{t("sub.preview")}</div>
                <div className="mt-2 flex justify-between"><span>{plan?.name === "Ai Server" ? t("iv.hwAddons") : t("sub.subtotal")}</span><span>{formatKhr(khrAmount)}</span></div>
                {plan?.name === "Ai Server" && optionAnnualAmount > 0 && <>
                  <div className="mt-1 flex justify-between text-yai-navy/70"><span>{t("st.hardware")} · {t("st.once")}</span><span>{formatKhr(baseAmount * khrPerUsd)}</span></div>
                  <div className="mt-1 flex justify-between text-yai-navy/70"><span>{t("iv.addonsYear")}</span><span>{formatKhr(annualOptionsKhrAmount)}</span></div>
                </>}
                <div className="mt-1 flex justify-between"><span>{t("sub.vat")}</span><span>{formatKhr(vatKhrAmount)}</span></div>
                <div className="mt-2 flex justify-between border-t border-yai-navy/10 pt-2 font-bold"><span>{t("iv.firstYear")}</span><span>{formatKhr(totalKhrAmount)}</span></div>
              </div>}
              <PayMethodRow
                onClick={payWithAba}
                disabled={busy || isManualInvoicePlan}
                title="ABA KHQR"
                subtitle={isManualInvoicePlan ? t("iv.abaOnly") : t("sub.scan")}
                icon={<KhqrMark />}
              />
              {isManualInvoicePlan && <p className="text-sm leading-5 text-gray-500">{t("iv.abaOff")}</p>}
            </div>
            {payState !== "failed" && payMsg && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-800">{inWords(t, payMsg)}</div>
            )}
          </div>

          {isManualInvoicePlan && (
            <div className="order-1 rounded-2xl border border-yai-orange/30 bg-white p-5 text-yai-navy shadow-sm sm:p-6 lg:order-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-yai-orange">{t("iv.eyebrow")}</div>
              <h3 className="mt-1 text-lg font-semibold">{t("iv.title")}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{t("iv.text")}</p>
              <p className="mt-3 rounded-xl bg-yai-orange/10 p-3 text-sm text-yai-navy">
                <strong>{plan?.name}</strong> · {isQuotedPlan ? t("iv.quoted") : plan?.name === "Ai Server" ? `${t("iv.firstYear")} $${amount.toLocaleString("en-US")}` : `${plan?.price} ${t(plan?.period ?? "")}`}
                {plan?.name === "Ai Server" && selectedOptions.length > 0 && (
                  <span className="mt-1 block text-xs text-yai-navy/70">{t("st.hardware")} · $2,500 {t("st.once")} · {t("iv.addonsYear")} · ${optionAnnualAmount.toLocaleString("en-US")} {t("st.year")}<br />{optionLines}</span>
                )}
              </p>
              <button type="button" onClick={submitInvoiceRequest} disabled={invoiceRequestState === "sending"} className="mt-5 w-full rounded-xl bg-yai-orange px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-white transition hover:brightness-95 disabled:cursor-wait disabled:opacity-60">
                {invoiceRequestState === "sending" ? t("sending") : t("iv.title")}
              </button>
            </div>
          )}
        </div>
      </div>
      {!isManualInvoicePlan && <>
        <form ref={formRef} method="POST" target="aba_webservice" id="aba_merchant_request" style={{ display: "none" }} />
        <Script src="https://code.jquery.com/jquery-3.7.1.min.js" strategy="afterInteractive" />
        <Script src="https://checkout.payway.com.kh/plugins/checkout2-0.js" strategy="afterInteractive" />
      </>}

      {/* Terms apply to both ABA checkout and manual invoice requests. */}
      <div id="terms" className="max-w-6xl mx-auto px-6 mt-10 scroll-mt-6">
        <h2 className="font-serif text-2xl font-semibold text-white mb-4">3. {t("sub.terms")}</h2>
        <div className="bg-white border border-gray-200 rounded-xl p-5 max-w-3xl text-yai-navy">
          <p className="text-[12px] text-gray-500 italic mb-3">
            {t("sub.draft")}
          </p>
          <ul className="space-y-2">
            {TERMS.map((term, i) => {
              const isMasterAgreement = i === TERMS.length - 1;
              return (
                <li
                  key={i}
                  className={isMasterAgreement ? "mt-4 border-t border-yai-navy/15 pt-4" : ""}
                >
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isMasterAgreement ? allAgreed : agreed[i]}
                      onChange={() => {
                        if (isMasterAgreement) {
                          setAgreed(prev => prev.every(Boolean) ? prev.map(() => false) : prev.map(() => true));
                          return;
                        }
                        setAgreed(prev => prev.map((v, j) => j === i ? !v : v));
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-yai-orange"
                    />
                    <span className={isMasterAgreement ? "text-sm font-medium text-yai-navy" : "text-sm text-yai-navy/90"}>
                      {t(term)}
                      {/* What they agree to is the English text: keep it in view under a translation. */}
                      {lang !== "en" && <span lang="en" className="mt-0.5 block text-xs font-normal text-gray-500">{PAGES[term][0]}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Summary */}
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-16 text-sm text-white/75">
        {t("st.selected")}: <span className="font-semibold text-white">{selectedPlan || t("sub.none")}</span>
          {plan && !isManualInvoicePlan && (
            <span className="ml-2 text-white">
              · {formatKhr(totalKhrAmount)}
              <span className="ml-1 text-xs text-white/60">{t("sub.incl")}</span>
              <span className="ml-1 text-xs text-white/60">(${amount.toLocaleString()} USD)</span>
            </span>
          )}
        {!allAgreed && <span className="ml-3 text-yai-amber">· {t("sub.agree")}</span>}
        {isManualInvoicePlan && <span className="ml-3 text-yai-orange">· {t("iv.title")}</span>}
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border: 1.5px solid #e5e7eb;
          border-radius: 0.5rem;
          font-size: 14px;
          background: white;
          color: #0F2A55;
          outline: none;
          transition: border-color 150ms;
        }
        .input:focus {
          border-color: #F37021;
        }
      `}</style>
    </main>
  );
}

/* Shown on the result route while we confirm the payment server-side. */
function VerifyingPayment() {
  const { t } = useLang();
  return (
    <main className="min-h-screen mesh-hero text-white flex flex-col">
      <MobileNav hideLogin={true} />
      <div className="hidden lg:block bg-yai-navy text-white fixed top-0 inset-x-0 z-40 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="font-serif text-2xl font-semibold">Yai</span>
        </div>
      </div>
      <div className="hidden lg:block h-16" />
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full border-[3px] border-white/20 border-t-yai-orange animate-spin" />
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("sub.confirming")}</p>
          <p className="mt-2 text-white/75">{t("sub.hold")}</p>
        </div>
      </div>
    </main>
  );
}

function PaymentResultFailure({ message, tranId }: { message: string; tranId: string }) {
  const { t } = useLang();
  return (
    <main className="min-h-screen mesh-hero text-white flex flex-col">
      <MobileNav hideLogin={true} />
      <div className="hidden lg:block h-16 bg-yai-navy" />
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-10 text-yai-navy">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-2xl font-bold text-amber-700">!</div>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("sub.status")}</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold">{t("sub.notOk")}</h1>
          <p className="mt-3 text-gray-600">{message ? inWords(t, message) : t("sub.again")}</p>
          {tranId && <p className="mt-4 font-mono text-xs text-gray-400">{t("sub.ref")}: {tranId}</p>}
          <Link href="/subscribe" className="mt-6 inline-block rounded-lg bg-yai-navy px-6 py-3 text-sm font-semibold text-white">
            {t("sub.return")}
          </Link>
        </div>
      </div>
    </main>
  );
}

function InvoiceRequestSuccess({
  plan, email,
}: {
  plan: string | null; email: string;
}) {
  const { t } = useLang();
  return (
    <main className="min-h-screen mesh-hero text-white flex flex-col">
      <MobileNav hideLogin={false} />
      <div className="hidden lg:block bg-yai-navy text-white fixed top-0 inset-x-0 z-40 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-serif text-2xl font-semibold hover:text-yai-orange transition">Yai</Link>
          <Link href="/" className="text-sm text-white/70 hover:text-yai-orange transition">← {t("back.home")}</Link>
        </div>
      </div>
      <div className="hidden lg:block h-16" />
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-gray-200 shadow-sm p-8 sm:p-10 text-center text-yai-navy">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-6">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("iv.sent")}</p>
          <h1 className="font-serif text-3xl font-semibold text-yai-navy mt-2">{t("iv.received")}</h1>
          <p className="text-gray-600 mt-3 leading-relaxed">
            {t("iv.next").replace("{a}", plan || "Yai").replace("{b}", email)}
          </p>
        </div>
      </div>
    </main>
  );
}

/* Professional post-payment confirmation screen. */
function PaymentSuccess({
  plan, amount, khrAmount, vatKhrAmount, totalKhrAmount, company, tranId, receipt,
}: {
  plan: string | null; amount: number; khrAmount: number; vatKhrAmount: number; totalKhrAmount: number;
  company: string; tranId: string; receipt: ReceiptState;
}) {
  const { t } = useLang();
  return (
    <main className="min-h-screen mesh-hero text-white flex flex-col">
      <MobileNav hideLogin={false} />
      <div className="hidden lg:block bg-yai-navy text-white fixed top-0 inset-x-0 z-40 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-serif text-2xl font-semibold hover:text-yai-orange transition">Yai</Link>
          <Link href="/" className="text-sm text-white/70 hover:text-yai-orange transition">← {t("back.home")}</Link>
        </div>
      </div>
      <div className="hidden lg:block h-16" />

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-gray-200 shadow-sm p-8 sm:p-10 text-center text-yai-navy">
          {/* check mark */}
          <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-6">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-yai-orange">{t("sub.received")}</p>
          <h1 className="font-serif text-3xl font-semibold text-yai-navy mt-2">{t("sub.thanks")}{company ? `, ${company}` : ""}.</h1>
          <p className="text-gray-600 mt-3 leading-relaxed">
            {t("sub.confirmed")}
          </p>

          {/* summary */}
          <div className="mt-6 rounded-xl border border-gray-100 bg-gray-50 p-4 text-left text-sm divide-y divide-gray-100">
            {plan && <Row label={t("sub.plan")} value={plan} />}
          <Row label={t("sub.subtotal")} value={`${formatKhr(khrAmount)}`} />
          <Row label={t("sub.vat")} value={`${formatKhr(vatKhrAmount)}`} />
          <Row label={t("sub.paid")} value={`${formatKhr(totalKhrAmount)}`} />
          {tranId && <Row label={t("sub.ref")} value={tranId} mono />}
          </div>

          <p className="text-[12px] text-gray-400 mt-5">
            {t("sub.keep")} <a href="mailto:gamini@yaikh.com" className="text-yai-navy underline">gamini@yaikh.com</a>
          </p>

          <Link href="/" className="inline-block mt-6 px-6 py-3 rounded-lg text-sm font-semibold bg-yai-navy text-white hover:shadow-md transition">
            {t("back.home")}
          </Link>
        </div>
      </div>
    </main>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 first:pt-0 last:pb-0 gap-4">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold text-yai-navy text-right ${mono ? "font-mono text-[13px]" : ""}`}>{value}</span>
    </div>
  );
}

function Field({ label, children, cols }: { label: string; children: React.ReactNode; cols?: number }) {
  return (
    <label className={`block ${cols === 2 ? "sm:col-span-2" : ""}`}>
      <span className="block text-xs font-semibold text-white/80 mb-1">{label}</span>
      {children}
    </label>
  );
}

/* A single payment-method row, styled to match ABA PayWay's official
 * "Choose way to pay" chooser: icon · title/subtitle · chevron. */
function PayMethodRow({
  onClick, disabled, title, subtitle, icon,
}: {
  onClick: () => void; disabled?: boolean;
  title: string; subtitle: React.ReactNode; icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-3.5 text-left p-3.5 rounded-xl border border-gray-200 bg-white
                 hover:border-yai-navy hover:shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed
                 focus:outline-none focus:ring-2 focus:ring-yai-navy/30 group text-yai-navy"
    >
      <span className="shrink-0">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-yai-navy text-[15px] leading-tight">{title}</span>
        {/* ABA guideline: description text grey #697386, 4px below title */}
        <span className="block text-xs text-[#697386] mt-1">{subtitle}</span>
      </span>
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-300 group-hover:text-yai-navy transition shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/* ABA KHQR mark — official SVG exported from ABA's Merchant Integration Guideline Figma. */
function KhqrMark() {
  return <img src="/brand/aba-khqr.svg" alt="ABA KHQR" className="w-12 h-12 rounded-lg" />;
}
