# Enterprise Construction ERP — Module Pattern (Reference: CRM)

This is the reusable scaffolding pattern. **CRM is fully built as the reference.**
Every other module (Estimation & BOQ, Project Execution, Procurement, Vendor,
Finance, etc.) is built by copying this exact folder shape and swapping the
entity — nothing about the layering changes module to module.

## Backend layout (Laravel)

```
app/Modules/Company/CRM/
├── Models/              Eloquent models — schema mapping only, no business logic
├── DTOs/                Immutable data carriers between HTTP layer and Service layer
├── Repositories/
│   ├── Contracts/       Interfaces — Services depend on these, never on Eloquent directly
│   └── *.php            Eloquent implementations
├── Services/            ALL business logic + feature-gate enforcement lives here
├── Http/
│   ├── Requests/        Form validation (FormRequest classes)
│   ├── Resources/       API response shaping — drops gated fields here
│   ├── Controllers/     Thin: validate -> DTO -> Service -> Resource. No logic.
│   └── Middleware/       CheckFeatureAccess — the reusable feature-gate middleware
├── Providers/           {Module}ServiceProvider — binds repos, registers routes
└── routes/api.php       Routes, each wrapped in `feature:MODULE,FEATURE,PERMISSION`

app/Modules/Company/Shared/
└── Services/
    └── FeatureAccessService.php   Single source of truth for module/feature/permission checks
```

**Request flow:** `Route → CheckFeatureAccess middleware → FormRequest → Controller
→ DTO → Service (business rules + feature gating) → Repository → Model → DB`
`→ Resource (drops gated fields) → JSON`

### To add a new module (e.g. Estimation & BOQ)
1. Copy the `CRM` folder, rename to `Estimation`.
2. Replace models/DTOs/repositories/services for the new entities (`Boq`, `BoqItem`, ...).
3. Register the new feature codes in `module_features` (seeder).
4. Write `EstimationServiceProvider` the same shape as `CRMServiceProvider`, register it in `bootstrap/providers.php`.
5. Add migrations under `database/migrations/`.

