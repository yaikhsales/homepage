/* Sales PA (Gamini 2026-12-17): the Sales module's own PA — the Agent Collective "Sales" agent. It answers from the
 * Sales module's own records (/api/sales, fake TEST FACTORY CO LTD data) — figures are computed here, no outside AI. */

let cache = null;
let at = 0;
async function load() {
  if (cache && Date.now() - at < 60e3) return cache;
  const d = await fetch("/api/sales").then((r) => r.json());
  if (!d?.ok) throw new Error(d?.error || "no data");
  cache = d; at = Date.now();
  return d;
}

const $ = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
const k$ = (n) => { const v = Number(n || 0); return v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)}k` : $(v); };
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const STAGE = { lead: "Lead", quotation: "Quotation", sampling: "Sampling", negotiation: "Negotiation", won: "Won · order", lost: "Lost" };

export const SALES_PA_STARTERS = [
  { text: "Sales today", highlight: true },
  { text: "Overdue invoices" },
  { text: "Pipeline by stage" },
  { text: "Forecast 2027" },
  { text: "Top clients 2026" },
  { text: "Follow-ups due" },
  { text: "Meetings this week" },
];

export async function salesPaAnswer(message) {
  const d = await load();
  const t = String(message || "").toLowerCase();
  const today = d.today;
  const yr = today.slice(0, 4);
  const name = (code) => (d.clients.find((c) => c.code === code) || {}).name || code;
  const mains = d.clients.filter((c) => c.kind === "main");
  const inv = d.invoices;
  const overdue = inv.filter((i) => i.balance > 0 && i.due < today).sort((a, b) => a.due.localeCompare(b.due));
  const open = d.deals.filter((x) => !["won", "lost"].includes(x.stage));
  const fu = d.followups.filter((f) => f.status === "pending");
  const fy = (c, y) => [1, 2, 3, 4].reduce((a, q) => a + (c.forecast?.[`${y}Q${q}`] || 0), 0);

  if (/overdue|unpaid|outstanding|collect|owe|late pay|receivable/.test(t)) {
    if (!overdue.length) return "✅ No invoice is overdue today.";
    return `🧾 ${overdue.length} overdue invoices · ${$(overdue.reduce((a, i) => a + i.balance, 0))} to collect\n\n` +
      overdue.slice(0, 8).map((i) => `• ${i.no} · ${name(i.client)} · ${$(i.balance)} · ${days(i.due, today)} days late`).join("\n") +
      "\n\nOpen Billing & Finance → Invoices to record a payment.";
  }
  if (/pipeline|stage|deal|funnel|quotation|sampling|negotiat/.test(t)) {
    const rows = Object.keys(STAGE).map((s) => { const xs = d.deals.filter((x) => x.stage === s); return `• ${STAGE[s]}: ${xs.length} deals · ${k$(xs.reduce((a, x) => a + x.value, 0))}`; });
    const w = open.reduce((a, x) => a + x.value * (x.probability || 0) / 100, 0);
    return `📈 Pipeline by stage\n\n${rows.join("\n")}\n\nWeighted open pipeline: ${k$(w)} (${open.length} open deals).`;
  }
  if (/forecast|202[7-9]|next year|plan/.test(t)) {
    const y = (t.match(/202[6-9]/) || [String(Number(yr) + 1)])[0];
    const rows = mains.map((c) => [c, fy(c, y)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const total = rows.reduce((a, [, v]) => a + v, 0);
    const prev = mains.reduce((a, c) => a + fy(c, Number(y) - 1), 0);
    return `🔮 Forecast ${y}: ${k$(total)}${prev ? ` (${(((total - prev) / prev) * 100).toFixed(1)}% vs ${Number(y) - 1})` : ""}\n\n` +
      rows.slice(0, 6).map(([c, v]) => `• ${c.name}: ${k$(v)}`).join("\n") + "\n\nFull quarter view: Sales Overview.";
  }
  if (/top|best|biggest|largest|rank/.test(t)) {
    const by = {};
    inv.filter((i) => i.date.startsWith(yr)).forEach((i) => { by[i.client] = (by[i.client] || 0) + i.amount; });
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
    return `🏆 Top clients ${yr} (invoiced)\n\n` + rows.slice(0, 6).map(([c, v], n) => `${n + 1}. ${name(c)} · ${k$(v)}`).join("\n");
  }
  if (/meeting|visit|this week|agenda/.test(t)) {
    const wk = d.meetings.filter((m) => ["scheduled", "rescheduled"].includes(m.status) && m.date >= today && m.date <= addDays(today, 7)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    if (!wk.length) return "📅 No client meetings in the next 7 days.";
    return `📅 Meetings in the next 7 days: ${wk.length}\n\n` + wk.map((m) => `• ${m.date} ${m.time} · ${name(m.client)} · ${m.agenda} (${m.type}, host ${m.host})`).join("\n");
  }
  if (/follow|call|chase|remind/.test(t)) {
    const late = fu.filter((f) => f.due < today);
    return `📞 Follow-ups: ${fu.length} pending, ${late.length} overdue\n\n` +
      [...late, ...fu.filter((f) => f.due >= today)].slice(0, 8).map((f) => `• ${f.due < today ? "⚠️ " : ""}${f.due} · ${name(f.client)} · ${f.method}: ${f.notes} (${f.assigned})`).join("\n");
  }
  if (/request|rfq|enquir|inquir|new order/.test(t)) {
    const rs = d.requests.filter((r) => ["new", "reviewing"].includes(r.status));
    return `📥 Sale requests waiting: ${rs.length}\n\n` + rs.map((r) => `• ${r.no} · ${name(r.client)} · ${r.product} · ${Number(r.qty).toLocaleString()} pcs @ $${r.target_price} (${r.status}, ${r.assigned})`).join("\n");
  }
  if (/expense|cost|spend|commission|fair/.test(t)) {
    const ex = d.expenses.filter((e) => e.date.startsWith(yr));
    const by = {};
    ex.forEach((e) => { by[e.category] = (by[e.category] || 0) + e.amount; });
    return `💸 Sales costs ${yr}: ${k$(ex.reduce((a, e) => a + e.amount, 0))} in ${ex.length} records\n\n` + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, v]) => `• ${c}: ${k$(v)}`).join("\n");
  }
  if (/renew|contract|expir/.test(t)) {
    const rn = d.deals.filter((x) => x.stage === "won" && x.end >= today && x.end <= addDays(today, 120)).sort((a, b) => a.end.localeCompare(b.end));
    return `🔁 Contracts up for renewal in 4 months: ${rn.length}\n\n` + (rn.map((x) => `• ${x.end} · ${x.title} · ${k$(x.value)}`).join("\n") || "None.") +
      `\n\nSaved customer contracts: ${d.contracts.length} (${d.contracts.filter((c) => c.status === "draft").length} drafts).`;
  }

  // default: today's sales summary
  const ytd = inv.filter((i) => i.date.startsWith(yr));
  const month = inv.filter((i) => i.date.startsWith(today.slice(0, 7)));
  return `👋 I'm the Sales PA for TEST FACTORY CO LTD.\n\n` +
    `Today ${today}:\n` +
    `• Invoiced ${yr}: ${k$(ytd.reduce((a, i) => a + i.amount, 0))} · collected ${k$(ytd.reduce((a, i) => a + i.paid, 0))}\n` +
    `• This month: ${month.length} invoices · ${k$(month.reduce((a, i) => a + i.amount, 0))}\n` +
    `• Overdue: ${overdue.length} invoices · ${k$(overdue.reduce((a, i) => a + i.balance, 0))}\n` +
    `• Open pipeline: ${open.length} deals · weighted ${k$(open.reduce((a, x) => a + x.value * (x.probability || 0) / 100, 0))}\n` +
    `• Follow-ups pending: ${fu.length} (${fu.filter((f) => f.due < today).length} overdue)\n` +
    `• New sale requests: ${d.requests.filter((r) => r.status === "new").length}\n\n` +
    `Ask me about overdue invoices, the pipeline, the forecast, top clients, meetings, follow-ups, requests, sales costs or renewals.`;
}
