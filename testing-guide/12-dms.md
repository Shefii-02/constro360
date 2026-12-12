# 12 — Document Management System

## Prerequisites
- File 11 complete, `$PROJECT_ID` exported

## Step 1 — Upload a document
```bash
curl -s -X POST http://localhost:8000/api/company/dms/documents \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"drawing\", \"title\": \"Floor Plan Rev A\", \"file_url\": \"https://example.com/plan-a.pdf\"}"
```
Expected (`201`): `version: 1`, `file_url` = the URL you sent.
✅ Save: `export DOC_ID=1`

## Step 2 — Upload a new version
```bash
curl -s -X PATCH http://localhost:8000/api/company/dms/documents/$DOC_ID/versions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"file_url":"https://example.com/plan-b.pdf"}'
```
Expected:
```json
{ "id": 1, "version": 2, "file_url": "https://example.com/plan-b.pdf", "versions": [{"version_no": 1, "file_url": "https://example.com/plan-a.pdf"}] }
```
✅ **Critical check**: the document's own `file_url`/`version` now point
to the NEW file, but the `versions` array preserves the OLD one (v1) —
confirm both are present, not just the latest overwriting history.

## Step 3 — Create a contract linked to the vendor from file 05
```bash
curl -s -X POST http://localhost:8000/api/company/dms/contracts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"party_type\": \"vendor\", \"party_id\": $VENDOR_ID, \"start_date\": \"2026-08-01\"}"
```
Expected (`201`): `contract_number: "CTR-2026-0001"`.

## Step 4 — Request document approval and sign it
```bash
curl -s -X POST http://localhost:8000/api/company/dms/documents/$DOC_ID/approvals \
  -H "Authorization: Bearer $TOKEN"
```
✅ Save: `export DOC_APPROVAL_ID=1`
```bash
curl -s -X PATCH http://localhost:8000/api/company/dms/approvals/$DOC_APPROVAL_ID/sign \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"signature_url":"https://example.com/signature.png"}'
```
Expected: `status: "approved"`, `signed_at` populated.

---
**Checklist before moving to file 13:**
- [ ] Confirmed old version preserved in `versions` after uploading a new one (Step 2)
- [ ] `$DOC_ID` exported
