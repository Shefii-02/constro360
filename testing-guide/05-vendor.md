# 05 — Vendor Management

## Prerequisites
- File 04 complete, `$PROJECT_ID` exported

## Step 1 — Onboard a vendor
```bash
curl -s -X POST http://localhost:8000/api/company/vendors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Kerala Building Materials Co","gstin":"32ABCDE1234F1Z5"}'
```
Expected (`201`):
```json
{ "id": 1, "name": "Kerala Building Materials Co", "status": "active" }
```
✅ Save: `export VENDOR_ID=1`

## Step 2 — Create an RFQ inviting that vendor
```bash
curl -s -X POST http://localhost:8000/api/company/vendors/rfqs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"title\": \"Cement supply RFQ\", \"vendor_ids\": [$VENDOR_ID]}"
```
Expected (`201`): `status: "open"`, `vendors` array contains the invited vendor.
✅ Save: `export RFQ_ID=1`

## Step 3 — Submit a quotation as an invited vendor
```bash
curl -s -X POST http://localhost:8000/api/company/vendors/rfqs/$RFQ_ID/quotations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"vendor_id\": $VENDOR_ID, \"total_amount\": 190000}"
```
Expected (`201`): `status: "submitted"`.
✅ Save: `export QUOTATION_ID=1`

## Step 3b — Try submitting a quote from a vendor that was never invited
```bash
curl -s -X POST http://localhost:8000/api/company/vendors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Uninvited Vendor Ltd"}'
# Note the returned id as UNINVITED_VENDOR_ID, then:
curl -s -X POST http://localhost:8000/api/company/vendors/rfqs/$RFQ_ID/quotations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"vendor_id": <UNINVITED_VENDOR_ID>, "total_amount": 180000}'
```
❌ Expect `422` — "This vendor was not invited to this RFQ."

## Step 4 — Award the quotation
```bash
curl -s -X PATCH http://localhost:8000/api/company/vendors/rfqs/$RFQ_ID/award/$QUOTATION_ID \
  -H "Authorization: Bearer $TOKEN"
```
Expected: RFQ `status` is now `"closed"`, the awarded quotation shows `status: "awarded"`.
✅ If there were other quotations, confirm they now show `status: "rejected"` — awarding one auto-rejects the rest.

## Step 5 — Record a vendor scorecard
```bash
curl -s -X POST http://localhost:8000/api/company/vendors/$VENDOR_ID/scorecards \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"period":"2026-Q3","delivery_score":8.5,"quality_score":9.0}'
```
✅ `GET /vendors/$VENDOR_ID` — check `average_rating` reflects this scorecard.

---
**Checklist before moving to file 06:**
- [ ] `$VENDOR_ID` exported
- [ ] Confirmed uninvited-vendor quotation was rejected (Step 3b)
- [ ] Confirmed awarding closes the RFQ and rejects other quotations
