# 09 — Contractor Management

## Prerequisites
- File 08 complete, `$PROJECT_ID` exported

## Step 1 — Register a contractor
```bash
curl -s -X POST http://localhost:8000/api/company/contractors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Nair Electrical Works","trade_type":"Electrical"}'
```
✅ Save: `export CONTRACTOR_ID=1`

## Step 2 — Create a work order worth ₹150,000
```bash
curl -s -X POST http://localhost:8000/api/company/contractors/work-orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"contractor_id\": $CONTRACTOR_ID, \"value\": 150000, \"scope_of_work\": \"Full house wiring\"}"
```
Expected (`201`): `value: "150000.00"`, `remaining_value: 150000`.
✅ Save: `export WO_ID=1`

## Step 3 — Submit and approve a first bill for ₹60,000
```bash
curl -s -X POST http://localhost:8000/api/company/contractors/running-bills \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"work_order_id\": $WO_ID, \"amount_claimed\": 60000, \"period\": \"Aug 2026\"}"
```
✅ Save: `export BILL1_ID=1`
```bash
curl -s -X PATCH http://localhost:8000/api/company/contractors/running-bills/$BILL1_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "approved"`, `amount_approved: "60000.00"`.
✅ `GET /work-orders` (via the contractor detail) — `remaining_value` should now read `90000`.

## Step 4 — Submit a second bill for ₹70,000 (still within remaining value)
```bash
curl -s -X POST http://localhost:8000/api/company/contractors/running-bills \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"work_order_id\": $WO_ID, \"amount_claimed\": 70000, \"period\": \"Sep 2026\"}"
```
✅ Save: `export BILL2_ID=2`
```bash
curl -s -X PATCH http://localhost:8000/api/company/contractors/running-bills/$BILL2_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: approved. Cumulative approved so far: 60,000 + 70,000 = 130,000. Remaining: 20,000.

## Step 5 — Submit a third bill for ₹30,000 — should exceed remaining value
```bash
curl -s -X POST http://localhost:8000/api/company/contractors/running-bills \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"work_order_id\": $WO_ID, \"amount_claimed\": 30000, \"period\": \"Oct 2026\"}"
```
✅ Save: `export BILL3_ID=3`
```bash
curl -s -X PATCH http://localhost:8000/api/company/contractors/running-bills/$BILL3_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
❌ Expect `422` — "Approved amount (30000.00) would exceed the work
order's remaining value (20000.00)." This proves the cap is checked
against the **cumulative** total across all prior bills, not just this
one bill in isolation.

## Step 6 — Approve a corrected amount instead
```bash
curl -s -X PATCH http://localhost:8000/api/company/contractors/running-bills/$BILL3_ID/approve \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount_approved": 20000}'
```
Expected: succeeds, `remaining_value` now `0`.

---
**Checklist before moving to file 10:**
- [ ] `$CONTRACTOR_ID`, `$WO_ID` exported
- [ ] Confirmed the cumulative cap actually blocked an over-approval (Step 5)
- [ ] Confirmed a corrected lower amount succeeds (Step 6)
