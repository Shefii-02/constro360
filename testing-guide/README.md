# Testing Guide — Index

Step-by-step tests, one file per module, in the order you should run them
(later modules depend on IDs created in earlier ones — e.g. Estimation
needs a `lead_id` from CRM). Each file is self-contained: prerequisites,
numbered steps, exact request, exact expected response shape, and a
checklist to confirm before moving on.

**Before starting:** finish `SETUP.md` at the project root (backend
running on `:8000`, database migrated and seeded).

## Order

| # | File | What it proves |
|---|---|---|
| 00 | `00-auth-and-setup-check.md` | Login works, seeded data loaded, environment is sane |
| 01 | `01-crm.md` | Lead creation, pipeline status transitions, clients |
| 02 | `02-estimation.md` | BOQ line items, server-computed totals, budget from approved BOQ |
| 03 | `03-proposal.md` | Proposal from lead+BOQ, revisions, client approval |
| 04 | `04-project-execution.md` | Project creation, team, WBS, tasks, status workflow |
| 05 | `05-vendor.md` | Vendor onboarding, RFQ → quotation |
| 06 | `06-inventory.md` | Stock receipt/consumption, insufficient-stock guard |
| 07 | `07-procurement.md` | Full chain + the GRN → Inventory stock credit |
| 08 | `08-labour.md` | Bulk attendance, server-computed wages |
| 09 | `09-contractor.md` | Work orders, cumulative running-bill cap |
| 10 | `10-finance.md` | Invoice payment reconciliation, overpayment guard |
| 11 | `11-approval-workflow.md` | Configurable multi-level approval engine |
| 12 | `12-dms.md` | Document version history |
| 13 | `13-equipment.md` | Single-assignment guarantee |
| 14 | `14-quality.md` | Inspection → auto-NCR → auto-close corrective action chain |
| 15 | `15-analytics.md` | Per-project cross-module reporting |
| 16 | `16-executive-bi.md` | Company-wide dashboards, AI alert lifecycle |
| 17 | `17-platform-security.md` | Audit log query, encrypted integration config |
| 18 | `18-mobile.md` | DPR duplicate guard, device tokens, offline sync queue |
| 19 | `19-permission-gating.md` | Proves the restricted demo account is actually blocked, not just theoretically |

## Conventions used in every file

- `$TOKEN` = the Bearer token from step 00 (admin account) unless a step
  says to use `$ENG_TOKEN` (the restricted account).
- Every "Expected response" block shows the **shape** that matters —
  fields worth checking — not necessarily every field in the real
  response.
- ✅ marks something to actively verify, not just glance at.
- ❌ marks a request that should *fail* — if it succeeds instead, that's
  a bug worth reporting.
