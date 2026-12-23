# HR Compliance Hub: developer notes

**Status:** prototype, live at yaikh.com/experience/dashboard/hr-compliance-hub (tile: YHR, after Visa and Work Permit; the separate FWCMS and LACMS tiles were removed on 23 Dec 2026).
**Data:**
- **Legal Documents:** real public documents since 23 Dec 2026. The list is not complete and is not legal advice. What is missing or not confirmed: [hr-legal-documents-open-items.md](hr-legal-documents-open-items.md).
- **Deadlines and Expiry Tracker:** sample data only, with fake names. No official deadlines.

This note lists what a developer must do to connect the page to the real YHR system and keep real data safely.

---

## 1. What exists today

| Part | Where |
|---|---|
| Page (React) | `yaikh-dashboard/src/yhr/hr-compliance-hub.js` |
| Tile | `yaikh-dashboard/src/yhr/index.js` (entry "HR Compliance Hub", icon `Scale`, green→lime) |
| Route | `App.js` → `/dashboard/hr-compliance-hub` |
| Records API | `yaikh-com/app/api/hr-compliance-hub/route.ts`: GET / POST / PATCH / DELETE, plus POST `{action:"reset"}` |
| File API | `yaikh-com/app/api/hr-compliance-hub/file/route.ts`: upload / view / `?dl=1` download (GridFS bucket `hr_compliance_files`, 10 MB, PDF/DOCX/XLSX/JPG/PNG) |
| Legal documents list | `yaikh-com/lib/hr-legal-docs.json` (source links, status, source check, date checked) |
| Store | Mongo collection `hr_compliance_hub` (one collection, `kind` = `doc`, `deadline` or `expiry`); reset backups go to `hr_compliance_hub_backups` |
| HR PA | `chatbot/HR-PA/hr-skills.js` → `complianceHubSkill`, which answers "what's due / overdue / expiring" from the same API; `chatbot/HR-PA/legal-docs-skill.js` answers "find the Prakas on …" from the list only and never sends law answers to the AI model |
| Translations | `translate/siteTranslationsHCH.json` (EN → km, zh, vi, tl, ms) |

Alert rules are in the page (`deadlineState`, `expiryLevel`):
- **Deadlines:** overdue (red) and due within 30 days (amber).
- **Expiry:** expired, then within 30, 60 and 90 days.

"Today" means Asia/Phnom_Penh.

**Updating the legal documents list**
1. Open the source yourself, then edit `yaikh-com/lib/hr-legal-docs.json`. Use `confirm: "official"` only for a government source, and `status` other than `not_checked` only when a source says so.
2. Set `checked` to the day you opened the source.
3. Raise `SEED_VERSION` in `route.ts`. The next page load backs up all records to `hr_compliance_hub_backups`, then refreshes only the list.
4. Documents added by HR (`origin: "hr"`), deadlines and expiry rows are not touched. The list itself (`origin: "research"`) is read-only on the page and in the API.

---

## 2. What to connect for real

### a. Employee master and document expiry fields (YHR)
- Remove the hand-typed **Expiry Tracker** rows. Read the expiry dates from the employee records that already exist:
  - passport and visa: Visa and Work Permit module (`hr-visas`);
  - work permit: FWCMS records;
  - contract end date: Employee Profile / contracts.
- Make the tracker **read-only** with a link to the source record, so each date is entered once only, in the employee file.
- Key each row by the real `employee_id`, not by name. Show the document number masked (last 4 digits).

### b. File storage
- Uploads currently go to a demo GridFS bucket. For production:
  - use the company's own file store (GridFS on the production Mongo, or S3/R2), with a per-company folder;
  - check the type and size on upload (this part is already done);
  - add a virus scan;
  - keep old versions when a document is replaced;
  - never serve files publicly: View/Download must check the user's session.

### c. Deadline store
- Keep a `compliance_deadlines` collection with these fields:
  - `companyCode`, `title`, `system`, `due`, `owner_user_id`, `done`, `done_at`, `done_by`;
  - `repeat` (none / monthly / yearly);
  - `source` (manual or imported).
- HR enters the official deadlines themselves from the ministry notices. **Do not hard-code legal dates in code.**
- For repeating deadlines, create the next one automatically when the current one is marked done.

### d. Notifications for 90 / 60 / 30 days
- Run a daily job at 07:00 Phnom Penh time that finds:
  - expiries crossing 90, 60 or 30 days, or already expired;
  - deadlines due within 30 days, or overdue.
- Send each alert **once per level**: store `alerted_90`, `alerted_60` and so on, so nobody gets the same alert every day.
- Channels: the in-app HR PA task list first, then email or Telegram to the HR owner.
- The HR PA skill already reads the same data. Point it at the real API.

### e. Roles and permissions
| Role | Can do |
|---|---|
| HR Manager | Everything, including delete and Reset |
| HR Staff | Add and edit documents and deadlines, upload files, mark deadlines done |
| Line manager | View expiry alerts for their own team only |
| Auditor | Read-only, including file download |

- **Remove "Reset demo"** in production.
- Every API call must check the role on the server, not only hide buttons in the page.

### f. Audit log
- Write one row per change to `compliance_audit` with:
  - who, when, action (create / edit / delete / upload / download / mark done), the record id, and the before/after values;
  - the IP address and device.
- Do not delete records: use a soft delete (`deleted_at`) so the log can still show them.
- Add a "History" view for each record.

### g. Replace the sample data
- Every seeded deadline and expiry record has `sample: true`, and the page shows a "Sample data" badge.
- To go live:
  1. turn off the seed (`SEED_VERSION` / `__meta` in route.ts);
  2. delete the `sample: true` rows, after taking a backup;
  3. hide the badge and the prototype banner when there are no sample rows.
- The ministry links (FWCMS, LACMS, SICMS) are plain links only. **Do not log in to or scrape the government portals.**

### h. Multi-company (must have)
- Add `companyCode` to every record, file and audit row.
- Filter every query by the signed-in user's company. The demo has a single company only.

---

## 3. Suggested order of work
1. `companyCode`, sign-in and roles on the API.
2. Audit log.
3. Read expiry dates from YHR (Visa/Work Permit, Employee Profile, contracts).
4. Production file store.
5. Daily alert job (90/60/30) to the HR PA, email and Telegram.
6. Remove the seed and Reset, then load the real deadlines entered by HR.
