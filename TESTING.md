# TESTING.md — Quick Reference

**For the full step-by-step guide with expected responses, checklists,
and deliberate failure-case tests for every module, see the
[`testing-guide/`](testing-guide/) directory** — start with
`testing-guide/README.md`, then work through files `00` → `19` in order.

This file remains as a condensed version for quickly copy-pasting the
happy-path chain without the checklists/explanations. The directory
version is the one to use for actually verifying correctness.

---

## 0. Authenticate

```bash
curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.test","password":"password"}' | tee /tmp/login.json

# Extract the token for reuse in every following command:
export TOKEN=$(python3 -c "import json;print(json.load(open('/tmp/login.json'))['token'])")
echo $TOKEN
```

Confirm feature flags loaded correctly (should list all 18 module codes, all `true`):
```bash
curl -s http://localhost:8000/api/company/meta/feature-flags \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## 1. CRM — Leads, Clients

**Create a lead source** (dropdown data leads reference):
```bash
curl -s -X POST http://localhost:8000/api/company/crm/lead-sources \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Website Inquiry"}'
```

**Create a lead:**
```bash
curl -s -X POST http://localhost:8000/api/company/crm/leads \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "name": "Ramesh Kumar",
    "phone": "9876543210",
    "email": "ramesh@example.com",
    "source_id": 1,
    "inquiry_type": "residential",
    "estimated_value": 2500000,
    "notes": "3BHK villa, wants a quote in 2 weeks"
  }' | tee /tmp/lead.json
export LEAD_ID=$(python3 -c "import json;print(json.load(open('/tmp/lead.json'))['id'])")
```
✅ Check: response has an auto-generated `lead_code` like `LD-2026-0001`, `status: "new"`.

**Move it through the pipeline** (valid transitions only — `new → contacted → qualified → proposal_sent → won/lost`):
```bash
curl -s -X PATCH http://localhost:8000/api/company/crm/leads/$LEAD_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"contacted"}'
```
✅ Try skipping a step (`new` straight to `won`) — should get a `422` validation error, not silently succeed.

**Create a client** (needed for Project creation later):
```bash
curl -s -X POST http://localhost:8000/api/company/crm/clients \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "name": "Ramesh Kumar",
    "type": "individual",
    "billing_address": "12 MG Road, Thrissur, Kerala"
  }' | tee /tmp/client.json
export CLIENT_ID=$(python3 -c "import json;print(json.load(open('/tmp/client.json'))['id'])")
```

---

## 2. Estimation — BOQ, Budget

**Create a BOQ with line items:**
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/boqs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"lead_id\": $LEAD_ID,
    \"items\": [
      {\"description\":\"Cement OPC 53 grade\",\"category\":\"material\",\"unit\":\"bag\",\"quantity\":500,\"rate\":380},
      {\"description\":\"Mason labour\",\"category\":\"labour\",\"unit\":\"day\",\"quantity\":60,\"rate\":900}
    ]
  }" | tee /tmp/boq.json
export BOQ_ID=$(python3 -c "import json;print(json.load(open('/tmp/boq.json'))['id'])")
```
✅ Check: `total_amount` in the response = 500×380 + 60×900 = **244,000** — server-computed, confirm you never sent this number yourself.

**Approve it:**
```bash
curl -s -X PATCH http://localhost:8000/api/company/estimation/boqs/$BOQ_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```

**Create a budget from the approved BOQ:**
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/budgets \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"boq_id\": $BOQ_ID}"
```
✅ Try this against a BOQ that's still `draft` — should 422 with "Budget can only be created from an approved BOQ."

---

## 3. Proposal — from Lead + BOQ

```bash
curl -s -X POST http://localhost:8000/api/company/proposals \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"lead_id\": $LEAD_ID,
    \"boq_id\": $BOQ_ID,
    \"scope_of_work\": \"Complete construction of 3BHK villa per approved BOQ\",
    \"commercial_summary\": {\"total\": 244000, \"payment_terms\": \"30-40-30\"}
  }" | tee /tmp/proposal.json
