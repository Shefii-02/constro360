<?php
namespace App\Modules\Company\Labour\Data;

use Illuminate\Http\Request;

class LabourerData
{
    public function __construct(
        public string $name,
        public string $phone,
        public int $skill_category_id,
        public ?string $id_proof_no,
        public string $join_date,
        public string $status,
        public array $sub_skill_ids = [],
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            name: trim($request->string('name')->toString()),
            phone: trim($request->string('phone')->toString()),
            skill_category_id: (int) $request->input('skill_category_id'),
            id_proof_no: $request->filled('id_proof_no')
                ? trim($request->string('id_proof_no')->toString())
                : null,
            join_date: $request->string('join_date')->toString(),
            status: $request->input('status', 'active'),
            sub_skill_ids: array_map(
                'intval',
                $request->input('sub_skill_ids', [])
            ),
        );
    }

    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'phone' => $this->phone,
            'skill_category_id' => $this->skill_category_id,
            'id_proof_no' => $this->id_proof_no,
            'join_date' => $this->join_date,
            'status' => $this->status,
        ];
    }

    /**
     * Primary skill is ALWAYS added to labour_skill.
     */
    public function skillIds(): array
    {
        return collect([
            $this->skill_category_id,
            ...$this->sub_skill_ids,
        ])
            ->filter()
            ->unique()
            ->values()
            ->all();
    }
}
