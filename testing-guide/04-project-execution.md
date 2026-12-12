# 04 — Project Planning & Execution

## Prerequisites
- File 03 complete, `$CLIENT_ID` and `$PROPOSAL_ID` exported

## Step 1 — Create the project
```bash
curl -s -X POST http://localhost:8000/api/company/projects \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{
    \"client_id\": $CLIENT_ID,
    \"proposal_id\": $PROPOSAL_ID,
    \"name\": \"Ramesh Villa Construction\",
    \"site_address\": \"12 MG Road, Thrissur\",
    \"start_date\": \"2026-08-01\",
    \"end_date\": \"2027-02-01\"
  }"
```
Expected (`201`):
```json
{
  "id": 1,
  "project_code": "PRJ-2026-0001",
  "name": "Ramesh Villa Construction",
  "status": "planning",
  "client": { "id": 1, "name": "Ramesh Kumar" }
}
```
✅ Save: `export PROJECT_ID=1`

## Step 2 — Assign a team member
```bash
curl -s -X POST http://localhost:8000/api/company/projects/$PROJECT_ID/team \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"user_id": 1, "role_in_project": "Project Manager"}'
```
Expected (`201`): `{"message":"Team member assigned."}`

## Step 3 — Try an invalid status jump
```bash
curl -s -X PATCH http://localhost:8000/api/company/projects/$PROJECT_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"completed"}'
```
❌ Expect `422` — a project at `planning` can only go to `active` or
`cancelled`, not straight to `completed`.

## Step 4 — Move it to active correctly
```bash
curl -s -X PATCH http://localhost:8000/api/company/projects/$PROJECT_ID/status \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"status":"active"}'
```

## Step 5 — Create a WBS item and an activity under it
```bash
curl -s -X POST http://localhost:8000/api/company/projects/wbs-items \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"name\": \"Foundation Work\", \"sequence\": 1}"
```
✅ Save the returned `id`: `export WBS_ID=1`
```bash
curl -s -X POST http://localhost:8000/api/company/projects/wbs-items/$WBS_ID/activities \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Excavation","planned_start":"2026-08-01","planned_end":"2026-08-10"}'
```

## Step 6 — Create a task
```bash
curl -s -X POST http://localhost:8000/api/company/projects/tasks \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"title\": \"Site clearance\", \"due_date\": \"2026-08-05\"}"
```
Expected (`201`): task with `status: "open"`.

## Step 7 — Log a delay
```bash
curl -s -X POST http://localhost:8000/api/company/projects/$PROJECT_ID/delays \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"reason":"Heavy rainfall","delay_days":3}'
```

---
**Checklist before moving to file 05:**
- [ ] `$PROJECT_ID` exported, project is `active`
- [ ] Confirmed invalid status jump was rejected (Step 3)
- [ ] Task and WBS activity created successfully
