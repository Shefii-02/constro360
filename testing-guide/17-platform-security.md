# 17 — Enterprise Platform & Security

## Prerequisites
- File 16 complete, `$LEAD_ID` exported (from file 01)

## Step 1 — Query audit logs for the lead
```bash
curl -s "http://localhost:8000/api/company/platform/audit-logs?entity_type=leads&entity_id=$LEAD_ID" \
  -H "Authorization: Bearer $TOKEN"
```
✅ Expect an **empty `data` array**. This is expected, not a bug — see the
project README: `AuditLogService::record()` establishes the write path
but isn't retrofitted into every module's mutations yet. Nothing writes
audit rows automatically from the Lead status changes you made in file
01.

## Step 2 — Prove the audit log DOES work when called directly
There's no public endpoint that calls `AuditLogService::record()`
directly (it's meant to be called from within other services), so this
step is a database-level check confirming the underlying mechanism
works, even though nothing feeds it yet:
```bash
php artisan tinker
>>> app(\App\Modules\Company\Platform\Services\AuditLogService::class)->record(
...     \App\Models\User::find(1), 'test.action', 'leads', 1, null, ['status' => 'contacted'], '127.0.0.1'
... );
>>> exit
```
```bash
curl -s "http://localhost:8000/api/company/platform/audit-logs?entity_type=leads&entity_id=$LEAD_ID" \
  -H "Authorization: Bearer $TOKEN"
```
✅ Now the array should have one entry with `action: "test.action"`.

## Step 3 — Connect an integration
```bash
curl -s -X POST http://localhost:8000/api/company/platform/integrations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"whatsapp","config":{"api_key":"dummy-test-key-12345"}}'
```
Expected response:
```json
{ "id": 1, "type": "whatsapp", "status": "connected", "connected_at": "2026-08-01T..." }
```
✅ **Critical check**: there is **no `config` field** in this response,
even though you sent one. `IntegrationResource` deliberately omits it —
confirm the raw API key never appears in the HTTP response.

## Step 4 — Confirm it's actually encrypted in the database, not just hidden from the API
```bash
mysql -u root -p erp_construction -e "SELECT config FROM integrations WHERE type='whatsapp';"
```
✅ The `config` column should contain an encrypted blob (long base64-ish
string), not readable JSON with `dummy-test-key-12345` visible in
plaintext.

## Step 5 — Disconnect it
```bash
curl -s -X PATCH http://localhost:8000/api/company/platform/integrations/1/disconnect \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "disconnected"`.

---
**Checklist before moving to file 18:**
- [ ] Confirmed audit logs are empty by default (Step 1) — expected, not a bug
- [ ] Confirmed the API response never leaks `config` (Step 3)
- [ ] Confirmed the database stores it encrypted, not plaintext (Step 4)
