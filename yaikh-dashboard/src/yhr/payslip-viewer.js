/* PayslipViewer — the one payslip used by YHR → Payslip (the person's own, left column),
 * YHR → My Team → person → Payslip, and Payroll Review (row click).
 *
 * Layout follows the factory payslip structure (Gamini 2026-12-16, TexLink layout survey,
 * demo data only): bilingual header, grey ID block (workdays / hours / contract), two
 * columns Earnings | Deductions with every line, net in USD + KHR + exchange rate.
 * Fixes on purpose: ALL lines in one layout (TOS, advance and union fees together), zero
 * lines hidden behind "Show all lines", workdays shown worked / base of the same period.
 *
 * Numbers = Payroll / TOS: the person's pay profile in force at month end
 * (/api/benefit-profiles?month=, personal raises applied); if none, the job title's
 * standard pay from Pay & benefits. TOS on the TOS-page scale, KHR 4,100 per USD, no
 * dependants. Attendance, OT, advances, union fees and NSSF are not linked in the demo
 * yet: full month, 0 and "—".
 *
 * Source of the numbers (2026-12-17): the APPROVED payroll run (/api/payroll-runs, frozen
 * lines from Payroll) when there is one, so the slip equals Payroll to the cent; otherwise a
 * DRAFT built with Payroll's own buildLines() for the month ("Draft, not yet approved");
 * people Payroll does not cover fall back to their pay profile. Direct staff: the 1st payment
 * (25th) shows as the "Salary advance" deduction on the final slip.
 *
 * Exports: PayslipViewer({ person, initialYm }), slipFromLine(line, alwKeys), slipFromProfile(bp),
 * payProfileFor(person, ym), loadPayslip(person, ym).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Share2, Copy, Send, Mail, X, Printer, Eye, EyeOff } from "lucide-react";
import { tosKhr } from "../salary-bill/tax-on-salary";
import { loadMonth as loadPayrollMonth, buildLines, ALW_LABEL } from "../salary-bill/payroll-lines";

const COMPANY = "TEST FACTORY CO., LTD.";
const LOGO = "/brand/test-factory-logo.svg";
const COMPANY_KM = "ក្រុមហ៊ុន ធេស្ត ហ្វាក់ធ័រី ឯ.ក";
const KHR_PER_USD = 4100;
const BASE_DAYS = 26;
const HOURS_PER_DAY = 8;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const nowYm = () => new Date().toISOString().slice(0, 7);
const titleCase = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const r2 = (n) => Math.round(n * 100) / 100;
const hm = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}h`;

function Label({ km, en, sub }) {
  return (
    <div className="leading-tight">
      <div className="text-[11px] text-slate-500">{km}</div>
      <div className="text-[12px] text-slate-700">{en}{sub && <span className="text-slate-400"> · {sub}</span>}</div>
    </div>
  );
}

/* ---- pay profile: personal, else the title's standard pay ---- */
const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LEVEL_KEY = { gm: "general-manager", factory_manager: "factory-manager", manager: "production-manager", supervisor: "production-supervisor", leader: "sewing-leader", line_leader: "sewing-leader", worker: "sewing-operator", operator: "sewing-operator", helper: "sewing-operator", staff: "admin-officer" };
let profilesCache = null;
const loadProfiles = () => (profilesCache ||= fetch("/api/hr-pay-profiles").then((r) => r.json()).then((j) => (j?.ok ? j.items || [] : [])).catch(() => { profilesCache = null; return []; }));
function standardFor(person, items) {
  const pos = slug(person.position);
  const keys = [slug(person.title), pos, /^(payroll|recruit)/.test(pos) ? "hr-officer" : "", LEVEL_KEY[person.level], LEVEL_KEY[person.grade], LEVEL_KEY[person.skill_grade]].filter(Boolean);
  for (const k of keys) { const hit = items.find((x) => x.key === k); if (hit) return hit; }
  return null;
}
const bpCache = new Map();
const loadMonth = (ym) => {
  if (!bpCache.has(ym)) bpCache.set(ym, fetch(`/api/benefit-profiles?month=${ym}`).then((r) => r.json()).then((j) => { if (!j?.ok) throw new Error(); return j.items || []; }).catch((e) => { bpCache.delete(ym); throw e; }));
  return bpCache.get(ym);
};
/** Latest personal profile in force for ym, else the standard pay of the person's title. */
export async function payProfileFor(person, ym) {
  let best = null;
  (await loadMonth(ym)).forEach((x) => {
    if (x.employee_no !== person.no) return;
    if (!best || (x.effective_from || "") > (best.effective_from || "")) best = x;
  });
  if (best) return best;
  const std = standardFor(person, await loadProfiles());
  if (!std) return null;
  const a = (k) => { const x = (std.allowances || []).find((y) => y.key === k && y.on && y.unit === "month"); return x ? Number(x.amount || 0) : 0; };
  return { standard: std.en, base_salary_usd: std.basic, attendance_bonus_usd: a("attendance"), seniority_usd: 0,
    transport_usd: a("transport") + a("transport_temp"), meal_usd: a("meal"), rice_allowance_usd: 0,
    child_usd: a("child"), phone_usd: a("phone"),
    other_usd: ["travel", "dorm", "position", "skill"].reduce((s, k) => s + a(k), 0) };
}

