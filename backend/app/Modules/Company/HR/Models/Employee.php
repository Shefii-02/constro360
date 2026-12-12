<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Models;

use Illuminate\Database\Eloquent\Model;

/** Read-only handle on the `employees` table (the HR module itself uses the query builder). */
class Employee extends Model
{
    protected $table = 'employees';

    protected $guarded = ['*'];
}
