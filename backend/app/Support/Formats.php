<?php

declare(strict_types=1);

namespace App\Support;

/**
 * Shared format rules (Laravel `regex:` patterns) for Indian business data,
 * so every form validates phone / PAN / GSTIN / IFSC the same way.
 */
final class Formats
{
    /** Optional +country code, 7-15 digits, spaces and dashes allowed between digits. */
    public const PHONE = '/^\+?[0-9](?:[0-9 \-]{5,17})[0-9]$/';

    public const PAN = '/^[A-Z]{5}[0-9]{4}[A-Z]$/';

    public const GSTIN = '/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/';

    public const IFSC = '/^[A-Z]{4}0[A-Z0-9]{6}$/';

    public const MESSAGES = [
        'regex' => 'The :attribute format is invalid.',
    ];

    /** Uppercase + trim the given keys of an input array (identifiers are case-insensitive for users). */
    public static function normalize(array $input, array $keys): array
    {
        $out = [];
        foreach ($keys as $k) {
            if (isset($input[$k]) && is_string($input[$k])) {
                $out[$k] = strtoupper(trim($input[$k]));
            }
        }

        return $out;
    }
}
