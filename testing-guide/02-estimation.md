# 02 — Estimation (BOQ, Budget)

## Prerequisites
- File 01 complete, `$LEAD_ID` exported

## Step 1 — Create a BOQ with line items
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/boqs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"lead_id\": $LEAD_ID,
    \"items\": [
      {\"description\":\"Cement OPC 53 grade\",\"category\":\"material\",\"unit\":\"bag\",\"quantity\":500,\"rate\":380},
      {\"description\":\"Mason labour\",\"category\":\"labour\",\"unit\":\"day\",\"quantity\":60,\"rate\":900}
    ]
  }"
```
Expected (`201`):
```json
{
  "id": 1,
  "boq_code": "BOQ-2026-0001",
  "version": 1,
  "status": "draft",
  "total_amount": 244000,
  "items": [
    { "description": "Cement OPC 53 grade", "quantity": "500.000", "rate": "380.00", "amount": "190000.00" },
    { "description": "Mason labour", "quantity": "60.000", "rate": "900.00", "amount": "54000.00" }
  ]
}
```
✅ **Critical check**: `total_amount` = 190000 + 54000 = **244000**, and
each item's `amount` = quantity × rate. This is computed server-side —
confirm you never sent an `amount` field yourself and it's still correct.
✅ Save: `export BOQ_ID=1`

## Step 1b — Try submitting a BOQ with no items
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/company/estimation/boqs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"lead_id\": $LEAD_ID, \"items\": []}"
```
❌ Expect `422` — "A BOQ must have at least one item."

## Step 2 — Try creating a budget from a BOQ that's still draft
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/budgets \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"boq_id\": $BOQ_ID}"
```
❌ Expect `422` — "Budget can only be created from an approved BOQ." This
proves the write order is enforced, not just documented.

## Step 3 — Approve the BOQ
```bash
curl -s -X PATCH http://localhost:8000/api/company/estimation/boqs/$BOQ_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status` is now `"approved"`.

## Step 4 — Now create the budget (should succeed)
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/budgets \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"boq_id\": $BOQ_ID}"
```
Expected (`201`):
```json
{ "id": 1, "boq_id": 1, "total_budget": 244000, "status": "pending" }
```
✅ `total_budget` matches the BOQ's `total_amount` exactly — pulled
automatically, not re-entered.
✅ Save: `export BUDGET_ID=1`

## Step 5 — Create a revision of the BOQ
```bash
curl -s -X POST http://localhost:8000/api/company/estimation/boqs/$BOQ_ID/revisions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"description":"Cement OPC 53 grade","category":"material","unit":"bag","quantity":520,"rate":380}
    ]
  }'
```
Expected (`201`): `boq_code` is the **same** as the original (`BOQ-2026-0001`), `version` is now `2`.

---
**Checklist before moving to file 03:**
- [ ] `$BOQ_ID` exported, BOQ is `approved`
- [ ] `total_amount` confirmed server-computed and correct
- [ ] Confirmed budget-before-approval was rejected (Step 2)
