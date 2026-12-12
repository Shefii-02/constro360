<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class AttendanceDTO
{
    /** @param int[] $labourerIds */
    public function __construct(
        public array $labourerIds,
        public int $projectId,
        public string $date,
        public ?int $shiftId,
        public string $status, // present | absent | half_day
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            labourerIds: array_map('intval', $data['labourer_ids']),
            projectId: (int) $data['project_id'],
            date: $data['date'],
            shiftId: isset($data['shift_id']) ? (int) $data['shift_id'] : null,
            status: $data['status'],
        );
    }
}
