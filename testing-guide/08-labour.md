# 08 — Labour Management

## Prerequisites
- File 07 complete, `$PROJECT_ID` exported

## Step 1 — Register a labourer
```bash
curl -s -X POST http://localhost:8000/api/company/labour/labourers \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Suresh Nair","phone":"9123456780"}'
```
Expected (`201`): `{ "id": 1, "name": "Suresh Nair", "status": "active" }`
✅ Save: `export LABOURER_ID=1`

## Step 2 — Mark bulk attendance for a whole crew
Register a second labourer first (repeat Step 1 with a different name),
then mark both present in one call:
```bash
curl -s -X POST http://localhost:8000/api/company/labour/attendance \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_ids\": [$LABOURER_ID, 2], \"project_id\": $PROJECT_ID, \"date\": \"2026-08-01\", \"status\": \"present\"}"
```
Expected (`201`): `{"marked_count": 2}`
✅ This is the point of `AttendanceService::markBulk()` — one call, one
date, one status, applied to the whole crew, not one API call per worker.

## Step 3 — Record daily output
```bash
curl -s -X POST http://localhost:8000/api/company/labour/daily-output \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"labourer_id\": $LABOURER_ID, \"project_id\": $PROJECT_ID, \"date\": \"2026-08-01\", \"output_qty\": 8, \"unit\": \"hours\"}"
```

## Step 4 — Record wages
```bash
curl -s -X POST http://localhost:8000/api/company/labour/wages \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"labourer_id\": $LABOURER_ID,
    \"period_start\": \"2026-08-01\",
    \"period_end\": \"2026-08-07\",
    \"base_amount\": 6300,
    \"overtime_amount\": 500,
    \"deductions\": 200
  }"
```
Expected (`201`):
```json
{ "id": 1, "base_amount": "6300.00", "overtime_amount": "500.00", "deductions": "200.00", "net_amount": "6600.00", "status": "pending" }
```
✅ `net_amount` = 6300 + 500 − 200 = **6600**, server-computed. Confirm
you never sent `net_amount` yourself.
✅ Save: `export WAGE_ID=1`

## Step 5 — Mark it paid
```bash
curl -s -X PATCH http://localhost:8000/api/company/labour/wages/$WAGE_ID/mark-paid \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "paid"`, `paid_at` populated.

## Step 5b — Try marking the same wage paid twice
```bash
curl -s -X PATCH http://localhost:8000/api/company/labour/wages/$WAGE_ID/mark-paid \
  -H "Authorization: Bearer $TOKEN"
```
❌ Expect `422` — "This wage entry is already marked paid."

---
**Checklist before moving to file 09:**
- [ ] `$LABOURER_ID` exported
- [ ] Confirmed `net_amount` was computed correctly (Step 4)
- [ ] Confirmed double mark-paid was rejected (Step 5b)
