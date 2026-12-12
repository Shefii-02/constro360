# 13 — Equipment & Machinery Management

## Prerequisites
- File 12 complete, `$PROJECT_ID` exported

## Step 1 — Register an asset
```bash
curl -s -X POST http://localhost:8000/api/company/equipment \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"code":"EXC-01","name":"JCB Excavator","ownership_type":"owned"}'
```
Expected (`201`): `status: "available"`.
✅ Save: `export EQUIP_ID=1`

## Step 2 — Assign it to the project
```bash
curl -s -X POST http://localhost:8000/api/company/equipment/$EQUIP_ID/assignments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"assigned_from\": \"2026-08-01\"}"
```
Expected (`201`): assignment record created.
✅ `GET /equipment/$EQUIP_ID` — `status` should now be `"in_use"`, `current_project_id` should match `$PROJECT_ID`.

## Step 3 — Create a second project (quick), then try assigning the same asset there without releasing it first
```bash
curl -s -X POST http://localhost:8000/api/company/projects \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"client_id\": $CLIENT_ID, \"name\": \"Second Test Project\"}"
# Save its id as PROJECT2_ID, then:
curl -s -X POST http://localhost:8000/api/company/equipment/$EQUIP_ID/assignments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": <PROJECT2_ID>, \"assigned_from\": \"2026-08-05\"}"
```
Expected: this **succeeds** (`201`) — but that's the point of the next check.
✅ **Critical check**: query the original assignment (via the equipment
show endpoint or DB) — its `assigned_to_date` should now be set to
`2026-08-05`, meaning re-assigning elsewhere automatically closed the
previous open assignment. The asset was never "in two places" — one
assignment closed exactly when the other opened.

## Step 4 — Send the asset to maintenance
```bash
curl -s -X PATCH http://localhost:8000/api/company/equipment/$EQUIP_ID/maintenance \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "maintenance"`.

## Step 4b — Try assigning a maintenance asset to a project
```bash
curl -s -X POST http://localhost:8000/api/company/equipment/$EQUIP_ID/assignments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"assigned_from\": \"2026-08-10\"}"
```
❌ Expect `422` — "This asset is currently 'maintenance' and cannot be assigned."

---
**Checklist before moving to file 14:**
- [ ] Confirmed reassigning auto-closed the prior assignment (Step 3)
- [ ] Confirmed a maintenance asset can't be assigned (Step 4b)
