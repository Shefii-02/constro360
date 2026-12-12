# 18 — Mobile Applications

## Prerequisites
- File 17 complete, `$PROJECT_ID` exported

## Step 1 — Register a device token
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/devices \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"fcm_token":"dummy-fcm-token-abc123","platform":"android"}'
```
Expected (`201`): device row created.

## Step 1b — Re-register the same token (simulates app reinstall)
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/devices \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"fcm_token":"dummy-fcm-token-abc123","platform":"android"}'
```
✅ Should succeed and update the existing row's `registered_at`, not
create a duplicate — check via:
```bash
mysql -u root -p erp_construction -e "SELECT COUNT(*) FROM device_tokens WHERE fcm_token='dummy-fcm-token-abc123';"
```
✅ Count should be `1`, not `2`.

## Step 2 — Submit a Daily Progress Report
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/dprs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"project_id\": $PROJECT_ID,
    \"report_date\": \"2026-08-01\",
    \"weather\": \"Sunny\",
    \"labour_count\": 12,
    \"progress_summary\": \"Foundation work 80% complete\",
    \"issues_summary\": \"None\"
  }"
```
Expected (`201`): `status: "submitted"`.

## Step 2b — Try submitting a second DPR for the same project+date
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/dprs \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"report_date\": \"2026-08-01\", \"labour_count\": 15}"
```
❌ Expect `422` — "A DPR has already been submitted for this project and
date." Proves the one-report-per-day-per-submitter guard works.

## Step 3 — Upload site media attached to the DPR
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/site-media \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"related_type\": \"dpr\", \"related_id\": 1, \"file_url\": \"https://example.com/site-photo.jpg\", \"type\": \"photo\"}"
```
Expected (`201`): media row created.

## Step 4 — Enqueue an offline action and check the pending queue
```bash
curl -s -X POST http://localhost:8000/api/company/mobile/sync-queue \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"action_type":"attendance.mark","payload":{"labourer_ids":[1],"date":"2026-08-02","status":"present"}}'
```
✅ Save: `export SYNC_ID=1`
```bash
curl -s http://localhost:8000/api/company/mobile/sync-queue \
  -H "Authorization: Bearer $TOKEN"
```
✅ Should list the item with `status: "pending"`. Note (see README): this
queue does NOT auto-replay against Attendance's real endpoint — that's
an explicit non-goal. It only tracks what's pending.

## Step 5 — Mark the sync result
```bash
curl -s -X PATCH http://localhost:8000/api/company/mobile/sync-queue/$SYNC_ID/result \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"success": true}'
```
Expected: `status: "synced"`, `synced_at` populated.

---
**Checklist before moving to file 19:**
- [ ] Confirmed device re-registration doesn't duplicate (Step 1b)
- [ ] Confirmed the duplicate-DPR guard works (Step 2b)
- [ ] Confirmed the sync queue tracks status but doesn't auto-replay (Step 4)
