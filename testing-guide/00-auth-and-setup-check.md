# 00 — Auth & Environment Sanity Check

## Prerequisites
- Backend running: `php artisan serve` (`http://localhost:8000`)
- `php artisan migrate --seed` completed with no errors

## Step 1 — Confirm the database has seed data
```bash
mysql -u root -p erp_construction -e "SELECT COUNT(*) AS modules FROM modules; SELECT COUNT(*) AS permissions FROM permissions; SELECT email FROM users;"
```
✅ Expect: `modules` = 18, `permissions` = 107, and two users listed:
`admin@demo.test`, `engineer@demo.test`.

If these are 0, the seeder didn't run — see SETUP.md § 1.5.

## Step 2 — Log in as the admin demo account
```bash
curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.test","password":"password"}'
```
Expected response (`200`):
```json
{
  "user": { "id": 1, "name": "Demo Admin", "email": "admin@demo.test" },
  "token": "1|xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```
✅ Save the token for every following file:
```bash
export TOKEN="paste-the-token-here"
```

## Step 3 — Confirm feature flags load
```bash
curl -s http://localhost:8000/api/company/meta/feature-flags \
  -H "Authorization: Bearer $TOKEN"
```
Expected response shape:
```json
{
  "modules": { "CRM": true, "ESTIMATION": true, "...": true },
  "features": { "CRM.LEAD_CREATION": true, "...": true },
  "permissions": ["CRM.LEAD_CREATION.view", "CRM.LEAD_CREATION.create", "..."]
}
```
✅ `modules` should list all 18 module codes, all `true`.
✅ `permissions` should be a long array (the admin account has all 107).

## Step 4 — Confirm a bad login is rejected correctly
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.test","password":"wrong-password"}'
```
❌ Expect `422`, not `500` or `200`. A `500` here usually means the
`users` table or `password` column doesn't match what `AuthController`
expects — recheck migrations ran in order.

## Step 5 — Log in as the restricted demo account (save for file 19)
```bash
curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"engineer@demo.test","password":"password"}'
```
✅ Save this token too:
```bash
export ENG_TOKEN="paste-the-second-token-here"
```

---
**Checklist before moving to file 01:**
- [ ] Seed data confirmed present (Step 1)
- [ ] `$TOKEN` exported and working (Step 2–3)
- [ ] `$ENG_TOKEN` exported (Step 5)
