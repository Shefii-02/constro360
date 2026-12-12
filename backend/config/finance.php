<?php

return [
    // Your company's GSTIN; its first two digits are your GST state code
    // and decide CGST+SGST (same state) vs IGST (other state) on invoices.
    'company_gstin' => env('COMPANY_GSTIN'),
    'company_state_code' => env('COMPANY_STATE_CODE', '33'), // 33 = Tamil Nadu
    'default_gst_rate' => (float) env('DEFAULT_GST_RATE', 18),
];
