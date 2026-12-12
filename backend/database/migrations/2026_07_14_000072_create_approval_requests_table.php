<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workflow_id')->constrained('approval_workflows');
            $table->enum('reference_type', ['po', 'expense', 'pr', 'proposal']);
            $table->unsignedBigInteger('reference_id'); // polymorphic — see reference_type
            $table->integer('current_level')->default(1);
            $table->enum('status', ['pending', 'approved', 'rejected', 'escalated'])->default('pending');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_requests');
    }
};
