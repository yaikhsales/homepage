/* Payroll section views (Gamini 2026-12-17): every section has a SIMPLE and an EXTENDED view.
 *   Simple   — one row per person: name, title, basic, main allowances, total (gross), net.
 *   Extended — the calculation left to right: basic, days, prorated basic, each allowance, OT h × rate = $, gross,
 *              each deduction (absence, late, unpaid leave, NSSF base → NSSF, TOS base → TOS, union/other),
 *              advance $100 (Direct), net, pay method. Header tooltips say how each formula column is calculated.
 * Downloads: Excel (.xlsx via the `xlsx` package already in deps) and PDF (landscape print layout).
 * Column spec: { k, en, km, get(line, ctx) → number | string, sum?: true, tip? }
 */
import { COMPANY, ymLabel, PERIOD_LABEL, GROUP_LABEL, ALW_LABEL } from "./payroll-lines";

const n = (v) => Math.round((Number(v) || 0) * 100) / 100;
const otRate = (l, x) => n(((Number(l.contract) || 0) / 208) * x);

const NAME = [
  { k: "no", en: "#", km: "ល.រ", get: (l, i) => i + 1 },
  { k: "name", en: "Name", km: "ឈ្មោះ", get: (l) => l.name_en, sticky: true },
  { k: "emp", en: "Emp no", km: "អត្តលេខ", get: (l) => l.employee_no },
  { k: "title", en: "Title", km: "តួនាទី", get: (l) => l.position },
];
const TEAM = { k: "team", en: "Line / team", km: "ខ្សែ/ក្រុម", get: (l) => l.line || "" };

export function simpleCols(period, hasTeam, group = "direct") {
  const head = [...NAME, ...(hasTeam ? [TEAM] : [])];
  if (period === "p1") return [...head, { k: "basic", en: "Basic", km: "ប្រាក់ខែគោល", get: (l) => n(l.basic), sum: true }, { k: "adv", en: "Advance (by 25th)", km: "បុរេប្រទាន", get: (l) => n(l.net), sum: true, strong: true }, { k: "pay", en: "Pay", km: "របៀបបើក", get: (l) => (l.pay_method === "cash" ? "Cash" : `${l.bank}`) }];
  const tail = [
    { k: "gross", en: "Total", km: "សរុប", get: (l) => n(l.gross), sum: true, strong: true },
    { k: "ded", en: "Deductions", km: "កាត់", get: (l) => n((l.total_ded || 0) + (l.advance || 0)), sum: true, neg: true },
    { k: "net", en: "Net pay", km: "ប្រាក់ទទួល", get: (l) => n(l.net), sum: true, strong: true, net: true },
  ];
  const basicCol = { k: "basic", en: "Basic", km: "ប្រាក់ខែគោល", get: (l) => n(l.basic), sum: true };
  if (group === "indirect") return [...head, basicCol,
    { k: "travel", en: "Travel", km: "ធ្វើដំណើរ", get: (l) => n(l.alw_travel ?? l.transport), sum: true },
    { k: "meal", en: "Food", km: "អាហារ", get: (l) => n(l.alw_meal ?? l.meal), sum: true },
    { k: "phone", en: "Phone", km: "ទូរស័ព្ទ", get: (l) => n(l.alw_phone), sum: true },
    { k: "position", en: "Position", km: "មុខតំណែង", get: (l) => n(l.alw_position), sum: true },
    { k: "dorm", en: "Housing", km: "ស្នាក់នៅ", get: (l) => n(l.alw_dorm), sum: true },
    { k: "oth", en: "Other", km: "ផ្សេងៗ", get: (l) => n((l.gross || 0) - (l.basic || 0) - (l.alw_travel ?? l.transport ?? 0) - (l.alw_meal ?? l.meal ?? 0) - (l.alw_phone || 0) - (l.alw_position || 0) - (l.alw_dorm || 0)), sum: true, tip: "Seniority, skill, child, OT (OT-eligible titles only), incentive, bonus, retro" },
    ...tail];
  return [...head, basicCol,
    { k: "transport", en: "Transport / housing", km: "ធ្វើដំណើរ/ស្នាក់នៅ", get: (l) => n(l.transport), sum: true },
    { k: "meal", en: "Food", km: "អាហារ", get: (l) => n((l.meal || 0) + (l.rice || 0)), sum: true },
    { k: "att", en: "Attendance", km: "វត្តមាន", get: (l) => n(l.att_bonus), sum: true },
    { k: "sen", en: "Seniority", km: "អតីតភាព", get: (l) => n(l.seniority), sum: true },
    { k: "ot", en: "OT", km: "ម៉ោងបន្ថែម", get: (l) => n(l.ot_pay), sum: true },
    { k: "oth", en: "Other", km: "ផ្សេងៗ", get: (l) => n((l.other_allow || 0) + (l.one_time_bonus || 0) + (l.incentive || 0) + (l.retro_pay || 0)), sum: true, tip: "Position, skill, child allowances, incentive, one-time bonus, retro pay" },
    ...tail];
}

