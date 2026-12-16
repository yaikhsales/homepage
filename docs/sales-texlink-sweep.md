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