/** Every payslip line from a pay profile (zero lines included; the viewer hides them). */
export function slipFromProfile(bp) {
  if (!bp) return null;
  const basic = Number(bp.base_salary_usd || 0);
  const L = (km, en, v, extra = {}) => ({ km, en, v: v == null ? null : Number(v || 0), ...extra });
  const ot = [
    L("ម៉ោងបន្ថែម ១៥០%", "OT 150%", 0), L("ម៉ោងបន្ថែមថ្ងៃអាទិត្យ ២០០%", "Sunday OT 200%", 0),
    L("ម៉ោងបន្ថែមថ្ងៃបុណ្យ ២០០%", "Holiday OT 200%", 0), L("ម៉ោងបន្ថែមពេលយប់ ២០០%", "Night OT 200%", 0),
    L("វេនយប់ ១៣០%", "Night shift 130%", 0), L("ប្រាក់អាហារម៉ោងបន្ថែម", "Feeding allowance", 0),
  ];
  const lunch = [L("អាហារថ្ងៃត្រង់", "Lunch", bp.meal_usd), L("អាហារម៉ោងបន្ថែមធម្មតា", "Normal OT meal", 0), L("អាហារម៉ោងបន្ថែមថ្ងៃអាទិត្យ/បុណ្យ", "Sun/Hol OT meal", 0)];
  const earn = [
    L("ប្រាក់ខែគោល", "Basic salary", basic, { sub: `${money(basic / BASE_DAYS)}/day`, keep: true }),
    L("ម៉ោងបន្ថែមសរុប", "Overtime total", ot.reduce((s, x) => s + x.v, 0), { sub: "0:00h", children: ot, keep: true }),
    L("ប្រាក់រង្វាន់វត្តមាន", "Attendance bonus", bp.attendance_bonus_usd),
    L("ប្រាក់រង្វាន់វត្តមានពេញ", "Full work attendance bonus", 0),
    L("ប្រាក់អាហារសរុប", "Lunch allowance total", lunch.reduce((s, x) => s + x.v, 0), { children: lunch }),
    L("ប្រាក់ធ្វើដំណើរ / ស្នាក់នៅ", "Transport / housing", bp.transport_usd),
    L("ប្រាក់អតីតភាពការងារ", "Seniority pay", bp.seniority_usd),
    L("ប្រាក់ឧបត្ថម្ភកូន", "Child care allow.", bp.child_usd),
    L("ប្រាក់រង្វាន់ក្រុម", "Group bonus", 0),
    L("ប្រាក់ឧបត្ថម្ភការរស់នៅ (អង្ករ)", "Living allowance (rice)", bp.rice_allowance_usd),
    L("ប្រាក់ឧបត្ថម្ភទូរស័ព្ទ", "Communication allow.", bp.phone_usd),
    L("ប្រាក់ឧបត្ថម្ភផ្សេងៗ", "Other allowances", bp.other_usd),
    L("ប្រាក់រង្វាន់ម្ដង", "One-time bonus", 0),
    L("ប្រាក់បើកបន្ថែមពីមុន", "Retro pay", 0),
    L("ម៉ោងប្រជុំ", "Meeting hours", 0, { sub: "0:00h" }),
    L("ប្រាក់សម្រាលកូន", "Maternity pay", 0),
    L("ប្រាក់ច្បាប់ប្រចាំឆ្នាំមិនបានប្រើ", "Unused AL payout", 0),
    L("សងប្រាក់ច្បាប់ប្រចាំឆ្នាំ", "Refund AL", 0),
    L("ប្រាក់បំណាច់ការងារ", "Severance pay", 0),
  ];
  const gross = r2(earn.reduce((s, e) => s + (e.v || 0), 0));
  const tos = r2(tosKhr(gross * KHR_PER_USD, 0) / KHR_PER_USD);
  const ded = [
    L("ភាគទាន ប.ស.ស (សោធននិវត្តន៍)", "Pension / NSSF contribution", null, { keep: true, note: "not linked" }),
    L("អវត្តមាន / គ្មានប្រាក់ខែ", "Absence / unpaid", 0, { sub: "0:00h" }),
    L("មកយឺត / ចេញមុន", "Late / early", 0, { sub: "0 min" }),
    L("ភាគទានសហជីព ១", "Union fee 1", 0), L("ភាគទានសហជីព ២", "Union fee 2", 0), L("ភាគទានសហជីព ៣", "Union fee 3", 0),
    L("ប្រាក់ខែបើកមុន", "Salary advance", 0, { sub: "paid 25th", keep: true }),
    L("ពន្ធលើប្រាក់បៀវត្សរ៍", "Tax on salary (TOS)", tos, { keep: true }),
    L("ការកាត់ផ្សេងៗ", "Other deduction", 0),
  ];
  const totalDed = r2(ded.reduce((s, d) => s + (d.v || 0), 0));
  const net = r2(gross - totalDed);
  return { basic, earn, gross, ded, totalDed, net, netKhr: Math.round((net * KHR_PER_USD) / 100) * 100,
    raised: (bp.personal_applied || []).length > 0, standard: bp.standard };
}