export function extendedCols(period, hasTeam, rate = 4100, alwKeys = null) {
  const head = [...NAME, ...(hasTeam ? [TEAM] : [])];
  if (period === "p1") return [...head,
    { k: "contract", en: "Contract basic", km: "ប្រាក់ខែគោល", get: (l) => n(l.basic), sum: true },
    { k: "hire", en: "Hired", km: "ចូលធ្វើការ", get: (l) => l.hire_date || "" },
    { k: "rule", en: "Rule", km: "គោលការណ៍", get: (l) => l.rule || "", tip: "Setting: fixed $ advance (default $100) or % of basic; nobody hired after the 15th gets it" },
    { k: "adv", en: "Advance (by 25th)", km: "បុរេប្រទាន", get: (l) => n(l.net), sum: true, strong: true },
    { k: "khr", en: "Advance KHR", km: "រៀល", get: (l) => l.net_khr || 0, sum: true },
    { k: "pay", en: "Pay", km: "របៀបបើក", get: (l) => (l.pay_method === "cash" ? "Cash" : `${l.bank} ${l.account}`) },
  ];
  const tosBaseKhr = (l) => Math.max(0, Math.round(((l.gross || 0) - (l.absence_ded || 0) - (l.late_ded || 0) - (l.unpaid_ded || 0) - (l.nssf_emp || 0)) * rate));
  return [...head,
    { k: "contract", en: "Contract basic", km: "ប្រាក់ខែគោល", get: (l) => n(l.contract), sum: true },
    { k: "days", en: "Days worked / base", km: "ថ្ងៃធ្វើការ", get: (l) => `${l.worked_days}/${l.base_days}`, tip: "Base 26 days (fewer when hired this month). Worked = base − absent days" },
    { k: "basic", en: "Basic for month", km: "ប្រាក់ខែគោលខែនេះ", get: (l) => n(l.basic), sum: true, tip: "Contract basic × days employed this month ÷ days in month (full month = contract basic)" },
    { k: "ot150h", en: "OT 150% h", km: "ម៉ោង150%", get: (l) => l.ot150_h || 0, sum: true },
    { k: "ot150", en: "OT 150% $", km: "ថ្លៃ150%", get: (l) => n(l.ot150), sum: true, tip: "hours × contract basic ÷ 208 × 1.5" },
    { k: "otsh", en: "Sun+Hol h", km: "ម៉ោងអាទិត្យ/បុណ្យ", get: (l) => (l.ot_sun_h || 0) + (l.ot_hol_h || 0), sum: true },
    { k: "ots", en: "Sun+Hol 200% $", km: "ថ្លៃ200%", get: (l) => n((l.ot_sun || 0) + (l.ot_hol || 0)), sum: true, tip: "hours × contract basic ÷ 208 × 2" },
    { k: "otnh", en: "Night h", km: "ម៉ោងយប់", get: (l) => l.ot_night_h || 0, sum: true },
    { k: "otn", en: "Night 200% $", km: "ថ្លៃយប់", get: (l) => n(l.ot_night), sum: true, tip: "hours × contract basic ÷ 208 × 2" },
    { k: "otr", en: "OT rate /h", km: "អត្រា/ម៉ោង", get: (l) => otRate(l, 1.5), tip: "150% rate = contract basic ÷ 208 × 1.5" },
    { k: "ot", en: "OT total", km: "ម៉ោងបន្ថែមសរុប", get: (l) => n(l.ot_pay), sum: true },
    { k: "att", en: "Attendance bonus", km: "រង្វាន់វត្តមាន", get: (l) => n(l.att_bonus), sum: true, tip: "Paid when 0 absent days and under 30 late minutes" },
    { k: "sen", en: "Seniority", km: "អតីតភាព", get: (l) => n(l.seniority), sum: true },
    ...(alwKeys ? alwKeys.filter((k) => k !== "attendance" && k !== "seniority").map((k) => ({ k: `alw_${k}`, en: (ALW_LABEL[k] || [k])[0], km: (ALW_LABEL[k] || ["", ""])[1], get: (l) => n(l[`alw_${k}`]), sum: true, tip: k === "ot_meal" ? "$ per OT day (OT hours ÷ 2, rounded up)" : "From the job title's Pay & benefits profile (HR Settings)" }))
      : [
        { k: "transport", en: "Travel / housing", km: "ធ្វើដំណើរ/ស្នាក់នៅ", get: (l) => n(l.transport), sum: true },
        { k: "meal", en: "Food", km: "អាហារ", get: (l) => n(l.meal), sum: true },
        { k: "rice", en: "Rice", km: "អង្ករ", get: (l) => n(l.rice), sum: true },
        { k: "oa", en: "Other allowance", km: "ប្រាក់ឧបត្ថម្ភផ្សេង", get: (l) => n(l.other_allow), sum: true },
      ]),
    { k: "bonus", en: "One-time bonus", km: "រង្វាន់ម្ដង", get: (l) => n(l.one_time_bonus), sum: true },
    { k: "incentive", en: "Incentive", km: "ប្រាក់លើកទឹកចិត្ត", get: (l) => n(l.incentive ?? l.alw_incentive), sum: true, tip: "Released / paid incentives of the month: line incentive + special allowances (Incentive page)" },
    { k: "retro", en: "Retro pay", km: "ប្រាក់ខែបង្គ្រប់", get: (l) => n(l.retro_pay), sum: true, tip: "retro hours × contract basic ÷ 208" },
    { k: "gross", en: "Gross", km: "ប្រាក់សរុប", get: (l) => n(l.gross), sum: true, strong: true, tip: "Basic for month + OT + all allowances + bonus + incentive + retro" },
    { k: "abs", en: "Absence", km: "អវត្តមាន", get: (l) => n(l.absence_ded), sum: true, neg: true, tip: "absent days × contract basic ÷ 26 — not used once HR has confirmed the hours (they include absent days)" },
    { k: "hrc", en: "HR-confirmed hours", km: "ម៉ោងកាត់ HR បញ្ជាក់", get: (l) => (l.att_confirm === "confirmed" ? `✓ ${l.ded_h_confirmed} h` : l.att_confirm === "awaiting" ? `awaiting HR confirm (${l.possible_ded_h || 0} h possible)` : "demo"), tip: "Attendance Hub: HR confirms each department's late / early-out / not-paid-pass hours (they include absent days). Only confirmed hours are deducted" },
    { k: "late", en: "Late / early", km: "យឺត/ចេញមុន", get: (l) => n(l.late_ded), sum: true, neg: true, tip: "HR-confirmed hours × contract basic ÷ 208 (scan attendance); nothing until HR confirms. Demo months: minutes ÷ 60 × basic ÷ 208" },
    { k: "uh", en: "Unpaid hours", km: "ម៉ោងគ្មានប្រាក់", get: (l) => n(l.unpaid_ded), sum: true, neg: true },
    { k: "ul", en: "Unpaid leave", km: "ច្បាប់គ្មានប្រាក់", get: (l) => n(l.unpaid_leave_ded), sum: true, neg: true, tip: "unpaid leave days (Leave app) × contract basic ÷ 26" },
    { k: "nssfb", en: "NSSF base ៛", km: "មូលដ្ឋាន ប.ស.ស", get: (l) => l.nssf_wage_khr || 0, sum: true, tip: "Wage after absence in KHR, held between ៛600,000 and ៛1,500,000 (Prakas 234, from Nov 2026)" },
    { k: "nssf", en: "NSSF 2%*", km: "ប.ស.ស", get: (l) => n(l.nssf_emp), sum: true, neg: true, tip: "NSSF base × 2% ÷ rate — employee pension share, to confirm" },
    { k: "tosb", en: "TOS base ៛", km: "មូលដ្ឋានពន្ធ", get: (l) => tosBaseKhr(l), sum: true, tip: "(gross − absence − late − unpaid − NSSF) × rate" },
    { k: "tos", en: "TOS", km: "ពន្ធប្រាក់ខែ", get: (l) => n(l.tos), sum: true, neg: true, tip: "TOS bands 0/5/10/15/20% on the TOS base (same as the TOS page), rounded to ៛100, ÷ rate" },
    { k: "union", en: "Union / other", km: "សហជីព/ផ្សេង", get: (l) => n((l.union_fees || 0) + (l.other_ded || 0)), sum: true, neg: true },
    { k: "ded", en: "Total deductions", km: "កាត់សរុប", get: (l) => n(l.total_ded), sum: true, neg: true },
    ...(period === "p2" ? [{ k: "adv", en: "Advance (paid 25th)", km: "បុរេប្រទាន", get: (l) => n(l.advance), sum: true, neg: true, tip: "The $100 advance paid by the 25th (+ any mid-month advance)" }]
      : [{ k: "adv", en: "Mid-month advance", km: "បុរេប្រទាន", get: (l) => n(l.advance), sum: true, neg: true }]),
    { k: "net", en: "Net", km: "ប្រាក់ទទួល", get: (l) => n(l.net), sum: true, strong: true, net: true, tip: "Gross − total deductions − advance" },
    { k: "khr", en: "Net KHR", km: "រៀល", get: (l) => l.net_khr || 0, sum: true },
    { k: "pay", en: "Pay", km: "របៀបបើក", get: (l) => (l.pay_method === "cash" ? "Cash" : `${l.bank} ${l.account}`) },
  ];
}