export PROPOSAL_ID=$(python3 -c "import json;print(json.load(open('/tmp/proposal.json'))['id'])")

curl -s -X PATCH http://localhost:8000/api/company/proposals/$PROPOSAL_ID/send \
  -H "Authorization: Bearer $TOKEN"
```

**Record client approval:**
```bash
curl -s -X POST http://localhost:8000/api/company/proposals/$PROPOSAL_ID/approvals \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"approver_type":"client_contact","status":"approved","signature_url":"https://example.com/sig.png"}'
```

---

## 4. Project Execution — Project, Team, WBS, Tasks

**Create the project:**
```bash
curl -s -X POST http://localhost:8000/api/company/projects \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"client_id\": $CLIENT_ID,
    \"proposal_id\": $PROPOSAL_ID,
    \"name\": \"Ramesh Villa Construction\",
    \"site_address\": \"12 MG Road, Thrissur\",
    \"start_date\": \"2026-08-01\",
    \"end_date\": \"2027-02-01\"
  }" | tee /tmp/project.json
export PROJECT_ID=$(python3 -c "import json;print(json.load(open('/tmp/project.json'))['id'])")
```
✅ Check: auto `project_code` like `PRJ-2026-0001`, `status: "planning"`.

**Assign a team member** (use admin user id 1, or the seeded engineer — check via `SELECT id FROM users`):
```bash
curl -s -X POST http://localhost:8000/api/company/projects/$PROJECT_ID/team \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"user_id": 1, "role_in_project": "Project Manager"}'
```

**Move project to active:**
```bash
curl -s -X PATCH http://localhost:8000/api/company/projects/$PROJECT_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"active"}'
```

**Create a task:**
```bash
curl -s -X POST http://localhost:8000/api/company/projects/tasks \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"title\": \"Excavation\", \"due_date\": \"2026-08-10\"}"
```

---

## 5. Vendor — Onboarding, RFQ, Quotation

```bash
curl -s -X POST http://localhost:8000/api/company/vendors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Kerala Building Materials Co","gstin":"32ABCDE1234F1Z5"}' | tee /tmp/vendor.json
export VENDOR_ID=$(python3 -c "import json;print(json.load(open('/tmp/vendor.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/vendors/rfqs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"title\": \"Cement supply RFQ\", \"vendor_ids\": [$VENDOR_ID]}" | tee /tmp/rfq.json
export RFQ_ID=$(python3 -c "import json;print(json.load(open('/tmp/rfq.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/vendors/rfqs/$RFQ_ID/quotations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"vendor_id\": $VENDOR_ID, \"total_amount\": 190000}"
```

---

## 6. Inventory — Materials, Stock

```bash
curl -s -X POST http://localhost:8000/api/company/inventory/materials \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"code":"CEM-001","name":"Cement OPC 53","unit":"bag","reorder_level":50}' | tee /tmp/material.json
export MATERIAL_ID=$(python3 -c "import json;print(json.load(open('/tmp/material.json'))['id'])")

# Record a receipt — increases site_inventory.quantity_on_hand
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/receipts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 200}"

# Record consumption — decreases it
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/consumption \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 30}"

# Check the balance — should read 170
curl -s "http://localhost:8000/api/company/inventory/site-inventory?project_id=$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN"
```
✅ Try consuming more than is on hand (e.g. `"quantity": 9999`) — should 422 "Insufficient stock".

---

## 7. Procurement — the full chain

```bash
# Material request
curl -s -X POST http://localhost:8000/api/company/procurement/material-requests \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 100}" | tee /tmp/mr.json
export MR_ID=$(python3 -c "import json;print(json.load(open('/tmp/mr.json'))['id'])")

# Approve it
curl -s -X PATCH http://localhost:8000/api/company/procurement/material-requests/$MR_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"approved"}'

# Create requisition from it
curl -s -X POST http://localhost:8000/api/company/procurement/requisitions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"material_request_id\": $MR_ID}" | tee /tmp/req.json
export REQ_ID=$(python3 -c "import json;print(json.load(open('/tmp/req.json'))['id'])")

