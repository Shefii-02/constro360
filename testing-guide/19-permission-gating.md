# 19 — Permission Gating (end-to-end proof)

This is the file that ties the whole feature-access system together —
every module's routes are gated at 4 layers (route middleware, service
logic, API resource, frontend hook), and this is where you prove it
actually works instead of just trusting it does.

## Prerequisites
- All prior files complete
- `$ENG_TOKEN` exported (from file 00) — the `engineer@demo.test`
  account, which the seeder deliberately gave a **narrow** permission set:
  Labour (attendance/output create, registration view), Mobile
  (site-engineer app, offline sync), and Project Execution (view + task
  create only). Nothing else.

## Step 1 — Confirm what the restricted account can see
```bash
curl -s http://localhost:8000/api/company/meta/feature-flags \
  -H "Authorization: Bearer $ENG_TOKEN"
```
✅ `permissions` array should be short (~11 entries) compared to the
admin account's 107.

## Step 2 — Confirm it CAN do what it's supposed to
```bash
curl -s -X POST http://localhost:8000/api/company/labour/attendance \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_ids\": [1], \"project_id\": $PROJECT_ID, \"date\": \"2026-08-03\", \"status\": \"present\"}"
```
✅ Expect `201` — this succeeds.

## Step 3 — Confirm it's blocked from Finance
```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8000/api/company/finance/expenses \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"test\", \"amount\": 100, \"expense_date\": \"2026-08-02\"}"
```
❌ Expect `403` with body:
```json
{ "message": "This feature is not enabled for your account or you do not have permission to use it.", "error": "feature_not_enabled" }
```

## Step 4 — Confirm it's blocked from Procurement
```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8000/api/company/procurement/purchase-orders \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d '{"requisition_id":1,"vendor_id":1,"items":[]}'
```
❌ Expect `403` — same shape as Step 3.

## Step 5 — Confirm it's blocked from Vendor management
```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8000/api/company/vendors \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Should Not Work"}'
```
❌ Expect `403`.

## Step 6 — Confirm it CAN submit a DPR (Mobile module, in scope)
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/dprs \
  -H "Authorization: Bearer $ENG_TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"report_date\": \"2026-08-03\", \"labour_count\": 10}"
```
✅ Expect `201` — succeeds, confirming the block in Steps 3–5 isn't a
blanket "this account can't do anything" failure, it's specifically
scoped to the permissions it actually lacks.

## Step 7 — Turn a module off entirely and confirm even the admin is blocked
This proves the gate isn't just role-based — it's module-enabled-based too:
```bash
mysql -u root -p erp_construction -e "UPDATE modules SET is_enabled = false WHERE code = 'FINANCE';"
```
```bash
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8000/api/company/finance/expenses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"test\", \"amount\": 100, \"expense_date\": \"2026-08-02\"}"
```
❌ Expect `403` — **even the full-access admin account** is blocked now,
because the module itself is disabled company-wide, not just gated by
role. Re-enable it before continuing to use Finance elsewhere:
```bash
mysql -u root -p erp_construction -e "UPDATE modules SET is_enabled = true WHERE code = 'FINANCE';"
```

---
**Final checklist — if all of these are true, the entire system has been tested end-to-end:**
- [ ] Restricted account succeeds within its scope (Steps 2, 6)
- [ ] Restricted account is blocked outside its scope, with the exact `feature_not_enabled` error shape (Steps 3–5)
- [ ] Disabling a module blocks even a fully-permissioned account (Step 7)
- [ ] Every module from files 01–18 was walked through with real data and at least one deliberate failure case confirmed
