<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class LabourerDTO
{
    public function __construct(
        public string $name,
        public ?string $phone,
        public ?int $skillCategoryId,
        public ?string $idProofNo,
        public ?string $joinDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            name: $data['name'],
            phone: $data['phone'] ?? null,
            skillCategoryId: isset($data['skill_category_id']) ? (int) $data['skill_category_id'] : null,
            idProofNo: $data['id_proof_no'] ?? null,
            joinDate: $data['join_date'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'phone' => $this->phone,
            'skill_category_id' => $this->skillCategoryId,
            'id_proof_no' => $this->idProofNo,
            'join_date' => $this->joinDate,
            'status' => 'active',
        ];
    }
}
