<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\DTOs;

/** Carries only the fields the caller actually sent, so an update never overwrites the rest. */
final readonly class ClientDTO
{
    public const FIELDS = [
        'name', 'type', 'client_type', 'company_name', 'email', 'phone', 'website', 'gstin', 'pan',
        'tax_type', 'tax_number', 'industry', 'source', 'notes', 'billing_address', 'status',
    ];

    public function __construct(public array $attributes) {}

    public static function fromArray(array $data): self
    {
        return new self(array_intersect_key($data, array_flip(self::FIELDS)));
    }

    public function toArray(): array
    {
        return $this->attributes;
    }
}
