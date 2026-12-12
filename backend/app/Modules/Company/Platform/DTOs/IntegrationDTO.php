<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\DTOs;

final readonly class IntegrationDTO
{
    public function __construct(
        public string $type, // whatsapp | email | api | tally
        public array $config,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            type: $data['type'],
            config: $data['config'] ?? [],
        );
    }
}