/** A payroll line (approved run or draft from buildLines) → payslip lines. Totals are Payroll's own. */
const LBL = { ...ALW_LABEL, incentive: ALW_LABEL.incentive || ["Incentive", "ប្រាក់លើកទឹកចិត្ត"] };
export function slipFromLine(l, alwKeys = null) {
  if (!l) return null;
  const n = (k) => Number(l[k] || 0);
  const L = (km, en, v, extra = {}) => ({ km, en, v: v == null ? null : Number(v || 0), ...extra });
  const own = Object.keys(l).filter((k) => k.startsWith("alw_")).map((k) => k.slice(4));
  const order = [...(own.length ? alwKeys || [] : []), ...Object.keys(ALW_LABEL), ...own];
  const alw = [...new Set(order)].filter((k) => k !== "attendance" && k !== "seniority" && (own.includes(k) || (alwKeys || []).includes(k)));
  const otH = n("ot150_h") + n("ot_sun_h") + n("ot_hol_h") + n("ot_night_h");
  const ot = [
    L("ម៉ោងបន្ថែម ១៥០%", "OT 150%", n("ot150"), { sub: hm(n("ot150_h")) }), L("ម៉ោងបន្ថែមថ្ងៃអាទិត្យ ២០០%", "Sunday OT 200%", n("ot_sun"), { sub: hm(n("ot_sun_h")) }),
    L("ម៉ោងបន្ថែមថ្ងៃបុណ្យ ២០០%", "Holiday OT 200%", n("ot_hol"), { sub: hm(n("ot_hol_h")) }), L("ម៉ោងបន្ថែមពេលយប់ ២០០%", "Night OT 200%", n("ot_night"), { sub: hm(n("ot_night_h")) }),
  ];
  const earn = [
    L("ប្រាក់ខែគោល", "Basic salary", n("basic"), { sub: `${money(n("daily"))}/day`, keep: true }),
    L("ម៉ោងបន្ថែមសរុប", "Overtime total", n("ot_pay"), { sub: hm(otH), children: ot, keep: true }),
    L("ប្រាក់រង្វាន់វត្តមាន", "Attendance bonus", n("att_bonus")),
    L("ប្រាក់អតីតភាពការងារ", "Seniority pay", n("seniority")),
    // Same allowance rows as Payroll Extended: one per alw_<key> (the group's allowance list order),
    // else the old lump lines for runs frozen before alw_ keys existed.
    ...(alw.length ? alw.map((k) => L((LBL[k] || [])[1] || k, (LBL[k] || [k])[0], n(`alw_${k}`), { sub: k === "ot_meal" ? "per OT day" : "" }))
      : [
        L("ប្រាក់អាហារ", "Lunch allowance", n("meal")),
        L("ប្រាក់ធ្វើដំណើរ / ស្នាក់នៅ", "Transport / housing", n("transport")),
        L("ប្រាក់ឧបត្ថម្ភការរស់នៅ (អង្ករ)", "Living allowance (rice)", n("rice")),
        L("ប្រាក់ឧបត្ថម្ភផ្សេងៗ", "Other allowances", n("other_allow")),
      ]),
    // `incentive` and `alw_incentive` are the same money: show it once.
    ...(alw.includes("incentive") ? [] : [L("ប្រាក់លើកទឹកចិត្ត", "Incentive", n("incentive"))]),
    L("ប្រាក់រង្វាន់ម្ដង", "One-time bonus", n("one_time_bonus")),
    L("ប្រាក់បើកបន្ថែមពីមុន", "Retro pay", n("retro_pay"), { sub: n("retro_hours") ? hm(n("retro_hours")) : "" }),
    L("ប្រាក់ឧបត្ថម្ភកូន", "Child care allow.", 0), L("ប្រាក់រង្វាន់ក្រុម", "Group bonus", 0), L("ប្រាក់ឧបត្ថម្ភទូរស័ព្ទ", "Communication allow.", 0),
    L("ប្រាក់សម្រាលកូន", "Maternity pay", 0), L("ប្រាក់ច្បាប់ប្រចាំឆ្នាំមិនបានប្រើ", "Unused AL payout", 0), L("ប្រាក់បំណាច់ការងារ", "Severance pay", 0),
  ];
  const adv1 = n("advance_p1"), mid = n("mid_advance");
  const ded = [
    L("ភាគទាន ប.ស.ស (សោធននិវត្តន៍)", "Pension / NSSF contribution", n("nssf_emp"), { keep: true }),
    L("អវត្តមាន", "Absence", n("absence_ded"), { sub: `${n("absent_days")}d` }),
    L("ម៉ោងគ្មានប្រាក់ខែ", "Unpaid hours", n("unpaid_ded"), { sub: hm(n("unpaid_hours")) }),
    L("ច្បាប់គ្មានប្រាក់ខែ", "Unpaid leave", n("unpaid_leave_ded"), { sub: `${n("unpaid_leave_days")}d` }),
    L("មកយឺត / ចេញមុន", "Late / early", n("late_ded"), { sub: `${n("late_min") + n("early_min")} min` }),
    L("ភាគទានសហជីព ១", "Union fee 1", n("union_fee_1")), L("ភាគទានសហជីព ២", "Union fee 2", n("union_fee_2")), L("ភាគទានសហជីព ៣", "Union fee 3", n("union_fee_3")),
    L("ពន្ធលើប្រាក់បៀវត្សរ៍", "Tax on salary (TOS)", n("tos"), { keep: true }),
    L("ការកាត់ផ្សេងៗ", "Other deduction", n("other_ded")),
    L("ប្រាក់ខែបើកមុន (ថ្ងៃ២៥)", "Advance (paid 25th)", adv1, { keep: l.group === "direct" }),
    L("ប្រាក់ខ្ចីមុនពាក់កណ្ដាលខែ", "Mid-month advance", mid),
  ];
  const rate = l.net_khr && l.net ? Math.round(l.net_khr / l.net) : KHR_PER_USD;
  const worked = n("worked_days"), base = n("base_days") || BASE_DAYS;
  const credited = worked * HOURS_PER_DAY;
  return {
    basic: n("contract") || n("basic"), earn, gross: n("gross"), ded,
    totalDed: r2(n("total_ded") + n("advance")), net: n("net"), netKhr: Math.round((n("net") * rate) / 100) * 100, rate,
    raised: !!l.personal_raise, worked, base, credited, paid: credited - n("unpaid_hours"),
    payMethod: l.pay_method === "cash" ? "Cash" : `${l.bank || "Bank"} transfer${l.account ? ` · ${l.account}` : ""}`,
    period: l.period === "p2" ? { km: "បើកលើកទី២ · ថ្ងៃ១០", en: `2nd payment · 10th${adv1 ? ` (advance ${money(adv1)} paid 25th)` : ""}` } : { km: "ប្រចាំខែ", en: "Monthly" },
    group: l.group, attDemo: l.att_source === "demo", dept: l.dept_name, line: l.line, position: l.position,
  };
}

