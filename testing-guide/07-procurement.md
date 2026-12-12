# 07 — Procurement (the full chain)

## Prerequisites
- File 06 complete, `$PROJECT_ID`, `$MATERIAL_ID`, `$VENDOR_ID` exported
- Current `site_inventory` balance for `$MATERIAL_ID` should be `40` (from file 06)

## Step 1 — Submit a material request
```bash
curl -s -X POST http://localhost:8000/api/company/procurement/material-requests \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"material_id\": $MATERIAL_ID, \"quantity\": 100}"
```
Expected (`201`): `status: "pending"`.
✅ Save: `export MR_ID=1`

## Step 2 — Try creating a requisition before the request is approved
```bash
curl -s -X POST http://localhost:8000/api/company/procurement/requisitions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"material_request_id\": $MR_ID}"
```
❌ Expect `422` — "Only an approved material request can become a requisition."

## Step 3 — Approve the material request, then retry
```bash
curl -s -X PATCH http://localhost:8000/api/company/procurement/material-requests/$MR_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"approved"}'

curl -s -X POST http://localhost:8000/api/company/procurement/requisitions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"material_request_id\": $MR_ID}"
```
Expected (`201`): requisition with `status: "draft"`.
✅ Save: `export REQ_ID=1`

## Step 4 — Submit and approve the requisition
```bash
curl -s -X PATCH http://localhost:8000/api/company/procurement/requisitions/$REQ_ID/submit \
  -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH http://localhost:8000/api/company/procurement/requisitions/$REQ_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "approved"` after the second call.

## Step 5 — Try creating a PO from an unapproved requisition
Create a second material request/requisition and leave it at `draft`,
then try:
```bash
curl -s -X POST http://localhost:8000/api/company/procurement/purchase-orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"requisition_id\": <DRAFT_REQ_ID>, \"vendor_id\": $VENDOR_ID, \"items\": [{\"material_id\": $MATERIAL_ID, \"quantity\": 10, \"rate\": 385}]}"
```
❌ Expect `422` — "Only an approved requisition can generate a purchase order."

## Step 6 — Create the real PO against the approved requisition
```bash
curl -s -X POST http://localhost:8000/api/company/procurement/purchase-orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"requisition_id\": $REQ_ID,
    \"vendor_id\": $VENDOR_ID,
    \"items\": [{\"material_id\": $MATERIAL_ID, \"quantity\": 100, \"rate\": 385}]
  }"
```
Expected (`201`):
```json
{
  "id": 1,
  "po_number": "PO-2026-0001",
  "status": "draft",
  "total_amount": "38500.00",
  "items": [{ "quantity": "100.000", "rate": "385.00", "amount": "38500.00" }]
}
```
✅ `total_amount` = 100 × 385 = **38,500**, server-computed.
✅ Save: `export PO_ID=1` and note the item's `id` as `$PO_ITEM_ID` from the response.

## Step 7 — Approve the PO
```bash
curl -s -X PATCH http://localhost:8000/api/company/procurement/purchase-orders/$PO_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "sent"`.

## Step 8 — Record a GRN — the cross-module payoff
```bash
curl -s -X POST http://localhost:8000/api/company/procurement/grns \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"po_id\": $PO_ID,
    \"items\": [{\"po_item_id\": $PO_ITEM_ID, \"received_qty\": 100, \"accepted_qty\": 100}]
  }"
```
Expected (`201`): GRN with `grn_number: "GRN-2026-0001"`.

## Step 9 — Confirm inventory was actually credited
```bash
curl -s "http://localhost:8000/api/company/inventory/site-inventory?project_id=$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN"
```
✅ **This is the important check.** Balance for `$MATERIAL_ID` should now
read `140` (was `40`, +100 accepted from the GRN). If it's still `40`,
the Procurement → Inventory integration isn't firing — recording a GRN
should never be "just paperwork."

## Step 10 — Confirm the PO auto-completed
```bash
curl -s http://localhost:8000/api/company/procurement/purchase-orders/$PO_ID \
  -H "Authorization: Bearer $TOKEN"
```
✅ `status` should now be `"completed"` — the full ordered quantity (100)
was received, so the PO closed itself automatically.

---
**Checklist before moving to file 08:**
- [ ] Confirmed unapproved-request and unapproved-requisition guards (Steps 2, 5)
- [ ] Confirmed inventory balance increased by exactly the accepted GRN quantity (Step 9)
- [ ] Confirmed PO auto-completed (Step 10)
