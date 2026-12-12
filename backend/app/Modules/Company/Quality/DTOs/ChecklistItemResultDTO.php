<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\DTOs;

final readonly class ChecklistItemResultDTO
{
    public function __construct(
        public ?int $checklistId,
        public string $itemText,
        public string $result, // pass | fail | na
        public ?string $remarks,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            checklistId: isset($data['checklist_id']) ? (int) $data['checklist_id'] : null,
            itemText: $data['item_text'],
            result: $data['result'],
            remarks: $data['remarks'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'checklist_id' => $this->checklistId,
            'item_text' => $this->itemText,
            'result' => $this->result,
            'remarks' => $this->remarks,
        ];
    }
}
