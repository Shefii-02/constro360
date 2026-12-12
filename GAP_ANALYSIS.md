# Constro360 — Gap Analysis vs. Enterprise AI Construction ERP Spec

Audit date: 2026-10-19. Baseline: 250 API routes, 125 migrations, 18 backend modules,
26 frontend module folders. Frontend `tsc` reported **152 type errors** (build broken) — fixed 2026-10-19; build passes.

Legend: ✅ done (API + UI) · 🟡 partial (tables/some endpoints, thin or no UI) · ❌ missing

| # | Module | Backend | Frontend | Main gaps |
|---|--------|---------|----------|-----------|
| 1 | CRM & Leads | ✅ leads, sources, campaigns, activities, follow-ups, opportunities, clients, site visits, import/export | ✅ | Lost-lead analysis report, reminder notifications, client communication history view |
| 2 | Estimation & BOQ | 🟡 BOQ, revisions, rate analysis, vendor comparison, budgets | 🟡 | BOQ item CRUD/list, labour & equipment estimation roll-up, cost forecasting endpoints |
| 3 | Proposal | 🟡 create, revisions, approvals, send | 🟡 stub page | Scope of work / commercial summary editor, version diff, digital acceptance (client e-sign) |
| 4 | Project Planning & Execution | ✅ projects (create/edit/soft-delete, contract value + budget), team, WBS + activities (list/update), milestones (add/edit/achieve/delete), schedule endpoint, delays, progress, tasks, issues, **daily progress reports** (weather, labour from attendance, materials used, hindrances, geotagged photos on private storage), **snag/punch lists** (priority, assignee, due date, before/after photos, status flow, history), **handover checklists** (template, sign-off blocked by open items/snags) | ✅ `/projects/:id` with tabs: Overview, Tasks, Daily reports, Schedule (Gantt), Milestones, Team, Snags, Handover, Documents | Resource plans, baseline schedule + variance, activity dependencies on the Gantt, DPR edit/offline queue, snag assignment notifications, handover PDF |
| 5 | Labour | 🟡 labourers, skills, attendance, daily output, wages | 🟡 | Shift management API, overtime calc, productivity analysis, payment history, attendance list |
| 6 | Inventory | 🟡 materials, categories, site inventory, receipts, consumption, transfers | 🟡 | Stock reservation, inward/outward ledger UI, valuation report, consumption report |
| 7 | Procurement | 🟡 MR, PR, PO, GRN + list endpoints, spend/trend/delivery analytics | ✅ `/procurement` (5 tabs) | Budget verification on PO; create forms for MR/GRN; vendor price history |
| 8 | Contractor | ✅ registration, work orders, running bills (approve/reject/pay), evaluations, lists, payment ledger | ✅ `/contractors` (4 tabs) | Contractor attendance; evaluation form UI |
| 9 | Vendor | ✅ registration, categories, documents, agreements, scorecards, RFQ, quotations | ✅ master UI | **Vendor Portal** (login, RFQ participation, quotation submit, PO view, invoice submit), communication tracking, price history |
| 10 | Finance & Cost Control | ✅ GST tax invoices (CGST/SGST vs IGST by GSTIN state, retention), payments, overdue marking, expenses list/approve/reject, petty-cash ledger, cost centers, budget allocation, budget vs actual, P&L, monthly cash flow, receivables aging, payables, project profitability | ✅ `/finance` (6 tabs, printable invoice) | Supplier payment records for POs; e-invoice/IRN; Tally export |
| 11 | Warehouse / Multi-warehouse | ✅ warehouses + hierarchy, bins w/ capacity, receiving, dispatch, weighted-avg cost ledger, reservations, transfers (request→approve→dispatch→receive), stock counts + reconciliation, KPIs, reorder alerts, aging | ✅ `/warehouses` | Link GRNs/POs to receipts; space planning by area |
| 12 | Approval Workflows | ✅ engine with amount/project/department routing, multi-level role/user/manager approvers, delegation, SLA reminders + escalation (hourly `approvals:process`), email one-click links; auto-submits and governs expenses, PRs, POs, stock transfers (also running bills, proposals, material requests on manual submit); decisions run through each module's own service | ✅ `/approvals` inbox + workflow designer; progress chips on Finance & Warehouse | Auto-submit for material requests/running bills/proposals; production cron for `schedule:run` |
| 13 | Advanced Analytics | 🟡 6 project endpoints | 🟡 stub page | Procurement spend & trends, stock aging, vendor performance analytics, charts UI |
| 14 | AI Project Intelligence | ❌ (only `ai_alerts` table) | ❌ | Delay/cost-overrun prediction, risk score, completion forecast, resource optimization |
| 15 | AI Cost Optimization | ❌ | ❌ | Budget leakage detection, variance analysis, waste analysis, saving recommendations |
| 16 | AI Assistant | ✅ `/api/company/ai/chat` — provider-pluggable tool-use agent (Claude / Gemini / OpenAI / any OpenAI-compatible endpoint, chosen on `/settings/ai`) (read-only, role-gated tools: search, summaries, record lists, project status, staff locations); keyword fallback when no `ANTHROPIC_API_KEY` | ✅ floating chat widget on every page + `/assistant` Alexa-style voice agent (hands-free listen→answer→speak, 13 languages via Web Speech API) | Live Claude path untested without a key; AI summaries/reports export; wake-word |
| 17 | Equipment & Machinery | ✅ asset register + assignment, machine details (reg. no., meter), operator assignment, daily hour/km usage logs with meter validation, fuel logs, preventive schedules (days or meter), breakdown/corrective/preventive jobs with status sync and downtime, utilization & cost per hour | ✅ `/equipment/operations` (5 tabs) | Rental equipment billing; GPS/telematics import |
| 18 | Quality | ✅ checklist templates (mandatory / critical items, versioned), scheduled + scored inspections (pass / conditional / fail) that auto-raise NCRs, manual NCRs, full lifecycle (open → in progress → verification → closed / reopen) with corrective + preventive actions, root cause, SLA due dates, activity audit, compliance dashboard + report | ✅ `/quality` (5 tabs: dashboard, inspections with checklist runner, NCRs with lifecycle drawer, templates, printable report) and `/projects/:id/quality` | Photo evidence on items / NCRs; Approvals-module hook for NCR closure; test-result (cube / soil) register |
| 19 | Safety | ✅ checklists, audits (scored; failed items raise incidents), PPE checks, incidents + investigation workflow, training, certifications, compliance report | ✅ `/safety` | Photo evidence on incidents; certificate-expiry notifications |
| 20 | DMS | ✅ real secure file storage (blocked unsafe types, private disk, authenticated download / inline preview), nested folders (auto per project), drawing register (number, discipline, revision), version history, review requests with drawn / typed signatures (time, IP, version, SHA-256 bound), confidential docs, expiry tracking, audit log, contract register with renewal / notice alerts and attached signed copy | ✅ `/documents` + `/projects/:id/documents` (overview, folder-tree library with drag-drop upload and bulk actions, drawing register + CSV, reviews inbox, contracts) | Certified e-sign (DSC / Aadhaar), OCR / full-text search inside files, share links for outsiders, malware scanning |
| 21 | Executive BI | ✅ company overview endpoint (KPIs, trends, aging, pipeline, ops, risk), CEO/CFO/Ops, alerts, home + role dashboards | ✅ `/executive` (5 tabs, charts + tables), home dashboard, Project Manager & Site Engineer dashboards | AI predictive dashboard (module 14/15) |
| 22 | Multi-branch ERP | ✅ branches with hierarchy (head office → regional → branch → site office), regions, targets, branch head, branch users (+ default branch), assign projects / employees / leads / warehouses / equipment to branches; group dashboard, branch scorecard, regional performance, monthly trend, consolidated P&L by cost category, project profitability, per-branch detail with target progress | ✅ `/branches` (group overview, branch management + detail drawer, consolidated reports, bulk assign) | Row-level data scoping — branch users still see all data in other modules (only the Branches screens are branch-aware); inter-branch transfer eliminations; per-branch procurement / inventory reports; branch switcher in the header |
| 23 | Mobile apps (role-based) | ✅ DPR, site media, devices, offline sync, GPS check-in/out, location pings | ✅ `/field` GPS Field app (PWA), Site Engineer + Project Manager + CEO dashboards | Procurement / Warehouse / Finance role home screens; native background GPS |
| 24 | Client Portal | ❌ | ❌ | Client login, project status, milestones, documents, invoices/payments, queries, announcements |
| 25 | Vendor Portal | 🟡 `vendor_portal_users` table only | ❌ | See row 9 |
| 26 | Platform & Security | 🟡 RBAC, audit logs, integrations | 🟡 | Department-level permissions, activity tracking UI, WhatsApp/email integration, API keys |
| 27 | Dashboards & Reports | 🟡 | 🟡 | Management report exports (PDF/Excel) |

