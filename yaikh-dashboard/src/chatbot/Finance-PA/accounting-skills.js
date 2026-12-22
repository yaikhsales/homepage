/* Accounting PA skills (2026-12-22): every Accounting question answered from the same records the Accounting pages
 * and chips use — /api/purchase-requests, /api/bill-claims, /api/salary-bills, /api/shipping-bills (the chip counts of
 * /api/notifications/accounting use the same status rules) and the PA's task feed (/api/m1/pa/skills). Same shape as
 * HR-PA/hr-skills.js and CSR-PA/csr-skills.js; written in 6 languages from accounting-i18n.js. Fake demo data only. */
import { getJ, ppToday, usd0, dShort } from "../pa-skill-kit";
import { makePaAnswer, paFeed, bulletsOf, viewerRole } from "../pa-answer-runner";
import { tr } from "./accounting-i18n";

const bullets = bulletsOf(tr);
const clip = (s, n = 70) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const feed = () => paFeed("accounting");
const sum = (xs, f) => xs.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const st = (s) => String(s || "").replace(/_/g, " ");

/* the chips' rules (/api/notifications/accounting) and the pages' totals (salary-bill.js, bill-claim.js, shipping-bill.js) */
const PR_WAIT = ["draft", "submitted", "supervisor_approved", "manager_approved"];
const CLOSED = ["Reimbursed", "Paid", "Closed", "Rejected"];
const IN_APPROVAL = ["Manager Approved", "Accounting Verified", "Finance Approved"];
async function data() {
  const [pr, bc, sal, sb] = await Promise.all(["/api/purchase-requests", "/api/bill-claims", "/api/salary-bills", "/api/shipping-bills"].map((u) => getJ(u, 30e3)));
  if (![pr, bc, sal, sb].every((r) => r && Array.isArray(r.items))) throw new Error("records not read"); // never a false "0"
  const prs = pr.items; const bcs = bc.items; const sals = sal.items; const sbs = sb.items;
  return {
    t: ppToday(), prs, bcs, sals, sbs,
    prWait: prs.filter((x) => PR_WAIT.includes(x.status)), prVer: prs.filter((x) => x.status === "accounting_verified"),
    prFin: prs.filter((x) => x.status === "finance_approved"), prPaid: prs.filter((x) => x.status === "paid"), prRej: prs.filter((x) => x.status === "rejected"),
    bcOpen: bcs.filter((x) => !CLOSED.includes(x.status)),
    salAct: sals.filter((x) => ["Submitted", "Accounting Review"].includes(x.status)),
    sbOpen: sbs.filter((x) => !CLOSED.includes(x.status)),
  };
}
const prLine = (x) => `${x.prNo} · ${x.requester?.name || "—"} (${x.requester?.dept || "—"}) · ${clip(x.description, 60)} · ${usd0(x.totalAmount)} · ${st(x.status)}`;