# Submit + approve requisition
curl -s -X PATCH http://localhost:8000/api/company/procurement/requisitions/$REQ_ID/submit -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH http://localhost:8000/api/company/procurement/requisitions/$REQ_ID/approve -H "Authorization: Bearer $TOKEN"

# Create PO
curl -s -X POST http://localhost:8000/api/company/procurement/purchase-orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"requisition_id\": $REQ_ID,
    \"vendor_id\": $VENDOR_ID,
    \"items\": [{\"material_id\": $MATERIAL_ID, \"quantity\": 100, \"rate\": 385}]
  }" | tee /tmp/po.json
export PO_ID=$(python3 -c "import json;print(json.load(open('/tmp/po.json'))['id'])")

curl -s -X PATCH http://localhost:8000/api/company/procurement/purchase-orders/$PO_ID/approve -H "Authorization: Bearer $TOKEN"
```

**Record a GRN** — this is the cross-module payoff: watch `site_inventory` for `$MATERIAL_ID` increase after this call.
```bash
# First get the po_item_id:
curl -s http://localhost:8000/api/company/procurement/purchase-orders/$PO_ID -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
# Note the item's "id" field, then:
curl -s -X POST http://localhost:8000/api/company/procurement/grns \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"po_id\": $PO_ID,
    \"items\": [{\"po_item_id\": <ITEM_ID_FROM_ABOVE>, \"received_qty\": 100, \"accepted_qty\": 100}]
  }"