const runsSettings = { p: null };
const loadSettings = () => (runsSettings.p ||= fetch("/api/payroll-runs?settings=1").then((r) => r.json()).then((j) => j?.settings || null).catch(() => { runsSettings.p = null; return null; }));
const monthCtx = new Map();
const ctxFor = (ym) => { if (!monthCtx.has(ym)) monthCtx.set(ym, loadPayrollMonth(ym).catch((e) => { monthCtx.delete(ym); throw e; })); return monthCtx.get(ym); };
/** { kind: "run" | "draft" | "profile", slip, approved? } — approved run first, then draft, then pay profile. */
export async function loadPayslip(person, ym) {
  const runs = await fetch(`/api/payroll-runs?ym=${ym}&employee_no=${encodeURIComponent(person.no)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const items = runs?.items || [];
  const fin = items.find((i) => (i.period === "p2" || i.period === "m") && i.status === "approved");
  if (fin?.line) {
    const p1 = items.find((i) => i.period === "p1");
    const settings = await loadSettings();
    return { kind: "run", slip: slipFromLine(fin.line, settings?.allowances?.[fin.group || fin.line.group]), approved: { at: fin.approved_at, by: fin.approved_by, p1: p1?.status } };
  }
  try {
    const [settings, ctx] = await Promise.all([loadSettings(), ctxFor(ym)]);
    for (const group of ["direct", "indirect"]) {
      const period = (settings?.schedule?.[group] || (group === "direct" ? "twice" : "monthly")) === "twice" ? "p2" : "m";
      const hit = buildLines(ctx, group, period, settings).find((l) => l.employee_no === person.no);
      if (hit) return { kind: "draft", slip: slipFromLine(hit, settings?.allowances?.[group]) };
    }
  } catch { /* fall through to the pay profile */ }
  const bp = await payProfileFor(person, ym);
  return { kind: "profile", slip: slipFromProfile(bp) };
}

/** person: { no, name_en?, name_kh?, section?, line?, department?, title?, position?, level?, grade?, skill_grade?, hire_date?, nssf_no? } */
export function PayslipViewer({ person, initialYm }) {
  const emp = person?.no || "";
  const initYm = /^\d{4}-\d{2}$/.test(initialYm || "") ? initialYm : nowYm();
  const [year, setYear] = useState(Number(initYm.slice(0, 4)));
  const [month, setMonth] = useState(Number(initYm.slice(5, 7)));
  const [res, setRes] = useState(null);
  const [state, setState] = useState("loading");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [allLines, setAllLines] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const slipRef = useRef(null);
  const ym = `${year}-${String(month).padStart(2, "0")}`;
  const cur = nowYm();

  useEffect(() => {
    let off = false;
    setState("loading");
    loadPayslip(person, ym)
      .then((r) => { if (!off) { setRes(r); setState("ok"); } })
      .catch(() => !off && setState("error"));
    return () => { off = true; };
  }, [ym, person, reload]);

  const hireYm = (person?.hire_date || "").slice(0, 7);
  const years = useMemo(() => {
    const from = Math.max(2020, Number((hireYm || cur).slice(0, 4)) || 2020);
    const out = [];
    for (let y = Number(cur.slice(0, 4)); y >= from; y--) out.push(y);
    return out;
  }, [hireYm, cur]);
  const notEmployed = hireYm && ym < hireYm;
  const future = ym > cur;
  const slip = res?.slip || null;
  const show = (x) => allLines || x.keep || x.v;
  const ready = state === "ok" && slip && !notEmployed && !future;

  const fileName = `payslip-${emp}-${ym}.pdf`;
  const shareUrl = `${window.location.origin}/experience/dashboard/my-payslip?emp=${encodeURIComponent(emp)}&m=${ym}`;

  async function makePdf() {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
    // html2canvas drops SVG <img>: rasterise the logo first and swap it in the clone.
    let logo = null;
    try {
      const im = new Image(); im.src = LOGO; await im.decode();
      const c = document.createElement("canvas"); c.width = 176; c.height = 176;
      c.getContext("2d").drawImage(im, 0, 0, 176, 176); logo = c.toDataURL("image/png");
    } catch { /* PDF without logo */ }
    const canvas = await html2canvas(slipRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true,
      onclone: (doc) => { if (logo) doc.querySelectorAll("img[data-logo]").forEach((i) => { i.src = logo; }); } });
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const w = 190, h = (canvas.height * w) / canvas.width;
    const fit = h > 277 ? 277 / h : 1;
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 10 + (w - w * fit) / 2, 10, w * fit, h * fit);
    return pdf;
  }
  async function download() {
    setBusy(true);
    try { (await makePdf()).save(fileName); } catch { setMsg("Could not make the PDF — try again."); }
    setBusy(false);
  }
  async function print() {
    setBusy(true);
    try {
      const pdf = await makePdf();
      pdf.autoPrint();
      const w = window.open(pdf.output("bloburl"), "_blank");
      if (!w) pdf.save(fileName);
    } catch { setMsg("Could not prepare the print — try Download PDF."); }
    setBusy(false);
  }
  async function share() {
    setBusy(true);
    try {
      const blob = (await makePdf()).output("blob");
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Payslip ${ym}`, text: `${person?.name_en || emp} — payslip ${MONTHS[month - 1]} ${year}` });
        setBusy(false);
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") { setBusy(false); return; }
    }
    setBusy(false);
    setShareOpen(true);
  }
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setMsg("Link copied."); } catch { setMsg(shareUrl); }
    setShareOpen(false);
  };

  const sel = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700";
  const Row = ({ x, child }) => (
    <div className={`flex items-center justify-between ${child ? "pl-4 py-0.5" : "py-1 border-b border-slate-50"}`}>
      <Label km={x.km} en={x.en} sub={x.sub} />
      <span className={`tabular-nums ${child ? "text-xs text-slate-500" : "text-sm font-semibold"}`}>{x.v == null ? <span className="text-slate-400 text-xs">— {x.note || ""}</span> : money(x.v)}</span>
    </div>
  );
  const Lines = ({ list }) => list.filter(show).map((x) => (
    <div key={x.en}>
      <Row x={x} />
      {x.children && (allLines || x.v) ? x.children.filter((c) => allLines || c.v).map((c) => <Row key={c.en} x={c} child />) : null}
    </div>
  ));
  const worked = slip?.worked ?? BASE_DAYS, base = slip?.base ?? BASE_DAYS;
  const info = [
    ["ផ្នែក", "Department", slip?.dept || person?.department || person?.section || "—"],
    ["ក្រុម / ខ្សែ", "Section / line", slip?.line || person?.line || "—"],
    ["មុខតំណែង", "Position", person?.position || slip?.position || person?.title || titleCase(person?.skill_grade) || "—"],
    ["ថ្ងៃធ្វើការ", "Workday", <>{worked.toFixed(2)} / {base}<div className="text-[10px] font-normal text-slate-400">{base.toFixed(2)}d base − {(base - worked).toFixed(2)}d missed</div></>],
    ["ម៉ោងវត្តមានទទួលស្គាល់", "Attendance credited hrs", `${hm(slip?.credited ?? worked * HOURS_PER_DAY)} / ${base * HOURS_PER_DAY}h`],
    ["ម៉ោងបើកប្រាក់", "Payroll paid hrs", `${hm(slip?.paid ?? worked * HOURS_PER_DAY)} / ${base * HOURS_PER_DAY}h`],
    ["ប្រាក់ខែតាមកិច្ចសន្យា", "Contract basic", slip ? money(slip.basic) : "—"],
    ["ថ្ងៃចូលធ្វើការ", "Start date", person?.hire_date || "—"],
  ];

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={sel}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <div className="flex flex-wrap gap-1">
          {MONTHS.map((m, i) => {
            const v = `${year}-${String(i + 1).padStart(2, "0")}`;
            const off = v > cur || (hireYm && v < hireYm);
            return (
              <button key={m} disabled={off} onClick={() => setMonth(i + 1)}
                className={`px-2 py-1 rounded-lg text-xs font-bold ${month === i + 1 ? "bg-indigo-600 text-white" : off ? "text-slate-300" : "text-slate-600 hover:bg-slate-100"}`}>
                {m.slice(0, 3)}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button onClick={() => setAllLines((v) => !v)} disabled={!ready} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">{allLines ? <EyeOff size={14} /> : <Eye size={14} />} {allLines ? "Hide zero lines" : "Show all lines"}</button>
          <button onClick={print} disabled={busy || !ready} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"><Printer size={15} /> Print</button>
          <button onClick={download} disabled={busy || !ready} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"><Download size={15} /> Download PDF</button>
          <button onClick={share} disabled={busy || !ready} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"><Share2 size={15} /> Share</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-4">
        {msg && <div className="max-w-[760px] mx-auto mb-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-800 flex items-center gap-3 break-all">{msg}<button onClick={() => setMsg("")} className="ml-auto text-indigo-500"><X size={14} /></button></div>}
        {state === "error" && <div className="max-w-[760px] mx-auto rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">Could not load the payslip.<button onClick={() => setReload((n) => n + 1)} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {state === "loading" && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {state === "ok" && !ready && (
          <div className="max-w-[760px] mx-auto rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {future ? "This month has not been paid yet." : notEmployed ? `Not employed yet in ${MONTHS[month - 1]} ${year} (joined ${person?.hire_date}).` : "No pay profile for this person in this month."}
          </div>
        )}
        {ready && (
          <div ref={slipRef} className="max-w-[760px] mx-auto rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-4 pb-3">
              <div className="flex items-center gap-3">
                <img src={LOGO} data-logo alt="" className="w-11 h-11 rounded-lg" />
                <div>
                  <div className="text-[11px] text-slate-500">{COMPANY_KM}</div>
                  <div className="font-black text-slate-800">{COMPANY}</div>
                  <div className="text-xs font-bold text-indigo-700">ប័ណ្ណបើកប្រាក់ខែ / PAYSLIP</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payroll period</div>
                <div className="font-black text-slate-800 uppercase">{MONTHS[month - 1]} {year}</div>
                <div className="text-[11px] text-slate-500">{slip.period ? `${slip.period.km} · ${slip.period.en}` : "ពេញខែ · Full month"}</div>
                {res?.kind === "run"
                  ? <div className="mt-1 inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Approved{res.approved?.at ? ` ${res.approved.at.slice(0, 10)}` : ""}{res.approved?.by ? ` · ${typeof res.approved.by === "string" ? res.approved.by : res.approved.by.name || ""}` : ""}</div>
                  : <div className="mt-1 inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">Draft, not yet approved</div>}
              </div>
            </div>

            <div className="rounded-xl bg-slate-100 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2 mb-2">
                <div>
                  <div className="text-[11px] text-slate-500">{person?.name_kh && person.name_kh !== person.name_en ? person.name_kh : "ឈ្មោះបុគ្គលិក"}</div>
                  <div className="text-xl font-black text-slate-900">{person?.name_en || emp}</div>
                </div>
                <div className="text-right text-sm"><span className="text-slate-500">ID</span> <b>{emp}</b>{person?.nssf_no && <><span className="text-slate-500 ml-3">Code</span> <b>{person.nssf_no}</b></>}</div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
                {info.map(([km, en, v]) => <div key={en}><Label km={km} en={en} /><div className="text-sm font-bold text-slate-800">{v}</div></div>)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4">
              <div>
                <div className="text-xs font-black uppercase tracking-wide text-emerald-700 mb-1">ចំណូល · Earnings</div>
                <Lines list={slip.earn} />
                <div className="flex items-center justify-between pt-2 mt-1 border-t-2 border-slate-200"><Label km="ប្រាក់ចំណូលសរុប" en="Gross pay (before deductions)" /><span className="font-black tabular-nums">{money(slip.gross)}</span></div>
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wide text-rose-700 mb-1">ការកាត់ · Deductions</div>
                <Lines list={slip.ded} />
                <div className="flex items-center justify-between pt-2 mt-1 border-t-2 border-slate-200"><Label km="ការកាត់សរុប" en="Total deductions" /><span className="font-black tabular-nums">{money(slip.totalDed)}</span></div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <Label km="ប្រាក់ខែទទួលបានសុទ្ធ" en="Net salary received" />
                <div className="text-3xl font-black text-indigo-700 tabular-nums">{money(slip.net)}</div>
                <div className="text-sm font-bold text-slate-700 tabular-nums">៛ {slip.netKhr.toLocaleString("en-US")}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exchange rate: 1$ = {(slip.rate || KHR_PER_USD).toLocaleString("en-US")} KHR</div>
                <Label km="វិធីបង់ប្រាក់" en="Payment method" /><div className="text-sm font-bold text-slate-800">{slip.payMethod || "ABA bank transfer"}</div>
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              {slip.raised && "Includes a personal pay change in force this month. "}
              {slip.standard && `Standard pay for ${slip.standard} (no personal pay profile yet). `}
              {res?.kind === "profile" ? "Attendance, OT, advances, union fees and NSSF are not linked for this person. " : slip.attDemo ? "Attendance is demo data until the scanners are linked. " : ""}Same numbers as Payroll. Training figures — {COMPANY}
            </div>
          </div>
        )}
      </div>

      {shareOpen && (
        <div className="fixed inset-0 z-[400] bg-black/30 flex items-center justify-center p-4" onClick={() => setShareOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-sm p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3"><div className="font-bold">Share payslip</div><button onClick={() => setShareOpen(false)} className="text-slate-400"><X size={18} /></button></div>
            <div className="grid gap-2">
              <button onClick={copyLink} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Copy size={16} /> Copy link</button>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Payslip ${MONTHS[month - 1]} ${year}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Send size={16} /> Telegram</a>
              <a href={`mailto:?subject=${encodeURIComponent(`Payslip ${MONTHS[month - 1]} ${year}`)}&body=${encodeURIComponent(shareUrl)}`} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Mail size={16} /> Email</a>
              <button onClick={() => { setShareOpen(false); download(); }} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"><Download size={16} /> Download PDF instead</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
