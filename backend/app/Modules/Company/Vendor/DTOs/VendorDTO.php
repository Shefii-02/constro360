<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\DTOs;

final readonly class VendorDTO
{
    public function __construct(
        public string $name,
        public int $categoryId,
        public ?string $gstin = null,
        public ?string $taxNumber = null,
        public ?string $contactPerson = null,
        public ?string $email = null,
        public ?string $phone = null,
        public ?string $alternatePhone = null,
        public ?string $address = null,
        public ?string $notes = null,
        public string $status = 'active',
        public ?string $onboardedAt = null,
    ) {
    }

    public static function fromArray(
        array $data
    ): self {
        return new self(
            name: $data['name'],
            categoryId: (int) $data['category_id'],
            gstin: $data['gstin'] ?? null,
            taxNumber: $data['tax_number'] ?? null,
            contactPerson: $data['contact_person'] ?? null,
            email: $data['email'] ?? null,
            phone: $data['phone'] ?? null,
            alternatePhone: $data['alternate_phone'] ?? null,
            address: $data['address'] ?? null,
            notes: $data['notes'] ?? null,
            status: $data['status'] ?? 'active',
            onboardedAt: $data['onboarded_at'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'category_id' => $this->categoryId,
            'gstin' => $this->gstin,
            'tax_number' => $this->taxNumber,
            'contact_person' => $this->contactPerson,
            'email' => $this->email,
            'phone' => $this->phone,
            'alternate_phone' => $this->alternatePhone,
            'address' => $this->address,
            'notes' => $this->notes,
            'status' => $this->status,
            'onboarded_at' => $this->onboardedAt,
        ];
    }
}
