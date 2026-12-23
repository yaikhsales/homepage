# HR Compliance Hub: developer notes

**Status:** prototype, live at yaikh.com/experience/dashboard/hr-compliance-hub (tile: YHR, after Visa and Work Permit; the separate FWCMS and LACMS tiles were removed on 23 Dec 2026).
**Data:**
- **Legal Documents:** real public documents since 23 Dec 2026. The list is not complete and is not legal advice. What is missing or not confirmed: [hr-legal-documents-open-items.md](hr-legal-documents-open-items.md).
- **Deadlines and Expiry Tracker:** sample data only. Rows with "Open task" come from Ministry Tasks and from the demo employee records (section 1b).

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

## 1b. Ministry Tasks (LACMS, FWCMS, SICMS)

One section, one tab per ministry system. It prepares and records the work. **It never signs in to, calls or submits anything to a ministry system.**

| Part | Where |
|---|---|
| Menu: tasks, steps, documents, fees, times, sources | `yaikh-com/lib/ministry-menu.json`. **Correct the menu here only.** |
| Rules and store | `yaikh-com/lib/ministry-tasks.ts`, `ministry-files.ts` (GridFS bucket `ministry_files`) |
| API | `app/api/ministry-tasks/route.ts` (read, save, delete, export, reset) and `file/route.ts` (upload up to 5 MB, view, versions) |
| Page | `yaikh-dashboard/src/yhr/ministry-tasks.js` |
| HR PA | `chatbot/HR-PA/ministry-skill.js`: due this week, missing documents, status of a request. Khmer questions get Khmer answers |
| Translations | `translate/siteTranslationsMIN.json` |

**One record for each thing**
- **Employee:** `workforce_master` only. A request keeps employee numbers, not names.
- **Permits** (overtime, holiday, day off, internal rules, quota, work permit batch and others): they stay in `hr_permits`. The task edits that record; extra fields are under `mt`. Payroll's `?ot=1` check still reads the same permits.
- **Other requests:** `ministry_tasks`.
- **Files:** `ministry_file_index`, one row per document of one employee, the company or one request. A new upload adds a version, and every task shows the new file.
- **Passport, visa, work permit card and contract dates:** read from `hr_foreigners` and `contracts`. Change them on the Visa and Work Permit page or in the contracts. The upload form does not ask for them.
- **Deadline Calendar and Expiry Tracker:** `linkedRows()` works the rows out on every read. Nothing is copied.

**What was merged**
- The old LACMS and FWCMS agent pages open the matching tab. Their simulated runs show in the task history. NSSF keeps its own page.
- Sample deadlines s1 to s4 are now dates of ministry tasks. The December self-declaration uses the official closing day (31 December), and the old sample date moved to its correction task.
- The 12 made-up expiry rows were replaced by the dates of the demo's foreign workers.
- Each tab opens once: `openTab()` writes a full copy to `ministry_backups` before it moves anything.

**Role rule: a demonstration, not access control**
- The public demo has no sign-in. The page sends `x-demo-role: hr` when "Authorised HR" is picked, and anyone can send that header.
- Without it, the API refuses files, search, employee profiles, uploads and changes (403), hides names, notes and receipt numbers, and leaves the personal columns out of the export.
- Other demo APIs (for example `/api/workforce-master`, `/api/hr-visas`) are still open to everyone.
- **For a real site:** replace `roleOf()` with the role from the company login, close the other HR APIs the same way, and log every view of a personal or health file.

**Facts:** a step, document, fee, time or deadline has a source only if that official page or document was opened (checked 2026-12-23). `src: null` shows "Needs checking" on the page. The menus of the signed-in ministry pages were not seen: the LACMS names come from its public site, the FWCMS names from the ministry's linking guide, the SICMS names from its questions and answers.

**Needs checking**

| System | Task | Not confirmed |
|---|---|---|
| LACMS | Declare the opening of the company | deadline |
| LACMS | Register the company register book | deadline |
| LACMS | Update the company information | steps 3, 4, 5, documents (Request form, signed and stamped), fee, time, validity, deadline |
| LACMS | Update the staff list: workers who join and leave | validity |
| LACMS | Labour book and worker card for Khmer workers | deadline |
| LACMS | Replace a lost labour book or worker card | step 6, deadline |
| LACMS | Register the payroll book or computer payroll | deadline |
| LACMS | Enter the monthly payroll data | steps 1, 3, documents (Computer payroll list, signed and stamped), fee, time |
| LACMS | Health check certificate for Khmer workers | step 7 |
| LACMS | Safety and health data (OSH) and committee | all steps, documents (Request form, signed and stamped), fee, time, validity, deadline |
| FWCMS | Employer details: link LACMS and FWCMS | step 4, documents, fee, time, validity |
| FWCMS | Update the company information in FWCMS | step 2, documents, fee, time, validity, deadline |
| FWCMS | Ask for the foreign worker quota | steps 6, 7, documents |
| FWCMS | Register the contracts of foreign workers | steps 7, 8 |
| FWCMS | Replace a lost work permit card | menu name, steps 1, 2, 4, 5, documents (Passport; Photo 4 x 6), validity, deadline |
| FWCMS | Group request for work permits and books | steps 5, 7, 8, documents (Passport; Photo 4 x 6) |
| FWCMS | Check the list of foreign staff in FWCMS | steps 3, 4, documents, fee, time, validity, deadline |
| SICMS | Labour inspection self-declaration (June and December) | fee, time, validity |
| SICMS | Labour inspection results | steps 3, 4, documents (Inspection result) |
| SICMS | Correct the points that SICMS found | step 5, documents (Proof of the corrections), fee, time, validity |
| SICMS | Receipts for labour inspection | menu name, all steps, documents, fee, time, validity, deadline |

Official sources that disagree (the page says so): health check certificate 2 years or 1 year; overtime, day-off and holiday requests 3 or 7 working days before; labour book 10 or 20 working days. Most fees come from the 2020 price list (Joint Prakas 335).

---

## 2. What to connect for real

### a. Employee master and document expiry fields (YHR)
- Done in the demo for foreign workers (section 1b). For real data, read the expiry dates from the employee records that already exist:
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
  - keep old versions when a document is replaced (done for Ministry Tasks files, last 10 versions);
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
