/* Sales PA skills (2026-12-22): every Sales question answered from the Sales module's own records (/api/sales and
 * /api/sales/force — the calls the Sales pages make), so the figures match Sales Force, Contracting, Overview and
 * Finance. Same shape as CSR-PA/csr-skills.js; 6 languages from sales-i18n.js; an Open → link to the page that shows
 * the same list. The Sales chips ("Sales today", "Meetings this week" …) all land on a skill here. Fake demo data. */
import { dShort } from "../pa-skill-kit";
import { makePaAnswer, bulletsOf } from "../pa-answer-runner";
import { loadSales } from "./sales-data";
import { tr } from "./sales-i18n";

const bullets = bulletsOf(tr);
const $ = (n) => `$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
const k$ = (n) => { const v = Number(n || 0); return v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)}k` : $(v); };
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const STAGE = { lead: "First contact", quotation: "Presentation", sampling: "Demo", negotiation: "Test domain", won: "Paying", lost: "Lost" };
const SF_STAGES = [["contact", "1 First contact"], ["presentation", "2 Presentation"], ["demo", "3 Demo"], ["test", "4 Test domain"], ["billing", "5 Billing"]];

async function data() {
  const d = await loadSales();
  const today = d.today; const yr = today.slice(0, 4); const sf = d.sf || { companies: [], meetings: [], invoices: [], contracts: [], institutional: [] };
  const name = (code) => (d.clients.find((c) => c.code === code) || {}).name || code;
  const sfName = (code) => (sf.companies.find((c) => c.code === code) || {}).name || code;
  const overdue = d.invoices.filter((i) => i.balance > 0 && (i.status === "overdue" || i.due < today)).sort((a, b) => a.due.localeCompare(b.due));
  const open = d.deals.filter((x) => !["won", "lost"].includes(x.stage));
  const fu = d.followups.filter((f) => f.status === "pending");
  const wk = sf.meetings.filter((m) => m.status === "scheduled" && m.date >= today && m.date <= addDays(today, 7)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const weighted = open.reduce((a, x) => a + x.value * (x.probability || 0) / 100, 0);
  return { d, sf, today, yr, name, sfName, overdue, open, fu, wk, weighted };
}

const SK = {
  async today(L) {
    const { d, sf, today, yr, overdue, open, fu, wk, weighted } = await data();
    const ytd = d.invoices.filter((i) => i.date.startsWith(yr)); const month = d.invoices.filter((i) => i.date.startsWith(today.slice(0, 7)));
    const st = SF_STAGES.map(([k]) => sf.companies.filter((c) => c.stage === k).length).join(" → ");
    return { text: [
      `👋 **${tr(L, "todayTitle", { d: dShort(today) })}**`,
      `• ${tr(L, "tBoard", { st })}`,
      `• ${tr(L, "tSubs", { v: k$(sf.companies.filter((c) => c.plan).reduce((a, c) => a + c.plan.fee_mo, 0)), n: sf.invoices.filter((v) => v.status === "overdue").length })}`,
      `• ${tr(L, "tMeet", { n: wk.length, nda: sf.companies.filter((c) => c.nda?.status === "sent").length })}`,
      `• ${tr(L, "tInv", { y: yr, v: k$(ytd.reduce((a, i) => a + i.amount, 0)), c: k$(ytd.reduce((a, i) => a + i.paid, 0)) })}`,
      `• ${tr(L, "tMonth", { n: month.length, v: k$(month.reduce((a, i) => a + i.amount, 0)) })}`,
      `• ${tr(L, "tOver", { n: overdue.length, v: k$(overdue.reduce((a, i) => a + i.balance, 0)) })}`,
      `• ${tr(L, "tPipe", { n: open.length, v: k$(weighted) })}`,
      `• ${tr(L, "tFu", { n: fu.length, late: fu.filter((f) => f.due < today).length, r: d.requests.filter((r) => r.status === "new").length })}`,
    ].join("\n"), fn: "Sales", path: "/sales" };
  },
  async meetings(L) {
    const { wk, sfName } = await data();
    return { text: `📅 **${tr(L, "meetTitle", { n: wk.length })}**\n${bullets(L, wk.map((m) => `${m.date} ${m.time} · ${sfName(m.company)} · ${m.kind === "demo" ? "Demo (meeting 3)" : "First presentation"} · ${m.online ? "online" : m.place}`), 10)}`, fn: "Sales Force · Meetings", path: "/sales/force?tab=meetings" };
  },
  async followups(L) {
    const { sf, today, sfName } = await data();
    const fu = sf.meetings.flatMap((m) => (m.followups || []).map((f) => ({ ...f, company: m.company }))).filter((f) => f.status === "open").sort((a, b) => a.due.localeCompare(b.due));
    return { text: `📞 **${tr(L, "fuTitle", { n: fu.length, late: fu.filter((f) => f.due < today).length })}**\n${bullets(L, fu.map((f) => `${f.due < today ? "⚠️ " : ""}${f.due} · ${sfName(f.company)} · ${f.task} (${f.owner})`), 10)}`, fn: "Sales Force · Meetings", path: "/sales/force?tab=meetings" };
  },
  async demos(L) {
    const { sf, today } = await data();
    const rows = sf.companies.filter((c) => c.stage === "test" && c.domain).map((c) => ({ c, left: c.domain.test_to ? days(today, c.domain.test_to) : null })).sort((a, b) => (a.left ?? 999) - (b.left ?? 999));
    return { text: `🌐 **${tr(L, "demoTitle", { n: rows.length, end: rows.filter((r) => r.left != null && r.left <= 14).length })}**\n${bullets(L, rows.map(({ c, left }) => `${c.domain.domain} · ${c.name} · ${c.domain.status}${left == null ? " · not issued yet" : left < 0 ? ` · ended ${-left} days ago` : ` · ${left} days left`} · ${c.domain.users_invited} users`), 10)}`, fn: "Sales Force · Test domains", path: "/sales/force?tab=domains" };
  },
  async ndas(L) {
    const { sf } = await data();
    const sent = sf.companies.filter((c) => c.nda?.status === "sent"); const none = sf.companies.filter((c) => ["demo", "test"].includes(c.stage) && c.nda?.status === "none");
    return { text: `📝 **${tr(L, "ndaTitle", { n: sent.length, m: none.length })}**\n${bullets(L, [...sent.map((c) => `${c.name} · sent ${c.nda.date} · ${c.owner}`), ...none.map((c) => `${c.name} · not sent · ${c.owner}`)], 12)}`, fn: "Sales Force · List", path: "/sales/force?tab=list" };
  },
  async liveContracts(L) {
    const { sf, today, sfName } = await data();
    const live = sf.contracts.filter((c) => !["draft", "expired", "terminated", "cancelled"].includes(c.status) && (!c.end || c.end >= today));
    return { text: `📄 **${tr(L, "liveTitle", { n: live.length })}**\n${bullets(L, live.map((c) => `${c.no} · ${sfName(c.company)} · ${c.status}${c.end ? ` · ends ${c.end}` : ""}${c.fee_mo ? ` · ${$(c.fee_mo)}/mo` : ""}`), 12)}`, fn: "Contracting · Contracts", path: "/sales/contracting?tab=contracts" };
  },
  async expiring(L) {
    const { sf, today, sfName } = await data();
    const rows = [...sf.contracts.filter((c) => c.end && !["renewed", "draft"].includes(c.status)).map((c) => ({ ref: c.no, who: sfName(c.company), end: c.end })),
      ...sf.institutional.filter((x) => x.expiry && x.status !== "renewed").map((x) => ({ ref: x.no, who: x.party, end: x.expiry }))]
      .filter((r) => r.end <= addDays(today, 90)).sort((a, b) => a.end.localeCompare(b.end));
    return { text: `🔁 **${tr(L, "expTitle", { n: rows.length })}**\n${bullets(L, rows.map((r) => { const n = days(today, r.end); return `${r.end} · ${r.ref} · ${r.who} · ${n < 0 ? `expired ${-n} days ago` : `${n} days left`}`; }), 12)}`, fn: "Contracting · Renewals", path: "/sales/contracting?tab=renewals" };
  },
  async unpaid(L) {
    const { sf } = await data();
    const sum = (xs) => xs.reduce((a, v) => a + v.amount, 0);
    const rows = sf.companies.filter((c) => c.plan).map((c) => { const inv = sf.invoices.filter((v) => v.company === c.code && v.status !== "paid"); return { c, late: inv.filter((v) => v.status === "overdue"), open: inv.filter((v) => v.status === "unpaid") }; })
      .filter((r) => r.late.length || r.open.length).sort((a, b) => b.late.length - a.late.length);
    return { text: `💳 **${tr(L, "unpaidTitle", { n: rows.length, v: $(rows.reduce((a, r) => a + sum(r.late) + sum(r.open), 0)) })}**\n${bullets(L, rows.map((r) => `${r.c.name} · ${r.c.plan.name} ${$(r.c.plan.fee_mo)}/mo${r.late.length ? ` · ⚠️ ${r.late.length} overdue ${$(sum(r.late))}` : ""}${r.open.length ? ` · ${r.open.length} not yet due` : ""}`), 12)}`, fn: "Contracting · Subscriptions", path: "/sales/contracting?tab=subscriptions" };
  },
  async top(L, t) {
    const { d, yr, name } = await data();
    const y = (String(t || "").match(/20[2-3]\d/) || [yr])[0];
    const by = {}; d.invoices.filter((i) => i.date.startsWith(y)).forEach((i) => { by[i.client] = (by[i.client] || 0) + i.amount; });
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
    return { text: `🏆 **${tr(L, "topTitle", { y, n: rows.length, v: k$(rows.reduce((a, [, v]) => a + v, 0)) })}**\n${rows.slice(0, 6).map(([c, v], n) => `${n + 1}. ${name(c)} · ${k$(v)}`).join("\n") || `• ${tr(L, "none")}`}`, fn: "Sales · Reports", path: "/sales/reports" };
  },
  async board(L) {
    const { sf } = await data();
    return { text: `🧭 **${tr(L, "boardTitle", { n: sf.companies.length })}**\n${SF_STAGES.map(([k, l]) => `• ${l}: ${sf.companies.filter((c) => c.stage === k).length}`).join("\n")}`, fn: "Sales Force · Board", path: "/sales/force?tab=board" };
  },
  async overdue(L) {
    const { overdue, today, name } = await data();
    return { text: `🧾 **${tr(L, "overTitle", { n: overdue.length, v: $(overdue.reduce((a, i) => a + i.balance, 0)) })}**\n${bullets(L, overdue.map((i) => `${i.no} · ${name(i.client)} · ${$(i.balance)} · ${days(i.due, today)} days late`), 8)}`, fn: "Billing & Finance · Invoices", path: "/sales/finance?tab=invoices" };
  },
  async pipeline(L) {
    const { d, open, weighted } = await data();
    const rows = Object.keys(STAGE).map((s) => { const xs = d.deals.filter((x) => x.stage === s); return `${STAGE[s]}: ${xs.length} · ${k$(xs.reduce((a, x) => a + x.value, 0))}`; });
    return { text: `📈 **${tr(L, "pipeTitle", { n: open.length, v: k$(weighted) })}**\n${bullets(L, rows)}`, fn: "Pipeline · Process", path: "/sales/pipeline?tab=process" };
  },
  async forecast(L, t) {
    const { d, yr } = await data();
    const y = (String(t || "").match(/202[6-9]/) || [String(Number(yr) + 1)])[0];
    const fy = (c, yy) => [1, 2, 3, 4].reduce((a, q) => a + (c.forecast?.[`${yy}Q${q}`] || 0), 0);
    const rows = d.clients.filter((c) => c.kind === "main").map((c) => [c, fy(c, y)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    return { text: `🔮 **${tr(L, "fcTitle", { y, v: k$(rows.reduce((a, [, v]) => a + v, 0)) })}**\n${bullets(L, rows.map(([c, v]) => `${c.name}: ${k$(v)}`), 6)}`, fn: "Sales · Overview", path: "/sales/overview" };
  },
  async requests(L) {
    const { d, name } = await data();
    const rs = d.requests.filter((r) => ["new", "reviewing"].includes(r.status));
    return { text: `📥 **${tr(L, "reqTitle", { n: rs.length })}**\n${bullets(L, rs.map((r) => `${r.no} · ${name(r.client)} · ${r.product} · ${r.qty} months @ ${$(r.target_price)}/month · ${r.status} · ${r.assigned}`), 10)}`, fn: "Pipeline · Requests", path: "/sales/pipeline?tab=requests" };
  },
  async expenses(L) {
    const { d, yr } = await data();
    const ex = d.expenses.filter((e) => e.date.startsWith(yr)); const by = {}; ex.forEach((e) => { by[e.category] = (by[e.category] || 0) + e.amount; });
    return { text: `💸 **${tr(L, "expnTitle", { y: yr, v: k$(ex.reduce((a, e) => a + e.amount, 0)), n: ex.length })}**\n${bullets(L, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, v]) => `${c}: ${k$(v)}`), 10)}`, fn: "Billing & Finance · Expenses", path: "/sales/finance?tab=expenses" };
  },
};

/* Question → skill, in English, Khmer, Chinese, Vietnamese, Tagalog and Malay; the first match wins. */
const ROUTES = [
  ["ndas", /\bnda|non-?disclosure|保密协议|ការមិនបង្ហាញ/],
  ["demos", /demo.*(expir|end)|test.*(domain|expir|end)|domain|សាកល្បង.*(ផុត|បញ្ចប់)|演示.*(到期|结束)|测试域名|demo.*(hết|kết thúc)|tên miền|matatapos|tamat.*demo|demo.*tamat|domain/],
  ["unpaid", /subscri|unpaid|not paid|ការជាវ|មិនទាន់បង់|订阅|未付|thuê bao|chưa thanh toán|hindi pa bayad|langganan|belum dibayar/],
  ["expiring", /contract.*(expir|renew|end)|expir.*contract|renewal|\bmou\b|កិច្ចសន្យា.*ផុត|ផុតកំណត់|合同.*(到期|续)|到期|hợp đồng.*hết hạn|gia hạn|mag-e-expire|expire|tamat|pembaharuan/],
  ["liveContracts", /contract|កិច្ចសន្យា|合同|hợp đồng|kontrata|kontrak/],
  ["overdue", /overdue|outstanding|collect|owe|late pay|receivable|ហួសកំណត់|逾期|欠款|quá hạn|atrasado|tertunggak/],
  ["meetings", /meeting|visit|this week|agenda|ការប្រជុំ|ប្រជុំ|会议|会面|cuộc họp|lịch họp|pulong|mesyuarat/],
  ["followups", /\bcall\b.{0,20}\b(first|today|next|now)\b|(who|which client).{0,20}\bcall\b|follow|chase|remind|តាមដាន|跟进|theo dõi|susulan/],
  ["top", /top|best|biggest|largest|rank|កំពូល|最大|前列|排名|hàng đầu|lớn nhất|nangungunang|teratas/],
  ["forecast", /forecast|202[7-9]|next year|ព្យាករណ៍|预测|dự báo|pagtataya|ramalan/],
  ["board", /board|sales force|funnel|ផ្ទាំង|看板|漏斗|bảng/],
  ["pipeline", /pipeline|stage|deal|quotation|sampling|negotiat|បំពង់|管道|商机|kênh bán|cơ hội|saluran/],
  ["requests", /request|rfq|enquir|inquir|new order|សំណើ|询价|报价请求|yêu cầu báo giá|hiling|sebut harga|permohonan/],
  ["expenses", /expense|cost|spend|commission|expo|hosting|ចំណាយ|费用|成本|chi phí|gastos|kos|perbelanjaan/],
  ["today", /today|summary|overview|status|sales|ថ្ងៃនេះ|សង្ខេប|លក់|今天|今日|概况|销售|hôm nay|tổng quan|bán hàng|ngayong araw|buod|benta|hari ini|ringkasan|jualan/],
];
const route = (raw) => { const t = String(raw || "").toLowerCase().trim(); for (const [k, re] of ROUTES) if (re.test(t)) return [k, t]; return [null, t]; };

export const salesPa = makePaAnswer({
  pa: "sales", pageName: "Sales — Sales Force, contracting, subscriptions, invoices, pipeline", SK, route, tr,
  overview: "today", factKeys: ["today", "meetings", "followups", "ndas", "demos", "liveContracts", "expiring", "unpaid", "overdue", "top", "pipeline", "requests"],
});
if (typeof window !== "undefined") window.__yaiSalesPa = { ask: (q, ui = "en") => salesPa.answer(q, [], ui), route };
