# 10 — Finance & Cost Control

## Prerequisites
- File 09 complete, `$PROJECT_ID`, `$CLIENT_ID` exported

## Step 1 — Submit and approve an expense
```bash
curl -s -X POST http://localhost:8000/api/company/finance/expenses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"category\": \"Site transport\", \"amount\": 3500, \"expense_date\": \"2026-08-02\"}"
```
✅ Save: `export EXPENSE_ID=1`
```bash
curl -s -X PATCH http://localhost:8000/api/company/finance/expenses/$EXPENSE_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "approved"`.

## Step 1b — Try approving the same expense twice
```bash
curl -s -X PATCH http://localhost:8000/api/company/finance/expenses/$EXPENSE_ID/approve \
  -H "Authorization: Bearer $TOKEN"
```
❌ Expect `422` — "Only a pending expense can be approved."

## Step 2 — Create and send an invoice for ₹244,000
```bash
curl -s -X POST http://localhost:8000/api/company/finance/invoices \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"project_id\": $PROJECT_ID, \"client_id\": $CLIENT_ID, \"amount\": 244000, \"due_date\": \"2026-09-01\"}"
```
✅ Save: `export INVOICE_ID=1`
```bash
curl -s -X PATCH http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/send \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `status: "sent"`.

## Step 3 — Record a partial payment
```bash
curl -s -X POST http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount": 100000, "received_date": "2026-08-15", "mode": "bank_transfer"}'
```
Expected:
```json
{ "amount": "244000.00", "total_paid": 100000, "balance_due": 144000, "status": "partially_paid" }
```
✅ `status` auto-derived as `"partially_paid"` — never set directly.

## Step 4 — Try overpaying
```bash
curl -s -X POST http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount": 200000, "received_date": "2026-08-20", "mode": "bank_transfer"}'
```
❌ Expect `422` — "Payment amount (200000.00) exceeds the outstanding
balance (144000.00)." Proves the cumulative-payment cap the same way
the Contractor module's running-bill cap works.

## Step 5 — Pay the exact remaining balance
```bash
curl -s -X POST http://localhost:8000/api/company/finance/invoices/$INVOICE_ID/payments \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount": 144000, "received_date": "2026-08-25", "mode": "bank_transfer"}'
```
Expected: `balance_due: 0`, `status: "paid"`.

---
**Checklist before moving to file 11:**
- [ ] `$INVOICE_ID` exported, `status` is `paid`
- [ ] Confirmed double-approval on the expense was rejected (Step 1b)
- [ ] Confirmed overpayment was rejected (Step 4)
