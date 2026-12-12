<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;

/**
 * Base class every module's controllers extend — referenced by all 18
 * modules since the very first CRM turn but never actually created,
 * same class of gap as the missing Role/User/Module models fixed
 * earlier. Standard Laravel base controller shape.
 */
abstract class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;
}
