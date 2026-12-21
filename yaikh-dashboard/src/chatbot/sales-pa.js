/* Sales PA (Gamini 2026-12-17): the Sales module's own PA — the Agent Collective "Sales" agent. It answers from the
 * Sales module's own records (/api/sales = a view of the Sales Force records, so every answer matches Overview,
 * Reports, Sales Force and Subscriptions; fake demo data) — figures are computed here, no outside AI. */

let cache = null;
let at = 0;
async function load() {
  if (cache && Date.now() - at < 30e3) return cache;
  const [d, f] = await Promise.all([fetch("/api/sales").then((r) => r.json()), fetch("/api/sales/force").then((r) => r.json()).catch(() => null)]);
  if (!d?.ok) throw new Error(d?.error || "no data");
  cache = { ...d, sf: f?.ok ? f : null }; at = Date.now();
  return cache;
}

const $ = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
const k$ = (n) => { const v = Number(n || 0); return v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)}k` : $(v); };
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const STAGE = { lead: "First contact", quotation: "Presentation", sampling: "Demo", negotiation: "Test domain", won: "Paying", lost: "Lost" };

export const SALES_PA_STARTERS = [
  { text: "Sales today", highlight: true },
  { text: "Meetings this week" },
  { text: "Follow-ups due" },
  { text: "Demos expiring" },
  { text: "NDAs pending" },
  { text: "Contracts expiring" },
  { text: "Unpaid subscriptions" },
  { text: "Top clients 2026" },
];

const isGreeting = (txt) => /^👋 I'm the Sales PA/.test(txt);

/** Khmer / Chinese, and English questions the records do not recognise: the Sales records as FACTS, worded by the
 *  M4 (/api/m1/pa/query) in the asked language. Falls back to the English records answer. */
export async function salesPaAnswerAny(message, uiLang = "en") {
  const raw = String(message || "");
  const lang = /[\u1780-\u17FF]/.test(raw) ? "km" : /[\u4E00-\u9FFF]/.test(raw) ? "zh" : uiLang === "kh" ? "km" : uiLang === "ch" ? "zh" : "en";
  const exact = await salesPaAnswer(raw);
  if (lang === "en" && !isGreeting(exact)) return exact;
  const base = await Promise.all(["summary", "how many live contracts", "contracts expiring", "follow-ups", "unpaid subscriptions", "meetings this week", "pipeline", "top clients"].map((q) => salesPaAnswer(q).catch(() => "")));
  const facts = (isGreeting(exact) ? base : [`ANSWER FROM THE RECORDS (use these figures exactly, translate faithfully, keep codes):\n${exact}`, ...base]).filter(Boolean).join("\n\n").slice(0, 9000);
  try {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 58000);
    const r = await fetch("/api/m1/pa/query", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pa: "sales", question: raw, lang, facts, page: { page: "Sales" } }) });
    clearTimeout(timer);
    const j = r.ok ? await r.json() : null;
    if (typeof j?.answer === "string" && j.answer.trim()) return j.answer.trim();
  } catch (e) { /* records below */ }
  if (lang === "km") return "ម៉ាស៊ីន Yai កំពុងរវល់ពេលនេះ។ សូមចុច Retry ឬសួរម្តងទៀតបន្តិចទៀត។";
  if (lang === "zh") return "Yai Mac 现在很忙。请点击 Retry 或稍后再问。";
  return exact;
}

export async function salesPaAnswer(message) {
  const d = await load();
  const t = String(message || "").toLowerCase();
  const today = d.today;
  const yr = today.slice(0, 4);
  const name = (code) => (d.clients.find((c) => c.code === code) || {}).name || code;
  const mains = d.clients.filter((c) => c.kind === "main");
  const inv = d.invoices;
  const overdue = inv.filter((i) => i.balance > 0 && (i.status === "overdue" || i.due < today)).sort((a, b) => a.due.localeCompare(b.due));
  const open = d.deals.filter((x) => !["won", "lost"].includes(x.stage));
  const fu = d.followups.filter((f) => f.status === "pending");
  const fy = (c, y) => [1, 2, 3, 4].reduce((a, q) => a + (c.forecast?.[`${y}Q${q}`] || 0), 0);

  // ---- Sales Force + Contracting (part 1 and 2)
  const sf = d.sf;
  const sfName = (code) => (sf?.companies.find((c) => c.code === code) || {}).name || code;
  if (sf && /nda/.test(t)) {
    const sent = sf.companies.filter((c) => c.nda?.status === "sent");
    const none = sf.companies.filter((c) => ["demo", "test"].includes(c.stage) && c.nda?.status === "none");
    return `📝 NDAs pending: ${sent.length} sent, not signed${none.length ? ` · ${none.length} not sent yet (demo/test stage)` : ""}\n\n` +
      [...sent.map((c) => `• ${c.name} · sent ${c.nda.date} · ${c.owner}`), ...none.map((c) => `• ${c.name} · not sent · ${c.owner}`)].join("\n") +
      "\n\nNDA first, then the system sales contract → Contracting & Subscriptions.";
  }
  if (sf && /demo.*(expir|end)|test.*(domain|expir|end)|domain/.test(t)) {
    const rows = sf.companies.filter((c) => c.stage === "test" && c.domain).map((c) => ({ c, left: c.domain.test_to ? days(today, c.domain.test_to) : null }))
      .sort((a, b) => (a.left ?? 999) - (b.left ?? 999));
    return `🌐 Test demos (stage 4): ${rows.length}\n\n` + rows.map(({ c, left }) => `• ${c.domain.domain} · ${c.domain.status}${left == null ? " · not issued yet" : left < 0 ? ` · ended ${-left} days ago` : ` · ${left} days left`} · ${c.domain.users_invited} users`).join("\n");
  }
  if (sf && /(live|active|running|signed|current|how many).*contract|contract.*(live|active|running|signed)/.test(t) && !/expir|renew/.test(t)) {
    const live = sf.contracts.filter((c) => !["draft", "expired", "terminated", "cancelled"].includes(c.status) && (!c.end || c.end >= today));
    const by = {}; live.forEach((c) => { by[c.status || "active"] = (by[c.status || "active"] || 0) + 1; });
    return `📄 Live contracts: ${live.length}${Object.keys(by).length > 1 ? ` (${Object.entries(by).map(([k, n]) => `${k} ${n}`).join(" · ")})` : ""}\n\n` +
      live.slice(0, 12).map((c) => `• ${c.no} · ${sfName(c.company)}${c.end ? ` · ends ${c.end}` : ""}`).join("\n");
  }
  if (sf && /contract.*(expir|renew)|expir.*contract|renewal|mou/.test(t)) {
    const end = (x) => x.end || x.expiry;
    const rows = [...sf.contracts.filter((c) => c.end && !["renewed", "draft"].includes(c.status)).map((c) => ({ ref: c.no, who: sfName(c.company), end: c.end })),
      ...sf.institutional.filter((x) => x.expiry && x.status !== "renewed").map((x) => ({ ref: x.no, who: x.party, end: x.expiry }))]
      .filter((r) => r.end <= addDays(today, 90)).sort((a, b) => end(a).localeCompare(end(b)));
    return `🔁 Contracts and MOUs expiring within 90 days (or expired): ${rows.length}\n\n` + (rows.map((r) => { const n = days(today, r.end); return `• ${r.end} · ${r.ref} · ${r.who} · ${n < 0 ? `expired ${-n} days ago` : `${n} days`}`; }).join("\n") || "None.");
  }
  if (sf && /subscri|unpaid/.test(t)) {
    const rows = sf.companies.filter((c) => c.plan).map((c) => {
      const inv = sf.invoices.filter((v) => v.company === c.code && v.status !== "paid");
      return { c, late: inv.filter((v) => v.status === "overdue"), open: inv.filter((v) => v.status === "unpaid") };
    }).filter((r) => r.late.length || r.open.length).sort((a, b) => b.late.length - a.late.length);
    const sum = (xs) => xs.reduce((a, v) => a + v.amount, 0);
    return `💳 Unpaid subscriptions: ${rows.length} clients · ${$(rows.reduce((a, r) => a + sum(r.late) + sum(r.open), 0))}\n\n` +
      rows.map((r) => `• ${r.c.name} · ${r.c.plan.name} ${$(r.c.plan.fee_mo)}/mo · ${r.late.length ? `⚠️ ${r.late.length} overdue ${$(sum(r.late))}` : ""}${r.late.length && r.open.length ? " · " : ""}${r.open.length ? `${r.open.length} not yet due` : ""}`).join("\n") +
      "\n\nAccounting records the payment in IEWS; the client then shows Payment received ✓ in Sales Force.";
  }
  if (sf && /meeting|visit|this week|agenda/.test(t)) {
    const wk = sf.meetings.filter((m) => m.status === "scheduled" && m.date >= today && m.date <= addDays(today, 7)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    if (!wk.length) return "📅 No Sales Force meetings in the next 7 days.";
    return `📅 Sales Force meetings in the next 7 days: ${wk.length}\n\n` + wk.map((m) => `• ${m.date} ${m.time} · ${sfName(m.company)} · ${m.kind === "demo" ? "Demo (meeting 3)" : "First presentation"} · ${m.online ? "online" : m.place}`).join("\n");
  }
  if (sf && /follow|chase|remind/.test(t)) {
    const fu = sf.meetings.flatMap((m) => (m.followups || []).map((f) => ({ ...f, company: m.company }))).filter((f) => f.status === "open").sort((a, b) => a.due.localeCompare(b.due));
    const late = fu.filter((f) => f.due < today);
    return `📞 Follow-ups open: ${fu.length} · ${late.length} late\n\n` + fu.slice(0, 10).map((f) => `• ${f.due < today ? "⚠️ " : ""}${f.due} · ${sfName(f.company)} · ${f.task} (${f.owner})`).join("\n");
  }
  if (sf && /board|stage|sales force|funnel/.test(t)) {
    const st = [["contact", "1 First contact"], ["presentation", "2 Presentation"], ["demo", "3 Demo"], ["test", "4 Test domain"], ["billing", "5 Billing"]];
    return "🧭 Sales Force board\n\n" + st.map(([k, l]) => `• ${l}: ${sf.companies.filter((c) => c.stage === k).length}`).join("\n");
  }

  if (/overdue|unpaid|outstanding|collect|owe|late pay|receivable/.test(t)) {
    if (!overdue.length) return "✅ No invoice is overdue today.";
    return `🧾 ${overdue.length} overdue invoices · ${$(overdue.reduce((a, i) => a + i.balance, 0))} to collect\n\n` +
      overdue.slice(0, 8).map((i) => `• ${i.no} · ${name(i.client)} · ${$(i.balance)} · ${days(i.due, today)} days late`).join("\n") +
      "\n\nOpen Billing & Finance → Invoices to record a payment.";
  }
  if (/pipeline|stage|deal|funnel|quotation|sampling|negotiat/.test(t)) {
    const rows = Object.keys(STAGE).map((s) => { const xs = d.deals.filter((x) => x.stage === s); return `• ${STAGE[s]}: ${xs.length} · ${k$(xs.reduce((a, x) => a + x.value, 0))}`; });
    const w = open.reduce((a, x) => a + x.value * (x.probability || 0) / 100, 0);
    return `📈 Pipeline by stage (companies · yearly value)\n\n${rows.join("\n")}\n\nWeighted open pipeline: ${k$(w)} a year (${open.length} companies before paying).`;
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
    return `📥 Quote requests waiting: ${rs.length}\n\n` + rs.map((r) => `• ${r.no} · ${name(r.client)} · ${r.product} · ${r.qty} months @ $${Number(r.target_price).toLocaleString("en-US")}/month (${r.status}, ${r.assigned})`).join("\n");
  }
  if (/expense|cost|spend|commission|expo|hosting/.test(t)) {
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
  const sfLine = sf ? (() => {
    const st = ["contact", "presentation", "demo", "test", "billing"].map((k) => sf.companies.filter((c) => c.stage === k).length).join(" → ");
    const mrr = sf.companies.filter((c) => c.plan).reduce((a, c) => a + c.plan.fee_mo, 0);
    const od = sf.invoices.filter((v) => v.status === "overdue");
    return `Sales Force (contact → presentation → demo → test → billing): ${st}\n• Subscriptions: ${k$(mrr)}/month · ${od.length} invoices overdue\n• Meetings in 7 days: ${sf.meetings.filter((m) => m.status === "scheduled" && m.date >= today && m.date <= addDays(today, 7)).length} · NDAs pending: ${sf.companies.filter((c) => c.nda?.status === "sent").length}\n\n`;
  })() : "";
  return `👋 I'm the Sales PA for TEST FACTORY CO LTD.\n\n` + sfLine +
    `Today ${today}:\n` +
    `• Invoiced ${yr}: ${k$(ytd.reduce((a, i) => a + i.amount, 0))} · collected ${k$(ytd.reduce((a, i) => a + i.paid, 0))}\n` +
    `• This month: ${month.length} invoices · ${k$(month.reduce((a, i) => a + i.amount, 0))}\n` +
    `• Overdue: ${overdue.length} invoices · ${k$(overdue.reduce((a, i) => a + i.balance, 0))}\n` +
    `• Open pipeline: ${open.length} companies · weighted ${k$(open.reduce((a, x) => a + x.value * (x.probability || 0) / 100, 0))}\n` +
    `• Follow-ups pending: ${fu.length} (${fu.filter((f) => f.due < today).length} overdue)\n` +
    `• New quote requests: ${d.requests.filter((r) => r.status === "new").length}\n\n` +
    `Ask me about meetings, follow-ups, test demos, NDAs, contracts expiring, unpaid subscriptions, the forecast or top clients.`;
}

