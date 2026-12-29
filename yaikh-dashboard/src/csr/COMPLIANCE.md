# DO — Compliance (split into two workspaces, 29 Dec 2026)

| Address (`/experience/dashboard/compliance/…`) | Page | File |
|---|---|---|
| `documents` (also the bare address) | Document Management | `DocManagement.js` |
| `audits`, `audits/:auditId` | Audit Management › Audit readiness (`auditId` = standard, or a scheduled audit's id) | `AuditWorkspace.js` |
| `audits?tab=messages` | › Communication | `AuditWorkspace.js` |
| `audit-schedule` | › Upcoming audits | `AuditFlow.js` |
| `audit-program` | › Results & findings | `Compliance.js`, `AuditFlow.js` |
| `overview`, `certificates`, `legal-register`, … | unchanged pages | `Compliance.js` |

The old address `audit-documents?tab=…&audit=…&req=…` opens the matching new page.

## One set of records
Mongo `compliance_records` (`/api/compliance`), files in GridFS (`/api/compliance/file`). No migration.
- `audit_doc`: the document with its current file. New optional fields: `version`, `doc_type`, `hash`, `ai_std`, `archived`, `history`.
- `doc_version` (new kind): an earlier file of a document.
- `evidence_review` (new kind): accepted / rejected, one per requirement + document + version.
- `audit_req`: new optional fields `na`, `na_reason`.
- A document supports a requirement of its own standard by clause, and of any other standard through `audit_req.docs`.

Every figure is worked out from the records by `auditReadiness.js` (also used by the CSR PA). Nothing is stored, so an
upload, mapping, review, new version, archive, expiry or "Not applicable" changes the readiness at once.

## Reading an upload (`docReader.js`)
Rules in the browser, no outside AI. PDF text, Word and Excel are read; type, version, dates, standards and clauses are
suggested with the text they came from. What is not in the file stays empty. The document counts as evidence only after a
person confirms the mapping.

## Limits
- No text recognition for photos and scans: the suggestion uses the file name only.
- The demo has no sign-in for this module. The role picker (officer, department user, auditor) limits the page, not the server.
- Messages stay on the page: no e-mail or phone alert.
- The seeded demo documents have no original file; their preview and download are a labelled demo page.
