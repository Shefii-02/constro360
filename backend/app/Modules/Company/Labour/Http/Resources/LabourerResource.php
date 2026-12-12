<?php

namespace App\Modules\Company\Labour\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LabourerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $primaryId = $this->skill_category_id;

        $skills = $this->whenLoaded(
            'skills',
            fn () => $this->skills
                ->map(fn ($skill) => [
                    'id' => $skill->id,
                    'name' => $skill->name,
                    'code' => $skill->code ?? null,
                ])
                ->values()
        );

        $subSkills = $this->whenLoaded(
            'skills',
            fn () => $this->skills
                ->filter(
                    fn ($skill) => $skill->id !== $primaryId
                )
                ->map(fn ($skill) => [
                    'id' => $skill->id,
                    'name' => $skill->name,
                    'code' => $skill->code ?? null,
                ])
                ->values()
        );

        return [
            'id' => $this->id,

            'name' => $this->name,
            'phone' => $this->phone,
            'attendance_days' => $this->whenHas('attendance_days'),
            'last_attended' => $this->whenHas('last_attended'),

            'skill_category_id' => $this->skill_category_id,

            'primary_skill' => $this->whenLoaded(
                'primarySkill',
                fn () => [
                    'id' => $this->primarySkill->id,
                    'name' => $this->primarySkill->name,
                    'code' => $this->primarySkill->code ?? null,
                ]
            ),

            // ALL skills, including primary
            'skills' => $skills,

            // Secondary skills only
            'sub_skills' => $subSkills,

            'id_proof_no' => $this->id_proof_no,
            'join_date' => $this->join_date?->format('Y-m-d'),
            'status' => $this->status,

            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
        ];
    }
}
