<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Models;

use Illuminate\Database\Eloquent\Model;

class AiProviderSetting extends Model
{
    protected $table = 'ai_provider_settings';

    protected $fillable = ['provider', 'api_key', 'model', 'base_url', 'is_active', 'last_tested_at', 'last_test_ok', 'last_test_message'];

    protected $hidden = ['api_key'];

    protected $casts = ['api_key' => 'encrypted', 'is_active' => 'boolean', 'last_test_ok' => 'boolean', 'last_tested_at' => 'datetime'];
}
