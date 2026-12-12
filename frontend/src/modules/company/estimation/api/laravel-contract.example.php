<?php

// Example request contracts only.
// These are here so the frontend payloads are clear.

POST /api/boqs/{boq}/items
{
    "item_type": "material",
    "category": "Structural",
    "description": "Structural steel",
    "material_id": 10,
    "quantity": 480000,
    "unit": "kg",
    "material_rate": 110,
    "estimated_amount": 52800000,
    "notes": "Primary structural steel"
}

POST /api/estimates
{
    "opportunity_id": 42,
    "boq_id": 7,
    "estimate_date": "2026-08-15",
    "subtotal": 100600000,
    "overhead_amount": 4000000,
    "contingency_amount": 2500000,
    "profit_amount": 8000000,
    "discount_amount": 0,
    "tax_amount": 0,
    "total_amount": 115100000,
    "status": "pending_approval",
    "items": [
        {
            "boq_item_id": 10,
            "description": "Structural steel",
            "item_type": "material",
            "quantity": 480000,
            "unit": "kg",
            "rate": 110,
            "amount": 52800000
        }
    ]
}

POST /api/estimates/{estimate}/proposal
{
    "title": "Steel Infrastructure Auditorium Construction Proposal",
    "scope_of_work": "Complete construction from foundation to interior/exterior works.",
    "payment_terms": "10% advance; milestone payments...",
    "terms_conditions": "Proposal valid for 30 days..."
}

POST /api/proposals/{proposal}/send
{
    "email": "client@example.com",
    "message": "Please find attached our proposal..."
}