export function colTotals(cols, lines) {
  return cols.map((c) => (c.sum ? n(lines.reduce((s, l, i) => s + (Number(c.get(l, i)) || 0), 0)) : ""));
}
export const fmtCell = (v, c) => (typeof v === "number" && c.k !== "no" && !/h$/.test(c.k) && c.k !== "khr" && c.k !== "nssfb" && c.k !== "tosb" ? v.toFixed(2) : typeof v === "number" && (c.k === "khr" || c.k === "nssfb" || c.k === "tosb") ? v.toLocaleString("en-US") : v);

const title = (o) => `${o.section} · ${GROUP_LABEL[o.group]} payroll · ${PERIOD_LABEL[o.period]} · ${ymLabel(o.ym)}`;

/** Excel download (.xlsx). o = { section, group, period, ym, view, cols, lines } */
export async function downloadXlsx(o) {
  const XLSX = await import("xlsx");
  const rows = [
    [COMPANY], [title(o)], [`${o.view === "ext" ? "Extended" : "Simple"} view · ${o.lines.length} people · demo data`], [],
    o.cols.map((c) => c.en),
    ...o.lines.map((l, i) => o.cols.map((c) => c.get(l, i))),
    o.cols.map((c, i) => (i === 1 ? "TOTAL" : c.sum ? colTotals([c], o.lines)[0] : "")),
  ];
  if (o.view === "ext") { rows.push([]); o.cols.filter((c) => c.tip).forEach((c) => rows.push([`${c.en}: ${c.tip}`])); }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = o.cols.map((c) => ({ wch: c.k === "name" ? 22 : c.k === "title" ? 20 : Math.max(9, c.en.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, o.section.slice(0, 28).replace(/[\\/?*[\]:]/g, " "));
  XLSX.writeFile(wb, `payroll-${o.ym}-${o.period}-${o.section.replace(/\W+/g, "-")}-${o.view}.xlsx`);
}

/** PDF: landscape print layout (browser print → Save as PDF). */
export function printPdf(o) {
  const esc = (s) => String(s ?? "").replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch]));
  const tot = colTotals(o.cols, o.lines);
  const small = o.cols.length > 16;
  const w = window.open("", "_blank");
  if (!w) { alert("Allow pop-ups to print."); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title(o))}</title><style>
    @page{size:A4 landscape;margin:10mm}body{font:${small ? 8 : 10}px system-ui,sans-serif;color:#111;margin:0}
    h1{font-size:14px;margin:0}.sub{font-size:11px;margin:2px 0 8px;color:#333}
    table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:2px 3px;white-space:nowrap}
    th{background:#eef2ff;font-size:${small ? 7 : 9}px;text-align:center}td.n{text-align:right}tr.t td{font-weight:bold;background:#f3f4f6}
    .km{display:block;font-weight:normal;color:#555}.f{margin-top:6px;font-size:8px;color:#444}.sig{margin-top:18px;display:flex;gap:60px;font-size:10px}
  </style></head><body>
    <h1>${esc(COMPANY)}</h1><div class="sub"><b>${esc(title(o))}</b> · ${o.view === "ext" ? "Extended" : "Simple"} view · ${o.lines.length} people · printed ${new Date().toISOString().slice(0, 10)}</div>
    <table><thead><tr>${o.cols.map((c) => `<th><span class="km">${esc(c.km)}</span>${esc(c.en)}</th>`).join("")}</tr></thead><tbody>
    ${o.lines.map((l, i) => `<tr>${o.cols.map((c) => { const v = c.get(l, i); return `<td class="${typeof v === "number" ? "n" : ""}">${esc(fmtCell(v, c))}</td>`; }).join("")}</tr>`).join("")}
    <tr class="t">${o.cols.map((c, i) => `<td class="n">${i === 1 ? "TOTAL" : esc(fmtCell(tot[i], c))}</td>`).join("")}</tr></tbody></table>
    ${o.view === "ext" ? `<div class="f">${o.cols.filter((c) => c.tip).map((c) => `<b>${esc(c.en)}</b>: ${esc(c.tip)}`).join(" · ")}</div>` : ""}
    <div class="sig"><span>Prepared: ____________</span><span>Checked: ____________</span><span>Approved: ____________</span></div>
    <script>setTimeout(()=>print(),300)</script></body></html>`);
  w.document.close();
}
