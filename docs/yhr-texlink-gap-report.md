# YHR: TexLink real system vs yaikh.com demo — gap report

16 Dec 2026. I surveyed tl.yaikh.com Admin Hub read-only: nothing was saved, approved or downloaded.
No real names, salaries or IDs were copied; only structure.
Demo = yaikh.com/experience (TEST FACTORY CO LTD). Real multi-unit build = mac.tl (M4).

Status legend:
- **have**: the demo already covers it.
- **better**: the demo is ahead of TexLink.
- **missing**: a gap.
- **built today**: closed in commit 439c33ef.

## Admin Hub map (TexLink)

| Tab | Tiles |
|---|---|
| People Management (password-protected tab) | Recruitment · Resign Requests · Employee Center · Training Management · Contract Center · Bulk Operations Hub · ID Card Hub · Face ID Center · Employee Warning · Performance Evaluation · AI Cam |
| Team (supervisor) | Team Leave Approvals · Team OT Approvals · Team Contract Renewals · Team Resign Approvals · Team Attendance · Apply Team Leave |
| Time & Attendance | Attendance Hub · Attendance Review Center · OT Management · Leave Management · Manage AL Balance · Working Schedule |
| Payroll & Finance | Payroll · Payroll Approval · Benefit & Deduction Entry · NSSF Management |
| Report Hub | Report (Employee Center / Payroll / Attendance report templates EP01–EP05) |
| Tools & Setup | Public Holiday · Activity Hub · Job Post · YHR Settings · Approval Settings · Structure Management |

## Function by function

