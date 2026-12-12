# 16 — Executive BI & Analytics (company-wide)

## Prerequisites
- File 15 complete

## Step 1 — CEO dashboard
```bash
curl -s http://localhost:8000/api/company/executive-bi/dashboard/ceo \
  -H "Authorization: Bearer $TOKEN"
```
Expected shape:
```json
{
  "total_invoiced": 244000,
  "total_collected": 244000,
  "total_approved_expenses": 3500,
  "gross_profitability": 240500,
  "active_projects": 2,
  "projects_by_status": { "active": 1, "planning": 1 }
}
```
✅ These numbers are **company-wide** — no `project_id` anywhere in this
request, unlike every Analytics (file 15) call. If you've only done the
walkthrough once, `total_invoiced`/`total_collected` should match file
10's invoice exactly.
✅ `active_projects` should include the project from file 04 plus the
second one created in file 13, Step 3, if you did that optional step.

## Step 2 — CFO dashboard
```bash
curl -s http://localhost:8000/api/company/executive-bi/dashboard/cfo \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `total_receivables: 0` (the file-10 invoice is fully paid),
`open_purchase_order_value` reflects the file-07 PO if it's still `sent`
(it should show `0` since that PO auto-completed).

## Step 3 — Operations dashboard
```bash
curl -s http://localhost:8000/api/company/executive-bi/dashboard/operations \
  -H "Authorization: Bearer $TOKEN"
```
✅ `total_delay_days_this_month` should reflect the delay logged in file
04, Step 7 (3 days).

## Step 4 — Create and resolve an AI alert
```bash
curl -s -X POST http://localhost:8000/api/company/executive-bi/alerts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"alert_type\": \"delay_risk\", \"severity\": \"warning\", \"message\": \"Manually created test alert\"}"
```
✅ Save the returned `id` as `$ALERT_ID`. Note this alert exists **only**
because you created it manually — see the project README: `AiAlertService`
manages lifecycle only, it doesn't generate predictions itself.
```bash
curl -s http://localhost:8000/api/company/executive-bi/alerts \
  -H "Authorization: Bearer $TOKEN"
```
✅ Should list it (unresolved alerts only, by default).
```bash
curl -s -X PATCH http://localhost:8000/api/company/executive-bi/alerts/$ALERT_ID/resolve \
  -H "Authorization: Bearer $TOKEN"
```
✅ Re-run the list call — the resolved alert should no longer appear
(unless you pass `include_resolved=true`).

---
**Checklist before moving to file 17:**
- [ ] Confirmed CEO/CFO numbers are company-wide, not scoped to one project
- [ ] Confirmed resolving an alert removes it from the default list view
