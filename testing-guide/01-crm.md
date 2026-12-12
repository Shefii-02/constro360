# 01 — CRM (Leads, Clients)

## Prerequisites
- File 00 complete, `$TOKEN` exported

## Step 1 — Create a lead source (dropdown data)
```bash
curl -s -X POST http://localhost:8000/api/company/crm/lead-sources \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Website Inquiry"}'
```
Expected (`201`):
```json
{ "id": 1, "name": "Website Inquiry", "is_active": true }
```
✅ Save the id: `export SOURCE_ID=1`

## Step 2 — Create a lead
```bash
curl -s -X POST http://localhost:8000/api/company/crm/leads \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Ramesh Kumar\",
    \"phone\": \"9876543210\",
    \"email\": \"ramesh@example.com\",
    \"source_id\": $SOURCE_ID,
    \"inquiry_type\": \"residential\",
    \"estimated_value\": 2500000,
    \"notes\": \"3BHK villa, wants a quote in 2 weeks\"
  }"
```
Expected (`201`):
```json
{
  "id": 1,
  "lead_code": "LD-2026-0001",
  "name": "Ramesh Kumar",
  "phone": "9876543210",
  "status": "new",
  "source": { "id": 1, "name": "Website Inquiry" },
  "assigned_to": { "id": 1, "name": "Demo Admin" }
}
```
✅ `lead_code` auto-generated in `LD-YYYY-NNNN` format.
✅ `status` defaults to `"new"`.
✅ Save: `export LEAD_ID=1`

## Step 2b — Try a required field missing
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/company/crm/leads \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","inquiry_type":"residential"}'
```
❌ Expect `422` (missing `name`).

## Step 3 — Move the lead through valid pipeline stages
```bash
curl -s -X PATCH http://localhost:8000/api/company/crm/leads/$LEAD_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"contacted"}'
```
Expected: `status` is now `"contacted"`.

## Step 3b — Try an invalid pipeline jump
```bash
curl -s -X PATCH http://localhost:8000/api/company/crm/leads/$LEAD_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"won"}'
```
❌ Expect `422` — a lead at `contacted` can only go to `qualified` or
`lost`, not straight to `won`. This proves `Lead::STATUS_FLOW` is
actually enforced server-side.

## Step 4 — Continue to qualified → proposal_sent
```bash
curl -s -X PATCH http://localhost:8000/api/company/crm/leads/$LEAD_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"qualified"}'

curl -s -X PATCH http://localhost:8000/api/company/crm/leads/$LEAD_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"proposal_sent"}'
```

## Step 5 — Create a client (needed for Project creation in file 04)
```bash
curl -s -X POST http://localhost:8000/api/company/crm/clients \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "name": "Ramesh Kumar",
    "type": "individual",
    "billing_address": "12 MG Road, Thrissur, Kerala"
  }'
```
Expected (`201`):
```json
{ "id": 1, "name": "Ramesh Kumar", "type": "individual", "status": "active" }
```
✅ Save: `export CLIENT_ID=1`

## Step 6 — Log a call activity against the lead
```bash
curl -s -X POST http://localhost:8000/api/company/crm/leads/$LEAD_ID/activities \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"call","scheduled_at":"2026-08-01 10:00:00","outcome":"connected","notes":"Discussed timeline"}'
```
Expected (`201`): activity row with `type: "call"`.

## Step 6b — Try a reminder scheduled in the past
```bash
curl -s -X POST http://localhost:8000/api/company/crm/leads/$LEAD_ID/activities \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"reminder","scheduled_at":"2020-01-01 10:00:00"}'
```
❌ Expect `422` — "A reminder must be scheduled in the future."

---
**Checklist before moving to file 02:**
- [ ] `$LEAD_ID` exported and lead is at `proposal_sent` status
- [ ] `$CLIENT_ID` exported
- [ ] Confirmed invalid status jump was rejected (Step 3b)
- [ ] Confirmed past-dated reminder was rejected (Step 6b)
