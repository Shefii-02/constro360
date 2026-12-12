# 15 — Advanced Analytics (per-project reporting)

## Prerequisites
- File 14 complete, `$PROJECT_ID` exported (with data from every prior file)

## Step 1 — Project progress
```bash
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/progress \
  -H "Authorization: Bearer $TOKEN"
```
Expected shape:
```json
{ "project_id": 1, "overall_percent_complete": 0, "activities_tracked": 0 }
```
✅ `activities_tracked` counts distinct activities with a `progress_updates`
row — will be `0` unless you posted one via
`POST /company/projects/{project}/progress-updates` in file 04. If you
want a non-zero result, go back and add:
```bash
curl -s -X POST http://localhost:8000/api/company/projects/$PROJECT_ID/progress-updates \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"activity_id": 1, "report_date": "2026-08-10", "percent_complete": 40}'
```
then re-run this step — `overall_percent_complete` should read `40`.

## Step 2 — Budget vs actual
```bash
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/budget-vs-actual \
  -H "Authorization: Bearer $TOKEN"
```
Expected:
```json
{
  "project_id": 1,
  "total_budget": 244000,
  "actual_spend": 3500,
  "variance": 240500,
  "utilization_percent": 1.43
}
```
✅ `total_budget` should match the Budget created in file 02.
✅ `actual_spend` should match the approved Expense from file 10
(`3500`) — this is reading `Expense::where('status','approved')`
directly, confirm it does NOT include the pending/rejected ones if you
create any.

## Step 3 — Resource utilization
```bash
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/resource-utilization \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `team_size` reflects the team member assigned in file 04, Step 2.

## Step 4 — Inventory turnover
```bash
curl -s "http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/inventory-turnover?from_date=2026-08-01&to_date=2026-08-31" \
  -H "Authorization: Bearer $TOKEN"
```
✅ Should show consumption data for `$MATERIAL_ID` from files 06–07 (30 + 130 = 160 consumed).

## Step 5 — Reorder alerts
```bash
curl -s http://localhost:8000/api/company/analytics/projects/$PROJECT_ID/reorder-alerts \
  -H "Authorization: Bearer $TOKEN"
```
✅ After file 07's GRN brought the balance to 140 (above the 50 reorder
level), this should now return an **empty array** — confirm the alert
cleared once stock was replenished, not stuck showing a stale alert.

---
**Checklist before moving to file 16:**
- [ ] Confirmed `actual_spend` only counts approved expenses (Step 2)
- [ ] Confirmed the reorder alert cleared after restocking (Step 5)