```
✅ Re-check `GET /site-inventory?project_id=$PROJECT_ID` — quantity should have increased by 100.

---

## 8. Labour — Registration, Attendance, Wages

```bash
curl -s -X POST http://localhost:8000/api/company/labour/labourers \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Suresh Nair","phone":"9123456780"}' | tee /tmp/labourer.json
export LABOURER_ID=$(python3 -c "import json;print(json.load(open('/tmp/labourer.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/labour/attendance \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_ids\": [$LABOURER_ID], \"project_id\": $PROJECT_ID, \"date\": \"2026-08-01\", \"status\": \"present\"}"

curl -s -X POST http://localhost:8000/api/company/labour/wages \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_id\": $LABOURER_ID, \"period_start\": \"2026-08-01\", \"period_end\": \"2026-08-07\", \"base_amount\": 6300, \"overtime_amount\": 500, \"deductions\": 200}"
```
✅ Check `net_amount` in the response = 6300+500-200 = **6600**, server-computed.

---

## 9. Contractor — Work Orders, Running Bills

```bash
curl -s -X POST http://localhost:8000/api/company/contractors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Nair Electrical Works","trade_type":"Electrical"}' | tee /tmp/contractor.json
export CONTRACTOR_ID=$(python3 -c "import json;print(json.load(open('/tmp/contractor.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/contractors/work-orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"contractor_id\": $CONTRACTOR_ID, \"value\": 150000, \"scope_of_work\": \"Full house wiring\"}" | tee /tmp/wo.json
export WO_ID=$(python3 -c "import json;print(json.load(open('/tmp/wo.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/contractors/running-bills \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"work_order_id\": $WO_ID, \"amount_claimed\": 60000, \"period\": \"Aug 2026\"}" | tee /tmp/bill.json
export BILL_ID=$(python3 -c "import json;print(json.load(open('/tmp/bill.json'))['id'])")

curl -s -X PATCH http://localhost:8000/api/company/contractors/running-bills/$BILL_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
✅ Submit and approve bills totalling more than ₹150,000 across multiple calls — the last approval should 422 once the cumulative total would exceed the work order's value.

---

## 10. Finance — Expenses, Invoices, Payments

```bash
curl -s -X POST http://localhost:8000/api/company/finance/expenses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"Site transport\", \"amount\": 3500, \"expense_date\": \"2026-08-02\"}" | tee /tmp/expense.json
export EXPENSE_ID=$(python3 -c "import json;print(json.load(open('/tmp/expense.json'))['id'])")
curl -s -X PATCH http://localhost:8000/api/company/finance/expenses/$EXPENSE_ID/approve -H "Authorization: Bearer $TOKEN"

curl -s -X POST http://localhost:8000/api/company/finance/invoices \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"client_id\": $CLIENT_ID, \"amount\": 244000, \"due_date\": \"2026-09-01\"}" | tee /tmp/invoice.json
export INVOICE_ID=$(python3 -c "import json;print(json.load(open('/tmp/invoice.json'))['id'])")
curl -s -X PATCH http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/send -H "Authorization: Bearer $TOKEN"

curl -s -X POST http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount": 100000, "received_date": "2026-08-15", "mode": "bank_transfer"}'
```
✅ Check response `status` becomes `partially_paid` (100000 < 244000). Pay the remaining 144000 and confirm it flips to `paid`. Try overpaying — should 422.

---

## 11. Approval Workflows — the generic engine

```bash
# Define a 1-level workflow for expense approval, using a role id from the seeder
# (Super Admin role id — check `SELECT id FROM roles WHERE name='Super Admin'`)
curl -s -X POST http://localhost:8000/api/company/approval-workflows/workflows \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"module_name":"expense","name":"Standard Expense Approval","levels":[{"sequence":1,"approver_role_id":1,"escalation_hours":24}]}' | tee /tmp/workflow.json
export WORKFLOW_ID=$(python3 -c "import json;print(json.load(open('/tmp/workflow.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/approval-workflows/requests \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"workflow_id\": $WORKFLOW_ID, \"reference_type\": \"expense\", \"reference_id\": $EXPENSE_ID}" | tee /tmp/apreq.json
export APREQ_ID=$(python3 -c "import json;print(json.load(open('/tmp/apreq.json'))['id'])")

curl -s -X PATCH http://localhost:8000/api/company/approval-workflows/requests/$APREQ_ID/act \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action":"approved","remarks":"Looks fine"}'
```
✅ Log in as `engineer@demo.test` (no Super Admin role) and try to `act` on it — should get "You do not hold the role required to act on this approval level."

---

## 12. DMS — Documents, Contracts

```bash
curl -s -X POST http://localhost:8000/api/company/dms/documents \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"drawing\", \"title\": \"Floor Plan Rev A\", \"file_url\": \"https://example.com/plan-a.pdf\"}" | tee /tmp/doc.json
export DOC_ID=$(python3 -c "import json;print(json.load(open('/tmp/doc.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/dms/documents/$DOC_ID/versions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"file_url":"https://example.com/plan-b.pdf"}'
```
✅ Check response `version` is now `2`, and `GET` the document to see `versions` array has one entry for the old v1.

---

## 13. Equipment

```bash
curl -s -X POST http://localhost:8000/api/company/equipment \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"code":"EXC-01","name":"JCB Excavator","ownership_type":"owned"}' | tee /tmp/equip.json
export EQUIP_ID=$(python3 -c "import json;print(json.load(open('/tmp/equip.json'))['id'])")

curl -s -X POST http://localhost:8000/api/company/equipment/$EQUIP_ID/assignments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"assigned_from\": \"2026-08-01\"}"
```
✅ Check the asset's `status` flips to `in_use` in the response of `GET /equipment/$EQUIP_ID`.

---

## 14. Quality — Inspection → NCR → Corrective Action

```bash
curl -s -X POST http://localhost:8000/api/company/quality/inspections \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"type\": \"work\", \"inspection_date\": \"2026-08-05\"}" | tee /tmp/insp.json
export INSP_ID=$(python3 -c "import json;print(json.load(open('/tmp/insp.json'))['id'])")

# Complete with one failing item — should auto-raise an NCR
curl -s -X PATCH http://localhost:8000/api/company/quality/inspections/$INSP_ID/complete \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"items":[{"item_text":"Waterproofing membrane applied correctly","result":"fail","remarks":"Visible gaps at joints"}]}'
```
✅ Check the response's `ncrs` array — should have one entry, `status: "open"`.
```bash
# Grab the ncr id from that response, then assign + complete a corrective action:
curl -s -X POST http://localhost:8000/api/company/quality/ncrs/<NCR_ID>/corrective-actions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action_description":"Reapply waterproofing at identified joints"}' | tee /tmp/ca.json
export CA_ID=$(python3 -c "import json;print(json.load(open('/tmp/ca.json'))['id'])")

curl -s -X PATCH http://localhost:8000/api/company/quality/corrective-actions/$CA_ID/complete \
  -H "Authorization: Bearer $TOKEN"
```
✅ `GET /ncrs/<NCR_ID>` — status should now be `closed` (auto-closed since that was its last outstanding action).

---

## 15. Analytics (project-scoped reporting)

```bash
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/progress -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/budget-vs-actual -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/reorder-alerts -H "Authorization: Bearer $TOKEN"
```

---

## 16. Executive BI (company-wide, not project-scoped)

```bash
curl -s http://localhost:8000/api/company/executive-bi/dashboard/ceo -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8000/api/company/executive-bi/dashboard/cfo -H "Authorization: Bearer $TOKEN"

curl -s -X POST http://localhost:8000/api/company/executive-bi/alerts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"alert_type\": \"delay_risk\", \"severity\": \"warning\", \"message\": \"Test alert — manually created, not AI-generated (see README scope note)\"}"
```

---

## 17. Platform & Security

```bash
curl -s "http://localhost:8000/api/company/platform/audit-logs?entity_type=leads&entity_id=$LEAD_ID" \
  -H "Authorization: Bearer $TOKEN"
# Expect an empty array — see README: audit logging isn't retrofitted into
# every module's mutations yet, so nothing writes here automatically.

curl -s -X POST http://localhost:8000/api/company/platform/integrations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"whatsapp","config":{"api_key":"dummy-test-key"}}'
```
✅ Check the response has **no `config` field** — `IntegrationResource` deliberately omits it.

---

## 18. Mobile

```bash
curl -s -X POST http://localhost:8000/api/company/mobile/dprs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"report_date\": \"2026-08-01\", \"weather\": \"Sunny\", \"labour_count\": 12, \"progress_summary\": \"Foundation work 80% complete\"}"

# Try submitting the same project+date again — should 422 (duplicate DPR guard)
```

---

## Testing the permission gating end-to-end

```bash
# Log in as the restricted account
curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"engineer@demo.test","password":"password"}' | tee /tmp/eng_login.json
export ENG_TOKEN=$(python3 -c "import json;print(json.load(open('/tmp/eng_login.json'))['token'])")

# Should work — Site Engineer has LABOUR.ATTENDANCE_TRACKING.create
curl -s -X POST http://localhost:8000/api/company/labour/attendance \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_ids\": [$LABOURER_ID], \"project_id\": $PROJECT_ID, \"date\": \"2026-08-02\", \"status\": \"present\"}"

# Should FAIL with 403 feature_not_enabled — Site Engineer has no Finance permissions
curl -s -X POST http://localhost:8000/api/company/finance/expenses \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"test\", \"amount\": 100, \"expense_date\": \"2026-08-02\"}"
```
If the second call returns `403` with `"error":"feature_not_enabled"`, the entire gating chain (route middleware → role permissions seeded correctly) is confirmed working end-to-end.

---

## Frontend walkthrough

Once the API calls above work, repeat the same flow through the UI:
1. `http://localhost:5173/login` → sign in as `admin@demo.test`
2. `/leads` → New Lead (same fields as the curl example)
3. `/boqs` → New BOQ, add the same two line items, confirm the total matches
4. `/projects` → New Project
5. `/projects/{id}/inventory`, `/labour`, `/quality`, `/analytics` — walk through each
6. Log out, log back in as `engineer@demo.test`, confirm `/finance` shows "isn't available on your current plan or role" instead of the invoice list