| TexLink function | What it does | Demo status | Action |
|---|---|---|---|
| Recruitment | Applications and onboarding list | **better**: recruitment.js has job posts, candidates, pipeline and HR PA | none |
| Resign Requests (+ Team Resign Approvals) | Request → approval → exit date | **better**: resign.js has a dashboard by reason, department and province, plus confidential harassment cases | Optional: supervisor approval step (TexLink: Resign Approver rule, 2 steps). For M4. |
| Employee Center | Detailed employee records | **have**: My Team + Onboarding 13-tab induction | none |
| Contract Center + Team Contract Renewals | Contract list, renewals, print/history, supervisor decides renewals | **have**: contracts.js, with calendar, HR + head confirm | none |
| Training Management | Courses and classes | Out of my scope: the Training Record fork has it | — |
| Bulk Operations Hub | Pick people → apply leave / add attendance / update profile / replace supervisor, review before save | **missing** | Good idea. Build a "Bulk actions" button on My Team. M4. |
| ID Card Hub | Secure ID cards | **missing** | Later (ID card print from induction photo). |
| Face ID Center | Face registration synced to cameras | **have**: hr-face-machines, hr-cctv | none |
| Employee Warning | Verbal → 1st → 2nd → final written → suspension, letter on letterhead | **missing** | Worth adding: warning letters feed Resign reasons and Performance. M4 first. |
| Performance Evaluation | Pick person → form → records / print | **missing** | Later; links to the Benefit Profile "performance increase". |
| Attendance Hub | Daily logs: morning/evening in-out, OT, flexi, weekly hours, AL accrued/taken/available, approved OT breakdown (130/150/200%, Sat/Sun/Holiday) | **have** (checklist-attendance, my-attendance), but demo data uses real TexLink names | Replace the names in checklist-attendance.js / my-attendance.js with fake names. |
| Attendance Review Center | Missed-scan requests and employee self-approval of attendance before payroll | **missing** | Payroll gate: "employees approve their month before payroll", with an HR bypass. Payroll fork / M4. |
| OT Management | Pending / approved / rejected, approval progress | partly (HR PA) | GM escalation rule: 4+ h, weekends, holidays. M4. |
| Leave Management + Manage AL Balance | Requests; balance = accrued + adjustments − deductions − taken − paid out | **have**: YHR Leave shipped today (a85fe58c) | Check the AL formula columns match. |
| Working Schedule | Date-range overrides of the attendance rule (pregnancy, breastfeeding) | **missing** | Small: add to HR Settings → shifts. |
| **Payroll** (generate) | Month + period (Advance 25th / Final 10th / Termination / Resignation) + NSSF rate + scope → batch | Payroll fork owns it | Findings sent to the Payroll fork. |
| **Payroll review** | KPI cards, compact columns, every pay column, row → payslip drawer, HR Verify, Print, Export Excel/email | Payroll fork | Same. |
| **Payroll Approval** | HR verify → HR supervisor → Finance (→ GM sign-off), return, payment history, bulk pay | Payroll fork | Same. |
| **Payslip** | Header, ID block, Earnings (basic, 5 OT kinds, attendance / full attendance, lunch, transport, child, group, living, comm, other, one-time, retro, meeting, maternity, AL payout/refund, severance) and Deductions (pension, absence, union 1–3, advance, tax, other), net $ + ៛ + rate | **have**: the payslip fork shipped the full layout (c246cff1) | TexLink bugs avoided: print vs drawer show different lines; half-month "23/13" days. |
| **Benefit & Deduction Entry** | Manual adjustments (bonus, retro hours, mid-month advance, other / manual deduction, union fees) + contract benefits (global default vs personal) | **built today**: /dashboard/hr-benefit-deduction | Contract benefits are edited only in Benefit Profile (TexLink edits them in two places). |
| **NSSF Management** | Registered / unregistered staff with NSSF no.; monthly payroll NSSF (staff, USD, rate, KHR, Pending/Paid, receipt); exchange-rate tab; NSSF portal link | **built today**: /dashboard/nssf (old mock had real names) | Adds the 3-day registration flag, due/overdue on the 15th, per-person breakdown and a link to the NSSF agent. |
| Report Hub | EP01 listing, EP02 no bank account, EP03 with photo, EP04 headcount summary, EP05 headcount movement; choose columns | partly (CSV on each page) | "EP02 no bank account" and "EP05 movement" are useful. M4 report pack. |
| Public Holiday | Holiday list | **have**: shared HR holiday list (854eb13b) | none |
| Activity Hub | Company events and news | elsewhere (events) | none |
| Job Post | Publish vacancies | **have**: recruitment job posts | none |
| YHR Settings | Attendance (hours vs norm-based pay, employee approval, review center, GM OT escalation, clock-in cutoffs, shift rules, OT rates, camera) · Payroll & Law (USD→KHR rate, engine, NSSF & tax caps, allowances, OT meal rates, severance, meeting pay) · Security; change history (198) | **have**: hr-settings.js | Add a "change history" log and the Payroll & Law section. M4. |
| Approval Settings | Rules per request type (leave, OT, temp worker, performance, missed hours, resignation, payroll), approver overrides, user access | **missing** as a screen | One "Approval flows" screen in HR Settings would serve every YHR module. M4. |
| Structure Management | Departments, sections, positions | **have**: hr-departments + Direct/Indirect | none |

## Law check (NSSF)

- From the **November 2026** contribution period, the contributable wage is **KHR 600,000–1,500,000**. Before that it was 400,000–1,200,000. Source: Prakas 234 of 19 Oct 2026 and NSSF Notification 3135/26.
- Pension is 2% employee + 2% employer, rising to 8% in total from Oct 2027.
- Occupational risk 0.8% and health care 2.6% are employer only.
- TexLink's NSSF figure is correct (2% × 1,500,000).
- The header comment in `yaikh-com/app/api/nssf-contributions/route.ts` quotes wrong rates (1.3% / 3.4%). The code that calculates now uses the right ones.

Sources: [KPMG](https://kpmg.com/kh/en/insights/2026/11/new-minimum-and-ceiling-contributory-wages-under-social-security.html), [Tilleke](https://www.tilleke.com/insights/cambodia-revises-base-wage-levels-for-social-security-fund-contributions), [Tilleke pension](https://www.tilleke.com/insights/cambodia-begins-implementation-of-national-pension-scheme/).

## Clean-up found

These demo files still contain **real TexLink staff names** in their fallback data:
- yhr/payroll.js (the Payroll fork is replacing it)
- yhr/checklist-attendance.js
- yhr/my-attendance.js
- yhr/canteen.js (tile removed, file still there)

Replace them with fake names before the 18 Dec workshop.
