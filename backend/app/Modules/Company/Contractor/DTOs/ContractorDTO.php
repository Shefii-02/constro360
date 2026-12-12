<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\DTOs;

final readonly class ContractorDTO
{
    public function __construct(
        public string $name,
        public ?string $tradeType,
        public ?string $contactInfo,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            name: $data['name'],
            tradeType: $data['trade_type'] ?? null,
            contactInfo: $data['contact_info'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'trade_type' => $this->tradeType,
            'contact_info' => $this->contactInfo,
            'status' => 'active',
        ];
    }
}
