# 03 — Proposal Management

## Prerequisites
- File 02 complete, `$LEAD_ID` and `$BOQ_ID` exported

## Step 1 — Create a proposal from the lead + BOQ
```bash
curl -s -X POST http://localhost:8000/api/company/proposals \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"lead_id\": $LEAD_ID,
    \"boq_id\": $BOQ_ID,
    \"scope_of_work\": \"Complete construction of 3BHK villa per approved BOQ\",
    \"commercial_summary\": {\"total\": 244000, \"payment_terms\": \"30-40-30\"}
  }"
```
Expected (`201`):
```json
{
  "id": 1,
  "proposal_code": "PROP-2026-0001",
  "version": 1,
  "status": "draft",
  "scope_of_work": "Complete construction of 3BHK villa per approved BOQ"
}
```
✅ Save: `export PROPOSAL_ID=1`

## Step 2 — Try approving before sending
```bash
curl -s -X POST http://localhost:8000/api/company/proposals/$PROPOSAL_ID/approvals \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"approver_type":"client_contact","status":"approved"}'
```
❌ Expect `422` — "Only a sent proposal can be approved or rejected."

## Step 3 — Send it
```bash
curl -s -X PATCH http://localhost:8000/api/company/proposals/$PROPOSAL_ID/send \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status` is now `"sent"`.

## Step 4 — Record client approval
```bash
curl -s -X POST http://localhost:8000/api/company/proposals/$PROPOSAL_ID/approvals \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"approver_type":"client_contact","status":"approved","signature_url":"https://example.com/sig.png"}'
```
Expected (`201`): approval row created, `status: "approved"`.
✅ `GET` the proposal again — its own `status` should now also read `"approved"`, not just the approval record.

## Step 5 — Create a revision
```bash
curl -s -X POST http://localhost:8000/api/company/proposals/$PROPOSAL_ID/revisions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"lead_id\": $LEAD_ID, \"boq_id\": $BOQ_ID, \"scope_of_work\": \"Revised scope with additional bathroom\"}"
```
Expected (`201`): `proposal_code` matches the original, `version` is `2`.

---
**Checklist before moving to file 04:**
- [ ] `$PROPOSAL_ID` exported, status is `approved`
- [ ] Confirmed pre-send approval attempt was rejected (Step 2)