/* Sales Task feed (Gamini 2026-12-17, M4 method — Chat · Task · PA on every PA): built from the Sales records, in the
 * same shape as the department PAs' skills feed, so the Task view and its red badge work for Sales too. */
export async function salesSkills() {
  const d = await load();
  const today = d.today; const sf = d.sf;
  const name = (code) => (sf?.companies.find((c) => c.code === code) || d.clients.find((c) => c.code === code) || {}).name || code;
  const overdue = d.invoices.filter((i) => i.balance > 0 && (i.status === "overdue" || i.due < today)).sort((a, b) => a.due.localeCompare(b.due));
  const renew = sf ? [
    ...sf.contracts.filter((c) => c.end && !["renewed", "draft"].includes(c.status) && c.end <= addDays(today, 60)).map((c) => ({ ref: c.no, who: name(c.company), end: c.end, owner: c.owner || "" })),
    ...sf.institutional.filter((x) => x.expiry && x.status !== "renewed" && x.expiry <= addDays(today, 60)).map((x) => ({ ref: x.no, who: x.party, end: x.expiry, owner: x.owner || "" })),
  ].sort((a, b) => a.end.localeCompare(b.end)) : [];
  const ndas = sf ? sf.companies.filter((c) => c.nda?.status === "sent") : [];
  const fu = (d.followups || []).filter((f) => f.status === "pending");
  const tasks = [
    ...overdue.map((i) => ({ id: `sales-inv-${i.no}`, dept: "sales", kind: "chase", title: `Chase overdue invoice ${i.no} — ${i.customer || name(i.client)}, ${$(i.balance)} (due ${i.due})`, ref: i.no, from: "IEWS", since: i.date, due: i.due, blocks: "cash in; subscription service", priority: days(i.due, today) > 30 ? "high" : "normal", actions: [], link: "/dashboard/sales" })),
    ...renew.map((r) => ({ id: `sales-renew-${r.ref}`, dept: "sales", kind: "renewal", title: `Renew ${r.ref} — ${r.who} (${r.end < today ? `expired ${-days(today, r.end)} days ago` : `ends ${r.end}`})`, ref: r.ref, from: r.owner || "Sales", since: today, due: r.end, blocks: "service continuity", priority: r.end < addDays(today, 14) ? "high" : "normal", actions: [], link: "/dashboard/sales" })),
  ];
  const alerts = [
    ...(overdue.length ? [{ id: "sales-overdue", dept: "sales", label: `${overdue.length} invoices overdue · ${$(overdue.reduce((s, i) => s + i.balance, 0))}`, count: overdue.length, severity: "red", refs: overdue.slice(0, 5).map((i) => i.no), link: "/dashboard/sales" }] : []),
    ...(renew.filter((r) => r.end < today).length ? [{ id: "sales-expired", dept: "sales", label: `${renew.filter((r) => r.end < today).length} contracts / MOUs expired, not renewed`, count: 1, severity: "red", refs: [], link: "/dashboard/sales" }] : []),
  ];
  const reminders = [
    ...ndas.map((c) => ({ id: `sales-nda-${c.code}`, dept: "sales", type: "deadline", title: `NDA sent, not signed — ${c.name} (${c.owner})`, when: c.nda.date || today, time: null, refs: [c.code], link: "/dashboard/sales" })),
    ...fu.slice(0, 8).map((f, i) => ({ id: `sales-fu-${i}`, dept: "sales", type: "meeting", title: `Follow up ${name(f.client)}${f.notes ? ` — ${f.notes}` : ""} (${f.assigned || "Sales"})`, when: f.due || today, time: null, refs: [], link: "/dashboard/sales" })),
  ];
  return { ok: true, pa: "sales", as_of: new Date().toISOString(), simulated: true, badge: tasks.length + alerts.filter((a) => a.severity === "red").length, tasks_count: tasks.length, approvals_count: tasks.length, tasks, alerts, reminders, forecasts: [] };
}
