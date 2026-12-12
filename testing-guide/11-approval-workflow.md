# 11 — Approval Workflows (the generic engine)

## Prerequisites
- File 10 complete, `$EXPENSE_ID` exported
- `$ENG_TOKEN` exported (from file 00)

## Step 1 — Find the Super Admin role's id
```bash
mysql -u root -p erp_construction -e "SELECT id, name FROM roles;"
```
✅ Note the `Super Admin` role's `id` — call it `$ADMIN_ROLE_ID` below
(the seeder creates it first, so it's almost always `1`, but confirm).

## Step 2 — Define a single-level workflow
```bash
curl -s -X POST http://localhost:8000/api/company/approval-workflows/workflows \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "module_name": "expense",
    "name": "Standard Expense Approval",
    "levels": [{"sequence":1,"approver_role_id":1,"escalation_hours":24}]
  }'
```
Expected (`201`): `levels_count: 1`, `levels` array with one entry.
✅ Save: `export WORKFLOW_ID=1`

## Step 2b — Try defining a workflow with non-consecutive sequences
```bash
curl -s -X POST http://localhost:8000/api/company/approval-workflows/workflows \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"module_name":"test","name":"Bad Workflow","levels":[{"sequence":1,"approver_role_id":1},{"sequence":3,"approver_role_id":1}]}'
```
❌ Expect `422` — "Level sequences must be consecutive starting from 1."

## Step 3 — Submit the expense for approval against this workflow
```bash
curl -s -X POST http://localhost:8000/api/company/approval-workflows/requests \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"workflow_id\": $WORKFLOW_ID, \"reference_type\": \"expense\", \"reference_id\": $EXPENSE_ID}"
```
Expected (`201`): `current_level: 1`, `status: "pending"`.
✅ Save: `export APREQ_ID=1`

## Step 4 — Try acting on it as the restricted account (no Super Admin role)
```bash
curl -s -X PATCH http://localhost:8000/api/company/approval-workflows/requests/$APREQ_ID/act \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d '{"action":"approved","remarks":"Approving as engineer"}'
```
❌ Expect `422` — "You do not hold the role required to act on this
approval level." This is the whole point of the engine: it checks the
*actual* role assignment, not just whether the caller is logged in.

## Step 5 — Act on it as the admin account (has the required role)
```bash
curl -s -X PATCH http://localhost:8000/api/company/approval-workflows/requests/$APREQ_ID/act \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action":"approved","remarks":"Looks fine"}'
```
Expected: `status: "approved"` (this was the only/last level).

## Step 6 — Try acting on an already-finalized request
```bash
curl -s -X PATCH http://localhost:8000/api/company/approval-workflows/requests/$APREQ_ID/act \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action":"rejected"}'
```
❌ Expect `422` — "This request has already been finalized."

---
**Checklist before moving to file 12:**
- [ ] Confirmed the restricted account was actually blocked (Step 4) — not just theoretically
- [ ] Confirmed the admin account could act and the request finalized (Step 5)
- [ ] Confirmed a finalized request can't be acted on again (Step 6)

**Reminder** (see project README): this engine is not yet wired as a
replacement for Procurement/Finance/Contractor's own hand-rolled
approve/reject methods — those are separate, tested independently in
their own files.
