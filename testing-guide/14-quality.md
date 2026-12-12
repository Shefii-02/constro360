# 14 — Quality Management

## Prerequisites
- File 13 complete, `$PROJECT_ID` exported

## Step 1 — Schedule an inspection
```bash
curl -s -X POST http://localhost:8000/api/company/quality/inspections \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"type\": \"work\", \"inspection_date\": \"2026-08-05\"}"
```
Expected (`201`): `status: "scheduled"`.
✅ Save: `export INSP_ID=1`

## Step 2 — Complete it with one failing checklist item
```bash
curl -s -X PATCH http://localhost:8000/api/company/quality/inspections/$INSP_ID/complete \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"item_text":"Waterproofing membrane applied correctly","result":"fail","remarks":"Visible gaps at joints"},
      {"item_text":"Rebar spacing per drawing","result":"pass"}
    ]
  }'
```
Expected:
```json
{
  "id": 1,
  "status": "completed",
  "checklist_items": [
    {"item_text":"Waterproofing membrane applied correctly","result":"fail"},
    {"item_text":"Rebar spacing per drawing","result":"pass"}
  ],
  "ncrs": [
    {"id": 1, "description": "Failed items: Waterproofing membrane applied correctly", "status": "open"}
  ]
}
```
✅ **Critical check**: the `ncrs` array has exactly one entry, auto-created
because one item failed — you never called an NCR endpoint directly.
✅ Save: `export NCR_ID=1`

## Step 3 — Assign a corrective action
```bash
curl -s -X POST http://localhost:8000/api/company/quality/ncrs/$NCR_ID/corrective-actions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action_description":"Reapply waterproofing at identified joints","due_date":"2026-08-12"}'
```
Expected (`201`): `status: "pending"`.
✅ Save: `export CA_ID=1`

## Step 4 — Check the NCR is still open (has an outstanding action)
```bash
curl -s http://localhost:8000/api/company/quality/ncrs/$NCR_ID \
  -H "Authorization: Bearer $TOKEN"
```
✅ `status` should still be `"open"`.

## Step 5 — Complete the corrective action
```bash
curl -s -X PATCH http://localhost:8000/api/company/quality/corrective-actions/$CA_ID/complete \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "completed"`.

## Step 6 — Re-check the NCR
```bash
curl -s http://localhost:8000/api/company/quality/ncrs/$NCR_ID \
  -H "Authorization: Bearer $TOKEN"
```
✅ **Critical check**: `status` should now be `"closed"` — auto-closed
because that was the NCR's last outstanding corrective action. You
never called a "close NCR" endpoint directly.

---
**Checklist before moving to file 15:**
- [ ] Confirmed a failed checklist item auto-raised an NCR (Step 2)
- [ ] Confirmed completing the last corrective action auto-closed the NCR (Step 6)
