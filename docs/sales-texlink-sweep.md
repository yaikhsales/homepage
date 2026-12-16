# Sales module — TexLink sweep → Yaikh demo map

Swept 2026-12-17, **read-only**, at tl.yaikh.com/salesmanagement. Only the structure was recorded: no real clients, values, invoice numbers or people.
Demo: yaikh.com/experience → Administration → Accountant → **Sales** tile → `/dashboard/sales` (TEST FACTORY CO LTD, fake clients).

TexLink sells software functions on subscription. The demo adapts the same flow to a garment factory: buyers, CMT/FOB programs, and services priced per piece.

## Map: TexLink topic → demo page

| # | Group | TexLink topic (route) | Demo page | What the demo adds / fixes |
|---|---|---|---|---|
| 1 | Dashboards | Overview `/salesmanagement/overview` | `/dashboard/sales/overview` | KPIs (collected, accounts, average invoice, run-rate, forecast); 2026–2029 Q1–Q4 forecast by main client, which expands to its group clients; Quarterly/Monthly; vs last year (CAGR in the 4-year view); CSV |
| 2 | Dashboards | Reports `/salesmanagement/reports` | `/dashboard/sales/reports` | Income = actual invoiced to date + forecast after; sales costs; net and margin; best month; client × year table, each year opens to months; monthly bars; CSV |
| 3 | Clients | Customer `/clients/customer` | `…/clients?tab=customers` | Income/Expense/Both filter; Persons, Bank and View pop-ups; Add customer |
| 4 | Clients | Main clients `/clients/individual` | `…/clients?tab=main` | KPIs; sort; Active/Pending filter; click a row → client card with its invoices, deals and groups (fixes TexLink's many "Not linked" rows) |
| 5 | Clients | Group clients `/clients/group` | `…/clients?tab=group` | Grouped under the main client, with scope and share |
| 6 | Pipeline | Sale requests `/activities/request` | `…/pipeline?tab=requests` | Status cards (New / Reviewing / Approved / Rejected / Closed); inline status; New request |
| 7 | Pipeline | Meetings `/activities/meeting` | `…/pipeline?tab=meetings` | Scheduled / Completed / Rescheduled / Cancelled; record the outcome; New meeting |
| 8 | Pipeline | Follow-ups `/activities/follow-up` | `…/pipeline?tab=followups` | Pending / Overdue / Done / Skipped, with overdue computed from the date. TexLink's page was empty; the demo has 12 |
| 9 | Pipeline | Sales process `/process` | `…/pipeline?tab=process` | Stage cards with value; weighted pipeline; each deal opens to its timeline (presentations, samples, order items, invoices, payments, contracts, notes); change stage; add a note; Add new sale |
| 10 | Contracts | Customer contracts | `…/contracts?tab=customer` | View/print; Mark signed |
| 11 | Contracts | Contract generate | `…/contracts?tab=generate` | Pick a template → pick a client (fields prefill) → live preview with missing fields highlighted → Print, Save draft or Save as signed |
| 12 | Contracts | Contract templates | `…/contracts?tab=templates` | NDA, Manufacturing Supply Agreement and PO Terms, each with its field list |
| 13 | Contracts | System functions & packages | `…/contracts?tab=packages` | Becomes **Services & packages**: CMT/FOB/wash/print per piece; packages bundle the services |
| 14 | Finance | Sales records `/finance/records` | `…/finance?tab=records` | Collected income in one table (fewer clicks than TexLink); invoice pop-up; CSV |
| 15 | Finance | E-invoice income `/einvoice/income` | `…/finance?tab=invoices` | Status chips; Record payment (sets paid, balance and status); printable invoice |
| 16 | Finance | Invoice reminders `/finance/reminders` | `…/finance?tab=reminders` | Billing calendar month grid; Overdue list with Pay; due in 30 days; contracts up for renewal |
| 17 | Finance | Sales expenses `/finance/expenses` | `…/finance?tab=expenses` | KPIs; year/month/category/status filters; by-category bars; pending → paid; Add expense; CSV |
| + | — | Calendar `/salesmanagement/calendar` | `/dashboard/sales/calendar` | 10 event types with counts; year chips; Month/List views; click an event → open its record |

## Landing `/dashboard/sales`
- Today strip: new requests, meetings in 7 days, overdue follow-ups, overdue invoices.
- Dashboards: Overview (dark card) and Reports.
- 4 work areas with topic chips and counts, plus a Sales calendar button.
- One top bar only: no in-page back arrow, camera or report buttons.
- The back map sends `/dashboard/sales/x` → `/dashboard/sales`.

## Sales PA
- The module opens with its own **Sales PA** (`sales-bot`, the Agent Collective Sales agent), not i Accounting.
- Starters: Sales today, Overdue invoices, Pipeline by stage, Forecast 2027, Top clients 2026, Follow-ups due, Meetings this week.
- Every answer is computed from `/api/sales` (no outside AI). Its routes are in `chatbot/sales-pa.js`.

## API `/api/sales` (yaikh-com/app/api/sales/route.ts, seed in lib/sales.ts)
- `GET`: every collection plus `today` and `team`. It seeds on first use; `sales_meta` holds the seed lock.
- `POST {kind, item}`: create a requests / meetings / followups / deals / contracts / customers / products / packages / expenses record. Fields are whitelisted and statuses checked. The number is auto-assigned (SR-2026-012…).
- `PATCH {kind, no, set}`: update a record. For invoices, `{pay:{amount,date,method}}` records a payment. For deals, `{note}` adds a note to the timeline.
- Collections: `sales_clients, sales_customers, sales_requests, sales_meetings, sales_followups, sales_deals, sales_templates, sales_contracts, sales_products, sales_packages, sales_invoices, sales_expenses`.
- Seed: 12 main + 13 group clients, 15 customers, 11 requests, 10 meetings, 12 follow-ups, 30 deals, 3 templates, 7 contracts, 12 services, 4 packages, 132 invoices for 2026 (≈$10.8M), 59 expenses, and the 2026–2029 forecast.

---

# Sales — Part 1 Sales Force + Part 2 Contracting & Subscriptions (Gamini 2026-12-17)

The landing `/dashboard/sales` now has two main parts. Below them sit the dashboards and the sales desk (the 17 topics above).

## Part 1 · Sales Force `/dashboard/sales/force?tab=board|list|meetings|domains|billing`
Each prospect company moves through 5 stages. When a stage is complete, the client card moves it to the next one with "Stage n complete → move to …".

| # | Stage | What is recorded |
|---|---|---|
| 1 | First contact | Source: direct / event / referral (with the referring client's code); date; channel; contact person; owner; notes; next step |
| 2 | First presentation | Meeting (date, time, place or online, attendees) → **recorded** (same recorder and M4 pipeline as the YHR interview) → point-by-point notes in km/en/zh → follow-ups (owner, due, open → complete) |
| 3 | Demo / hands-on (meeting 3) | Same as stage 2 |
| 4 | Test demo released | `<company>.yaikh.com` (a record only, no DNS); status requested / issued / active / expired; issued date; test period; users invited; case notes |
| 5 | Billing & payment | Invoices from IEWS (demo: `IEWS-INV-…`, "Source: IEWS (demo)"). Accounting records the payment → receipt `RC-…` → the timeline ends with **Payment received ✓** |

- Board: 5 columns with counts, plus KPIs (companies, meetings in 7 days, live test domains, monthly subscriptions).
- Client card: the whole timeline across the 5 stages, plus NDA status and the client's contracts.

## Part 2 · Contracting & Subscriptions `/dashboard/sales/contracting?tab=contracts|institutional|renewals|subscriptions`
- **Sales contracts:** NDA first, then the system sales contract. There are 3 types:
  - **direct** sale;
  - **intermediary** — a partner builds on our foundation and brings its own clients, listed as `sub_clients`;
  - **custom** — a system built for and owned by the client, plus a maintenance contract (`setup_fee`).
  - Fields: no., type, client, NDA status/date, sent, signed, start/end, fee/mo, value, payment terms, status (draft / sent / signed / active / expiring / expired / renewed), doc (placeholder), notes.
- **Institutional & MOUs** (not sales): party, type (Partnership / MOU / Vendor / Data centre), signed, expiry, renewal due, owner, status, notes. The demo uses generic parties only ("AI Model Provider (demo)", "Ministry Partner A (demo MOU)", and so on).
- **Renewals:** every contract and MOU end date, with alerts at expired / ≤30 / ≤60 / ≤90 days.
- **Subscriptions** (derived): plan, fee, cycle, next due, last paid, and state paid / unpaid / overdue from the IEWS invoices. Expiring and unpaid come first.

## API `/api/sales/force` (yaikh-com/app/api/sales/force/route.ts · seed lib/sales-force.ts, SF_SEED_VERSION)
- `GET` → `{ok, today, team, stages, companies, meetings, invoices, contracts, institutional}`. It seeds on first use; when the version goes up it backs up the old data to `sales_bak_sf_v<n>_*`.
- `POST {kind, item}`, where kind is one of:
  - `companies`: new first contact, number SF-nnn;
  - `meetings`: SFM-yyyy-nnn;
  - `contracts`: CT-yyyy-nnn;
  - `institutional`: INS-nnn.
- `PATCH {kind:"companies", no, advance:true}` moves the company to the next stage; stage 4 creates the `<sub>.yaikh.com` record.
- `PATCH {kind:"companies", no, set:{nda_status, first_contact:{…}, domain:{status, users_invited, test_to, note}, owner}}`
- `PATCH {kind:"meetings", no, set:{date,time,place,status,notes}}`. Follow-ups: `{followup:{task,owner,due}}` adds one; `{fno, fstatus}` changes its status.
- `PATCH {kind:"invoices", no, pay:{amount,date,method}}`: Accounting records the payment → receipt, and `stage_done.billing` is set.
- `PATCH {kind:"contracts"|"institutional", no, set:{status, start, end, fee_mo, value, notes …}}`
- Recording:
  - `POST /api/sales/force/audio` (multipart no, consent, file) → file store `sales/meetings/…`, then queued on the M4 when `INTERVIEW_AI_ENABLED=1`.
  - The M4 call is the interview endpoint, with `{interviewId: SFM-…, kind: "sales-meeting", audioUrl (1-h signed /api/sales/force/audio), role, langs:[km,en,zh]}`.
  - `GET /api/sales/force/ai?no=` polls. The answer may be `{summary:[{km,en,zh}]}` or the interview `{sections:[{points:[{q,a}]}]}` shape; the `a` of each point becomes a summary line.
- Collections: `sales_sf_companies, sales_sf_meetings, sales_sf_invoices, sales_sf_contracts, sales_sf_institutional`, plus meta `sales_meta` (`sf-seed`).
- Demo seed:
  - 35 fake companies: 7 / 6 / 5 / 6 / 11 by stage.
  - 50 meetings.
  - 118 invoices, $20.7k–26.1k a month.
  - 18 contracts: 15 direct, 1 intermediary with 3 sub-clients, 2 custom.
  - 6 institutional agreements.
- Sales PA quick questions: Meetings this week · Follow-ups due · Demos expiring · NDAs pending · Contracts expiring · Unpaid subscriptions.

## One data set (2026-12-17, seed v3)

Sales Overview, Sales Reports, the sales desk (Clients, Pipeline, Contracts, Billing & Finance, Calendar) and the Sales PA
now read the same records as Sales Force and Subscriptions: 35 companies (`sales_sf_companies`), the IEWS invoices
(`sales_sf_invoices`, $276.4k invoiced in 2026, $26.1k a month now), meetings + follow-ups and contracts.

- `lib/sales-view.ts` turns the Sales Force records into the desk shape: clients (paying = active, test = pending,
  earlier = prospect; partner sub-clients = group rows), invoices, meetings, follow-ups, deals (one per company,
  stage keys lead/quotation/sampling/negotiation/won = contact/presentation/demo/test/billing), contracts (NDAs + system contracts).
- Forecast: 2026 = actual invoiced; 2027+ = plan fee × 3 a quarter (+4 % a year from 2028); pipeline companies add
  fee × chance of signing from the quarter they could start.
- `lib/sales.ts` (SALES_SEED_VERSION 3) seeds only the desk extras: quote requests, sales costs (~$24k/yr), vendors,
  templates (NDA, System Sales Contract, Custom + Maintenance), modules and plans. The garment-buyer demo (v1/v2) was
  copied to `sales_bak_v2_*` before the reseed.
- Desk edits of Sales Force rows (pay an invoice, follow-up done, meeting outcome, deal stage, NDA/contract signed)
  are written to the Sales Force records by `/api/sales` PATCH.
