# 06 — Inventory

## Prerequisites
- File 05 complete, `$PROJECT_ID` exported

## Step 1 — Create a material
```bash
curl -s -X POST http://localhost:8000/api/company/inventory/materials \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"code":"CEM-001","name":"Cement OPC 53","unit":"bag","reorder_level":50}'
```
Expected (`201`):
```json
{ "id": 1, "code": "CEM-001", "name": "Cement OPC 53", "unit": "bag", "reorder_level": "50.000" }
```
✅ Save: `export MATERIAL_ID=1`

## Step 1b — Try a duplicate material code
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/company/inventory/materials \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"code":"CEM-001","name":"Duplicate Cement","unit":"bag"}'
```
❌ Expect `422` — `code` is unique.

## Step 2 — Record a stock receipt
```bash
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/receipts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 200}"
```
Expected (`201`): a `stock_transactions` row, `type: "receipt"`.

## Step 3 — Check the balance
```bash
curl -s "http://localhost:8000/api/company/inventory/site-inventory?project_id=$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN"
```
✅ `quantity_on_hand` for `CEM-001` should be `200`.
✅ `below_reorder_level` should be `false` (200 > 50).

## Step 4 — Record consumption
```bash
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/consumption \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 30}"
```
✅ Re-check the balance (Step 3) — should now read `170`.

## Step 5 — Try consuming more than what's on hand
```bash
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/consumption \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 9999}"
```
❌ Expect `422` — "Insufficient stock: 170 on hand, 9999 requested." This
proves the balance is never allowed to go negative.

## Step 6 — Consume enough to trigger the reorder alert
```bash
curl -s -X POST http://localhost:8000/api/company/inventory/site-inventory/consumption \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 130}"
```
✅ Balance now `40` (below the `50` reorder level) — re-check Step 3,
`below_reorder_level` should now be `true`.

---
**Checklist before moving to file 07:**
- [ ] `$MATERIAL_ID` exported, current balance is `40`
- [ ] Confirmed over-consumption was rejected (Step 5)
- [ ] Confirmed `below_reorder_level` flips to `true` correctly (Step 6)