Nothing in `Shared/` needs to change — every module reuses the same
`FeatureAccessService` and the same `CheckFeatureAccess` middleware pattern
(each module keeps its own copy of the middleware class so it can be
namespaced/registered independently, but the logic is identical — you can
also promote it to `Shared/Http/Middleware` and reference it from every
module's `ServiceProvider` if you prefer a single copy).

## Frontend layout (React + Redux Toolkit + TypeScript)

```
src/modules/company/crm/
├── types/           TypeScript interfaces matching API Resource shapes
├── api/             RTK Query slice — one file per module, all endpoints
├── store/           UI-only Redux state (filters, selection, modal open/close)
├── hooks/           usePermissions hook — centralizes every feature-flag check
├── components/      Presentational + connected components
├── pages/           Route-level components
└── index.ts         Barrel export — other code imports ONLY through this file

src/modules/company/shared/
├── store/featureAccessSlice.ts   Holds the flags fetched once at login
└── hooks/useFeatureFlag.ts       The one hook everything else is built on
```

**Rule enforced end-to-end:** a field is gated in exactly 3 places, all reading
from the same feature codes — backend `FeatureAccessService`, `LeadResource`
(read), and frontend `useFeatureFlag` (render). If a feature is off, the API
never sends the field and the UI never asks for it (`skip: true` on the RTK
Query hook) — not a client-side `disabled` attribute that a user could bypass.

### To add a new module's frontend
1. Copy `crm/` folder, rename to `estimation/`.
2. Swap `leadApi.ts` for `boqApi.ts`, matching the backend route prefix.
3. Register the new api slice's reducer + middleware in `src/store/index.ts`
   (two lines — see the comment in that file).
4. Reuse `useFeatureFlag` — don't write a new hook per module unless the module
   needs extra composition (like `useLeadPermissions` does here).

## What's included in this reference build
- **Module 1 — CRM**: Leads (create, list+filter, view, status transition,
  delete), Clients, Lead Sources, Campaigns.
- **Module 2 — Estimation & BOQ**: BOQ creation with line items (server
  always recomputes amount = qty × rate), versioned revisions, approval,
  Rate Analysis, Vendor Rate Comparison, Budget creation from an approved
  BOQ with its own approval step.
- **Module 4 — Project Planning & Execution**: Project CRUD + status
  workflow, team assignment, WBS + Activities, Progress Updates,
  Milestones, Delays, Tasks (with a simple Kanban board on the frontend),
  Issues.
- **Feature gating wired through every layer** in all three modules: route
  middleware, service logic, API resource, frontend hook — see Module 1's
  section above for the full mechanics.
- 28 migrations total, including two **stub tables** (`vendors`,
  `proposals`) created early because later-numbered modules reference them
  before their real owning module (9, 3 respectively) is built — each
  stub is commented clearly and will be extended, not replaced, when its
  real module arrives.
- One **FK retrofit migration** (`2026_07_14_000018_retrofit_project_foreign_keys.php`):
  `leads.converted_project_id`, `boqs.project_id`, `budgets.project_id`,
  and `cost_forecasts.project_id` were created as bare unconstrained
  columns back in Modules 1–2 because `projects` didn't exist yet. This
  migration adds the actual foreign key constraints now that it does —
  the standard pattern here for any forward reference across modules:
  add the column plain, constrain it in a dedicated migration once the
  target exists.
- Migration dependency note: every module's migrations assume Laravel's
  default `users` table migration has already run (framework default,
  dated 2014, always earlier than any file in this project dated 2026).
- **Module 9 — Vendor Management**: Vendor onboarding, document
  verification, evaluation scorecards (feature-gated, averages computed
  server-side), RFQ → Quotation → Award workflow (one quotation per
  vendor per RFQ, awarding one auto-rejects the rest in a single
  transaction). Replaces the `vendors` stub — extends it with
  `category_id` the same way Proposal extended its own stub.
- 40 migrations total now, 37 tables. One stub still outstanding:
  `contracts` (needed by `vendor_agreements.contract_id`, arrives with
  Module 12 — DMS).

- **Module 6 — Inventory**: Material Master, per-project Site Inventory
  balances, Stock Transactions (receipt/consumption), Material Transfers
  between projects, Stock Valuations. `InventoryService::recordTransaction()`
  is the single place that ever mutates `site_inventory.quantity_on_hand`
  — every movement goes through it so the running balance can't drift
  from the transaction log. Transfers wrap two transactions (outbound +
  inbound) in one DB transaction so stock can never go "missing" between
  projects if something fails mid-transfer.
- 46 migrations total now, 43 tables.

- **Module 7 — Procurement**: full chain — Material Request → Purchase
  Requisition (only from an approved request) → Purchase Order (only
  from an approved requisition, server-computed totals) → Goods Receipt
  Note. The GRN step is the payoff for building Inventory first:
  `GrnService::receive()` calls straight into
  `InventoryService::recordTransaction()` for every accepted quantity, so
  recording a GRN doesn't just log paperwork — it actually credits
  `site_inventory.quantity_on_hand`. A PO auto-completes once every line
  item's cumulative accepted quantity meets what was ordered.
- 52 migrations total now, 49 tables.

- **Module 5 — Labour Management**: registration with skill
  classification, bulk attendance marking (`AttendanceService::markBulk()`
  matches the real site-engineer workflow — one project, one date, a
  whole crew, one status — instead of one row per API call), daily
  output entry, payroll support (wage record with server-computed
  `net_amount`, mark-paid step).
- 58 migrations total now, 55 tables.

- **Module 8 — Contractor Management**: registration, Work Orders (each
  carries a contracted `value`), Running Bills against a work order.
  `RunningBillService::approve()` is the guard worth noting: it checks
  the *cumulative* approved-bill total against the work order's
  contracted value before approving a new one — a contractor can't be
  paid more across many partial bills than the work order was worth,
  even though each individual bill's claimed amount is unconstrained on
  its own. Optional performance evaluation, gated the same way vendor
  scorecards were.
- 62 migrations total now, 59 tables.

- **Module 10 — Finance & Cost Control**: Cost Centers, Expenses (submit
  → approve/reject, with an `ExpenseApproval` audit trail row created on
  each decision), Petty Cash, Invoices with real payment reconciliation.
  `InvoiceService::recordPayment()` follows the same "server owns the
  state transition" rule as running-bill approval and PO completion: a
  payment can never push the cumulative total above the invoice amount,
  and `status` (`sent` → `partially_paid` → `paid`) is always derived
  from actual recorded payments, never set directly by a client request.
- Caught and fixed a bug before shipping: `ExpenseService::approve()`
  called `$expense->approvals()`, but that relation was missing from the
  `Expense` model — added it.
- 69 migrations total now, 66 tables.

- **Module 11 — Approval Workflows**: the generic engine. Admins define
  a `Workflow` as an ordered list of role-gated `levels` (e.g. "PO
  approval: Department Head -> Finance -> Management"). Any module can
  then `submit()` an entity against that workflow and `act()` walks the
  request through its levels one at a time — `ApprovalRequestService::act()`
  checks the acting user actually holds the role required for whichever
  level the request currently sits at, before allowing approve/reject/
  escalate. **Important caveat, stated plainly**: Procurement, Finance,
  and Contractor still have their own hand-rolled single-step
  approve()/reject() methods from when they were built — this module is
  the reference implementation of the shared engine, not yet wired as a
  replacement for those. Migrating them over is a deliberate follow-up,
  not done silently here, so existing behavior isn't changed underneath
  anyone.
- **Structural fix, not a new module**: discovered while building this
  one that `users`, `roles`, `permissions`, `role_permissions`,
  `user_roles`, `modules`, and `module_features` — referenced by every
  module since the very first CRM turn — never actually had migration
  files or Eloquent model classes in this Laravel project (they only
  ever existed in the standalone SQL schema files from earlier turns).
  Added migrations for all 7 tables dated `2026_07_01` (before every
  module migration) and the missing `User`, `Role`, `Permission`,
  `Module`, `ModuleFeature` models in `app/Models/`. Re-ran the FK
  checker with **no exclusions** this time (previously `users` and
  `roles` were manually excluded from the check, which is how this
  stayed hidden) — it now comes back clean.
- 80 migrations total now, 77 tables.

- **Module 12 — Document Management System**: Contracts (closes the last
  remaining stub — `vendor_agreements.contract_id` retrofitted with a
  real FK in `2026_07_14_000075`, same pattern as the earlier `projects`
  retrofit), Documents with real version history
  (`DocumentService::uploadNewVersion()` snapshots the outgoing
  file_url/version into `document_versions` before overwriting — so
  "what did this drawing look like before rev 3" is always answerable),
  and document approval/signature tracking.
- **Every stub from every earlier module is now closed**: `vendors`
  (Module 9), `proposals` (Module 3), `contracts` (this module) — all
  three started as forward-reference placeholders and now have their
  real owning module's full schema.
- 85 migrations total now, 81 tables.

- **Module 14 — Equipment & Machinery Management**: Asset registry
  (owned/hired), project assignments. `EquipmentAssignmentService::assign()`
  is the guard worth noting: an asset can only be assigned to one project
  at a time — assigning it elsewhere automatically closes out any open
  assignment first (same transaction), and the asset's own `status`
  flips to `in_use`/`available` in lockstep with whether it has an open
  assignment, so the two can never drift apart.
- 87 migrations total now, 83 tables.

- **Module 15 — Quality Management**: Checklists (reusable templates),
  Inspections, and the NCR chain. `InspectionService::completeWithResults()`
  is the real link from the proposal made concrete: recording checklist
  item results and finding even one `fail` automatically raises an NCR
  against that inspection — a failed inspection doesn't just sit there
  as data, it generates a tracked non-conformance. `CorrectiveActionService::
  complete()` closes the loop the other direction: completing a
  corrective action checks whether it was the NCR's last outstanding
  action and auto-closes the NCR if so — same "auto-complete once
  everything underneath is done" pattern as PO completion (Procurement)
  and invoice status (Finance).
- 92 migrations total now, 88 tables.

- **Module 13 — Advanced Analytics**: cross-module read-only reporting —
  project progress, budget-vs-actual, resource utilization, inventory
  turnover, reorder alerts, slow-moving stock. **Architecturally
  different from every module before it**, worth calling out: it reads
  directly from other modules' Eloquent Models (`Budget`, `Expense`,
  `Project`, `SiteInventory`, `StockTransaction`) rather than going
  through their Services or Repositories — those enforce write-side
  business rules that don't apply to a reporting layer, and their
  Repositories are scoped to that module's own use cases. Depending on
  another module's Models directly is the accepted pattern for a
  reporting module; depending on its Services would not be.
  `AnalyticsSnapshot` exists as an opt-in cache for expensive reports a
  caller wants to persist, not something every read passes through.
- Routes for this module nest everything under `/projects/{project}/...`
  rather than having any bare `/{project}` at the route root — sidesteps
  the static-vs-wildcard collision class of bug entirely rather than
  relying on registration order like Project Execution and Vendor did.
- This is also the **first module with no Redux UI slice** — it's
  read-only and each component owns its own query params locally, so
  there's nothing shared worth centralizing. Confirms the "optionally
  one UI slice" part of the pattern was never just decorative.
- 93 migrations total now, 89 tables.

- **Module 16 — Executive BI & Analytics**: company-wide, role-based
  dashboards (CEO/CFO/Operations) — deliberately distinct from Module
  13's per-project scope, with no `/{project}` anywhere in its routes.
  Same "read directly from other modules' Models" pattern as Module 13,
  applied across the whole `projects`/`invoices`/`expenses` tables rather
  than one row of them. `AiAlertService` handles the alert lifecycle
  (create/list/resolve) only — **stated plainly, it does not generate
  predictions itself**; real predictive content (delay risk, cost-overrun
  likelihood) would come from a separate scheduled job or ML service
  calling `create()` with its findings. That generation logic is out of
  scope here and intentionally not faked with hardcoded "AI" output.
- 95 migrations total now, 91 tables.

- **Module 18 — Enterprise Platform & Security**: `AuditLogService::record()`
  is the single write path for audit entries — **stated plainly**, this
  reference build wires it into the pattern but does not retroactively
  call it from every mutation across all 16 preceding modules (that's a
  large, mechanical pass better done deliberately and separately, not
  silently bundled into this one). `IntegrationService` is the one place
  in the entire project that touches Laravel's encrypter directly —
  `integrations.config` (API keys, webhook secrets) is encrypted with
  `Crypt::encryptString()` before it ever reaches the database, and
  `decryptConfig()` is deliberately never called from a controller, so
  raw credentials can never leak into an HTTP response — only a queued
  job actually making the outbound call would use it.
- 97 migrations total now, 93 tables.

- **Module 17 — Mobile Applications**: Daily Progress Reports (a
  consolidated "submit the whole day in one screen" report — distinct
  from the per-activity `progress_updates` in Module 4 and per-labourer
  `attendance` in Module 5), Site Media uploads, Device Token
  registration, and an Offline Sync Queue. **Two explicit scope notes**,
  same honesty pattern used for Approval Workflows and AI Alerts:
  `OfflineSyncService` queues actions and records outcomes but does
  **not** itself replay a queued action against its real endpoint — that
  needs a generic action dispatcher (action_type string → real
  controller/service call), which is meaningful infrastructure in its
  own right and out of scope here. `PushNotificationService` logs
  send attempts but does **not** call FCM/APNs — a real send is a queued
  job reading `DeviceToken` rows and calling the push provider's API,
  then recording the outcome through this service.
- 102 migrations total now, 98 tables, 18 business modules plus the
  shared feature-access/RBAC core.

## Project status: complete
Every module from the original proposal now has a real implementation —
not just CRUD scaffolding. Highlights across the build, for a sense of
what's actually load-bearing versus decorative:
- **Feature gating** enforced identically at 4 layers (route middleware,
  service logic, API resource, frontend hook) in every module, established
  in Module 1 and never abandoned.
- **Server-owns-the-state-transition** pattern recurs deliberately: PO
  auto-completion (Procurement), invoice status derived from payments
  (Finance), running-bill cumulative cap (Contractor), NCR auto-close
  (Quality), equipment single-assignment guarantee (Equipment).
- **Cross-module integration, not just cross-module references**: GRN
  receipt actually credits `site_inventory` via `InventoryService`
  (Procurement → Inventory); Analytics and Executive BI read other
  modules' Models directly as the correct pattern for a reporting layer.
- **Three forward-reference stubs, all closed**: `vendors` → real Module
  9, `proposals` → real Module 3, `contracts` → real Module 12 — each
  retrofitted with real foreign keys once its owning module existed,
  never silently left dangling.
- **One structural gap found and fixed mid-build**: core RBAC/module-
  toggle tables (`users`, `roles`, `permissions`, `modules`,
  `module_features`) were referenced everywhere since turn one but never
  actually had migrations or models until Module 11 exposed it — fixed
  with migrations dated before every module's, and the FK checker
  re-run with zero exclusions from that point forward.
- **What's explicitly NOT done, stated rather than hidden**: Approval
  Workflows (Module 11) isn't wired as a replacement for the hand-rolled
  approve/reject in Procurement/Finance/Contractor. `AuditLogService`
  isn't retrofitted into every mutation. `AiAlertService` and
  `PushNotificationService` don't generate/send anything — they manage
  lifecycle only. `OfflineSyncService` doesn't replay actions. Each of
  these is a deliberate boundary, not an oversight — flagged in the
  relevant module's section above rather than glossed over.