const P = { pr: "/accounting/purchase-requests", bc: "/bill-claim", sal: "/salary-bill", sb: "/shipping-bill", hub: "/submenu/purchase-request" };
const SK = {
  async purchaseRequests(L) {
    const d = await data();
    const openVal = sum([...d.prWait, ...d.prVer, ...d.prFin], (x) => x.totalAmount);
    const xs = [...d.prWait, ...d.prVer, ...d.prFin].map(prLine);
    return { text: `🛒 **${tr(L, "prTitle", { n: d.prWait.length, v: d.prVer.length, f: d.prFin.length, p: d.prPaid.length, r: d.prRej.length, all: d.prs.length, val: usd0(openVal) })}**\n${bullets(L, xs, 10)}`, fn: "Purchase Request", path: P.pr };
  },
  async myRequests(L) {
    const d = await data();
    return { text: `🧾 **${tr(L, "myPrTitle", { all: d.prs.length, n: d.prWait.length })}**\n${bullets(L, d.prs.map((x) => `${x.date || ""} · ${prLine(x)}`), 12)}`, fn: "Purchase Request", path: P.pr };
  },
  async toApprove(L) {
    // the same count as the "To approve" chip: the feed's approvals_count, the approval tasks first
    const s = await feed(); const all = s?.tasks || [];
    const ap = all.filter((x) => x.kind === "approval"); const n = s?.approvals_count ?? ap.length;
    const xs = [...ap, ...all.filter((x) => x.kind !== "approval")];
    return { text: `✅ **${tr(L, "apprTitle", { n, h: ap.filter((x) => x.priority === "high").length })}**\n${bullets(L, xs.map((x) => `${x.priority === "high" ? "⚠️ " : ""}${clip(x.title, 110)}${x.due ? ` · due ${x.due}` : ""}`), 10)}`, fn: "Accounting · Approvals", path: P.hub };
  },
  async billClaims(L) {
    const d = await data();
    const sub = d.bcs.filter((x) => x.status === "Submitted"); const inAp = d.bcs.filter((x) => IN_APPROVAL.includes(x.status));
    const xs = d.bcOpen.map((x) => `${x.no} · ${x.claimant} (${x.dept}) · ${x.category} · ${clip(x.description, 55)} · ${usd0(x.amount)} · ${x.status}`);
    return { text: `🧾 **${tr(L, "bcTitle", { n: d.bcOpen.length, s: sub.length, p: inAp.length, pend: usd0(sum(inAp, (x) => x.amount)), re: usd0(sum(d.bcs.filter((x) => x.status === "Reimbursed"), (x) => x.amount)), all: d.bcs.length })}**\n${bullets(L, xs, 10)}`, fn: "Bill Claim", path: P.bc };
  },
  async salaryBills(L) {
    const d = await data();
    const s = sum(d.salAct, (x) => x.net); const a = sum(d.sals.filter((x) => ["Accounting Verified", "Finance Approved"].includes(x.status)), (x) => x.net); const p = sum(d.sals.filter((x) => x.status === "Paid"), (x) => x.net);
    const xs = d.sals.filter((x) => x.status !== "Paid").map((x) => `${x.no} · ${clip(x.cycle, 60)} · ${x.headcount} staff · net ${usd0(x.net)}${x.due ? ` · due ${x.due}` : ""} · ${x.status}`);
    return { text: `💵 **${tr(L, "salTitle", { n: d.salAct.length, s: usd0(s), a: usd0(a), p: usd0(p) })}**\n${bullets(L, xs, 10)}`, fn: "Salary Bill", path: P.sal };
  },
  async shippingBills(L) {
    const d = await data();
    const sub = d.sbs.filter((x) => x.status === "Submitted"); const inAp = d.sbs.filter((x) => IN_APPROVAL.includes(x.status));
    const xs = d.sbOpen.map((x) => `${x.no} · ${x.vendor} · ${x.category} · ${clip(x.description, 50)} · ${usd0(x.amount)} · ${x.status}`);
    return { text: `🚢 **${tr(L, "sbTitle", { n: d.sbOpen.length, s: sub.length, p: inAp.length, pend: usd0(sum(inAp, (x) => x.amount)), re: usd0(sum(d.sbs.filter((x) => x.status === "Reimbursed"), (x) => x.amount)) })}**\n${bullets(L, xs, 10)}`, fn: "Shipping Bill", path: P.sb };
  },
  async alerts(L) {
    const s = await feed(); const al = s?.alerts || [];
    return { text: `🚨 **${tr(L, "alertTitle", { n: al.length, r: al.filter((a) => a.severity === "red").length })}**\n${bullets(L, al.map((a) => `${a.severity === "red" ? "🔴" : "🟠"} ${clip(a.label, 110)}`), 10)}`, fn: "Accounting · Alerts", path: P.hub };
  },
  async iews(L) {
    const c = await getJ("/api/notifications/accounting", 30e3);
    return { text: `🌐 **${tr(L, "iewsTitle", { n: c?.counts?.IEWS ?? 0 })}**`, fn: "Accounting", path: P.hub };
  },
  async overview(L) {
    const [d, s] = await Promise.all([data(), feed()]);
    const inAp = d.bcs.filter((x) => IN_APPROVAL.includes(x.status));
    return { text: [
      `🧮 **${tr(L, "ovTitle", { d: dShort(d.t) })}**`,
      `• ${tr(L, "ovPr", { n: d.prWait.length, v: usd0(sum([...d.prWait, ...d.prVer, ...d.prFin], (x) => x.totalAmount)) })}`,
      `• ${tr(L, "ovBc", { n: d.bcOpen.length, v: usd0(sum(inAp, (x) => x.amount)) })}`,
      `• ${tr(L, "ovSal", { n: d.salAct.length, v: usd0(sum(d.salAct, (x) => x.net)) })}`,
      `• ${tr(L, "ovSb", { n: d.sbOpen.length, v: usd0(sum(d.sbOpen, (x) => x.amount)) })}`,
      `• ${tr(L, "ovAp", { n: (s?.tasks || []).length, a: (s?.alerts || []).length })}`,
    ].join("\n"), fn: "Accounting", path: P.hub };
  },
};

