/* The list behind one i Accounting tile.
 *
 * Shows the requests waiting at one step of one topic, with the action for
 * that step: Verify, Approve, then pay by Cashier payout or Bank transfer.
 * Any step can reject. History is read-only and shows who did each step.
 * Shop Request lists bought purchase requests for the receiving check.
 * Service Request, Tax & Accounting and Vouchers can be raised here.
 */
import React, { useCallback, useEffect, useState } from "react";
import { X, Loader2, Plus, Check, Ban, Banknote, Landmark, RefreshCw } from "lucide-react";

const STEP_TABS = [
  { step: "verify", label: "Verify Request" },
  { step: "approve", label: "Approve" },
  { step: "pay", label: "Cashier Payout / Bank Transfer" },
  { step: "history", label: "History" },
];
const SHOP_TABS = [
  { step: "verify", label: "Check Delivery" },
  { step: "history", label: "Delivery History" },
];
const TAX_KINDS = ["TB Monthly / Yearly", "TOI", "Factory Accounting", "Tax Reporting"];
const CAN_RAISE = { sr: true, tax: true, voucher: true };
const NAME_KEY = "yai-acct-name";

const money = (n, cur = "USD") =>
  `${cur === "USD" ? "$" : cur + " "}${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

function Trail({ acct }) {
  const steps = [
    ["verify", "Verified"], ["approve", "Approved"], ["pay", "Paid"], ["reject", "Rejected"],
  ].filter(([k]) => acct?.[k]);
  if (!steps.length && !acct?.delivery) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
      {steps.map(([k, label]) => (
        <span key={k} className={`rounded-full px-2 py-0.5 ring-1 ${k === "reject" ? "bg-red-50 text-red-700 ring-red-200" : "bg-slate-50 text-slate-600 ring-slate-200"}`}>
          {label} · {acct[k].by} · {when(acct[k].at)}
          {k === "pay" && ` · ${acct.pay.method === "bank" ? "Bank transfer" : "Cashier"}${acct.pay.ref ? ` ${acct.pay.ref}` : ""}`}
        </span>
      ))}
      {acct?.delivery && (
        <span className={`rounded-full px-2 py-0.5 ring-1 ${acct.delivery.result === "short" ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}`}>
          {acct.delivery.result === "short" ? "Not fully delivered" : "Delivered"} · {acct.delivery.by} · {when(acct.delivery.at)}
        </span>
      )}
    </div>
  );
}

function RaiseForm({ topic, kind, onDone, by }) {
  const [f, setF] = useState({ kind: kind || (topic === "tax" ? TAX_KINDS[0] : ""), who: by || "", dept: "", description: "", amount: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/accounting/queue", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ create: true, topic, ...f, amount: Number(f.amount) }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      onDone();
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <form onSubmit={submit} className="mb-4 grid gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:grid-cols-2">
      {topic === "tax" && (
        <select value={f.kind} onChange={set("kind")} className={input}>
          {TAX_KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
      )}
      <input required placeholder="Requested by" value={f.who} onChange={set("who")} className={input} />
      <input placeholder="Department" value={f.dept} onChange={set("dept")} className={input} />
      <input required type="number" min="0" step="0.01" placeholder="Amount (USD)" value={f.amount} onChange={set("amount")} className={input} />
      <input required placeholder="What is it for?" value={f.description} onChange={set("description")} className={`${input} sm:col-span-2`} />
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <button disabled={busy} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">
        {busy ? "Saving…" : "Submit request"}
      </button>
    </form>
  );
}

export default function AccountingQueue({ tile, onClose, onChanged }) {
  const { topic, kind, tower } = tile;
  const isShop = topic === "shop";
  const tabs = isShop ? SHOP_TABS : STEP_TABS;
  const [step, setStep] = useState(tile.step);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [raising, setRaising] = useState(false);
  const [refs, setRefs] = useState({});
  const [by, setBy] = useState(() => { try { return localStorage.getItem(NAME_KEY) || ""; } catch { return ""; } });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const q = new URLSearchParams({ topic, step, ...(kind ? { kind } : {}) });
      const r = await fetch(`/api/accounting/queue?${q}`);
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setItems(d.items || []);
    } catch (e) { setError(e.message); setItems([]); } finally { setLoading(false); }
  }, [topic, step, kind]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const act = async (row, action, extra = {}) => {
    if (action === "reject" && !window.confirm(`Reject ${row.no}?`)) return;
    setBusy(row.id + action); setError("");
    try {
      const r = await fetch("/api/accounting/queue", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, id: row.id, action, by: by || "Accountant", ...extra }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setItems((xs) => xs.filter((x) => x.id !== row.id));
      onChanged && onChanged();
    } catch (e) { setError(e.message); } finally { setBusy(""); }
  };

  const saveName = (v) => { setBy(v); try { localStorage.setItem(NAME_KEY, v); } catch { /* fine */ } };
  const btn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white shadow-sm disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:p-8" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className={`flex items-center gap-3 rounded-t-2xl px-5 py-3 text-white ${tower.color}`}>
          <tower.Icon className="h-5 w-5" />
          <div className="flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">i Accounting · {tower.title}</p>
            <h2 className="text-lg font-bold leading-tight">{kind || tabs.find((t) => t.step === step)?.label}</h2>
          </div>
          <button onClick={load} className="rounded-full p-1.5 hover:bg-white/20" title="Reload"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-white/20" title="Close"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-2">
          {tabs.map((t) => (
            <button key={t.step} onClick={() => setStep(t.step)}
              className={`rounded-full px-3 py-1 text-[13px] font-semibold ${step === t.step ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {t.step === "approve" && !isShop ? `Approve ${tower.request}` : t.label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-1.5 text-[12px] text-slate-500">
            Signed as
            <input value={by} onChange={(e) => saveName(e.target.value)} placeholder="Accountant"
              className="w-28 rounded-md border border-slate-300 px-2 py-1 text-[12px] text-slate-800" />
          </label>
        </div>

        <div className="p-5">
          {CAN_RAISE[topic] && (
            <div className="mb-3">
              <button onClick={() => setRaising((v) => !v)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900">
                <Plus className="h-4 w-4" /> New {kind || tower.request}
              </button>
            </div>
          )}
          {raising && (
            <RaiseForm topic={topic} kind={kind} by={by}
              onDone={() => { setRaising(false); if (step === "verify") load(); else setStep("verify"); onChanged && onChanged(); }} />
          )}
          {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {loading ? (
            <div className="flex justify-center py-10 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-slate-400">Nothing here.</p>
          ) : (
            <ul className="space-y-3">
              {items.map((row) => (
                <li key={row.id} className="rounded-xl p-4 ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-mono text-[12px] font-bold text-slate-500">{row.no}</span>
                    {row.kind && !kind && <span className="rounded-full bg-slate-100 px-2 text-[11px] font-semibold text-slate-600">{row.kind}</span>}
                    <span className="text-[12px] text-slate-500">{row.date}</span>
                    <span className="ml-auto text-lg font-bold text-slate-900">{money(row.amount, row.currency)}</span>
                  </div>
                  <p className="mt-1 text-[14px] font-medium text-slate-800">{row.title}</p>
                  <p className="text-[12px] text-slate-500">
                    {[row.who, row.dept].filter(Boolean).join(" · ")}
                    {row.status && <> · <span className="font-semibold">{row.status}</span></>}
                  </p>
                  {row.items && isShop && (
                    <ul className="mt-2 text-[13px] text-slate-700">
                      {row.items.map((i, k) => <li key={k}>• {i.qty} × {i.name}</li>)}
                    </ul>
                  )}
                  <Trail acct={row.acct} />

                  {step !== "history" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {isShop ? (
                        <>
                          <button disabled={!!busy} onClick={() => act(row, "delivered", { result: "ok" })} className={`${btn} bg-emerald-600`}>
                            <Check className="h-4 w-4" /> Delivered
                          </button>
                          <button disabled={!!busy} onClick={() => act(row, "delivered", { result: "short" })} className={`${btn} bg-amber-500`}>
                            Not fully delivered
                          </button>
                        </>
                      ) : step === "pay" ? (
                        <>
                          <button disabled={!!busy} onClick={() => act(row, "pay", { method: "cash" })} className={`${btn} bg-emerald-600`}>
                            <Banknote className="h-4 w-4" /> Cashier payout
                          </button>
                          <input value={refs[row.id] || ""} onChange={(e) => setRefs({ ...refs, [row.id]: e.target.value })}
                            placeholder="Bank ref" className="w-32 rounded-lg border border-slate-300 px-2 py-1.5 text-[13px]" />
                          <button disabled={!!busy} onClick={() => act(row, "pay", { method: "bank", ref: refs[row.id] || "" })} className={`${btn} bg-blue-600`}>
                            <Landmark className="h-4 w-4" /> Bank transfer
                          </button>
                        </>
                      ) : (
                        <button disabled={!!busy} onClick={() => act(row, step)} className={`${btn} ${step === "verify" ? "bg-slate-800" : "bg-blue-600"}`}>
                          <Check className="h-4 w-4" /> {step === "verify" ? "Verify" : "Approve"}
                        </button>
                      )}
                      {!isShop && (
                        <button disabled={!!busy} onClick={() => act(row, "reject")} className={`${btn} ml-auto bg-white !text-red-600 ring-1 ring-red-200`}>
                          <Ban className="h-4 w-4" /> Reject
                        </button>
                      )}
                      {busy.startsWith(row.id) && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