## HR & Staff Tracking (new module, added 2026-10-20)

Backend `app/Modules/Company/HR`: employees (+ org chart, salary structures), departments/designations/shifts/leave types/holidays,
GPS attendance (geofenced check-in/out, late + overtime), leave (balances, approvals, calendar), payroll (runs from attendance + leave, payslips),
recruitment (openings, pipeline, hire→employee), performance reviews, live staff tracking (pings, live map, trails, site geofences).
Frontend `/hr` (9 tabs) + `/field` mobile app. Roles seeded: Project Manager, CEO, HR Manager, Field Staff.
Gaps: payroll statutory extras (ESI, arrears, reimbursements), shift rosters, background GPS when the phone is locked (needs native app).

## Build order

1. **Foundation**: fix frontend type errors so `npm run build` passes; shared list/table/form/chart components; add list/update endpoints where modules only have `store`.
2. **New modules**: Safety, Warehouse/Multi-warehouse, Equipment maintenance & fuel, Finance (petty cash, budgets, GST, reports), Multi-branch.
3. **Portals**: Client portal, Vendor portal, role-based mobile PWA screens.
4. **AI**: rule- and statistics-based predictions/recommendations first; LLM-backed assistant (Claude API) with tool calls over the ERP data, plus browser voice input/output.
5. **Analytics/BI**: charts across procurement, inventory, project, branch, AI dashboard.