/* Question → skill, in English, Khmer, Chinese, Vietnamese, Tagalog and Malay; the first match wins. */
const ROUTES = [
  ["myRequests", /my requests?|my prs?\b|my purchase|សំណើរបស់ខ្ញុំ|我的(采购)?申请|yêu cầu của tôi|đề nghị của tôi|aking mga (hiling|request)|permohonan saya/],
  ["salaryBills", /salary|payroll|wage|ប្រាក់ខែ|ប្រាក់ឈ្នួល|工资|薪资|lương|sahod|suweldo|gaji/],
  ["alerts", /alerts?|overdue|urgent|warning|ការជូនដំណឹង|ហួសកំណត់|预警|逾期|警报|cảnh báo|quá hạn|alerto|atrasado|amaran|tertunggak/],
  ["shippingBills", /shipping|forwarder|freight|customs|ដឹកជញ្ជូន|គយ|运输|货运|海关|vận chuyển|hải quan|pagpapadala|padala|penghantaran|kastam/],
  ["billClaims", /claim|reimburs|expense|ទាមទារ|សងវិញ|报销|hoàn ứng|hoàn tiền|thanh toán chi phí|tuntutan|bayaran balik/],
  ["purchaseRequests", /purchase|\bprs?\b|requisition|សំណើទិញ|ការទិញ|采购|mua hàng|đề nghị mua|pagbili|pembelian/],
  ["toApprove", /to approve|approv(al|e)s?\b|my tasks?|tasks?\b|អនុម័ត|កិច្ចការ|审批|待批|任务|phê duyệt|chờ duyệt|nhiệm vụ|aprubahan|pag-apruba|gawain|kelulusan|lulus|tugas/],
  ["iews", /iews|e-?invoice|vat|វិក្កយបត្រអេឡិចត្រូនិក|电子发票|hóa đơn điện tử/],
  ["overview", /overview|summary|accountant|accounting|status|សង្ខេប|ទិដ្ឋភាព|គណនេយ្យ|概况|总结|会计|tổng quan|kế toán|buod|accounting|ringkasan|gambaran|perakaunan/],
];
const route = (raw) => { const t = String(raw || "").toLowerCase().trim(); for (const [k, re] of ROUTES) if (re.test(t)) return [k, t]; return [null, t]; };
const FIN = new Set(["salaryBills", "shippingBills", "billClaims", "overview", "toApprove", "alerts"]);
const guard = (key, L) => (viewerRole() === "worker" && FIN.has(key) ? { text: tr(L, "deny"), fn: "Purchase Request", path: P.pr } : null);

export const accountingPa = makePaAnswer({
  pa: "accounting", pageName: "Accounting — purchase requests, bill claims, salary and shipping bills", SK, route, tr, guard,
  pageSkills: { "salary-bill": "salaryBills", "bill-claim": "billClaims", "shipping-bill": "shippingBills", "purchase-requisition-form": "myRequests", "approval-pr": "purchaseRequests", "verify-pr": "purchaseRequests", "pay-pr": "purchaseRequests" },
  overview: "overview", factKeys: ["overview", "purchaseRequests", "billClaims", "salaryBills", "shippingBills", "toApprove", "alerts"],
});
if (typeof window !== "undefined") window.__yaiAccountingPa = { ask: (q, ui = "en") => accountingPa.answer(q, [], ui), route };
